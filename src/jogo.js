// Chris na Escola — jogo principal (cena, caminhada, câmera, falas e ligação com a live)
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { criaAnimador } from './animador.js';
import { criaNPCs, poeMochila } from './npcs.js';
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
let corpo = null; // animador do Chris (Mixamo)
const sombra = new THREE.Mesh(new THREE.PlaneGeometry(.9, .9), new THREE.MeshBasicMaterial({ map: T.sombra(), transparent: true, depthWrite: false }));
sombra.rotation.x = -Math.PI / 2; sombra.position.y = .015; chris.add(sombra);
let npcs = null;
const carregador = new GLTFLoader();
const carrega = (u) => new Promise((ok, erro) => carregador.load(u, ok, undefined, erro));
carrega('modelos/chris.glb').then(async (g) => {
  const gChrisLimpo = { scene: g.scene.clone(true), animations: g.animations }; // cópia parada (molde para os alunos)
  const m = g.scene;
  m.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; if (o.material) { o.material.roughness = .8; o.material.envMapIntensity = .55; } } });
  corpo = criaAnimador(g);
  const [mo1, mo2] = await Promise.all([carrega('modelos/mochila.glb').catch(() => null), carrega('modelos/mochila2.glb').catch(() => null)]);
  if (mo1) poeMochila(m, mo1.scene, { altura: .42 });
  chris.add(m);
  $('carregando').style.display = 'none';
  // alunos (carregam depois, sem travar o começo)
  try {
    const [gA, gZ] = await Promise.all([carrega('modelos/aluno.glb'), carrega('modelos/zelador.glb').catch(() => null)]);
    npcs = criaNPCs(cena, gA, gChrisLimpo, [mo1, mo2].filter(Boolean).map((x) => x.scene), gZ);
  } catch (e) { console.warn('alunos', e); }
}).catch((e) => { $('carregando').textContent = 'Não consegui abrir o personagem: ' + e.message; });

// ---------------- caminhada pela escola
const P = escola.percurso;
let alvo = 1, rumo = 0;
chris.position.set(P[0][0], 0, P[0][1]);
let areaAtual = 'corredor';
function anguloPara(dx, dz) { return Math.atan2(dx, dz); }
function giraPara(a, alvoA, k) { let d = alvoA - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; }
function anda(dt) {
  if (!corpo) return;
  if (!corpo.andando) {
    // parado (conversando, dançando, levando torta): fica de frente para a câmera
    rumo = giraPara(rumo, Math.atan2(camera.position.x - chris.position.x, camera.position.z - chris.position.z), Math.min(1, dt * (corpo.est.modo === 'torta' || corpo.est.modo === 'levantar' ? .6 : 3)));
  } else {
    const [tx, tz] = P[alvo];
    const dx = tx - chris.position.x, dz = tz - chris.position.z, d = Math.hypot(dx, dz);
    const ang = anguloPara(dx, dz);
    rumo = giraPara(rumo, ang, Math.min(1, dt * 3.5));
    const passo = Math.min(d, corpo.est.vel * dt * Math.max(.3, Math.cos(Math.min(1.4, Math.abs(giraPara(0, ang - rumo, 1))))));
    chris.position.x += Math.sin(rumo) * passo; chris.position.z += Math.cos(rumo) * passo;
    if (d < .3) alvo = (alvo + 1) % P.length;
  }
  chris.rotation.y = rumo;
  const a = escola.areaDe(chris.position.x, chris.position.z);
  if (a !== areaAtual) { areaAtual = a; mostraLugar(escola.areas[a].nome); if (Math.random() < .5) som.sinal(); if (rede.socket) rede.socket.emit('lugar', escola.areas[a].nome); }
}

