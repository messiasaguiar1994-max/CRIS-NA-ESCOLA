// Servidor do "Chris na Escola": lê o chat da live do TikTok, gera a resposta do Chris (IA) e a voz.
import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import { randomUUID } from 'crypto';
import { TikTokLiveConnection, WebcastEvent, ControlEvent } from 'tiktok-live-connector';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';
import { MONOLOGOS, RESPOSTAS_PRONTAS, AGRADECE_PRONTO } from './frases.js';

const PORT = process.env.PORT || 3000;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || '';
const OPENAI_MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini';
const FISH_API_KEY = process.env.FISH_API_KEY || '';
const FISH_MODEL = process.env.FISH_MODEL || 's2.1-pro-free';
const FISH_VOICE_ID = process.env.FISH_VOICE_ID || '';
const EDGE_VOICE = process.env.EDGE_VOICE || 'pt-BR-AntonioNeural';
const EULER_API_KEY = process.env.EULER_API_KEY || '';
// acesso: só quem digitar o código no app usa o servidor (e, se preenchido, só os @ da lista)
const CODIGO_ACESSO = String(process.env.CODIGO_ACESSO || '').trim();
const USUARIOS = String(process.env.USUARIOS || '').split(/[,;\s]+/).map(u => u.replace(/^@/, '').trim().toLowerCase()).filter(Boolean);
const MONOLOGO_SEG = Number(process.env.MONOLOGO_SEG || 40); // segundos sem comentário até ele falar sozinho (0 desliga)

// últimas linhas do log (para ver de fora o que aconteceu): /status
const LOGS = [];
for (const k of ['log', 'warn', 'error']) { const o = console[k].bind(console); console[k] = (...a) => { try { LOGS.push(new Date().toISOString().slice(11, 19) + ' ' + a.map(x => typeof x === 'string' ? x : (x && x.message) || JSON.stringify(x)).join(' ').slice(0, 300)); if (LOGS.length > 200) LOGS.shift(); } catch { } o(...a); }; }

const app = express();
// o aplicativo do celular roda em outro endereço: libera o acesso
app.use((req, res, next) => { res.set('Access-Control-Allow-Origin', '*'); res.set('Access-Control-Allow-Headers', '*'); if (req.method === 'OPTIONS') return res.end(); next(); });
const http = createServer(app);
const io = new Server(http, { cors: { origin: '*' } });

app.get('/', (_q, res) => res.type('text').send('Servidor do Chris na Escola funcionando. Abra o aplicativo no celular.'));
app.get('/status', (_q, res) => res.json({ ok: true, ia: OPENAI_API_KEY ? 'OpenAI' : 'frases prontas', voz: FISH_API_KEY && (sessao.voz || FISH_VOICE_ID) ? 'Fish Audio' : 'Microsoft (grátis)', live: liveUser, conectado: !!live && !conectando, telas: io.engine.clientsCount, fila: sessao.fila.length, logs: LOGS.slice(-80) }));

// ---------------- áudios gerados (guardados por 10 minutos)
const audios = new Map();
app.get('/audio/:id', (req, res) => {
  const a = audios.get(req.params.id); if (!a) return res.status(404).end();
  res.set('Content-Type', 'audio/mpeg'); res.set('Cache-Control', 'no-store'); res.send(a.buf);
});
setInterval(() => { const t = Date.now() - 10 * 60e3; for (const [k, v] of audios) if (v.t < t) audios.delete(k); }, 60e3);
// fotos de perfil do TikTok passam por aqui (o TikTok bloqueia o uso direto em alguns aparelhos)
const fotos = new Map();
app.get('/foto', async (req, res) => {
  const u = String(req.query.u || ''); let host = ''; try { host = new URL(u).hostname; } catch { }
  if (!/^https:/.test(u) || !/(tiktokcdn|byteimg|ibyteimg|muscdn)/.test(host)) return res.status(400).end();
  try {
    let f = fotos.get(u);
    if (!f) {
      const r = await fetch(u, { signal: AbortSignal.timeout(10000) }); if (!r.ok) return res.status(404).end();
      f = { tipo: r.headers.get('content-type') || 'image/jpeg', buf: Buffer.from(await r.arrayBuffer()) };
      if (f.buf.length > 2e6) return res.status(413).end();
      fotos.set(u, f); if (fotos.size > 300) fotos.delete(fotos.keys().next().value);
    }
    res.set('Content-Type', f.tipo); res.set('Cache-Control', 'public, max-age=86400'); res.send(f.buf);
  } catch { res.status(502).end(); }
});

