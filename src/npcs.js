// Alunos andando, conversando e sentados pela escola (com roupas, cabelos e mochilas variados)
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { preparaAlvo, converteClip } from './retarget.js';

const base = (n) => n.replace(/^mixamorig:?/i, '').replace(/_\d+$/, '');
const MOLETONS = [0xb8352b, 0x2f5fb3, 0x2e8b57, 0xe0b028, 0x7b3fa0, 0xe86a2a, 0x2b2b2b, 0xd9d4c7, 0x1d6f7a, 0xc2185b];
const CALCAS = [0x3b5b8c, 0x2a2a2a, 0x6b5a46, 0x8a8f96, 0x2f3d55, 0x4b4f2a];
const CABELOS = [[.03, .01, .01], [.16, .08, .04], [.32, .2, .1], [.6, .45, .22], [.08, .05, .04]];
const PELES = [[1, 1, 1], [.86, .74, .64], [.66, .5, .4], [.48, .34, .26]];
const sorteia = (a) => a[Math.floor(Math.random() * a.length)];

// coloca a mochila nas costas (preso ao osso do peito, acompanha o corpo)
export function poeMochila(personagem, modelo, { altura = .42, giro = Math.PI / 2, atras = .15, abaixo = .08 } = {}) {
  let peito = null; personagem.traverse((o) => { if (!peito && o.isBone && base(o.name) === 'Spine2') peito = o; });
  if (!peito) return null;
  const m = modelo.clone(true);
  m.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; } });
  const caixa = new THREE.Box3().setFromObject(m); const tam = caixa.getSize(new THREE.Vector3());
  const esc = altura / Math.max(tam.y, .001); m.scale.setScalar(esc);
  const meio = caixa.getCenter(new THREE.Vector3()).multiplyScalar(esc);
  const holder = new THREE.Group(); holder.add(m); m.position.sub(meio);
  m.rotation.y = giro; m.position.applyAxisAngle(new THREE.Vector3(0, 1, 0), giro);
  personagem.updateMatrixWorld(true);
  const p = peito.getWorldPosition(new THREE.Vector3());
  const rot = personagem.getWorldQuaternion(new THREE.Quaternion());
  const atrasV = new THREE.Vector3(0, 0, -1).applyQuaternion(rot);
  holder.position.copy(p).addScaledVector(atrasV, atras); holder.position.y -= abaixo;
  holder.quaternion.copy(rot);
  personagem.parent ? personagem.parent.add(holder) : null;
  peito.attach(holder);
  return holder;
}

