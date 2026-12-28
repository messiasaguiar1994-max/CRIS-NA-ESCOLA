// Enfeites do baile que dá para reconhecer de longe: cada ajudante coloca UM destes
// (cacho de balões, cortina brilhante, holofote, lanterna de papel, ursinho, vaso de flores,
// varal de bandeirinhas, cordão de luzinhas, bandeja de docinhos, estrela, pôster, coração).
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const CORES = [0xe53935, 0xffb300, 0x1e88e5, 0x43a047, 0x8e24aa, 0xf06292, 0x00acc1, 0xff7043, 0xfdd835];
export const TIPOS = {
  baloes: { nome: 'um cacho de balões', em: '🎈', baixo: true },
  cortina: { nome: 'uma cortina brilhante', em: '✨', baixo: false },
  holofote: { nome: 'um holofote', em: '🔦', baixo: true },
  lanterna: { nome: 'uma lanterna de papel', em: '🏮', baixo: false },
  ursinho: { nome: 'um ursinho de pelúcia', em: '🧸', baixo: true },
  vaso: { nome: 'um vaso de flores', em: '💐', baixo: true },
  varal: { nome: 'um varal de bandeirinhas', em: '🎏', baixo: false },
  luzes: { nome: 'um cordão de luzinhas', em: '💡', baixo: false },
  bandeja: { nome: 'uma bandeja de docinhos', em: '🍬', baixo: true },
  estrela: { nome: 'uma estrela dourada', em: '⭐', baixo: false },
  poster: { nome: 'um pôster do baile', em: '🖼️', baixo: false },
  coracao: { nome: 'um coração de papel', em: '❤️', baixo: false },
};

// ---------------- materiais (poucos, para o PC não pesar)
export const MAT = {
  solido: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 }),
  pelucia: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
  brilho: new THREE.MeshStandardMaterial({ vertexColors: true, metalness: .85, roughness: .22, envMapIntensity: 1.6 }),
  balao: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .25, metalness: .05 }),
  luz: new THREE.MeshBasicMaterial({ vertexColors: true }),
  papel: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  facho: new THREE.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: .13, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
};
const cor = new THREE.Color();
function parte(g, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
  g = g.index ? g.toNonIndexed() : g.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(sx, sy, sz));
  g.applyMatrix4(m);
  cor.setHex(c); const n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { a[i * 3] = cor.r; a[i * 3 + 1] = cor.g; a[i * 3 + 2] = cor.b; }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
const junta = (ps) => mergeGeometries(ps, false);
const G = {
  esf: new THREE.SphereGeometry(1, 14, 10), esfP: new THREE.SphereGeometry(1, 8, 6), cil: new THREE.CylinderGeometry(1, 1, 1, 12), cilP: new THREE.CylinderGeometry(1, 1, 1, 5),
  caixa: new THREE.BoxGeometry(1, 1, 1), cone: new THREE.ConeGeometry(1, 1, 12), toro: new THREE.TorusGeometry(1, .06, 6, 20),
  tri: (() => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-.5, 0, 0, .5, 0, 0, 0, -1, 0, .5, 0, 0, -.5, 0, 0, 0, -1, 0], 3)); g.computeVertexNormals(); return g; })(),
  estrela: (() => { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .42 : 1, a = i / 10 * Math.PI * 2 + Math.PI / 2; i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r); } return new THREE.ExtrudeGeometry(s, { depth: .12, bevelEnabled: false }); })(),
  coracao: (() => { const s = new THREE.Shape(); s.moveTo(0, -.9); s.bezierCurveTo(-1.3, .1, -.7, 1, 0, .4); s.bezierCurveTo(.7, 1, 1.3, .1, 0, -.9); return new THREE.ExtrudeGeometry(s, { depth: .15, bevelEnabled: false }); })(),
};
const so = (c) => [c];
// fio fininho entre dois pontos
function fio(a, b, c = 0x333333, r = .006) { const d = new THREE.Vector3().subVectors(b, a), L = d.length(); const g = parte(G.cilP, c, 0, 0, 0, 0, 0, 0, r, L, r); const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); g.applyMatrix4(new THREE.Matrix4().compose(a.clone().lerp(b, .5), q, new THREE.Vector3(1, 1, 1))); return g; }

