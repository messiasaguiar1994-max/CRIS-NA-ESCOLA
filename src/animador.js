// Animações do Chris feitas no Mixamo (andar, conversar, dançar, torta na cara, levantar com salto, estrela)
import * as THREE from 'three';

const ESCALA = 1.62 / 104.5; // o modelo veio em centímetros do Mixamo (104,5 de altura)
// velocidade de cada caminhada (para o pé não "escorregar" no chão)
const ANDARES = {
  andar1: { vel: 87.86 / 0.967 * ESCALA, peso: 4 },
  andar2: { vel: 100.05 / 1.033 * ESCALA, peso: 4 },
  andar3: { vel: 71.7 / 4.6 * ESCALA, peso: 1, umaVez: true }, // andando escondido (na ponta do pé)
};
export const VEL_ANDAR = ANDARES.andar1.vel, VEL_AGACHADO = 143.8 / 180.9 * 1.62 / 1.17;
const BRACOS = /(Shoulder|Arm|ForeArm|Hand)/; // ossos dos braços (para segurar coisas andando)
const FALAS = ['falar1', 'falar2', 'falar3'];

export function criaAnimador(gltf) {
  const raiz = gltf.scene; raiz.scale.setScalar(ESCALA);
  const mixer = new THREE.AnimationMixer(raiz);
  const acoes = {};
  for (const c of gltf.animations) acoes[c.name] = mixer.clipAction(c);
  // braços segurando (só os ossos dos braços), por cima da caminhada
  const cc = gltf.animations.find((c) => c.name === 'carregar');
  const segura = cc ? mixer.clipAction(new THREE.AnimationClip('segura', cc.duration, cc.tracks.filter((t) => BRACOS.test(t.name.split('.')[0])))) : null;
  if (segura) { segura.play(); segura.setEffectiveWeight(0); }
  let pesoSegura = 0, querSegura = false;
  let cabeca = null; raiz.traverse((o) => { if (o.isBone && /Head$/.test(o.name)) cabeca = o; });
  const est = { atual: null, modo: 'andar', andar: 'andar1', trocaAndar: 0, vel: 0, fim: 0, aoTerminar: null, tempo: 0 };

  function toca(nome, { fade = .35, loop = true, vez = 1 } = {}) {
    const a = acoes[nome]; if (!a) return null;
    const ant = est.atual ? acoes[est.atual] : null;
    a.enabled = true; a.setEffectiveTimeScale(1); a.setEffectiveWeight(1);
    a.setLoop(loop ? THREE.LoopRepeat : THREE.LoopOnce, loop ? Infinity : vez); a.clampWhenFinished = !loop;
    a.reset().play();
    if (ant && ant !== a) a.crossFadeFrom(ant, fade, false);
    est.atual = nome; return a;
  }
  function escolheAndar() {
    const lista = Object.entries(ANDARES); let s = lista.reduce((t, [, v]) => t + v.peso, 0) * Math.random();
    for (const [n, v] of lista) { s -= v.peso; if (s <= 0) return n; }
    return 'andar1';
  }
  function andar() {
    est.modo = 'andar';
    if (!ANDARES[est.andar] || ANDARES[est.andar].umaVez) est.andar = Math.random() < .5 ? 'andar1' : 'andar2';
    toca(est.andar, { fade: .45 }); est.trocaAndar = est.tempo + 18 + Math.random() * 20;
  }
  // ----- ações chamadas pelo jogo
  const api = {
    raiz, cabeca, mixer, est,
    get andando() { return est.modo === 'andar'; },
    get ocupado() { return !['andar', 'falar', 'parado', 'agachado', 'agachado_andar'].includes(est.modo); },
    andar,
    falar() { if (est.modo === 'falar') return; est.modo = 'falar'; toca(FALAS[Math.floor(Math.random() * FALAS.length)], { fade: .4 }); },
    pararDeFalar() { if (est.modo === 'falar') (est.voltaParado ? api.parado() : andar()); },
    // ---- controle pelo teclado
    parado() { if (est.modo === 'parado') return; est.modo = 'parado'; toca('feliz', { fade: .3 }); },
    andarJa(nome = 'andar1') { if (est.modo === 'andar' && est.andar === nome) return; est.modo = 'andar'; est.andar = nome; toca(nome, { fade: .25 }); est.trocaAndar = 1e9; },
    agachado(andando) { const n = andando ? 'agachado_andar' : 'agachado'; if (est.modo === n) return; est.modo = n; toca(n, { fade: .25 }); },
    pular(depois) { est.modo = 'pular'; const a = toca('pular', { fade: .1, loop: false }); est.fim = est.tempo + a.getClip().duration - .08; est.aoTerminar = depois || andar; },
    colocar(aoMeio, depois, baixo) {
      est.modo = 'colocar';
      if (baixo && acoes.pousar) { const a = toca('pousar', { fade: .25, loop: false }); a.time = 2.6; a.timeScale = 1.4; est.fim = est.tempo + 2.9; est.meio = est.tempo + 1.7; }
      else { const a = toca('colocar', { fade: .25, loop: false }); a.timeScale = 1; const d = Math.min(2.6, a.getClip().duration); est.fim = est.tempo + d; est.meio = est.tempo + 1.2; }
      est.aoMeio = aoMeio; est.aoTerminar = depois || andar; },
    segurar(sim) { querSegura = !!sim; },
    ritmo(ts) { const a = est.atual && acoes[est.atual]; if (a && (est.modo === 'andar' || est.modo === 'agachado_andar')) a.timeScale = ts; else if (a && a.timeScale < 0) a.timeScale = 1; },
    get segurando() { return querSegura; },
    get livre() { return ['andar', 'parado', 'falar', 'agachado', 'agachado_andar'].includes(est.modo); },
    dancar(seg = 9) { est.modo = 'danca'; toca('danca', { fade: .3 }); acoes.danca.time = Math.random() * 3; est.fim = est.tempo + seg; est.aoTerminar = andar; },
    guarda(seg = 2.6) { est.modo = 'guarda'; toca('andar4', { fade: .2 }); est.fim = est.tempo + seg; est.aoTerminar = andar; },
    estrela() { est.modo = 'estrela'; const a = toca('estrela', { fade: .2, loop: false }); est.fim = est.tempo + a.getClip().duration - .15; est.aoTerminar = andar; },
    // leva a torta: cai para trás cambaleando e levanta com um salto
    torta(depoisDeLevantar) {
      est.modo = 'torta'; const a = toca('torta', { fade: .12, loop: false });
      est.fim = est.tempo + a.getClip().duration - .05;
      est.aoTerminar = () => {
        est.modo = 'levantar'; const b = toca('levantar', { fade: .15, loop: false });
        est.fim = est.tempo + b.getClip().duration - .1;
        est.aoTerminar = () => { andar(); depoisDeLevantar && depoisDeLevantar(); };
      };
    },
    update(dt) {
      est.tempo += dt;
      if (segura) { pesoSegura += ((querSegura && (est.modo === 'andar' || est.modo === 'parado' || est.modo === 'falar') ? 20 : 0) - pesoSegura) * Math.min(1, dt * 6); segura.setEffectiveWeight(pesoSegura); }
      mixer.update(dt);
      if (est.aoMeio && est.tempo >= est.meio) { const f = est.aoMeio; est.aoMeio = null; f(); }
      if (est.modo === 'andar' && est.trocaAndar > 1e8) est.vel = ANDARES[est.andar].vel;
      else if (est.modo === 'andar') {
        est.vel = ANDARES[est.andar].vel;
        if (est.tempo > est.trocaAndar) { const n = escolheAndar(); if (n !== est.andar) { est.andar = n; toca(n, { fade: .6 }); } est.trocaAndar = est.tempo + (ANDARES[n].umaVez ? 4.5 : 18 + Math.random() * 20); if (ANDARES[n].umaVez) est.voltar = true; else est.voltar = false; }
        else if (est.voltar && ANDARES[est.andar].umaVez && est.tempo > est.trocaAndar - .2) { est.voltar = false; andar(); }
      } else est.vel = 0;
      if (est.aoTerminar && est.fim && est.tempo >= est.fim) { const f = est.aoTerminar; est.aoTerminar = null; est.fim = 0; f(); }
    },
  };
  andar();
  return api;
}
