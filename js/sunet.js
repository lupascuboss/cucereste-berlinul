// Sunete mici, făcute din oscilatoare: fără fișiere audio.
let ctx, mut = localStorage.mut === '1';
const nota = (f, t = 0, d = .14, tip = 'triangle', v = .16) => { const o = ctx.createOscillator(), g = ctx.createGain(), s = ctx.currentTime + t; o.type = tip; o.frequency.value = f; g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.001, s + d); o.connect(g).connect(ctx.destination); o.start(s); o.stop(s + d); };
const S = { tic: () => nota(900, 0, .05, 'square', .04), alege: () => nota(520, 0, .09), intrebare: () => [392, 523, 659].forEach((f, i) => nota(f, i * .08)), bine: () => [523, 659, 784, 1047].forEach((f, i) => nota(f, i * .09, .2)), rau: () => [330, 262, 196].forEach((f, i) => nota(f, i * .14, .25, 'sawtooth', .07)), cucerit: () => { nota(90, 0, .3, 'sawtooth', .2); [392, 523, 784].forEach((f, i) => nota(f, .15 + i * .1, .25)); }, final: () => [523, 523, 523, 659, 784, 659, 784, 1047].forEach((f, i) => nota(f, i * .16, .34)) };
addEventListener('pointerdown', () => { ctx ??= new AudioContext(); if (ctx.state === 'suspended') ctx.resume(); });
export const canta = n => { if (ctx && !mut) S[n](); };
export const eMut = () => mut;
export const comutaSunet = () => { mut = !mut; localStorage.mut = mut ? '1' : '0'; };
