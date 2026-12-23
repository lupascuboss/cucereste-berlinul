// Harta 3D: insula Berlin, cele 12 Bezirke, clădiri-simbol, cetăți și personaje. Primește starea S și o desenează.
import * as T from 'three';
import { GLTFLoader } from '../vendor/GLTFLoader.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { mergeGeometries, mergeVertices } from '../vendor/BufferGeometryUtils.js';
import { desen } from './personaje.js';

export const CULORI = ['#e8433f', '#2f7de1', '#f5a800', '#8b4fd6'];
const CERNEALA = '#241726', SUS = 1.1, NEUTRU = '#a9cf7a';
const LINISTIT = matchMedia('(prefers-reduced-motion: reduce)').matches;
const col = (c, f = 1) => { const x = new T.Color(c); return x.multiplyScalar(f); };

// ---------- geometrie colorată pe vârfuri: totul dintr-un Bezirk devine un singur obiect ----------
const curata = g => { g = g.index ? g.toNonIndexed() : g.clone(); for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'color'].includes(k)) g.deleteAttribute(k); return g; };
const vopseste = (g, c, f) => { g = curata(g); const k = col(c, f), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new T.BufferAttribute(a, 3)); return g; };
const pune = (g, x = 0, y = 0, z = 0, s = 1, ry = 0, rx = 0, rz = 0) => { const v = Array.isArray(s) ? s : [s, s, s]; return g.clone().applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(...v))); };
const cutie = (c, w, h, d, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0) => pune(vopseste(new T.BoxGeometry(w, h, d), c), x, y + h / 2, z, 1, ry, rx, rz);
const cil = (c, r1, r2, h, x = 0, y = 0, z = 0, n = 12, deschis) => pune(vopseste(new T.CylinderGeometry(r1, r2, h, n, 1, !!deschis), c), x, y + h / 2, z);
const sfera = (c, r, x = 0, y = 0, z = 0, s = 1) => pune(vopseste(new T.SphereGeometry(r, 14, 10), c), x, y, z, s);
const con = (c, r, h, x, y, z, n = 12, ry = 0) => pune(vopseste(new T.ConeGeometry(r, h, n), c), x, y + h / 2, z, 1, ry);
const uneste = l => mergeGeometries(l.map(curata));
/** coaja întunecată din jurul obiectelor = conturul de desen animat */
const contur = (g, gros) => { const o = new T.BufferGeometry(); o.setAttribute('position', g.attributes.position.clone()); const m = mergeVertices(o, 1e-3); m.computeVertexNormals(); const p = m.attributes.position, n = m.attributes.normal; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) + n.getX(i) * gros, p.getY(i) + n.getY(i) * gros, p.getZ(i) + n.getZ(i) * gros); return m; };

const trepte = new T.DataTexture(new Uint8Array([120, 120, 120, 255, 205, 205, 205, 255, 255, 255, 255, 255]), 3, 1); trepte.needsUpdate = true;
const matObiect = new T.MeshToonMaterial({ vertexColors: true, gradientMap: trepte });
const matContur = new T.MeshBasicMaterial({ color: CERNEALA, side: T.BackSide });
const obiect = (g, gros = .035) => { const gr = new T.Group(), m = new T.Mesh(g, matObiect); m.castShadow = m.receiveShadow = true; gr.add(m, new T.Mesh(contur(g, gros), matContur)); return gr; };

// ---------- modelele Kenney (CC0) ----------
const FISIERE = ['wall-door', 'wall-window-shutters', 'wall-window-glass', 'roof-high-point', 'roof-high-gable', 'roof-gable', 'windmill', 'tree_oak', 'tree_default', 'tree_fat', 'tree_detailed', 'tree_pineRoundA', 'tree_pineRoundC', 'canoe'];
async function incarcaModele() {
  const L = new GLTFLoader(), M = {}; let pix;
  await Promise.all(FISIERE.map(async f => {
    const { scene } = await L.loadAsync(`modele/${f}.glb`), bucati = []; scene.updateMatrixWorld(true);
    scene.traverse(o => { if (!o.isMesh) return;
      let g = o.geometry.clone().applyMatrix4(o.matrixWorld); if (g.index) g = g.toNonIndexed();
      const n = g.attributes.position.count, a = new Float32Array(n * 3), c = new T.Color(), map = o.material.map;
      if (map) { if (!pix) { const cv = document.createElement('canvas'); cv.width = map.image.width; cv.height = map.image.height; const x = cv.getContext('2d'); x.drawImage(map.image, 0, 0); pix = x.getImageData(0, 0, cv.width, cv.height); }
        map.updateMatrix(); const uv = g.attributes.uv, v = new T.Vector2();
        for (let i = 0; i < n; i++) { v.set(uv.getX(i), uv.getY(i)).applyMatrix3(map.matrix); const px = Math.min(pix.width - 1, Math.max(0, (v.x - Math.floor(v.x)) * pix.width | 0)), py = Math.min(pix.height - 1, Math.max(0, (v.y - Math.floor(v.y)) * pix.height | 0)), q = (py * pix.width + px) * 4; c.setRGB(pix.data[q] / 255, pix.data[q + 1] / 255, pix.data[q + 2] / 255, T.SRGBColorSpace).toArray(a, i * 3); }
      } else for (let i = 0; i < n; i++) o.material.color.toArray(a, i * 3);
      if (/^tree/.test(f)) { const h = {}; for (let i = 0; i < n; i++) { c.fromArray(a, i * 3).getHSL(h); if (h.h > .3) c.setHSL(/pine/.test(f) ? .36 : .29, .58, h.l * .74).toArray(a, i * 3); } }
      g.setAttribute('color', new T.BufferAttribute(a, 3)); bucati.push(g); });
    M[f] = uneste(bucati);
  }));
  const R = Math.PI / 2, casa = (et, acoperis) => { const l = []; for (let e = 0; e < et; e++) for (let k = 0; k < 4; k++) l.push(pune(M[e === 0 && k === 3 ? 'wall-door' : (k + e) % 2 ? 'wall-window-shutters' : 'wall-window-glass'], 0, e, 0, 1, k * R)); l.push(pune(M[acoperis], 0, et)); return uneste(l); };
  M.casa1 = casa(1, 'roof-high-gable'); M.casa2 = casa(2, 'roof-gable'); M.casa3 = casa(2, 'roof-high-point');
  return M;
}

