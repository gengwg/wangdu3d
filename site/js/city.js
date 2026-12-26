import * as THREE from 'three';
import { Builder, ribbon, SegGrid, Path, pip, rng, clamp } from './util.js';
import * as T from './tex.js';

const WIDTH = { trunk: 22, primary: 19, secondary: 17, tertiary: 13, trunk_link: 8, secondary_link: 8, tertiary_link: 8, unclassified: 6, service: 4.6, pedestrian: 6, footway: 2, path: 1.8, track: 3 };
const MAJOR = new Set(['trunk', 'primary', 'secondary', 'tertiary']);
export const RAILH = 5.2, HSRH = 7.5;
const CH = 800;

export function sliceP(P, s0, s1) {
  const a = P.at(s0, {}), b = P.at(s1, {}), out = [a.x, a.z];
  for (let i = 0; i < P.s.length; i++) if (P.s[i] > s0 + .05 && P.s[i] < s1 - .05) out.push(P.p[i * 2], P.p[i * 2 + 1]);
  out.push(b.x, b.z); return out;
}

export async function buildCity(scene, data, step) {
  const M = a => a.map(v => v / 10);
  const city = { night: [], places: data.places.map(p => [p[0], p[1] / 10, p[2] / 10]) };

  // ---------- flat layers: painter's order, so coplanar polygons never z-fight
  let order = -100;
  const layer = (b, mat, far) => {
    if (!b.count) return null;
    mat.vertexColors = true; mat.depthTest = false; mat.depthWrite = false;
    const m = new THREE.Mesh(b.build(), mat); m.renderOrder = order++; m.receiveShadow = true; m.frustumCulled = false; scene.add(m); return m;
  };
  const std = (map, rough = .95, extra = {}) => new THREE.MeshStandardMaterial({ map, roughness: rough, metalness: 0, ...extra });
  const tFarm = T.field('farm'), tEarth = T.field('earth'), tGrass = T.field('grass'), tPep = T.field('pepper'), tYard = T.field('yard'), tAsph = T.asphalt(), tPave = T.paving(), tConc = T.concrete();
  {
    const b = new Builder(), R = 9000;
    b.poly([-R, -R, R, -R, R, R, -R, R], 0, 14);
    const m = layer(b, std(tFarm)); m.material.depthWrite = true; m.material.depthTest = true; city.ground = m;
  }
  { // built-up ground wherever buildings cluster, so town lots are bare earth and not crops
    const C = 20, n = new Map(), b = new Builder(); for (const d of data.blds) { const i = Math.floor(d[3] / 10 / C), j = Math.floor(d[4] / 10 / C); for (let a = -2; a <= 2; a++) for (let c = -2; c <= 2; c++) { const k = (i + a) + ',' + (j + c); n.set(k, (n.get(k) || 0) + 1); } }
    const fill = new Set(n.keys()); for (const k of n.keys()) { const [i, j] = k.split(',').map(Number); for (const [a, c] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let q = 1; q < 5; q++) if (n.has((i + a * q) + ',' + (j + c * q))) for (let w = 1; w < q; w++) fill.add((i + a * w) + ',' + (j + c * w)); }
    for (const k of fill) { const [i, j] = k.split(',').map(Number); b.poly([i * C, j * C, (i + 1) * C, j * C, (i + 1) * C, (j + 1) * C, i * C, (j + 1) * C], 0, 10, 0xe9e2d6); }
    layer(b, std(tYard));
  }
  const Z = Object.groupBy(data.zones.map(z => ({ ...z, p: M(z.p) })), z => z.k); city.zones = Z;
  const r0 = rng(4);
  const zl = (ks, map, s, cols, mat = {}) => { const b = new Builder(); for (const k of ks) for (const z of Z[k] || []) b.poly(z.p, 0, s, cols[r0() * cols.length | 0]); return layer(b, std(map, .95, mat)); };
  { // farmland patchwork, some plots in pepper
    const a = new Builder(), p = new Builder(); for (const z of Z.farm || []) r0() < .3 ? p.poly(z.p, 0, 9) : a.poly(z.p, 0, 12, [0xffffff, 0xe8f0c8, 0xd6e6b4, 0xf4e6bc][r0() * 4 | 0]);
    layer(a, std(tFarm)); layer(p, std(tPep));
  }
  zl(['res', 'com', 'ind', 'cons', 'school', 'civic', 'parking'], tYard, 10, [0xf4efe6, 0xe6dfd2, 0xdcd6ca]);
  zl(['wood', 'orchard', 'grass', 'park'], tGrass, 9, [0xffffff, 0xe6f0d0]);
  { const b = new Builder(), c = new Builder(); for (const z of Z.pitch || []) { b.poly(z.p, 0, 9, 0xb0503a); let x = 0, y = 0, n = z.p.length / 2; for (let i = 0; i < n; i++) { x += z.p[i * 2] / n; y += z.p[i * 2 + 1] / n; } c.poly(z.p.map((v, i) => i % 2 ? y + (v - y) * .74 : x + (v - x) * .74), 0, 9, 0x79a854); } layer(b, std(tConc)); layer(c, std(tGrass)); }
  // water
  const nrm = T.rippleNormal();
  const wmat = new THREE.MeshStandardMaterial({ color: 0x3c5a55, roughness: .12, metalness: .25, normalMap: nrm, normalScale: new THREE.Vector2(.35, .35) });
  city.water = data.water.map(M);
  { const e = new Builder(), b = new Builder(); for (const w of city.water) b.poly(w, 0, 9); const st = data.streams.map(s => M(s.p)); for (const s of st) { ribbon(e, s, 22, 0, { vScale: 9 }); ribbon(b, s, 11, 0, { vScale: 9 }); } city.streams = st; layer(e, std(tGrass)); const m = layer(b, wmat); city.waterMat = wmat; m.receiveShadow = true; }
  await step(.12, '平整土地，引九龙河水');

  // ---------- roads
  const roads = data.roads.map(r => { const w = (WIDTH[r.c] || 5) * (r.o && MAJOR.has(r.c) ? .55 : 1); return { ...r, p: M(r.p), w, major: MAJOR.has(r.c) }; });
  for (const r of roads) { r.path = new Path(r.p); r.nodes = []; for (let i = 0; i < r.j.length; i += 3) r.nodes.push({ s: r.path.s[r.j[i]], id: r.j[i + 1], use: r.j[i + 2] }); }
  city.roads = roads;
  const grid = new SegGrid(60); for (const r of roads) for (let i = 0; i < r.p.length - 2; i += 2) grid.add(r.p[i], r.p[i + 1], r.p[i + 2], r.p[i + 3], r);
  city.grid = grid;
  const arms = new Map(), nodeRoads = new Map();
  for (const r of roads) r.nodes.forEach((n, i) => {
    const e = i && i < r.nodes.length - 1 ? 2 : 1; if (r.major) arms.set(n.id, (arms.get(n.id) || 0) + e);
    if (!nodeRoads.has(n.id)) nodeRoads.set(n.id, []); nodeRoads.get(n.id).push({ r, s: n.s });
  });
  city.nodeRoads = nodeRoads;
  const walk = new Builder(), kerb = new Builder(), minor = new Builder(), maj = new Builder(), dirt = new Builder(), foot = new Builder(), white = new Builder(), yellow = new Builder(), dash = new Builder(), zebra = new Builder();
  const disc = (b, x, z, rad, s, c) => { const p = []; for (let i = 0; i < 14; i++) p.push(x + Math.cos(i / 14 * 6.283) * rad, z + Math.sin(i / 14 * 6.283) * rad); b.poly(p, 0, s, c); };
  city.lights = [];
  const fences = new Map(); city.fence = new SegGrid(60); // railings between car and bike lanes
  for (const r of roads) {
    const caps = (b, w, s, c) => { disc(b, r.p[0], r.p[1], w / 2, s, c); disc(b, r.p.at(-2), r.p.at(-1), w / 2, s, c); };
    if (r.c === 'track') { ribbon(dirt, r.p, r.w, 0, { vScale: 6 }); continue; }
    if (r.c === 'footway' || r.c === 'path' || r.c === 'pedestrian') { ribbon(foot, r.p, r.w, 0, { vScale: 2.4 }); continue; }
    if (r.major) { ribbon(walk, r.p, r.w + 7, 0, { vScale: 2.4 }); ribbon(kerb, r.p, r.w + .5, 0, { vScale: 3, color: 0xd8d5ce }); ribbon(maj, r.p, r.w, 0, { vScale: 9 }); caps(maj, r.w, 9); }
    else { const c = r.c === 'service' ? 0xe9e4da : 0xffffff; ribbon(minor, r.p, r.w, 0, { vScale: 7, color: c }); caps(minor, r.w, 7, c); continue; }
    // markings, cut back at major junctions
    const cuts = [[-1, 0], [r.path.len, r.path.len + 1]];
    for (const n of r.nodes) if ((arms.get(n.id) || 0) >= 3) {
      let ow = 8; for (const o of nodeRoads.get(n.id)) if (o.r !== r && o.r.major) ow = Math.max(ow, o.r.w / 2);
      cuts.push([n.s - ow - 6, n.s + ow + 6]);
      for (const sg of [-1, 1]) { const s = n.s + sg * (ow + 3.4); if (s > 3 && s < r.path.len - 3) ribbon(zebra, sliceP(r.path, s - 1.9, s + 1.9), r.w - 1, 0, { uScale: (r.w - 1) / 1.1, vScale: 4 }); }
    }
    cuts.sort((a, b) => a[0] - b[0]); let e = 0;
    for (const [a, b2] of cuts) {
      if (a - e > 6) {
        const seg = sliceP(r.path, e, a), h = r.w / 2;
        if (!r.o) { ribbon(yellow, seg, .16, 0, { off: -.16 }); ribbon(yellow, seg, .16, 0, { off: .16 }); }
        if (r.w > 9) for (const s of [-1, 1]) ribbon(white, seg, .15, 0, { off: s * (h - 2.6) });
        if (r.w >= 16) for (const s of [-1, 1]) ribbon(dash, seg, .15, 0, { off: s * (h - 2.6) / 2, uScale: 1, vScale: 9 });
        if (r.o) ribbon(dash, seg, .15, 0, { uScale: 1, vScale: 9 });
        if (r.c !== 'motorway' && r.w > (r.o ? 9 : 16)) { // open again wherever a side street comes in
          const gaps = r.nodes.filter(n => n.use >= 3).map(n => [n.s - 9, n.s + 9]).filter(g => g[1] > e && g[0] < a).sort((p, q) => p[0] - q[0]); let f = e + 2; for (const [g0, g1] of [...gaps, [a - 2, a]]) { if (g0 - f > 8) for (const s of r.o ? [1] : [-1, 1]) { const p = sliceP(r.path, f, g0), off = s * (h - 2.6); let acc = 0; for (let i = 0; i < p.length - 2; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], l = Math.hypot(dx, dz); if (l < .05) continue; const nx = -dz / l * off, nz = dx / l * off, A = [p[i] + nx, p[i + 1] + nz], B = [p[i + 2] + nx, p[i + 3] + nz], k = Math.floor(A[0] / 400) + ',' + Math.floor(A[1] / 400); let b = fences.get(k); if (!b) fences.set(k, b = new Builder()); b.quad([A[0], 0, A[1]], [B[0], 0, B[1]], [B[0], 1.12, B[1]], [A[0], 1.12, A[1]], [acc / 3, 0, (acc + l) / 3, 1]); acc += l; city.fence.add(A[0], A[1], B[0], B[1], 1); } } f = Math.max(f, g1); }
        }
      }
      e = Math.max(e, b2);
    }
  }
  { // signals: nodes of one physical junction (dual carriageways give several) are grouped, then its arms are counted
    const seen = new Set(), at = new Map(); for (const r of roads) if (r.major) for (const n of r.nodes) if (arms.get(n.id) >= 3 && !at.has(n.id)) { const q = r.path.at(n.s, {}); at.set(n.id, [q.x, q.z]); }
    for (const [id, [x0, z0]] of [...at].sort((p, q) => arms.get(q[0]) - arms.get(p[0]))) {
      if (seen.has(id)) continue; const ids = [...at].filter(([k, p]) => !seen.has(k) && Math.hypot(p[0] - x0, p[1] - z0) < 38).map(e => e[0]); ids.forEach(k => seen.add(k));
      const x = ids.reduce((s, k) => s + at.get(k)[0], 0) / ids.length, z = ids.reduce((s, k) => s + at.get(k)[1], 0) / ids.length; let R = 0, big = false; const out = [];
      for (const k of ids) for (const { r, s } of nodeRoads.get(k)) { if (!r.major || r.c === 'motorway') continue; const [px, pz] = at.get(k), d0 = Math.hypot(px - x, pz - z); R = Math.max(R, d0 + r.w / 2); big ||= /trunk|primary|secondary/.test(r.c);
        for (const e of [-1, 1]) { const s1 = s + e * 34; if (s1 < -20 || s1 > r.path.len + 20) continue; const q = r.path.at(s1, {}), d = Math.hypot(q.x - x, q.z - z); if (d < d0 + 12) continue; const a = Math.atan2(q.x - x, q.z - z), old = out.find(o => Math.cos(o.a - a) > .82); if (old) old.w = Math.max(old.w, r.w); else out.push({ a, w: r.w }); } }
      if (out.length < 3 || out.length < 4 && !big) continue; const main = out.reduce((m, o) => o.w > m.w ? o : m); city.lights.push({ id, x, z, R: R + 6.5, a: main.a, arms: out });
    }
  }
  const stripe = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const asph = std(tAsph, .92), asph2 = std(tAsph, .95);
  city.wet = [asph, asph2];
  layer(dirt, std(tEarth)); layer(walk, std(tPave)); layer(foot, std(tPave)); layer(minor, asph2); layer(kerb, std(tConc)); layer(maj, asph);
  layer(yellow, std(null, .8, { color: 0xe0b23a })); layer(white, std(null, .8, { color: 0xe8e8e4 }));
  layer(dash, std(stripe(4, 64, g => { g.fillStyle = '#eee'; g.fillRect(0, 0, 4, 26); }), .8, { transparent: false, alphaTest: .5 }));
  layer(zebra, std(stripe(32, 4, g => { g.fillStyle = '#eee'; g.fillRect(0, 0, 16, 4); }), .8, { alphaTest: .5 }));
  { const m = new THREE.MeshStandardMaterial({ map: T.railing(), alphaTest: .4, side: THREE.DoubleSide, roughness: .5 }); for (const b of fences.values()) { const q = new THREE.Mesh(b.build(), m); q.castShadow = true; scene.add(q); } }
  city.flatOrder = () => order++;
  await step(.3, '铺设街道，划好斑马线');

  // ---------- railway
  const railGrid = new SegGrid(60); city.railGrid = railGrid;
  const trackGrid = new SegGrid(60); city.trackGrid = trackGrid; // every track, bridges and viaducts included; railGrid only has the embankments
  const bed = new Builder(), slab = new Builder(), bank = new Builder(), conc = new Builder();
  const rails = data.rails.map(r => ({ ...r, p: M(r.p) })).filter(r => r.p.some((v, i) => i % 2 === 0 && Math.abs(v) < 7000));
  city.railGaps = [];
  for (const r of rails) {
    const hsr = r.n.includes('雄忻') || r.p[1] < -4000, h = hsr ? HSRH : RAILH, P = new Path(r.p); r.h = h; for (let i = 0; i < r.p.length - 2; i += 2) trackGrid.add(r.p[i], r.p[i + 1], r.p[i + 2], r.p[i + 3], r);
    ribbon(r.h === HSRH ? slab : bed, r.p, 5.2, h, { uScale: 1, vScale: 4.8 });
    const cuts = [];
    if (hsr && r.b) { for (let s = 10; s < P.len; s += 32) { const q = P.at(s); if (Math.abs(q.x) < 7000 && Math.abs(q.z) < 7000) conc.box(q.x, h / 2 - 1, q.z, 3.4, h - 2, 1.8, 0xc9c8c4, Math.atan2(q.dx, q.dz)); } cuts.push([0, P.len]); }
    else for (let i = 0; i < r.p.length - 2; i += 2) {
      const ax = r.p[i], az = r.p[i + 1], bx = r.p[i + 2], bz = r.p[i + 3], seen = new Set();
      const mx = (ax + bx) / 2, mz = (az + bz) / 2, L = Math.hypot(bx - ax, bz - az);
      for (const R of roads) { if (R.c === 'path' || R.c === 'footway' || R.c === 'track') continue;
        for (let k = 0; k < R.p.length - 2; k += 2) {
          const cx = R.p[k], cz = R.p[k + 1], dx = R.p[k + 2], dz = R.p[k + 3];
          if (Math.min(cx, dx) > Math.max(ax, bx) || Math.max(cx, dx) < Math.min(ax, bx) || Math.min(cz, dz) > Math.max(az, bz) || Math.max(cz, dz) < Math.min(az, bz)) continue;
          const D = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx); if (!D) continue;
          const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / D, u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / D;
          if (t < 0 || t > 1 || u < 0 || u > 1) continue;
          const sin = Math.abs(D) / (L * Math.hypot(dx - cx, dz - cz)); if (sin < .2) continue;
          const half = (R.w / 2 + (R.major ? 4 : 1.5)) / sin + 1, s = P.s[i / 2] + t * L; cuts.push([s - half, s + half]);
        } }
    }
    cuts.sort((a, b) => a[0] - b[0]); let e = 0;
    const bankSeg = (s0, s1) => {
      if (s1 - s0 < .5) return; const p = sliceP(P, s0, s1);
      for (let i = 0; i < p.length - 2; i += 2) {
        const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L, a = 2.6, b = 7.4, A = [p[i], p[i + 1]], B = [p[i + 2], p[i + 3]];
        const q = (o, y, V) => [V[0] + nx * o, y, V[1] + nz * o], uv = [0, 0, L / 8, 1];
        bank.quad(q(b, 0, A), q(b, 0, B).map((v, k) => v), q(a, h - .02, B), q(a, h - .02, A), uv, 0xd9d6b4); bank.quad(q(-b, 0, B), q(-b, 0, A), q(-a, h - .02, A), q(-a, h - .02, B), uv, 0xd9d6b4);
        railGrid.add(A[0], A[1], B[0], B[1], r);
      }
      for (const [s, f] of [[s0, 1], [s1, -1]]) { if (s < .5 || s > P.len - .5) continue; const q = P.at(s, {}); conc.box(q.x + q.dx * f * .4, h / 2, q.z + q.dz * f * .4, 13, h, .8, 0xb7b2a8, Math.atan2(q.dx, q.dz)); }
    };
    for (const [a, b] of [...cuts, [P.len, P.len]]) {
      if (a > e) bankSeg(e, Math.min(a, P.len));
      const g0 = Math.max(e, a, 0), g1 = Math.min(b, P.len); if (g1 > g0) { // girder
        const p = sliceP(P, g0, g1); for (let i = 0; i < p.length - 2; i += 2) { const dx = p[i + 2] - p[i], dz = p[i + 3] - p[i + 1], L = Math.hypot(dx, dz); if (L > .1) conc.box((p[i] + p[i + 2]) / 2, h - .62, (p[i + 1] + p[i + 3]) / 2, hsr ? 6.4 : 5.6, 1.1, L + .1, hsr ? 0xd4d3cf : 0x8d9594, Math.atan2(dx, dz)); }
        city.railGaps.push([P, g0, g1]);
      }
      e = Math.max(e, b);
    }
  }
  const mesh = (b, mat, cast = true) => { if (!b.count) return; mat.vertexColors = true; const m = new THREE.Mesh(b.build(), mat); m.castShadow = cast; m.receiveShadow = true; scene.add(m); return m; };
  mesh(bed, std(T.ballast())); mesh(slab, std(T.ballast(true))); mesh(bank, std(tGrass, .95, { side: THREE.DoubleSide }), false); mesh(conc, std(tConc));
  // join 京广线 ways end to end for trains
  const chain = (name) => {
    const segs = rails.filter(r => r.n === name && !r.s).map(r => r.p.slice()), out = [], K = (x, z) => Math.round(x) + ',' + Math.round(z);
    while (segs.length) { let c = segs.shift(), again = true; while (again) { again = false; for (let i = 0; i < segs.length; i++) { const s = segs[i]; if (K(s[0], s[1]) === K(c.at(-2), c.at(-1))) c = c.concat(s.slice(2)); else if (K(s.at(-2), s.at(-1)) === K(c[0], c[1])) c = s.concat(c.slice(2)); else continue; segs.splice(i, 1); again = true; break; } } out.push(new Path(c)); }
    return out.sort((a, b) => b.len - a.len);
  };
  city.hsr = rails.filter(r => r.h === HSRH);
  city.jingguang = chain('京广线').slice(0, 2);
  await step(.42, '架起京广铁路');

  // ---------- buildings
  const F = { 0: T.bungalow(false), gate: T.bungalow(), 1: T.walkup(), 2: T.tower(), 3: T.upper(), 4: T.shed(), 5: T.civic(), shop: T.shopfront() };
  await step(.5, '粉刷墙面，贴春联');
  const mats = {};
  for (const k in F) { mats[k] = new THREE.MeshStandardMaterial({ map: F[k].map, emissiveMap: F[k].emissiveMap, emissive: 0xffffff, emissiveIntensity: 0, roughness: k == 2 || k == 5 ? .6 : .85, vertexColors: true, side: THREE.DoubleSide }); city.night.push([mats[k], k === 'shop' ? 1.25 : .95]); }
  const tSign = T.signs(), sm = mats.sign = new THREE.MeshStandardMaterial({ map: tSign, emissiveMap: tSign, emissive: 0xffffff, emissiveIntensity: 0, roughness: .5, vertexColors: true }); city.night.push([sm, .9]);
  mats.roof = std(tConc); mats.steel = std(T.ribbed(), .55, { side: THREE.DoubleSide }); mats.plain = std(null, .8, { side: THREE.DoubleSide });
  for (const k of ['roof', 'steel', 'plain']) mats[k].vertexColors = true;
  city.mats = mats; city.greyTile = std(T.greyTile(), .8, { vertexColors: true, side: THREE.DoubleSide }); city.tConc = tConc; city.tPave = tPave;
  const chunks = new Map();
  const get = (x, z, k) => { const c = Math.floor(x / CH) + ',' + Math.floor(z / CH) + ',' + k; let b = chunks.get(c); if (!b) chunks.set(c, b = new Builder()); b.k = k; return b; };
  const bgrid = new Map(); city.bgrid = bgrid;
  const major = s => s.data.major;
  const STEEL = [0xc4473a, 0xcf5a4c, 0xb8392f, 0xc4473a, 0x3f74b8, 0x4a82c4, 0x9aa3a8], WALL = [0xffffff, 0xf4ead8, 0xeae6de, 0xf6e2cc, 0xe2e6e6, 0xf2ddd0];
  city.shops = 0; city.clear = []; // discs kept free of generated buildings
  const skip = data.skip || [];
  let bi = 0; const houses = [];
  for (const d of data.blds) {
    if (++bi % 1500 === 0) await step(.5 + .3 * bi / data.blds.length, '一砖一瓦盖房子');
    const [k, fl, seed] = d, p = []; for (let i = 3; i < d.length; i++) p.push(d[i] / 10);
    const n = p.length / 2, r = rng(seed * 7919 + (p[0] * 31 | 0)); let cx = 0, cz = 0; for (let i = 0; i < n; i++) { cx += p[i * 2] / n; cz += p[i * 2 + 1] / n; }
    if (skip.some(s => Math.hypot(cx - s[0], cz - s[1]) < s[2])) continue;
    let R = 0; for (let i = 0; i < n; i++) R = Math.max(R, Math.hypot(p[i * 2] - cx, p[i * 2 + 1] - cz));
    const fh = k === 0 ? 3.3 : k === 4 ? 3.2 : k === 3 || k === 5 ? 3.5 : 3, H = fl * fh, tint = WALL[r() * WALL.length | 0];
    const o = { p, h: H, k, x: cx, z: cz, r: R };
    for (let i = Math.floor((cx - R) / 40); i <= Math.floor((cx + R) / 40); i++) for (let j = Math.floor((cz - R) / 40); j <= Math.floor((cz + R) / 40); j++) { const q = i + ',' + j; let a = bgrid.get(q); if (!a) bgrid.set(q, a = []); a.push(o); }
    const wall = get(cx, cz, k), row = r() * 4 | 0, uo = (r() * 4 | 0) / 4, vo = (r() * 4 | 0) / 4, par = k === 0 ? .3 : k === 4 ? 0 : .7;
    const steel = k === 4 || (k === 0 && r() < .5) || (k === 3 && fl === 1 && r() < .6), gable = steel && n === 4;
    const bay = k === 4 ? 5 : 3.3;
    for (let i = 0; i < n; i++) {
      const ax = p[i * 2], az = p[i * 2 + 1], bx = p[(i + 1) % n * 2], bz = p[(i + 1) % n * 2 + 1], L = Math.hypot(bx - ax, bz - az); if (L < .3) continue;
      const nx = (bz - az) / L, nz = -(bx - ax) / L, bays = Math.max(1, Math.round(L / bay)), u1 = uo + (L < 2 ? .02 : bays / 4), top = H + (gable ? 0 : par);
      const at = (t, off, y) => [ax + (bx - ax) * t + nx * off, y, az + (bz - az) * t + nz * off];
      if (k === 0) for (let f = 0; f < fl; f++) wall.quad(at(1, 0, f * fh), at(0, 0, f * fh), at(0, 0, (f + 1) * fh + (f === fl - 1 && !gable ? par : 0)), at(1, 0, (f + 1) * fh + (f === fl - 1 && !gable ? par : 0)), [uo, 1 - (row + 1) / 4 + .004, u1, 1 - row / 4 - .004], tint);
      else wall.quad(at(1, 0, 0), at(0, 0, 0), at(0, 0, top), at(1, 0, top), [uo, vo, u1, vo + top / fh / 4], tint);
      if ((k === 1 || k === 2) && L > 9 && nz > .6) { // south-facing balconies stand proud of the wall
        const stepB = k === 1 ? 2 : 2, reg = k === 1 ? [.02, .23] : [.085, .285], cnt = Math.floor(bays / stepB), bw = 3.1, dep = 1.25, y0 = k === 1 ? .2 : 3;
        for (let q = 0; q < cnt; q++) { const t = (q + .5) / cnt, hw = bw / 2 / L, vv = [reg[0], vo, reg[1], vo + (H - y0) / fh / 4];
          wall.quad(at(t + hw, dep, y0), at(t - hw, dep, y0), at(t - hw, dep, H), at(t + hw, dep, H), vv, tint);
          wall.quad(at(t + hw, 0, y0), at(t + hw, dep, y0), at(t + hw, dep, H), at(t + hw, 0, H), [.252, .02, .262, .03], tint); wall.quad(at(t - hw, dep, y0), at(t - hw, 0, y0), at(t - hw, 0, H), at(t - hw, dep, H), [.252, .02, .262, .03], tint);
          get(cx, cz, 'roof').quad(at(t + hw, dep, H), at(t - hw, dep, H), at(t - hw, 0, H), at(t + hw, 0, H), [0, 0, .5, .3], 0xd8d4cc);
        }
      }
      if (k !== 2 && k !== 5 && L > 5) { // street frontage
        const mx = (ax + bx) / 2 + nx * 2, mz = (az + bz) / 2 + nz * 2, q = grid.near(mx, mz, 30, major);
        if (q && ((q.x - mx) * nx + (q.z - mz) * nz) / (q.d || 1) > .75 && (k !== 4 || r() < .4)) {
          const cnt = Math.max(1, Math.round(L / 5)), sb = get(cx, cz, 'shop'), sg = get(cx, cz, 'sign'), pl = get(cx, cz, 'plain'); const y1 = Math.min(3, H - .5);
          for (let j = 0; j < cnt; j++) {
            const t0 = j / cnt, t1 = (j + 1) / cnt, g = .15 / L, v = r() * 4 | 0, id = r() * 64 | 0, su = (id % 4) / 4, sv = 1 - ((id >> 2) + 1) / 16; city.shops++;
            sb.quad(at(t1 - g, .14, 0), at(t0 + g, .14, 0), at(t0 + g, .14, y1), at(t1 - g, .14, y1), [v / 4, 0, v / 4 + .25, 1]);
            const y2 = y1 - .05, y3 = y2 + 1.05; sg.quad(at(t1 - g, .5, y2), at(t0 + g, .5, y2), at(t0 + g, .5, y3), at(t1 - g, .5, y3), [su + .004, sv + .001, su + .246, sv + .0615]);
            pl.quad(at(t1 - g, 0, y2), at(t0 + g, 0, y2), at(t0 + g, .5, y2), at(t1 - g, .5, y2), undefined, 0x6d6a66); pl.quad(at(t1 - g, .5, y3), at(t0 + g, .5, y3), at(t0 + g, 0, y3), at(t1 - g, 0, y3), undefined, 0x8a8782);
            for (const [a, b] of [[t1 - g, 1], [t0 + g, 0]]) pl.quad(at(a, b ? 0 : .5, y2), at(a, b ? .5 : 0, y2), at(a, b ? .5 : 0, y3), at(a, b ? 0 : .5, y3), undefined, 0x7a7772);
            if (r() < .22) { const c = [0xb52a22, 0x2a6a48, 0x2b5a9a, 0xd9882a][r() * 4 | 0]; pl.quad(at(t1 - g, 2.1, 2.3), at(t0 + g, 2.1, 2.3), at(t0 + g, .5, 2.95), at(t1 - g, .5, 2.95), undefined, c); }
          }
        }
      }
    }
    if (k === 0 && R > 3.2) houses.push([p, tint, row, r()]);
    if (gable) {
      const e = i => [p[i * 2], p[i * 2 + 1]], l0 = Math.hypot(p[2] - p[0], p[3] - p[1]), l1 = Math.hypot(p[4] - p[2], p[5] - p[3]), s = l0 >= l1 ? 0 : 1, Wd = Math.min(l0, l1), LL = Math.max(l0, l1);
      const A = e(s), B = e(s + 1), C = e((s + 2) % 4), D = e((s + 3) % 4), rise = clamp(Wd * .13, .5, 2.6), m1 = [(B[0] + C[0]) / 2, (B[1] + C[1]) / 2], m0 = [(A[0] + D[0]) / 2, (A[1] + D[1]) / 2], ov = 1.05;
      const O = (q, m) => [m[0] + (q[0] - m[0]) * ov, H - .05, m[1] + (q[1] - m[1]) * ov], c = STEEL[r() * STEEL.length | 0], b = get(cx, cz, 'steel'), t = [m0[0], H + rise, m0[1]], t2 = [m1[0], H + rise, m1[1]];
      b.quad(O(B, m1), O(A, m0), t, t2, [0, 0, LL / 1.2, 1], c); b.quad(O(D, m0), O(C, m1), t2, t, [0, 0, LL / 1.2, 1], c);
      const w = get(cx, cz, 'plain'); w.tri([D[0], H, D[1]], [A[0], H, A[1]], t, 0xd8d2c6); w.tri([B[0], H, B[1]], [C[0], H, C[1]], t2, 0xd8d2c6);
    } else {
      get(cx, cz, steel ? 'steel' : 'roof').poly(p, H + (steel ? .02 : 0), steel ? 1.2 : 6, steel ? STEEL[r() * STEEL.length | 0] : [0xd6d2ca, 0xbdb8af, 0xa9a69f, 0xe2ded6][r() * 4 | 0]);
      const roof = get(cx, cz, 'plain');
      if (k === 1) { // solar water heaters in a row along the ridge
        let bl = 0, bi2 = 0; for (let i = 0; i < n; i++) { const L = Math.hypot(p[(i + 1) % n * 2] - p[i * 2], p[(i + 1) % n * 2 + 1] - p[i * 2 + 1]); if (L > bl) { bl = L; bi2 = i; } }
        const dx = (p[(bi2 + 1) % n * 2] - p[bi2 * 2]) / bl, dz = (p[(bi2 + 1) % n * 2 + 1] - p[bi2 * 2 + 1]) / bl;
        for (let s = -bl * .42; s < bl * .42; s += 3.4) if (r() < .72) { const x = cx + dx * s, z = cz + dz * s; if (!pip(x, z, p)) continue; roof.quad([x - .8, H + .3, z + .9], [x + .8, H + .3, z + .9], [x + .8, H + 1.5, z - .3], [x - .8, H + 1.5, z - .3], undefined, 0x1d2c44); roof.box(x, H + 1.65, z - .4, 1.8, .42, .42, 0xe6e8ea); }
        for (let s = -bl / 3; s <= bl / 3; s += bl / 3) { const x = cx + dx * s, z = cz + dz * s; if (pip(x, z, p)) get(cx, cz, 'plain').box(x - dz * 2, H + 1.1, z + dx * 2, 2.6, 2.2, 2.6, 0xd9d1c1, Math.atan2(dx, dz)); }
      } else if (k === 2) { const s = clamp(R * .3, 2, 5); roof.box(cx, H + 2.3, cz, s * 1.7, 4.6, s, 0xcdb594); roof.box(cx, H + 4.8, cz, s * 2.1, .4, s * 1.35, 0x8d5f49); }
    }
  }
  for (const [p, tint, row, u] of houses) { // one front gate, on the longest wall that looks south or on to a lane
    let best = null; const n = p.length / 2;
    for (let i = 0; i < n; i++) { const ax = p[i * 2], az = p[i * 2 + 1], bx = p[(i + 1) % n * 2], bz = p[(i + 1) % n * 2 + 1], L = Math.hypot(bx - ax, bz - az); if (L < 3.6) continue; const nx = (bz - az) / L, nz = -(bx - ax) / L, mx = (ax + bx) / 2 + nx * 2.5, mz = (az + bz) / 2 + nz * 2.5, open = !(bgrid.get(Math.floor(mx / 40) + ',' + Math.floor(mz / 40)) || []).some(q => q.p !== p && pip(mx, mz, q.p)), v = L + (open ? 12 : 0) + nz * 5; if (!best || v > best[0]) best = [v, ax, az, bx, bz, L, nx, nz]; }
    if (!best) continue; const [, ax, az, bx, bz, L, nx, nz] = best, t = L > 7 ? .5 + (u < .5 ? -1 : 1) * 1.65 / L : .5, g = 1.62 / L, at = (q, y) => [ax + (bx - ax) * q + nx * .05, y, az + (bz - az) * q + nz * .05];
    get(ax, az, 'gate').quad(at(t + g, 0), at(t - g, 0), at(t - g, 3.24), at(t + g, 3.24), [.25, 1 - (row + 1) / 4 + .004, .5, 1 - row / 4 - .004], tint);
  }
  for (const b of chunks.values()) { const m = new THREE.Mesh(b.build(), mats[b.k]); m.castShadow = b.k !== 'shop'; m.receiveShadow = true; scene.add(m); }
  city.chunks = chunks.size;

  city.blocked = (x, z) => {
    const a = bgrid.get(Math.floor(x / 40) + ',' + Math.floor(z / 40)); if (a) for (const o of a) if (pip(x, z, o.p)) return 'b';
    if (city.solid) for (const s of city.solid) if (Math.hypot(x - s[0], z - s[1]) < s[2]) return 'l';
    if (railGrid.near(x, z, 6.2)) return 'r';
    const on = grid.near(x, z, 14); if (!(on && on.d < on.data.w / 2 + 2)) for (const w of city.water) if (pip(x, z, w)) return 'w';
    return null;
  };
  const sg = new SegGrid(60); for (const s of city.streams) for (let i = 0; i < s.length - 2; i += 2) sg.add(s[i], s[i + 1], s[i + 2], s[i + 3], 1);
  city.wetAt = (x, z) => !!sg.near(x, z, 7.5) || city.water.some(w => pip(x, z, w));
  city.heightAt = (x, z) => { const a = bgrid.get(Math.floor(x / 40) + ',' + Math.floor(z / 40)); let h = 0; if (a) for (const o of a) if (pip(x, z, o.p)) h = Math.max(h, o.h + 4); return h; };
  return city;
}
