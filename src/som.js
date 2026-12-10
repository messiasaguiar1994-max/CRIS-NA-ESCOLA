// Música estilo anos 80 feita na hora (sem arquivo de música), passos e o sinal da escola.
export function criaSom() {
  const s = { ctx: null, master: null, musica: null, volMusica: .16, ligado: false };
  let ultimoPasso = 0;
  s.liga = () => {
    if (s.ligado) { s.ctx?.resume?.(); return; }
    try {
      const C = window.AudioContext || window.webkitAudioContext; s.ctx = new C();
      s.master = s.ctx.createGain(); s.master.gain.value = 1; s.master.connect(s.ctx.destination);
      s.musica = s.ctx.createGain(); s.musica.gain.value = s.volMusica; s.musica.connect(s.master);
      s.ligado = true; tocaMusica();
    } catch { }
  };
  s.abaixa = (sim) => { if (!s.musica) return; const t = s.ctx.currentTime; s.musica.gain.cancelScheduledValues(t); s.musica.gain.linearRampToValueAtTime(sim ? s.volMusica * .35 : s.volMusica, t + .4); };
  // ---- música: synth-pop tranquilo (Lá menor, Fá, Dó, Sol), 100 bpm
  const ACORDES = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
  const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);
  let passo = 0, proximo = 0;
  function nota(freq, ini, dur, tipo, vol, destino, filtro = 2400) {
    const o = s.ctx.createOscillator(), g = s.ctx.createGain(), f = s.ctx.createBiquadFilter();
    o.type = tipo; o.frequency.value = freq; f.type = 'lowpass'; f.frequency.value = filtro;
    g.gain.setValueAtTime(0, ini); g.gain.linearRampToValueAtTime(vol, ini + .015); g.gain.exponentialRampToValueAtTime(.0008, ini + dur);
    o.connect(f); f.connect(g); g.connect(destino); o.start(ini); o.stop(ini + dur + .05);
  }
  function ruido(ini, dur, vol, hp) {
    const b = s.ctx.createBuffer(1, s.ctx.sampleRate * dur, s.ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
    const n = s.ctx.createBufferSource(); n.buffer = b; const f = s.ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = hp; const g = s.ctx.createGain(); g.gain.value = vol;
    n.connect(f); f.connect(g); g.connect(s.musica); n.start(ini);
  }
  function bumbo(ini) { const o = s.ctx.createOscillator(), g = s.ctx.createGain(); o.frequency.setValueAtTime(120, ini); o.frequency.exponentialRampToValueAtTime(40, ini + .15); g.gain.setValueAtTime(.7, ini); g.gain.exponentialRampToValueAtTime(.001, ini + .25); o.connect(g); g.connect(s.musica); o.start(ini); o.stop(ini + .3); }
  function tocaMusica() {
    const seminima = 60 / 100, colcheia = seminima / 2;
    proximo = s.ctx.currentTime + .1;
    const agenda = () => {
      while (proximo < s.ctx.currentTime + .6) {
        const comp = Math.floor(passo / 8) % 4, k = passo % 8, ac = ACORDES[comp];
        // baixo
        nota(hz(ac[0] - 24 + (k % 2 ? 12 : 0)), proximo, colcheia * .9, 'sawtooth', .16, s.musica, 700);
        // arpejo
        nota(hz(ac[k % 3] + 12), proximo, colcheia * .8, 'square', .035, s.musica, 2600);
        // acorde (pad) no começo do compasso
        if (k === 0) for (const n of ac) nota(hz(n), proximo, seminima * 4, 'triangle', .05, s.musica, 1800);
        // bateria eletrônica
        if (k === 0 || k === 4) bumbo(proximo);
        if (k === 2 || k === 6) ruido(proximo, .18, .18, 1500);
        ruido(proximo, .04, .05, 7000);
        passo++; proximo += colcheia;
      }
    };
    agenda(); setInterval(agenda, 200);
  }
  // passos no piso (acompanham a caminhada)
  s.passos = (fase) => {
    if (!s.ligado) return;
    const k = Math.floor(fase / Math.PI);
    if (k === ultimoPasso) return; ultimoPasso = k;
    const t = s.ctx.currentTime, b = s.ctx.createBuffer(1, s.ctx.sampleRate * .06, s.ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 3);
    const n = s.ctx.createBufferSource(); n.buffer = b; const f = s.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900 + Math.random() * 300; const g = s.ctx.createGain(); g.gain.value = .12;
    n.connect(f); f.connect(g); g.connect(s.master); n.start(t);
  };
  // sinal da escola (campainha)
  s.sinal = () => {
    if (!s.ligado) return;
    const t = s.ctx.currentTime, o = s.ctx.createOscillator(), g = s.ctx.createGain(), lfo = s.ctx.createOscillator(), lg = s.ctx.createGain();
    o.type = 'square'; o.frequency.value = 1250; lfo.frequency.value = 28; lg.gain.value = .04; lfo.connect(lg); lg.connect(g.gain);
    g.gain.setValueAtTime(.05, t); g.gain.setValueAtTime(.05, t + 1.1); g.gain.linearRampToValueAtTime(0, t + 1.25);
    const f = s.ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1300;
    o.connect(f); f.connect(g); g.connect(s.master); o.start(t); lfo.start(t); o.stop(t + 1.3); lfo.stop(t + 1.3);
  };
  return s;
}
