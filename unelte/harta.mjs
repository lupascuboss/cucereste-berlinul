// Face date/berlin.json din granițele oficiale (topojson + geojson, UTM 33): node harta.mjs topo.json ape.json iesire.json
import fs from 'node:fs';
const [,, topo, ape, out] = process.argv, T = JSON.parse(fs.readFileSync(topo)), G = Object.values(T.objects)[0].geometries;
const W = JSON.parse(fs.readFileSync(ape)).features;
const all = T.arcs.flat(), xs = all.map(p => p[0]), ys = all.map(p => p[1]);
const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
const r = v => Math.round(v * 1000) / 1000, pr = ([x, y]) => [r((x - cx) / 1000), r((cy - y) / 1000)];
const arcs = T.arcs.map(a => a.map(pr));
const ring = ids => ids.flatMap(i => (i < 0 ? [...arcs[~i]].reverse() : arcs[i]).slice(1));
const inside = ([x, y], P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const segD = ([x, y], [a, b], [c, d]) => { const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1))); return Math.hypot(x - a - t * (c - a), y - b - t * (d - b)); };
const own = G.map(g => new Set(g.arcs.flat(3).map(a => a < 0 ? ~a : a)));
const D = G.map((g, i) => {
  const P = ring(g.arcs[0]);
  let best = [0, 0, -1];
  for (let x = -24; x < 24; x += .25) for (let y = -20; y < 20; y += .25) if (inside([x, y], P)) {
    const d = Math.min(...P.map((q, k) => segD([x, y], q, P[(k + 1) % P.length]))); if (d > best[2]) best = [x, y, d];
  }
  return { nume: g.properties.Gemeinde_name, contur: P, centru: best.map(r), vecini: G.map((_, j) => j).filter(j => j !== i && [...own[i]].some(a => own[j].has(a))) };
});
fs.writeFileSync(out, JSON.stringify({ bezirke: D, granite: arcs,
  rauri: W.filter(f => f.properties.w).map(f => ({ w: f.properties.w, p: f.geometry.coordinates.map(pr) })),
  lacuri: W.filter(f => f.properties.l).map(f => ({ p: pr(f.geometry.coordinates[0]), r: f.properties.l })) }));
D.forEach((d, i) => console.log(i, d.nume, d.centru.join(' '), d.vecini.join()));
