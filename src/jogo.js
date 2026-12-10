// Chris na Escola — jogo principal (cena, caminhada, câmera, falas e ligação com a live)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { criaCorpo } from './corpo.js';
import { criaEscola } from './escola.js';
import * as T from './texturas.js';
import { criaSom } from './som.js';

const $ = (id) => document.getElementById(id);
const VERSAO = '1.0';

// ---------------- configuração guardada no aparelho
const guarda = {
  ler(k, p) { try { const v = localStorage.getItem('chris_' + k); return v == null ? p : v; } catch { return p; } },
  salvar(k, v) { try { localStorage.setItem('chris_' + k, v); } catch { } },
};
const limpaUrl = (u) => { u = String(u || '').trim().replace(/\/+$/, ''); if (u && !/^https?:\/\//.test(u)) u = 'https://' + u; return u; };
const limpaUsuario = (u) => String(u || '').trim().replace(/^@+/, '').replace(/\s+/g, '').toLowerCase();
let SERVIDOR = limpaUrl(guarda.ler('servidor', window.SERVIDOR_PADRAO || ''));

// ---------------- cena
const tela = $('jogo');
const renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.6));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
const cena = new THREE.Scene();
cena.fog = new THREE.Fog(0xcfd6dc, 40, 150);
const camera = new THREE.PerspectiveCamera(58, 9 / 16, .05, 400);
cena.add(new THREE.HemisphereLight(0xfff4e2, 0x5c5040, 1.55));
const sol = new THREE.DirectionalLight(0xfff0d8, 1.6); sol.position.set(12, 20, 8); cena.add(sol);
const preenche = new THREE.DirectionalLight(0xd8e6ff, .5); preenche.position.set(-10, 6, -12); cena.add(preenche);
const pmrem = new THREE.PMREMGenerator(renderer);
cena.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;

const escola = criaEscola(cena);

function ajustaTamanho() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h, false); tela.style.width = w + 'px'; tela.style.height = h + 'px';
  camera.aspect = w / h; camera.fov = w / h > .8 ? 45 : 58; camera.updateProjectionMatrix();
}
window.addEventListener('resize', ajustaTamanho); ajustaTamanho();

// ---------------- o Chris
const chris = new THREE.Group(); cena.add(chris);
let corpo = null;
const sombra = new THREE.Mesh(new THREE.PlaneGeometry(.9, .9), new THREE.MeshBasicMaterial({ map: T.sombra(), transparent: true, depthWrite: false }));
sombra.rotation.x = -Math.PI / 2; sombra.position.y = .015; chris.add(sombra);
new GLTFLoader().load('modelos/chris.glb', (g) => {
  const m = g.scene;
  m.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; if (o.material) { o.material.roughness = .8; o.material.envMapIntensity = .55; } } });
  chris.add(m); corpo = criaCorpo(m);
  $('carregando').style.display = 'none';
}, (p) => { if (p.total) $('carregando').textContent = 'Carregando a escola… ' + Math.round(p.loaded / p.total * 100) + '%'; },
(e) => { $('carregando').textContent = 'Não consegui abrir o personagem: ' + e.message; });

