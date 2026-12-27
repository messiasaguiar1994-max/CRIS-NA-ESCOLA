// O BAILE DA ESCOLA: o refeitório vai sendo enfeitado (balões, bandeirinhas, luzinhas, docinhos, flores,
// estrelas e confete). Cada ajudante (e o próprio Chris) coloca um enfeite. A barra mostra quanto falta;
// em certas porcentagens aparecem as peças grandes (faixa, som, bolo, luzes coloridas, globo, pista).
// Em 100% começa a festa e depois vem o próximo baile (meta maior).
import * as THREE from 'three';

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
export const metaDo = (nivel) => Math.round(300 * Math.pow(1.5, nivel - 1) / 50) * 50;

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

  // ---------------- lugares dos enfeites
  const cats = {};
  const add = (tipo, pos, em, yaw, extra = {}) => (cats[tipo] ||= []).push({ tipo, pos: new THREE.Vector3(...pos), em: new THREE.Vector3(em[0], 0, em[1]), yaw, ...extra });
  const R0 = rng(77);
  // balões no teto
  for (let x = 6; x <= 16.1; x += .9) for (let z = 4; z <= 12.6; z += .9) { const px = x + (R0() - .5) * .4, pz = z + (R0() - .5) * .4; add('balaoTeto', [px, 2.93 - R0() * .08, pz], [px + .35, pz + .35], R0() * 6.28); }
  // balões presos no chão, junto das paredes
  const cachos = [];
  for (let x = 4.6; x <= 7.6; x += .45) cachos.push([x, 2.55, 0]); for (let x = 11.4; x <= 16.4; x += .45) cachos.push([x, 2.55, 0]);
  for (let x = 4.6; x <= 8.8; x += .45) cachos.push([x, 13.45, Math.PI]); for (let x = 13.2; x <= 16.5; x += .45) cachos.push([x, 13.45, Math.PI]);
  for (let z = 12.3; z <= 13.4; z += .45) cachos.push([4.55, z, Math.PI / 2]); for (let z = 2.6; z <= 3.8; z += .45) cachos.push([4.55, z, Math.PI / 2]);
  for (let z = 12.4; z <= 13.4; z += .45) cachos.push([17.45, z, -Math.PI / 2]); for (let z = 2.6; z <= 3.7; z += .45) cachos.push([17.45, z, -Math.PI / 2]);
  for (const [x, z, yv] of cachos) for (let k = 0; k < 2; k++) { const px = x + (R0() - .5) * .2, pz = z + (R0() - .5) * .2; add('balaoChao', [px, 1.15 + R0() * .55, pz], [px + Math.sin(yv) * .65, pz + Math.cos(yv) * .65], yv + Math.PI); }
  // bandeirinhas (varais atravessando o salão)
  const varais = [];
  for (let i = 0; i < 8; i++) {
    const z = 3.4 + i * 1.3, v = { a: new THREE.Vector3(X1, 2.95, z + (i % 2 ? .6 : -.6)), b: new THREE.Vector3(X2, 2.95, z + (i % 2 ? -.6 : .6)), n: 0, linha: null }; varais.push(v);
    const L = v.a.distanceTo(v.b), q = Math.floor(L / .42);
    for (let k = 1; k < q; k++) { const t = k / q, p = v.a.clone().lerp(v.b, t); p.y -= Math.sin(t * Math.PI) * .38; add('bandeira', [p.x, p.y, p.z], [p.x, p.z + .5], Math.PI, { varal: i, ang: Math.atan2(v.b.x - v.a.x, v.b.z - v.a.z) }); }
  }
  // luzinhas nas paredes
  const linhasLuz = [];
  for (let x = 4.4; x <= 17.6; x += .4) { add('luz', [x, 2.6 + Math.sin(x * 2.2) * .06, 13.93], [x, 13.2], Math.PI); add('luz', [x, 2.6 + Math.sin(x * 2.2) * .06, 2.07], [x, 2.8], 0); }
  for (let z = 2.4; z <= 13.6; z += .4) { add('luz', [4.07, 2.6 + Math.sin(z * 2.2) * .06, z], [4.8, z], -Math.PI / 2); add('luz', [17.93, 2.6 + Math.sin(z * 2.2) * .06, z], [17.2, z], Math.PI / 2); }
  linhasLuz.push([[4.1, 2.6, 13.93], [17.9, 2.6, 13.93]], [[4.1, 2.6, 2.07], [17.9, 2.6, 2.07]], [[4.07, 2.6, 2.1], [4.07, 2.6, 13.9]], [[17.93, 2.6, 2.1], [17.93, 2.6, 13.9]]);
  // docinhos na mesa (o meio fica para o bolo)
  for (const x of [4.68, 5.0, 5.32]) for (let z = 4.5; z <= 11.55; z += .27) { if (z > 7.3 && z < 8.7) continue; add('doce', [x, .785, z], [6.15, z], -Math.PI / 2); }
  // flores no balcão e na beira do palco
  for (let z = 4.4; z <= 11.7; z += .91) add('flor', [17.3, 1.04, z], [16.3, z], Math.PI / 2);
  add('flor', [9.45, .3, 12.65], [9.45, 11.9], Math.PI); add('flor', [12.55, .3, 12.65], [12.55, 11.9], Math.PI);
  // estrelas de papel nas paredes
  for (let x = 5; x <= 17; x += .85) { if (x > 9 && x < 11) continue; add('estrela', [x, 1.55 + R0() * .75, 2.03], [x, 2.8], 0, { n: [0, 0, 1] }); }
  for (let x = 5; x <= 17; x += .85) { if (x > 8.9 && x < 13.1) continue; add('estrela', [x, 1.45 + R0() * .4, 13.97], [x, 13.2], Math.PI, { n: [0, 0, -1] }); }
  for (let z = 3; z <= 13.2; z += .85) add('estrela', [4.03, 1.5 + R0() * .7, z], [4.85, z], -Math.PI / 2, { n: [1, 0, 0] });
  // confete no chão da pista
  for (let i = 0; i < 150; i++) { const x = 7 + R0() * 8.5, z = 4 + R0() * 7.8; add('confete', [x, .006, z], [x + .3, z + .3], R0() * 6.28); }

  // ---------------- malhas (uma por tipo, cada enfeite é uma "cópia" escondida até ser colocado)
  const tmp = new THREE.Object3D(), cor = new THREE.Color();
  const malhas = {};
  function mkInst(tipo, geo, mat, n) { const m = new THREE.InstancedMesh(geo, mat, n); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.frustumCulled = false; grupo.add(m); return m; }
  const balaoG = new THREE.SphereGeometry(.17, 16, 12); balaoG.scale(1, 1.18, 1); balaoG.translate(0, .2, 0);
  { const nb = new THREE.ConeGeometry(.025, .04, 8); nb.rotateX(Math.PI); nb.translate(0, -.005, 0); balaoG.copy(mergeSimples([balaoG, nb])); }
  const balaoM = new THREE.MeshStandardMaterial({ roughness: .28, metalness: .05, envMapIntensity: .9 });
  const fioG = new THREE.CylinderGeometry(.003, .003, 1, 4); fioG.translate(0, -.5, 0);
  const fioM = new THREE.MeshBasicMaterial({ color: 0xdddddd });
  const bandG = new THREE.BufferGeometry(); bandG.setAttribute('position', new THREE.Float32BufferAttribute([-.14, 0, 0, .14, 0, 0, 0, -.25, 0], 3)); bandG.computeVertexNormals();
  const bandM = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  const luzG = new THREE.SphereGeometry(.04, 8, 6); const luzM = new THREE.MeshBasicMaterial();
  const copoG = new THREE.CylinderGeometry(.04, .03, .04, 10); copoG.translate(0, .02, 0); const copoM = new THREE.MeshLambertMaterial({ color: 0xffffff });
  const topoG = new THREE.SphereGeometry(.038, 10, 8); topoG.scale(1, .85, 1); topoG.translate(0, .06, 0); const topoM = new THREE.MeshStandardMaterial({ roughness: .5 });
  const vasoG = new THREE.CylinderGeometry(.05, .04, .16, 10); vasoG.translate(0, .08, 0); const vasoM = new THREE.MeshStandardMaterial({ color: 0x9bd3e8, roughness: .1, metalness: .1, transparent: true, opacity: .8 });
  const florG = new THREE.IcosahedronGeometry(.1, 1); florG.scale(1, .8, 1); florG.translate(0, .24, 0); const florM = new THREE.MeshLambertMaterial();
  const estrelaG = (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .055 : .13, a = i / 10 * Math.PI * 2 + Math.PI / 2; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ShapeGeometry(s); })();
  const estrelaM = new THREE.MeshStandardMaterial({ metalness: .6, roughness: .3, side: THREE.DoubleSide });
  const confG = new THREE.PlaneGeometry(.05, .035); confG.rotateX(-Math.PI / 2); const confM = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  const DEFS = {
    balaoTeto: [[balaoG, balaoM], [fioG, fioM]], balaoChao: [[balaoG, balaoM], [fioG, fioM]], bandeira: [[bandG, bandM]], luz: [[luzG, luzM]],
    doce: [[copoG, copoM], [topoG, topoM]], flor: [[vasoG, vasoM], [florG, florM]], estrela: [[estrelaG, estrelaM]], confete: [[confG, confM]],
  };
  const R1 = rng(1234);
  for (const tipo in cats) {
    malhas[tipo] = DEFS[tipo].map(([g, m]) => mkInst(tipo, g, m, cats[tipo].length));
    cats[tipo].forEach((s, i) => {
      s.i = i; s.cor = tipo === 'luz' ? [0xff3b3b, 0xffd23b, 0x3bff6a, 0x3bb8ff, 0xff5ce1][i % 5] : tipo === 'estrela' ? [0xffd700, 0xd9d9d9, 0xffb347][i % 3] : tipo === 'doce' ? [0x5a3420, 0xf48fb1, 0xffffff, 0x5a3420, 0xffcc80][Math.floor(R1() * 5)] : CORES[Math.floor(R1() * CORES.length)];
      malhas[tipo].forEach((m, k) => { m.setColorAt(i, cor.setHex(k === 1 && tipo === 'balaoTeto' ? 0xdddddd : s.cor)); });
      s.vis = 0; pose(s, 0);
    });
    for (const m of malhas[tipo]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }
  function mergeSimples(gs) { // junta geometrias simples (posição e normal)
    const p = [], n = [], idx = []; let off = 0;
    for (const g0 of gs) { const g = g0.index ? g0 : g0; const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) { p.push(P.getX(i), P.getY(i), P.getZ(i)); n.push(N.getX(i), N.getY(i), N.getZ(i)); } const I = g.index ? g.index.array : [...Array(P.count).keys()]; for (const v of I) idx.push(v + off); off += P.count; }
    const r = new THREE.BufferGeometry(); r.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); r.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); r.setIndex(idx); return r;
  }
  // posição de cada enfeite (k = 0 escondido ... 1 pronto)
  function pose(s, k, t = 0) {
    const ms = malhas[s.tipo]; const sc = Math.max(.0001, k);
    const p = s.pos;
    switch (s.tipo) {
      case 'balaoTeto': { const bob = Math.sin(t * 1.3 + s.i) * .015; tmp.position.set(p.x, p.y - .42 + bob, p.z); tmp.rotation.set(Math.sin(t + s.i) * .05, s.yaw, 0); tmp.scale.setScalar(sc); tmp.updateMatrix(); ms[0].setMatrixAt(s.i, tmp.matrix);
        tmp.position.set(p.x, p.y - .42 + bob, p.z); tmp.rotation.set(0, 0, 0); tmp.scale.set(sc, .55 * sc, sc); tmp.updateMatrix(); ms[1].setMatrixAt(s.i, tmp.matrix); break; }
      case 'balaoChao': { const bob = Math.sin(t * 1.1 + s.i) * .03; tmp.position.set(p.x + Math.sin(t * .7 + s.i) * .02, p.y + bob, p.z); tmp.rotation.set(0, s.yaw, Math.sin(t * .9 + s.i) * .06); tmp.scale.setScalar(sc); tmp.updateMatrix(); ms[0].setMatrixAt(s.i, tmp.matrix);
        tmp.position.set(p.x, p.y + bob, p.z); tmp.rotation.set(0, 0, 0); tmp.scale.set(sc, (p.y + bob) * sc, sc); tmp.updateMatrix(); ms[1].setMatrixAt(s.i, tmp.matrix); break; }
      case 'bandeira': tmp.position.copy(p); tmp.rotation.set(Math.sin(t * 2 + s.i) * .12, s.ang + Math.PI / 2, 0); tmp.scale.setScalar(sc); tmp.updateMatrix(); ms[0].setMatrixAt(s.i, tmp.matrix); break;
      case 'estrela': tmp.position.copy(p); tmp.lookAt(p.x + s.n[0], p.y, p.z + s.n[2]); tmp.rotateZ(Math.sin(s.i) * .4); tmp.scale.setScalar(sc); tmp.updateMatrix(); ms[0].setMatrixAt(s.i, tmp.matrix); break;
      default: tmp.position.copy(p); tmp.rotation.set(0, s.yaw, 0); tmp.scale.setScalar(sc); tmp.updateMatrix(); for (const m of ms) m.setMatrixAt(s.i, tmp.matrix);
    }
  }
  // fios dos varais e das luzinhas (aparecem com o primeiro enfeite)
  const linhaM = new THREE.LineBasicMaterial({ color: 0x333333 });
  for (const v of varais) { const pts = []; for (let k = 0; k <= 24; k++) { const t = k / 24, p = v.a.clone().lerp(v.b, t); p.y -= Math.sin(t * Math.PI) * .38; pts.push(p); } v.linha = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), linhaM); v.linha.visible = false; grupo.add(v.linha); }
  const fiosLuz = linhasLuz.map(([a, b]) => { const pts = []; for (let k = 0; k <= 60; k++) { const p = new THREE.Vector3(...a).lerp(new THREE.Vector3(...b), k / 60); p.y += Math.sin((p.x + p.z) * 2.2) * .06; pts.push(p); } const l = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: 0x1a3a1a })); l.visible = false; grupo.add(l); return l; });

  // ---------------- ordem dos enfeites (misturada, sempre igual em cada baile)
  let ordem = [];
  function fazOrdem() {
    const R = rng(E.nivel * 991 + 7); const pilhas = {};
    for (const t in cats) { pilhas[t] = cats[t].slice(); for (let i = pilhas[t].length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [pilhas[t][i], pilhas[t][j]] = [pilhas[t][j], pilhas[t][i]]; } }
    // os varais e as luzinhas vão sendo completados em sequência (fica bonito, não salpicado)
    pilhas.bandeira.sort((a, b) => a.varal - b.varal || a.pos.x - b.pos.x); pilhas.luz.sort((a, b) => (a.pos.z - b.pos.z) * 0 + ((a.pos.x + a.pos.z) - (b.pos.x + b.pos.z)));
    ordem = []; let tot = Object.values(pilhas).reduce((s, a) => s + a.length, 0);
    while (tot > 0) { let r = R() * tot; for (const t in pilhas) { r -= pilhas[t].length; if (r <= 0 && pilhas[t].length) { ordem.push(pilhas[t].shift()); break; } } tot--; }
  }
  let colocados = 0, reservados = 0; const anim = [];
  function mostraJa(s) { s.vis = 1; pose(s, 1); marcaSuja(s.tipo); fios(s); }
  function fios(s) { if (s.tipo === 'bandeira') varais[s.varal].linha.visible = true; if (s.tipo === 'luz') { const l = Math.abs(s.pos.z - 13.93) < .01 ? 0 : Math.abs(s.pos.z - 2.07) < .01 ? 1 : s.pos.x < 5 ? 2 : 3; fiosLuz[l].visible = true; } }
  const sujos = new Set(); const marcaSuja = (t) => sujos.add(t);
  function reinicia() {
    for (const t in cats) for (const s of cats[t]) { s.vis = 0; pose(s, 0); } for (const t in cats) marcaSuja(t);
    for (const v of varais) v.linha.visible = false; for (const l of fiosLuz) l.visible = false;
    anim.length = 0; fazOrdem();
    colocados = Math.min(ordem.length, E.pontos); reservados = colocados;
    for (let i = 0; i < colocados; i++) mostraJa(ordem[i]);
    for (const m of MARCOS) mostraMarco(m.id, pct() >= m.p && m.id !== 'festa', true);
  }
  // reserva o próximo enfeite (de preferência perto de um ponto)
  function reserva(perto) {
    if (reservados >= ordem.length) return null;
    let k = reservados;
    if (perto) { let md = 1e9; for (let i = reservados; i < Math.min(ordem.length, reservados + 25); i++) { const d = ordem[i].em.distanceToSquared(perto); if (d < md) { md = d; k = i; } } }
    const s = ordem[k]; ordem.splice(k, 1); ordem.splice(reservados, 0, s); reservados++;
    return s;
  }
  // põe o enfeite (com um "pulinho") e conta os pontos
  function enfeita(s) {
    if (!s || s.vis) return; s.vis = .0001; colocados++; anim.push({ s, t: 0 }); fios(s);
  }
  function extra(n) { // enfeites a mais (quando um ajudante vale por muitos)
    for (let i = 0; i < n; i++) { const s = reserva(null); if (!s) break; setTimeout(() => enfeita(s), 120 * i); }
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
    for (let i = anim.length - 1; i >= 0; i--) { const a = anim[i]; a.t += dt; const k = Math.min(1, a.t / .45); const e = k < 1 ? 1 + Math.sin(k * Math.PI) * .35 - (1 - k) * (1 - k) * 0 : 1; a.s.vis = k; pose(a.s, Math.max(.01, k) * e, t); marcaSuja(a.s.tipo); if (k >= 1) anim.splice(i, 1); }
    // balões balançando (os visíveis)
    if ((t * 20 | 0) % 2 === 0) for (const tp of ['balaoTeto', 'balaoChao', 'bandeira']) { for (const s of cats[tp]) if (s.vis >= 1) pose(s, 1, t); marcaSuja(tp); }
    // luzinhas piscando
    const L = malhas.luz[0]; for (const s of cats.luz) if (s.vis > 0) { const on = Math.sin(t * 3 + s.i * 1.7) > -.3; L.setColorAt(s.i, _c.setHex(s.cor).multiplyScalar(on ? 1 : .25)); } L.instanceColor.needsUpdate = true;
    for (const tp of sujos) for (const m of malhas[tp]) m.instanceMatrix.needsUpdate = true; sujos.clear();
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
    reserva, enfeita, extra, pontua, update, info, topo, zera, hud, get festa() { return festa > 0; },
    get caixa() { return new THREE.Vector3(8.2, 0, 3.6); },
    _debug: { E, ordem: () => ordem, cats },
    pula(p) { E.pontos = Math.round(metaDo(E.nivel) * p) - 1; reinicia(); hud(); pontua(1, 'teste', ''); },
  };
}