// cada função devolve um grupo com o enfeite (origem no chão/parede, virado para +z = para dentro do salão)
const MONTA = {
  baloes(R) {
    const ps = [], fs = []; const cs = [CORES[(R() * 9) | 0], CORES[(R() * 9) | 0], CORES[(R() * 9) | 0]];
    [[-.16, 1.55, 0], [.17, 1.7, .04], [0, 1.95, -.05], [.02, 1.35, .14]].forEach(([x, y, z], i) => { ps.push(parte(G.esf, cs[i % 3], x, y, z, 0, 0, 0, .21, .25, .21), parte(G.cone, cs[i % 3], x, y - .27, z, Math.PI, 0, 0, .03, .05, .03)); fs.push(fio(new THREE.Vector3(x, y - .29, z), new THREE.Vector3(0, .08, 0), 0xeeeeee, .004)); });
    ps.push(parte(G.caixa, 0xffcf3f, 0, .05, 0, 0, .5, 0, .12, .1, .12));
    const g = new THREE.Group(); g.add(new THREE.Mesh(junta(ps), MAT.balao), new THREE.Mesh(junta(fs), MAT.solido)); g.userData.balanca = 1; return g;
  },
  cortina(R) {
    const ps = [parte(G.caixa, 0x444444, 0, 2.62, 0, 0, 0, 0, 1.35, .04, .04)]; const cs = [[0xffd54f, 0xe0e0e0], [0xf48fb1, 0xffd54f], [0x90caf9, 0xe0e0e0], [0xce93d8, 0xffd54f]][(R() * 4) | 0];
    for (let i = 0; i < 34; i++) { const x = -.64 + i * .039; ps.push(parte(G.caixa, cs[i % 2], x, 1.32, .01 * Math.sin(i * 2.3), 0, 0, (R() - .5) * .03, .026, 2.58, .006)); }
    const g = new THREE.Group(); g.add(new THREE.Mesh(junta(ps), MAT.brilho)); g.userData.tremula = 1; return g;
  },
  holofote(R) {
    const ps = [parte(G.cil, 0x222222, 0, .02, 0, 0, 0, 0, .22, .04, .22), parte(G.cil, 0x333333, 0, .25, 0, 0, 0, 0, .025, .5, .025)];
    ps.push(parte(G.cil, 0x1a1a1a, 0, .58, .05, -.75, 0, 0, .13, .3, .13), parte(G.cil, 0xfff7c2, 0, .69, .15, -.75, 0, 0, .11, .02, .11));
    const g = new THREE.Group(); g.add(new THREE.Mesh(junta(ps), MAT.solido));
    const cg = new THREE.ConeGeometry(.7, 2.6, 16, 1, true); cg.translate(0, -1.3, 0); cg.rotateX(Math.PI);
    const f = new THREE.Mesh(cg, MAT.facho); f.position.set(0, .7, .16); f.rotation.x = -.75; g.add(f); g.userData.facho = f; return g;
  },
  lanterna(R) {
    const c = [0xff7043, 0xffca28, 0xec407a, 0x66bb6a, 0x42a5f5][(R() * 5) | 0];
    const ps = [parte(G.esf, c, 0, 0, 0, 0, 0, 0, .26, .23, .26)];
    const rs = [parte(G.cil, 0x222222, 0, .24, 0, 0, 0, 0, .1, .04, .1), parte(G.cil, 0x222222, 0, -.24, 0, 0, 0, 0, .1, .04, .1), fio(new THREE.Vector3(0, .26, 0), new THREE.Vector3(0, .6, 0), 0x222222)];
    for (let i = 0; i < 4; i++) rs.push(parte(G.toro, 0xaa4400, 0, -.15 + i * .1, 0, Math.PI / 2, 0, 0, .24 * Math.cos((-.15 + i * .1) / .26 * 1.2) + .02, .24 * Math.cos((-.15 + i * .1) / .26 * 1.2) + .02, .4));
    const g = new THREE.Group(); g.add(new THREE.Mesh(junta(ps), MAT.luz), new THREE.Mesh(junta(rs), MAT.solido)); g.userData.balanca = 1; return g;
  },
  ursinho(R) {
    const c = [0x8d5a2b, 0xc89a5a, 0xf2f2f2, 0xf3a5c0][(R() * 4) | 0], claro = 0xf3dfc0;
    const ps = [parte(G.esf, c, 0, .26, 0, 0, 0, 0, .21, .23, .18), parte(G.esf, claro, 0, .24, .13, 0, 0, 0, .13, .15, .07), parte(G.esf, c, 0, .6, .02, 0, 0, 0, .16), parte(G.esf, claro, 0, .56, .15, 0, 0, 0, .07, .055, .05), parte(G.esf, 0x111111, 0, .59, .2, 0, 0, 0, .025),
      parte(G.esf, 0x111111, -.06, .66, .14, 0, 0, 0, .022), parte(G.esf, 0x111111, .06, .66, .14, 0, 0, 0, .022), parte(G.esf, c, -.12, .74, 0, 0, 0, 0, .06, .06, .035), parte(G.esf, c, .12, .74, 0, 0, 0, 0, .06, .06, .035),
      parte(G.esf, c, -.22, .32, .06, 0, 0, .6, .07, .13, .07), parte(G.esf, c, .22, .32, .06, 0, 0, -.6, .07, .13, .07), parte(G.esf, c, -.12, .08, .16, 1.3, 0, 0, .08, .13, .08), parte(G.esf, c, .12, .08, .16, 1.3, 0, 0, .08, .13, .08),
      parte(G.cone, 0xe53935, -.06, .46, .14, 0, 0, Math.PI / 2, .04, .08, .03), parte(G.cone, 0xe53935, .06, .46, .14, 0, 0, -Math.PI / 2, .04, .08, .03)];
    const g = new THREE.Group(); g.add(new THREE.Mesh(junta(ps), MAT.pelucia)); return g;
  },
  vaso(R) {
    const c = [0x4fc3f7, 0xffffff, 0xff8a65][(R() * 3) | 0]; const ps = [parte(G.cil, c, 0, .12, 0, 0, 0, 0, .09, .24, .09), parte(G.cil, c, 0, .26, 0, 0, 0, 0, .07, .04, .07)];
    for (let i = 0; i < 6; i++) { const a = i * 1.05, r = i ? .1 : 0, x = Math.cos(a) * r, z = Math.sin(a) * r, y = .5 + (i ? 0 : .07); ps.push(parte(G.cilP, 0x2e7d32, x * .5, .38 + (y - .5) / 2, z * .5, 0, 0, 0, .008, y - .26, .008), parte(G.esfP, CORES[(R() * 9) | 0], x, y, z, 0, 0, 0, .06), parte(G.esfP, 0xffee58, x, y + .02, z + .03, 0, 0, 0, .022)); }
    const g = new THREE.Group(); g.add(new THREE.Mesh(junta(ps), MAT.solido)); return g;
  },
  varal(R, s) {
    const ps = [], fs = []; const a = s.a, b = s.b; const pts = [];
    for (let k = 0; k <= 20; k++) { const t = k / 20, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * .35; pts.push(p); }
    for (let k = 0; k < 20; k++) fs.push(fio(pts[k], pts[k + 1], 0x333333, .006));
    const ang = Math.atan2(b.x - a.x, b.z - a.z) + Math.PI / 2;
    const L = a.distanceTo(b), n = Math.floor(L / .38);
    for (let k = 1; k < n; k++) { const t = k / n, p = a.clone().lerp(b, t); p.y -= Math.sin(t * Math.PI) * .35; ps.push(parte(G.tri, CORES[k % 9], p.x, p.y, p.z, 0, ang, 0, .28, .3, 1)); }
    const g = new THREE.Group(); g.add(new THREE.Mesh(junta(ps), MAT.papel), new THREE.Mesh(junta(fs), MAT.solido)); g.userData.mundo = 1; return g;
  },
  luzes(R, s) {
    const ps = [], fs = []; const L = s.L, n = Math.floor(L / .25);
    for (let k = 0; k < n; k++) { const x = -L / 2 + (k + .5) * L / n, y = -Math.abs(Math.sin((k + .5) / n * Math.PI * 3)) * .12; ps.push(parte(G.esfP, [0xff3b3b, 0xffd23b, 0x3bff6a, 0x3bb8ff, 0xff5ce1][k % 5], x, y - .04, .02, 0, 0, 0, .045, .06, .045)); if (k) fs.push(fio(new THREE.Vector3(x - L / n, -Math.abs(Math.sin((k - .5) / n * Math.PI * 3)) * .12, .02), new THREE.Vector3(x, y, .02), 0x1b3b1b, .006)); }
    const g = new THREE.Group(); g.add(new THREE.Mesh(junta(ps), MAT.luz), new THREE.Mesh(junta(fs), MAT.solido)); g.userData.pisca = g.children[0]; return g;
  },
  bandeja(R) {
    const ps = [parte(G.cil, 0xcfd8dc, 0, .015, 0, 0, 0, 0, .24, .03, .24)];
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.28 + (i > 7 ? .3 : 0), r = i > 7 ? .07 : .16, x = Math.cos(a) * (i > 7 ? .07 : r), z = Math.sin(a) * r; const c = [0x4e2a1a, 0xf48fb1, 0xffffff, 0xffcc80][i % 4]; ps.push(parte(G.cil, 0xffffff, x, .045, z, 0, 0, 0, .035, .03, .035), parte(G.esfP, c, x, .075, z, 0, 0, 0, .033, .03, .033)); }
    const g = new THREE.Group(); g.add(new THREE.Mesh(junta(ps), MAT.solido)); return g;
  },
  estrela(R) { const g = new THREE.Group(); g.add(new THREE.Mesh(junta([parte(G.estrela, [0xffd700, 0xd9d9d9, 0xffb347][(R() * 3) | 0], 0, 0, 0, 0, 0, (R() - .5) * .5, .28, .28, .3)]), MAT.brilho)); g.userData.gira = 1; return g; },
  coracao(R) { const g = new THREE.Group(); g.add(new THREE.Mesh(junta([parte(G.coracao, [0xe53935, 0xf06292, 0xff4081][(R() * 3) | 0], 0, 0, 0, 0, 0, (R() - .5) * .3, .22, .22, .3)]), MAT.solido)); return g; },
  poster(R, s, texs) { const g = new THREE.Group(); const m = new THREE.Mesh(new THREE.PlaneGeometry(.72, 1), texs[s.i % texs.length]); m.position.z = .01; g.add(m); return g; },
};
// pôsteres anos 80 (desenhados no navegador)
export function criaPosteres() {
  const des = [
    ['DANCE!', '#ff4f9a', '#1b1464', (g) => { g.fillStyle = '#ffcf3f'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(128, 250, 30 + i * 22, Math.PI, 0); g.lineWidth = 9; g.strokeStyle = ['#ff4f9a', '#ffcf3f', '#43e97b', '#38bdf8', '#a855f7', '#fff'][i]; g.stroke(); } }],
    ['BAILE 84', '#ffcf3f', '#0b3d2e', (g) => { g.fillStyle = '#ddd'; g.beginPath(); g.arc(128, 190, 70, 0, 7); g.fill(); g.fillStyle = '#222'; g.beginPath(); g.arc(128, 190, 62, 0, 7); g.fill(); g.fillStyle = '#e53935'; g.beginPath(); g.arc(128, 190, 22, 0, 7); g.fill(); }],
    ['FUNK!', '#43e97b', '#3a0d47', (g) => { g.fillStyle = '#222'; g.fillRect(48, 150, 160, 100); g.fillStyle = '#ffcf3f'; g.fillRect(58, 160, 140, 40); g.fillStyle = '#fff'; g.beginPath(); g.arc(98, 225, 15, 0, 7); g.arc(158, 225, 15, 0, 7); g.fill(); }],
    ['DISCO', '#38bdf8', '#3b1010', (g) => { for (let i = 0; i < 40; i++) { g.fillStyle = `hsl(${i * 37},80%,${55 + (i % 3) * 10}%)`; g.fillRect(70 + (i % 8) * 15, 140 + Math.floor(i / 8) * 15, 13, 13); } }],
  ];
  return des.map(([t, c, f, d]) => { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 356; const g = cv.getContext('2d'); g.fillStyle = f; g.fillRect(0, 0, 256, 356); g.strokeStyle = '#fff'; g.lineWidth = 8; g.strokeRect(8, 8, 240, 340); d(g); g.font = '900 54px Impact,Arial Black,sans-serif'; g.textAlign = 'center'; g.fillStyle = c; g.fillText(t, 128, 90); g.font = 'bold 22px Arial'; g.fillStyle = '#fff'; g.fillText('ESCOLA · SEXTA 20H', 128, 330); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; return new THREE.MeshBasicMaterial({ map: tx }); });
}