// ---------------- caminhada pela escola
const P = escola.percurso;
let alvo = 1, parado = 0, paradaInfo = null, rumo = 0, velAtual = 0;
chris.position.set(P[0][0], 0, P[0][1]);
let areaAtual = 'corredor';
const VEL = 1.15;
function anguloPara(dx, dz) { return Math.atan2(dx, dz); }
function giraPara(a, alvoA, k) { let d = alvoA - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; }
// o Chris para quando: chegou numa parada, está dançando/comemorando, ou está falando de frente (às vezes)
let seguraAte = 0; // ms: fica parado até esse momento (gestos grandes)
function anda(dt, agora) {
  let quer = 1;
  if (parado > 0) { parado -= dt; quer = 0; } // nas paradas ele continua de frente para a câmera
  if (agora < seguraAte) quer = 0;
  if (fala.ativa && fala.paraNaFala) { quer = 0; rumo = giraPara(rumo, Math.atan2(camera.position.x - chris.position.x, camera.position.z - chris.position.z), Math.min(1, dt * 2.5)); }
  velAtual += (quer - velAtual) * Math.min(1, dt * (quer ? 2.2 : 4));
  if (corpo) corpo.estado.velocidade = Math.max(0, Math.min(1, velAtual));
  if (velAtual > .02 && parado <= 0) {
    const [tx, tz] = P[alvo];
    const dx = tx - chris.position.x, dz = tz - chris.position.z, d = Math.hypot(dx, dz);
    const ang = anguloPara(dx, dz);
    rumo = giraPara(rumo, ang, Math.min(1, dt * 4.5));
    const passo = Math.min(d, VEL * velAtual * dt * Math.max(.25, Math.cos(Math.min(1.4, Math.abs(giraPara(0, ang - rumo, 1))))));
    chris.position.x += Math.sin(rumo) * passo; chris.position.z += Math.cos(rumo) * passo;
    if (d < .25) {
      const info = P[alvo][2];
      if (info && !fala.ativa) { parado = info.seg; paradaInfo = info; if (info.gesto && corpo) corpo.gesto(info.gesto); }
      alvo = (alvo + 1) % P.length;
    }
  }
  chris.rotation.y = rumo;
  const a = escola.areaDe(chris.position.x, chris.position.z);
  if (a !== areaAtual) { areaAtual = a; mostraLugar(escola.areas[a].nome); if (Math.random() < .5) som.sinal(); if (rede.socket) rede.socket.emit('lugar', escola.areas[a].nome); }
}

// ---------------- câmera (troca de ângulo sozinha; de frente quando ele fala)
const MODOS = ['frente'];
let modo = 'frente', modoAte = 0, camPos = new THREE.Vector3(), camOlha = new THREE.Vector3(), camIni = false;
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
function candidata(m, out, olha) {
  const p = chris.position, f = new THREE.Vector3(Math.sin(rumo), 0, Math.cos(rumo)), s = new THREE.Vector3(f.z, 0, -f.x);
  const lado = (Math.floor(performance.now() / 20000) % 2) ? 1 : -1;
  const close = fala.ativa;
  switch (m) {
    case 'segue': out.copy(p).addScaledVector(f, -3.3).addScaledVector(s, .8 * lado); out.y = 1.85; olha.copy(p).addScaledVector(f, 1.6); olha.y = 1.25; break;
    case 'frente': out.copy(p).addScaledVector(f, close ? 2.0 : 2.6).addScaledVector(s, .15 * lado); out.y = close ? 1.58 : 1.62; olha.copy(p); olha.y = close ? 1.38 : 1.25; break;
    case 'lado': out.copy(p).addScaledVector(s, 3.0 * lado).addScaledVector(f, .7); out.y = 1.4; olha.copy(p).addScaledVector(f, .3); olha.y = 1.1; break;
    case 'alto': out.copy(p).addScaledVector(f, -2.8).addScaledVector(s, 1.3 * lado); out.y = areaAtual === 'patio' ? 3.2 : 2.4; olha.copy(p).addScaledVector(f, .8); olha.y = .9; break;
    case 'baixo': if (areaAtual === 'sala') return candidata('frente', out, olha); out.copy(p).addScaledVector(f, 2.6).addScaledVector(s, .8 * lado); out.y = .45; olha.copy(p); olha.y = 1.35; break;
  }
}
function prende(out) {
  const a = escola.areas[areaAtual]; const m = .25;
  out.x = Math.max(a.x1 + m, Math.min(a.x2 - m, out.x)); out.z = Math.max(a.z1 + m, Math.min(a.z2 - m, out.z)); out.y = Math.min(a.teto, out.y);
}
// a câmera só pode ficar dentro de algum ambiente e sem parede entre ela e o Chris
function dentro(x, z) { for (const k in escola.areas) { const a = escola.areas[k]; if (x > a.x1 + .2 && x < a.x2 - .2 && z > a.z1 + .2 && z < a.z2 - .2) return a; } return null; }
function cruza(ax, az, bx, bz, cx, cz, dx, dz) {
  const d = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx); if (Math.abs(d) < 1e-9) return false;
  const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / d, u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / d;
  return t > 0 && t < 1 && u >= 0 && u <= 1;
}
function livre(x, z) {
  const px = chris.position.x, pz = chris.position.z;
  if (!dentro(x, z)) return false;
  for (const w of escola.paredes) if (cruza(px, pz, x, z, w[0], w[1], w[2], w[3])) return false;
  return true;
}
const ANGS = [0, .25, -.25, .5, -.5, .75, -.75]; // sempre de frente (no máximo um pouco de lado)
function ajustaPosicao(out) {
  const px = chris.position.x, pz = chris.position.z, ox = out.x - px, oz = out.z - pz;
  for (const esc of [1, .85, .7, .58]) for (const a of ANGS) {
    const c = Math.cos(a), s = Math.sin(a), x = px + (ox * c - oz * s) * esc, z = pz + (ox * s + oz * c) * esc;
    if (Math.hypot(x - px, z - pz) < 1.1) continue;
    if (livre(x, z)) { out.x = x; out.z = z; const ar = dentro(x, z); out.y = Math.min(ar.teto, out.y); return true; }
  }
  return false;
}
function atualizaCamera(dt, agora) {
  if (fala.ativa && modo !== 'frente' && modo !== 'baixo') { modo = 'frente'; modoAte = agora + 6000; }
  if (agora > modoAte) { modo = MODOS[Math.floor(Math.random() * MODOS.length)]; modoAte = agora + 7000 + Math.random() * 7000; }
  candidata(modo, v1, v2);
  if (!ajustaPosicao(v1)) { v1.copy(camPos); } // sem lugar de frente agora (porta): a câmera espera onde está
  if (!camIni) { camPos.copy(v1); camOlha.copy(v2); camIni = true; }
  // se a câmera atual ficou atrás de uma parede, corta direto (sem atravessar)
  if (!livre(camPos.x, camPos.z)) camPos.copy(v1);
  const k = Math.min(1, dt * 3.2);
  const nx = camPos.x + (v1.x - camPos.x) * k, nz = camPos.z + (v1.z - camPos.z) * k;
  if (livre(nx, nz)) { camPos.x = nx; camPos.z = nz; } else { camPos.x = v1.x; camPos.z = v1.z; }
  camPos.y += (v1.y - camPos.y) * k;
  camOlha.lerp(v2, Math.min(1, dt * 3));
  camera.position.copy(camPos); camera.lookAt(camOlha);
}