// ---------- clădirile-simbol, cam 3 unități înălțime ----------
const SIMBOL = {
  Mitte: () => [cil('#c9ced6', .1, .34, 3.7, .2, 0, -.5), sfera('#dfe6ee', .46, .2, 3.75, -.5), cil('#8e98a6', .47, .47, .12, .2, 3.68, -.5, 20), cil('#e2322f', .05, .07, .7, .2, 4.2, -.5), cil('#f4f1ea', .045, .05, .6, .2, 4.9, -.5),
    ...[-.95, -.57, -.19, .19, .57, .95].map(x => cil('#e9d3a0', .09, .1, .85, x - .2, .1, 1.25, 8)), cutie('#d9bf86', 2.3, .1, .6, -.2, 0, 1.25), cutie('#e9d3a0', 2.3, .28, .55, -.2, .95, 1.25), cutie('#d9bf86', 1.3, .16, .45, -.2, 1.23, 1.25), cutie('#4fa38a', .5, .24, .2, -.2, 1.39, 1.25)],
  'Friedrichshain-Kreuzberg': () => [...[-.75, .75].flatMap(x => [cutie('#b4533a', .5, 1.5, .5, x), cutie('#8f3d2b', .6, .14, .6, x, 1.5), con('#6b7686', .42, .8, x, 1.64, 0, 4, Math.PI / 4)]), cutie('#c4634a', 3, .3, .42, 0, .55), ...[-1.2, -.32, .32, 1.2].map(x => cutie('#8f3d2b', .16, .55, .4, x)), cutie('#f7c600', .95, .24, .26, 0, .86), cutie('#26303f', .8, .1, .28, 0, .95)],
  'Charlottenburg-Wilmersdorf': () => [cutie('#f2dfa9', 3, .8, .8), cutie('#e4c983', .9, 1, 1), cutie('#7b8794', 3.06, .16, .86, 0, .8), cil('#f2dfa9', .36, .4, .7, 0, 1, 0), sfera('#4fa38a', .42, 0, 1.75, 0), cil('#f2dfa9', .13, .13, .25, 0, 2.1, 0), con('#f7c600', .1, .4, 0, 2.35, 0), ...[-1.2, -.85, -.6, .6, .85, 1.2].map(x => cutie('#5b7ea6', .16, .36, .05, x, .2, .4))],
  Spandau: () => [cil('#b4533a', .62, .7, 1.7, -.8), ...[0, 1, 2, 3, 4, 5].map(i => cutie('#b4533a', .24, .24, .24, -.8 + .52 * Math.cos(i * 1.047), 1.7, .52 * Math.sin(i * 1.047), -i * 1.047)), cutie('#c98a5b', 2, .7, .4, .5), ...[-.2, .2, .6, 1, 1.4].map(x => cutie('#c98a5b', .2, .18, .4, x, .7)), cil('#c98a5b', .4, .46, 1, 1.55), con('#6b7686', .5, .5, 1.55, 1, 0)],
  'Steglitz-Zehlendorf': () => [cutie('#e8efe9', 2.6, .2, 1.3), pune(vopseste(new T.SphereGeometry(.85, 12, 6, 0, 6.283, 0, 1.571), '#a5dfe3'), 0, .2), ...[-1, 1].map(s => pune(vopseste(new T.SphereGeometry(.45, 10, 5, 0, 6.283, 0, 1.571), '#bdeaea'), s * .95, .2)), cil('#f4f1ea', .16, .16, .3, 0, 1.02), con('#4fa38a', .2, .3, 0, 1.32, 0), cutie('#f4f1ea', .4, .5, .2, 0, .1, .8)],
  'Tempelhof-Schöneberg': () => [cutie('#8a93a0', 3.4, .05, .7, 0, 0, .5), ...[-1.3, -.8, -.3, .2, .7, 1.2].map(x => cutie('#fff', .28, .07, .07, x, 0, .5)), cutie('#d8c9a8', 2.4, .6, .5, 0, 0, -.6), cutie('#d8c9a8', .5, 1, .55, 0, 0, -.6),
    pune(uneste([pune(vopseste(new T.CapsuleGeometry(.17, 1, 4, 10), '#f4f1ea'), 0, 0, 0, 1, 0, 0, Math.PI / 2), cutie('#2f7de1', .3, .05, 1.7, 0, -.05), cutie('#2f7de1', .2, .4, .05, .55, .1), cutie('#2f7de1', .2, .05, .6, .58, .05)]), .1, .75, .5, 1, .25, 0, -.16)],
  Neukölln: () => [cil('#f4ead2', .42, .66, 1.5, 0, 0, 0, 8), cil('#7a4b2a', .72, .72, .08, 0, .55, 0, 8), con('#7a4b2a', .52, .5, 0, 1.5, 0, 8), cutie('#5b361d', .26, .45, .1, 0, 0, .62)],
  'Treptow-Köpenick': () => [cil('#6cc4e6', 1.25, 1.25, .06, 0, 0, 0, 24), ...[0, 1, 2].map(i => { const om = uneste([cutie('#c3ccd6', .2, .95, .09, -.17, 0, 0, 0, 0, .12), cutie('#c3ccd6', .2, .95, .09, .17, 0, 0, 0, 0, -.12), cutie('#d8dfe7', .56, .85, .1, 0, .9), cutie('#c3ccd6', .15, .8, .08, .4, 1.1, 0, 0, 0, -.7), cutie('#c3ccd6', .15, .8, .08, -.4, 1.1, 0, 0, 0, .7), sfera('#d8dfe7', .19, 0, 1.98, 0)]); return pune(om, .42 * Math.sin(i * 2.094), .05, .42 * Math.cos(i * 2.094), .95, i * 2.094); })],
  'Marzahn-Hellersdorf': () => [[-.95, 2.2, '#f0a35e'], [.1, 2.9, '#7ab8d9'], [1.1, 1.8, '#e6d17a']].flatMap(([x, h, c], i) => [cutie('#eceae4', .75, h, .75, x, 0, i % 2 ? -.3 : .2), cutie(c, .2, h + .1, .8, x, 0, i % 2 ? -.3 : .2), ...Array.from({ length: Math.floor(h / .4) }, (_, k) => cutie('#53718c', .8, .16, .6, x, .2 + k * .4, i % 2 ? -.3 : .2))]),
  Lichtenberg: () => [sfera('#9aa5b5', .78, 0, 1.15, 0, [1.25, 1, .95]), ...[[-.5, .38], [.5, .38], [-.5, -.38], [.5, -.38]].map(([x, z]) => cil('#8a95a6', .2, .22, .8, x, 0, z)), sfera('#9aa5b5', .5, 1.05, 1.5, 0), ...[-1, 1].map(s => sfera('#c9a9b0', .42, .92, 1.52, s * .48, [.9, 1, .22])), cil('#9aa5b5', .13, .16, .75, 1.5, .75, 0), cil('#9aa5b5', .1, .12, .4, 1.62, .5, 0), ...[-1, 1].map(s => con('#fff', .06, .4, 1.42, 1, s * .24)), ...[-1, 1].map(s => sfera(CERNEALA, .06, 1.43, 1.66, s * .24)), con('#e2322f', .28, .5, 1, 1.95, 0), sfera('#f7c600', .1, 1, 2.48, 0)],
  Pankow: () => [cil('#c98a5b', .72, .78, 1.7, 0, 0, 0, 16), cil('#a8663d', .84, .84, .2, 0, 1.7, 0, 16), cil('#c98a5b', .78, .78, .55, 0, 1.9, 0, 16), con('#5d6b7a', .95, .75, 0, 2.45, 0, 16), ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => cutie('#fbe3a6', .18, .3, .1, .75 * Math.cos(i * .785), .75, .75 * Math.sin(i * .785), 1.571 - i * .785)), cutie('#5b361d', .3, .45, .1, 0, 0, .76)],
  Reinickendorf: () => [cutie('#a5452f', 1.15, 1.7, 1.15), cutie('#8f3d2b', 1.25, .12, 1.25, 0, 1.7), cutie('#a5452f', .9, .8, .9, 0, 1.8), cutie('#8f3d2b', 1, .1, 1, 0, 2.6), cutie('#a5452f', .62, .5, .62, 0, 2.7), con('#4fa38a', .5, .5, 0, 3.2, 0, 4, .785), ...[0, 1, 2, 3].flatMap(k => [-.3, 0, .3].map(x => cutie('#fbe3a6', .15, .24, .06, x, .3 + k * .36, .58)))],
};

