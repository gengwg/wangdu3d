import * as THREE from 'three';
import { Builder, ll, rng, pip, clamp } from './util.js';
import * as T from './tex.js';
import { HSRH } from './city.js';

// Chinese hall: platform, columns, walls, curved hip roof. Local space faces +z (south).
function roof(b, W, D, y, rise, ridge, lift, color) {
  const NS = 14, NT = 7;
  const face = f => { for (let i = 0; i < NS; i++) for (let j = 0; j < NT; j++) { const q = [[i, j + 1], [i + 1, j + 1], [i + 1, j], [i, j]].map(([a, t]) => f(a / NS * 2 - 1, t / NT)); b.quad(q[0], q[1], q[2], q[3], [i * W / NS / 1.3, -(j + 1) / NT * D / 2.4, (i + 1) * W / NS / 1.3, -j / NT * D / 2.4], color); } };
  const Y = (s, t) => y + rise * Math.pow(1 - t, 1.45) + lift * Math.pow(Math.abs(s), 5) * t * t;
  face((s, t) => [s * (ridge + (W - ridge) * t) / 2, Y(s, t), D / 2 * t]);
  face((s, t) => [-s * (ridge + (W - ridge) * t) / 2, Y(s, t), -D / 2 * t]);
  face((s, t) => [(ridge + (W - ridge) * t) / 2, Y(s, t), -s * D / 2 * t]);
  face((s, t) => [-(ridge + (W - ridge) * t) / 2, Y(s, t), s * D / 2 * t]);
}
function hall({ w = 14, d = 9, h = 4, rise = 3, lift = .9, wall = 0x9c2f22, col = 0x8f2118, base = .8, straight = false, bays = 5 }) {
  const s = new Builder(), r = new Builder();
  s.box(0, base / 2, 0, w + 3, base, d + 3, 0xbab4a8); s.box(0, base / 3, d / 2 + 2.2, w * .35, base * .6, 1.8, 0xa9a397);
  s.box(0, base + h / 2, -.6, w - 1.2, h, d - 2.6, wall);
  for (let i = 0; i <= bays; i++) for (const z of [d / 2, -d / 2]) s.cyl(-w / 2 + w * i / bays, base + h / 2, z, .22, .2, h, col, 10);
  for (let i = 0; i < bays; i++) { const x = -w / 2 + w * (i + .5) / bays; s.box(x, base + h * .43, d / 2 - 1.86, w / bays * .78, h * .8, .1, 0x5b1d15); for (let k = 0; k < 4; k++) s.box(x + (k - 1.5) * w / bays * .19, base + h * .56, d / 2 - 1.8, w / bays * .14, h * .46, .06, 0xc9a35c); }
  s.box(0, base + h - .25, d / 2, w + .4, .5, .3, straight ? 0x6b3a26 : 0x2e6a72); s.box(0, base + h - .25, -d / 2, w + .4, .5, .3, straight ? 0x6b3a26 : 0x2e6a72);
  roof(r, w + 3.4, d + 3.4, base + h, rise, w * .62, straight ? .1 : lift, 0xffffff);
  s.box(0, base + h + rise + .1, 0, w * .64, .5, .4, 0x55595b); for (const k of [-1, 1]) s.box(k * w * .32, base + h + rise + .55, 0, .5, 1.2, .5, 0x4b4f51);
  return [s.build(), r.build()];
}
function pavilion(R = 2.6) {
  const s = new Builder(), r = new Builder(); s.cyl(0, .2, 0, R + .6, R + .6, .4, 0xb8b2a6, 6);
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; s.cyl(Math.cos(a) * R * .85, 1.8, Math.sin(a) * R * .85, .13, .12, 2.9, 0x9a271c, 8); }
  for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, b = (i + 1) / 6 * 6.283, N = 6; for (let j = 0; j < N; j++) { const P = (t, g) => { const rr = (R + .9) * t; return [Math.cos(g) * rr, 3.2 + 1.9 * Math.pow(1 - t, 1.6) + .35 * t ** 6, Math.sin(g) * rr]; }; r.quad(P((j + 1) / N, b), P((j + 1) / N, a), P(j / N, a), P(j / N + .0001, b), [0, -(j + 1) / N, 2, -j / N], 0xffffff); } }
  s.cyl(0, 5.3, 0, .16, .05, .7, 0xb58a3a, 8); return [s.build(), r.build()];
}
function paifang(w = 12) {
  const s = new Builder(), r = new Builder(), h = 6.4;
  for (const x of [-w / 2, -w / 5, w / 5, w / 2]) { const m = Math.abs(x) < w / 4; s.box(x, (m ? h : h - 1.5) / 2, 0, .55, m ? h : h - 1.5, .55, 0xd6d1c6); s.box(x, .5, 0, 1, 1, 1.7, 0xb9b3a6); }
  s.box(0, h - 1.1, 0, w * .4, .8, .4, 0x2b5f7a); s.box(0, h - .2, 0, w * .4 + .8, .5, .5, 0x9c2f22); for (const k of [-1, 1]) { s.box(k * w * .35, h - 2.5, 0, w * .3, .7, .4, 0x2b5f7a); }
  roof(r, w * .4 + 2.6, 2.6, h + .1, 1.3, w * .4, .5, 0xffffff);
  const q = new Builder(); roof(q, w * .3 + 1.6, 2.2, h - 1.9, 1, w * .3, .35, 0xffffff);
  for (const k of [-1, 1]) r.geo(q.build(), new THREE.Matrix4().makeTranslation(k * w * .35, 0, 0), 0xffffff, true);
  return [s.build(), r.build()];
}