// ---------------- textos na tela
let lugarTimer = null;
function mostraLugar(nome) { const e = $('lugar'); e.textContent = '📍 ' + nome; e.classList.add('vis'); clearTimeout(lugarTimer); lugarTimer = setTimeout(() => e.classList.remove('vis'), 5000); }
const esc = (t) => String(t || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function urlServ(u) { if (!u) return ''; if (/^https?:|^data:|^blob:/.test(u)) return u; return SERVIDOR + u; }
function mostraBilhete(it) {
  const b = $('bilhete');
  if (!it || it.tipo === 'monologo') { b.classList.remove('vis'); return; }
  const foto = it.foto ? urlServ('/foto?u=' + encodeURIComponent(it.foto)) : '';
  const img = it.giftImg ? `<img class="gift" src="${esc(urlServ(it.giftImg))}">${it.qtd > 1 ? `<b class="x">x${it.qtd}</b>` : ''}` : '';
  const txt = it.tipo === 'presente' ? '' : it.tipo === 'chegada' ? 'entrou na escola' : esc(it.texto);
  b.innerHTML = `<div class="fita"></div><div class="lin">${foto ? `<img class="av" src="${esc(foto)}" onerror="this.style.visibility='hidden'">` : '<div class="av vazio">🙂</div>'}<div class="tx"><b>${esc(it.nome)}</b>${txt ? `<span>${txt}</span>` : ''}</div>${img}</div>`;
  b.classList.add('vis');
}
function mostraResposta(t) { const r = $("resposta"); r.classList.remove("vis"); return; if (!t) { r.classList.remove('vis'); return; } r.textContent = t; r.classList.add('vis'); }

// ---------------- som (música dos anos 80 feita no próprio jogo + voz)
const som = criaSom();
const fala = { ativa: false, paraNaFala: false, item: null, inicio: 0, fim: 0 };
const audio = new Audio(); audio.preload = 'auto'; audio.volume = 1;
let analisador = null, dadosAn = null;
function ligaAnalisador() {
  return; // a voz toca direto (passar pelo AudioContext deixava o som mudo em alguns celulares)
  if (analisador || !som.ctx) return;
  try { const src = som.ctx.createMediaElementSource(audio); analisador = som.ctx.createAnalyser(); analisador.fftSize = 512; dadosAn = new Uint8Array(analisador.fftSize); src.connect(analisador); analisador.connect(som.ctx.destination); } catch (e) { analisador = null; }
}
let falaVozSint = false;
const GESTO_GRANDE = { danca: 3800, comemorar: 2600, susto: 1600 };
function tocaFala(it) {
  fala.ativa = true; fala.item = it; fala.inicio = performance.now();
  fala.paraNaFala = it.tipo === 'presente' || Math.random() < .35;
  mostraBilhete(it); mostraResposta(it.resposta);
  if (corpo) {
    const g = it.gesto || (it.tipo === 'presente' ? (it.valor >= 30 ? 'danca' : 'comemorar') : it.tipo === 'chegada' ? 'acenar' : 'falar');
    corpo.gesto(g);
    if (GESTO_GRANDE[g]) seguraAte = performance.now() + GESTO_GRANDE[g];
    if (g !== 'falar') setTimeout(() => { if (fala.ativa && corpo) corpo.gesto('falar'); }, (GESTO_GRANDE[g] || 1800));
  }
  som.abaixa(true);
  const termina = () => {
    if (!fala.ativa || fala.item !== it) return;
    fala.ativa = false; falaVozSint = false; som.abaixa(false);
    if (corpo) { corpo.estado.bocaAlvo = 0; if (corpo.estado.gesto === 'falar') corpo.gesto('olhar'); }
    setTimeout(() => { if (!fala.ativa) { mostraResposta(''); mostraBilhete(null); } }, 1600);
    rede.terminou(it);
  };
  const porTexto = Math.min(20000, 1500 + (it.resposta || '').length * 70);
  if (it.audio) {
    ligaAnalisador();
    audio.src = urlServ(it.audio); audio.onended = termina; audio.onerror = () => { vozSintetica(it.resposta, termina); };
    audio.play().catch(() => vozSintetica(it.resposta, termina));
    setTimeout(termina, 45000);
  } else vozSintetica(it.resposta, termina, porTexto);
}
function vozSintetica(t, fimReal, max = 20000) {
  falaVozSint = true;
  // o balão fica na tela pelo menos o tempo de ler, mesmo se o celular não tiver voz
  const ini = performance.now(), minimo = 1500 + String(t || '').length * 60;
  const fim = () => { const falta = minimo - (performance.now() - ini); if (falta > 0) setTimeout(fimReal, falta); else fimReal(); };
  try {
    const u = new SpeechSynthesisUtterance(t); u.lang = 'pt-BR'; u.rate = 1.08; u.pitch = 1.25;
    const vs = speechSynthesis.getVoices().filter(v => /pt[-_]BR/i.test(v.lang)); if (vs.length) u.voice = vs.find(v => /male|masc|antonio|daniel/i.test(v.name)) || vs[0];
    u.onend = fim; u.onerror = fim; speechSynthesis.cancel(); speechSynthesis.speak(u);
  } catch { }
  setTimeout(fim, max);
}
function boca(dt) {
  if (!corpo) return; corpo.estado.bocaAlvo = 0; return; // boca parada (fica mais natural neste modelo)
  if (!fala.ativa) { corpo.estado.bocaAlvo = 0; return; }
  if (analisador && !audio.paused && !falaVozSint) {
    analisador.getByteTimeDomainData(dadosAn); let s = 0; for (let i = 0; i < dadosAn.length; i++) { const v = (dadosAn[i] - 128) / 128; s += v * v; }
    const rms = Math.sqrt(s / dadosAn.length); corpo.estado.bocaAlvo = Math.max(0, Math.min(1, (rms - .015) * 9));
  } else {
    const t = performance.now() / 1000; corpo.estado.bocaAlvo = Math.max(0, Math.sin(t * 17) * .5 + Math.sin(t * 7.3) * .4 + .25);
  }
}

// ---------------- ligação com o servidor (live do TikTok)
const fila = [];
const rede = {
  socket: null, teste: false, local: false,
  terminou(it) { if (this.socket && it.id) this.socket.emit('falou', { id: it.id }); },
};
function estado(txt, ok) { const e = $('estado'); e.textContent = txt; e.className = ok ? 'ok vis' : 'vis'; clearTimeout(estado.t); estado.t = setTimeout(() => e.classList.remove('vis'), ok ? 5000 : 12000); }
function recebe(it) { fila.push(it); if (fila.length > 6) fila.splice(0, fila.length - 6); }
function conecta(usuario, teste) {
  if (rede.socket) { try { rede.socket.disconnect(); } catch { } rede.socket = null; }
  rede.teste = teste; rede.local = false;
  if (!SERVIDOR || typeof io !== 'function') { if (teste) return testeLocal(); estado('Coloque o endereço do servidor em Configurações'); return; }
  estado('Ligando no servidor…');
  const s = io(SERVIDOR, { transports: ['websocket', 'polling'], reconnection: true, timeout: 20000 });
  rede.socket = s;
  let ligou = false;
  s.on('connect', () => { ligou = true; s.emit('iniciar', { usuario, teste, versao: VERSAO }); s.emit('lugar', escola.areas[areaAtual].nome); });
  s.on('status', (d) => estado(d.texto, d.ok));
  s.on('fala', recebe);
  s.on('connect_error', () => { if (!ligou && teste) { s.disconnect(); rede.socket = null; testeLocal(); } else estado('Servidor não respondeu (no plano grátis ele pode levar 1 minuto para acordar)…'); });
}
// modo teste sem servidor: frases prontas e voz do celular
const TESTE_LOCAL = [
  ['maria_lu', 'Oi Chris! Tudo bem?', 'Oi, Maria! Tudo bem, até agora ninguém me mandou pra diretoria. Hoje promete!', 'acenar'],
  ['joao77', 'Cadê o Greg?', 'O Greg tá no clube de xadrez. Ele diz que é estratégia, eu acho que é medo do Caruso.', 'ombros'],
  ['bia_santos', 'Seu pai é pão duro?', 'Pão-duro? Meu pai sabe quanto custa cada folha de papel higiênico. Ele conta, Bia. Ele conta!', 'facepalm'],
  ['carlos.ff', 'O Caruso tá vindo!', 'O Caruso?! Onde?! Ah, não, Carlos, não brinca com isso... meu coração não aguenta!', 'susto'],
  ['ana_paula', 'Dança aí Chris', 'Tá bom, Ana, mas se a minha mãe ver isso aqui eu tô encrencado!', 'danca'],
  ['rafa_gamer', 'Sua irmã é chata?', 'A Tonya? Ela faz cara de anjinho e quem leva a bronca sou eu. Sempre eu!', 'cintura'],
];
let testeK = 0, testeTimer = null;
function testeLocal() {
  rede.local = true; estado('Modo teste sem servidor (frases de exemplo e voz do celular)', true);
  clearInterval(testeTimer);
  const tick = () => { const [n, t, r, g] = TESTE_LOCAL[testeK++ % TESTE_LOCAL.length]; recebe({ tipo: 'comentario', nome: n, texto: t, resposta: r, gesto: g }); };
  setTimeout(tick, 1500); testeTimer = setInterval(tick, 14000);
}
function proximaFala() { if (fala.ativa || !fila.length || !corpo) return; tocaFala(fila.shift()); }

// ---------------- tela inicial
function abreInicio() { $('inicio').style.display = 'flex'; }
function iniciar(teste) {
  const u = limpaUsuario($('usu').value);
  if (!teste && !u) { $('aviso').textContent = 'Digite o @ da conta que vai fazer a live.'; return; }
  guarda.salvar('usuario', u);
  som.liga(); ligaAnalisador();
  $('inicio').style.display = 'none';
  $('botoesTeste').style.display = teste ? 'flex' : 'none'; document.body.classList.toggle('teste', !!teste);
  conecta(u, teste);
  mostraLugar(escola.areas[areaAtual].nome);
}
$('usu').value = guarda.ler('usuario', '');
$('srv').value = SERVIDOR;
$('btnLive').onclick = () => iniciar(false);
$('btnTeste').onclick = () => iniciar(true);
$('btnConfig').onclick = () => { $('config').style.display = $('config').style.display === 'block' ? 'none' : 'block'; };
$('btnSalvarSrv').onclick = async () => {
  SERVIDOR = limpaUrl($('srv').value); $('srv').value = SERVIDOR; guarda.salvar('servidor', SERVIDOR);
  $('srvOk').textContent = 'testando…';
  try { const r = await fetch(SERVIDOR + '/status', { cache: 'no-store' }); const j = await r.json(); $('srvOk').textContent = '✔ servidor funcionando' + (j.ia ? ' · IA: ' + j.ia : '') + (j.voz ? ' · voz: ' + j.voz : ''); } catch { $('srvOk').textContent = '✖ não respondeu (se for Render grátis, espere 1 minuto e tente de novo)'; }
};
$('engrenagem').onclick = () => { if (rede.socket) { rede.socket.disconnect(); rede.socket = null; } clearInterval(testeTimer); fila.length = 0; abreInicio(); };
// botões do modo teste
$('tComentario').onclick = () => { if (rede.socket) rede.socket.emit('testeComentario', $('tTexto').value || 'Oi Chris, tudo bem?'); else recebe({ tipo: 'comentario', nome: 'teste', texto: $('tTexto').value || 'Oi Chris!', resposta: 'Oi! Tô testando aqui no corredor, sem a diretora ver.', gesto: 'acenar' }); };
$('tPresente').onclick = () => { if (rede.socket) rede.socket.emit('testePresente'); else recebe({ tipo: 'presente', nome: 'teste', resposta: 'Valeu demais, teste! Meu pai já ia perguntar quanto custou!', gesto: 'comemorar' }); };
$('tGrande').onclick = () => { if (rede.socket) rede.socket.emit('testePresente', { grande: true }); else recebe({ tipo: 'presente', nome: 'teste', valor: 100, resposta: 'Caramba! Se meu pai visse isso ia calcular na conta de luz!', gesto: 'danca' }); };
// abre direto pelo link (?u=arroba&auto=1)
const QS = new URLSearchParams(location.search);
if (QS.get('u') || QS.get('usuario')) $('usu').value = limpaUsuario(QS.get('u') || QS.get('usuario'));
if (QS.get('servidor')) { SERVIDOR = limpaUrl(QS.get('servidor')); $('srv').value = SERVIDOR; }
if (QS.get('auto') === '1') setTimeout(() => iniciar(QS.get('teste') === '1'), 300);

// bilhete acompanha a cabeça do Chris na tela
const cabeca = new THREE.Vector3();
function posBilhete() {
  const b = $('bilhete'); if (!b.classList.contains('vis')) return;
  cabeca.set(chris.position.x, 1.82, chris.position.z).project(camera);
  const w = window.innerWidth, h = window.innerHeight, bw = b.offsetWidth, bh = b.offsetHeight;
  let x = (cabeca.x * .5 + .5) * w, y = (-cabeca.y * .5 + .5) * h - 14;
  const topo = 12 + bh; y = Math.max(topo, Math.min(h * .55, y));
  x = Math.max(bw / 2 + 8, Math.min(w - bw / 2 - 8, x));
  b.style.left = x.toFixed(1) + 'px'; b.style.top = y.toFixed(1) + 'px';
}
// ---------------- laço principal
const relogio = new THREE.Clock();
const VEL_DEBUG = Math.max(1, Math.min(4, Number(new URLSearchParams(location.search).get('vel')) || 1));
let tTotal = 0;
function quadro() {
  const dt = Math.min(.05, relogio.getDelta()) * VEL_DEBUG; tTotal += dt; const agora = performance.now();
  anda(dt, agora);
  proximaFala();
  if (corpo) { boca(dt); corpo.update(dt); if (corpo.estado.velocidade > .3) som.passos(corpo.estado.fase); }
  for (const f of escola.animados) f(tTotal, dt);
  atualizaCamera(dt, agora);
  posBilhete();
  renderer.render(cena, camera);
  requestAnimationFrame(quadro);
}
requestAnimationFrame(quadro);
window.__chris = { chris, camera, fila, recebe, escola, get corpo() { return corpo; }, set modo(m) { modo = m; modoAte = performance.now() + 1e9; }, pula(i) { chris.position.set(P[i][0], 0, P[i][1]); alvo = (i + 1) % P.length; camIni = false; areaAtual = escola.areaDe(P[i][0], P[i][1]); } };