const cetate = (tur, c) => { // 3 turnuri; cele pierdute rămân moloz
  const p = '#e9e2d2', l = [cutie(p, 1.9, .55, 1.1), cutie(c, .5, .42, .1, 0, 0, .54), ...[-.6, -.2, .2, .6].map(x => cutie(p, .2, .18, .2, x, .55, .45))];
  [[-.95, .15, 1.5], [.95, .15, 1.5], [0, -.35, 2.2]].forEach(([x, z, h], i) => {
    if (i >= TOT - tur) l.push(cil(p, .36, .4, h, x, 0, z, 10), cil('#cfc6b2', .44, .44, .14, x, h, z, 10), con(c, .5, .75, x, h + .14, z, 10), cil(CERNEALA, .02, .02, .45, x, h + .8, z, 5), cutie(c, .32, .18, .03, x + .17, h + 1.05, z));
    else l.push(cil('#a39b8a', .3, .42, .4, x, 0, z, 7), ...[0, 1, 2].map(k => sfera('#8b8474', .15, x + .42 * Math.cos(k * 2), .1, z + .42 * Math.sin(k * 2) + .2)));
  });
  return uneste(l);
}, TOT = 3;

const inauntru = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
const segD = (x, y, [a, b], [c, d]) => { const t = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1))); return Math.hypot(x - a - t * (c - a), y - b - t * (d - b)); };
const zar = s => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
const forma = P => { const s = new T.Shape(); P.forEach(([x, z], i) => i ? s.lineTo(x, -z) : s.moveTo(x, -z)); return s; };
/** corp plat de înălțime h; teșitura rămâne pornită și la 0, altfel three r175 nu mai desenează capacele */
const extrude = (P, h, b = 0) => new T.ExtrudeGeometry(forma(P), { depth: h, bevelSize: b, bevelThickness: b, bevelSegments: b ? 2 : 1 }).rotateX(-Math.PI / 2);
/** panglică de lățime w de-a lungul unei linii (w poate fi negativ = spre cealaltă parte), la înălțimea y */
const panglica = (P, w1, w2, y, inchis) => { const n = P.length, v = [], id = [];
  for (let i = 0; i < n; i++) { const a = P[inchis ? (i + n - 1) % n : Math.max(0, i - 1)], b = P[i], c = P[inchis ? (i + 1) % n : Math.min(n - 1, i + 1)];
    let n1 = [b[1] - a[1], a[0] - b[0]], n2 = [c[1] - b[1], b[0] - c[0]]; const l1 = Math.hypot(...n1), l2 = Math.hypot(...n2); n1 = l1 ? n1.map(q => q / l1) : n2.map(q => q / l2); n2 = l2 ? n2.map(q => q / l2) : n1;
    let m = [n1[0] + n2[0], n1[1] + n2[1]]; const l = Math.hypot(...m) || 1; m = m.map(q => q / l); const k = Math.min(2, 1 / Math.max(.3, m[0] * n1[0] + m[1] * n1[1]));
    v.push(b[0] + m[0] * w1 * k, y, b[1] + m[1] * w1 * k, b[0] + m[0] * w2 * k, y, b[1] + m[1] * w2 * k); }
  for (let i = 0; i < (inchis ? n : n - 1); i++) { const a = i * 2, b = ((i + 1) % n) * 2; id.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); g.setIndex(id); g.computeVertexNormals(); return g; };