// low-poly person; arms/legs separable for animation. part: 0 fixed colour, 1 shirt, 2 trousers
export function personParts(pose = 'walk') {
  const b = new Builder(), part = [], limb = [];
  const add = (fn, p, sw = 0, piv = 0) => { const s = b.count; fn(); for (let i = s; i < b.count; i++) { part.push(p); limb.push(sw, piv); } };
  const skin = 0xd9a27c, hair = 0x1c1816, sph = new THREE.SphereGeometry(1, 10, 8), m4 = (x, y, z, sx, sy, sz) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion(), new THREE.Vector3(sx, sy, sz));
  const limbCyl = (a, c, r0, r1, color, p, sw, piv) => add(() => { const A = new THREE.Vector3(...a), C = new THREE.Vector3(...c), d = C.clone().sub(A), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()); b.geo(new THREE.CylinderGeometry(r1, r0, d.length(), 7), new THREE.Matrix4().compose(A.add(C).multiplyScalar(.5), q, new THREE.Vector3(1, 1, 1)), color); }, p, sw, piv);
  const tor = (y0, y1, r0, r1, p) => add(() => b.geo(new THREE.CylinderGeometry(r1, r0, y1 - y0, 14), m4(0, (y0 + y1) / 2, 0, 1, 1, .62), 0xffffff), p);
  tor(.94, 1.2, .165, .185, 1); tor(1.2, 1.4, .185, .2, 1); add(() => b.geo(sph, m4(0, 1.4, 0, .2, .055, .124), 0xffffff), 1); for (const k of [-1, 1]) add(() => b.geo(sph, m4(k * .2, 1.375, 0, .068, .07, .072), 0xffffff), 1); tor(.82, .96, .155, .168, 2);
  add(() => b.geo(sph, m4(0, 1.61, .008, .088, .118, .1), skin), 0); add(() => b.geo(new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, 1.62), new THREE.Matrix4().compose(new THREE.Vector3(0, 1.625, -.008), new THREE.Quaternion().setFromEuler(new THREE.Euler(-.42, 0, 0)), new THREE.Vector3(.097, .116, .112)), hair), 0);
  add(() => { for (const k of [-1, 1]) { b.box(k * .034, 1.622, .1, .02, .011, .012, 0x1a1512); b.box(k * .034, 1.645, .1, .03, .006, .01, 0x2a211c); b.box(k * .09, 1.61, 0, .016, .045, .03, 0xcf9670); } b.box(0, 1.597, .11, .018, .034, .02, 0xcf9670); b.box(0, 1.562, .1, .036, .008, .01, 0xa85f4e); }, 0);
  limbCyl([0, 1.4, 0], [0, 1.52, 0], .05, .045, skin, 0, 0, 0);
  if (pose === 'taiji') { // single-whip style stance
    limbCyl([-.1, .9, 0], [-.4, .5, .12], .085, .07, 0xffffff, 2); limbCyl([-.4, .5, .12], [-.42, .05, .1], .07, .05, 0xffffff, 2); limbCyl([.1, .9, 0], [.48, .06, 0], .085, .05, 0xffffff, 2);
    limbCyl([-.2, 1.38, 0], [-.5, 1.36, .15], .055, .045, 0xffffff, 1); limbCyl([-.5, 1.36, .15], [-.72, 1.5, .3], .045, .035, skin, 0); limbCyl([.2, 1.38, 0], [.55, 1.42, -.05], .055, .045, 0xffffff, 1); limbCyl([.55, 1.42, -.05], [.82, 1.36, -.08], .045, .035, skin, 0);
  } else if (pose === 'ride') {
    for (const k of [-1, 1]) { limbCyl([k * .1, .92, -.02], [k * .13, .84, .36], .085, .07, 0xffffff, 2); limbCyl([k * .13, .84, .36], [k * .13, .44, .32], .065, .05, 0xffffff, 2); limbCyl([k * .2, 1.38, 0], [k * .26, 1.14, .24], .055, .045, 0xffffff, 1); limbCyl([k * .26, 1.14, .24], [k * .26, 1.1, .5], .045, .035, skin, 0); }
  } else for (const k of [-1, 1]) {
    limbCyl([k * .09, .9, 0], [k * .09, .47, .01], .088, .068, 0xffffff, 2, k, .9); limbCyl([k * .09, .47, .01], [k * .09, .06, 0], .064, .05, 0xffffff, 2, k, .9); add(() => b.box(k * .09, .04, .05, .09, .08, .25, 0x2a2624), 0, k, .9);
    limbCyl([k * .22, 1.39, 0], [k * .26, 1.12, .01], .055, .046, 0xffffff, 1, -k, 1.38); limbCyl([k * .26, 1.12, .01], [k * .26, .86, .05], .042, .034, skin, 0, -k, 1.38);
  }
  return { b, part, limb, add };
}

