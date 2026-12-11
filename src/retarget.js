// Passa as animações do Chris (Mixamo) para outros personagens com esqueleto do Mixamo,
// mesmo quando a pose de descanso é diferente (pose T x pose A).
import * as THREE from 'three';

const base = (n) => n.replace(/^mixamorig:?/i, '').replace(/_\d+$/, '');
const ORDEM_FILHO = { Hips: 'Spine', Spine2: 'Neck', Spine1: 'Spine2', Spine: 'Spine1', Neck: 'Head' };

function ossos(raiz) { const m = {}; raiz.traverse((o) => { if (o.isBone) { const b = base(o.name); if (!m[b]) m[b] = o; } }); return m; }

export function preparaAlvo(srcRoot, dstRoot) {
  srcRoot.updateMatrixWorld(true); dstRoot.updateMatrixWorld(true);
  const S = ossos(srcRoot), D = ossos(dstRoot);
  const nomes = Object.keys(D).filter((n) => S[n]);
  const info = {};
  const pS = new THREE.Vector3(), pS2 = new THREE.Vector3(), pD = new THREE.Vector3(), pD2 = new THREE.Vector3();
  for (const n of nomes) {
    const s = S[n], d = D[n];
    const sRest = s.getWorldQuaternion(new THREE.Quaternion()), dRest = d.getWorldQuaternion(new THREE.Quaternion());
    // filho para medir a direção do osso
    let fn = ORDEM_FILHO[n]; if (!fn || !S[fn] || !D[fn]) fn = nomes.find((k) => D[k].parent === d && S[k].parent === s);
    let corr = null;
    if (fn) {
      s.getWorldPosition(pS); S[fn].getWorldPosition(pS2); d.getWorldPosition(pD); D[fn].getWorldPosition(pD2);
      const ds = pS2.sub(pS), dd = pD2.sub(pD);
      if (ds.lengthSq() > 1e-12 && dd.lengthSq() > 1e-12) corr = new THREE.Quaternion().setFromUnitVectors(dd.normalize(), ds.normalize());
    }
    info[n] = { s, d, sRestInv: sRest.clone().invert(), dRest, corr };
  }
  // osso sem filho (mãos, pés, cabeça): usa a correção do pai
  const ordem = []; dstRoot.traverse((o) => { if (o.isBone && info[base(o.name)] && info[base(o.name)].d === o) ordem.push(base(o.name)); });
  for (const n of ordem) if (!info[n].corr) { let p = info[n].d.parent; while (p && !(p.isBone && info[base(p.name)])) p = p.parent; info[n].corr = p ? info[base(p.name)].corr.clone() : new THREE.Quaternion(); }
  return { info, ordem, dstRoot };
}

export function converteClip(alvo, srcRoot, clip, fps = 30) {
  const { info, ordem, dstRoot } = alvo;
  const mixer = new THREE.AnimationMixer(srcRoot); const acao = mixer.clipAction(clip); acao.play();
  const n = Math.max(2, Math.round(clip.duration * fps) + 1);
  const tempos = new Float32Array(n), valores = {}; for (const k of ordem) valores[k] = new Float32Array(n * 4);
  const qW = new THREE.Quaternion(), qS = new THREE.Quaternion(), qP = new THREE.Quaternion(), mundo = new Map();
  for (let i = 0; i < n; i++) {
    const t = Math.min(clip.duration, i / fps); tempos[i] = t; mixer.setTime(t); srcRoot.updateMatrixWorld(true);
    mundo.clear();
    for (const k of ordem) {
      const it = info[k];
      it.s.getWorldQuaternion(qS);
      qW.copy(qS).multiply(it.sRestInv).multiply(it.corr).multiply(it.dRest); // rotação desejada no mundo
      // rotação do pai neste quadro
      let p = it.d.parent; if (p && p.isBone && mundo.has(p)) qP.copy(mundo.get(p)); else p.getWorldQuaternion(qP);
      mundo.set(it.d, qW.clone());
      const loc = qP.invert().multiply(qW);
      valores[k].set([loc.x, loc.y, loc.z, loc.w], i * 4);
    }
  }
  acao.stop(); mixer.uncacheRoot(srcRoot);
  const tracks = ordem.map((k) => new THREE.QuaternionKeyframeTrack(info[k].d.name + '.quaternion', tempos, valores[k]));
  return new THREE.AnimationClip(clip.name, clip.duration, tracks);
}