// ---------------- onde cada coisa vai (refeitório: x 4–18, z 2–14; porta no norte em x 10)
export function lugares() {
  const L = []; const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const add = (tipo, pos, yaw, em, extra = {}) => L.push({ tipo, pos, yaw, em: V(em[0], 0, em[1]), ...extra });
  // parede norte (z=2, enfeite olhando +z) e sul (z=14, olhando -z)
  const N = (x) => [x, 2.8], S = (x) => [x, 13.2];
  for (const x of [5.0, 6.4, 11.8, 13.2, 14.6, 16.0]) add('cortina', V(x, 0, 2.06), 0, N(x));
  for (const x of [5.0, 6.4, 7.8, 13.9, 15.3, 16.7]) add('cortina', V(x, 0, 13.94), Math.PI, S(x));
  for (const x of [5.0, 6.4, 11.8, 13.2, 14.6, 16.0]) add('coracao', V(x, 2.86, 2.03), 0, N(x));
  for (const x of [5.0, 6.4, 7.8, 13.9, 15.3, 16.7]) add('coracao', V(x, 2.86, 13.97), Math.PI, S(x));
  // paredes oeste (em cima da mesa) e leste (em cima do balcão)
  for (const z of [4.6, 6.2, 9.8, 11.4]) add('estrela', V(4.05, 2.0, z), Math.PI / 2, [6.15, z]);
  for (const z of [4.6, 6.2, 7.8, 9.4, 11.0]) add('estrela', V(17.95, 2.05, z), -Math.PI / 2, [16.3, z]);
  for (const z of [5.4, 8.0, 10.6]) add('poster', V(4.03, 1.55, z), Math.PI / 2, [6.15, z]);
  for (const z of [5.4, 8.6, 10.2]) add('poster', V(17.97, 1.6, z), -Math.PI / 2, [16.3, z]);
  // cordões de luzinhas logo abaixo do teto (pedaços de ~3 m)
  for (const [a, b] of [[4.2, 7.2], [7.2, 10.2], [10.2, 13.2], [13.2, 16.2], [16.2, 17.8]]) { add('luzes', V((a + b) / 2, 3.08, 2.04), 0, N((a + b) / 2), { L: b - a }); add('luzes', V((a + b) / 2, 3.08, 13.96), Math.PI, S((a + b) / 2), { L: b - a }); }
  for (const [a, b] of [[2.2, 8], [8, 13.8]]) { add('luzes', V(4.04, 3.08, (a + b) / 2), Math.PI / 2, [6.15, (a + b) / 2], { L: b - a }); add('luzes', V(17.96, 3.08, (a + b) / 2), -Math.PI / 2, [16.3, (a + b) / 2], { L: b - a }); }
  // varais atravessando o salão
  for (const z of [4.2, 5.8, 7.4, 9.0, 10.6, 12.2]) add('varal', V(11, 2.9, z), 0, [11 + (Math.random() - .5) * 2, z], { a: V(4.1, 3.05, z), b: V(17.9, 3.05, z) });
  // lanternas de papel penduradas
  for (const x of [7, 9, 11, 13, 15]) for (const z of [5, 8, 11]) add('lanterna', V(x + (z === 8 ? .5 : 0), 2.5, z), 0, [x + (z === 8 ? .5 : 0) + .4, z + .4]);
  // no chão, encostados nas paredes
  for (const [x, z, yv] of [[4.6, 2.55, .6], [17.4, 2.6, -.6], [4.6, 13.45, 2.5], [17.4, 13.45, -2.5], [8.8, 13.4, Math.PI], [13.2, 13.4, Math.PI], [9.0, 2.5, 0], [11.0, 2.5, 0], [5.0, 3.6, Math.PI / 2], [5.0, 12.4, Math.PI / 2], [17.4, 12.6, -Math.PI / 2], [6.8, 13.5, Math.PI], [15.2, 13.5, Math.PI]])
    add('baloes', V(x, 0, z), yv, [x + Math.sin(yv) * .75, z + Math.cos(yv) * .75]);
  for (const [x, y, z, yv] of [[5.8, 0, 13.5, Math.PI], [16.2, 0, 13.5, Math.PI], [12.5, 0, 2.5, 0], [7.0, 0, 2.5, 0], [14.5, 0, 2.5, 0], [9.5, .3, 12.85, Math.PI], [12.5, .3, 12.85, Math.PI], [17.4, 0, 8.0, -Math.PI / 2]])
    add('ursinho', V(x, y, z), yv, [x + Math.sin(yv) * .8, z + Math.cos(yv) * .8]);
  for (const [x, z, yv] of [[4.7, 2.7, .8], [17.3, 13.3, -2.4], [4.7, 13.3, 2.4], [16.5, 2.6, -.8], [8.6, 12.0, Math.PI - .5], [13.4, 12.0, Math.PI + .5]])
    add('holofote', V(x, 0, z), yv, [x + Math.sin(yv) * .8, z + Math.cos(yv) * .8]);
  // em cima do balcão e da mesa de doces
  for (const z of [4.5, 6.3, 9.9, 11.7]) add('vaso', V(17.3, 1.02, z), -Math.PI / 2, [16.3, z]);
  for (const z of [4.4, 11.6]) add('vaso', V(5.0, .79, z), Math.PI / 2, [6.15, z]);
  for (const z of [5.4, 6.8, 9.2, 10.6]) add('bandeja', V(5.0, .79, z), Math.PI / 2, [6.15, z]);
  for (const z of [7.6, 8.6]) add('bandeja', V(17.3, 1.02, z), -Math.PI / 2, [16.3, z]);
  L.forEach((s, i) => { s.i = i; s.info = TIPOS[s.tipo]; });
  return L;
}