// roof slab that flares outward towards the top
function flare(b, w0, d0, w1, d1, y0, y1, c) {
  const P = (w, d, y) => [[-w / 2, y, d / 2], [w / 2, y, d / 2], [w / 2, y, -d / 2], [-w / 2, y, -d / 2]], A = P(w0, d0, y0), B = P(w1, d1, y1);
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.quad(A[i], A[j], B[j], B[i], undefined, c); }
  b.quad(B[0], B[1], B[2], B[3], undefined, c); b.quad(A[3], A[2], A[1], A[0], undefined, c);
}

export function buildLandmarks(scene, city) {
  const stone = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), tile = city.greyTile;
  const L = { stone, tile, solid: city.solid = [] };
  const put = (parts, x, z, ry = 0, s = 1, rad = 0) => { const g = new THREE.Group(); parts.forEach((p, i) => { const m = new THREE.Mesh(p, i ? tile : stone); m.castShadow = m.receiveShadow = true; g.add(m); }); g.position.set(x, 0, z); g.rotation.y = ry; g.scale.setScalar(s); scene.add(g); if (rad) city.solid.push([x, z, rad]); return g; };
  const sign = (text, x, y, z, w, h, ry = 0, o = {}) => { const t = T.label(text, { w: 1024, h: Math.round(1024 * h / w), ...o }), mt = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0, roughness: .6 }); city.night.push([mt, .7]); const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, .16), [stone0, stone0, stone0, stone0, mt, mt]); m.position.set(x, y, z); m.rotation.y = ry; m.castShadow = true; scene.add(m); return m; };
  const stone0 = new THREE.MeshStandardMaterial({ color: 0x5a5550, roughness: .8 });
  const flat = (b, mat) => { mat.vertexColors = true; mat.depthTest = mat.depthWrite = false; const m = new THREE.Mesh(b.build(), mat); m.renderOrder = city.flatOrder(); m.receiveShadow = true; m.frustumCulled = false; scene.add(m); };
  const pv = new Builder(), court = p => pv.poly(p, 0, 2.4, 0xf0ebe0), rect = (x, z, w, d) => court([x - w / 2, z - d / 2, x + w / 2, z - d / 2, x + w / 2, z + d / 2, x - w / 2, z + d / 2]);
  const circle = (x, z, r, n = 48) => { const p = []; for (let i = 0; i < n; i++) p.push(x + Math.cos(i / n * 6.283) * r, z + Math.sin(i / n * 6.283) * r); return p; };
  const wallRun = (b, pts, h, c, cap = 0x4b5052) => { for (let i = 0; i < pts.length - 2; i += 2) { const dx = pts[i + 2] - pts[i], dz = pts[i + 3] - pts[i + 1], l = Math.hypot(dx, dz), a = Math.atan2(dx, dz), x = (pts[i] + pts[i + 2]) / 2, z = (pts[i + 1] + pts[i + 3]) / 2; b.box(x, h / 2, z, .4, h, l, c, a); b.box(x, h + .15, z, .8, .3, l + .3, cap, a); for (let s = 4; s < l; s += 5) city.solid.push([pts[i] + dx * s / l, pts[i + 1] + dz * s / l, 1.6]); } };
  const extra = new Builder(), lawn = new Builder(), garden = []; lawn.poly(circle(330, -796, 90), 0, 9, 0xe6ecd2);

  { // 城隍庙
    const [x, z] = ll(115.14292, 38.70724); rect(x, z, 56, 118);
    put(hall({ w: 11, d: 6, h: 3.6, rise: 2.4, bays: 3 }), x, z + 52, 0, 1, 5); put(hall({ w: 19, d: 11, h: 5, rise: 4.2, lift: 1.3, base: 1.3 }), x, z + 8, 0, 1, 11); put(hall({ w: 16, d: 9, h: 4.2, rise: 3.4 }), x, z - 32, 0, 1, 9);
    for (const k of [-1, 1]) for (const q of [28, -12]) put(hall({ w: 13, d: 6, h: 3.2, rise: 2.2, lift: .5, bays: 4 }), x + k * 20, z + q, -k * Math.PI / 2, 1, 6);
    wallRun(extra, [x - 7, z + 52, x - 28, z + 52, x - 28, z - 58, x + 28, z - 58, x + 28, z + 52, x + 7, z + 52], 3, 0xa63a2b);
    L.templeView = [x + 4, z + 72, Math.PI + .06];
    sign('城隍庙', x, 5.1, z + 55.3, 3.4, 1, 0, { bg: '#1d2f4d', fg: '#f0cf7a' }); extra.cyl(x, 1.1, z + 24, .9, 1.1, 1.4, 0x5b4a33, 12); extra.cyl(x, 2.2, z + 24, .15, .7, .8, 0x4b3d2b, 8);
  }
  { // 望都汉墓: 11 m mound under trees, courtyard museum to the south
    const x = 330, z = -796, b = new Builder(), N = 40, R = 9, rad = 34, top = 11, Y = (a, t) => top * Math.pow(Math.cos(Math.min(1, t) * Math.PI / 2), 1.25) * (1 + .05 * Math.sin(a * 5) * t);
    for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const P = (k, q) => { const a = k / N * 6.2832, t = q / R; return [x + Math.cos(a) * rad * t, Y(a, t), z + Math.sin(a) * rad * t]; }; b.quad(P(i, j + 1), P(i, j), P(i + 1, j), P(i + 1, j + 1), [i, j, i + 1, j + 1], [0xf0f0dc, 0xe4ead0, 0xf6eed8][(i * 7 + j * 3) % 3]); }
    const m = new THREE.Mesh(b.build(), new THREE.MeshStandardMaterial({ map: T.field('grass'), vertexColors: true, roughness: 1, side: THREE.DoubleSide })); m.receiveShadow = m.castShadow = true; scene.add(m);
    L.mound = { x, z, rad, y: (px, pz) => { const t = Math.hypot(px - x, pz - z) / rad; return t < 1 ? Y(0, t) : 0; } }; city.solid.push([x, z, rad - 2]);
    const mz = z + 66; rect(x, mz, 40, 44); const o = { straight: true, wall: 0xd9cdb4, col: 0x6b3a26, rise: 2.4 };
    put(hall({ w: 16, d: 8, h: 4, ...o }), x, mz - 13, 0, 1, 9); for (const k of [-1, 1]) put(hall({ w: 14, d: 6, h: 3.2, bays: 4, ...o, rise: 1.8 }), x + k * 14, mz, -k * Math.PI / 2, 1, 6); put(hall({ w: 9, d: 5, h: 3.4, bays: 3, ...o, rise: 1.8 }), x, mz + 15, 0, 1, 4.5);
    sign('望都汉墓', x, 4.6, mz + 17.8, 3.6, .9, 0, { bg: '#3a2a1c', fg: '#e8cf94' });
    extra.box(x + 9, 1.3, mz + 22, 2.6, 1.8, .4, 0xd8d4ca); extra.box(x + 9, .3, mz + 22, 3.2, .6, .9, 0xb1aca0);
  }
  { // 尧母陵: rough position, south-east corner of the old town
    const [x, z] = city.yaomu; rect(x, z, 40, 46);
    put(hall({ w: 13, d: 8, h: 4, rise: 3 }), x, z - 14, 0, 1, 8); put(paifang(10), x, z + 21, 0, 1); for (const k of [-1, 1]) put(pavilion(2.2), x + k * 13, z + 8, 0, 1, 2.6);
    // seated statue, 3 m
    extra.box(x, .6, z + 2, 3, 1.2, 3, 0xc9c4b8); extra.cyl(x, 2, z + 2, 1, .6, 1.8, 0xe8e4da, 12); extra.cyl(x, 3.2, z + 2, .5, .34, .9, 0xe8e4da, 12); extra.geo(new THREE.SphereGeometry(.3, 12, 10), new THREE.Matrix4().makeTranslation(x, 3.95, z + 2), 0xe8e4da); extra.geo(new THREE.SphereGeometry(.2, 10, 8), new THREE.Matrix4().makeTranslation(x, 4.25, z + 1.95), 0xd8d2c4); city.solid.push([x, z + 2, 2]);
    for (let i = 0; i < 5; i++) { const h = [3.2, 4.2, 5.4, 4.2, 3.2][i]; extra.box(x + (i - 2) * 3, h / 2, z - 22, 2.9, h, .6, 0x8a8f8f); extra.geo(new THREE.ConeGeometry(1.7, 1.1, 4, 1), new THREE.Matrix4().makeTranslation(x + (i - 2) * 3, h + .5, z - 22), 0x4e5355); } // 五峰墙
    L.yaomuView = [x + 3, z + 45, Math.PI + .06];
    sign('尧母陵', x, 5.3, z + 21.3, 2.8, .7, 0, { bg: '#20507a', fg: '#ffe6a8' });
  }
  { // 望都广场: round paving, seen on the satellite image
    const [x, z] = ll(115.1537, 38.70715); L.plaza = [x, z]; pv.poly(circle(x, z, 34), 0, 3, 0xf4ead8); pv.poly(circle(x, z, 25), 0, 3, 0xcf8a70); pv.poly(circle(x, z, 22), 0, 3, 0xf4ead8); pv.poly(circle(x, z, 9), 0, 3, 0xc27860); pv.poly(circle(x, z, 7.5), 0, 3, 0xf4ead8);
    for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283; extra.cyl(x + Math.cos(a) * 32, .5, z + Math.sin(a) * 32, .28, .28, 1, 0xd8d3c8, 10); }
    sign('望都广场', x - 27, 1.6, z + 26, 7, 1.5, -.7, { bg: '#c9c2b3', fg: '#a3211a' });
  }
  { // 孙禄堂公园: gate, statues along the paths, bronze figure
    const park = city.zones.park.find(p => p.n === '孙禄堂公园').p; let x = 0, z = 0, n = park.length / 2; for (let i = 0; i < n; i++) { x += park[i * 2] / n; z += park[i * 2 + 1] / n; }
    const e = Math.max(...park.filter((_, i) => i % 2 === 0)); L.sun = [x, z]; L.sunGate = [e - 8, z];
    const geo = personParts('taiji').b.build(), im = new THREE.InstancedMesh(geo, new THREE.MeshStandardMaterial({ color: 0x9a6a34, metalness: .75, roughness: .42 }), 97), o = new THREE.Object3D(); const ped = new THREE.InstancedMesh(new THREE.BoxGeometry(1.3, .8, 1.3), stone0, 97); let c = 0;
    const loop = (rx, rz) => { const p = []; for (let i = 0; i <= 60; i++) p.push(x + Math.cos(i / 60 * 6.2832) * rx, z + Math.sin(i / 60 * 6.2832) * rz); return p; };
    for (const [rx, rz, k] of [[190, 78, 60], [120, 46, 37]]) { const p = loop(rx, rz); for (let i = 0; i < 60; i++) pv.quad([p[i * 2], 0, p[i * 2 + 1]], [p[i * 2 + 2], 0, p[i * 2 + 3]], [x + (p[i * 2 + 2] - x) * (1 - 5 / rx), 0, z + (p[i * 2 + 3] - z) * (1 - 5 / rz)], [x + (p[i * 2] - x) * (1 - 5 / rx), 0, z + (p[i * 2 + 1] - z) * (1 - 5 / rz)], [i, 0, i + 1, 1], 0xf0ebe0); for (let i = 0; i < k; i++) { const a = i / k * 6.2832, X = x + Math.cos(a) * (rx + 3), Z2 = z + Math.sin(a) * (rz + 3); o.position.set(X, .8, Z2); o.rotation.y = Math.atan2(x - X, z - Z2) + (i % 5 - 2) * .25; o.scale.setScalar(1.12); o.updateMatrix(); im.setMatrixAt(c, o.matrix); o.position.y = .4; o.scale.setScalar(1); o.updateMatrix(); ped.setMatrixAt(c++, o.matrix); } }
    im.castShadow = ped.castShadow = true; im.frustumCulled = ped.frustumCulled = false; scene.add(im, ped);
    const big = new THREE.Mesh(geo, im.material); big.scale.setScalar(2.6); big.position.set(x + 60, 1.8, z); big.rotation.y = Math.PI / 2; big.castShadow = true; scene.add(big); extra.box(x + 60, .9, z, 4, 1.8, 4, 0xb7b1a5); pv.poly(circle(x + 60, z, 18), 0, 2.4, 0xf0ebe0); city.solid.push([x + 60, z, 3]);
    put(paifang(14), e - 8, z, Math.PI / 2); sign('孙禄堂公园', e - 7.7, 5.3, z, 4.6, .7, Math.PI / 2, { bg: '#20507a', fg: '#ffe6a8' }); rect((e + x + 190) / 2, z, Math.max(4, e - x - 190), 8);
    for (const [a, b2] of [[-60, 10], [30, -30]]) put(pavilion(3), x + a, z + b2, 0, 1, 3.4);
  }
  { // other parks
    const g = [['都山公园', 0], ['南关公园', 1]]; for (const [n] of g) { const p = city.zones.park.find(q => q.n === n).p; let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i] * 2 / p.length; z += p[i + 1] * 2 / p.length; } const s = [[0, 0], [24, 18], [-26, 14], [10, -30], [40, 0], [-44, -10]].find(q => pip(x + q[0], z + q[1], p) && !city.water.some(w => pip(x + q[0], z + q[1], w)) && !(city.grid.near(x + q[0], z + q[1], 6))) || [0, 0]; pv.poly(circle(x + s[0], z + s[1], 9), 0, 2.4, 0xf0ebe0); put(pavilion(3.2), x + s[0], z + s[1], 0, 1, 3.6); L[n] = [x + s[0], z + s[1]]; }
  }
  { // 望都站 building, on the town side of the line
    const [x, z] = ll(115.15705, 38.70745), a = -.71; const b = new Builder();
    b.box(0, 3.6, 0, 30, 7.2, 10, 0xe6d3a4); b.box(0, 5, 0, 10, 10, 11, 0xe9d8ae); b.box(0, 7.5, 0, 31, .5, 11, 0x9b4a36); b.box(0, 10.2, 0, 11, .5, 12, 0x9b4a36); for (let i = -6; i <= 6; i++) for (const y of [2, 5.2]) if (Math.abs(i) > 2) for (const s of [-1, 1]) b.box(i * 2.2, y, s * 5.02, 1.3, 1.9, .1, 0x49616e); for (const s of [-1, 1]) for (const k of [-3, 0, 3]) b.box(k, 2, s * 5.55, 2.2, 3.6, .1, 0x3e5561);
    const m = new THREE.Mesh(b.build(), stone); m.position.set(x, 0, z); m.rotation.y = a; m.castShadow = m.receiveShadow = true; scene.add(m); L.station = [x, z]; city.solid.push([x, z, 9]);
    for (const s of [-1, 1]) { const nx = Math.sin(a) * s, nz = Math.cos(a) * s; sign('望都站', x + nx * 5.7, 8.7, z + nz * 5.7, 7, 1.7, a, { bg: '#e9d8ae', fg: '#c3201a', border: false }); }
  }
  { // 望都北站, after the published rendering: two flared eaves, red colonnades, red entrance frame. Footprint from satellite
    const [x, z] = ll(115.11725, 38.74872), tr = city.railGrid.near(x, z, 260, s => s.data.n.includes('雄忻')), l = Math.hypot(tr.dx, tr.dz), ux = tr.dx / l, uz = tr.dz / l; let fx = x - tr.x, fz = z - tr.z; { const d = fx * -uz + fz * ux, k = Math.sign(d); fx = -uz * k; fz = ux * k; }
    const a = Math.atan2(fx, fz), at = (u, v) => [x + Math.cos(a) * u + fx * v, z - Math.sin(a) * u + fz * v], cream = 0xece2cf, sand = 0xd9c4a2, red = 0xa3271d, b = new Builder(), gl = new Builder();
    b.box(0, .5, 2, 112, 1, 52, 0xbdb6a9); b.box(0, 6.5, -6, 100, 12, 34, sand);
    gl.box(0, 7, 11.4, 72, 11, .4, 0xffffff); for (const k of [-1, 1]) { gl.box(k * 43, 7.5, 11.2, 13, 10, .3, 0xffffff); for (let i = 0; i < 5; i++) b.box(k * (37.4 + i * 3.4), 7, 15.5, .9, 12, 1.1, red); b.box(k * 45, 2.6, 19, 27, 4.2, 6, 0xddccb0); b.box(k * 45, 4.8, 19, 27.6, .3, 6.6, cream); }
    for (let i = -18; i <= 18; i++) b.box(i * 2, 7, 11.8, i % 3 ? .12 : .3, 11, .3, i % 3 ? 0x8a6a45 : 0x9b4a34); for (const y of [3.6, 6, 8.4, 10.8]) b.box(0, y, 11.8, 72, .16, .26, 0x8a6a45);
    b.box(0, 5.2, 14.4, 19, .9, 5, red); for (const k of [-9, -4.5, 4.5, 9]) b.box(k, 2.9, 16.4, .7, 4, .7, red); for (let i = -10; i <= 10; i++) b.box(i * .85, 6.1, 16.8, .22, 1, .22, 0xc4382a);
    flare(b, 104, 40, 122, 56, 12.4, 14.4, cream); b.box(0, 14.5, 0, 122.4, .3, 56.4, 0xf7f0e2);
    b.box(0, 15.9, -4, 78, 2.6, 30, 0x5a4334); for (let i = -30; i <= 30; i++) b.box(i * 1.28, 15.9, 11.2, .3, 2.6, .3, 0xb08a5c);
    flare(b, 80, 32, 94, 44, 17.2, 19.2, cream); b.box(0, 19.3, 0, 94.4, .3, 44.4, 0xf7f0e2);
    const g = new THREE.Group(), m = new THREE.Mesh(b.build(), stone), gm = new THREE.MeshStandardMaterial({ color: 0xc9a76b, emissive: 0xffc875, emissiveIntensity: 0, roughness: .18, metalness: .35 }); city.night.push([gm, .9]); g.add(m, new THREE.Mesh(gl.build(), gm)); m.castShadow = m.receiveShadow = true;
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; const c = cv.getContext('2d'); c.fillStyle = '#d3201a'; c.font = '400 236px "Ma Shan Zheng","Noto Serif SC",serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('望都北站', 512, 134, 1000); const tt = new THREE.CanvasTexture(cv); tt.colorSpace = THREE.SRGBColorSpace; const sm = new THREE.MeshStandardMaterial({ map: tt, emissiveMap: tt, emissive: 0xffffff, emissiveIntensity: .25, alphaTest: .4, side: THREE.DoubleSide }), sg = new THREE.Mesh(new THREE.PlaneGeometry(22, 5.5), sm); sg.position.set(0, 21.8, 19); g.add(sg);
    g.position.set(x, 0, z); g.rotation.y = a; scene.add(g); for (let u = -48; u <= 48; u += 12) for (const v of [-16, -4, 8, 21]) city.solid.push([...at(u, v), 9]);
    const sq = (u, v, w, d) => [at(u - w / 2, v - d / 2), at(u + w / 2, v - d / 2), at(u + w / 2, v + d / 2), at(u - w / 2, v + d / 2)].flat();
    lawn.poly(sq(0, 20, 330, 190), 0, 9, 0xe6ecd2); pv.poly(sq(0, 74, 150, 92), 0, 3.2, 0xe9e6e0); for (const [v, w] of [[62, 16], [80, 24], [102, 40]]) garden.push([sq(0, v, w, 9)]);
    { const e = at(0, 118), front = (X, Z) => (X - x) * fx + (Z - z) * fz > 135, q = city.grid.near(e[0], e[1], 700, s => ['unclassified', 'tertiary', 'secondary'].includes(s.data.c) && front(s.ax, s.az) && front(s.bx, s.bz)); if (q) { const dx = q.x - e[0], dz = q.z - e[1], L2 = Math.hypot(dx, dz) || 1, nx = -dz / L2 * 5, nz = dx / L2 * 5; pv.poly([e[0] - nx, e[1] - nz, q.x - nx, q.z - nz, q.x + nx, q.z + nz, e[0] + nx, e[1] + nz], 0, 3.2, 0xb9b7b3); } }
    // platforms go in the widest gaps between tracks
    const off = city.hsr.map(r => { let o = null; for (let i = 0; i < r.p.length - 2; i += 2) { const A = (r.p[i] - x) * ux + (r.p[i + 1] - z) * uz, B = (r.p[i + 2] - x) * ux + (r.p[i + 3] - z) * uz; if ((A <= 0) !== (B <= 0)) { const t = A / (A - B); o = (r.p[i] + (r.p[i + 2] - r.p[i]) * t - x) * fx + (r.p[i + 1] + (r.p[i + 3] - r.p[i + 1]) * t - z) * fz; } } return o; }).filter(o => o !== null).sort((p, q) => p - q); L.tracks = off;
    const pb = new Builder(), H = HSRH; if (off.length > 1) { const mid = (off[0] + off.at(-1)) / 2, wd = off.at(-1) - off[0] + 7; pb.box(0, H / 2 - .1, mid, 470, H - .25, wd, 0xaaa79d); }
    const gaps = off.slice(1).map((o, i) => [o - off[i], (o + off[i]) / 2]).sort((p, q) => q[0] - p[0]).slice(0, 2).filter(q => q[0] > 8); for (const [w, v] of gaps) { const pw = Math.min(12, w - 3.4); pb.box(0, H + .6, v, 450, 1.25, pw, 0xcfccc4); pb.box(0, H + 1.24, v, 450, .04, pw - 1.6, 0xe0ddd5); pb.box(0, H + 6.4, v, 300, .35, pw + 1, 0xf0ede6); for (let u = -144; u <= 144; u += 12) pb.box(u, H + 3.7, v, .5, 5.2, .5, 0xe4e0d8); }
    const pm = new THREE.Mesh(pb.build(), stone); pm.position.set(x, 0, z); pm.rotation.y = a; pm.castShadow = pm.receiveShadow = true; scene.add(pm); L.north = [x, z]; const v = at(0, 112); L.northView = [v[0], v[1], Math.atan2(x - v[0], z - v[1])];
  }
  { // 县政府 flag, roundabout garden
    const [x, z] = ll(115.14917, 38.6952); extra.cyl(x, 8, z, .1, .06, 16, 0xe6e6e6, 8); extra.box(x + 1.5, 14.9, z, 2.9, 1.9, .05, 0xd8201a); extra.box(x, .4, z, 4, .8, 4, 0xd8d3c8);
  }
  // 晒辣椒: red pepper laid out to dry beside village lanes
  { const b = new Builder(), r = rng(88); L.drying = []; for (const [n, x, z] of city.places) { if (!/村/.test(n) || r() < .45) continue; for (let t = 0; t < 30; t++) { const X = x + (r() - .5) * 260, Z = z + (r() - .5) * 260; if (city.blocked(X, Z) || city.blocked(X + 7, Z + 4) || city.blocked(X - 7, Z - 4) || city.blocked(X + 7, Z - 4) || city.blocked(X - 7, Z + 4)) continue; const q = city.grid.near(X, Z, 25); if (!q || q.d < 8) continue; for (let k = 0; k < 3; k++) { const ox = X + (k - 1) * 4.6; b.poly([ox - 2, Z - 5, ox + 2, Z - 5, ox + 2, Z + 5, ox - 2, Z + 5], 0, 2, 0xffffff); } L.drying.push([X, Z, n]); break; } }
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#8f1410'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 2600; i++) { g.save(); g.translate(r() * 256, r() * 256); g.rotate(r() * 7); g.fillStyle = `rgb(${150 + r() * 100},${10 + r() * 34},${10 + r() * 16})`; g.beginPath(); g.ellipse(0, 0, 9, 2.6, 0, 0, 7); g.fill(); g.restore(); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; flat(lawn, new THREE.MeshStandardMaterial({ map: T.field('grass'), roughness: 1 })); flat(pv, new THREE.MeshStandardMaterial({ map: city.tPave, roughness: .9 })); { const gb = new Builder(); for (const [p] of garden) gb.poly(p, 0, 9, 0xd6e6b4); flat(gb, new THREE.MeshStandardMaterial({ map: T.field('grass'), roughness: 1 })); } if (b.count) flat(b, new THREE.MeshStandardMaterial({ map: t, roughness: .7 })); }
  const em = new THREE.Mesh(extra.build(), stone); em.castShadow = em.receiveShadow = true; scene.add(em);
  // blue street-name plates at major junctions
  { const plates = new Map(), post = new Builder(); let c = 0; for (const l of city.lights) { const names = new Map(); for (const o of city.nodeRoads.get(l.id)) if (o.r.n && !names.has(o.r.n)) names.set(o.r.n, o); let i = 0; for (const [n, o] of names) { const q = o.r.path.at(clamp(o.s + (o.s > o.r.path.len / 2 ? -20 : 20), 0, o.r.path.len)), off = o.r.w / 2 + 1.6, x = q.x - q.dz * off, z = q.z + q.dx * off, ry = Math.atan2(-q.dz, q.dx); if (!plates.has(n)) plates.set(n, []); plates.get(n).push([x, z, ry]); post.cyl(x, 1.5, z, .05, .05, 3, 0x8b9094, 6); c++; if (++i > 1) break; } }
    for (const [n, a] of plates) { const t = T.label(n, { w: 512, h: 150, bg: '#1557a6', fg: '#ffffff' }), mt = new THREE.MeshStandardMaterial({ map: t, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0, roughness: .5 }); city.night.push([mt, .5]); const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, .5, .06), mt, a.length), o = new THREE.Object3D(); a.forEach(([x, z, ry], i) => { o.position.set(x, 2.75, z); o.rotation.y = ry; o.updateMatrix(); im.setMatrixAt(i, o.matrix); }); im.computeBoundingSphere(); scene.add(im); } if (post.count) scene.add(new THREE.Mesh(post.build(), stone)); }
  return L;
}