// ---------------- câmera (troca de ângulo sozinha; de frente quando ele fala)
const MODOS = ['frente'];
let modo = 'frente', modoAte = 0, camPos = new THREE.Vector3(), camOlha = new THREE.Vector3(), camIni = false;
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
const _cab = new THREE.Vector3(); let _chSuave = 1.5;
function alturaCabeca() { // altura da cabeça (segue quando ele cai e levanta)
  if (corpo && corpo.cabeca) { corpo.cabeca.getWorldPosition(_cab); _chSuave += (_cab.y - _chSuave) * .15; }
  return _chSuave;
}
function candidata(m, out, olha) {
  const p = chris.position, f = new THREE.Vector3(Math.sin(rumo), 0, Math.cos(rumo)), s = new THREE.Vector3(f.z, 0, -f.x);
  const lado = (Math.floor(performance.now() / 20000) % 2) ? 1 : -1;
  const close = fala.ativa;
  switch (m) {
    case 'segue': out.copy(p).addScaledVector(f, -3.3).addScaledVector(s, .8 * lado); out.y = 1.85; olha.copy(p).addScaledVector(f, 1.6); olha.y = 1.25; break;
    case 'frente': { const ch = alturaCabeca(); const caido = ch < 1.1; out.copy(p).addScaledVector(f, caido ? 2.8 : close ? 2.0 : 2.6).addScaledVector(s, .15 * lado); out.y = caido ? Math.max(.8, ch + .45) : ch + (close ? .03 : .07); olha.copy(p); olha.y = caido ? Math.max(.25, ch - .1) : ch - (close ? .2 : .37); break; }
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
  if (window.__camSegue) { const [a, d, h] = window.__camSegue, r = rumo + a, p = chris.position; camera.position.set(p.x + Math.sin(r) * d, h, p.z + Math.cos(r) * d); camera.lookAt(p.x, 1.1, p.z); return; }
  if (window.__camFixa) { const c = window.__camFixa; camera.position.set(c[0], c[1], c[2]); camera.lookAt(c[3], c[4], c[5]); return; }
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
// ----- torta na cara
const cremeMat = new THREE.MeshLambertMaterial({ color: 0xfffaf0, emissive: 0x222018, transparent: true });
let cremes = [], cremeAte = 0;
function jogaTorta(aoAcertar) {
  const torta = new THREE.Group();
  const prato = new THREE.Mesh(new THREE.CylinderGeometry(.13, .11, .03, 20), new THREE.MeshLambertMaterial({ color: 0xc9c9c9 }));
  const massa = new THREE.Mesh(new THREE.CylinderGeometry(.12, .12, .04, 20), new THREE.MeshLambertMaterial({ color: 0xd9a35b })); massa.position.y = .03;
  const creme = new THREE.Mesh(new THREE.SphereGeometry(.12, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), cremeMat); creme.scale.y = .5; creme.position.y = .05;
  const cereja = new THREE.Mesh(new THREE.SphereGeometry(.022, 10, 8), new THREE.MeshLambertMaterial({ color: 0xc0102a })); cereja.position.y = .11;
  torta.add(prato, massa, creme, cereja); cena.add(torta);
  const ini = camera.position.clone().add(new THREE.Vector3(0, -.25, 0)), t0 = performance.now();
  const alvo = () => { const c = new THREE.Vector3(); (corpo.cabeca || chris).getWorldPosition(c); c.y += .08; c.x += Math.sin(rumo) * .12; c.z += Math.cos(rumo) * .12; return c; };
  som.zum();
  const voa = () => {
    const k = Math.min(1, (performance.now() - t0) / 550), fim = alvo();
    torta.position.lerpVectors(ini, fim, k); torta.position.y += Math.sin(k * Math.PI) * .25;
    torta.lookAt(fim); torta.rotateX(Math.PI / 2 * k); // vira a parte do creme para o rosto
    if (k < 1) return requestAnimationFrame(voa);
    cena.remove(torta); sujaRosto(); som.splat(); aoAcertar && aoAcertar();
  };
  voa();
}
function sujaRosto() {
  limpaRosto(); if (!corpo.cabeca) return;
  const c = new THREE.Vector3(); corpo.cabeca.getWorldPosition(c);
  const f = new THREE.Vector3(Math.sin(rumo), 0, Math.cos(rumo)), l = new THREE.Vector3(f.z, 0, -f.x);
  for (let i = 0; i < 7; i++) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(.022 + Math.random() * .022, 10, 8), cremeMat);
    m.position.copy(c).addScaledVector(f, .095 + Math.random() * .015).addScaledVector(l, (Math.random() - .5) * .11); m.position.y += .04 + Math.random() * .11;
    m.scale.set(1, 1, .45); m.lookAt(m.position.clone().add(f)); cena.add(m); corpo.cabeca.attach(m); cremes.push(m);
  }
  cremeMat.opacity = 1; cremeAte = performance.now() + 12000;
}
function limpaRosto() { for (const m of cremes) m.parent && m.parent.remove(m); cremes = []; }
function atualizaCreme() { if (!cremes.length) return; const falta = cremeAte - performance.now(); if (falta < 1500) cremeMat.opacity = Math.max(0, falta / 1500); if (falta <= 0) limpaRosto(); }

