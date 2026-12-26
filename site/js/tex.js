// All textures are painted on canvases at load; no image files.
import * as THREE from 'three';
import { rng } from './util.js';

const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
let maxAniso = 8; export const setAniso = v => { maxAniso = Math.min(8, v); };
function tex(c, srgb = true, repeat = true) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = maxAniso; return t;
}
function noise(g, w, h, r, n, a, dark = '0,0,0', light = '255,255,255', s = 3) {
  for (let i = 0; i < n; i++) { g.fillStyle = `rgba(${r() < .5 ? dark : light},${r() * a})`; const q = 1 + r() * s; g.fillRect(r() * w, r() * h, q, q); }
}
function stains(g, w, h, r, n, a) {
  for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h, l = 20 + r() * 90, gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, `rgba(50,42,34,${a * r()})`); gr.addColorStop(1, 'rgba(50,42,34,0)'); g.fillStyle = gr; g.fillRect(x, y, 2 + r() * 9, l); }
}

export function asphalt() {
  const [c, g] = cv(512, 512), r = rng(1);
  g.fillStyle = '#5a5b5d'; g.fillRect(0, 0, 512, 512); noise(g, 512, 512, r, 26000, .16, '20,20,22', '190,186,178', 2);
  for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(38,38,42,${.1 + r() * .16})`; g.fillRect(r() * 420, r() * 420, 40 + r() * 90, 30 + r() * 70); }
  g.strokeStyle = 'rgba(28,28,30,.55)'; g.lineWidth = 1.4;
  for (let i = 0; i < 9; i++) { let x = r() * 512, y = r() * 512; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 14; k++) g.lineTo(x += (r() - .5) * 34, y += (r() - .4) * 26); g.stroke(); }
  return tex(c);
}
export function paving() {
  const [c, g] = cv(256, 256), r = rng(2);
  g.fillStyle = '#8e8a82'; g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const v = 150 + r() * 34; const red = (x === 3 || x === 4); g.fillStyle = red ? `rgb(${v + 28},${v + 4},${v - 52})` : `rgb(${v},${v - 4},${v - 12})`; g.fillRect(x * 32 + 1, y * 32 + 1, 30, 30); }
  noise(g, 256, 256, r, 5000, .12); return tex(c);
}
export function concrete() {
  const [c, g] = cv(256, 256), r = rng(3);
  g.fillStyle = '#c9c6bf'; g.fillRect(0, 0, 256, 256); noise(g, 256, 256, r, 9000, .14);
  for (let i = 0; i < 14; i++) { g.fillStyle = `rgba(80,76,70,${r() * .14})`; g.beginPath(); g.ellipse(r() * 256, r() * 256, 10 + r() * 34, 6 + r() * 22, r() * 3, 0, 7); g.fill(); }
  g.strokeStyle = 'rgba(70,66,60,.3)'; g.strokeRect(0, 0, 256, 256); return tex(c);
}
export function ribbed() {
  const [c, g] = cv(128, 128);
  for (let x = 0; x < 128; x++) { const k = x % 32, v = k < 5 ? 255 : k < 8 ? 150 : 214; g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(x, 0, 1, 128); }
  g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 126, 128, 2); return tex(c);
}
export function greyTile() {
  const [c, g] = cv(128, 128), r = rng(5);
  g.fillStyle = '#6a6e70'; g.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, '#34383b'); gr.addColorStop(.3, '#8f9597'); gr.addColorStop(.55, '#6b7073'); gr.addColorStop(.7, '#2c3033'); gr.addColorStop(1, '#3d4144'); g.fillStyle = gr; g.fillRect(x, 0, 16, 128); }
  g.fillStyle = 'rgba(15,18,20,.4)'; for (let y = 0; y < 128; y += 16) g.fillRect(0, y, 128, 2);
  noise(g, 128, 128, r, 900, .2); return tex(c);
}
// white road railing, 3 m wide: posts, two rails, bars, a yellow reflector
export function railing() {
  const [c, g] = cv(512, 192); g.clearRect(0, 0, 512, 192); g.fillStyle = '#eef1f3'; g.fillRect(0, 22, 512, 13); g.fillRect(0, 142, 512, 11); for (let x = 14; x < 512; x += 28) g.fillRect(x, 30, 8, 118); g.fillStyle = '#dfe4e7'; g.fillRect(0, 4, 20, 188); g.fillRect(498, 4, 14, 188); g.fillStyle = '#2f6fb5'; g.fillRect(0, 60, 20, 22); g.fillStyle = '#f0b429'; g.fillRect(0, 92, 20, 14); return tex(c);
}
export function field(kind) {
  const [c, g] = cv(256, 256), r = rng(9 + kind.length);
  const base = { farm: '#5d7434', pepper: '#4c6a2f', grass: '#6b8244', earth: '#94826a', yard: '#a09684' }[kind];
  g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  if (kind === 'farm' || kind === 'pepper') for (let y = 0; y < 256; y += 16) {
    g.fillStyle = 'rgba(112,88,56,.75)'; g.fillRect(0, y + 11, 256, 5);
    for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${40 + r() * 60},${90 + r() * 70},${28 + r() * 26},.7)`; g.fillRect(r() * 256, y + r() * 10, 3 + r() * 4, 3); }
    if (kind === 'pepper') for (let i = 0; i < 40; i++) { g.fillStyle = `rgb(${190 + r() * 50},${18 + r() * 26},14)`; g.fillRect(r() * 256, y + r() * 10, 2.4, 4); }
  } else noise(g, 256, 256, r, 9000, .2, '40,46,18', kind === 'grass' ? '160,178,96' : '206,190,160', 3);
  return tex(c);
}
export function ballast(slab) { // slab: the concrete track of the high-speed line
  const [c, g] = cv(256, 256), r = rng(13);
  g.fillStyle = slab ? '#a9a8a3' : '#7c756c'; g.fillRect(0, 0, 256, 256); slab ? noise(g, 256, 256, r, 2600, .1, '70,70,68', '215,214,208', 3) : noise(g, 256, 256, r, 9000, .4, '40,36,32', '190,180,168', 4);
  if (slab) { g.fillStyle = '#bdbcb7'; g.fillRect(58, 0, 140, 256); g.fillStyle = '#7d7c78'; g.fillRect(56, 0, 2, 256); g.fillRect(198, 0, 2, 256); for (let y = 0; y < 256; y += 32) { g.fillStyle = '#a3a29d'; g.fillRect(58, y, 140, 2); for (const x of [89, 163]) { g.fillStyle = '#5d5b57'; g.fillRect(x - 7, y + 9, 17, 8); } } }
  // u across a 5 m bed, sleepers every 0.6 m
  if (!slab) for (let y = 0; y < 256; y += 32) { g.fillStyle = '#b1aba0'; g.fillRect(62, y + 6, 132, 14); }
  for (const x of [89, 163]) { g.fillStyle = '#4a3529'; g.fillRect(x - 1, 0, 6, 256); g.fillStyle = '#d3d3d2'; g.fillRect(x, 0, 3, 256); }
  return tex(c);
}

