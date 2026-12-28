// O BAILE DA ESCOLA: o refeitório vai sendo enfeitado (balões, bandeirinhas, luzinhas, docinhos, flores,
// estrelas e confete). Cada ajudante (e o próprio Chris) coloca um enfeite. A barra mostra quanto falta;
// em certas porcentagens aparecem as peças grandes (faixa, som, bolo, luzes coloridas, globo, pista).
// Em 100% começa a festa e depois vem o próximo baile (meta maior).
import * as THREE from 'three';
import { lugares, montaEnfeite, criaPosteres, MAT, TIPOS } from './decor.js';

const X1 = 4.2, X2 = 17.8, Z1 = 2.2, Z2 = 13.8;
const CORES = [0xe53935, 0xffb300, 0x1e88e5, 0x43a047, 0x8e24aa, 0xf06292, 0x00acc1, 0xff7043, 0xfdd835, 0xffffff];
const MARCOS = [
  { p: .1, id: 'faixa', nome: 'Faixa do baile', em: '🎗️' },
  { p: .25, id: 'som', nome: 'Som do DJ', em: '🔊' },
  { p: .4, id: 'bolo', nome: 'Bolo gigante', em: '🎂' },
  { p: .55, id: 'spots', nome: 'Luzes coloridas', em: '💡' },
  { p: .7, id: 'globo', nome: 'Globo espelhado', em: '🪩' },
  { p: .85, id: 'pista', nome: 'Pista de dança', em: '🕺' },
  { p: 1, id: 'festa', nome: 'FESTA!', em: '🎉' },
];
export const metaDo = (nivel) => 100 + (nivel - 1) * 50;

