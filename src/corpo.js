// Animações do Chris feitas em código (o modelo veio sem animação).
// Cada pose é um conjunto de rotações (em graus) por osso, em cima da pose T original.
import * as THREE from 'three';

const R = Math.PI / 180;
const OSSOS = ['Hips', 'Spine', 'Spine1', 'Spine2', 'Neck', 'Head', 'Jaw',
  'LeftShoulder', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightShoulder', 'RightArm', 'RightForeArm', 'RightHand',
  'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'LeftToeBase', 'RightUpLeg', 'RightLeg', 'RightFoot', 'RightToeBase'];

// pose básica em pé, braços para baixo
function base() {
  return {
    LeftArm: [4, 0, -80], RightArm: [4, 0, 80],
    LeftForeArm: [0, -16, 0], RightForeArm: [0, 16, 0],
    LeftHand: [0, 0, -6], RightHand: [0, 0, 6],
    LeftShoulder: [0, 0, -4], RightShoulder: [0, 0, 4],
  };
}
const suave = (t) => t * t * (3 - 2 * t);
function soma(alvo, pose, w = 1) {
  for (const k in pose) {
    const a = alvo[k] || (alvo[k] = [0, 0, 0]); const p = pose[k];
    a[0] += p[0] * w; a[1] += p[1] * w; a[2] += p[2] * w;
  }
}
function mistura(alvo, pose, w) { // troca parcial (para braços em gestos)
  for (const k in pose) {
    const a = alvo[k] || (alvo[k] = [0, 0, 0]); const p = pose[k];
    a[0] += (p[0] - a[0]) * w; a[1] += (p[1] - a[1]) * w; a[2] += (p[2] - a[2]) * w;
  }
}

// ---- gestos (cada um devolve a pose do instante t, em segundos desde o início)
const GESTOS = {
  // conversando: mão direita explica, depois a esquerda
  falar(t) {
    const a = Math.sin(t * 2.1), b = Math.sin(t * 1.3 + 1), c = Math.sin(t * 5.2);
    return {
      RightArm: [-42 + a * 10, 0, 64 + b * 6], RightForeArm: [0, 100 + c * 10, 0], RightHand: [0, -20 + c * 12, 10],
      LeftArm: [-10 + b * 8, 0, -70 - a * 4], LeftForeArm: [0, -34 - b * 14, 0], LeftHand: [0, 10, -6],
      Spine2: [3, a * 4, 0], Head: [-3 + c * 2, b * 8, a * 3],
    };
  },
  // acenando com a mão direita
  acenar(t) {
    const w = Math.sin(t * 9);
    return {
      RightArm: [-14, 0, 12], RightForeArm: [0, 0, -78 - w * 22], RightHand: [0, 0, -8],
      LeftArm: [6, 0, -74], LeftForeArm: [0, -14, 0], Head: [-4, 6, -6 + w * 2], Spine2: [0, 4, 3],
    };
  },
  // dá de ombros ("sei lá")
  ombros(t) {
    const k = suave(Math.min(1, t * 3)) * (t > 1.4 ? Math.max(0, 1 - (t - 1.4) * 3) : 1);
    return {
      LeftShoulder: [0, 0, 14 * k], RightShoulder: [0, 0, -14 * k],
      LeftArm: [-12 * k, 0, -74 + 18 * k], RightArm: [-12 * k, 0, 74 - 18 * k],
      LeftForeArm: [0, -12 - 70 * k, 0], RightForeArm: [0, 12 + 70 * k, 0],
      LeftHand: [40 * k, 0, 0], RightHand: [40 * k, 0, 0],
      Head: [6 * k, 0, 10 * k], Neck: [0, 0, 4 * k],
    };
  },
  // mãos na cintura (jeito da mãe dele)
  cintura(t) {
    const b = Math.sin(t * 2.5);
    return {
      LeftArm: [18, -6, -52], RightArm: [18, 6, 52],
      LeftForeArm: [0, -30, -88], RightForeArm: [0, 30, 88],
      LeftHand: [0, 0, -10], RightHand: [0, 0, 10],
      Head: [-2, b * 14, b * 4], Spine2: [-4, 0, 0],
    };
  },
  // mão na testa ("não acredito")
  facepalm(t) {
    const s = Math.sin(t * 3);
    return {
      RightArm: [-58, -20, 60], RightForeArm: [0, 128, 0], RightHand: [10, 0, 20],
      Head: [14, s * 8, 0], Neck: [8, 0, 0], Spine2: [8, 0, 0],
    };
  },
  // apontando para a frente (para a câmera / chat)
  apontar(t) {
    const s = Math.sin(t * 4);
    return {
      RightArm: [-78 + s * 3, 10, 70], RightForeArm: [0, 10, 0], RightHand: [0, 0, -4],
      Head: [-4, -4, 0], Spine2: [0, -8, 0],
    };
  },
  // susto (o Caruso!)
  susto(t) {
    const tr = Math.sin(t * 40) * 1.5, k = suave(Math.min(1, t * 6));
    return {
      LeftArm: [-30 * k, 0, -74 + 34 * k], RightArm: [-30 * k, 0, 74 - 34 * k],
      LeftForeArm: [0, -110 * k, 0], RightForeArm: [0, 110 * k, 0],
      LeftHand: [0, 0, 40 * k], RightHand: [0, 0, -40 * k],
      Spine2: [-8 * k + tr, 0, 0], Head: [-10 * k, tr * 2, 0],
      LeftShoulder: [0, 0, 10 * k], RightShoulder: [0, 0, -10 * k],
    };
  },
  // pensando (coça a cabeça)
  pensar(t) {
    const s = Math.sin(t * 12);
    return {
      LeftArm: [-40, -30, -20], LeftForeArm: [0, -140, 0], LeftHand: [0, 0, -20 + s * 8],
      Head: [4, -10, -10], RightArm: [10, 0, 74], RightForeArm: [0, 20, 0],
    };
  },
  // dancinha anos 80
  danca(t) {
    const f = t * 4.2, s = Math.sin(f), c = Math.cos(f), s2 = Math.sin(f * 2);
    return {
      Hips: [0, s * 18, s2 * 4], Spine: [0, -s * 8, 0], Spine2: [0, -s * 10, -s2 * 4], Head: [-s2 * 6, s * 10, 0],
      LeftArm: [-40 - s * 30, 0, -40 + c * 20], RightArm: [-40 + s * 30, 0, 40 + c * 20],
      LeftForeArm: [0, -80 - c * 20, 0], RightForeArm: [0, 80 - c * 20, 0],
      LeftUpLeg: [-Math.max(0, s) * 30, 0, -4], RightUpLeg: [-Math.max(0, -s) * 30, 0, 4],
      LeftLeg: [Math.max(0, s) * 50, 0, 0], RightLeg: [Math.max(0, -s) * 50, 0, 0],
    };
  },
  // comemoração (presentão)
  comemorar(t) {
    const s = Math.sin(t * 14);
    return {
      LeftArm: [-10, 0, 40 + s * 8], RightArm: [-10, 0, -40 - s * 8],
      LeftForeArm: [0, -20, 30], RightForeArm: [0, 20, -30],
      Head: [-12, 0, s * 4], Spine2: [-6, 0, 0], Jaw: [10, 0, 0],
    };
  },
  // olha em volta, desconfiado
  olhar(t) {
    const s = Math.sin(t * 1.6);
    return { Head: [0, s * 45, 0], Neck: [0, s * 15, 0], Spine2: [0, s * 8, 0] };
  },
};
export const NOMES_GESTOS = Object.keys(GESTOS);
const DURACAO = { acenar: 2.2, ombros: 1.8, facepalm: 2.4, apontar: 2, susto: 1.6, pensar: 2.6, comemorar: 2.4, cintura: 3, olhar: 4 };

export function criaCorpo(raiz) {
  const ossos = {};
  raiz.traverse((o) => { if (o.isBone || o.type === 'Bone' || /mixamorig/.test(o.name)) { const n = o.name.replace(/^mixamorig:?/, ''); if (OSSOS.includes(n)) ossos[n] = o; } });
  const hipsY = ossos.Hips ? ossos.Hips.position.y : 0;
  const q = new THREE.Quaternion(), e = new THREE.Euler();
  const estado = {
    velocidade: 0, // 0 parado, 1 andando
    fase: 0,
    gesto: null, gestoT: 0, gestoPeso: 0, gestoAnt: null, gestoAntPeso: 0,
    falando: false, boca: 0, bocaAlvo: 0, tempo: 0, piscar: 0,
  };
  function gesto(nome) {
    if (!GESTOS[nome]) return;
    if (estado.gesto === nome) { estado.gestoT = 0; return; }
    estado.gestoAnt = estado.gesto; estado.gestoAntT = estado.gestoT; estado.gestoAntPeso = estado.gestoPeso;
    estado.gesto = nome; estado.gestoT = 0; estado.gestoPeso = 0;
  }
  function update(dt) {
    estado.tempo += dt; const T = estado.tempo;
    const pose = base();
    const v = estado.velocidade;
    // respiração parado
    soma(pose, { Spine1: [Math.sin(T * 1.7) * 1.2, 0, 0], Spine2: [Math.sin(T * 1.7) * 1, 0, 0], LeftArm: [0, 0, Math.sin(T * 1.7) * 1.2], RightArm: [0, 0, -Math.sin(T * 1.7) * 1.2], Head: [Math.sin(T * .6) * 2, Math.sin(T * .37) * 6, 0] }, 1 - v);
    // caminhada
    let bob = 0;
    if (v > .001) {
      estado.fase += dt * 7.4 * Math.max(.4, v);
      const f = estado.fase, s = Math.sin(f), c = Math.cos(f);
      const joelhoE = Math.max(0, Math.sin(f + 1.25)) * 55 + 6, joelhoD = Math.max(0, Math.sin(f + Math.PI + 1.25)) * 55 + 6;
      soma(pose, {
        LeftUpLeg: [-26 * s, 0, -1], RightUpLeg: [26 * s, 0, 1],
        LeftLeg: [joelhoE, 0, 0], RightLeg: [joelhoD, 0, 0],
        LeftFoot: [12 * s - joelhoE * .15, 0, 0], RightFoot: [-12 * s - joelhoD * .15, 0, 0],
        LeftArm: [24 * s, 0, 2], RightArm: [-24 * s, 0, -2],
        LeftForeArm: [0, -14 - Math.max(0, -s) * 22, 0], RightForeArm: [0, 14 + Math.max(0, s) * 22, 0],
        Hips: [3, 7 * s, 3 * c], Spine: [2, -5 * s, -2 * c], Spine2: [2, -5 * s, 0], Head: [-2, 3 * s, 1 * c],
      }, v);
      bob = Math.abs(Math.cos(f)) * .018 * v;
    }
    // gestos (com transição suave)
    if (estado.gesto) {
      estado.gestoT += dt;
      const dur = DURACAO[estado.gesto];
      const fim = dur && estado.gestoT > dur;
      estado.gestoPeso += ((fim ? 0 : 1) - estado.gestoPeso) * Math.min(1, dt * (fim ? 5 : 7));
      if (fim && estado.gestoPeso < .02) { estado.gesto = null; estado.gestoPeso = 0; }
    }
    if (estado.gestoAnt) {
      estado.gestoAntT += dt; estado.gestoAntPeso -= dt * 5;
      if (estado.gestoAntPeso <= 0) estado.gestoAnt = null; else mistura(pose, GESTOS[estado.gestoAnt](estado.gestoAntT), estado.gestoAntPeso);
    }
    if (estado.gesto) {
      const g = GESTOS[estado.gesto](estado.gestoT);
      // andando, os gestos só mexem da cintura pra cima
      if (v > .1) for (const k of ['Hips', 'LeftUpLeg', 'RightUpLeg', 'LeftLeg', 'RightLeg', 'LeftFoot', 'RightFoot']) delete g[k];
      mistura(pose, g, estado.gestoPeso);
    }
    // boca (fala)
    estado.boca += (estado.bocaAlvo - estado.boca) * Math.min(1, dt * 18);
    soma(pose, { Jaw: [estado.boca * 13, 0, 0] });
    // aplica
    for (const n of OSSOS) {
      const o = ossos[n]; if (!o) continue;
      const p = pose[n] || [0, 0, 0];
      e.set(p[0] * R, p[1] * R, p[2] * R, 'XYZ'); q.setFromEuler(e); o.quaternion.copy(q);
    }
    if (ossos.Hips) ossos.Hips.position.y = hipsY - bob + (v > .01 ? .012 * v : 0) * 0 - (pose.Hips && estado.gesto === 'danca' ? Math.abs(Math.sin(T * 8.4)) * .03 * estado.gestoPeso : 0);
  }
  return { ossos, estado, update, gesto };
}
