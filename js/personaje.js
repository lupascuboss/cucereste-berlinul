// Cele 8 personaje: corpul vine din vendor/toon.js (stilul „cartoon short”), costumele sunt desenate aici.
import { bodyFront, Pen, headBlob, blobPts, INK, mul } from '../vendor/toon.js';
const L = Math.PI * -2 / 3, SOL = 975;
const cerc = (x, y, rx, ry = rx, a0 = 0, a1 = 360, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [x + rx * Math.cos(a), y + ry * Math.sin(a)]; });
const plin = (p, pts, col, w, k = .72) => { p.shadedFill(pts, col, mul(col, [k, k, k + .06]), L, Math.max(...pts.map(q => q[0])) - Math.min(...pts.map(q => q[0])), .3, .55, .95); p.poly(pts, null, w); };
/** calota: partea capului de deasupra lui y (0 = creștet, 1 = bărbie), puțin mai mare decât capul */
const calota = (g, y, k = 1.06) => { const cut = g.crown + y * 2 * g.b, pts = blobPts(300, g.hc, { ...g.H, a: g.a * k, b: g.b * k }).filter(q => q[1] < cut); return pts.sort((A, B) => Math.atan2(A[1] - cut, A[0] - 300) - Math.atan2(B[1] - cut, B[0] - 300)); };
const ochelari = (p, g, col, negri) => { const r = 15 * g.u, y = g.hc;
  for (const s of [-1, 1]) { const c = negri ? [[300 + s * 2 * g.u, y - 9 * g.u], [300 + s * 31 * g.u, y - 10 * g.u], [300 + s * 29 * g.u, y + 8 * g.u], [300 + s * 6 * g.u, y + 9 * g.u]] : cerc(300 + s * 14 * g.u, y, r * .85);
    p.poly(c, negri ? '#17121c' : '#ffffff55', negri ? 6 : 7); if (negri) p.stroke([[300 + s * 12 * g.u, y - 5 * g.u], [300 + s * 20 * g.u, y - 5 * g.u]], 6, '#8fe9ff'); }
  p.stroke([[300 - 3 * g.u, y - 5 * g.u], [300 + 3 * g.u, y - 5 * g.u]], 7, negri ? '#17121c' : INK); };