function rng(seed) { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

function texto(linhas, w, h, fundo, tinta, borda) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d');
  if (fundo) { g.fillStyle = fundo; g.fillRect(0, 0, w, h); }
  if (borda) { g.strokeStyle = borda; g.lineWidth = h * .06; g.strokeRect(h * .05, h * .05, w - h * .1, h - h * .1); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  linhas.forEach(([t, tam, cor], i) => { g.font = `900 ${tam}px Impact, "Arial Black", sans-serif`; g.fillStyle = cor || tinta; g.lineWidth = tam * .12; g.strokeStyle = 'rgba(0,0,0,.35)'; const y = h * (i + 1) / (linhas.length + 1); g.strokeText(t, w / 2, y); g.fillText(t, w / 2, y); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}

export function criaBaile(cena, { aoFesta, aoMarco, aoMudar } = {}) {
  const grupo = new THREE.Group(); cena.add(grupo);
  // ---------------- estado (fica guardado no computador)
  let E = { nivel: 1, pontos: 0, top: {} };
  try { const j = JSON.parse(localStorage.getItem('chris_baile') || 'null'); if (j && j.nivel) E = { nivel: j.nivel, pontos: j.pontos || 0, top: j.top || {} }; } catch { }
  let salvarT = 0; const salva = () => { clearTimeout(salvarT); salvarT = setTimeout(() => { try { localStorage.setItem('chris_baile', JSON.stringify(E)); } catch { } }, 400); };

  // ---------------- enfeites (cada um é uma coisa que dá pra reconhecer: balões, cortina, ursinho...)
  const slots = lugares(); const texs = criaPosteres();
  const R1 = rng(4321);
  for (const sl of slots) { sl.obj = null; sl.vis = 0; }
  let ordem = [];
  function fazOrdem() {
    const R = rng(E.nivel * 991 + 7); const pilhas = {};
    for (const sl of slots) (pilhas[sl.tipo] ||= []).push(sl);
    for (const t in pilhas) { const a = pilhas[t]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } }
    ordem = []; let tot = slots.length;
    while (tot > 0) { let r = R() * tot; for (const t in pilhas) { r -= pilhas[t].length; if (r <= 0 && pilhas[t].length) { ordem.push(pilhas[t].shift()); break; } } tot--; }
  }
  let colocados = 0, reservados = 0; const anim = [];
  function cria(sl) { if (!sl.obj) { sl.obj = montaEnfeite(sl, R1, texs); } if (!sl.obj.parent) grupo.add(sl.obj); }
  function mostraJa(sl) { cria(sl); sl.vis = 1; sl.obj.scale.setScalar(1); }
  function reinicia() {
    for (const sl of slots) { sl.vis = 0; if (sl.obj && sl.obj.parent) grupo.remove(sl.obj); }
    anim.length = 0; fazOrdem();
    colocados = Math.min(ordem.length, E.pontos); reservados = colocados;
    for (let i = 0; i < colocados; i++) mostraJa(ordem[i]);
    for (const m of MARCOS) mostraMarco(m.id, pct() >= m.p && m.id !== 'festa', true);
  }
  // reserva o próximo enfeite (de preferência perto de um ponto)
  function reserva(perto) {
    if (reservados >= ordem.length) return null;
    let k = reservados;
    if (perto) { let md = 1e9; for (let i = reservados; i < Math.min(ordem.length, reservados + 12); i++) { const d = ordem[i].em.distanceToSquared(perto); if (d < md) { md = d; k = i; } } }
    const sl = ordem[k]; ordem.splice(k, 1); ordem.splice(reservados, 0, sl); reservados++;
    return sl;
  }
  // põe o enfeite (com um "pulinho" e brilho)
  function enfeita(sl) { if (!sl || sl.vis) return; cria(sl); sl.vis = .001; sl.obj.scale.setScalar(.01); colocados++; anim.push({ sl, t: 0 }); brilha(sl); }
  function extra() { }
  // brilho em volta do enfeite novo
  const brilhoT = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,220,1)'); gr.addColorStop(.3, 'rgba(255,230,120,.7)'); gr.addColorStop(1, 'rgba(255,200,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
  const brilhos = [];
  function brilha(sl) {
    const p = sl.tipo === 'varal' ? new THREE.Vector3(sl.em.x, 2.7, sl.pos.z) : sl.pos.clone().add(new THREE.Vector3(0, ['baloes'].includes(sl.tipo) ? 1.5 : sl.tipo === 'cortina' ? 1.3 : sl.tipo === 'ursinho' ? .4 : sl.tipo === 'holofote' ? .5 : .1, 0));
    for (let i = 0; i < 7; i++) { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilhoT, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); sp.position.copy(p); sp.userData.v = new THREE.Vector3(Math.cos(i * .9) * .8, Math.sin(i * 1.7) * .6 + .3, Math.sin(i * .9) * .8); sp.scale.setScalar(.25); grupo.add(sp); brilhos.push({ sp, t: 0 }); }
  }

  // ---------------- peças grandes
  const marcos = {};
  const pecas = {};
  { // faixa
    const f = new THREE.Mesh(new THREE.PlaneGeometry(5, .8), new THREE.MeshLambertMaterial({ map: texto([['★ BAILE DA ESCOLA · 1984 ★', 100, '#fff59d']], 1600, 256, '#b3261e', '#fff', '#ffd54f'), side: THREE.DoubleSide }));
    f.position.set(11, 2.35, 13.95); f.rotation.y = Math.PI; pecas.faixa = f;
  }
  { // som do DJ
    const g = new THREE.Group(); const preto = new THREE.MeshStandardMaterial({ color: 0x151515, roughness: .6 }), cone = new THREE.MeshStandardMaterial({ color: 0x333333, roughness: .4, metalness: .4 });
    for (const x of [9.6, 12.4]) { const cx = new THREE.Mesh(new THREE.BoxGeometry(.6, 1.1, .5), preto); cx.position.set(x, .3 + .55, 13.25); g.add(cx);
      for (const [y, r] of [[.25, .2], [.75, .1]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r * .8, .05, 20), cone); c.rotation.x = Math.PI / 2; c.position.set(x, .3 + y, 12.99); c.userData.cone = 1; g.add(c); } }
    const mesa = new THREE.Mesh(new THREE.BoxGeometry(1.4, .75, .6), new THREE.MeshStandardMaterial({ color: 0x5d4037 })); mesa.position.set(11, .3 + .375, 13.3); g.add(mesa);
    for (const x of [10.7, 11.3]) { const d = new THREE.Mesh(new THREE.CylinderGeometry(.16, .16, .02, 24), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: .2 })); d.position.set(x, 1.065, 13.3); d.userData.disco = 1; g.add(d); }
    pecas.som = g;
  }
  { // bolo de 3 andares
    const g = new THREE.Group(); const mc = new THREE.MeshStandardMaterial({ color: 0xfff3e0, roughness: .5 }), rosa = new THREE.MeshStandardMaterial({ color: 0xf06292, roughness: .4 });
    let y = .79; for (const [r, h] of [[.32, .2], [.24, .18], [.16, .16]]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 28), mc); c.position.set(5, y + h / 2, 8); g.add(c); const b = new THREE.Mesh(new THREE.TorusGeometry(r, .022, 8, 28), rosa); b.rotation.x = Math.PI / 2; b.position.set(5, y + .015, 8); g.add(b); y += h; }
    for (let i = 0; i < 5; i++) { const v = new THREE.Mesh(new THREE.CylinderGeometry(.008, .008, .09, 6), new THREE.MeshStandardMaterial({ color: CORES[i] })); v.position.set(5 + Math.cos(i * 1.26) * .08, y + .045, 8 + Math.sin(i * 1.26) * .08); g.add(v);
      const fl = new THREE.Mesh(new THREE.SphereGeometry(.014, 6, 5), new THREE.MeshBasicMaterial({ color: 0xffb300 })); fl.position.set(v.position.x, y + .1, v.position.z); fl.userData.chama = 1; g.add(fl); }
    pecas.bolo = g;
  }
  { // luzes coloridas (fachos girando)
    const g = new THREE.Group(); g.userData.fachos = [];
    for (const [x, z, c] of [[7, 5, 0xff2d6f], [15, 5, 0x2d9cff], [7, 11, 0x37ff6b], [15, 11, 0xffd12d]]) {
      const geo = new THREE.ConeGeometry(.9, 3, 20, 1, true); geo.translate(0, -1.5, 0);
      const f = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: .16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
      const piv = new THREE.Group(); piv.position.set(x, 3.15, z); piv.add(f); g.add(piv); g.userData.fachos.push(piv);
      const cx = new THREE.Mesh(new THREE.CylinderGeometry(.1, .14, .2, 12), new THREE.MeshStandardMaterial({ color: 0x222222 })); cx.position.set(x, 3.08, z); g.add(cx);
    }
    pecas.spots = g;
  }
  { // globo espelhado
    const g = new THREE.Group(); const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d');
    for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) { const v = 120 + Math.random() * 135; x.fillStyle = `rgb(${v},${v},${v + 10})`; x.fillRect(i * 8, j * 8, 7, 7); }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const bola = new THREE.Mesh(new THREE.SphereGeometry(.32, 24, 16), new THREE.MeshStandardMaterial({ map: t, metalness: .95, roughness: .15, envMapIntensity: 2 })); bola.position.set(11, 2.55, 8); g.add(bola); g.userData.bola = bola;
    const fio = new THREE.Mesh(new THREE.CylinderGeometry(.006, .006, .5), new THREE.MeshBasicMaterial({ color: 0x888888 })); fio.position.set(11, 2.95, 8); g.add(fio);
    // pontinhos de luz girando pelas paredes
    const pts = []; for (let i = 0; i < 160; i++) { const a = Math.random() * 6.28, y = .4 + Math.random() * 2.5; pts.push(Math.cos(a) * 6, y, Math.sin(a) * 5.5); }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const pontos = new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xffffff, size: .07, transparent: true, opacity: .8, blending: THREE.AdditiveBlending, depthWrite: false })); pontos.position.set(11, 0, 8); g.add(pontos); g.userData.pontos = pontos;
    pecas.globo = g;
  }
  { // pista de dança iluminada
    const g = new THREE.Group(); g.userData.ladrilhos = [];
    for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const m = new THREE.Mesh(new THREE.PlaneGeometry(.96, .96), new THREE.MeshBasicMaterial({ color: CORES[(i + j) % 8], transparent: true, opacity: .55 })); m.rotation.x = -Math.PI / 2; m.position.set(8 + i + .5, .009, 5 + j + .5); g.add(m); g.userData.ladrilhos.push(m); }
    pecas.pista = g;
  }
  const pops = [];
  function mostraMarco(id, sim, ja) {
    const p = pecas[id]; if (!p) return;
    if (sim && !p.parent) { grupo.add(p); if (!ja) { p.scale.setScalar(.01); pops.push({ o: p, t: 0 }); } else p.scale.setScalar(1); }
    if (!sim && p.parent) grupo.remove(p);
    marcos[id] = sim;
  }
  const pct = () => Math.min(1, E.pontos / metaDo(E.nivel));

  // ---------------- pontos
  let festa = 0;
  function pontua(n, nome, foto) {
    if (festa > 0 || n <= 0) return;
    const antes = pct();
    E.pontos += n;
    if (nome) { const k = nome; const t = E.top[k] || { n: 0, foto: '' }; t.n += n; if (foto) t.foto = foto; E.top[k] = t; }
    const agora = pct();
    for (const m of MARCOS) if (antes < m.p && agora >= m.p) { if (m.id === 'festa') comecaFesta(); else { mostraMarco(m.id, true); aoMarco && aoMarco(m); } }
    salva(); hud(); aoMudar && aoMudar(info());
  }
  function topo(n = 5) { return Object.entries(E.top).filter(([k]) => k !== 'Chris').sort((a, b) => b[1].n - a[1].n).slice(0, n).map(([nome, v]) => ({ nome, n: v.n, foto: v.foto })); }
  function comecaFesta() {
    festa = 42; mostraMarco('pista', true); mostraMarco('globo', true); mostraMarco('spots', true);
    aoFesta && aoFesta(true, topo(), E.nivel);
    hud();
  }
  function fimFesta() {
    festa = 0; E.nivel++; E.pontos = 0; E.top = {}; salva();
    for (const m of MARCOS) mostraMarco(m.id, false);
    reinicia(); hud(); aoFesta && aoFesta(false, [], E.nivel); aoMudar && aoMudar(info());
  }
  function zera() { E = { nivel: 1, pontos: 0, top: {} }; salva(); festa = 0; for (const m of MARCOS) mostraMarco(m.id, false); reinicia(); hud(); aoMudar && aoMudar(info()); }
  function info() { const meta = metaDo(E.nivel); const prox = MARCOS.find((m) => pct() < m.p); return { nivel: E.nivel, pontos: E.pontos, meta, pct: Math.round(pct() * 100), proximo: prox ? prox.nome : '', festa: festa > 0 }; }

  // ---------------- barra na tela
  const el = document.getElementById('meta');
  function hud() {
    if (!el) return; const i = info();
    el.querySelector('.tit').textContent = `🎉 BAILE DA ESCOLA nº ${i.nivel}`;
    el.querySelector('.ench').style.width = Math.max(2, i.pct) + '%';
    el.querySelector('.num').textContent = i.festa ? 'FESTA!' : `${i.pct}%`;
    const prox = MARCOS.find((m) => pct() < m.p);
    el.querySelector('.prox').textContent = i.festa ? 'O baile está pronto!' : prox ? `Próximo: ${prox.em} ${prox.nome} (${Math.round(prox.p * 100)}%)` : '';
    el.querySelector('.cont').textContent = `${Math.min(i.pontos, i.meta)} / ${i.meta} enfeites`;
  }

  // ---------------- a cada quadro
  const _c = new THREE.Color();
  function update(dt, t) {
    for (let i = anim.length - 1; i >= 0; i--) { const a = anim[i]; a.t += dt; const k = Math.min(1, a.t / .5); a.sl.vis = k; a.sl.obj.scale.setScalar(Math.max(.01, k < 1 ? k + Math.sin(k * Math.PI) * .3 : 1)); if (k >= 1) anim.splice(i, 1); }
    for (let i = brilhos.length - 1; i >= 0; i--) { const b = brilhos[i]; b.t += dt; b.sp.position.addScaledVector(b.sp.userData.v, dt); b.sp.material.opacity = Math.max(0, 1 - b.t / .9); b.sp.scale.setScalar(.25 + b.t * .4); if (b.t > .9) { grupo.remove(b.sp); b.sp.material.dispose(); brilhos.splice(i, 1); } }
    // enfeites mexendo (balões balançam, cortina brilha, luzinhas piscam)
    MAT.luz.color.setScalar(.75 + .25 * Math.sin(t * 5));
    for (const sl of slots) { if (!sl.vis || !sl.obj) continue; const u = sl.obj.userData; if (u.balanca) sl.obj.rotation.z = Math.sin(t * 1.3 + sl.i) * .05; if (u.tremula) sl.obj.children[0].rotation.y = Math.sin(t * 2 + sl.i) * .03; if (u.facho) u.facho.rotation.z = Math.sin(t * .8 + sl.i) * .35; }
    for (let i = pops.length - 1; i >= 0; i--) { const p = pops[i]; p.t += dt; const k = Math.min(1, p.t / .7); p.o.scale.setScalar(Math.max(.01, k < 1 ? k + Math.sin(k * Math.PI) * .25 : 1)); if (k >= 1) pops.splice(i, 1); }
    // peças grandes animadas
    if (pecas.som.parent) pecas.som.traverse((o) => { if (o.userData.disco) o.rotation.y += dt * 3; if (o.userData.cone) o.scale.setScalar(1 + Math.max(0, Math.sin(t * 13)) * .06); });
    if (pecas.bolo.parent) pecas.bolo.traverse((o) => { if (o.userData.chama) o.scale.setScalar(.8 + Math.random() * .5); });
    const ritmo = festa > 0 ? 2.2 : 1;
    if (pecas.spots.parent) pecas.spots.userData.fachos.forEach((f, i) => { f.rotation.x = Math.sin(t * .7 * ritmo + i) * .5; f.rotation.z = Math.cos(t * .55 * ritmo + i * 2) * .5; });
    if (pecas.globo.parent) { pecas.globo.userData.bola.rotation.y += dt * .8 * ritmo; pecas.globo.userData.pontos.rotation.y += dt * .25 * ritmo; }
    if (pecas.pista.parent) pecas.pista.userData.ladrilhos.forEach((m, i) => { const f = Math.floor(t * (festa > 0 ? 4 : 1.2) + i * 7.3) % 8; m.material.color.setHex(CORES[f]); m.material.opacity = festa > 0 ? .75 : .45; });
    if (festa > 0) { festa -= dt; if (festa <= 0) fimFesta(); }
  }
  reinicia(); hud();
  return {
    reserva, enfeita, extra, pontua, update, info, topo, zera, hud, texs, get festa() { return festa > 0; },
    get caixa() { return new THREE.Vector3(8.2, 0, 3.6); },
    _debug: { E, ordem: () => ordem, slots },
    pula(p) { E.pontos = Math.round(metaDo(E.nivel) * p) - 1; reinicia(); hud(); pontua(1, 'teste', ''); },
  };
}