// ----- cena da torta: ele começa a dar boas-vindas, é interrompido pela torta, cai, levanta e reclama
const audio0 = new Audio(); audio0.preload = 'auto';
function cenaTorta(it, depois) {
  corpo.falar();
  let disparou = false;
  const dispara = () => {
    if (disparou) return; disparou = true;
    jogaTorta(() => {
      try { audio0.pause(); } catch { } try { speechSynthesis.cancel(); } catch { }
      som.cenaTorta(true); corpo.torta(() => { setTimeout(() => { som.cenaTorta(false); depois(); }, 400); });
    });
  };
  // a torta sai no meio da frase (sem esperar ele terminar)
  if (it.audio0) {
    audio0.src = urlServ(it.audio0);
    audio0.ontimeupdate = () => { if (audio0.duration && audio0.currentTime > Math.min(1.7, audio0.duration * .5)) dispara(); };
    audio0.onended = dispara; audio0.onerror = dispara;
    audio0.play().catch(() => setTimeout(dispara, 400));
  } else if (it.resposta0) { try { const u = new SpeechSynthesisUtterance(it.resposta0); u.lang = 'pt-BR'; speechSynthesis.speak(u); } catch { } setTimeout(dispara, 1600); }
  else setTimeout(dispara, 300);
  setTimeout(dispara, 4000); // garantia
}
function tocaFala(it) {
  fala.ativa = true; fala.item = it; fala.inicio = performance.now();
  mostraBilhete(it); mostraResposta('');
  let comVoz = true;
  if (corpo) {
    if (it.acao === 'torta') { comVoz = false; cenaTorta(it, falaAgora); }
    else if (it.acao === 'rosa') corpo.dancar(9);
    else if (it.tipo === 'presente') corpo.estrela();
    else if (it.tipo === 'comentario') { if (it.gesto === 'susto') corpo.guarda(); else if (it.gesto === 'danca') corpo.dancar(6); else corpo.falar(); }
    // monólogo e boas-vindas: ele continua andando enquanto fala
  }
  som.abaixa(true);
  const termina = () => {
    if (!fala.ativa || fala.item !== it) return;
    fala.ativa = false; falaVozSint = false; som.abaixa(false);
    if (corpo) corpo.pararDeFalar();
    setTimeout(() => { if (!fala.ativa) mostraBilhete(null); }, 1600);
    rede.terminou(it);
  };
  const porTexto = Math.min(20000, 1500 + (it.resposta || '').length * 70);
  function falaAgora() {
    if (it.audio) {
      audio.src = urlServ(it.audio); audio.onended = termina; audio.onerror = () => { vozSintetica(it.resposta, termina); };
      audio.play().catch(() => vozSintetica(it.resposta, termina));
      setTimeout(termina, 45000);
    } else vozSintetica(it.resposta, termina, porTexto);
  }
  if (comVoz) falaAgora();
}
function vozSintetica(t, fimReal, max = 20000) {
  falaVozSint = true;
  const ini = performance.now(), minimo = 1500 + String(t || '').length * 60;
  const fim = () => { const falta = minimo - (performance.now() - ini); if (falta > 0) setTimeout(fimReal, falta); else fimReal(); };
  try {
    const u = new SpeechSynthesisUtterance(t); u.lang = 'pt-BR'; u.rate = 1.08; u.pitch = 1.25;
    const vs = speechSynthesis.getVoices().filter(v => /pt[-_]BR/i.test(v.lang)); if (vs.length) u.voice = vs.find(v => /male|masc|antonio|daniel/i.test(v.name)) || vs[0];
    u.onend = fim; u.onerror = fim; speechSynthesis.cancel(); speechSynthesis.speak(u);
  } catch { }
  setTimeout(fim, max);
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
function proximaFala() { if (fala.ativa || !fila.length || !corpo || corpo.ocupado) return; tocaFala(fila.shift()); }

// ---------------- tela inicial
function abreInicio() { $('inicio').style.display = 'flex'; }
function iniciar(teste) {
  const u = limpaUsuario($('usu').value);
  if (!teste && !u) { $('aviso').textContent = 'Digite o @ da conta que vai fazer a live.'; return; }
  guarda.salvar('usuario', u);
  som.liga();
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
$('tRosa').onclick = () => { if (rede.socket) rede.socket.emit('testePresente', { acao: 'rosa' }); else recebe({ tipo: 'presente', acao: 'rosa', nome: 'teste', resposta: 'Valeu demais, teste! Meu pai já ia perguntar quanto custou! Olha a dancinha!' }); };
$('tTorta').onclick = () => { if (rede.socket) rede.socket.emit('testePresente', { acao: 'torta' }); else recebe({ tipo: 'presente', acao: 'torta', nome: 'teste', resposta: 'Teste! Torta na minha cara?! Minha mãe vai me matar por causa dessa camisa!' }); };
$('tGrande').onclick = () => { if (rede.socket) rede.socket.emit('testePresente', { acao: 'outro', grande: true }); else recebe({ tipo: 'presente', acao: 'outro', nome: 'teste', valor: 100, resposta: 'Caramba! Se meu pai visse isso ia calcular na conta de luz!' }); };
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
  const topo = h * .18 + bh; y = Math.max(topo, Math.min(h * .6, y));
  x = Math.max(bw / 2 + 8, Math.min(w - bw / 2 - 8, x));
  b.style.left = x.toFixed(1) + 'px'; b.style.top = y.toFixed(1) + 'px';
}
// ---------------- laço principal
const relogio = new THREE.Clock();
const VEL_DEBUG = Math.max(1, Math.min(4, Number(new URLSearchParams(location.search).get('vel')) || 1));
let tTotal = 0;
function quadro() {
  const dt = Math.min(.05, relogio.getDelta()) * VEL_DEBUG; tTotal += dt; const agora = performance.now();
  anda(dt);
  proximaFala();
  if (corpo) corpo.update(dt);
  if (npcs) npcs.update(dt, areaAtual, chris.position);
  atualizaCreme();
  for (const f of escola.animados) f(tTotal, dt);
  atualizaCamera(dt, agora);
  posBilhete();
  renderer.render(cena, camera);
  requestAnimationFrame(quadro);
}
requestAnimationFrame(quadro);
window.__chris = { chris, camera, fila, recebe, escola, get npcs() { return npcs; }, get corpo() { return corpo; }, set modo(m) { modo = m; modoAte = performance.now() + 1e9; }, pula(i) { chris.position.set(P[i][0], 0, P[i][1]); alvo = (i + 1) % P.length; camIni = false; areaAtual = escola.areaDe(P[i][0], P[i][1]); } };
