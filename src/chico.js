// O streamer Chico (o mesmo do jogo do Luga): bolinha de webcam no canto de cima, à direita.
// Respira, pisca, mexe a cabeça e, quando fala, balança no ritmo da voz. Sem legenda.
export function criaChico() {
  const st = document.getElementById('streamer'), nome = document.getElementById('st-nome');
  const cab = document.getElementById('st-cabeca'), corpo = document.getElementById('st-corpo'), fones = st.querySelectorAll('.st-fone');
  const ABERTO = 'url(img/streamer_aberto.webp)', FECHADO = 'url(img/streamer_fechado.webp)';
  for (const f of ['img/streamer_aberto.webp', 'img/streamer_fechado.webp']) { const im = new Image(); im.src = f; }
  const audio = new Audio(); audio.preload = 'auto';
  let falando = false, riso = false, nivel = 0;
  const gesto = { prox: 3, tipo: null, t: 0, dur: 2, dir: 1, ult: 0 }, pisca = { prox: 2, ate: 0, fechado: false, dupla: false };
  function mostra(sim) { st.style.display = nome.style.display = sim ? '' : 'none'; }
  function fala(it, urlServ) {
    return new Promise((ok) => {
      falando = true; riso = /^\s*(k{3,}|(ha){2,}|rs{2,})/i.test(it.resposta || '');
      const min = Math.max(2200, String(it.resposta || '').length * 55), ini = performance.now();
      let acabou = false;
      const fim = () => { if (acabou) return; acabou = true; const falta = min - (performance.now() - ini); setTimeout(() => { falando = false; riso = false; ok(); }, Math.max(0, Math.min(falta, 1500))); };
      if (it.audio) { audio.src = urlServ(it.audio); audio.onended = fim; audio.onerror = fim; audio.play().catch(fim); }
      else setTimeout(fim, min);
      setTimeout(fim, 30000);
    });
  }
  function anima(t) {
    const alvo = falando ? .45 + .35 * Math.sin(t * 6) + (audio.paused ? 0 : .2) : 0;
    nivel += (alvo - nivel) * .3;
    const dt = Math.min(.1, t - (gesto.ult || t)); gesto.ult = t; gesto.prox -= dt;
    if (gesto.prox <= 0 && !falando) { gesto.tipo = ['olha', 'olha', 'inclina', 'acena', 'ajeita'][Math.floor(Math.random() * 5)]; gesto.t = 0; gesto.dir = Math.random() < .5 ? -1 : 1; gesto.dur = 1.6 + Math.random() * 1.6; gesto.prox = 3.5 + Math.random() * 4.5; }
    let gx = 0, gy = 0, gr = 0, cr = 0;
    if (gesto.tipo) {
      gesto.t += dt; const k = Math.min(1, gesto.t / gesto.dur), env = Math.sin(Math.PI * k);
      if (gesto.tipo === 'olha') { gx = gesto.dir * 1.4 * env; gr = gesto.dir * 1.2 * env; }
      else if (gesto.tipo === 'inclina') gr = gesto.dir * 3 * env;
      else if (gesto.tipo === 'acena') gy = Math.max(0, Math.sin(k * Math.PI * 4)) * 1.1 * (1 - k);
      else if (gesto.tipo === 'ajeita') { cr = gesto.dir * .8 * env; gy = -.6 * env; }
      if (k >= 1) gesto.tipo = null;
    }
    const quieto = Math.sin(t * .45) * .8 + Math.sin(t * 1.13) * .35, fl = falando ? Math.sin(t * 2.4) * 1.1 * Math.min(1, nivel + .2) : 0;
    const ri = riso && falando ? Math.sin(t * 7) * .9 : 0, ac = falando ? Math.sin(t * 3.1) * .25 * nivel : 0;
    const resp = (Math.sin(t * 1.55) + 1) / 2, bal = Math.sin(t * .37) * .45 + cr;
    corpo.style.transform = `rotate(${bal.toFixed(2)}deg) scale(${(1 + resp * .01).toFixed(4)}, ${(1 + resp * .024).toFixed(4)})`;
    cab.style.transform = `translate(${(gx + Math.sin(t * .31) * .5 + bal * .9).toFixed(2)}%, ${(-resp * 1.5 + gy + ac + Math.abs(ri) * .35).toFixed(2)}%) rotate(${(quieto + fl + gr + bal * .6).toFixed(2)}deg)`;
    if (t > pisca.prox) { pisca.ate = t + .13; pisca.prox = pisca.dupla ? t + .28 : t + 2.2 + Math.random() * 4; pisca.dupla = !pisca.dupla && Math.random() < .2; }
    const fecha = t < pisca.ate; if (fecha !== pisca.fechado) { pisca.fechado = fecha; cab.style.backgroundImage = fecha ? FECHADO : ABERTO; }
    for (const f of fones) f.style.opacity = (.12 + Math.min(1, nivel) * .5 + .08 * Math.sin(t * 2)).toFixed(2);
  }
  return { fala, anima, mostra, get falando() { return falando; } };
}