export const PERSONAJE = [
  { nume: 'Ursul Berlinez', o: { jacket: '#9c6236', pants: '#7d4c28', boots: '#5b361d', skin: '#a96c3e', build: 'stout', buttons: '#9c6236' },
    spate(p, g) { for (const s of [-1, 1]) { plin(p, cerc(300 + s * .74 * g.a, g.hc - .74 * g.b, .33 * g.a), '#a96c3e', g.ow); p.ell(300 + s * .74 * g.a, g.hc - .74 * g.b, .17 * g.a, .17 * g.a, '#e0a878', 0); } },
    fata(p, g, e) {
      p.ell(300, g.bot - .42 * g.HH, .27 * g.HH, .33 * g.HH, '#dba978', 0);
      p.poly(cerc(300, g.hc + .42 * g.b, .42 * g.a, .34 * g.b), '#efc99c', 5); p.ell(300, g.hc + .25 * g.b, .15 * g.a, .11 * g.b, INK, 0);
      if (e === 'vesel') p.poly(cerc(300, g.hc + .46 * g.b, .2 * g.a, .2 * g.b, 0, 180), '#5a1e28', 6); else if (e === 'trist') p.arc(300, g.hc + .66 * g.b, 24, 14, 200, 340, 8); else p.arc(300, g.hc + .42 * g.b, 26, 18, 25, 155, 8);
      p.band([[300 - .62 * g.a, g.chin + 8], [300, g.chin + 26], [300 + .62 * g.a, g.chin + 8]], '#e2322f', 30, 5, 'round'); p.poly([[330, g.chin + 26], [372, g.chin + 30], [376, g.chin + 108], [338, g.chin + 104]], '#e2322f', 6); } },
  { nume: 'Cavalerul', o: { jacket: '#8d99a8', pants: '#5b6573', boots: '#4a525e', buttons: '#e8c45a', belt: null, sash: '#b3282d', sword: true },
    fata(p, g, e, cor) { const c = calota(g, .4, 1.1);
      if (!cor) { const y = g.crown - 6; plin(p, [[292, y + 4], [286, y - 70], [320, y - 118], [386, y - 122], [430, y - 78], [440, y - 20], [408, y - 48], [392, y - 20], [370, y - 52], [346, y - 18], [318, y + 6]], '#e2322f', g.ow * .8); }
      const jos = g.crown + 1.62 * g.b; for (const s of [-1, 1]) plin(p, [[300 + s * 1.1 * g.a, g.hc - .3 * g.b], [300 + s * .66 * g.a, g.hc - .3 * g.b], [300 + s * .7 * g.a, jos - 14], [300 + s * .86 * g.a, jos + 14], [300 + s * 1.06 * g.a, g.hc + .3 * g.b]], '#b9c3cf', g.ow * .8);
      plin(p, c, '#c5ced9', g.ow); p.band([[300 - 1.1 * g.a, g.crown + .8 * g.b], [300 + 1.1 * g.a, g.crown + .8 * g.b]], '#e8c45a', 15, 5); for (const x of [-70, 0, 70]) p.dot(300 + x, g.crown + .8 * g.b, 5); } },
  { nume: 'Punkista din Kreuzberg', o: { jacket: '#2b2733', pants: '#c22f4a', boots: '#17121c', hat: 'hair', hair: '#5c2a63', skin: '#ffe2c2', buttons: '#dfe3e8' },
    spate(p, g, cor) { if (cor) return; const y = g.crown + 34, v = []; for (let i = 0; i <= 10; i++) { const a = (-158 + i * 13.6) * Math.PI / 180, r = i % 2 ? 1.92 : 1.28; v.push([300 + Math.cos(a) * g.a * (i % 2 ? .95 : .82), g.hc + Math.sin(a) * g.b * r]); } plin(p, [...v, [300 + 60, y + 40], [300 - 60, y + 40]], '#ff4fa3', g.ow); },
    fata(p, g) { p.band([[300 - .5 * g.a, g.chin + 4], [300, g.chin + 14], [300 + .5 * g.a, g.chin + 4]], '#17121c', 16, 3); for (const x of [-36, 0, 36]) p.poly([[300 + x - 9, g.chin + 14], [300 + x + 9, g.chin + 14], [300 + x, g.chin + 32]], '#dfe3e8', 3);
      p.arc(300 + .97 * g.a, g.hc + .3 * g.b, 11, 13, 0, 360, 6, '#f7c600'); for (const s of [-1, 1]) p.stroke([[300 + s * 34, g.hc + 26], [300 + s * 34, g.hc + 44]], 7, '#ff4fa3'); } },
  { nume: 'DJ-ul de la Techno', o: { jacket: '#0fa3a3', pants: '#26303f', boots: '#f4f1ea', hat: 'hair', hair: '#241a1c', skin: '#c99067', buttons: '#0fa3a3' },
    fata(p, g, e, cor) { ochelari(p, g, 0, true); if (!cor) p.arc(300, g.hc - 4, 1.1 * g.a, 1.18 * g.b, 188, 352, 30); if (!cor) p.arc(300, g.hc - 4, 1.1 * g.a, 1.18 * g.b, 188, 352, 17, '#f7c600');
      for (const s of [-1, 1]) plin(p, cerc(300 + s * 1.06 * g.a, g.hc + 6, 28, 44), '#f7c600', g.ow * .8);
      p.poly([[262, g.chin + 80], [338, g.chin + 80], [300, g.chin + 146]], '#ff4fa3', 6); } },
  { nume: 'Regele Currywurst', o: { jacket: '#fdfaf2', pants: '#3b3f52', boots: '#2b2733', buttons: '#e2322f', build: 'stout', moustache: '#6b3d1f', skin: '#f5c9a0' }, val: .4,
    fata(p, g, e, cor) {
      if (!cor) { const y = g.crown + .34 * 2 * g.b * .55; const nor = [[-84, -92, 52], [84, -92, 52], [0, -124, 66]]; for (const [x, dy, r] of nor) p.ell(300 + x, y + dy, r, r, INK, g.ow * 1.6); p.poly([[208, y - 100], [392, y - 100], [378, y], [222, y]], '#fdfaf2', g.ow); for (const [x, dy, r] of nor) p.ell(300 + x, y + dy, r - 2, r - 2, '#fdfaf2', 0); p.poly([[226, y - 100], [374, y - 100], [370, y - 40], [230, y - 40]], '#fdfaf2', 0); plin(p, [[214, y - 40], [386, y - 40], [382, y + 6], [218, y + 6]], '#efe8d8', g.ow); }
      p.poly([[300, g.chin + 12], [236, g.chin - 6], [246, g.chin + 44]], '#e2322f', 6); p.poly([[300, g.chin + 12], [364, g.chin - 6], [354, g.chin + 44]], '#e2322f', 6);
      const [x, y] = g.mana; p.band([[x, y + 34], [x, y - 60]], '#dfe3e8', 9, 4, 'round'); p.band([[x - 34, y - 58], [x + 36, y - 92]], '#b4532a', 40, 6, 'round'); p.stroke([[x - 34, y - 66], [x - 14, y - 88], [x + 4, y - 74], [x + 20, y - 102], [x + 36, y - 94]], 11, '#e2322f'); p.dot(x, y, 14); } },
  { nume: 'Astronauta', o: { jacket: '#f1f4f8', pants: '#c9d1dc', boots: '#6b7686', hat: 'hair', hair: '#b5552b', skin: '#ffe2c2', buttons: '#2f7de1' },
    spate(p, g) { plin(p, [[190, g.chin + 10], [410, g.chin + 10], [418, g.bot - 50], [182, g.bot - 50]], '#8d99a8', g.ow); for (const s of [-1, 1]) p.ell(300 + s * .98 * g.a, g.hc - .3 * g.b, 34, 50, '#b5552b', 7); },
    fata(p, g) { p.poly([[262, g.chin + 70], [338, g.chin + 70], [338, g.chin + 118], [262, g.chin + 118]], '#2f7de1', 6); p.dot(282, g.chin + 94, 8, '#f7c600'); p.dot(304, g.chin + 94, 8, '#e2322f'); p.stroke([[318, g.chin + 84], [318, g.chin + 104]], 6, '#fff');
      p.poly(cerc(300, g.hc, 1.27 * g.a, 1.27 * g.b), '#a9dcff3d', g.ow * 1.1); p.arc(300, g.hc, 1.1 * g.a, 1.1 * g.b, 200, 244, 14, '#ffffffdd'); p.arc(300, g.hc, 1.1 * g.a, 1.1 * g.b, 252, 260, 14, '#ffffffdd'); p.band([[218, g.chin + 26], [300, g.chin + 40], [382, g.chin + 26]], '#dfe5ec', 24, 5, 'round'); } },
  { nume: 'Profesorul', o: { jacket: '#7a5a3c', pants: '#4a4f5e', boots: '#4a3426', moustache: '#efeef2', skin: '#ffe2c2', buttons: '#e8c45a' },
    spate(p, g) { const c = [[-1.02, .1, .36], [1.02, .1, .36], [-.98, -.45, .42], [.98, -.45, .42], [-.55, -.95, .42], [.55, -.95, .42], [0, -1.08, .44]].map(([x, y, r]) => [300 + x * g.a, g.hc + y * g.b, r * g.a]); for (const [x, y, r] of c) p.ell(x, y, r, r, INK, g.ow * 1.7); for (const [x, y, r] of c) p.ell(x, y, r - 1, r - 1, '#efeef2', 0); },
    fata(p, g) { ochelari(p, g); for (const s of [-1, 1]) plin(p, cerc(300 + s * 24, g.hc + .32 * g.b, 32, 15), '#efeef2', 5);
      p.poly([[300, g.chin + 26], [252, g.chin + 4], [252, g.chin + 50]], '#2f7de1', 6); p.poly([[300, g.chin + 26], [348, g.chin + 4], [348, g.chin + 50]], '#2f7de1', 6); p.ell(300, g.chin + 27, 10, 12, '#2f7de1', 5); } },
  { nume: 'Contele Dracula', o: { jacket: '#f4f1ea', pants: '#221c2b', boots: '#17121c', skin: '#e3e1f0', buttons: '#221c2b', sash: '#8c1626' },
    spate(p, g) { plin(p, [[300, g.chin - 30], [452, g.chin - 74], [430, g.chin + 60], [492, SOL - 90], [420, SOL - 62], [300, SOL - 84], [180, SOL - 62], [108, SOL - 90], [170, g.chin + 60], [148, g.chin - 74]], '#a51c30', g.ow, .6); },
    fata(p, g) { const c = calota(g, .36, 1.05), y = g.crown + .72 * g.b; const v = c.filter(q => q[1] < y); plin(p, [...v, [300 + .92 * g.a, y], [300 + .62 * g.a, y - 26], [300 + .3 * g.a, y - 22], [300, y + 24], [300 - .3 * g.a, y - 22], [300 - .62 * g.a, y - 26], [300 - .92 * g.a, y]], '#1f1a26', g.ow);
      for (const s of [-1, 1]) { p.poly([[300 + s * 12, g.hc + .5 * g.b], [300 + s * 26, g.hc + .48 * g.b], [300 + s * 19, g.hc + .72 * g.b]], '#fff', 4); plin(p, [[300 + s * 20, g.chin + 18], [300 + s * 152, g.chin - 74], [300 + s * 138, g.chin + 70], [300 + s * 84, g.chin + 96]], '#2a2233', g.ow * .9); }
      p.ell(300, g.chin + 56, 17, 20, '#e2322f', 6); } },
];