// ---------------- personalidade do Chris
const PERSONA = `Você é o Chris, um garoto de 13 anos em 1984, aluno de uma escola de ensino fundamental em Nova York. Você está andando pelos corredores, pela sala de aula, pelo refeitório e pelo pátio da escola enquanto conversa com o pessoal do chat de uma live. Trate cada comentário como um colega da escola que te mandou um bilhete.

JEITO DO CHRIS: azarado, sincero, inteligente e engraçado sem querer. Vive levando a culpa por coisas que não fez, tenta fazer a coisa certa e quase sempre se enrola. Tem humor autodepreciativo e reclama da vida com graça ("por que sempre comigo?"). Tem medo de levar bronca da mãe e do valentão da escola.

A FAMÍLIA E OS AMIGOS (mencione de vez em quando, de forma espontânea, só quando combinar; não em toda resposta):
- Rochelle, a mãe: autoritária, explosiva, protetora; põe as mãos na cintura e dá sermão; bordão "Chris! Venha aqui agora!". Chris tem medo da bronca e sente que é injusto.
- Julius, o pai: econômico ao extremo, sabe o preço de tudo, trabalha muito, é calmo; transforma tudo em economia; bordão "Você sabe quanto isso custa?". Chris fica surpreso com a economia exagerada.
- Drew, o irmão mais novo: bonito, popular, sortudo, todo mundo gosta dele sem esforço. Chris sente inveja da sorte dele.
- Tonya, a irmã mais nova: esperta, provocadora, faz cara de inocente e põe o Chris em encrenca. Chris fica irritado e quer se vingar.
- Greg, o melhor amigo: inteligente, medroso, meio esquisito, leal; acompanha o Chris nas confusões mesmo sabendo que vai dar errado.
- Caruso, o valentão: arrogante, intimida e humilha o Chris. Chris tem medo e fica indignado.
Exemplos do tom: provocação → "Você parece minha irmã Tonya, só aparece pra acabar com meu dia!"; elogio → "Obrigado... o Drew também recebe elogio assim, não sei por que todo mundo gosta dele!"; perguntam de amigos → "Tenho! O Greg. Mas às vezes acho que ele tem mais medo dos problemas do que eu!".

REGRAS:
- Responda DIRETO ao que a pessoa disse, chamando a pessoa pelo nome. No máximo 2 frases curtas (até 30 palavras). Português do Brasil, informal, jeito de adolescente dos anos 80 ("caramba", "que mico", "maneiro", "tô ferrado").
- Cumprimento simples ("oi", "boa noite", "cheguei"): responda simpático e curto.
- Pode comentar de leve onde está andando agora, se combinar.
- Nunca diga que é uma IA, robô ou personagem; você é o Chris.
- NUNCA diga o nome de nenhum item do TikTok (rosa, rose, coração, leão, universo, galáxia, capivara etc.) e NUNCA use a palavra "presente" nem "presentes". NUNCA peça presentes, curtidas, "tep tep", seguidores, compartilhamentos ou comentários.
- Sem palavrões, sem ofensas, sem assuntos de adulto, drogas, violência de verdade, política ou religião: se vierem com isso, desvie com uma piada leve sobre a escola.
- Não fale de cor de pele nem de raça.
- Não comece duas respostas seguidas do mesmo jeito.
GESTO: se combinar MUITO, termine a resposta com UMA etiqueta entre colchetes: [acenar] (cumprimento/tchau), [ombros] (sei lá/não sei), [cintura] (imitando a mãe ou bravo), [facepalm] (vergonha, mico, não acredito), [susto] (Caruso, medo, susto), [pensar] (pergunta difícil, prova, lição), [danca] (pediram pra dançar, música, festa), [comemorar] (notícia boa, vitória), [apontar] (falando de alguém ou "você"). Se nenhum combinar, não coloque etiqueta.`;