const pictura = () => { const c = document.createElement('canvas'), x = c.getContext('2d'), r = zar(7); c.width = c.height = 256; x.fillStyle = '#f4f4f4'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 260; i++) { const px = r() * 256, py = r() * 256, s = 5 + r() * 26; x.fillStyle = r() < .5 ? `rgba(255,255,255,${.12 + r() * .2})` : `rgba(120,130,90,${.03 + r() * .06})`; for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) { x.beginPath(); x.ellipse(px + dx, py + dy, s, s * .45, .5, 0, 7); x.fill(); } }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(.11, .11); t.colorSpace = T.SRGBColorSpace; return t; };

export async function creeazaHarta(canvas, etichete, geo, laApasare) {
  const M = await incarcaModele(), B = geo.bezirke;
  const ren = new T.WebGLRenderer({ canvas, antialias: true, alpha: true });
  ren.shadowMap.enabled = true; ren.shadowMap.type = T.PCFSoftShadowMap; ren.shadowMap.autoUpdate = false;
  const sc = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, 1, 400), ctl = new OrbitControls(cam, canvas);
  Object.assign(ctl, { enableDamping: true, screenSpacePanning: false, minDistance: 22, maxDistance: 150, minPolarAngle: .25, maxPolarAngle: 1.2, minAzimuthAngle: -.8, maxAzimuthAngle: .8 });
  sc.add(new T.HemisphereLight('#eaf6ff', '#8f7f9c', 1.55));
  const soare = new T.DirectionalLight('#fff1d6', 2.5); soare.position.set(-26, 44, 22); soare.castShadow = true; soare.shadow.mapSize.set(2048, 2048); Object.assign(soare.shadow.camera, { left: -32, right: 32, top: 30, bottom: -30, near: 5, far: 110 }); soare.shadow.bias = -.0012; soare.shadow.normalBias = .05; sc.add(soare);
  const tex = pictura();

  // insula: forma urmează conturul Berlinului
  const toate = B.flatMap(b => b.contur), raza = Array.from({ length: 90 }, (_, i) => { const a = i / 90 * Math.PI * 2; return Math.max(...toate.map(([x, z]) => x * Math.cos(a) + z * Math.sin(a) > 0 && Math.abs(-x * Math.sin(a) + z * Math.cos(a)) < 4 ? Math.hypot(x, z) : 0), 14); });
  const neted = raza.map((_, i) => [-3, -2, -1, 0, 1, 2, 3].reduce((s, k) => s + raza[(i + k + 90) % 90], 0) / 7), r0 = zar(3);
  const inel = (k, plus, zg) => neted.map((r, i) => { const a = i / 90 * Math.PI * 2, q = r * k + plus + (r0() - .5) * zg; return [q * Math.cos(a), q * Math.sin(a)]; });
  const strat = (P, y, h, c, bev = 0) => { const g = extrude(P, h, bev); g.translate(0, y, 0); const m = new T.Mesh(g, new T.MeshToonMaterial({ color: c, gradientMap: trepte, map: tex })); m.receiveShadow = true; sc.add(m); return m; };
  const mal = inel(1, 2.3, .4); strat(mal, -.9, .7, '#c9e08c', .2); sc.add(new T.Mesh(contur(strat(mal, -1, .4, '#c9e08c', .3).geometry, .12), matContur));
  strat(inel(1, 1.8, .6), -2.6, 1.7, '#c98f5a'); strat(inel(.88, 1.5, 1.6), -4.8, 2.3, '#a86f47'); strat(inel(.62, 1, 2.2), -7.6, 2.9, '#875640'); strat(inel(.3, .6, 2), -10.4, 2.9, '#6b4238');

  // apele
  const mApa = new T.MeshBasicMaterial({ color: '#58bfe8', polygonOffset: true, polygonOffsetFactor: -2 }), mMal = new T.MeshBasicMaterial({ color: '#f1e2b0', polygonOffset: true, polygonOffsetFactor: -1 });
  const apaRau = geo.rauri.map(r => new T.CatmullRomCurve3(r.p.map(([x, z]) => new T.Vector3(x, 0, z))).getPoints(90).map(p => [p.x, p.z]));
  const lac = l => Array.from({ length: 32 }, (_, i) => { const a = i / 32 * 6.2832, x = l.r[0] * Math.cos(a) * (1 + .09 * Math.sin(3 * a)), z = l.r[1] * Math.sin(a) * (1 + .08 * Math.cos(2 * a)); return [l.p[0] + x * Math.cos(l.r[2]) + z * Math.sin(l.r[2]), l.p[1] - x * Math.sin(l.r[2]) + z * Math.cos(l.r[2])]; });
  const ape = new T.Group(); const plat = (P, y) => { const g = new T.ShapeGeometry(forma(P)); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; };
  apaRau.forEach((p, i) => { const w = geo.rauri[i].w / 2; ape.add(new T.Mesh(panglica(p, -w - .13, w + .13, SUS + .03), mMal), new T.Mesh(panglica(p, -w, w, SUS + .045), mApa)); });
  geo.lacuri.forEach(l => { const m = { ...l, r: [l.r[0] + .15, l.r[1] + .15, l.r[2]] }; ape.add(new T.Mesh(plat(lac(m), SUS + .032), mMal), new T.Mesh(plat(lac(l), SUS + .05), mApa)); });
  mApa.side = mMal.side = T.DoubleSide; sc.add(ape);
  const uscat = (x, z, d) => apaRau.every((p, i) => p.every((q, k) => !k || segD(x, z, p[k - 1], q) > geo.rauri[i].w / 2 + d)) && geo.lacuri.every(l => Math.hypot(x - l.p[0], z - l.p[1]) > l.r[0] + d);

  // Bezirkele
  const LOC = B.map(b => { // locul simbolului și al cetății: două puncte uscate, cât mai departe între ele și de margini
    const c = [], P = b.contur; for (let x = -24; x < 24; x += .5) for (let z = -20; z < 20; z += .5) if (Math.hypot(x - b.centru[0], z - b.centru[1]) < 6.5 && inauntru(x, z, P)) { const d = Math.min(...P.map((q, k) => segD(x, z, q, P[(k + 1) % P.length]))); if (d > .9) c.push([x, z, d, uscat(x, z, .8)]); }
    let best = [-1]; for (const p of c) for (const q of c) { if (q[0] - p[0] < .5 && Math.abs(q[1] - p[1]) < 2) continue; const s = Math.min(Math.hypot(p[0] - q[0], p[1] - q[1]), 4.2) * .8 + Math.min(p[2], 1.9) + Math.min(q[2], 1.9) + (p[3] ? 1.2 : 0) + (q[3] ? 1.2 : 0); if (s > best[0]) best = [s, p, q]; }
    return { simbol: best[1], baza: best[2] };
  });
  const COPACI = ['tree_oak', 'tree_default', 'tree_fat', 'tree_detailed', 'tree_pineRoundA', 'tree_pineRoundC'];
  const zone = B.map((b, i) => {
    const g = new T.Group(), ge = extrude(b.contur, SUS + .4); ge.translate(0, -.4, 0);
    const sus = new T.MeshToonMaterial({ color: NEUTRU, gradientMap: trepte, map: tex }), lat = new T.MeshToonMaterial({ color: '#7d9c55', gradientMap: trepte }), corp = new T.Mesh(ge, [sus, lat]); corp.receiveShadow = corp.castShadow = true; corp.userData.i = i;
    const semn = b.contur.reduce((s, q, k) => { const w = b.contur[(k + 1) % b.contur.length]; return s + q[0] * w[1] - w[0] * q[1]; }, 0) > 0 ? -1 : 1;
    const lin = new T.Mesh(panglica(b.contur, 0, semn * .13, SUS + .06, true), new T.MeshBasicMaterial({ color: CERNEALA, side: T.DoubleSide }));
    const r = zar(i * 97 + 11), l = [], centru = ['Mitte', 'Friedrichshain-Kreuzberg', 'Neukölln', 'Tempelhof-Schöneberg', 'Charlottenburg-Wilmersdorf', 'Lichtenberg'].includes(b.nume), pusi = [];
    const { simbol: s, baza } = LOC[i], xs = b.contur.map(q => q[0]), zs = b.contur.map(q => q[1]), x0 = Math.min(...xs), z0 = Math.min(...zs), dx = Math.max(...xs) - x0, dz = Math.max(...zs) - z0;
    l.push(...SIMBOL[b.nume]().map(q => pune(q, s[0], SUS, s[1], .82)));
    for (let k = 0; k < 420 && pusi.length < dx * dz * .3; k++) { const x = x0 + r() * dx, z = z0 + r() * dz, casa = r() < (centru ? .5 : .2), d = casa ? .95 : .62;
      if (!inauntru(x, z, b.contur) || b.contur.some((q, n) => segD(x, z, q, b.contur[(n + 1) % b.contur.length]) < d * .7) || !uscat(x, z, d * .6) || Math.hypot(x - s[0], z - s[1]) < 1.7 || Math.hypot(x - baza[0], z - baza[1] + .3) < 1.9 || pusi.some(q => Math.hypot(q[0] - x, q[1] - z) < q[2] + d * .55)) continue;
      pusi.push([x, z, d * .55]); const f = casa ? ['casa1', 'casa2', 'casa3'][r() * 3 | 0] : COPACI[r() * COPACI.length | 0];
      l.push(pune(M[f], x, SUS, z, casa ? .62 + r() * .1 : 1 + r() * .4, casa ? (r() * 4 | 0) * 1.571 + .2 : r() * 6)); }
    const ob = obiect(uneste(l)); g.add(corp, lin, ob); sc.add(g);
    if (b.nume === 'Neukölln') { const pal = obiect(pune(M.windmill, 0, 0, 0, .62, -Math.PI / 2), .02); pal.position.set(s[0], SUS + 1.4, s[1] + .55); g.add(pal); g.userData.pale = pal; }
    const et = document.createElement('div'); et.className = 'eticheta'; et.innerHTML = '<b></b><i></i>'; et.firstChild.textContent = b.nume.split('-')[0].replace('Friedrichshain', 'Kreuzberg'); etichete.append(et);
    return { g, sus, lat, et, corp, baza, cetate: null, steag: null, cheie: '', y: 0, culoare: new T.Color(NEUTRU) };
  });
  // bărcuțe pe apă
  const barci = [[1, .35], [1, .72], [0, .2]].map(([k, t]) => { const b = obiect(pune(M.canoe, 0, 0, 0, 1.1), .03); b.userData = { k, t }; sc.add(b); return b; });
  // copaci pe marginea insulei
  { const r = zar(5), l = []; for (let k = 0; k < 900 && l.length < 90; k++) { const a = r() * 6.283, q = neted[a / 6.2832 * 90 | 0] + 1.8 - r() * 7, x = q * Math.cos(a), z = q * Math.sin(a); if (B.some(b => inauntru(x, z, b.contur) || b.contur.some((p, n) => segD(x, z, p, b.contur[(n + 1) % b.contur.length]) < .6))) continue; l.push(pune(M[['tree_pineRoundA', 'tree_pineRoundC', 'tree_oak'][r() * 3 | 0]], x, 0, z, .9 + r() * .5, r() * 6)); } sc.add(obiect(uneste(l))); }
  // nori
  const nori = Array.from({ length: 9 }, (_, i) => { const r = zar(i + 20), l = [[0, 0, 0, 1.6], [1.6, -.2, .2, 1.15], [-1.6, -.25, 0, 1.2], [.6, .6, -.2, 1.1], [-2.7, -.5, .1, .7], [2.7, -.45, 0, .75]].map(([x, y, z, s]) => sfera('#ffffff', s, x, y, z)); const n = obiect(uneste(l), .07); n.children[0].castShadow = false; const a = i / 9 * 6.283; n.position.set(Math.cos(a) * (31 + r() * 9), -7 - r() * 8, Math.sin(a) * (24 + r() * 8)); n.scale.setScalar(1 + r() * .9); sc.add(n); return n; });

  // personajele: panouri 2D cu fața la cameră
  const tx = new Map(), textura = (ch, fata) => { const k = ch + fata; if (!tx.has(k)) { const t = new T.CanvasTexture(desen(ch, { fata, scara: .5 })); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; tx.set(k, t); } return tx.get(k); };
  const eroi = [0, 1, 2, 3].map(() => { const s = new T.Sprite(new T.SpriteMaterial({ transparent: true, depthTest: false, alphaTest: .02 })); s.center.set(.5, .03); s.scale.set(2.35, 4.3, 1); s.visible = false; s.renderOrder = 5; s.userData = { tinta: new T.Vector3(), gata: false }; sc.add(s); return s; });
  const umbraP = eroi.map(() => { const m = new T.Mesh(new T.CircleGeometry(.62, 20).rotateX(-1.5708), new T.MeshBasicMaterial({ color: CERNEALA, transparent: true, opacity: .32, depthTest: false })); m.renderOrder = 4; m.visible = false; sc.add(m); return m; });

  let St = null, optiuni = new Set(), marja = [0, 0], W = 0, H = 0, zbor = null, t0 = performance.now(), acasa = { p: new T.Vector3(0, 60, 40), t: new T.Vector3() }, umbre = 2;
  const actualizeaza = S => { St = S; umbre = 2;
    zone.forEach((z, i) => { const t = S.ter[i], p = S.j[t.o], c = p ? CULORI[t.o] : NEUTRU; z.culoare.set(c); if (p) z.culoare.lerp(new T.Color('#ffffff'), .12); z.lat.color.set(p ? c : '#7d9c55').multiplyScalar(p ? .55 : 1);
      z.et.lastChild.textContent = p ? t.v : ''; z.et.style.setProperty('--c', p ? c : '#fff6e6'); z.et.classList.toggle('are', !!p); z.et.classList.toggle('tinta', S.duel?.t === i);
      const e = t.b >= 0, cheie = e ? `c${t.b}${S.j[t.b].tur}` : p ? 's' + t.o : ''; if (cheie === z.cheie) return; z.cheie = cheie;
      if (z.extra) { z.g.remove(z.extra); z.extra.children.forEach(m => m.geometry.dispose()); z.extra = null; }
      if (cheie) { z.extra = obiect(pune(e ? cetate(S.j[t.b].tur, c) : uneste([cil('#5b361d', .06, .07, 2.3, 0, 0, 0, 8), sfera('#f7c600', .12, 0, 2.35, 0), cutie(c, 1.1, .68, .07, .58, 1.55, 0, -.15), cil('#e9e2d2', .3, .4, .18)]), z.baza[0], SUS, z.baza[1], e ? .95 : 1)); z.salt = performance.now(); z.g.add(z.extra); }
    });
    eroi.forEach((s, i) => { const p = S.j[i], b = S.ter.findIndex(t => t.b === i), pe = umbraP[i]; s.visible = pe.visible = !!p && b >= 0 && S.faza !== 'lobby'; if (!s.visible) { s.userData.gata = false; return; }
      let [x, z] = zone[b].baza, f = 'normal'; z += 1.15;
      if (S.duel && ['duel', 'duelr', 'dnum', 'dnumr', 'rez'].includes(S.faza)) { const c = zone[S.duel.t].baza; if (i === S.duel.a) { x = c[0] - 1.5; z = c[1] + 1.2; f = 'lupta'; } if (i === S.duel.d) { x = c[0] + 1.5; z = c[1] + 1.2; f = 'soc'; }
        if (S.faza === 'rez') { const castiga = ['cucerit', 'turn', 'cetate'].includes(S.rez.tip); if (i === S.duel.a) f = castiga ? 'vesel' : 'trist'; if (i === S.duel.d) f = castiga ? 'trist' : 'vesel'; } }
      s.material.map = textura(p.ch, f); s.material.opacity = p.bot || p.on ? 1 : .45; s.userData.tinta.set(x, SUS, z); if (!s.userData.gata) { s.position.copy(s.userData.tinta); s.userData.gata = true; } });
  };
  const seteazaOptiuni = l => { optiuni = new Set(l); zone.forEach((z, i) => z.et.classList.toggle('opt', optiuni.has(i))); };

  const incadreaza = () => { // vedere în care tot Berlinul încape între bara de sus și cea de jos
    const w = canvas.clientWidth, h = canvas.clientHeight; if (!w || !h) return; W = w; H = h; ren.setPixelRatio(Math.min(devicePixelRatio, 1.75)); ren.setSize(w, h, false);
    const [a, b] = marja, util = Math.max(160, h - a - b); cam.aspect = w / h; cam.setViewOffset(w, h, 0, (b - a) / 2, w, h);
    const inalt = w / util, elev = inalt < .8 ? 1.12 : .92, dir = new T.Vector3(0, Math.sin(elev), Math.cos(elev)), v = new T.Vector3(), tinta = new T.Vector3(0, SUS, .6), m = cam.clone(); m.clearViewOffset();
    let lo = 15, hi = 260; for (let k = 0; k < 24; k++) { const d = (lo + hi) / 2; m.position.copy(dir).multiplyScalar(d).add(tinta); m.lookAt(tinta); m.updateMatrixWorld(); m.updateProjectionMatrix(); const ok = toate.every(([x, z]) => { v.set(x, SUS + 1.2, z).project(m); return Math.abs(v.x) < .97 && Math.abs(v.y) * h < util * .96; }); ok ? hi = d : lo = d; }
    acasa = { p: dir.multiplyScalar(hi).add(tinta), t: tinta }; ctl.maxDistance = hi * 1.25; zboara(); };
  const zboara = (i = -1, apropiere = .62) => { const t = i < 0 ? acasa.t.clone() : new T.Vector3(zone[i].baza[0], SUS, zone[i].baza[1]).lerp(acasa.t, .25), p = i < 0 ? acasa.p.clone() : t.clone().add(acasa.p.clone().sub(acasa.t).multiplyScalar(apropiere)); zbor = { p0: cam.position.clone(), t0: ctl.target.clone(), p, t, s: performance.now(), d: LINISTIT ? 1 : 900 }; };
  ctl.addEventListener('start', () => { zbor = null; });

  // apăsarea pe un Bezirk (nu și glisarea)
  const raza2 = new T.Raycaster(), m2 = new T.Vector2(); let jos = null;
  const la = e => { const r = canvas.getBoundingClientRect(); m2.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); raza2.setFromCamera(m2, cam); return raza2.intersectObjects(zone.map(z => z.corp))[0]?.object.userData.i ?? -1; };
  canvas.addEventListener('pointerdown', e => { jos = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', e => { if (jos && Math.hypot(e.clientX - jos[0], e.clientY - jos[1]) < 9) { const i = la(e); if (optiuni.has(i)) laApasare(i); } jos = null; });
  let sub = -1; canvas.addEventListener('pointermove', e => { if (e.pointerType !== 'mouse') return; sub = la(e); canvas.style.cursor = optiuni.has(sub) ? 'pointer' : 'grab'; });

  const v = new T.Vector3(), alb = new T.Color('#ffffff');
  const cadru = t => {
    requestAnimationFrame(cadru); if (document.hidden) return; const dt = Math.min(.05, (t - t0) / 1000); t0 = t;
    if (canvas.clientWidth !== W || canvas.clientHeight !== H) incadreaza();
    if (zbor) { const k = Math.min(1, (t - zbor.s) / zbor.d), e = 1 - (1 - k) ** 3; cam.position.lerpVectors(zbor.p0, zbor.p, e); ctl.target.lerpVectors(zbor.t0, zbor.t, e); if (k === 1) zbor = null; }
    ctl.target.clamp(new T.Vector3(-18, 0, -15), new T.Vector3(18, 3, 15)); ctl.update();
    const puls = LINISTIT ? .5 : .5 + .5 * Math.sin(t / 260); let misca = false;
    zone.forEach((z, i) => { const o = optiuni.has(i), tinta = o ? (sub === i ? .8 : .45) : St?.duel?.t === i ? .45 : 0; if (Math.abs(z.y - tinta) > .004) { z.y += (tinta - z.y) * Math.min(1, dt * 9); misca = true; } z.g.position.y = z.y;
      z.sus.color.lerp(z.culoare, Math.min(1, dt * 7)); z.sus.emissive.copy(alb).multiplyScalar(o ? .06 + .2 * puls : 0);
      if (z.extra && z.salt) { const k = Math.min(1, (t - z.salt) / 500); if (k < 1 && !LINISTIT) { z.extra.scale.y = 1 + Math.sin(k * 9) * (1 - k) * .35; misca = true; } else { z.extra.scale.y = 1; z.salt = 0; } }
      if (z.g.userData.pale && !LINISTIT) z.g.userData.pale.rotation.z = t / 1400;
      v.set(z.baza[0], SUS + z.y + .1, z.baza[1] + (St?.ter[i].b >= 0 ? 1.7 : .9)).project(cam); z.et.style.transform = `translate(-50%,0) translate(${(v.x + 1) / 2 * W}px,${(1 - v.y) / 2 * H}px)`; });
    ape.position.y = 0; ape.visible = true;
    eroi.forEach((s, i) => { if (!s.visible) return; const q = s.userData, d = Math.hypot(q.tinta.x - s.position.x, q.tinta.z - s.position.z), pas = Math.min(d, dt * (LINISTIT ? 999 : 7 + d * 2)); if (d > .01) { s.position.x += (q.tinta.x - s.position.x) / d * pas; s.position.z += (q.tinta.z - s.position.z) / d * pas; }
      const rit = LINISTIT ? 0 : d > .1 ? Math.abs(Math.sin(t / 90)) * .7 : 0; s.position.y = SUS + .05 + rit + (St?.duel ? .4 : 0); s.scale.y = 4.3 * (LINISTIT || d > .1 ? 1 : 1 + .018 * Math.sin(t / 320 + i * 2)); umbraP[i].position.set(s.position.x, SUS + .08, s.position.z); });
    if (!LINISTIT) { nori.forEach((n, i) => { n.position.x += dt * (.25 + i % 3 * .12); if (n.position.x > 44) n.position.x = -44; });
      barci.forEach(b => { b.userData.t = (b.userData.t + dt * .006) % 1; const P = apaRau[b.userData.k], f = b.userData.t * (P.length - 1), k = f | 0, a = P[k], c = P[k + 1]; b.position.set(a[0] + (c[0] - a[0]) * (f - k), SUS + .06, a[1] + (c[1] - a[1]) * (f - k)); b.rotation.y = Math.atan2(c[0] - a[0], c[1] - a[1]); }); }
    if (misca) umbre = 2; if (umbre > 0) { ren.shadowMap.needsUpdate = true; umbre--; }
    ren.render(sc, cam);
  };
  requestAnimationFrame(cadru);
  return { actualizeaza, seteazaOptiuni, zboara, marja: (a, b) => { if (marja[0] === a && marja[1] === b) return; marja = [a, b]; incadreaza(); } };
}