const coroana = (p, g) => { const y = g.crown + 26, w = .8 * g.a, h = 104; p.rot = [-.07, 300, y];
  plin(p, [[300 - w, y], [300 - w - 12, y - h], [300 - w * .5, y - h * .5], [300, y - h - 26], [300 + w * .5, y - h * .5], [300 + w + 12, y - h], [300 + w, y]], '#ffc928', g.ow, .78);
  p.band([[300 - w + 5, y - 13], [300 + w - 5, y - 13]], '#ffe07a', 13, 4); for (const [x, c] of [[-w * .55, '#2f7de1'], [0, '#e2322f'], [w * .55, '#2f7de1']]) p.ell(300 + x, y - 14, 9, 9, c, 4); for (const [x, dy] of [[-w - 12, -h], [0, -h - 26], [w + 12, -h]]) p.ell(300 + x, y + dy, 12, 12, '#ffe07a', 6); p.rot = null; };
const medalie = (p, g, col, nr) => { const y = g.bot - .34 * g.HH; for (const s of [-1, 1]) p.band([[300 + s * 62, g.chin + 12], [300, y - 24]], '#e2322f', 18, 4); plin(p, cerc(300, y + 6, 46), col, g.ow * .85, .8); p.arc(300, y + 6, 33, 33, 0, 360, 4, mul(col, [.6, .6, .6]));
  p.g.fillStyle = INK; p.g.font = '700 50px "Fredoka Variable",sans-serif'; p.g.textAlign = 'center'; p.g.textBaseline = 'middle'; p.g.fillText(nr, 300, y + 9); };