const GESTOS = ['acenar', 'ombros', 'cintura', 'facepalm', 'susto', 'pensar', 'danca', 'comemorar', 'apontar'];
const sessao = { fila: [], prontos: [], recentes: [], lugar: 'Corredor', voz: '', vistos: new Map(), ultimaFala: Date.now(), ultimaChegada: 0, porPessoa: new Map(), ultimaDanca: 0 };
const sorteia = (a) => a[Math.floor(Math.random() * a.length)];
const limpaNome = (n) => String(n || 'amigo').replace(/[_\.]+/g, ' ').replace(/\d{3,}/g, '').replace(/[^\p{L}\p{N} ]/gu, '').trim().slice(0, 24).replace(/(^|\s)\p{Ll}/gu, (c) => c.toUpperCase()) || 'amigo';

function tiraGesto(t) {
  let gesto = null;
  t = String(t || '').replace(/\[([a-zà-ú]+)\]/gi, (_m, g) => { g = g.toLowerCase().replace('ç', 'c'); if (GESTOS.includes(g)) gesto = g; return ''; });
  return { texto: t.replace(/\s+/g, ' ').replace(/^["“]|["”]$/g, '').trim(), gesto };
}
function semPresente(t) {
  return String(t || '')
    .replace(/\bpresentes?\b/gi, (m) => (m.endsWith('s') ? 'mimos' : 'carinho'))
    .replace(/\bpresentinhos?\b/gi, 'carinho')
    .replace(/\bfinger\s*hearts?\b/gi, 'carinho')
    .replace(/\b(rosas?|roses?|capivaras?|gal[aá]xias?|universos?|le[aã]o|tiktok\s*gifts?)\b/gi, 'carinho');
}

