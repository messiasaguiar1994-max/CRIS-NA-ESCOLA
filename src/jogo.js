// Chris no Baile da Escola — jogo para o PC (TikTok LIVE Studio / OBS)
// O Chris enfeita o baile da escola (teclado ou piloto automático) e conversa com o chat.
// Cada diamante traz um ajudante com o nome e a foto de quem mandou.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { criaAnimador, VEL_ANDAR, VEL_AGACHADO } from './animador.js';
import { criaNPCs, poeMochila } from './npcs.js';
import { criaEscola } from './escola.js';
import { criaBaile } from './baile.js';
import { criaAjudantes } from './ajudantes.js';
import { criaChico } from './chico.js';
import * as T from './texturas.js';
import { criaSom } from './som.js';

const $ = (id) => document.getElementById(id);
const VERSAO = '2.0-baile';

// ---------------- configuração guardada no computador
const guarda = {
  ler(k, p) { try { const v = localStorage.getItem('chris_' + k); return v == null ? p : v; } catch { return p; } },
  salvar(k, v) { try { localStorage.setItem('chris_' + k, v); } catch { } },
};
const limpaUrl = (u) => { u = String(u || '').trim().replace(/\/+$/, ''); if (u && !/^https?:\/\//.test(u)) u = 'https://' + u; return u; };
const limpaUsuario = (u) => String(u || '').trim().replace(/^@+/, '').replace(/\s+/g, '').toLowerCase();
// aberto pelo próprio servidor (link do PC): usa o mesmo endereço
const MESMO = /^https?:$/.test(location.protocol) && !/^(localhost|127\.)/.test(location.hostname) ? location.origin : '';
let SERVIDOR = limpaUrl(guarda.ler('servidor', '') || MESMO || window.SERVIDOR_PADRAO || '');

// ---------------- palco em pé (9:16) no meio da janela
const palco = $('palco');
const tela = $('jogo');
const renderer = new THREE.WebGLRenderer({ canvas: tela, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.08;
const cena = new THREE.Scene();
cena.fog = new THREE.Fog(0xcfd6dc, 40, 150);
const camera = new THREE.PerspectiveCamera(56, 9 / 16, .05, 400);
const hemi = new THREE.HemisphereLight(0xfff4e2, 0x5c5040, 1.55); cena.add(hemi);
const sol = new THREE.DirectionalLight(0xfff0d8, 1.6); sol.position.set(12, 20, 8); cena.add(sol);
const preenche = new THREE.DirectionalLight(0xd8e6ff, .5); preenche.position.set(-10, 6, -12); cena.add(preenche);
const pmrem = new THREE.PMREMGenerator(renderer);
cena.environment = pmrem.fromScene(new RoomEnvironment(), .04).texture;
const escola = criaEscola(cena, { baile: true });

function ajustaTamanho() {
  let h = window.innerHeight, w = Math.round(h * 9 / 16);
  if (w > window.innerWidth) { w = window.innerWidth; h = Math.round(w * 16 / 9); }
  palco.style.width = w + 'px'; palco.style.height = h + 'px'; palco.style.setProperty('--u', (w / 100) + 'px');
  renderer.setSize(w, h, false);
  camera.aspect = w / h; camera.updateProjectionMatrix();
}
window.addEventListener('resize', ajustaTamanho); ajustaTamanho();

// ---------------- som
const som = criaSom();
const chico = criaChico();

// ---------------- o baile (enfeites, barra, festa)
const fotoUrl = (u) => (/^https?:/.test(u) ? urlServ('/foto?u=' + encodeURIComponent(u)) : urlServ(u));
const baile = criaBaile(cena, {
  aoMarco: (m) => { aviso(`${m.em} ${m.nome} pronto!`); som.sinal(); if (rede.socket) rede.socket.emit('marco', { nome: m.nome }); },
  aoFesta: (on, top, nivel) => festa(on, top, nivel),
  aoMudar: (i) => { if (rede.socket) rede.socket.emit('progresso', i); },
});

// ---------------- o Chris
const chris = new THREE.Group(); cena.add(chris);
let corpo = null, npcs = null, ajudantes = null;
const sombra = new THREE.Mesh(new THREE.PlaneGeometry(.9, .9), new THREE.MeshBasicMaterial({ map: T.sombra(), transparent: true, depthWrite: false }));
sombra.rotation.x = -Math.PI / 2; sombra.position.y = .015; chris.add(sombra);
const carregador = new GLTFLoader();
const carrega = (u) => new Promise((ok, erro) => carregador.load(u, ok, undefined, erro));
carrega('modelos/chris.glb').then(async (g) => {
  const gChrisLimpo = { scene: g.scene.clone(true), animations: g.animations };
  const m = g.scene;
  m.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; if (o.material) { o.material.roughness = .8; o.material.envMapIntensity = .55; } } });
  corpo = criaAnimador(g); corpo.parado();
  chris.add(m);
  $('carregando').style.display = 'none';
  try {
    const [gA, gZ, mo1, mo2] = await Promise.all([carrega('modelos/aluno.glb'), carrega('modelos/zelador.glb').catch(() => null), carrega('modelos/mochila.glb').catch(() => null), carrega('modelos/mochila2.glb').catch(() => null)]);
    npcs = criaNPCs(cena, gA, gChrisLimpo, [mo1, mo2].filter(Boolean).map((x) => x.scene), gZ, { semRefeitorio: true });
    ajudantes = criaAjudantes({ cena, gAluno: gA, gChris: gChrisLimpo, baile, fotoUrl, aoColocar: (h) => { if (ajudantes.foco.h === h || !ajudantes.foco.ativo) mostraAcao(h.nome, h.vaga, h.n); } });
  } catch (e) { console.warn('alunos', e); }
}).catch((e) => { $('carregando').textContent = 'Não consegui abrir o personagem: ' + e.message; });

// ---------------- andar com colisão (paredes e móveis)
chris.position.set(11, 0, 7.5);
let rumo = Math.PI, rumoParado = null, areaAtual = 'refeitorio';
const RAIO = .28;
function giraPara(a, alvoA, k) { let d = alvoA - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; }
function colide(x, z) {
  for (const [x1, z1, x2, z2] of escola.obstaculos) if (x > x1 - RAIO && x < x2 + RAIO && z > z1 - RAIO && z < z2 + RAIO) return true;
  for (const [ax, az, bx, bz] of escola.paredes) { // distância até o segmento da parede
    const vx = bx - ax, vz = bz - az, L = vx * vx + vz * vz; let t = L ? ((x - ax) * vx + (z - az) * vz) / L : 0; t = Math.max(0, Math.min(1, t));
    if (Math.hypot(x - (ax + vx * t), z - (az + vz * t)) < RAIO) return true;
  }
  return false;
}
function move(dx, dz) { // desliza nas paredes
  const p = chris.position;
  if (!colide(p.x + dx, p.z + dz)) { p.x += dx; p.z += dz; return true; }
  if (!colide(p.x + dx, p.z)) { p.x += dx; return false; }
  if (!colide(p.x, p.z + dz)) { p.z += dz; return false; }
  return false;
}
function atualizaArea() {
  const a = escola.areaDe(chris.position.x, chris.position.z);
  if (a !== areaAtual) { areaAtual = a; mostraLugar(escola.areas[a].nome); if (rede.socket) rede.socket.emit('lugar', escola.areas[a].nome); }
}

// ---------------- teclado
const tecla = {}; let piloto = guarda.ler('piloto2', '1') === '1', ultimaTecla = performance.now();
const TECLAS = { KeyW: 'f', ArrowUp: 'f', KeyS: 't', ArrowDown: 't', KeyA: 'e', ArrowLeft: 'e', KeyD: 'd', ArrowRight: 'd' };
addEventListener('keydown', (e) => {
  if (e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
  if ($('inicio').style.display !== 'none') return;
  ultimaTecla = performance.now();
  if (TECLAS[e.code]) { tecla[TECLAS[e.code]] = true; if (piloto) ligaPiloto(false); e.preventDefault(); }
  if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') { tecla.abaixa = true; if (piloto) ligaPiloto(false); }
  if (e.code === 'Space') { e.preventDefault(); if (piloto) ligaPiloto(false); pula(); }
  if (e.code === 'KeyE' && !e.repeat) { if (piloto) ligaPiloto(false); enfeitaAqui(); }
  if (e.code === 'KeyP' && !e.repeat) ligaPiloto(!piloto);
});
addEventListener('keyup', (e) => { if (TECLAS[e.code]) tecla[TECLAS[e.code]] = false; if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') tecla.abaixa = false; });
addEventListener('blur', () => { for (const k in tecla) tecla[k] = false; });
function ligaPiloto(sim) {
  piloto = sim; guarda.salvar('piloto2', sim ? '1' : '0');
  aviso(sim ? '🤖 Piloto automático ligado' : '🎮 Controle no teclado');
  ap.fase = 'escolhe'; ap.espera = 1; if (corpo && !sim) { corpo.segurar(false); if (corpo.livre) corpo.parado(); }
  if (corpo && sim && corpo.livre) corpo.andar();
}
function pula() { if (!corpo || !corpo.livre || corpo.est.modo === 'pular') return; corpo.segurar(false); corpo.pular(() => (andandoTeclado() ? corpo.andarJa() : corpo.parado())); }
const andandoTeclado = () => tecla.f || tecla.t || tecla.e || tecla.d;
function enfeitaAqui() {
  if (!corpo || !corpo.livre || baile.festa) return;
  const s = baile.reserva(chris.position); if (!s) return;
  corpo.segurar(false); corpo.colocar(() => { baile.enfeita(s); baile.pontua(1, 'Chris', ''); mostraAcao('Chris', s); }, () => (andandoTeclado() ? corpo.andarJa() : corpo.parado()), s.info.baixo);
}
let camYaw = Math.PI; // de onde a câmera olha no modo teclado
function controleTeclado(dt) {
  if (!corpo) return;
  const modo = corpo.est.modo;
  // câmera sempre de frente: W anda pra frente (vindo na direção da câmera), S anda de ré, A/D viram
  const ix = (tecla.d ? 1 : 0) - (tecla.e ? 1 : 0), iz = (tecla.f ? 1 : 0) - (tecla.t ? 1 : 0);
  if (ix && corpo.livre) rumo += ix * dt * 2.3;
  const movendo = iz;
  corpo.ritmo(iz < 0 ? -.75 : 1);
  if (!corpo.livre && modo !== 'pular') return; // dançando, levando torta, colocando enfeite
  if (modo === 'pular') { if (movendo) passoTeclado(iz, dt, VEL_ANDAR); return; }
  if (tecla.abaixa) { corpo.agachado(!!movendo); if (movendo) passoTeclado(iz, dt, VEL_AGACHADO * .9); return; }
  if (movendo) { if (modo !== 'andar') corpo.andarJa(); passoTeclado(iz, dt, VEL_ANDAR); }
  else if (modo === 'andar' || modo === 'agachado' || modo === 'agachado_andar') corpo.parado();
}
function passoTeclado(iz, dt, vel) {
  const v = iz > 0 ? vel : -vel * .55;
  move(Math.sin(rumo) * v * dt, Math.cos(rumo) * v * dt);
}

// ---------------- piloto automático: pega enfeite na caixa, leva e coloca; anda pelo salão
const ap = { fase: 'escolhe', alvo: null, rota: [], vaga: null, espera: 2 };
function rotaAte(dest) {
  const r = [], a = escola.areaDe(chris.position.x, chris.position.z);
  if (a === 'sala') r.push(new THREE.Vector3(-8, 0, -3), new THREE.Vector3(-8, 0, 0));
  if (a === 'patio') r.push(new THREE.Vector3(21, 0, 0), new THREE.Vector3(18.5, 0, 0));
  if (a !== 'refeitorio') r.push(new THREE.Vector3(10, 0, .3), new THREE.Vector3(10, 0, 3.4));
  r.push(dest); return r;
}
function pilotoAuto(dt) {
  if (!corpo || baile.festa) return;
  if (fala.ativa && fala.item && (fala.item.tipo === 'comentario' || fala.item.tipo === 'chegada')) return; // conversando: fica parado olhando pra câmera
  if (!corpo.livre) return;
  if (ap.fase === 'escolhe') {
    ap.espera -= dt; if (ap.espera > 0) { if (corpo.est.modo !== 'parado' && corpo.est.modo !== 'falar') corpo.parado(); return; }
    if (Math.random() < .7) { ap.fase = 'vaiCaixa'; ap.rota = rotaAte(new THREE.Vector3(8.2 + (Math.random() - .5) * .5, 0, 3.75)); }
    else { ap.fase = 'passeia'; ap.rota = rotaAte(new THREE.Vector3(7 + Math.random() * 8, 0, 4.5 + Math.random() * 7)); }
    corpo.andar();
  }
  if (ap.rota.length) {
    if (corpo.est.modo !== 'andar') corpo.andar();
    const p = ap.rota[0], dx = p.x - chris.position.x, dz = p.z - chris.position.z, d = Math.hypot(dx, dz);
    const ang = Math.atan2(dx, dz); rumo = giraPara(rumo, ang, Math.min(1, dt * 3.5));
    const v = corpo.est.vel * dt * Math.max(.3, Math.cos(Math.min(1.4, Math.abs(giraPara(0, ang - rumo, 1)))));
    const passo = Math.min(d, v);
    if (!move(Math.sin(rumo) * passo, Math.cos(rumo) * passo)) { ap.preso = (ap.preso || 0) + dt; if (ap.preso > 2.5) { ap.preso = 0; ap.rota.shift(); } } else ap.preso = 0;
    if (d < .25) ap.rota.shift();
    return;
  }
  // chegou
  if (ap.fase === 'passeia') { ap.fase = 'escolhe'; ap.espera = 2 + Math.random() * 4; corpo.parado(); return; }
  if (ap.fase === 'vaiCaixa') {
    rumo = giraPara(rumo, Math.atan2(8.2 - chris.position.x, 3.0 - chris.position.z), Math.min(1, dt * 6));
    ap.fase = 'pega'; ap.t = 0; corpo.agachado(false); return;
  }
  if (ap.fase === 'pega') { ap.t += dt; if (ap.t < 1.1) return; ap.vaga = baile.reserva(new THREE.Vector3(7 + Math.random() * 8, 0, 4 + Math.random() * 8)); if (!ap.vaga) { ap.fase = 'escolhe'; ap.espera = 5; return; } corpo.segurar(true); ap.fase = 'leva'; ap.rota = [ap.vaga.em.clone()]; corpo.andar(); return; }
  if (ap.fase === 'leva') { ap.fase = 'vira'; ap.t = 0; corpo.parado(); return; }
  if (ap.fase === 'vira') { ap.t += dt; rumo = giraPara(rumo, ap.vaga.yaw + Math.PI, Math.min(1, dt * 6)); if (ap.t < .5) return; const s = ap.vaga; corpo.segurar(false); corpo.colocar(() => { baile.enfeita(s); baile.pontua(1, 'Chris', ''); if (!(ajudantes && ajudantes.foco.ativo)) mostraAcao('Chris', s); }, () => corpo.parado(), s.info.baixo); ap.fase = 'escolhe'; ap.espera = 1.5 + Math.random() * 3; }
}
function anda(dt) {
  if (!corpo) return;
  // ocupado (torta, dança, estrela) ou conversando no piloto: vira uma vez para a câmera e fica firme
  const paraCamera = !corpo.livre && !['pular', 'colocar'].includes(corpo.est.modo) || ((piloto || emTorta) && corpo.est.modo === 'falar');
  if (paraCamera) {
    if (rumoParado === null) rumoParado = Math.atan2(camera.position.x - chris.position.x, camera.position.z - chris.position.z);
    rumo = giraPara(rumo, rumoParado, Math.min(1, dt * (corpo.est.modo === 'torta' || corpo.est.modo === 'levantar' ? .6 : 3)));
  } else {
    rumoParado = null;
    if (piloto) pilotoAuto(dt); else controleTeclado(dt);
    if (!piloto && performance.now() - ultimaTecla > 60000 && !andandoTeclado()) ligaPiloto(true);
  }
  chris.rotation.y = rumo;
  atualizaArea();
}

// ---------------- câmera (troca de ângulo sozinha; de frente quando ele fala)
const MODOS = ['frente'];
let modo = 'frente', modoAte = 0, camPos = new THREE.Vector3(), camOlha = new THREE.Vector3(), camIni = false;
const v1 = new THREE.Vector3(), v2 = new THREE.Vector3();
const _cab = new THREE.Vector3(); let _chSuave = 1.5;
function alturaCabeca() { // altura da cabeça (segue quando ele cai e levanta)
  if (corpo && corpo.cabeca) {
    const caindo = corpo.est.modo === 'torta' || corpo.est.modo === 'levantar' || corpo.est.modo === 'estrela';
    let alvoY = 1.5; if (caindo) { corpo.cabeca.getWorldPosition(_cab); alvoY = _cab.y; }
    _chSuave += (alvoY - _chSuave) * Math.min(1, (caindo ? 4 : 1.5) / 60);
  }
  return _chSuave;
}
function candidata(m, out, olha) {
  const p = chris.position, f = new THREE.Vector3(Math.sin(rumo), 0, Math.cos(rumo)), s = new THREE.Vector3(f.z, 0, -f.x);
  const lado = (Math.floor(performance.now() / 20000) % 2) ? 1 : -1;
  const close = fala.ativa;
  switch (m) {
    case 'segue': out.copy(p).addScaledVector(f, -3.3).addScaledVector(s, .8 * lado); out.y = 1.85; olha.copy(p).addScaledVector(f, 1.6); olha.y = 1.25; break;
    case 'frente': { const ch = alturaCabeca(); const caido = ch < 1.1; out.copy(p).addScaledVector(f, caido ? 3.2 : close ? 3.6 : 4.4).addScaledVector(s, .15 * lado); out.y = caido ? Math.max(.9, ch + .5) : ch + (close ? .45 : .7); olha.copy(p); olha.y = caido ? Math.max(.25, ch - .1) : ch - (close ? .1 : .2); break; }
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
let angAnt = 0, escAnt = 1;
function ajustaPosicao(out) {
  const px = chris.position.x, pz = chris.position.z, ox = out.x - px, oz = out.z - pz;
  const tenta = (a, esc) => { const c = Math.cos(a), s = Math.sin(a), x = px + (ox * c - oz * s) * esc, z = pz + (ox * s + oz * c) * esc;
    if (Math.hypot(x - px, z - pz) < 1.1 || !livre(x, z)) return false; out.x = x; out.z = z; out.y = Math.min(dentro(x, z).teto, out.y); angAnt = a; escAnt = esc; return true; };
  // de frente sempre que couber; se não, repete o último ângulo que funcionou (sem ficar pulando)
  if (tenta(0, 1)) return true;
  if (tenta(angAnt, escAnt)) return true;
  for (const esc of [1, .85, .7, .58]) for (const a of ANGS) if (tenta(a, esc)) return true;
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
  const k = 1 - Math.exp(-dt * (!piloto && corpo && corpo.est.modo.includes('andar') ? 4 : fala.ativa ? 1.6 : 2.4));
  const nx = camPos.x + (v1.x - camPos.x) * k, nz = camPos.z + (v1.z - camPos.z) * k;
  if (livre(nx, nz)) { camPos.x = nx; camPos.z = nz; } else { camPos.x = v1.x; camPos.z = v1.z; }
  camPos.y += (v1.y - camPos.y) * k;
  camOlha.lerp(v2, 1 - Math.exp(-dt * 2.2));
  camera.position.copy(camPos); camera.lookAt(camOlha);
}


// modo teclado: câmera atrás do Chris, um pouco acima (gira devagar para ficar atrás dele)
function cameraAtras(dt) {
  const p = chris.position;
  const andandoFrente = corpo && (corpo.est.modo === 'andar' || corpo.est.modo === 'agachado_andar');
  if (andandoFrente) camYaw = giraPara(camYaw, rumo + Math.PI, Math.min(1, dt * 1.1));
  const ch = corpo && corpo.est.modo.startsWith('agachado') ? 1.1 : 1.5;
  const alvoP = new THREE.Vector3(), olha = new THREE.Vector3(p.x - Math.sin(camYaw) * 1.6, ch - .35, p.z - Math.cos(camYaw) * 1.6);
  let ok = false;
  for (const esc of [1, .85, .7, .55, .42]) {
    alvoP.set(p.x + Math.sin(camYaw) * 4.3 * esc, ch + .75 + .45 * esc, p.z + Math.cos(camYaw) * 4.3 * esc);
    if (livre(alvoP.x, alvoP.z)) { const a = dentro(alvoP.x, alvoP.z); alvoP.y = Math.min(a.teto, alvoP.y); ok = true; break; }
  }
  if (!ok) alvoP.copy(camPos);
  if (!camIni) { camPos.copy(alvoP); camOlha.copy(olha); camIni = true; }
  const k = 1 - Math.exp(-dt * 5);
  if (!livre(camPos.x, camPos.z)) camPos.copy(alvoP); else camPos.lerp(alvoP, k);
  camOlha.lerp(olha, 1 - Math.exp(-dt * 6));
  camera.position.copy(camPos); camera.lookAt(camOlha);
}
let camModoAnt = '';
function cameraQuadro(dt, agora) {
  const frente = true; // câmera sempre de frente, mostrando o rosto dele (como o Luga e o Tio Julius)
  const m = frente ? 'frente' : 'atras'; if (m !== camModoAnt) { if (m === 'atras') camYaw = rumo + Math.PI; camModoAnt = m; }
  if (ajudantes && ajudantes.foco.ativo && ajudantes.foco.h) { cameraAjudante(dt, ajudantes.foco); camVoltou = 0; return; }
  chris.visible = true; ajustaFov(56, dt);
  if (frente) atualizaCamera(dt, agora); else cameraAtras(dt);
}

// câmera acompanhando o ajudante: zoom quando ele entra, segue, mostra ele colocando o enfeite e zoom no tchau
let camVoltou = 0;
const _cp = new THREE.Vector3(), _co = new THREE.Vector3();
function cameraAjudante(dt, foco) {
  const h = foco.h, p = h.o.position, yaw = h.yaw, f = [Math.sin(yaw), Math.cos(yaw)];
  const cabecaY = h.h * .93;
  if (foco.fase === 'entra') { if (foco.t < .05 || !foco.cam) foco.cam = new THREE.Vector3(10, 0, 0); foco.cam.set(10.6, cabecaY + .15, 5.6); _cp.copy(foco.cam); _co.set(p.x, cabecaY - .1, p.z); }
  else if (foco.fase === 'segue') { _cp.set(p.x + f[0] * 3.4, cabecaY + .8, p.z + f[1] * 3.4); _co.set(p.x, cabecaY - .55, p.z); }
  else if (foco.fase === 'coloca') {
    const v = h.vaga; const alvo = v ? (v.tipo === 'varal' ? new THREE.Vector3(p.x, 2.7, v.pos.z) : v.pos) : p;
    const ay = v && v.tipo !== 'varal' ? alvo.y + (v.tipo === 'baloes' ? 1.3 : v.tipo === 'cortina' ? 1.3 : v.tipo === 'ursinho' ? .35 : v.tipo === 'holofote' ? .4 : .05) : alvo.y;
    // de lado e um pouco atrás dele, mostrando ele e o enfeite
    const s = [f[1], -f[0]];
    _cp.set(p.x - f[0] * 2.9 + s[0] * 1.5, Math.max(1.5, Math.min(2.6, ay + .4)), p.z - f[1] * 2.3 + s[1] * 1.3);
    _co.set((p.x + alvo.x) / 2, (cabecaY * .6 + ay * .4), (p.z + alvo.z) / 2);
  } else { // tchau: de frente, perto
    const c = _cp.copy(camera.position); const dir = Math.atan2(c.x - p.x, c.z - p.z);
    _cp.set(p.x + Math.sin(dir) * 2.6, cabecaY + .2, p.z + Math.cos(dir) * 2.6); _co.set(p.x, cabecaY - .35, p.z);
  }
  // dentro do refeitório (ou do corredor, na entrada)
  const ref = p.z > 1.9;
  if (ref) { _cp.x = Math.max(4.4, Math.min(17.6, _cp.x)); _cp.z = Math.max(2.3, Math.min(13.7, _cp.z)); }
  else { _cp.x = Math.max(-19, Math.min(19, _cp.x)); _cp.z = Math.max(-1.8, Math.min(1.8, _cp.z)); }
  _cp.y = Math.min(3.0, _cp.y);
  const k = 1 - Math.exp(-dt * (foco.fase === 'entra' ? 6 : foco.fase === 'segue' ? 3 : 2.4));
  camPos.lerp(_cp, k); camOlha.lerp(_co, 1 - Math.exp(-dt * 4));
  camera.position.copy(camPos); camera.lookAt(camOlha);
  ajustaFov(foco.fase === 'entra' ? 32 : foco.fase === 'tchau' ? 46 : 54, dt);
  chris.visible = camera.position.distanceTo(new THREE.Vector3(chris.position.x, camera.position.y, chris.position.z)) > .6;
}
function ajustaFov(alvo, dt) { const f = camera.fov + (alvo - camera.fov) * (1 - Math.exp(-dt * 2.5)); if (Math.abs(f - camera.fov) > .01) { camera.fov = f; camera.updateProjectionMatrix(); } }

// "Fulano colocou um ursinho de pelúcia!"
let acaoT = null;
function mostraAcao(nome, vaga, n) {
  return; // o usuário pediu para tirar o aviso "Fulano colocou..."
  if (!vaga) return; const e = $('acao'); const i = vaga.info;
  e.innerHTML = `<span class="em">${i.em}</span><span><b>${esc(String(nome || '').slice(0, 18))}</b> colocou ${esc(i.nome)}!</span>`;
  e.classList.remove('vis'); void e.offsetWidth; e.classList.add('vis'); clearTimeout(acaoT); acaoT = setTimeout(() => e.classList.remove('vis'), 3200);
}

// ---------------- textos na tela
let lugarTimer = null;
function mostraLugar(nome) { const e = $('lugar'); e.textContent = '📍 ' + nome; e.classList.add('vis'); clearTimeout(lugarTimer); lugarTimer = setTimeout(() => e.classList.remove('vis'), 4000); }
let avisoT = null;
function aviso(t) { const e = $('aviso2'); e.textContent = t; e.classList.add('vis'); clearTimeout(avisoT); avisoT = setTimeout(() => e.classList.remove('vis'), 3000); }
const esc = (t) => String(t || '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function urlServ(u) { if (!u) return ''; if (/^https?:|^data:|^blob:/.test(u)) return u; return SERVIDOR + u; }
function mostraBilhete(it) {
  const b = $('bilhete');
  if (!it || it.tipo === 'monologo' || it.tipo === 'streamer' || it.tipo === 'marco' || it.tipo === 'rebate' || it.tipo === 'chico') { b.classList.remove('vis'); return; }
  const foto = it.foto ? fotoUrl(it.foto) : '';
  const img = it.giftImg ? `<img class="gift" src="${esc(urlServ(it.giftImg))}">${it.qtd > 1 ? `<b class="x">x${it.qtd}</b>` : ''}` : '';
  const txt = it.tipo === 'presente' ? '' : it.tipo === 'chegada' ? 'chegou no baile' : esc(it.texto);
  b.innerHTML = `<div class="lin">${foto ? `<img class="av" src="${esc(foto)}" onerror="this.style.visibility='hidden'">` : '<div class="av vazio">🙂</div>'}<div class="tx"><b>${esc(it.nome)}</b>${txt ? `<span>${txt}</span>` : ''}</div>${img}</div>`;
  b.classList.add('vis');
}

// ---------------- festa (baile pronto)
let festaT = null;
function festa(on, top, nivel) {
  const f = $('festa');
  if (on) {
    if (ajudantes) ajudantes.festa(true);
    if (corpo) { corpo.segurar(false); corpo.dancar(40); }
    hemi.intensity = .55; sol.intensity = .4; preenche.intensity = .2; renderer.toneMappingExposure = .9;
    const gente = top.map((p) => `<div class="p">${p.foto ? `<img src="${esc(fotoUrl(p.foto))}" onerror="this.outerHTML='<i>${esc((p.nome || '?')[0])}</i>'">` : `<i>${esc((p.nome || '?')[0].toUpperCase())}</i>`}${esc(p.nome)}</div>`).join('');
    f.innerHTML = `<h1>O BAILE ESTÁ PRONTO!</h1><h2>${gente ? 'Valeu, ajudantes do baile!' : 'Valeu, pessoal!'}</h2><div class="gente">${gente}</div>`;
    f.classList.add('vis'); clearTimeout(festaT); festaT = setTimeout(() => f.classList.remove('vis'), 12000);
    confete(); setTimeout(confete, 1800); setTimeout(confete, 4000);
    som.sinal(); if (rede.socket) rede.socket.emit('marco', { nome: 'FESTA', festa: true });
  } else {
    if (ajudantes) ajudantes.festa(false);
    hemi.intensity = 1.55; sol.intensity = 1.6; preenche.intensity = .5; renderer.toneMappingExposure = 1.08;
    if (corpo && corpo.est.modo === 'danca') { corpo.est.fim = corpo.est.tempo + .1; }
    aviso(`🎈 Agora vamos enfeitar o baile nº ${nivel}!`);
  }
}
function confete() {
  const cores = ['#ff4f9a', '#ffcf3f', '#43e97b', '#38bdf8', '#a855f7', '#fff'];
  for (let i = 0; i < 70; i++) { const c = document.createElement('div'); c.className = 'confete'; c.style.left = Math.random() * 100 + '%'; c.style.top = '-5%'; c.style.background = cores[i % cores.length]; c.style.animationDelay = Math.random() * 1.2 + 's'; c.style.animationDuration = 2.4 + Math.random() * 1.6 + 's'; palco.appendChild(c); setTimeout(() => c.remove(), 5500); }
}

// ---------------- falas (voz)
const fala = { ativa: false, item: null, inicio: 0 };
let emTorta = false;
const audio = new Audio(); audio.preload = 'auto'; audio.volume = 1;
let tTotal = 0;
// ----- torta na cara
// creme meio líquido: textura com bordas irregulares, brilho molhado e escorridos
function texturaCreme() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d');
  const blob = (x, y, r) => { g.beginPath(); for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI * 2, rr = r * (.8 + Math.random() * .35); g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.fill(); };
  // massa principal (amarelo-creme com sombra para dar volume)
  const gr = g.createRadialGradient(240, 210, 20, 256, 250, 260); gr.addColorStop(0, '#fffdf4'); gr.addColorStop(.6, '#fbf1d6'); gr.addColorStop(1, '#ead9b0');
  g.fillStyle = gr; blob(256, 230, 170); for (let i = 0; i < 14; i++) { const a = Math.random() * 6.28, d = 120 + Math.random() * 70; blob(256 + Math.cos(a) * d, 230 + Math.sin(a) * d * .8, 30 + Math.random() * 40); }
  // escorridos para baixo
  for (let i = 0; i < 9; i++) { const x = 120 + Math.random() * 270, l = 80 + Math.random() * 170, w = 14 + Math.random() * 18; g.fillStyle = '#f7ecd0'; g.beginPath(); g.roundRect(x - w / 2, 300, w, l, w / 2); g.fill(); g.beginPath(); g.arc(x, 300 + l, w * .75, 0, 7); g.fill(); }
  // pedacinhos de massa da torta e calda
  for (let i = 0; i < 18; i++) { g.fillStyle = Math.random() < .7 ? '#c98a45' : '#b03030'; blob(130 + Math.random() * 250, 120 + Math.random() * 230, 5 + Math.random() * 9); }
  // brilho molhado
  for (let i = 0; i < 22; i++) { g.fillStyle = `rgba(255,255,255,${.5 + Math.random() * .5})`; g.beginPath(); g.ellipse(140 + Math.random() * 240, 110 + Math.random() * 260, 3 + Math.random() * 10, 2 + Math.random() * 5, Math.random() * 3, 0, 7); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function relevoCreme() { // calombos do creme (dá o brilho molhado irregular)
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 140; i++) { const x = Math.random() * 256, y = Math.random() * 256, r = 6 + Math.random() * 26, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(255,255,255,.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  for (let i = 0; i < 40; i++) { g.strokeStyle = 'rgba(40,40,40,.35)'; g.lineWidth = 2 + Math.random() * 3; g.beginPath(); const x = Math.random() * 256, y = Math.random() * 256; g.arc(x, y, 8 + Math.random() * 20, Math.random() * 3, Math.random() * 3 + 2); g.stroke(); }
  return new THREE.CanvasTexture(c);
}
const cremeMat = new THREE.MeshStandardMaterial({ map: texturaCreme(), bumpMap: relevoCreme(), bumpScale: 4, color: 0xf4ead6, roughness: .16, metalness: 0, transparent: true, alphaTest: .3, side: THREE.DoubleSide, envMapIntensity: 1.2, depthWrite: true });
const gotaMat = new THREE.MeshStandardMaterial({ color: 0xfbf2dc, roughness: .15, metalness: 0, transparent: true, envMapIntensity: 1.2 });
let cremes = [], gotas = [], cremeAte = 0, cremeIni = 0;
function jogaTorta(aoAcertar) {
  const torta = new THREE.Group();
  const prato = new THREE.Mesh(new THREE.CylinderGeometry(.14, .11, .03, 24), new THREE.MeshStandardMaterial({ color: 0xbfc2c6, metalness: .7, roughness: .3 }));
  const massa = new THREE.Mesh(new THREE.CylinderGeometry(.13, .12, .045, 24), new THREE.MeshLambertMaterial({ color: 0xc98a45 })); massa.position.y = .03;
  const cremeG = new THREE.SphereGeometry(.13, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2); const pa = cremeG.attributes.position;
  for (let i = 0; i < pa.count; i++) pa.setY(i, pa.getY(i) * (.55 + Math.sin(pa.getX(i) * 60) * .06 + Math.cos(pa.getZ(i) * 50) * .06));
  cremeG.computeVertexNormals();
  const creme = new THREE.Mesh(cremeG, new THREE.MeshStandardMaterial({ color: 0xfff8e6, roughness: .2, envMapIntensity: 1.2 })); creme.position.y = .05;
  const cereja = new THREE.Mesh(new THREE.SphereGeometry(.024, 12, 10), new THREE.MeshStandardMaterial({ color: 0xc0102a, roughness: .2 })); cereja.position.y = .13;
  torta.add(prato, massa, creme, cereja); cena.add(torta);
  const ini = camera.position.clone().add(new THREE.Vector3(0, -.25, 0)), t0 = performance.now();
  const alvo = () => { const c = new THREE.Vector3(); (corpo.cabeca || chris).getWorldPosition(c); c.y += .08; c.x += Math.sin(rumo) * .12; c.z += Math.cos(rumo) * .12; return c; };
  const voa = () => {
    const k = Math.min(1, (performance.now() - t0) / 550), fim = alvo();
    torta.position.lerpVectors(ini, fim, k); torta.position.y += Math.sin(k * Math.PI) * .25;
    torta.lookAt(fim); torta.rotateX(Math.PI / 2 * k);
    if (k < 1) return requestAnimationFrame(voa);
    cena.remove(torta); sujaRosto(); som.splat(); aoAcertar && aoAcertar();
  };
  voa();
}
function sujaRosto() {
  limpaRosto(); if (!corpo.cabeca) return;
  const c = new THREE.Vector3(); corpo.cabeca.getWorldPosition(c); c.y += .075;
  // máscara de creme: uma "casca" na frente do rosto, com bordas irregulares (textura)
  const L = 2.2, geo = new THREE.SphereGeometry(.13, 36, 24, Math.PI / 2 - L / 2, L, Math.PI * .18, Math.PI * .66);
  const pa = geo.attributes.position; for (let i = 0; i < pa.count; i++) { const k = 1 + (Math.random() - .5) * .05; pa.setXYZ(i, pa.getX(i) * k, pa.getY(i) * k, pa.getZ(i) * k * 1.05); }
  geo.computeVertexNormals();
  const mascara = new THREE.Mesh(geo, cremeMat); mascara.position.copy(c).addScaledVector(new THREE.Vector3(Math.sin(rumo), 0, Math.cos(rumo)), .012); mascara.rotation.y = rumo; cena.add(mascara); corpo.cabeca.attach(mascara); cremes.push(mascara);
  // gotas escorrendo pelo queixo e bochechas (crescem devagar)
  const f = new THREE.Vector3(Math.sin(rumo), 0, Math.cos(rumo)), l = new THREE.Vector3(f.z, 0, -f.x);
  for (let i = 0; i < 6; i++) {
    const g = new THREE.Mesh(new THREE.CapsuleGeometry(.007 + Math.random() * .006, .05, 4, 8).translate(0, -.032, 0), gotaMat);
    g.position.copy(c).addScaledVector(f, .09 + Math.random() * .02).addScaledVector(l, (Math.random() - .5) * .14); g.position.y -= .045 + Math.random() * .03;
    g.scale.y = .1; g.userData.max = .6 + Math.random() * 1.2; g.userData.atraso = Math.random() * .8;
    cena.add(g); corpo.cabeca.attach(g); cremes.push(g); gotas.push(g);
  }
  cremeMat.opacity = gotaMat.opacity = 1; cremeIni = tTotal * 1000; cremeAte = cremeIni + 14000;
}
function limpaRosto() { for (const m of cremes) { m.parent && m.parent.remove(m); m.geometry.dispose(); } cremes = []; gotas = []; }
function atualizaCreme() {
  if (!cremes.length) return; const agora = tTotal * 1000, t = (agora - cremeIni) / 1000;
  for (const g of gotas) { const k = Math.max(0, Math.min(1, (t - g.userData.atraso) / 4)); g.scale.y = .1 + (g.userData.max - .1) * (1 - Math.pow(1 - k, 2)); }
  const falta = cremeAte - agora; if (falta < 1500) cremeMat.opacity = gotaMat.opacity = Math.max(0, falta / 1500); if (falta <= 0) limpaRosto();
}

// ----- cena da torta: ele começa a dar boas-vindas, é interrompido pela torta, cai, levanta e reclama
const audio0 = new Audio(); audio0.preload = 'auto';
function cenaTorta(it, depois) {
  corpo.falar();
  let disparou = false;
  const dispara = () => {
    if (disparou) return; disparou = true;
    som.cenaTorta(true); // para a trilha e entra a música divertida
    jogaTorta(() => {
      try { audio0.pause(); } catch { } try { speechSynthesis.cancel(); } catch { }
      corpo.torta(() => { setTimeout(() => depois(() => som.cenaTorta(false)), 300); });
      setTimeout(() => som.queda(), 1250); // bate no chão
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
  mostraBilhete(it);
  if (it.tipo === 'streamer') { // o Chico fala (a bolinha mexe); o Chris continua o que estava fazendo
    chico.fala(it, urlServ).then(() => { fala.ativa = false; rede.terminou(it); });
    return;
  }
  let comVoz = true;
  if (corpo) {
    if (it.acao === 'torta') { comVoz = false; corpo.segurar(false); if (piloto) { ap.fase = 'escolhe'; ap.rota = []; } emTorta = true; cenaTorta(it, (aoFim) => { fala.aoFim = () => { emTorta = false; aoFim(); }; falaAgora(); }); }
    else if (baile.festa) { /* dançando na festa */ }
    else if (piloto) {
      if (it.acao === 'rosa') corpo.dancar(5);
      else if (it.tipo === 'presente' && (it.valor || 0) >= 30) corpo.estrela();
      else if (it.tipo === 'comentario' || it.tipo === 'chegada') { corpo.segurar(false); if (it.gesto === 'susto') corpo.guarda(); else if (it.gesto === 'danca') corpo.dancar(6); else { corpo.est.voltaParado = true; corpo.falar(); } }
    } else if ((it.tipo === 'comentario' || it.tipo === 'chegada') && corpo.est.modo === 'parado') { corpo.est.voltaParado = true; corpo.falar(); }
  }
  som.abaixa(true);
  const termina = () => {
    if (!fala.ativa || fala.item !== it) return;
    fala.ativa = false; som.abaixa(false);
    if (fala.aoFim) { const f = fala.aoFim; fala.aoFim = null; f(); }
    if (corpo) corpo.pararDeFalar();
    setTimeout(() => { if (!fala.ativa) mostraBilhete(null); }, 1600);
    rede.terminou(it);
  };
  const porTexto = Math.min(20000, 1500 + (it.resposta || '').length * 70);
  function falaAgora() {
    if (it.audio) {
      audio.src = urlServ(it.audio); audio.onended = termina; audio.onerror = () => vozSintetica(it.resposta, termina);
      audio.play().catch(() => vozSintetica(it.resposta, termina));
      setTimeout(termina, 45000);
    } else vozSintetica(it.resposta, termina, porTexto);
  }
  if (comVoz) falaAgora();
}
function vozSintetica(t, fimReal, max = 20000) {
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
function recebe(it) { fila.push(it); while (fila.length > 8) { const k = fila.findIndex((x) => x.acao !== 'torta' && x.tipo !== 'presente'); fila.splice(k < 0 ? 0 : k, 1); } }
function chegamAjudantes(d) { if (!d || !ajudantesProntos()) { pendentes.push(d); return; } ajudantes.chega(d.nome || 'amigo', d.foto || '', Number(d.n) || 1); }
const pendentes = []; const ajudantesProntos = () => !!ajudantes;
setInterval(() => { if (ajudantes && pendentes.length) for (const d of pendentes.splice(0)) chegamAjudantes(d); }, 1000);
function conecta(usuario, teste) {
  if (rede.socket) { try { rede.socket.disconnect(); } catch { } rede.socket = null; }
  rede.teste = teste; rede.local = false;
  if (!SERVIDOR || typeof io !== 'function') { if (teste) return testeLocal(); estado('Coloque o endereço do servidor em Configurações'); return; }
  estado('Ligando no servidor…');
  const s = io(SERVIDOR, { transports: ['websocket', 'polling'], reconnection: true, timeout: 20000 });
  rede.socket = s;
  let ligou = false;
  s.on('connect', () => { ligou = true; s.emit('iniciar', { usuario, teste, versao: VERSAO, codigo: guarda.ler('codigo', '') }); s.emit('lugar', escola.areas[areaAtual].nome); s.emit('progresso', baile.info()); });
  s.on('status', (d) => estado(d.texto, d.ok));
  s.on('bloqueado', (d) => { try { s.disconnect(); } catch { } rede.socket = null; fila.length = 0; abreInicio(); $('aviso').textContent = d && d.texto ? d.texto : 'Acesso negado.'; });
  s.on('fala', recebe);
  s.on('ajudantes', chegamAjudantes);
  s.on('connect_error', () => { if (!ligou && teste) { s.disconnect(); rede.socket = null; testeLocal(); } else estado('Servidor não respondeu (no plano grátis ele pode levar 1 minuto para acordar)…'); });
}
// modo teste sem servidor: frases prontas e voz do computador
const TESTE_LOCAL = [
  ['maria_lu', 'Oi Chris! Tudo bem?', 'Oi, Maria! Tô enfeitando o baile e já furei dois balões. Minha mãe vai descontar da mesada!', 'acenar'],
  ['joao77', 'Quem você vai chamar pro baile?', 'Ainda não sei, João. Se eu chamar alguém e o Caruso descobrir, eu tô ferrado!', 'ombros'],
  ['bia_santos', 'Seu pai vai no baile?', 'Meu pai? Ele ia contar quantos docinhos cada um comeu, Bia. Ele conta!', 'facepalm'],
  ['carlos.ff', 'O Caruso tá vindo!', 'O Caruso?! No baile?! Ah, não, Carlos, não brinca com isso!', 'susto'],
  ['ana_paula', 'Dança aí Chris', 'Tá bom, Ana, mas só um ensaio pro baile, hein!', 'danca'],
];
let testeK = 0, testeTimer = null;
function testeLocal() {
  rede.local = true; estado('Modo teste sem servidor (frases de exemplo e voz do computador)', true);
  clearInterval(testeTimer);
  const tick = () => { const [n, t, r, g] = TESTE_LOCAL[testeK++ % TESTE_LOCAL.length]; recebe({ tipo: 'comentario', nome: n, texto: t, resposta: r, gesto: g }); };
  setTimeout(tick, 1500); testeTimer = setInterval(tick, 16000);
}
function proximaFala() {
  // a cena da torta espera os ajudantes terminarem, e os ajudantes esperam a torta (uma cena não passa por cima da outra)
  if (ajudantes) ajudantes.pausado = emTorta || fila.some((x) => x.acao === 'torta');
  if (fala.ativa || !fila.length || !corpo) return;
  const visitando = ajudantes && ajudantes.foco.ativo;
  const i = fila.findIndex((x) => !(x.acao === 'torta' && visitando));
  if (i < 0) return;
  const it = fila[i];
  if (it.tipo !== 'streamer' && corpo.ocupado && !(baile.festa && corpo.est.modo === 'danca')) return;
  fila.splice(i, 1); tocaFala(it);
}

// ---------------- tela inicial
function abreInicio() { $('inicio').style.display = 'flex'; }
function iniciar(teste) {
  const u = limpaUsuario($('usu').value);
  if (!teste && !u) { $('aviso').textContent = 'Digite o @ da conta que vai fazer a live.'; return; }
  guarda.salvar('usuario', u); guarda.salvar('codigo', $('cod').value.trim());
  if (!$('cod').value.trim()) { $('aviso').textContent = 'Digite o código de acesso.'; return; }
  som.liga();
  $('inicio').style.display = 'none';
  $('botoesTeste').style.display = teste ? 'flex' : 'none';
  ultimaTecla = performance.now();
  conecta(u, teste);
  aviso(piloto ? '🤖 Piloto automático ligado (P desliga)' : '🎮 W A S D para andar · P = piloto automático');
}
$('usu').value = guarda.ler('usuario', ''); $('cod').value = guarda.ler('codigo', '');
$('srv').value = SERVIDOR;
$('btnLive').onclick = () => iniciar(false);
$('btnTeste').onclick = () => iniciar(true);
$('btnConfig').onclick = () => { $('config').style.display = $('config').style.display === 'block' ? 'none' : 'block'; };
$('btnSalvarSrv').onclick = async () => {
  SERVIDOR = limpaUrl($('srv').value); $('srv').value = SERVIDOR; guarda.salvar('servidor', SERVIDOR);
  $('srvOk').textContent = 'testando…';
  try { const r = await fetch(SERVIDOR + '/status', { cache: 'no-store' }); const j = await r.json(); $('srvOk').textContent = '✔ servidor funcionando' + (j.ia ? ' · IA: ' + j.ia : '') + (j.voz ? ' · voz: ' + j.voz : ''); } catch { $('srvOk').textContent = '✖ não respondeu (se for Render grátis, espere 1 minuto e tente de novo)'; }
};
$('btnZerar').onclick = () => { if (confirm('Apagar todos os enfeites e voltar para o baile nº 1?')) { baile.zera(); try { localStorage.removeItem('chris_filaAjudantes'); } catch { } $('srvOk').textContent = 'Baile recomeçado.'; } };
$('engrenagem').onclick = () => { if (rede.socket) { rede.socket.disconnect(); rede.socket = null; } clearInterval(testeTimer); fila.length = 0; abreInicio(); };
// botões do modo teste
const testeAjuda = (n, acao) => { if (rede.socket) rede.socket.emit('testePresente', { acao, valor: n }); else { chegamAjudantes({ nome: 'teste', foto: '', n }); recebe({ tipo: 'presente', acao, nome: 'teste', valor: n, resposta: 'Valeu, teste! Com essa ajuda o baile vai ficar maneiro! Meu pai ia perguntar quanto custou cada balão!' }); } };
$('tComentario').onclick = () => { if (rede.socket) rede.socket.emit('testeComentario', $('tTexto').value || 'Oi Chris, tudo bem?'); else recebe({ tipo: 'comentario', nome: 'teste', texto: $('tTexto').value || 'Oi Chris!', resposta: 'Oi! Tô aqui enfeitando o baile, sem a diretora ver.', gesto: 'acenar' }); };
$('tRosa').onclick = () => testeAjuda(1, 'rosa');
$('tTorta').onclick = () => testeAjuda(5, 'torta');
$('tCapivara').onclick = () => testeAjuda(30, 'outro');
$('tGrande').onclick = () => testeAjuda(500, 'outro');
$('tFesta').onclick = () => baile.pula(.99);
// abre direto pelo link (?u=arroba&codigo=...&auto=1)
const QS = new URLSearchParams(location.search);
if (QS.get('u') || QS.get('usuario')) $('usu').value = limpaUsuario(QS.get('u') || QS.get('usuario'));
if (QS.get('codigo')) $('cod').value = QS.get('codigo');
if (QS.get('servidor')) { SERVIDOR = limpaUrl(QS.get('servidor')); $('srv').value = SERVIDOR; }
if (QS.get('piloto') === '1') piloto = true;
if (QS.get('auto') === '1') setTimeout(() => iniciar(QS.get('teste') === '1'), 300);

// bilhete acompanha a cabeça do Chris na tela
const cabeca = new THREE.Vector3();
function posBilhete() {
  const b = $('bilhete');
  const esconde = !!(ajudantes && ajudantes.foco.ativo && (ajudantes.foco.fase === 'entra' || ajudantes.foco.fase === 'tchau'));
  b.classList.toggle('oculto', esconde);
  if (!b.classList.contains('vis')) return;
  const hy = corpo && corpo.est.modo.startsWith('agachado') ? 1.6 : 2.12; // bem acima da cabeça, sem tampar a testa
  cabeca.set(chris.position.x, hy, chris.position.z).project(camera);
  const w = palco.clientWidth, h = palco.clientHeight, bw = b.offsetWidth, bh = b.offsetHeight;
  let x = (cabeca.x * .5 + .5) * w, y = (-cabeca.y * .5 + .5) * h - w * .05;
  const topo = w * .5 + bh; y = Math.max(topo, Math.min(h * .62, y));
  x = Math.max(bw / 2 + 8, Math.min(w - bw / 2 - 8, x));
  b.style.left = x.toFixed(1) + 'px'; b.style.top = y.toFixed(1) + 'px';
}
// ---------------- laço principal
const relogio = new THREE.Clock();
const VEL_DEBUG = Math.max(1, Math.min(4, Number(QS.get('vel')) || 1));
function quadro() {
  const dt = Math.min(.05, relogio.getDelta()) * VEL_DEBUG; tTotal += dt; const agora = performance.now();
  anda(dt);
  proximaFala();
  if (corpo) corpo.update(dt);
  if (npcs) npcs.update(dt, areaAtual, chris.position);
  if (ajudantes) ajudantes.update(dt, camera);
  baile.update(dt, tTotal);
  atualizaCreme();
  for (const f of escola.animados) f(tTotal, dt);
  cameraQuadro(dt, agora);
  chico.anima(agora / 1000);
  posBilhete();
  renderer.render(cena, camera);
  requestAnimationFrame(quadro);
}
requestAnimationFrame(quadro);
window.__chris = { chris, camera, fila, recebe, escola, baile, tecla, get ajudantes() { return ajudantes; }, get npcs() { return npcs; }, get corpo() { return corpo; }, get piloto() { return piloto; }, ligaPiloto, chegamAjudantes, pula, enfeitaAqui };
