// AJUDANTES DO BAILE: cada diamante traz um colega da escola (com o nome e a foto de quem mandou em
// cima da cabeça). Ele entra pela porta do refeitório com uma caixinha de enfeite, vai até o lugar,
// coloca o enfeite (balão, bandeirinha, docinho, luzinha...), comemora e vai embora.
// No máximo MAX na tela; o resto espera na fila. Muita gente de uma vez: cada um vale por vários.
import * as THREE from 'three';
import * as SkeletonUtils from 'three/addons/utils/SkeletonUtils.js';
import { preparaAlvo, converteClip } from './retarget.js';
import { miniatura } from './decor.js';

const MAX = 12;
const MOLETONS = [0xb8352b, 0x2f5fb3, 0x2e8b57, 0xe0b028, 0x7b3fa0, 0xe86a2a, 0x2b2b2b, 0xd9d4c7, 0x1d6f7a, 0xc2185b];
const CALCAS = [0x3b5b8c, 0x2a2a2a, 0x6b5a46, 0x8a8f96, 0x2f3d55, 0x4b4f2a];
const CABELOS = [[.03, .01, .01], [.16, .08, .04], [.32, .2, .1], [.6, .45, .22], [.08, .05, .04]];
const PELES = [[1, 1, 1], [.86, .74, .64], [.66, .5, .4], [.48, .34, .26]];
const CAIXAS = [0xe53935, 0x1e88e5, 0x43a047, 0xffb300, 0x8e24aa, 0xf06292];
const BRACOS = /(Shoulder|Arm|ForeArm|Hand)/;
const sorteia = (a) => a[Math.floor(Math.random() * a.length)];
const base = (n) => n.replace(/^mixamorig:?/i, '').replace(/_\d+$/, '');