export function montaEnfeite(s, R, texs) {
  const g = MONTA[s.tipo](R, s, texs);
  if (g.userData.mundo) g.position.set(0, 0, 0); else { g.position.copy(s.pos); g.rotation.y = s.yaw; }
  return g;
}
// miniatura para o ajudante carregar nas mãos
export function miniatura(s, texs) {
  let g;
  if (s.tipo === 'varal' || s.tipo === 'luzes') { // rolinho
    g = new THREE.Group(); const m = new THREE.Mesh(junta([parte(G.cil, s.tipo === 'varal' ? 0xf06292 : 0x43a047, 0, 0, 0, 0, 0, Math.PI / 2, .07, .3, .07), parte(G.esfP, 0xffd23b, .1, .07, 0, 0, 0, 0, .03), parte(G.esfP, 0x3bb8ff, -.06, .07, .03, 0, 0, 0, .03)]), MAT.solido); g.add(m); return g;
  }
  g = MONTA[s.tipo](() => .5, s, texs);
  const b = new THREE.Box3().setFromObject(g), sz = b.getSize(new THREE.Vector3()), k = .34 / Math.max(sz.x, sz.y, sz.z);
  const c = b.getCenter(new THREE.Vector3());
  const h = new THREE.Group(); g.position.sub(c); g.traverse((o) => { if (o === g.userData.facho) o.visible = false; }); h.add(g); h.scale.setScalar(k); return h;
}
