// A escola dos anos 80: corredor com armários, sala de aula, refeitório e pátio.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as T from './texturas.js';

const ALT = 3.2; // pé-direito

export function criaEscola(cena, { baile = false } = {}) {
  const obstaculos = []; // [x1, z1, x2, z2] onde o Chris e os ajudantes não passam
  const animados = []; // funções chamadas a cada quadro
  // ----- materiais (Lambert = leve no celular)
  const M = {};
  const mat = (k, o) => (M[k] = new THREE.MeshLambertMaterial(o));
  mat('piso', { map: T.piso() }); M.piso.map.repeat.set(1, 1);
  mat('pisoSala', { map: T.piso('#cdbf9c', '#8a5a3c') });
  mat('pisoRef', { map: T.piso('#e6e1d3', '#b23a32') });
  mat('parede', { map: T.parede() });
  mat('paredeSala', { map: T.parede('#7a5a3a', '#efe4c4') });
  mat('paredeRef', { map: T.parede('#c9a227', '#f1ead4') });
  mat('teto', { map: T.teto() });
  mat('arm1', { map: T.armario('#c46a2a', 101) });
  mat('arm2', { map: T.armario('#4f7f9a', 201) });
  mat('arm3', { map: T.armario('#7d8a3a', 301) });
  mat('armLado', { color: 0x6a6a62 });
  mat('madeira', { map: T.madeira() });
  mat('madeiraClara', { map: T.madeira('#c79a62') });
  mat('metal', { color: 0x8c9096 });
  mat('metalEsc', { color: 0x3c3f44 });
  mat('preto', { color: 0x1d1d1f });
  mat('cortica', { map: T.cortica() });
  mat('tijolo', { map: T.tijolo() });
  mat('asfalto', { map: T.asfalto() });
  mat('grama', { map: T.grama() });
  mat('cerca', { map: T.cerca(), transparent: true, alphaTest: .4, side: THREE.DoubleSide });
  mat('vidro', { color: 0xbfe3ff, emissive: 0x6fa8d6, emissiveIntensity: .55 });
  mat('luz', { map: T.luzFluorescente(), emissive: 0xffffff, emissiveIntensity: .95, emissiveMap: null });
  mat('amarelo', { color: 0xf2b705 });
  mat('vermelho', { color: 0xb3261e });
  mat('verdeEsc', { color: 0x2f4a3a });
  mat('branco', { color: 0xf3f0e6 });
  mat('laranja', { color: 0xd8742a });
  mat('borracha', { color: 0x161616 });
  mat('folha', { color: 0x3f7a32 });
  mat('folha2', { color: 0x5b8f3a });
  mat('tronco', { color: 0x5a3e28 });
  mat('predio', { map: T.tijolo(), color: 0xb7a08a });
  mat('bandeja', { color: 0xd8c27a });

  // ----- construtor: junta tudo que é parado num só desenho por material (leve no celular)
  const grupos = {};
  const tmp = new THREE.Object3D();
  function caixa(matK, x, y, z, w, h, d, ry = 0, uv = null) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (uv) escalaUV(g, w, h, d, uv);
    tmp.position.set(x, y, z); tmp.rotation.set(0, ry, 0); tmp.scale.set(1, 1, 1); tmp.updateMatrix();
    g.applyMatrix4(tmp.matrix); (grupos[matK] ||= []).push(g); return g;
  }
  function plano(matK, x, y, z, w, h, rx, ry, rep = null) {
    const g = new THREE.PlaneGeometry(w, h);
    if (rep) { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * rep[0], a.getY(i) * rep[1]); }
    tmp.position.set(x, y, z); tmp.rotation.set(rx, ry, 0, 'YXZ'); tmp.scale.set(1, 1, 1); tmp.updateMatrix();
    g.applyMatrix4(tmp.matrix); (grupos[matK] ||= []).push(g); return g;
  }
  function cilindro(matK, x, y, z, r1, r2, h, seg = 12, rx = 0, rz = 0) {
    const g = new THREE.CylinderGeometry(r1, r2, h, seg);
    tmp.position.set(x, y, z); tmp.rotation.set(rx, 0, rz); tmp.scale.set(1, 1, 1); tmp.updateMatrix();
    g.applyMatrix4(tmp.matrix); (grupos[matK] ||= []).push(g); return g;
  }
  // UV em metros (textura repete pelo tamanho)
  function escalaUV(g, w, h, d, s) {
    const uv = g.attributes.uv, n = g.attributes.normal;
    for (let i = 0; i < uv.count; i++) {
      const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i));
      const [a, b] = nx > .5 ? [d, h] : ny > .5 ? [w, d] : [w, h];
      uv.setXY(i, uv.getX(i) * a / s[0], uv.getY(i) * b / s[1]);
    }
  }
  // parede de x1 a x2 (ou z1 a z2), com textura de 2 m x 3,2 m
  function paredeX(matK, x1, x2, z, faceZ) { // parede ao longo de x, virada para +z (faceZ=1) ou -z
    const w = x2 - x1; plano(matK, (x1 + x2) / 2, ALT / 2, z, w, ALT, 0, faceZ > 0 ? 0 : Math.PI, [w / 2, 1]);
  }
  function paredeZ(matK, z1, z2, x, faceX) {
    const w = z2 - z1; plano(matK, x, ALT / 2, (z1 + z2) / 2, w, ALT, 0, faceX > 0 ? Math.PI / 2 : -Math.PI / 2, [w / 2, 1]);
  }
  function chao(matK, x1, x2, z1, z2, tam = .6, y = 0) {
    const w = x2 - x1, d = z2 - z1; plano(matK, (x1 + x2) / 2, y, (z1 + z2) / 2, w, d, -Math.PI / 2, 0, [w / tam, d / tam]);
  }
  function forro(x1, x2, z1, z2) { const w = x2 - x1, d = z2 - z1; plano('teto', (x1 + x2) / 2, ALT, (z1 + z2) / 2, w, d, Math.PI / 2, 0, [w / 1.2, d / 1.2]); }
  function luzes(x1, x2, z, passo = 3) { for (let x = x1; x <= x2; x += passo) plano('luz', x, ALT - .01, z, .6, 1.2, Math.PI / 2, Math.PI / 2); }
  function quadro(mt, x, y, z, w, h, ry) { // objeto plano solto (cartaz, placa…)
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mt); m.position.set(x, y, z); m.rotation.y = ry; cena.add(m); return m;
  }
  const lam = (map, o = {}) => new THREE.MeshLambertMaterial({ map, ...o });

  // =================== CORREDOR  x[-20,20] z[-2,2]
  chao('piso', -20, 20, -2, 2);
  forro(-20, 20, -2, 2); luzes(-18, 18, 0);
  paredeX('parede', -20, -8.6, -2, 1); paredeX('parede', -7.4, 20, -2, 1);
  paredeX('parede', -20, 9.2, 2, -1); paredeX('parede', 10.8, 20, 2, -1);
  paredeZ('parede', -2, 2, -20, 1);
  paredeZ('parede', -2, -1, 20, -1); paredeZ('parede', 1, 2, 20, -1);
  // vergas das portas
  caixa('parede', -8, 2.75, -2, 1.2, .9, .1, 0); caixa('parede', 10, 2.75, 2, 1.6, .9, .1, 0);
  caixa('metalEsc', 20, 2.85, 0, .12, .7, 2.0);
  // portas da saída (vidro) abertas para fora
  caixa('metalEsc', 20.45, 1.2, -1.45, .9, 2.4, .06, 0); caixa('metalEsc', 20.45, 1.2, 1.45, .9, 2.4, .06, 0);
  plano('vidro', 20.45, 1.35, -1.41, .7, 1.8, 0, 0); plano('vidro', 20.45, 1.35, 1.41, .7, 1.8, 0, Math.PI);
  // armários (frente com textura de 3 armários = 1,2 m)
  const armMats = ['arm1', 'arm2', 'arm3'];
  function bancoArmarios(x1, x2, lado, k) { // lado -1 = parede norte (z=-2), 1 = parede sul (z=2)
    const z = lado * (2 - .2), ry = lado < 0 ? 0 : Math.PI;
    const n = Math.floor((x2 - x1) / 1.2);
    for (let i = 0; i < n; i++) {
      const x = x1 + .6 + i * 1.2;
      caixa('armLado', x, .95 + .03, z, 1.2, 1.9, .37);
      plano(armMats[k % 3], x, .1 + .9 + .03, z - lado * .201, 1.2, 1.8, 0, ry);
    }
    caixa('armLado', x1 + n * .6, .06, z, n * 1.2, .12, .37); // base
  }
  bancoArmarios(-19.6, -13.6, -1, 0); bancoArmarios(-6.8, -0.8, -1, 1); bancoArmarios(1.6, 7.6, -1, 2); bancoArmarios(12, 19.2, -1, 0);
  bancoArmarios(-19.6, -14.8, 1, 1); bancoArmarios(-10.6, -1, 1, 2); bancoArmarios(.2, 8.6, 1, 0); bancoArmarios(11.4, 19.4, 1, 1);
  // murais de cortiça com cartazes
  const corticaM = M.cortica;
  quadro(corticaM, -11.5, 1.6, -1.985, 2.6, 1.3, 0);
  quadro(corticaM, 9.6, 1.6, -1.985, 2.6, 1.3, 0);
  quadro(corticaM, -12.6, 1.6, 1.985, 2.6, 1.3, Math.PI);
  const cartazes = [
    [[['BAILE DE', 30], ['PRIMAVERA', 36], ['1984', 54], ['Sexta 19h', 22], ['Ginásio', 22]], '#ff7ab6', '#2b0a3d', '#ffe14d'],
    [[['VOTE', 40], ['NO', 40], ['GREG!', 50], ['p/ Grêmio', 24]], '#fff4c2', '#1b3a8a', '#d62828'],
    [[['CLUBE DE', 30], ['XADREZ', 44], ['Terças', 24], ['Sala 14', 24]], '#e9e9e9', '#111', '#111'],
    [[['PROIBIDO', 32], ['CORRER', 40], ['NO', 32], ['CORREDOR', 36]], '#ffd000', '#111', '#111'],
    [[['FEIRA DE', 30], ['CIÊNCIAS', 38], ['vulcão de', 22], ['bicarbonato', 22]], '#7ee0c3', '#0d3b2e', '#0d3b2e'],
    [[['TESTES DO', 28], ['TIME DE', 28], ['BASQUETE', 36], ['Quinta 15h', 22]], '#ff8c2a', '#fff', '#fff'],
    [[['FOTO DA', 30], ['TURMA', 40], ['Traga', 22], ['$5 dólares', 26]], '#b8d8ff', '#10243f', '#10243f'],
    [[['SORRIA!', 36], ['Você está', 24], ['na escola', 24], [':)', 50]], '#fffd8a', '#333', null],
  ];
  const posCartaz = [[-12.4, 1.65, -1.97, 0], [-10.6, 1.6, -1.97, 0], [8.8, 1.62, -1.97, 0], [10.4, 1.6, -1.97, 0], [-13.4, 1.6, 1.97, Math.PI], [-11.8, 1.65, 1.97, Math.PI], [-17, 2.55, -1.98, 0], [15.5, 2.55, 1.98, Math.PI]];
  const cartazMeshes = [];
  posCartaz.forEach(([x, y, z, ry], i) => { const [l, f, t, b] = cartazes[i % cartazes.length]; const m = quadro(lam(T.cartaz(l, f, t, b)), x, y, z, .62, .82, ry); m.rotation.z = (i % 3 - 1) * .04; cartazMeshes.push(m); });
  // bebedouro
  caixa('metal', .5, .55, -1.75, .7, 1.1, .5); caixa('metalEsc', .5, 1.12, -1.7, .6, .06, .45); cilindro('metal', .5, 1.18, -1.65, .03, .03, .08);
  // lixeira
  cilindro('metalEsc', -1.1, .4, -1.6, .25, .22, .8, 14); cilindro('metalEsc', 18.6, .4, 1.6, .25, .22, .8, 14);
  // vitrine de troféus (fundo oeste)
  caixa('madeira', -19.75, 1.3, 0, .5, 2.2, 2.6); quadro(lam(T.trofeus()), -19.49, 1.45, 0, 2.3, 1.6, Math.PI / 2);
  quadro(lam(T.placa('DIRETORIA', '#5a2a1a')), -19.48, 2.75, 0, 1.4, .35, Math.PI / 2);
  // placas
  quadro(lam(T.placa('SALA 12', '#1f3b70')), -8, 2.5, -1.92, .9, .25, 0);
  quadro(lam(T.placa('REFEITÓRIO', '#7a1f1f')), 10, 2.5, 1.92, 1.3, .3, Math.PI);
  const saida = quadro(lam(T.placa('SAÍDA', '#b00', '#fff', 256, 96), { emissive: 0xff2020, emissiveIntensity: .5 }), 19.92, 2.6, 0, .7, .26, -Math.PI / 2);
  // relógio de parede
  const rel = quadro(lam(T.relogio()), 3, 2.55, 1.96, .5, .5, Math.PI);
  const pont = (cor, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).translate(0, h / 2 - .01, 0), new THREE.MeshBasicMaterial({ color: cor })); m.position.set(3, 2.55, 1.955); m.rotation.y = Math.PI; cena.add(m); return m; };
  const hMin = pont(0x111111, .02, .2), hHora = pont(0x111111, .03, .13), hSeg = pont(0xc00000, .008, .21);
  animados.push((t) => { const d = new Date(); const s = d.getSeconds() + d.getMilliseconds() / 1000, mi = d.getMinutes() + s / 60, h = (d.getHours() % 12) + mi / 60; hSeg.rotation.z = s / 60 * Math.PI * 2; hMin.rotation.z = mi / 60 * Math.PI * 2; hHora.rotation.z = h / 12 * Math.PI * 2; });
  // alarme de incêndio e extintor
  caixa('vermelho', -4.5, 1.5, 1.96, .18, .25, .06); cilindro('vermelho', 14.6, .45, -1.85, .09, .09, .6, 10); caixa('preto', 14.6, .82, -1.85, .08, .14, .08);

  // =================== SALA DE AULA  x[-14,-2] z[-12,-2]
  chao('pisoSala', -14, -2, -12, -2, .5); forro(-14, -2, -12, -2);
  for (let z = -10.5; z <= -3.5; z += 3.5) luzes(-12, -4, z, 4);
  paredeX('paredeSala', -14, -8.6, -2, -1); paredeX('paredeSala', -7.4, -2, -2, -1);
  paredeX('paredeSala', -14, -2, -12, 1);
  paredeZ('paredeSala', -12, -2, -14, 1);
  // parede leste com janelões
  paredeZ('paredeSala', -12, -2, -2, -1);
  for (let z = -10.5; z <= -3.5; z += 2.3) { plano('vidro', -2.02, 1.85, z, 1.8, 1.3, 0, -Math.PI / 2); caixa('branco', -2.04, 1.85, z, .06, 1.38, .06); caixa('branco', -2.04, 1.85, z, .06, .05, 1.86); caixa('branco', -2.04, 1.18, z, .12, .05, 1.9); }
  // porta da sala aberta
  const portaSala = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.3, .05).translate(.55, 0, 0), [M.madeira, M.madeira, M.madeira, M.madeira, lam(T.porta('12')), lam(T.porta('12'))]);
  portaSala.position.set(-8.55, 1.15, -2.05); portaSala.rotation.y = -1.9; cena.add(portaSala);
  // lousa, mapa e bandeirinhas
  quadro(lam(T.lousa()), -13.97, 1.65, -7, 6, 2, Math.PI / 2); caixa('madeira', -13.92, .62, -7, .12, .05, 6);
  quadro(lam(T.mapaMundi()), -8, 1.8, -11.97, 2.2, 1.3, 0);
  quadro(lam(T.cartaz([['ALFABETO', 30], ['Aa Bb Cc', 34], ['Dd Ee Ff', 34]], '#fff', '#a0261e', '#1f3b70')), -4, 1.8, -11.97, .7, .9, 0);
  const relSala = quadro(lam(T.relogio()), -13.96, 2.85, -3.3, .4, .4, Math.PI / 2);
  // mesa do professor com globo e computador da época
  caixa('madeira', -12.6, .74, -4.6, .9, .06, 1.7); caixa('madeira', -12.6, .37, -5.3, .85, .72, .25); caixa('madeira', -12.6, .37, -3.9, .85, .72, .25);
  const globo = new THREE.Mesh(new THREE.SphereGeometry(.18, 20, 14), lam(T.mapaMundi())); globo.position.set(-12.5, 1.02, -5.1); cena.add(globo);
  cilindro('metalEsc', -12.5, .84, -5.1, .01, .06, .12); animados.push((t, dt) => { globo.rotation.y += dt * .4; });
  caixa('branco', -12.6, .95, -4.1, .38, .3, .34); caixa('preto', -12.42, .97, -4.1, .02, .22, .26); caixa('branco', -12.4, .79, -4.1, .3, .04, .34);
  const telaPc = new THREE.Mesh(new THREE.PlaneGeometry(.25, .19), new THREE.MeshBasicMaterial({ color: 0x33ff66 })); telaPc.position.set(-12.405, .98, -4.1); telaPc.rotation.y = Math.PI / 2; cena.add(telaPc);
  animados.push((t) => { telaPc.material.color.setHSL(.36, 1, .35 + (Math.sin(t * 3) > .9 ? .15 : 0)); });
  // carteiras (5 colunas x 4 fileiras), alunos olham para a lousa (-x)
  for (const x of [-10.6, -9.1, -6.4, -4.9, -3.4]) for (const z of [-4.4, -6.5, -8.6, -10.7]) {
    caixa('madeiraClara', x, .72, z, .55, .04, .6); obstaculos.push([x - .3, z - .32, x + .8, z + .32]); // tampo
    caixa('metal', x + .25, .36, z - .26, .03, .72, .03); caixa('metal', x + .25, .36, z + .26, .03, .72, .03); caixa('metal', x - .25, .36, z - .26, .03, .72, .03); caixa('metal', x - .25, .36, z + .26, .03, .72, .03);
    caixa('madeiraClara', x + .55, .44, z, .4, .04, .4); caixa('madeiraClara', x + .76, .7, z, .03, .44, .4); // cadeira
    caixa('metal', x + .4, .22, z - .18, .03, .44, .03); caixa('metal', x + .4, .22, z + .18, .03, .44, .03); caixa('metal', x + .72, .22, z - .18, .03, .44, .03); caixa('metal', x + .72, .22, z + .18, .03, .44, .03);
    if (Math.random() < .5) caixa(['vermelho', 'laranja', 'amarelo', 'branco'][Math.floor(Math.random() * 4)], x + (Math.random() - .5) * .2, .76, z + (Math.random() - .5) * .3, .2, .03, .27, Math.random()); // caderno
  }

  // =================== REFEITÓRIO  x[4,18] z[2,14]
  chao('pisoRef', 4, 18, 2, 14, .5); forro(4, 18, 2, 14);
  for (let z = 4; z <= 13; z += 3) luzes(6, 16, z, 5);
  paredeX('paredeRef', 4, 9.2, 2, 1); paredeX('paredeRef', 10.8, 18, 2, 1);
  paredeX('paredeRef', 4, 18, 14, -1); paredeZ('paredeRef', 2, 14, 4, 1); paredeZ('paredeRef', 2, 14, 18, -1);
  for (let x = 6; x <= 16; x += 2.5) { plano('vidro', x, 1.9, 13.98, 1.9, 1.2, 0, Math.PI); caixa('branco', x, 1.9, 14, 1.96, .05, .06); caixa('branco', x, 1.28, 14, 2, .05, .12); }
  if (!baile) {
    for (const z of [6.2, 9.4, 12.6]) {
      caixa('madeiraClara', 10.5, .74, z, 9, .05, .85); for (const x of [6.4, 10.5, 14.6]) { caixa('metal', x, .37, z, .06, .72, .5); }
      for (const s of [-.75, .75]) { caixa('madeiraClara', 10.5, .44, z + s, 9, .05, .3); for (const x of [6.4, 10.5, 14.6]) caixa('metal', x, .21, z + s, .05, .42, .05); }
      for (let i = 0; i < 6; i++) { const x = 6.5 + Math.random() * 8, s = Math.random() < .5 ? -.25 : .25; caixa('bandeja', x, .78, z + s, .4, .025, .3); caixa('laranja', x - .08, .8, z + s, .1, .02, .1); caixa('branco', x + .1, .84, z + s - .05, .06, .1, .06); }
    }
  } else {
    // salão do baile: mesas encostadas, pista livre no meio
    mat('toalha', { color: 0xf6d6e4 }); mat('toalhaBorda', { color: 0xe05a8a }); mat('palco', { map: T.madeira('#7a4a2a') });
    caixa('madeiraClara', 5.0, .74, 8, .95, .05, 7.6); caixa('toalha', 5.0, .77, 8, 1.05, .015, 7.7); caixa('toalhaBorda', 5.52, .62, 8, .02, .3, 7.7); caixa('toalhaBorda', 5.0, .62, 4.15, 1.05, .3, .02); caixa('toalhaBorda', 5.0, .62, 11.85, 1.05, .3, .02);
    for (const z of [4.6, 8, 11.4]) caixa('metal', 5.0, .37, z, .5, .72, .06);
    obstaculos.push([4, 4, 5.75, 12]);
    // palco do DJ (parede do fundo)
    caixa('palco', 11, .15, 13.25, 3.6, .3, 1.5); caixa('preto', 11, .31, 12.5, 3.6, .02, .02); obstaculos.push([9.1, 12.4, 12.9, 14]);
    // caixa de enfeites perto da porta
    caixa('madeira', 8.2, .3, 3.0, .8, .6, .6); caixa('amarelo', 8.2, .61, 3.0, .82, .03, .62); obstaculos.push([7.75, 2.65, 8.65, 3.35]);
    quadro(lam(T.placa('ENFEITES', '#ffcf3f', '#5a2a1a', 512, 128)), 8.2, .33, 3.31, .7, .17, 0);
  }
  obstaculos.push([16.8, 3.9, 18, 12.1]); // balcão
  // balcão de comida
  caixa('metal', 17.3, .5, 8, .9, 1, 8); caixa('metalEsc', 17.3, 1.02, 8, .95, .04, 8.05);
  caixa('vidro', 16.95, 1.3, 8, .04, .5, 7.6); for (let z = 4.6; z <= 11.6; z += 1.2) caixa(['laranja', 'amarelo', 'vermelho', 'folha2'][Math.round(z) % 4], 17.4, 1.08, z, .5, .06, .9);
  quadro(lam(T.cardapio()), 17.97, 2.3, 8, 2.2, 1.3, -Math.PI / 2);
  quadro(lam(T.cartaz([['COMA SUA', 28], ['SALADA!', 40], ['(por favor)', 22]], '#c9f2a5', '#1d4d12', '#1d4d12')), 4.02, 1.7, 8, .62, .82, Math.PI / 2);
  quadro(lam(T.cartaz([['NÃO JOGUE', 26], ['COMIDA', 40], ['NOS OUTROS', 26]], '#ffffff', '#b3261e', '#b3261e')), 4.02, 1.7, 11.5, .62, .82, Math.PI / 2);
  // ventiladores de teto girando
  for (const [x, z] of [[7, 6], [14, 6], [7, 11], [14, 11]]) {
    const v = new THREE.Group(); v.position.set(x, ALT - .35, z);
    const haste = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, .35), M.metalEsc); haste.position.y = .17; v.add(haste);
    const p = new THREE.Group(); v.add(p); p.add(new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .08, 12), M.metalEsc));
    for (let i = 0; i < 4; i++) { const pa = new THREE.Mesh(new THREE.BoxGeometry(.6, .01, .12).translate(.38, 0, 0), M.madeira); pa.rotation.y = i * Math.PI / 2; p.add(pa); }
    cena.add(v); animados.push((t, dt) => { p.rotation.y += dt * 4.5; });
  }

  // =================== PÁTIO  x[20,42] z[-12,12]
  chao('asfalto', 20, 42, -12, 12, 3);
  plano('grama', 60, -.01, 0, 80, 120, -Math.PI / 2, 0, [20, 30]);
  // fachada de tijolos (2 andares)
  plano('tijolo', 20, 3.6, -7, 10, 7.2, 0, Math.PI / 2, [5, 3.6]); plano('tijolo', 20, 3.6, 7, 10, 7.2, 0, Math.PI / 2, [5, 3.6]); plano('tijolo', 20, 5.2, 0, 4, 4, 0, Math.PI / 2, [2, 2]);
  for (const z of [-10, -6.5, -3.3, 3.3, 6.5, 10]) for (const y of [1.8, 5.2]) { plano('vidro', 20.03, y, z, 1.4, 1.3, 0, Math.PI / 2); caixa('branco', 20.05, y - .7, z, .12, .06, 1.5); }
  for (const z of [-3.3, 3.3]) { plano('vidro', 20.03, 5.2, z, 1.4, 1.3, 0, Math.PI / 2); }
  quadro(lam(T.placa('ESCOLA ESTADUAL - 1984', '#e8dcc0', '#5a2a1a', 1024, 128)), 20.08, 3.45, 0, 4, .5, Math.PI / 2);
  // quadra
  const linhas = new THREE.MeshBasicMaterial({ color: 0xf0f0e8 });
  const linha = (x, z, w, d) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), linhas); m.rotation.x = -Math.PI / 2; m.position.set(x, .012, z); cena.add(m); };
  linha(31, -6, 16, .08); linha(31, 6, 16, .08); linha(23, 0, .08, 12); linha(39, 0, .08, 12); linha(31, 0, .08, 12);
  const arco = new THREE.Mesh(new THREE.RingGeometry(1.75, 1.83, 40, 1, Math.PI / 2, Math.PI), linhas); arco.rotation.x = -Math.PI / 2; arco.position.set(39, .013, 0); cena.add(arco);
  const circ = new THREE.Mesh(new THREE.RingGeometry(1.75, 1.83, 40), linhas); circ.rotation.x = -Math.PI / 2; circ.position.set(31, .013, 0); cena.add(circ);
  // tabela de basquete
  cilindro('metalEsc', 40.6, 1.6, 0, .07, .07, 3.2); caixa('metalEsc', 40.1, 3.1, 0, 1, .08, .08);
  caixa('branco', 39.6, 3.35, 0, .05, 1, 1.6); caixa('vermelho', 39.57, 3.2, 0, .02, .4, .5);
  const aro = new THREE.Mesh(new THREE.TorusGeometry(.23, .015, 6, 20), M.laranja); aro.rotation.x = Math.PI / 2; aro.position.set(39.3, 3.05, 0); cena.add(aro);
  // bola quicando sozinha
  const bola = new THREE.Mesh(new THREE.SphereGeometry(.12, 16, 12), M.laranja); cena.add(bola);
  animados.push((t) => { const k = (t * 1.1) % 1; bola.position.set(36 + Math.sin(t * .4) * 1.5, .12 + Math.abs(Math.sin(k * Math.PI)) * 1.1, 4 + Math.cos(t * .4) * 1.2); bola.rotation.z = -t * 4; });
  // cerca de alambrado
  plano('cerca', 42, 1.5, 0, 24, 3, 0, -Math.PI / 2, [12, 1.5]); plano('cerca', 31, 1.5, -12, 22, 3, 0, 0, [11, 1.5]); plano('cerca', 31, 1.5, 12, 22, 3, 0, Math.PI, [11, 1.5]);
  for (let z = -12; z <= 12; z += 3) cilindro('metal', 42, 1.5, z, .04, .04, 3); for (let x = 20; x <= 42; x += 3) { cilindro('metal', x, 1.5, -12, .04, .04, 3); cilindro('metal', x, 1.5, 12, .04, .04, 3); }
  // ônibus escolar
  const bus = new THREE.Group(); bus.position.set(28, 0, -9.6);
  const corpo = new THREE.Mesh(new THREE.BoxGeometry(8, 2.3, 2.4), [M.amarelo, M.amarelo, M.amarelo, M.amarelo, lam(T.janelaOnibus()), lam(T.janelaOnibus())]); corpo.position.y = 1.55; bus.add(corpo);
  const capo = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.2, 2.3), M.amarelo); capo.position.set(4.7, 1, 0); bus.add(capo);
  const frente = new THREE.Mesh(new THREE.BoxGeometry(.05, .5, 1.8), M.metalEsc); frente.position.set(5.42, .9, 0); bus.add(frente);
  for (const [x, z] of [[-2.6, 1.15], [-2.6, -1.15], [3.6, 1.15], [3.6, -1.15]]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(.48, .48, .3, 16), M.borracha); r.rotation.x = Math.PI / 2; r.position.set(x, .48, z); bus.add(r); }
  caixa('preto', 28, .45, -9.6, 8, .2, 2.42);
  cena.add(bus); obstaculos.push([23.9, -10.9, 33.5, -8.3]); obstaculos.push([-13.2, -5.5, -12, -3.6]);
  // árvores (balançando) e prédios do bairro ao longe
  const arvores = [];
  for (let i = 0; i < 11; i++) {
    const a = new THREE.Group(); const x = 45 + (i % 2) * 3 + Math.random(), z = -15 + i * 3;
    a.position.set(x, 0, z);
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(.15, .25, 2.6, 8), M.tronco); tr.position.y = 1.3; a.add(tr);
    const copa = new THREE.Group(); copa.position.y = 3; a.add(copa);
    for (let k = 0; k < 4; k++) { const f = new THREE.Mesh(new THREE.IcosahedronGeometry(1 + Math.random() * .6, 1), k % 2 ? M.folha : M.folha2); f.position.set((Math.random() - .5) * 1.4, Math.random() * 1.2, (Math.random() - .5) * 1.4); copa.add(f); }
    cena.add(a); arvores.push(copa);
  }
  for (let i = 0; i < 12; i++) { const z = -14 + Math.random() * 4; } // (reservado)
  for (const [x, z, h] of [[24, -24, 14], [34, -22, 10], [44, -26, 18], [54, -18, 12], [58, -4, 16], [58, 10, 11], [50, 22, 15], [36, 24, 12], [26, 22, 9]]) {
    const pr = new THREE.Mesh(new THREE.BoxGeometry(8, h, 8), M.predio); pr.position.set(x, h / 2, z); pr.material.map.repeat.set(3, h / 2.5); cena.add(pr);
  }
  animados.push((t) => { arvores.forEach((c, i) => { c.rotation.z = Math.sin(t * .9 + i) * .04; c.rotation.x = Math.cos(t * .7 + i * 1.3) * .03; }); });
  // céu
  const ceuM = new THREE.MeshBasicMaterial({ map: T.ceu(), side: THREE.BackSide, depthWrite: false });
  const ceu = new THREE.Mesh(new THREE.SphereGeometry(160, 24, 12), ceuM); cena.add(ceu);
  // nuvens
  const nuvens = new THREE.Group(); cena.add(nuvens);
  const nm = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .9 });
  for (let i = 0; i < 10; i++) { const n = new THREE.Group(); for (let k = 0; k < 4; k++) { const s = new THREE.Mesh(new THREE.SphereGeometry(3 + Math.random() * 2, 10, 8), nm); s.position.set(k * 3.5 - 5, Math.random() * 1.5, Math.random() * 2); s.scale.y = .55; n.add(s); } n.position.set(30 + Math.random() * 90, 40 + Math.random() * 20, -80 + Math.random() * 160); nuvens.add(n); }
  animados.push((t, dt) => { nuvens.children.forEach(n => { n.position.z += dt * .8; if (n.position.z > 90) n.position.z = -90; }); });

  // ----- junta e cria as malhas estáticas
  for (const k in grupos) {
    const g = mergeGeometries(grupos[k], false); const m = new THREE.Mesh(g, M[k]); m.matrixAutoUpdate = false; cena.add(m);
  }
  // luz fluorescente que pisca (uma só, bem de leve)
  const luzRuim = new THREE.Mesh(new THREE.PlaneGeometry(.6, 1.2), new THREE.MeshBasicMaterial({ color: 0xfffff0 })); luzRuim.rotation.set(Math.PI / 2, 0, Math.PI / 2); luzRuim.position.set(13.5, ALT - .015, 0); cena.add(luzRuim);
  animados.push((t) => { const f = Math.sin(t * 37) * Math.sin(t * 3.1); luzRuim.material.color.setScalar(f > .85 ? .35 : 1); });

  // ----- áreas (para a câmera não atravessar paredes)
  const areas = {
    corredor: { x1: -19.8, x2: 19.8, z1: -1.6, z2: 1.6, teto: 2.9, nome: 'Corredor' },
    sala: { x1: -13.8, x2: -2.2, z1: -11.8, z2: -2.2, teto: 2.9, nome: 'Sala 12' },
    refeitorio: { x1: 4.2, x2: 17.8, z1: 2.2, z2: 13.8, teto: 2.9, nome: 'Refeitório' },
    patio: { x1: 20.6, x2: 41.6, z1: -11.6, z2: 11.6, teto: 12, nome: 'Pátio' },
  };
  function areaDe(x, z) {
    let melhor = 'corredor', md = 1e9;
    for (const k in areas) { const a = areas[k]; const dx = Math.max(a.x1 - x, 0, x - a.x2), dz = Math.max(a.z1 - z, 0, z - a.z2); const d = dx + dz; if (d < md) { md = d; melhor = k; } }
    return melhor;
  }
  // ----- paredes (2D) para a câmera não atravessar: [x1, z1, x2, z2]
  const paredes = [
    [-20, -2, -8.6, -2], [-7.4, -2, 20, -2], [-20, 2, 9.2, 2], [10.8, 2, 20, 2], [-20, -2, -20, 2], [20, -2, 20, -1], [20, 1, 20, 2],
    [-14, -12, -2, -12], [-14, -12, -14, -2], [-2, -12, -2, -2],
    [4, 14, 18, 14], [4, 2, 4, 14], [18, 2, 18, 14],
    [20, -12, 20, -2], [20, 2, 20, 12], [20, -12, 42, -12], [20, 12, 42, 12], [42, -12, 42, 12],
  ];
  // ----- percurso do Chris (volta inteira pela escola); [x, z, parada?]
  const percurso = [
    [-16.6, 0, { olhar: -Math.PI / 2, gesto: 'olhar', seg: 4, lugar: 'trofeus' }],
    [-11, .2], [-8, 0], [-8, -2.6], [-7.75, -3.4], [-7.75, -11.4], [-11.9, -11.4],
    [-12, -7, { olhar: -Math.PI / 2, gesto: 'pensar', seg: 3.5, lugar: 'lousa' }],
    [-12, -3.2], [-8.8, -3.0], [-8, -2.3], [-8, .2],
    [-2.4, .7, { olhar: 0, gesto: 'olhar', seg: 2.5, lugar: 'armario' }],
    [.5, -.9, { olhar: Math.PI, gesto: null, seg: 2.5, lugar: 'bebedouro' }],
    [6, 0], [10, .2], [10, 2.8], [10.2, 4.35], [15.8, 4.4], [15.8, 8, { olhar: Math.PI / 2, gesto: 'pensar', seg: 3, lugar: 'comida' }], [15.8, 11], [5, 11], [4.9, 7.8], [4.9, 4.4], [9.8, 4.3], [10, 2.6], [10.6, .2],
    [19.4, 0], [21.2, 0], [26, -4.2], [35, -3.6, { olhar: Math.PI / 2, gesto: 'apontar', seg: 3, lugar: 'quadra' }], [37, 3], [30, 7], [24, 4], [21.2, .2], [19.4, 0], [6, -.3], [-6, .3],
  ];
  return { animados, areas, areaDe, percurso, paredes, obstaculos, materiais: M, ALT };
}