export function criaAjudantes({ cena, gAluno, gChris, baile, fotoUrl, aoChegar, aoColocar }) {
  const modelo = gAluno.scene; modelo.updateMatrixWorld(true);
  const altBase = new THREE.Box3().setFromObject(modelo, true).getSize(new THREE.Vector3()).y;
  const fonte = SkeletonUtils.clone(gChris.scene), molde = SkeletonUtils.clone(modelo);
  const alvo = preparaAlvo(fonte, molde);
  const clip = {};
  for (const n of ['andar1', 'andar2', 'colocar', 'feliz', 'danca', 'carregar', 'pousar', 'tchau']) { const c = gChris.animations.find((a) => a.name === n); if (c) clip[n] = converteClip(alvo, fonte, c, 24); }
  if (clip.carregar) clip.segura = new THREE.AnimationClip('segura', clip.carregar.duration, clip.carregar.tracks.filter((t) => BRACOS.test(base(t.name.split('.')[0]))));
  const lista = [], fila = [];
  let proxEntrada = 0, emFesta = false;

  // ---------------- plaquinha com foto e nome (uma textura por pessoa)
  const rotulos = new Map();
  function rotulo(nome, foto, n) {
    const chave = nome + '|' + (n > 1 ? n : '');
    let r = rotulos.get(chave);
    if (!r) {
      const c = document.createElement('canvas'); c.width = 512; c.height = 600; const g = c.getContext('2d'); g.scale(2, 2);
      const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
      const desenha = (img) => {
        g.clearRect(0, 0, 256, 300);
        g.fillStyle = '#1b1b1b'; g.beginPath(); g.arc(128, 104, 100, 0, 7); g.fill();
        g.fillStyle = '#ff4f9a'; g.beginPath(); g.arc(128, 104, 94, 0, 7); g.fill();
        g.save(); g.beginPath(); g.arc(128, 104, 82, 0, 7); g.clip();
        if (img) { const sz = Math.min(img.width, img.height); g.drawImage(img, (img.width - sz) / 2, (img.height - sz) / 2, sz, sz, 46, 22, 164, 164); }
        else { g.fillStyle = '#3949ab'; g.fillRect(0, 0, 256, 300); g.fillStyle = '#fff'; g.font = 'bold 96px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText((nome || '?')[0].toUpperCase(), 128, 108); }
        g.restore();
        if (n > 1) { g.fillStyle = '#ffcf3f'; g.beginPath(); g.arc(214, 36, 34, 0, 7); g.fill(); g.strokeStyle = '#1b1b1b'; g.lineWidth = 5; g.stroke(); g.fillStyle = '#1b1b1b'; g.font = `900 ${n > 99 ? 24 : 30}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('x' + n, 214, 38); }
        const txt = (nome || '').slice(0, 12); g.font = 'bold 46px Arial'; const w = Math.min(254, g.measureText(txt).width + 28);
        g.fillStyle = 'rgba(17,24,39,.94)'; g.beginPath(); g.roundRect(128 - w / 2, 220, w, 66, 33); g.fill();
        g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(txt, 128, 254, 244);
        tex.needsUpdate = true;
      };
      desenha(null);
      if (foto) { const im = new Image(); im.crossOrigin = 'anonymous'; im.onload = () => desenha(im); im.src = fotoUrl(foto); }
      r = { tex, n: 0 }; rotulos.set(chave, r);
    }
    r.n++;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: r.tex, transparent: true, depthWrite: false, depthTest: false }));
    sp.scale.set(.36, .36 * 300 / 256, 1); sp.renderOrder = 5; sp.userData.chave = chave;
    return sp;
  }
  function soltaRotulo(sp) { cena.remove(sp); sp.material.dispose(); const r = rotulos.get(sp.userData.chave); if (r && --r.n <= 0) { r.tex.dispose(); rotulos.delete(sp.userData.chave); } }

  // ---------------- um colega
  let texsPoster = null;
  function novo(it, n, lider, atraso) {
    const o = SkeletonUtils.clone(modelo); const h = 1.48 + Math.random() * .22; o.scale.multiplyScalar(h / altBase);
    const cMol = sorteia(MOLETONS), cCal = sorteia(CALCAS), cCab = sorteia(CABELOS), cPel = sorteia(PELES), oculos = Math.random() < .3;
    o.traverse((m) => {
      if (!m.isMesh) return; m.frustumCulled = false; const nm = m.material.name || '';
      if (/0\.006$/.test(nm)) { m.material = m.material.clone(); m.material.color.setHex(cMol); }
      else if (/0\.003$/.test(nm)) { m.material = m.material.clone(); m.material.color.setHex(cCal); }
      else if (/^25_part3/.test(nm)) { m.material = m.material.clone(); m.material.color.setRGB(...cCab); }
      else if (/Mesh-0-0_0\.1_0_0$|part1-Model-0-Mesh-0-0_1_0_0$/.test(nm)) { m.material = m.material.clone(); m.material.color.setRGB(...cPel); }
      else if (/Mesh-1-1_0\.1_0_0\.002$|7_part2-Model-0-Mesh-1-0_1_0_0\.002$/.test(nm)) m.visible = oculos;
    });
    // o líder entra pela porta; os outros vêm logo atrás, pelo corredor
    const x0 = lider ? 10 : 10 + (Math.random() < .5 ? -1 : 1) * (1 + Math.random() * 2.5), z0 = lider ? -.6 : (Math.random() - .5) * 1.4;
    o.position.set(x0, 0, z0); o.updateMatrixWorld(true); const y0 = -new THREE.Box3().setFromObject(o, true).min.y; o.position.y = y0; cena.add(o);
    let maoE = null, maoD = null; o.traverse((b) => { if (b.isBone) { const k = base(b.name); if (k === 'LeftHand') maoE = b; if (k === 'RightHand') maoD = b; } });
    const mixer = new THREE.AnimationMixer(o);
    const andar = mixer.clipAction(clip.andar1); andar.play();
    const segura = clip.segura ? mixer.clipAction(clip.segura) : null; if (segura) { segura.play(); segura.setEffectiveWeight(20); }
    const vagaPerto = new THREE.Vector3(7 + Math.random() * 8, 0, 4 + Math.random() * 8);
    const vaga = baile.reserva(lider ? null : vagaPerto);
    // ele carrega o próprio enfeite nas mãos (miniatura)
    const caixa = vaga ? miniatura(vaga, baile.texs) : new THREE.Mesh(new THREE.BoxGeometry(.26, .2, .2), new THREE.MeshStandardMaterial({ color: sorteia(CAIXAS) }));
    cena.add(caixa);
    const sp = rotulo(it.nome, it.foto, n); cena.add(sp);
    const hj = { o, mixer, andar, segura, caixa, sp, h, y0, maoE, maoD, nome: it.nome, foto: it.foto, n, vaga, lider, espera: atraso || 0, estado: 'entra', t: 0, yaw: 0, vel: 1.41 * h / 1.62 * 1.6,
      rota: [...(lider ? [] : [new THREE.Vector3(10 + (Math.random() - .5) * .8, 0, 1.2)]), new THREE.Vector3(10 + (Math.random() - .5) * .5, 0, 3.1), new THREE.Vector3(10 + (Math.random() - .5) * 1.5, 0, 4.4), vaga ? vaga.em.clone() : vagaPerto],
      saida: null, acao: andar };
    andar.timeScale = 1.6;
    o.visible = caixa.visible = sp.visible = !atraso;
    lista.push(hj); aoChegar && aoChegar(hj);
    return hj;
  }
  function troca(h, nome, loop = true, ini = 0, ts = 1) { const b = h.mixer.clipAction(clip[nome] || clip.feliz); if (b === h.acao) return b; b.reset(); b.time = ini; b.timeScale = ts; b.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : 1); b.clampWhenFinished = !loop; b.play(); b.crossFadeFrom(h.acao, .3, false); h.acao = b; return b; }
  function vira(h, a, dt) { let d = a - h.yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); h.yaw += d * Math.min(1, dt * 7); }
  function anda(h, p, dt) {
    const dx = p.x - h.o.position.x, dz = p.z - h.o.position.z, d = Math.hypot(dx, dz);
    if (d < .12) return true;
    vira(h, Math.atan2(dx, dz), dt);
    const passo = Math.min(d, h.vel * dt); h.o.position.x += dx / d * passo; h.o.position.z += dz / d * passo;
    return false;
  }
  function tira(h) { cena.remove(h.o); cena.remove(h.caixa); soltaRotulo(h.sp); h.mixer.stopAllAction(); }
  const _a = new THREE.Vector3(), _b = new THREE.Vector3();

  // ---------------- visitas: um presente = um grupo; a câmera acompanha o primeiro (líder)
  let visita = null; // { lider, fase, t }
  const foco = { ativo: false, fase: '', h: null, t: 0 };
  function comecaVisita() {
    const it = fila.shift(); if (!it) return;
    const grupoN = Math.min(12, it.n); const por = Math.floor(it.n / grupoN), sobra = it.n - por * grupoN;
    const membros = [{ it, n: por + sobra }]; for (let i = 1; i < grupoN; i++) membros.push({ it, n: por });
    // muita gente esperando: junta as próximas pessoas nessa mesma visita (cada uma com o nome dela)
    while (fila.length > 3 && membros.length < 12) { const x = fila[0]; const k = Math.min(12 - membros.length, x.n); const p2 = Math.floor(x.n / k), s2 = x.n - p2 * k; for (let i = 0; i < k; i++) membros.push({ it: x, n: p2 + (i ? 0 : s2) }); fila.shift(); }
    let lider = null;
    membros.forEach((m, i) => { const h = novo(m.it, m.n, i === 0, i ? .6 + i * .45 : 0); if (!i) lider = h; });
    visita = { lider }; foco.ativo = true; foco.fase = 'entra'; foco.h = lider; foco.t = 0;
    guardaFila();
  }
  function update(dt, camera) {
    if (!emFesta && !visita && fila.length && !api.pausado) comecaVisita();
    if (foco.ativo) { foco.t += dt; if (foco.fase === 'entra' && foco.t > 1.7) { foco.fase = 'segue'; foco.t = 0; } }
    for (let i = lista.length - 1; i >= 0; i--) {
      const h = lista[i];
      if (h.espera > 0) { h.espera -= dt; if (h.espera <= 0) h.o.visible = h.caixa.visible = h.sp.visible = true; else continue; }
      h.t += dt;
      let comCaixa = false;
      if (emFesta && h.estado !== 'danca' && h.estado !== 'sai') { h.estado = 'danca'; h.t = 0; troca(h, 'danca').time = Math.random() * 4; if (h.segura) h.segura.setEffectiveWeight(0); }
      if (h.estado === 'entra') {
        comCaixa = true;
        if (anda(h, h.rota[0], dt)) { h.rota.shift(); if (!h.rota.length) { h.estado = 'vira'; h.t = 0; troca(h, 'feliz'); if (h.lider && foco.h === h) { foco.fase = 'coloca'; foco.t = 0; } } }
      } else if (h.estado === 'vira') {
        comCaixa = true; vira(h, h.vaga ? h.vaga.yaw + Math.PI : 0, dt);
        if (h.t > .3) { h.estado = 'coloca'; h.t = 0; const baixo = h.vaga && h.vaga.info.baixo; if (baixo) troca(h, 'pousar', false, 2.6, 1.9); else troca(h, 'colocar', false, 0, 1.4); h.baixo = baixo; if (h.segura) h.segura.setEffectiveWeight(0); }
      } else if (h.estado === 'coloca') {
        const tPoe = h.baixo ? 1.25 : .86;
        comCaixa = h.t < tPoe - .05;
        if (h.t >= tPoe && !h.pos) { h.pos = true; if (h.vaga) baile.enfeita(h.vaga); baile.pontua(h.n, h.nome, h.foto); aoColocar && aoColocar(h); }
        if (h.t > (h.baixo ? 2.1 : 1.7)) { h.estado = 'comemora'; h.t = 0; troca(h, h.lider ? 'tchau' : 'feliz'); if (h.lider && foco.h === h) { foco.fase = 'tchau'; foco.t = 0; } }
      } else if (h.estado === 'comemora') {
        if (camera) vira(h, Math.atan2(camera.position.x - h.o.position.x, camera.position.z - h.o.position.z), dt);
        if (h.t > (h.lider ? 1.8 : .8)) {
          h.estado = 'sai'; h.t = 0; troca(h, 'andar1', true, 0, 1.6);
          h.saida = [new THREE.Vector3(10 + (Math.random() - .5), 0, 4.2), new THREE.Vector3(10 + (Math.random() - .5) * .6, 0, 2.9), new THREE.Vector3(10, 0, 1.0), new THREE.Vector3(10 + (Math.random() < .5 ? -1 : 1) * (5 + Math.random() * 5), 0, (Math.random() - .5) * 1.4)];
          if (h.lider && visita && visita.lider === h) { visita = null; foco.ativo = false; foco.h = null; }
        }
      } else if (h.estado === 'sai') {
        if (anda(h, h.saida[0], dt)) { h.saida.shift(); if (!h.saida.length) { tira(h); lista.splice(i, 1); continue; } }
      } else if (h.estado === 'danca') {
        if (!emFesta) { h.estado = 'comemora'; h.t = 2; }
        if (camera) vira(h, Math.atan2(camera.position.x - h.o.position.x, camera.position.z - h.o.position.z), dt);
      }
      h.o.rotation.y = h.yaw; h.mixer.update(dt);
      if (h.segura) h.segura.setEffectiveWeight(comCaixa && (h.estado === 'entra' || h.estado === 'vira') ? 20 : 0);
      h.caixa.visible = comCaixa;
      if (comCaixa && h.maoE && h.maoD) { h.o.updateMatrixWorld(true); h.maoE.getWorldPosition(_a); h.maoD.getWorldPosition(_b); h.caixa.position.copy(_a).add(_b).multiplyScalar(.5); h.caixa.position.y += .08; h.caixa.rotation.y = h.yaw; }
      h.sp.position.set(h.o.position.x, h.h + .3, h.o.position.z);
      if (camera) { const d = camera.position.distanceTo(h.sp.position); const perto = foco.h === h ? 1.0 : 1.6; h.sp.material.opacity = Math.max(0, Math.min(1, (d - perto) / 1.2)); h.sp.visible = h.sp.material.opacity > .02; h.o.visible = foco.h === h || camera.position.distanceTo(_a.copy(h.o.position).setY(camera.position.y)) > .55; }
    }
    if (emFesta && visita) { visita = null; foco.ativo = false; foco.h = null; }
  }
  // a fila fica guardada (se o jogo reabrir, ninguém perde a vez)
  function guardaFila() { try { localStorage.setItem('chris_filaAjudantes', JSON.stringify(fila.slice(0, 200))); } catch { } }
  try { const f = JSON.parse(localStorage.getItem('chris_filaAjudantes') || '[]'); if (Array.isArray(f)) for (const x of f) if (x && x.n > 0) fila.push(x); } catch { }
  function chega(nome, foto, n) {
    n = Math.max(1, Math.round(n || 1));
    const ult = fila[fila.length - 1]; if (ult && ult.nome === nome) ult.n += n; else fila.push({ nome, foto, n });
    guardaFila();
  }
  const api = {
    pausado: false,
    chega, update, lista, fila, foco,
    festa(on) { emFesta = on; },
    get esperando() { return fila.reduce((s, x) => s + x.n, 0); },
  };
  return api;
}