export function criaNPCs(cena, gAluno, gChris, mochilas, gZel = null, { semRefeitorio = false } = {}) {
  const modelo = gAluno.scene; modelo.updateMatrixWorld(true);
  const altBase = new THREE.Box3().setFromObject(modelo, true).getSize(new THREE.Vector3()).y;
  // animações do Chris passadas para o esqueleto do aluno (uma vez só)
  const fonte = SkeletonUtils.clone(gChris.scene);
  const molde = SkeletonUtils.clone(modelo);
  const alvo = preparaAlvo(fonte, molde);
  const clip = {};
  for (const n of ['andar1', 'andar2', 'falar1', 'falar2', 'falar3']) { const c = gChris.animations.find((a) => a.name === n); if (c) clip[n] = converteClip(alvo, fonte, c, 24); }
  clip.parado = gAluno.animations[0]; clip.sentado = gAluno.animations[1];
  const velBase = { andar1: 1.41, andar2: 1.5 };

  const lista = [];
  function cria({ area, tipo, pos, rot = 0, rota = null, anim, comMochila = false, altura }) {
    const o = SkeletonUtils.clone(modelo);
    const h = altura || (1.5 + Math.random() * .2);
    o.scale.multiplyScalar(h / altBase);
    // roupas, cabelo, pele e óculos diferentes
    const cMol = sorteia(MOLETONS), cCal = sorteia(CALCAS), cCab = sorteia(CABELOS), cPel = sorteia(PELES), oculos = Math.random() < .35;
    o.traverse((m) => {
      if (!m.isMesh) return; m.frustumCulled = false;
      const nm = m.material.name || '';
      if (/0\.006$/.test(nm)) { m.material = m.material.clone(); m.material.color.setHex(cMol); }
      else if (/0\.003$/.test(nm)) { m.material = m.material.clone(); m.material.color.setHex(cCal); }
      else if (/^25_part3/.test(nm)) { m.material = m.material.clone(); m.material.color.setRGB(...cCab); }
      else if (/Mesh-0-0_0\.1_0_0$|part1-Model-0-Mesh-0-0_1_0_0$/.test(nm)) { m.material = m.material.clone(); m.material.color.setRGB(...cPel); }
      else if (/Mesh-1-1_0\.1_0_0\.002$|7_part2-Model-0-Mesh-1-0_1_0_0\.002$/.test(nm)) m.visible = oculos;
    });
    const p0 = pos || rota[0]; o.position.set(p0[0], 0, p0[1]); o.updateMatrixWorld(true); o.userData.y0 = -new THREE.Box3().setFromObject(o, true).min.y; o.position.y = o.userData.y0; o.rotation.y = rota ? Math.atan2(rota[1][0] - rota[0][0], rota[1][1] - rota[0][1]) : rot; cena.add(o);
    if (comMochila && mochilas.length) poeMochila(o, sorteia(mochilas));
    const mixer = new THREE.AnimationMixer(o);
    const nomeAnim = anim || (tipo === 'anda' ? sorteia(['andar1', 'andar2']) : tipo === 'sentado' ? 'sentado' : 'parado');
    const a = mixer.clipAction(clip[nomeAnim]); a.play(); a.time = Math.random() * clip[nomeAnim].duration;
    const npc = { o, mixer, tipo, area, rota, alvo: 1, vel: (velBase[nomeAnim] || 1.4) * h / 1.62, conversa: 0, acao: a };
    if (rota) { o.position.set(rota[0][0], o.userData.y0 || 0, rota[0][1]); }
    lista.push(npc); return npc;
  }
  // ---- corredor: andando para lá e para cá, e dois conversando nos armários
  cria({ area: 'corredor', tipo: 'anda', rota: [[-17, .95], [17, .95], [17, -.95], [-17, -.95]], comMochila: true });
  cria({ area: 'corredor', tipo: 'anda', rota: [[15, -.95], [-15, -.95], [-15, .95], [15, .95]], comMochila: true });
  cria({ area: 'corredor', tipo: 'anda', rota: [[2, .95], [18, .95], [18, -.95], [-6, -.95], [-6, .95]], comMochila: Math.random() < .5 });
  const c1 = cria({ area: 'corredor', tipo: 'conversa', pos: [-5.2, -1.15], rot: Math.PI / 2 });
  const c2 = cria({ area: 'corredor', tipo: 'conversa', pos: [-4.3, -1.15], rot: -Math.PI / 2 });
  // ---- sala 12: sentados nas carteiras, olhando para a lousa
  for (const [x, z] of [[-9.1, -6.5], [-4.9, -8.6], [-10.6, -10.7], [-6.4, -4.4], [-3.4, -10.7]]) cria({ area: 'sala', tipo: 'sentado', pos: [x + .5, z], rot: -Math.PI / 2 });
  // ---- refeitório: sentados nos bancos, de frente para a mesa
  if (!semRefeitorio) for (const [x, z, r] of [[7.2, 5.45, 0], [8.4, 6.95, Math.PI], [13.1, 8.65, 0], [12.2, 10.15, Math.PI], [6.8, 13.35, Math.PI]]) cria({ area: 'refeitorio', tipo: 'sentado', pos: [x, z], rot: r });
  // ---- pátio
  cria({ area: 'patio', tipo: 'anda', rota: [[24, 6], [36, 6], [36, -6], [24, -6]], comMochila: true });
  cria({ area: 'patio', tipo: 'anda', rota: [[33, -8], [25, -8], [25, 8], [33, 8]] });
  cria({ area: 'patio', tipo: 'conversa', pos: [33.5, -7.6], rot: Math.PI });
  cria({ area: 'patio', tipo: 'conversa', pos: [33.5, -6.8], rot: 0 });
  // ---- zelador: anda pelo corredor e pelo pátio e, de vez em quando, para e dança swing
  if (gZel) {
    const mz = gZel.scene; mz.updateMatrixWorld(true);
    const altZ = new THREE.Box3().setFromObject(mz, true).getSize(new THREE.Vector3()).y;
    const moldeZ = SkeletonUtils.clone(mz); const alvoZ = preparaAlvo(fonte, moldeZ);
    const clipZ = { andar: converteClip(alvoZ, fonte, gChris.animations.find((a) => a.name === 'andar1'), 24), swing: gZel.animations.find((a) => a.name === 'swing') };
    for (const [area, rota] of [['corredor', [[-16, -.4], [16, -.4], [16, .4], [-16, .4]]], ['patio', [[23, 9], [38, 9], [38, -2], [23, -2]]]]) {
      const o = SkeletonUtils.clone(mz); o.scale.multiplyScalar(1.78 / altZ); o.traverse((m) => { if (m.isMesh) m.frustumCulled = false; });
      o.position.set(rota[0][0], 0, rota[0][1]); o.updateMatrixWorld(true); o.position.y = -new THREE.Box3().setFromObject(o, true).min.y; cena.add(o);
      const mixer = new THREE.AnimationMixer(o); const a = mixer.clipAction(clipZ.andar); a.play();
      lista.push({ o, mixer, tipo: 'zelador', area, rota, alvo: 1, vel: 1.41 * 1.78 / 1.62 * .8, acao: a, clips: clipZ, danca: 0, proxDanca: 15 + Math.random() * 20 });
    }
  }
  // os que conversam trocam de gesto de vez em quando
  for (const n of lista) if (n.tipo === 'conversa') { n.acao.stop(); n.acao = n.mixer.clipAction(clip[sorteia(['falar1', 'falar2', 'falar3', 'parado'])]); n.acao.play(); n.acao.time = Math.random() * 3; n.conversa = 4 + Math.random() * 6; }

  function troca(n, nome) { const b = n.mixer.clipAction(clip[nome]); if (b === n.acao) return; b.reset().play(); b.crossFadeFrom(n.acao, .5, false); n.acao = b; }
  function update(dt, areaVisivel, chrisPos) {
    for (const n of lista) {
      const vis = n.area === areaVisivel; n.o.visible = vis;
      if (!vis) { if (n.rota && !(n.danca > 0)) anda(n, dt, null); continue; } // continuam andando escondidos (sem gastar animação)
      n.mixer.update(dt);
      if (n.tipo === 'zelador') {
        if (n.danca > 0) { n.danca -= dt; if (n.danca <= 0) { const b = n.mixer.clipAction(n.clips.andar); b.reset().play(); b.crossFadeFrom(n.acao, .5, false); n.acao = b; } continue; }
        n.proxDanca -= dt; if (n.proxDanca < 0 && n.clips.swing) { n.proxDanca = 25 + Math.random() * 25; n.danca = 8; const b = n.mixer.clipAction(n.clips.swing); b.reset().play(); b.time = Math.random() * 10; b.crossFadeFrom(n.acao, .5, false); n.acao = b; continue; }
      }
      if (n.rota) anda(n, dt, chrisPos);
      if (n.tipo === 'conversa') { n.conversa -= dt; if (n.conversa < 0) { troca(n, sorteia(['falar1', 'falar2', 'falar3', 'parado'])); n.conversa = 4 + Math.random() * 6; } }
    }
  }
  function anda(n, dt, chrisPos) {
    const [tx, tz] = n.rota[n.alvo]; const p = n.o.position;
    const dx = tx - p.x, dz = tz - p.z, d = Math.hypot(dx, dz);
    let alvoRot = Math.atan2(dx, dz), dr = alvoRot - n.o.rotation.y; while (dr > Math.PI) dr -= Math.PI * 2; while (dr < -Math.PI) dr += Math.PI * 2;
    n.o.rotation.y += dr * Math.min(1, dt * 4);
    // desvia um pouco do Chris
    let freio = 1; if (chrisPos) { const cx = chrisPos.x - p.x, cz = chrisPos.z - p.z, cd = Math.hypot(cx, cz); if (cd < .9) { freio = .35; p.x -= cx / cd * dt * .6; p.z -= cz / cd * dt * .6; } }
    const passo = Math.min(d, n.vel * dt * freio * Math.max(.3, Math.cos(Math.min(1.4, Math.abs(dr)))));
    p.x += Math.sin(n.o.rotation.y) * passo; p.z += Math.cos(n.o.rotation.y) * passo;
    if (d < .3) n.alvo = (n.alvo + 1) % n.rota.length;
  }
  return { lista, update };
}