const FETE = { normal: 'smile', vesel: 'laugh', trist: 'nervous', soc: 'shock', lupta: 'stern' };
const memo = new Map();
/** pânză 600×1100 (sau doar bustul, 340×340) cu personajul i; loc: 1 = coroană, 2 și 3 = medalii */
export function desen(i, { fata = 'normal', loc = 0, bust = false, scara = .5 } = {}) {
  const key = [i, fata, loc, bust, scara].join(); if (memo.has(key)) return memo.get(key);
  const c = PERSONAJE[i] ?? PERSONAJE[0], cv = document.createElement('canvas'), x = cv.getContext('2d'), seed = 40 + i;
  if (bust) { cv.width = cv.height = 400 * scara; x.scale(scara, scara); x.translate(-100, -45); } else { cv.width = 600 * scara; cv.height = 1100 * scara; x.scale(scara, scara); x.translate(0, 100); }
  const H = headBlob(seed, 118, 0), HH = 2 * H.b, st = c.o.build === 'stout', bot = SOL - (st ? 1.32 : 1.4) * HH, chin = bot - (st ? 1.15 : 1.1) * HH, u = 2.36, Ta = ((st ? .92 : .8) / 2) * 236 / 1.06;
  const g = { H, HH, a: H.a, b: H.b, u, bot, chin, hc: chin - H.b, crown: chin - HH, ow: 5 * u, mana: [300 + 1.18 * Ta + 16 * u + 12 * u * (c.val ?? 0), chin + .12 * HH - .6 * HH] };
  const p = new Pen(x); p.ol = 11;
  c.spate?.(p, g, loc === 1);
  bodyFront(p, c.o, { mode: 'stand', expr: FETE[fata], seed, wave: c.val ?? (loc === 1 ? 1 : undefined) });
  c.fata?.(p, g, fata, loc === 1);
  if (loc === 1) coroana(p, g);
  if (loc === 2) medalie(p, g, '#d5dbe3', '2'); if (loc === 3) medalie(p, g, '#d98d4f', '3');
  memo.set(key, cv); return cv;
}
const url = new Map();
export const poza = (i, o = {}) => { const k = i + JSON.stringify(o); if (!url.has(k)) url.set(k, desen(i, o).toDataURL()); return url.get(k); };