// facade pair: colour + night-emissive. 4 bays x 4 floors, 1024 square.
function facade(paint) {
  const [c, g] = cv(1024, 1024), [e, m] = cv(1024, 1024), r = rng(77);
  m.fillStyle = '#000'; m.fillRect(0, 0, 1024, 1024);
  paint(g, m, r); return { map: tex(c), emissiveMap: tex(e) };
}
const warm = r => ['#ffd48a', '#ffe3b0', '#ffc46b', '#f4ecd8', '#cfe0f5'][r() * 5 | 0];
function glass(g, x, y, w, h, r, base = [70, 92, 108]) {
  const gr = g.createLinearGradient(x, y, x + w * .6, y + h), k = r() * 26;
  gr.addColorStop(0, `rgb(${base[0] + 70 + k},${base[1] + 78 + k},${base[2] + 84 + k})`); gr.addColorStop(.5, `rgb(${base[0] + k},${base[1] + k},${base[2] + k})`); gr.addColorStop(1, `rgb(${base[0] - 24},${base[1] - 22},${base[2] - 18})`);
  g.fillStyle = gr; g.fillRect(x, y, w, h);
}
const lit = (m, x, y, w, h, r, p) => { if (r() < p) { m.globalAlpha = .55 + r() * .45; m.fillStyle = warm(r); m.fillRect(x, y, w, h); m.globalAlpha = 1; } };

