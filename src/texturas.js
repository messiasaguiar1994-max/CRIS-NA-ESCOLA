// Texturas da escola desenhadas em código (nenhum arquivo de imagem precisa ser baixado).
import * as THREE from 'three';

let semente = 7;
const rnd = () => { semente = (semente * 16807) % 2147483647; return (semente - 1) / 2147483646; };
function tela(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
function tex(c, rep = [1, 1], cor = true) {
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep[0], rep[1]);
  if (cor) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function sujeira(g, w, h, n, a = .05, cor = '0,0,0') {
  for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${cor},${a * rnd()})`; const r = 2 + rnd() * 18; g.beginPath(); g.arc(rnd() * w, rnd() * h, r, 0, 7); g.fill(); }
}
function granulado(g, w, h, a = 12) {
  const d = g.getImageData(0, 0, w, h); const p = d.data;
  for (let i = 0; i < p.length; i += 4) { const n = (rnd() - .5) * a; p[i] += n; p[i + 1] += n; p[i + 2] += n; }
  g.putImageData(d, 0, 0);
}

// piso xadrez de linóleo (cada textura = 2x2 lajotas de 30 cm)
export function piso(c1 = '#d9cfb4', c2 = '#5f7f63') {
  const [c, g] = tela(256, 256);
  const cs = [c1, c2];
  for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) { g.fillStyle = cs[(x + y) % 2]; g.fillRect(x * 128, y * 128, 128, 128); }
  sujeira(g, 256, 256, 60, .04); granulado(g, 256, 256, 14);
  g.strokeStyle = 'rgba(0,0,0,.18)'; g.lineWidth = 2; for (let i = 0; i <= 2; i++) { g.beginPath(); g.moveTo(i * 128, 0); g.lineTo(i * 128, 256); g.stroke(); g.beginPath(); g.moveTo(0, i * 128); g.lineTo(256, i * 128); g.stroke(); }
  return tex(c);
}
// parede: metade de baixo pintada, faixa de madeira, metade de cima creme (textura = 2 m de largura x 3,2 m)
export function parede(baixo = '#3f6f6a', cima = '#e8dcc0') {
  const [c, g] = tela(256, 410);
  const yb = 410 - 1.15 / 3.2 * 410;
  g.fillStyle = cima; g.fillRect(0, 0, 256, yb);
  g.fillStyle = baixo; g.fillRect(0, yb, 256, 410 - yb);
  g.fillStyle = '#6b4a2e'; g.fillRect(0, yb - 8, 256, 10); g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(0, yb - 8, 256, 2);
  sujeira(g, 256, 410, 50, .035); granulado(g, 256, 410, 8);
  // rodapé
  g.fillStyle = '#2a2a2a'; g.fillRect(0, 398, 256, 12);
  return tex(c);
}
export function tijolo() {
  const [c, g] = tela(256, 256);
  g.fillStyle = '#9a9286'; g.fillRect(0, 0, 256, 256);
  const lh = 256 / 8;
  for (let r = 0; r < 8; r++) for (let k = -1; k < 5; k++) {
    const x = k * 64 + (r % 2) * 32, y = r * lh;
    const v = 120 + rnd() * 40; g.fillStyle = `rgb(${v + 30},${v * .45},${v * .35})`; g.fillRect(x + 2, y + 2, 60, lh - 4);
  }
  sujeira(g, 256, 256, 40, .06); granulado(g, 256, 256, 18);
  return tex(c);
}
export function teto() {
  const [c, g] = tela(256, 256);
  g.fillStyle = '#e9e6dc'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(90,80,70,${.15 + rnd() * .2})`; g.fillRect(rnd() * 256, rnd() * 256, 1.5, 1.5); }
  g.strokeStyle = '#b9b2a2'; g.lineWidth = 4; g.strokeRect(0, 0, 256, 256); g.beginPath(); g.moveTo(128, 0); g.lineTo(128, 256); g.moveTo(0, 128); g.lineTo(256, 128); g.stroke();
  sujeira(g, 256, 256, 6, .05, '120,90,40');
  return tex(c);
}
// frente de 3 armários (cada um 40 cm x 1,8 m)
export function armario(cor = '#c46a2a', numero = 100) {
  const [c, g] = tela(384, 512);
  for (let k = 0; k < 3; k++) {
    const x = k * 128;
    g.fillStyle = cor; g.fillRect(x, 0, 128, 512);
    g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x, 0, 3, 512); g.fillRect(x + 125, 0, 3, 512);
    g.fillStyle = 'rgba(255,255,255,.12)'; g.fillRect(x + 6, 6, 116, 4);
    // ventilação
    for (let i = 0; i < 6; i++) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x + 34, 30 + i * 12, 60, 5); g.fillStyle = 'rgba(255,255,255,.15)'; g.fillRect(x + 34, 35 + i * 12, 60, 1.5); }
    for (let i = 0; i < 4; i++) { g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(x + 34, 440 + i * 12, 60, 5); }
    // trinco
    g.fillStyle = '#b9b9b9'; g.fillRect(x + 100, 220, 10, 70); g.fillStyle = '#7a7a7a'; g.fillRect(x + 98, 240, 14, 10);
    // número
    g.fillStyle = '#e6e2d2'; g.fillRect(x + 40, 112, 48, 22); g.fillStyle = '#222'; g.font = 'bold 18px Arial'; g.textAlign = 'center'; g.fillText(String(numero + k), x + 64, 130);
    // adesivos e arranhões
    if (rnd() < .5) { g.fillStyle = ['#ffef5a', '#ff5aa5', '#5ad7ff', '#fff'][Math.floor(rnd() * 4)]; g.beginPath(); g.arc(x + 30 + rnd() * 60, 170 + rnd() * 200, 8 + rnd() * 8, 0, 7); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 1; for (let i = 0; i < 4; i++) { g.beginPath(); const yy = rnd() * 512; g.moveTo(x + rnd() * 128, yy); g.lineTo(x + rnd() * 128, yy + rnd() * 20); g.stroke(); }
  }
  sujeira(g, 384, 512, 40, .05); granulado(g, 384, 512, 10);
  return tex(c);
}
export function madeira(base = '#a06b3a') {
  const [c, g] = tela(256, 256);
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 70; i++) { g.strokeStyle = `rgba(60,30,10,${.06 + rnd() * .12})`; g.lineWidth = 1 + rnd() * 2; g.beginPath(); const y = rnd() * 256; g.moveTo(0, y); for (let x = 0; x <= 256; x += 32) g.lineTo(x, y + Math.sin(x / 40 + i) * 3); g.stroke(); }
  granulado(g, 256, 256, 10);
  return tex(c);
}
export function porta(numero = '12') {
  const [c, g] = tela(256, 512);
  const m = madeira('#8a5a30').image; g.drawImage(m, 0, 0, 256, 512);
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(0, 0, 8, 512); g.fillRect(248, 0, 8, 512);
  // janelinha
  g.fillStyle = '#2a2a2a'; g.fillRect(70, 60, 116, 170); g.fillStyle = '#8fb3c4'; g.fillRect(78, 68, 100, 154);
  g.strokeStyle = 'rgba(80,80,80,.6)'; g.lineWidth = 1; for (let i = 0; i < 12; i++) { g.beginPath(); g.moveTo(78, 68 + i * 13); g.lineTo(178, 68 + i * 13); g.moveTo(78 + i * 9, 68); g.lineTo(78 + i * 9, 222); g.stroke(); }
  g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(80, 220); g.lineTo(130, 70); g.lineTo(150, 70); g.lineTo(100, 220); g.fill();
  // maçaneta e placa
  g.fillStyle = '#d2b34a'; g.beginPath(); g.arc(220, 280, 10, 0, 7); g.fill();
  g.fillStyle = '#e8e0c8'; g.fillRect(88, 250, 80, 30); g.fillStyle = '#222'; g.font = 'bold 22px Arial'; g.textAlign = 'center'; g.fillText(numero, 128, 273);
  return tex(c, [1, 1]);
}
// cartazes da época
export function cartaz(linhas, fundo, tinta = '#111', borda = null) {
  const [c, g] = tela(256, 340);
  g.fillStyle = fundo; g.fillRect(0, 0, 256, 340);
  if (borda) { g.strokeStyle = borda; g.lineWidth = 12; g.strokeRect(10, 10, 236, 320); }
  g.fillStyle = tinta; g.textAlign = 'center';
  let y = 70;
  for (const [txt, tam] of linhas) { g.font = `bold ${tam}px "Arial Black", Impact, Arial`; g.fillText(txt, 128, y); y += tam * 1.25 + 10; }
  sujeira(g, 256, 340, 12, .06); granulado(g, 256, 340, 10);
  // fita adesiva
  g.fillStyle = 'rgba(240,235,200,.75)'; g.save(); g.translate(30, 14); g.rotate(-.5); g.fillRect(-20, -8, 40, 14); g.restore(); g.save(); g.translate(226, 14); g.rotate(.5); g.fillRect(-20, -8, 40, 14); g.restore();
  return tex(c, [1, 1]);
}
export function cortica() {
  const [c, g] = tela(256, 128);
  g.fillStyle = '#b98a55'; g.fillRect(0, 0, 256, 128);
  for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '90,55,25' : '230,190,140'},${.3 * rnd()})`; g.fillRect(rnd() * 256, rnd() * 128, 2, 2); }
  g.strokeStyle = '#6b4424'; g.lineWidth = 10; g.strokeRect(0, 0, 256, 128);
  return tex(c, [1, 1]);
}
export function lousa() {
  const [c, g] = tela(1024, 340);
  g.fillStyle = '#25473a'; g.fillRect(0, 0, 1024, 340);
  for (let i = 0; i < 40; i++) { g.fillStyle = `rgba(255,255,255,${.02 + rnd() * .03})`; g.beginPath(); g.ellipse(rnd() * 1024, rnd() * 340, 40 + rnd() * 120, 12 + rnd() * 30, rnd(), 0, 7); g.fill(); }
  g.fillStyle = 'rgba(245,245,235,.9)'; g.font = '34px "Comic Sans MS", cursive'; g.textAlign = 'left';
  g.fillText('História — Sr. Abbott', 40, 60);
  g.font = '28px "Comic Sans MS", cursive';
  g.fillText('1. A Revolução Americana (1775)', 50, 115);
  g.fillText('2. Ler o capítulo 7 para sexta', 50, 160);
  g.fillText('3. Prova na segunda!!!', 50, 205);
  g.fillText('x² + 3x − 10 = 0', 640, 120); g.fillText('(x + 5)(x − 2) = 0', 640, 165);
  g.font = '24px "Comic Sans MS", cursive'; g.fillText('NÃO APAGAR', 760, 300);
  g.strokeStyle = 'rgba(245,245,235,.8)'; g.lineWidth = 3; g.strokeRect(745, 270, 170, 42);
  g.fillStyle = '#8a6a40'; g.fillRect(0, 326, 1024, 14);
  return tex(c, [1, 1]);
}
export function placa(texto, fundo = '#1f3b70', tinta = '#fff', w = 512, h = 128) {
  const [c, g] = tela(w, h);
  g.fillStyle = fundo; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
  g.fillStyle = tinta; g.font = `bold ${Math.round(h * .5)}px Arial`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(texto, w / 2, h / 2 + 2);
  return tex(c, [1, 1]);
}
export function relogio() {
  const [c, g] = tela(256, 256);
  g.fillStyle = '#f4f1e6'; g.beginPath(); g.arc(128, 128, 120, 0, 7); g.fill();
  g.strokeStyle = '#222'; g.lineWidth = 10; g.stroke();
  g.fillStyle = '#111'; g.font = 'bold 26px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 1; i <= 12; i++) { const a = i / 12 * Math.PI * 2; g.fillText(String(i), 128 + Math.sin(a) * 92, 128 - Math.cos(a) * 92); }
  return tex(c, [1, 1]);
}
export function asfalto() {
  const [c, g] = tela(256, 256);
  g.fillStyle = '#4a4a4c'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4000; i++) { const v = 40 + rnd() * 80; g.fillStyle = `rgba(${v},${v},${v},.5)`; g.fillRect(rnd() * 256, rnd() * 256, 1.5, 1.5); }
  sujeira(g, 256, 256, 20, .08);
  return tex(c);
}
export function cerca() {
  const [c, g] = tela(128, 128);
  g.clearRect(0, 0, 128, 128); g.strokeStyle = '#b8bcc0'; g.lineWidth = 3;
  for (let i = -128; i < 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 128, 128); g.stroke(); g.beginPath(); g.moveTo(i + 128, 0); g.lineTo(i, 128); g.stroke(); }
  return tex(c);
}
export function grama() {
  const [c, g] = tela(256, 256);
  g.fillStyle = '#4f7a35'; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${rnd() < .5 ? '40,70,25' : '120,160,70'},${.4 * rnd()})`; g.fillRect(rnd() * 256, rnd() * 256, 1.5, 3); }
  return tex(c);
}
export function janelaOnibus() {
  const [c, g] = tela(512, 128);
  g.fillStyle = '#f2b705'; g.fillRect(0, 0, 512, 128);
  for (let i = 0; i < 7; i++) { g.fillStyle = '#1d2a33'; g.fillRect(14 + i * 70, 14, 58, 46); g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(16 + i * 70, 16, 20, 42); }
  g.fillStyle = '#111'; g.fillRect(0, 70, 512, 6); g.fillRect(0, 96, 512, 4);
  g.font = 'bold 22px Arial'; g.textAlign = 'center'; g.fillText('ÔNIBUS ESCOLAR', 256, 92);
  return tex(c, [1, 1]);
}
export function trofeus() {
  const [c, g] = tela(512, 256);
  g.fillStyle = '#3a2a1c'; g.fillRect(0, 0, 512, 256);
  g.fillStyle = '#1c1410'; g.fillRect(10, 10, 492, 236);
  for (let s = 0; s < 3; s++) { g.fillStyle = '#5c4430'; g.fillRect(10, 80 + s * 78, 492, 6); }
  for (let s = 0; s < 3; s++) for (let i = 0; i < 7; i++) {
    const x = 40 + i * 66 + rnd() * 8, y = 78 + s * 78; const h = 30 + rnd() * 30;
    g.fillStyle = ['#e2b44a', '#c0c0c0', '#cd7f32'][Math.floor(rnd() * 3)];
    g.fillRect(x - 3, y - h * .55, 6, h * .55); g.beginPath(); g.ellipse(x, y - h * .65, 12, 12, 0, 0, Math.PI); g.fill(); g.fillRect(x - 10, y - 6, 20, 6);
  }
  g.fillStyle = 'rgba(255,255,255,.08)'; g.beginPath(); g.moveTo(0, 256); g.lineTo(160, 0); g.lineTo(220, 0); g.lineTo(60, 256); g.fill();
  return tex(c, [1, 1]);
}
export function mapaMundi() {
  const [c, g] = tela(512, 300);
  g.fillStyle = '#9cc7d9'; g.fillRect(0, 0, 512, 300);
  const conts = [[90, 90, 70, 50], [140, 190, 40, 60], [260, 90, 40, 30], [270, 170, 45, 60], [360, 100, 90, 50], [420, 220, 35, 25]];
  for (const [x, y, rx, ry] of conts) { g.fillStyle = ['#d9c27a', '#9fc27a', '#e09a7a', '#c9a0d0'][Math.floor(rnd() * 4)]; g.beginPath(); g.ellipse(x, y, rx, ry, rnd(), 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(0,0,0,.2)'; for (let i = 0; i < 512; i += 40) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 300); g.stroke(); } for (let i = 0; i < 300; i += 40) { g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); }
  g.strokeStyle = '#6b4424'; g.lineWidth = 10; g.strokeRect(0, 0, 512, 300);
  return tex(c, [1, 1]);
}
export function cardapio() {
  const [c, g] = tela(512, 300);
  g.fillStyle = '#222'; g.fillRect(0, 0, 512, 300); g.strokeStyle = '#a07040'; g.lineWidth = 14; g.strokeRect(0, 0, 512, 300);
  g.fillStyle = '#fff'; g.font = 'bold 34px Arial'; g.textAlign = 'center'; g.fillText('CARDÁPIO DO DIA', 256, 52);
  g.font = '26px Arial'; g.textAlign = 'left'; g.fillStyle = '#ffe9a8';
  const it = [['Pizza retangular', '50¢'], ['Bolo de carne', '45¢'], ['Leite achocolatado', '15¢'], ['Purê com molho', '20¢'], ['Gelatina verde', '10¢']];
  it.forEach(([a, b], i) => { g.fillText(a, 40, 100 + i * 40); g.textAlign = 'right'; g.fillText(b, 470, 100 + i * 40); g.textAlign = 'left'; });
  return tex(c, [1, 1]);
}
export function ceu() {
  const [c, g] = tela(16, 256);
  const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#3b7fd1'); gr.addColorStop(.55, '#9cc8f0'); gr.addColorStop(1, '#e8f1f7');
  g.fillStyle = gr; g.fillRect(0, 0, 16, 256);
  return tex(c, [1, 1]);
}
export function sombra() {
  const [c, g] = tela(128, 128);
  const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62); gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return tex(c, [1, 1]);
}
export function luzFluorescente() {
  const [c, g] = tela(64, 256);
  g.fillStyle = '#d8d8d0'; g.fillRect(0, 0, 64, 256);
  g.fillStyle = '#fffff4'; g.fillRect(8, 10, 18, 236); g.fillRect(38, 10, 18, 236);
  g.strokeStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 256; i += 8) { g.beginPath(); g.moveTo(0, i); g.lineTo(64, i); g.stroke(); }
  return tex(c, [1, 1]);
}
