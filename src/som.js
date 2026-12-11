// Música estilo anos 80 feita na hora (sem arquivo de música), passos e o sinal da escola.
export function criaSom() {
  const s = { ctx: null, master: null, musica: null, volMusica: .16, ligado: false, trilha: null, volTrilha: .3 };
  let ultimoPasso = 0;
  s.liga = () => {
    if (s.ligado) { s.ctx?.resume?.(); return; }
    try {
      const C = window.AudioContext || window.webkitAudioContext; s.ctx = new C();
      s.master = s.ctx.createGain(); s.master.gain.value = 1; s.master.connect(s.ctx.destination);
      s.musica = s.ctx.createGain(); s.musica.gain.value = s.volMusica; s.musica.connect(s.master);
      s.ligado = true;
      // trilha de fundo (parte 2 do Tio Julius), em volta, baixinha
      s.trilha = new Audio('sons/trilha2.mp3'); s.trilha.loop = true; s.trilha.volume = s.volTrilha; s.trilha.play().catch(() => {});
      // garante que a trilha nunca pare: recomeça no fim e volta a tocar se o celular pausar sozinho
      s.trilha.addEventListener('ended', () => { s.trilha.currentTime = 0; s.trilha.play().catch(() => {}); });
      setInterval(() => { if (s.trilha && s.trilha.paused && !s.emTorta) s.trilha.play().catch(() => {}); }, 3000);
    } catch { }
  };
  s.abaixa = (sim) => {
    try { if (mTortaRef && !mTortaRef.paused) mTortaRef.volume = sim ? .22 : .5; } catch { }
    if (s.trilha) { const alvo = sim ? s.volTrilha * .45 : s.volTrilha; const v0 = s.trilha.volume, t0 = performance.now(); const passo = () => { const k = Math.min(1, (performance.now() - t0) / 400); s.trilha.volume = v0 + (alvo - v0) * k; if (k < 1) requestAnimationFrame(passo); }; passo(); }
    if (!s.musica) return; const t = s.ctx.currentTime; s.musica.gain.cancelScheduledValues(t); s.musica.gain.linearRampToValueAtTime(sim ? s.volMusica * .35 : s.volMusica, t + .4); };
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
  // torta voando e caindo na cara
  s.zum = () => { if (!s.ligado) return; const t = s.ctx.currentTime, o = s.ctx.createOscillator(), g = s.ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(900, t); o.frequency.exponentialRampToValueAtTime(250, t + .5); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.12, t + .15); g.gain.exponentialRampToValueAtTime(.0001, t + .55); o.connect(g); g.connect(s.master); o.start(t); o.stop(t + .6); };
  // sons da torta (arquivos opcionais: sons/torta.mp3 e sons/musica_torta.mp3)
  let mTortaRef = null;
  const sTorta = new Audio('sons/torta.mp3'), sQueda = new Audio('sons/torta2.mp3'), mTorta = new Audio('sons/musica_torta.mp3'); sTorta.preload = mTorta.preload = 'auto'; mTortaRef = mTorta; mTorta.loop = true; mTorta.addEventListener('ended', () => { if (s.emTorta) { mTorta.currentTime = 0; mTorta.play().catch(() => {}); } }); mTorta.volume = .5; sTorta.volume = 1; sQueda.volume = .8;
  let temSomTorta = true, temMusicaTorta = true; sTorta.onerror = () => { temSomTorta = false; }; mTorta.onerror = () => { temMusicaTorta = false; };
  s.queda = () => { try { sQueda.currentTime = 0; sQueda.play().catch(() => {}); } catch { } };
  s.cenaTorta = (liga) => {
    s.emTorta = liga;
    if (liga) { if (s.trilha) s.trilha.pause(); if (temMusicaTorta) { mTorta.currentTime = 0; mTorta.play().catch(() => {}); } }
    else { mTorta.pause(); if (s.trilha) s.trilha.play().catch(() => {}); }
  };
  s.splat = () => {
    if (temSomTorta) { try { sTorta.currentTime = 0; sTorta.play().then(() => {}).catch(() => { temSomTorta = false; s.splat(); }); return; } catch { } }
    if (!s.ligado) return;
    const t = s.ctx.currentTime, b = s.ctx.createBuffer(1, s.ctx.sampleRate * .35, s.ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 2.5);
    const n = s.ctx.createBufferSource(); n.buffer = b; const f = s.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(2600, t); f.frequency.exponentialRampToValueAtTime(300, t + .3); const g = s.ctx.createGain(); g.gain.value = .9;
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