export const walkup = () => facade((g, m, r) => {
  g.fillStyle = '#e6dfd0'; g.fillRect(0, 0, 1024, 1024); noise(g, 1024, 1024, r, 20000, .07);
  for (let f = 0; f < 4; f++) for (let b = 0; b < 4; b++) {
    const x = b * 256, y = f * 256;
    g.fillStyle = 'rgba(120,108,92,.35)'; g.fillRect(x, y + 246, 256, 6);
    if (b % 2 === 0) { // enclosed balcony
      g.fillStyle = '#f4f1ea'; g.fillRect(x + 22, y + 34, 212, 206); g.fillStyle = '#d5cdbd'; g.fillRect(x + 22, y + 172, 212, 68);
      for (let k = 0; k < 4; k++) { glass(g, x + 30 + k * 50, y + 44, 44, 122, r); lit(m, x + 30 + k * 50, y + 44, 44, 122, r, .1); }
      if (r() < .5) lit(m, x + 30, y + 44, 194, 122, r, .75);
      if (r() < .5) { const cs = ['#b9443c', '#4d6f9c', '#e3c25c', '#ece7dc', '#58785c']; for (let k = 0; k < 4; k++) { g.fillStyle = cs[r() * 5 | 0]; g.globalAlpha = .6; g.fillRect(x + 40 + k * 44, y + 62, 22, 50 + r() * 34); g.globalAlpha = 1; } }
    } else {
      g.fillStyle = '#f7f5ef'; g.fillRect(x + 62, y + 56, 132, 134); glass(g, x + 70, y + 64, 54, 118, r); glass(g, x + 130, y + 64, 56, 118, r);
      g.fillStyle = '#bcb2a0'; g.fillRect(x + 54, y + 190, 148, 9); if (r() < .42) lit(m, x + 70, y + 64, 116, 118, r, 1);
      if (r() < .75) { g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x + 208, y + 134, 44, 40); g.fillStyle = '#eceae4'; g.fillRect(x + 204, y + 128, 44, 38); g.strokeStyle = '#8d8a83'; g.lineWidth = 2; g.beginPath(); g.arc(x + 219, y + 147, 13, 0, 7); g.stroke(); }
    }
  }
  stains(g, 1024, 1024, r, 60, .34);
});
export const tower = () => facade((g, m, r) => {
  g.fillStyle = '#d9c6a6'; g.fillRect(0, 0, 1024, 1024);
  g.fillStyle = '#a4745a'; g.fillRect(0, 0, 60, 1024); g.fillRect(512, 0, 60, 1024); noise(g, 1024, 1024, r, 14000, .06);
  for (let f = 0; f < 4; f++) {
    const y = f * 256; g.fillStyle = '#efe6d4'; g.fillRect(0, y + 236, 1024, 16);
    for (let b = 0; b < 2; b++) {
      const x = b * 512; g.fillStyle = '#33383d'; g.fillRect(x + 92, y + 40, 196, 192); for (let k = 0; k < 3; k++) glass(g, x + 97 + k * 64, y + 45, 58, 124, r, [58, 86, 104]);
      g.fillStyle = '#e8dcc4'; g.fillRect(x + 92, y + 176, 196, 56); lit(m, x + 97, y + 45, 186, 124, r, .5);
      g.fillStyle = '#2e3338'; g.fillRect(x + 344, y + 60, 112, 138); glass(g, x + 349, y + 65, 49, 128, r, [58, 86, 104]); glass(g, x + 402, y + 65, 49, 128, r, [58, 86, 104]); lit(m, x + 349, y + 65, 102, 128, r, .42);
      g.fillStyle = '#7f776a'; g.fillRect(x + 466, y + 120, 36, 70); g.fillStyle = '#5b554b'; for (let q = 0; q < 8; q++) g.fillRect(x + 468, y + 124 + q * 8, 32, 3);
    }
  }
  stains(g, 1024, 1024, r, 22, .15);
});
// rows (top to bottom): brick, cream render, white tile, grey cement. one storey each
export const bungalow = (gate = true) => facade((g, m, r) => {
  for (let f = 0; f < 4; f++) {
    const y = f * 256;
    if (f === 0) { g.fillStyle = '#9c5a42'; g.fillRect(0, y, 1024, 256); for (let q = 0; q < 32; q++) for (let k = 0; k < 44; k++) { const v = r() * 34; g.fillStyle = `rgb(${142 + v},${74 + v * .7},${52 + v * .5})`; g.fillRect(k * 24 + (q % 2) * 12 - 6, y + q * 8, 22.5, 6.6); } }
    else { g.fillStyle = ['', '#e2d3b2', '#ecebe6', '#b3aea4'][f]; g.fillRect(0, y, 1024, 256); if (f === 2) { g.strokeStyle = 'rgba(150,150,150,.4)'; for (let k = 0; k < 1024; k += 16) { g.beginPath(); g.moveTo(k, y); g.lineTo(k, y + 256); g.stroke(); } for (let k = 0; k < 256; k += 10) { g.beginPath(); g.moveTo(0, y + k); g.lineTo(1024, y + k); g.stroke(); } } }
    g.fillStyle = '#6d675d'; g.fillRect(0, y + 226, 1024, 30);
    for (let b = 0; b < 4; b++) {
      const x = b * 256;
      if (gate && b === 1) { // iron gate with couplets
        g.fillStyle = '#7d1f1a'; g.fillRect(x + 40, y + 30, 176, 226); g.fillStyle = '#a62b22'; g.fillRect(x + 48, y + 54, 76, 200); g.fillRect(x + 132, y + 54, 76, 200);
        g.fillStyle = '#d9b14a'; for (let i = 0; i < 3; i++) for (let k = 0; k < 6; k++) { g.beginPath(); g.arc(x + 62 + i * 24, y + 76 + k * 30, 3.6, 0, 7); g.arc(x + 146 + i * 24, y + 76 + k * 30, 3.6, 0, 7); g.fill(); }
        g.fillStyle = '#d3281e'; g.fillRect(x + 14, y + 52, 22, 170); g.fillRect(x + 220, y + 52, 22, 170); g.fillRect(x + 60, y + 6, 136, 22);
        for (const cx of [86, 170]) { g.save(); g.translate(x + cx, y + 140); g.rotate(Math.PI / 4); g.fillStyle = '#e5352a'; g.fillRect(-22, -22, 44, 44); g.restore(); g.fillStyle = '#ffdb70'; g.font = '700 30px "Noto Sans SC",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('福', x + cx, y + 141); }
        g.fillStyle = '#ffdb70'; g.font = '700 17px "Noto Sans SC",sans-serif'; g.textAlign = 'center'; '春回大地千山秀'.split('').forEach((t, i) => g.fillText(t, x + 25, y + 66 + i * 23)); '福满人间万户新'.split('').forEach((t, i) => g.fillText(t, x + 231, y + 66 + i * 23)); g.fillText('家 和 万 事 兴', x + 128, y + 18);
      } else {
        g.fillStyle = '#e9e6de'; g.fillRect(x + 58, y + 62, 140, 118); for (let k = 0; k < 3; k++) glass(g, x + 64 + k * 44, y + 68, 40, 106, r); if (r() < .5) lit(m, x + 64, y + 68, 128, 106, r, 1); g.fillStyle = '#90887a'; g.fillRect(x + 52, y + 180, 152, 8);
        g.strokeStyle = 'rgba(210,210,210,.55)'; g.lineWidth = 2; for (let k = 0; k < 9; k++) { g.beginPath(); g.moveTo(x + 64 + k * 16, y + 66); g.lineTo(x + 64 + k * 16, y + 176); g.stroke(); }
      }
    }
  }
  stains(g, 1024, 1024, r, 80, .4);
});
export const upper = () => facade((g, m, r) => {
  const cs = ['#e8e4da', '#cfd6d8', '#e5d2b4', '#d8b9a0'];
  for (let f = 0; f < 4; f++) for (let b = 0; b < 4; b++) {
    const x = b * 256, y = f * 256; g.fillStyle = cs[f]; g.fillRect(x, y, 256, 256); g.fillStyle = 'rgba(90,82,70,.3)'; g.fillRect(x, y + 248, 256, 6);
    g.fillStyle = '#f5f4f0'; g.fillRect(x + 30, y + 54, 196, 136); for (let k = 0; k < 3; k++) glass(g, x + 38 + k * 62, y + 62, 56, 120, r, [66, 96, 120]); if (r() < .4) lit(m, x + 38, y + 62, 180, 120, r, 1);
  }
  noise(g, 1024, 1024, r, 12000, .07); stains(g, 1024, 1024, r, 46, .3);
});
export const shed = () => facade((g, m, r) => {
  for (let x = 0; x < 1024; x++) { const v = x % 32 < 5 ? 236 : x % 32 < 8 ? 178 : 220; g.fillStyle = `rgb(${v},${v + 2},${v + 3})`; g.fillRect(x, 0, 1, 1024); }
  for (let f = 0; f < 4; f++) { const y = f * 256; if (f % 2 === 0) { for (let k = 0; k < 8; k++) { glass(g, k * 128 + 8, y + 90, 112, 60, r); lit(m, k * 128 + 8, y + 90, 112, 60, r, .2); } } else { g.fillStyle = 'rgba(48,92,150,.55)'; g.fillRect(0, y + 200, 1024, 34); } }
  stains(g, 1024, 1024, r, 60, .3);
});
export const civic = () => facade((g, m, r) => {
  g.fillStyle = '#dcd4c6'; g.fillRect(0, 0, 1024, 1024); noise(g, 1024, 1024, r, 12000, .06);
  for (let f = 0; f < 4; f++) for (let b = 0; b < 4; b++) { const x = b * 256, y = f * 256; g.fillStyle = '#b9ae9c'; g.fillRect(x, y, 26, 256); g.fillStyle = '#f0ede6'; g.fillRect(x + 44, y + 46, 192, 160); for (let k = 0; k < 3; k++) glass(g, x + 50 + k * 62, y + 52, 57, 148, r, [48, 88, 128]); lit(m, x + 50, y + 52, 181, 148, r, .28); g.fillStyle = '#a8432f'; g.fillRect(x, y + 226, 256, 22); }
});
// ground-floor shopfronts, 4 variants x 1 row, u repeats
export const shopfront = () => {
  const [c, g] = cv(1024, 256), [e, m] = cv(1024, 256), r = rng(31);
  m.fillStyle = '#000'; m.fillRect(0, 0, 1024, 256); g.fillStyle = '#d9d3c7'; g.fillRect(0, 0, 1024, 256);
  for (let b = 0; b < 4; b++) {
    const x = b * 256;
    if (b === 2) { g.fillStyle = '#a9adb0'; g.fillRect(x + 12, 18, 232, 230); g.fillStyle = '#7d8286'; for (let y = 18; y < 248; y += 10) g.fillRect(x + 12, y, 232, 3); }
    else {
      g.fillStyle = '#3b3f44'; g.fillRect(x + 10, 16, 236, 232); const inn = ['#c9a86a', '#d8c7a0', '', '#b8c4b0'][b];
      for (let k = 0; k < 4; k++) { g.fillStyle = inn; g.fillRect(x + 16 + k * 57, 22, 52, 220); for (let q = 0; q < 26; q++) { g.fillStyle = `hsl(${r() * 360},${18 + r() * 26}%,${34 + r() * 26}%)`; g.fillRect(x + 18 + k * 57 + r() * 42, 60 + Math.floor(r() * 5) * 34, 8, 20); } const gr = g.createLinearGradient(x + 16 + k * 57, 22, x + 68 + k * 57, 240); gr.addColorStop(0, 'rgba(210,230,240,.45)'); gr.addColorStop(.5, 'rgba(70,90,100,.35)'); gr.addColorStop(1, 'rgba(30,40,46,.6)'); g.fillStyle = gr; g.fillRect(x + 16 + k * 57, 22, 52, 220); m.fillStyle = ['#ffd9a0', '#fff0d2', '', '#e4f0ff'][b]; m.globalAlpha = .75; m.fillRect(x + 16 + k * 57, 22, 52, 220); m.globalAlpha = 1; }
      g.fillStyle = 'rgba(214,40,30,.9)'; g.fillRect(x + 73, 110, 100, 16);
    }
  }
  stains(g, 1024, 256, r, 14, .3); return { map: tex(c), emissiveMap: tex(e) };
};

// generic trades, not real businesses
export const SIGNS = ['望都辣椒', '辣椒酱专卖', '驴肉火烧', '牛肉罩饼', '正宗板面', '安国药膳', '饺子馆', '烧烤涮肚', '羊汤烧饼', '家常菜馆', '早点包子', '兰州拉面', '便民超市', '烟酒副食', '水果蔬菜', '鲜肉水产', '粮油批发', '干果炒货', '五金建材', '水暖洁具', '电动车行', '汽车维修', '轮胎补胎', '农资种子', '手机维修', '数码通讯', '家电城', '窗帘布艺', '服装鞋帽', '童装童鞋', '美容美发', '理发店', '中医诊所', '大药房', '口腔诊所', '眼镜店', '文具书店', '打字复印', '照相馆', '鲜花礼品', '蛋糕房', '奶茶饮品', '太极拳馆', '健身房', '幼儿托管', '驾校报名', '房产中介', '快递驿站', '农村信用', '粮食收购', '废品回收', '门窗加工', '家具广场', '宾馆住宿', '洗浴中心', '婚庆礼仪', '彩票站', '台球室', '网吧', '棋牌茶社', '修鞋配钥匙', '馒头面条', '豆腐坊', '香油坊'];
export function signs() {
  const [c, g] = cv(2048, 2048);
  const sty = [['#c3201a', '#ffe27a'], ['#c3201a', '#ffffff'], ['#1d4f9c', '#ffffff'], ['#0f7a46', '#ffffff'], ['#f3c62e', '#b0140f'], ['#f4f1ea', '#c3201a'], ['#26282c', '#ffd98a'], ['#d8541c', '#ffffff']];
  SIGNS.forEach((t, i) => {
    const x = (i % 4) * 512, y = Math.floor(i / 4) * 128, [bg, fg] = sty[(i * 5 + (i >> 2)) % 8];
    g.fillStyle = bg; g.fillRect(x, y, 512, 128); g.strokeStyle = fg; g.globalAlpha = .5; g.lineWidth = 4; g.strokeRect(x + 7, y + 7, 498, 114); g.globalAlpha = 1;
    g.fillStyle = fg; g.font = '900 82px "Noto Sans SC","Noto Sans CJK SC","PingFang SC","Microsoft YaHei",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + 256, y + 69, 470);
  });
  return tex(c, true, false);
}
export function label(text, { bg = '#b3201a', fg = '#ffe9a8', w = 1024, h = 192, font = '900', vertical = false, border = true } = {}) {
  const [c, g] = cv(vertical ? h : w, vertical ? w : h), W = c.width, H = c.height;
  g.fillStyle = bg; g.fillRect(0, 0, W, H); if (border) { g.strokeStyle = fg; g.lineWidth = 6; g.strokeRect(10, 10, W - 20, H - 20); }
  g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; const f = s => `${font} ${s}px "Noto Serif SC","Noto Serif CJK SC","Songti SC","SimSun",serif`;
  if (vertical) { const s = Math.min(W * .7, H / text.length * .86); g.font = f(s); [...text].forEach((t, i) => g.fillText(t, W / 2, H * (i + .5) / text.length)); }
  else { g.font = f(H * .62); g.fillText(text, W / 2, H * .54, W * .92); }
  const t = tex(c, true, false); return t;
}
export function leaf() {
  const [c, g] = cv(256, 256), r = rng(41);
  for (let i = 0; i < 260; i++) { const a = r() * 7, d = Math.sqrt(r()) * 112, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, v = r(); g.save(); g.translate(x, y); g.rotate(r() * 7); g.fillStyle = `rgb(${96 + v * 92},${126 + v * 88},${54 + v * 50})`; g.beginPath(); g.ellipse(0, 0, 11, 5.6, 0, 0, 7); g.fill(); g.strokeStyle = 'rgba(40,60,20,.45)'; g.beginPath(); g.moveTo(-10, 0); g.lineTo(10, 0); g.stroke(); g.restore(); }
  const t = tex(c, true, false); return t;
}
export function glow() {
  const [c, g] = cv(128, 128), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.25, 'rgba(255,255,255,.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  return tex(c, true, false);
}
export function rippleNormal() {
  const N = 128, [c, g] = cv(N, N), id = g.createImageData(N, N), T = Math.PI * 2 / N;
  const h = (x, y) => Math.sin((x * 3 + y) * T) + .7 * Math.sin((x - 4 * y) * T + 1) + .5 * Math.sin((5 * x + 6 * y) * T + 2) + .3 * Math.sin((9 * x - 7 * y) * T);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; id.data[i] = 128 + (h(x - 1, y) - h(x + 1, y)) * 60; id.data[i + 1] = 128 + (h(x, y - 1) - h(x, y + 1)) * 60; id.data[i + 2] = 255; id.data[i + 3] = 255; }
  g.putImageData(id, 0, 0); return tex(c, false);
}