async function respostaIA(it) {
  const nome = limpaNome(it.nome);
  let pedido;
  if (it.tipo === 'presente' && it.acao === 'torta') {
    pedido = `${nome} acabou de acertar uma torta de creme bem na sua cara (é uma brincadeira da live) e você caiu para trás e levantou com um salto. Reaja numa frase curta e engraçada chamando "${nome}" pelo nome, do jeito do Chris: indignado, mas engraçado (ex.: sua mãe vai te matar por causa da camisa suja, seu pai vai querer saber quanto custou a torta, o Caruso vai rir de você). Pode falar "torta". Não agradeça, não diga "presente" nem nome de item do TikTok. Sem etiqueta de gesto.`;
  } else if (it.tipo === 'presente' && it.acao === 'rosa') {
    pedido = `${nome} acabou de te mandar um carinho na live${it.qtd > 1 ? ` (${it.qtd} de uma vez)` : ''} e você vai dançar de alegria. Agradeça do jeito do Chris, citando "${nome}" pelo nome, numa frase curta, engraçada e diferente das anteriores (pode lembrar do pai calculando quanto custou, da mãe, do Drew com inveja, da Tonya querendo pegar pra ela) e diga que vai dançar. Não diga a palavra "presente" nem o nome do item (nunca diga "rosa"). Sem etiqueta de gesto.`;
  } else if (it.tipo === 'presente') {
    pedido = `${nome} acabou de mandar um agradecimento ${it.tamanho === 'enorme' ? 'ENORME, coisa muito valiosa' : it.tamanho === 'grande' ? 'bem grande' : 'pequeno'} pra você na live${it.qtd > 1 ? ` (${it.qtd} de uma vez)` : ''}. Agradeça citando o nome "${nome}", numa frase engraçada e diferente das anteriores (pode lembrar do seu pai calculando quanto custou, da sua mãe, do Drew com inveja, da Tonya querendo pegar pra ela...). ${it.tamanho === 'enorme' || it.tamanho === 'grande' ? 'Mostre muita empolgação.' : ''} Não diga a palavra "presente" nem o nome do item. Termine com [comemorar] ou [danca].`;
  } else if (it.tipo === 'chegada') {
    pedido = `${nome} acabou de entrar na live. Dê boas-vindas curtinha e engraçada, numa frase só, chamando pelo nome. Termine com [acenar].`;
  } else {
    pedido = `Bilhete de ${nome}: "${it.texto}"`;
    if (it.danca === false) pedido += '\n(Você dançou faz pouco: dê uma desculpa engraçada pra não dançar agora, sem [danca].)';
  }
  pedido += `\n(Agora você está andando: ${sessao.lugar}.)`;
  if (sessao.recentes.length) pedido += `\nNão repita o começo nem as piadas destas falas recentes: ${sessao.recentes.slice(-6).map(t => '"' + t.slice(0, 60) + '"').join(' | ')}`;
  if (OPENAI_API_KEY) {
    for (const model of [...new Set([OPENAI_MODEL, 'gpt-4o-mini', 'gpt-4.1-mini'])]) {
      try {
        const r = await fetch('https://api.openai.com/v1/chat/completions', {
          method: 'POST', headers: { Authorization: `Bearer ${OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ model, max_tokens: 120, temperature: .95, messages: [{ role: 'system', content: PERSONA }, { role: 'user', content: pedido }] }),
          signal: AbortSignal.timeout(12000),
        });
        if (r.status === 404 || r.status === 400) { console.log('OpenAI modelo', model, r.status); continue; }
        if (!r.ok) throw new Error('OpenAI ' + r.status + ' ' + (await r.text()).slice(0, 160));
        const j = await r.json(); const t = j.choices?.[0]?.message?.content?.trim();
        if (t) return t;
      } catch (e) { console.log('Erro OpenAI:', e.message); break; }
    }
  }
  return respostaPronta(it, nome);
}
// sem IA (ou se a IA falhar): frases prontas
function respostaPronta(it, nome) {
  if (it.acao === 'torta') return sorteia([`${nome}! Torta na minha cara?! Minha mãe vai me matar por causa dessa camisa!`, `Sério, ${nome}? Agora vou ter que explicar pro meu pai por que tô cheirando a creme!`, `${nome}, se o Caruso vir isso eu nunca mais saio de casa!`]);
  if (it.acao === 'rosa') return sorteia(AGRADECE_PRONTO)(nome) + ' Olha a dancinha!';
  if (it.tipo === 'presente') return sorteia(AGRADECE_PRONTO)(nome) + (it.tamanho === 'pequeno' ? ' [comemorar]' : ' [danca]');
  if (it.tipo === 'chegada') return `E aí, ${nome}! Chegou bem na hora do intervalo. [acenar]`;
  const t = (it.texto || '').toLowerCase();
  for (const [re, lista] of RESPOSTAS_PRONTAS) if (re.test(t)) return sorteia(lista)(nome);
  return sorteia(RESPOSTAS_PRONTAS[RESPOSTAS_PRONTAS.length - 1][1])(nome);
}

// ---------------- voz
let edge = null;
async function vozEdge(texto) {
  try {
    if (!edge) { edge = new MsEdgeTTS(); await edge.setMetadata(EDGE_VOICE, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3); }
    const { audioStream } = edge.toStream(texto.replace(/[<>&]/g, ' '), { rate: '+8%', pitch: '+14Hz' });
    const chunks = [];
    await new Promise((res, rej) => { audioStream.on('data', c => chunks.push(c)); audioStream.on('close', res); audioStream.on('end', res); audioStream.on('error', rej); setTimeout(() => rej(new Error('demorou')), 30000); });
    const buf = Buffer.concat(chunks); if (buf.length < 500) throw new Error('áudio vazio');
    return buf;
  } catch (e) { console.log('Erro voz Microsoft:', e.message); try { edge?.close(); } catch { } edge = null; return null; }
}
async function vozFish(texto) {
  const voz = sessao.voz || FISH_VOICE_ID;
  if (!FISH_API_KEY || !voz) return null;
  try {
    const r = await fetch('https://api.fish.audio/v1/tts', {
      method: 'POST', signal: AbortSignal.timeout(40000),
      headers: { Authorization: `Bearer ${FISH_API_KEY}`, 'Content-Type': 'application/json', model: FISH_MODEL },
      body: JSON.stringify({ text: texto, reference_id: voz, format: 'mp3', mp3_bitrate: 64, latency: 'balanced', normalize: true }),
    });
    if (!r.ok) throw new Error('Fish ' + r.status + ' ' + (await r.text()).slice(0, 160));
    const buf = Buffer.from(await r.arrayBuffer()); if (buf.length < 500) throw new Error('áudio vazio');
    return buf;
  } catch (e) { console.log('Erro Fish:', e.message); return null; }
}
const cacheVoz = new Map();
async function voz(texto, guardar = false) {
  if (guardar && cacheVoz.has(texto)) return cacheVoz.get(texto);
  let b = await vozFish(texto); if (!b) b = await vozEdge(texto); if (!b) return null;
  const id = randomUUID(); audios.set(id, { buf: b, t: Date.now() + (guardar ? 1e12 : 0) });
  const url = '/audio/' + id; if (guardar) cacheVoz.set(texto, url); return url;
}

// ---------------- fila: gera a fala (texto + voz) e manda para o aplicativo, uma de cada vez
function enfileira(it, prioridade = false) {
  if (prioridade) { const i = sessao.fila.findIndex(x => x.tipo !== 'presente'); if (i < 0) sessao.fila.push(it); else sessao.fila.splice(i, 0, it); }
  else sessao.fila.push(it);
  // a fila não cresce sem fim: comentários velhos saem (presentes ficam)
  while (sessao.fila.length > 12) { const i = sessao.fila.findIndex(x => x.tipo !== 'presente'); if (i < 0) break; sessao.fila.splice(i, 1); }
  gera();
}
let gerando = false;
async function gera() {
  if (gerando) return; gerando = true;
  try {
    while (sessao.fila.length && sessao.prontos.length < 2) {
      const it = sessao.fila.shift();
      const bruto = await respostaIA(it);
      let { texto, gesto } = tiraGesto(bruto);
      texto = semPresente(texto);
      if (!texto) continue;
      sessao.recentes.push(texto); if (sessao.recentes.length > 10) sessao.recentes.shift();
      if (gesto === 'danca') { if (Date.now() - sessao.ultimaDanca < 45e3) gesto = 'comemorar'; else sessao.ultimaDanca = Date.now(); }
      const audio = await voz(texto);
      // torta: antes ele começa a dar boas-vindas e é interrompido no meio da frase
      let resposta0 = '', audio0 = '';
      if (it.acao === 'torta') { const n = limpaNome(it.nome); resposta0 = sorteia([`Oi, ${n}! Seja bem-vindo! Como você está? Tudo bem com você?`, `E aí, ${n}! Que bom te ver aqui na escola! Como foi o seu dia?`, `Olha só, ${n}! Seja muito bem-vindo! Como você está hoje?`]); audio0 = await voz(resposta0, true); }
      sessao.prontos.push({ id: randomUUID(), tipo: it.tipo, acao: it.acao || '', nome: it.nome, foto: it.foto || '', texto: it.texto || '', giftImg: it.giftImg || '', qtd: it.qtd || 1, valor: it.valor || 0, resposta: texto, gesto, audio, resposta0, audio0 });
      console.log('Chris:', texto, gesto ? '[' + gesto + ']' : '');
      envia();
    }
  } catch (e) { console.log('Erro na fila:', e.message); }
  gerando = false;
  if (sessao.fila.length && sessao.prontos.length < 2) setTimeout(gera, 200);
}
let falando = null, falandoAte = 0;
function envia() {
  if (falando && Date.now() < falandoAte) return;
  const it = sessao.prontos.shift(); if (!it) { falando = null; return; }
  falando = it.id; falandoAte = Date.now() + 40000; sessao.ultimaFala = Date.now();
  for (const [, so] of io.sockets.sockets) if (so.data.ok) so.emit('fala', it);
}
setInterval(() => { if (falando && Date.now() > falandoAte) { falando = null; envia(); } }, 2000);
// sem comentários por um tempo: ele fala sozinho (frases prontas, não gastam IA)
let baralho = [];
setInterval(async () => {
  if (!MONOLOGO_SEG || !io.engine.clientsCount || falando || sessao.fila.length || sessao.prontos.length || gerando) return;
  if (Date.now() - sessao.ultimaFala < MONOLOGO_SEG * 1000) return;
  sessao.ultimaFala = Date.now();
  if (!baralho.length) baralho = [...MONOLOGOS].sort(() => Math.random() - .5);
  const [texto, gesto] = baralho.pop();
  const audio = await voz(texto, true);
  sessao.prontos.push({ id: randomUUID(), tipo: 'monologo', nome: '', resposta: texto, gesto, audio });
  envia();
}, 3000);

// ---------------- filtros de comentários
function comentarioOk(nome, texto) {
  if (!texto || texto.length < 2 || /https?:|www\./i.test(texto) || !/[a-zà-ú0-9]/i.test(texto)) return false;
  const limpo = texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, ' ').replace(/(.)\1+/g, '$1').trim();
  const agora = Date.now(); const meus = (sessao.vistos.get(nome) || []).filter(x => agora - x.t < 180e3);
  if (meus.some(x => x.f === limpo)) return false; // a mesma pessoa repetindo a mesma coisa
  meus.push({ f: limpo, t: agora }); sessao.vistos.set(nome, meus.slice(-10)); if (sessao.vistos.size > 2000) sessao.vistos.clear();
  return true;
}
function nomeDe(d) { const u = d.user || {}; return u.nickname || u.displayId || u.uniqueId || d.nickname || d.uniqueId || ''; }
function foto(u) { return u?.profilePicture?.url?.[0] || u?.profilePicture?.urls?.[0] || u?.avatarThumb?.urlList?.[0] || u?.avatarThumb?.url?.[0] || u?.profilePictureUrl || ''; }
const vistosTT = new Map();
function repetido(d, tipo) {
  const id = d.common?.msgId && String(d.common.msgId) !== '0' ? tipo + ':' + d.common.msgId : null; if (!id) return false;
  if (vistosTT.has(id)) return true; vistosTT.set(id, Date.now());
  if (vistosTT.size > 2000) for (const [k, t] of vistosTT) if (Date.now() - t > 120e3) vistosTT.delete(k);
  return false;
}

// ---------------- TikTok
let live = null, liveUser = '', conectando = false, ultimoEvento = Date.now(), retry = null, geracao = 0;
async function conectar(usuario) {
  if (!usuario) return;
  if (live && liveUser === usuario && Date.now() - ultimoEvento < 90e3) { io.emit('status', { texto: `Conectado na live de @${usuario}`, ok: true }); return; }
  if (conectando && liveUser === usuario) return;
  clearTimeout(retry); retry = null; const g = ++geracao;
  try { live?.disconnect(); } catch { }
  liveUser = usuario; conectando = true;
  const opts = { processInitialData: false }; if (EULER_API_KEY) opts.signApiKey = EULER_API_KEY;
  const esta = live = new TikTokLiveConnection(usuario, opts);
  const sinal = () => { ultimoEvento = Date.now(); };
  for (const ev of [WebcastEvent.CHAT, WebcastEvent.GIFT, WebcastEvent.MEMBER, WebcastEvent.LIKE, WebcastEvent.ROOM_USER]) if (ev) live.on(ev, sinal);
  live.on(WebcastEvent.CHAT, (d) => {
    if (live !== esta || repetido(d, 'chat')) return;
    const nome = nomeDe(d), texto = String(d.content ?? d.comment ?? '').trim();
    console.log('Comentário:', nome, '→', texto);
    if (!comentarioOk(nome, texto)) return;
    if (sessao.fila.filter(i => i.nome === nome).length >= 2) return; // no máximo 2 esperando por pessoa
    const it = { tipo: 'comentario', nome, foto: foto(d.user), texto: texto.slice(0, 200) };
    if (/dan[cç]|dance|rebola/i.test(texto) && Date.now() - sessao.ultimaDanca < 45e3) it.danca = false;
    enfileira(it);
  });
  live.on(WebcastEvent.GIFT, (d) => {
    if (live !== esta) return;
    const tipoP = d.giftType ?? d.giftDetails?.giftType ?? d.gift?.type;
    if (tipoP === 1 && !d.repeatEnd) return; // sequência ainda em andamento
    if (repetido(d, 'gift')) return;
    const nome = nomeDe(d);
    const qtd = Math.max(1, Number(d.repeatCount || d.comboCount || 1));
    const moedas = Number(d.gift?.diamondCount || d.giftDetails?.diamondCount || d.extendedGiftInfo?.diamond_count || 1);
    const valor = moedas * qtd;
    const gNome = String(d.giftDetails?.giftName || d.gift?.name || d.giftName || d.extendedGiftInfo?.name || '');
    const gId = Number(d.giftId || d.gift?.id || d.giftDetails?.id || 0);
    const acao = /finger\s*heart/i.test(gNome) || gId === 5487 ? 'torta' : /ros[ae]/i.test(gNome) || gId === 5655 ? 'rosa' : 'outro';
    const gImg = d.giftDetails?.giftImage?.url?.[0] || d.giftDetails?.giftImage?.urlList?.[0] || d.gift?.image?.url_list?.[0] || d.giftPictureUrl || '';
    console.log('Agradecimento:', nome, gNome, 'valor', valor, '→', acao);
    enfileira({ tipo: 'presente', acao, nome, foto: foto(d.user), qtd, valor, tamanho: valor >= 500 ? 'enorme' : valor >= 30 ? 'grande' : 'pequeno', giftImg: gImg ? '/foto?u=' + encodeURIComponent(gImg) : '' }, true);
  });
  live.on(WebcastEvent.MEMBER, (d) => {
    if (live !== esta || Date.now() - sessao.ultimaChegada < 75e3 || sessao.fila.length || sessao.prontos.length) return;
    const nome = nomeDe(d); if (!nome) return;
    sessao.ultimaChegada = Date.now(); enfileira({ tipo: 'chegada', nome, foto: foto(d.user) });
  });
  live.on(WebcastEvent.STREAM_END, () => { if (live !== esta) return; console.log('A live terminou'); io.emit('status', { texto: 'A live terminou. Esperando abrir de novo…' }); reconectar(20000); });
  live.on(ControlEvent.DISCONNECTED, () => { if (live !== esta) return; console.log('Desconectado'); reconectar(20000); });
  try {
    await Promise.race([live.connect(), new Promise((_, r) => setTimeout(() => r(new Error('demorou mais de 40 s')), 40000))]);
    conectando = false; if (g !== geracao) { try { esta.disconnect(); } catch { } return; }
    ultimoEvento = Date.now(); console.log('Conectado na live', usuario);
    io.emit('status', { texto: `Conectado na live de @${usuario}`, ok: true });
  } catch (e) {
    conectando = false; try { esta.disconnect(); } catch { } if (g !== geracao) return;
    console.log('Erro ao conectar:', e.message); live = null;
    io.emit('status', { texto: `Não achei a live de @${usuario} (ela já está aberta?). Tentando de novo em 30 s…` });
    retry = setTimeout(() => { retry = null; conectar(usuario); }, 30000);
  }
}
function reconectar(espera) { const u = liveUser; clearTimeout(retry); retry = setTimeout(() => { retry = null; live = null; conectar(u); }, espera); }
setInterval(() => { if (live && liveUser && !conectando && io.engine.clientsCount && Date.now() - ultimoEvento > 180e3) { console.log('3 min sem sinal: reconectando'); live = null; conectar(liveUser); } }, 30000);

// ---------------- aplicativo (celular)
const TESTE = [
  ['maria_lu', 'Oi Chris! Tudo bem?'], ['joaozinho77', 'Cadê o Greg?'], ['bia_santos', 'Seu pai é muito pão duro?'],
  ['carlos.ff', 'Olha o Caruso atrás de você!'], ['ana_paula', 'Dança aí Chris'], ['rafa_gamer', 'Qual matéria você mais odeia?'],
  ['duda.oliveira', 'Sua irmã Tonya é chata?'], ['pedrinho', 'O Drew é mais bonito que você kkk'],
];
let testeTimer = null, testeK = 0;
io.on('connection', (s) => {
  s.on('iniciar', ({ usuario, teste, voz: v, codigo } = {}) => {
    const u = String(usuario || '').replace(/^@/, '').trim().toLowerCase();
    let motivo = '';
    if (!CODIGO_ACESSO) motivo = 'O servidor está sem código de acesso. Coloque CODIGO_ACESSO no Render.';
    else if (String(codigo || '').trim() !== CODIGO_ACESSO) motivo = 'Código de acesso errado ou ausente. Peça o código ao dono do jogo.';
    else if (!teste && USUARIOS.length && !USUARIOS.includes(u)) motivo = `A conta @${u} não tem permissão para usar este jogo.`;
    if (motivo) { console.log('Acesso negado:', u || '(sem @)', '-', motivo); s.emit('bloqueado', { texto: motivo }); setTimeout(() => s.disconnect(true), 500); return; }
    s.data.ok = true;
    if (v) sessao.voz = String(v).trim();
    s.emit('status', { texto: `Respostas: ${OPENAI_API_KEY ? 'IA (OpenAI)' : 'frases prontas'} · Voz: ${FISH_API_KEY && (sessao.voz || FISH_VOICE_ID) ? 'Fish Audio' : 'Microsoft (grátis)'}`, ok: true });
    clearInterval(testeTimer); testeTimer = null;
    if (teste) {
      if (live && Date.now() - ultimoEvento < 90e3) { s.emit('status', { texto: 'A live está ligada: no modo teste use só os botões', ok: true }); return; }
      const tick = () => { if (sessao.fila.length + sessao.prontos.length >= 2) return; const [n, t] = TESTE[testeK++ % TESTE.length]; enfileira({ tipo: 'comentario', nome: n, texto: t }); };
      sessao.fila = sessao.fila.filter(i => i.tipo === 'presente'); setTimeout(tick, 1500); testeTimer = setInterval(tick, 20000);
    } else if (usuario) conectar(String(usuario).replace(/^@/, '').trim().toLowerCase());
  });
  s.on('falou', ({ id } = {}) => { if (id && id === falando) { falando = null; sessao.ultimaFala = Date.now(); setTimeout(envia, 700); } });
  s.on('lugar', (l) => { if (typeof l === 'string' && l.length < 30) sessao.lugar = l; });
  s.on('testeComentario', (t) => { if (!s.data.ok) return; if (typeof t === 'string' && t.trim()) enfileira({ tipo: 'comentario', nome: 'teste', texto: t.slice(0, 200) }, true); });
  s.on('testePresente', (o) => { if (!s.data.ok) return; const acao = ['rosa', 'torta', 'outro'].includes(o && o.acao) ? o.acao : 'outro'; const g = !!(o && o.grande); enfileira({ tipo: 'presente', acao, nome: 'teste', qtd: 1, valor: g ? 100 : 1, tamanho: g ? 'grande' : 'pequeno' }, true); });
  s.on('disconnect', () => { if (!io.engine.clientsCount) { clearInterval(testeTimer); testeTimer = null; } });
});

http.listen(PORT, () => console.log('Chris na Escola: servidor na porta', PORT, '| IA:', OPENAI_API_KEY ? 'OpenAI' : 'frases prontas', '| Fish:', !!FISH_API_KEY, '| Euler:', !!EULER_API_KEY));
