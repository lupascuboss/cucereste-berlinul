// node test.mjs: verifică întrebările și joacă 600 de partide cu roboți
import fs from 'node:fs'; import assert from 'node:assert';
import { motor, RUNDE } from './js/motor.js'; import { citeste, CATEGORII } from './js/intrebari.js';
const I = await citeste(f => fs.promises.readFile(new URL(f, import.meta.url), 'utf8'));
const H = JSON.parse(fs.readFileSync(new URL('date/berlin.json', import.meta.url)));
H.bezirke.forEach((b, i) => b.vecini.forEach(v => assert(H.bezirke[v].vecini.includes(i))));
let total = 0; const toate = new Set();
for (const c of Object.keys(CATEGORII)) for (const r of I.cat[c]) {
  assert.equal(r.length, 5, c + ': ' + r); assert.equal(new Set(r.slice(1)).size, 4, c + ': ' + r); assert(r.every(x => x.trim()), c + ': ' + r);
  assert(!toate.has(r[0]), 'dublură: ' + r[0]); toate.add(r[0]); total++;
}
for (const r of I.num) { assert(r.length === 3 && Number.isInteger(r[1]) && r[1] >= 0, 'numere: ' + r); assert(!toate.has(r[0]), 'dublură: ' + r[0]); toate.add(r[0]); }
let cetati = 0, egal = 0, sec = 0;
for (let g = 0; g < 600; g++) {
  const M = motor(I, H.bezirke.map(b => b.vecini)), n = 2 + g % 3, S = M.lobby('TEST', 'x');
  for (let i = 0; i < n; i++) S.j.push({ id: 'b' + i, bot: true, on: true });
  let now = 1000; M.porneste(S, now); let vechi = '', atacuri = 0;
  while (S.faza !== 'final') {
    now += 250; assert(now < 5e6, 'jocul s-a blocat în ' + S.faza);
    if (!M.tic(S, now)) continue;
    assert(S.ter.filter(t => t.b >= 0).length <= n);
    for (const p of S.j) assert(!p.out || !S.ter.some(t => S.j[t.o] === p));
    if (S.faza === 'atac') { assert(S.opt.length && S.ter.every(t => t.o >= 0)); if (vechi !== 'atac') atacuri++; }
    if (S.faza === 'rez' && vechi !== 'rez' && S.rez.tip === 'cetate') cetati++;
    vechi = S.faza;
  }
  assert(atacuri <= RUNDE * n); assert.equal(S.clas.length, n);
  for (let i = 1; i < n; i++) assert(S.j[S.clas[i - 1]].pct >= S.j[S.clas[i]].pct);
  if (n === 4) sec += now / 1000 / 200;
}
// departajare: la aceeași distanță câștigă cel mai rapid; răspunsurile invalide sunt ignorate
{ const M = motor(I, H.bezirke.map(b => b.vecini)), S = M.lobby('T', 'x'); for (let i = 0; i < 2; i++) S.j.push({ id: i, on: true }); M.porneste(S, 0);
  M.selecteaza(S, S.cine, S.opt[0], 1); M.selecteaza(S, S.cine, S.opt[0], 2); assert.equal(S.faza, 'num'); const a = I.num[S.q.i][1];
  M.raspunde(S, 0, { v: -4, ms: 1 }, 9000); M.raspunde(S, 0, { v: 'x', ms: 1 }, 9000); assert(!S.rasp[0]);
  M.raspunde(S, 0, { v: a + 1, ms: 5000 }, 9000); M.raspunde(S, 1, { v: a + 1, ms: 3000 }, 9000); assert.deepEqual(S.loc, [1, 0]); }
console.log(`OK: ${total} întrebări grilă, ${I.num.length} numerice, 600 de partide, ${cetati} cetăți cucerite, ~${(sec / 60).toFixed(1)} min cu 4 roboți`);
