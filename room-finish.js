// room-finish.js: the showroom's wall and floor finishes (벽지·바닥), drawn on canvases in the page, no image files.
// Used by room3d.js (setFinish, the expand fill colour) and game.html through it (the swatches in 꾸미기).
// The ids must match the check in supabase/015_game_room_finish.sql. The first of each list is the room kit's own
// look (wallpaper, walnut boards): it has no canvas here. room3d keeps the kit's boards, and turns the kit's paper into a
// neutral one that any colour can go on (컬러 벽지).
// UVs from the kit: a floor tile is 0-1 over 1.5 x 1.5 m (v = 0 at the back wall), a wall segment 0-1 over 1.5 m wide
// by 2.11 m high (v = 0 at the top). So every canvas below wraps at its edges: tiles and segments sit side by side.
// Picks after the 2026 trend forecasts: hand-finished walls (limewash, Venetian plaster), warm earthy paint,
// reclaimed-wood slats; terracotta tile, decorative floors (terrazzo, checkerboard), pale oak in a chevron.
import * as THREE from 'three';

// price in gold, the same as game_finish_price in 015 (0 = the kit's own, every room has it)
export const FINISH = {
  wall: [
    { id: 'paper',      name: '컬러 벽지',       chip: '#eee6d1', price: 0, base: true, tint: 'paper' },
    { id: 'paint',      name: '컬러 페인트',     chip: '#b9a48f', price: 45000, rough: 0.88, tint: 'paint' },
    { id: 'limewash',   name: '라임워시',        chip: '#e4d8c6', price: 18000, rough: 0.92 },
    { id: 'plaster',    name: '스톤 플라스터',   chip: '#d3cfc7', price: 27000, rough: 0.5 },
    { id: 'clay',       name: '테라코타 페인트', chip: '#b97559', price: 15000, rough: 0.86 },
    { id: 'sage',       name: '세이지 판넬',     chip: '#9daa8f', price: 27000, rough: 0.8, bump: true },
    { id: 'grasscloth', name: '그라스클로스',    chip: '#c6b28c', price: 24000, rough: 0.95, bump: true },
    { id: 'zellige',    name: '젤리지 타일',     chip: '#2f6b5a', price: 36000, rough: 0.22, bump: true },
    { id: 'slat',       name: '오크 우드 슬랫',  chip: '#c39468', price: 36000, rough: 0.62, bump: true },
  ],
  floor: [
    { id: 'walnut',      name: '우드 마루',       chip: '#7b4b2d', price: 0, base: true, wood: 'walnut' },
    { id: 'carpet',      name: '컬러 카펫',       chip: '#d8cfc4', price: 36000, rough: 1, bump: true, tint: 'carpet', lift: 1.45 },
    { id: 'chevron',     name: '쉐브론',          chip: '#cfae84', price: 36000, rough: 0.55, bump: true, wood: 'oak' },
    { id: 'elm',         name: '와이드 플랭크',   chip: '#ad9070', price: 30000, rough: 0.6, bump: true, wood: 'elm' },
    { id: 'terracotta',  name: '테라코타 타일',   chip: '#bd6d48', price: 27000, rough: 0.72, bump: true },
    { id: 'microcement', name: '마이크로시멘트',  chip: '#bfb9b0', price: 24000, rough: 0.55 },
    { id: 'terrazzo',    name: '테라조',          chip: '#e4ddd2', price: 36000, rough: 0.4 },
    { id: 'marble',      name: '마블',            chip: '#ebe7e1', price: 45000, rough: 0.2 },
    { id: 'checker',     name: '체커보드',        chip: '#a8927b', price: 30000, rough: 0.38, bump: true },
  ],
};
export const PAINT_PRESETS = ['#eee6d1', '#9caf88', '#e9d8a6', '#a47864', '#2f4a3a', '#7d8fa3', '#6e2f35', '#d9c7b8', '#3b3f4a'];
export const BASE_FINISH = { wall: 'paper', floor: 'walnut' };
// the finishes with a free colour (tint) and what each starts as; each keeps its own. 'paper' is the kit's own ivory
export const BASE_TINT = { paint: '#b9a48f', paper: '#eee6d1', carpet: '#d8cfc4' };
// the wood each plank floor can be laid in (its `wood` above is what it starts as): five board tones, the joint colour,
// and how strongly the grain shows. Free to change once the floor is owned. Ids must match game_woods_ok in 015
export const WOODS = {
  walnut: { name: '월넛',   tones: ['#7b4b2d', '#6f4328', '#865535', '#663c23', '#805031'], groove: '#2f1c10', grain: 1 },
  oak:    { name: '오크',   tones: ['#d6b78f', '#cba77b', '#dcc29d', '#c49e72', '#d1b086'], groove: '#7a6046', grain: 1 },
  elm:    { name: '엘름',   tones: ['#a98a69', '#b39675', '#9e7f5f', '#b89c7c', '#a68667'], groove: '#5c4532', grain: 1 },
  ash:    { name: '애쉬',   tones: ['#cfbf9f', '#c6b592', '#d7c9ac', '#beac89', '#cbba99'], groove: '#6b5b45', grain: 1.35 },
  maple:  { name: '메이플', tones: ['#e7cda3', '#dfc296', '#edd7b2', '#d8b98b', '#e4c99d'], groove: '#99784e', grain: 0.55 },
  cherry: { name: '체리',   tones: ['#80503f', '#7a4b3b', '#865645', '#744636', '#7d4e3d'], groove: '#3f251c', grain: 0.75 },
  teak:   { name: '티크',   tones: ['#b8864f', '#ab7943', '#c4945c', '#a0703c', '#b5834b'], groove: '#5b3c1e', grain: 1 },
  wenge:  { name: '웬지',   tones: ['#48362c', '#3f2f26', '#524035', '#392a22', '#4b392e'], groove: '#1b130e', grain: 0.9 },
};
export const BASE_WOODS = Object.fromEntries(FINISH.floor.filter(f => f.wood).map(f => [f.id, f.wood]));
export const CARPET_PRESETS = ['#d8cfc4', '#efe9dd', '#a8b5a0', '#8fa3b8', '#c4a494', '#8a6a5a', '#5b6472', '#7a3b41', '#3d4a43'];
export const isHex = v => /^#[0-9a-f]{6}$/i.test(v || '');
export const finishInfo = (kind, id) => FINISH[kind]?.find(f => f.id === id) ?? null;
export const isFinish = (kind, id) => !!finishInfo(kind, id);

// ---------------------------------------------------------------- noise that wraps (value noise on a periodic lattice)
function hash(i, j, seed) {
  let n = Math.imul(i, 374761393) + Math.imul(j, 668265263) + Math.imul(seed, 144665);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}
function noise(x, y, px, py, seed) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const w = (i, j) => hash(((i % px) + px) % px, ((j % py) + py) % py, seed);
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  const a = w(xi, yi), b = w(xi + 1, yi), c = w(xi, yi + 1), d = w(xi + 1, yi + 1);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}
// u, v in 0..1 over the whole canvas; cx x cy cells at the coarsest octave; 0..1 out
function fbm(u, v, cx, cy, oct, seed) {
  let s = 0, amp = 0.5, norm = 0, f = 1;
  for (let o = 0; o < oct; o++) {
    s += amp * noise(u * cx * f, v * cy * f, cx * f, cy * f, seed + o * 31); norm += amp; amp *= 0.5; f *= 2;
  }
  return s / norm;
}
const hex = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const clamp01 = t => t < 0 ? 0 : t > 1 ? 1 : t;

// fill a canvas pixel by pixel: fn(u, v, x, y) returns [r, g, b]
function paint(W, H, fn) {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), img = g.createImageData(W, H), px = img.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const p = fn(x / W, y / H, x, y), k = (y * W + x) * 4;
    px[k] = p[0]; px[k + 1] = p[1]; px[k + 2] = p[2]; px[k + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return c;
}

// ---------------------------------------------------------------- walls: 640 x 900 over 1.5 x 2.11 m
const WW = 640, WH = 900;
const DRAW = {
  // limewash: soft cloudy brushing in warm sand, lighter where the brush lifted
  limewash: () => {
    const dk = hex('#ddd0bd'), lt = hex('#f2ebe0');
    return paint(WW, WH, (u, v, x, y) => {
      const n = fbm(u, v, 3, 4, 5, 11), b = fbm(u, v, 6, 3, 3, 23);
      const p = mix(dk, lt, clamp01((n - 0.3) * 1.5 + (b - 0.5) * 0.3));
      const g = (hash(x, y, 5) - 0.5) * 6;
      return [p[0] + g, p[1] + g, p[2] + g];
    });
  },
  // Venetian plaster in a cool stone: layered mottling with fine pale trowel veins
  plaster: () => {
    const dk = hex('#b9b4ab'), lt = hex('#e6e2db'), vein = hex('#f3f1ec');
    return paint(WW, WH, (u, v) => {
      const n = fbm(u, v, 4, 5, 5, 41), m = fbm(u, v, 8, 10, 3, 57);
      const p = mix(dk, lt, clamp01((n - 0.3) * 2.1));
      return mix(p, vein, (1 - Math.min(1, Math.abs(m - 0.5) * 18)) * 0.55);
    });
  },
  // a warm terracotta paint, flat with the faint texture a roller leaves
  clay: () => {
    const dk = hex('#ac6a50'), lt = hex('#c2805f');
    return paint(WW, WH, (u, v, x, y) => {
      const p = mix(dk, lt, clamp01((fbm(u, v, 5, 7, 4, 71) - 0.25) * 1.6));
      const g = (hash(x, y, 9) - 0.5) * 5;
      return [p[0] + g, p[1] + g, p[2] + g];
    });
  },
  // reclaimed oak slats, floor to ceiling: 24 across a segment, a dark gap behind each
  slat: () => {
    const N = 24, gap = hex('#2c221b'), tones = ['#c59a6c', '#b98b5f', '#cfa679', '#b48357', '#c89f73'].map(hex);
    return paint(WW, WH, (u, v) => {
      const s = u * N, i = Math.floor(s), f = s - i;
      if (f > 0.84) return gap;
      const base = tones[Math.floor(hash(i, 0, 3) * tones.length)];
      const grain = fbm(u, v, N * 6, 2, 3, 81 + i);
      const edge = Math.min(f, 0.84 - f) / 0.84;              // round off the slat's long edges
      const shade = 0.82 + 0.18 * Math.min(1, edge * 9);
      const p = mix(base, mix(base, gap, 0.35), clamp01((grain - 0.45) * 2.2));
      return [p[0] * shade, p[1] * shade, p[2] * shade];
    });
  },
};

Object.assign(DRAW, {
  // 컬러 페인트: a near-white roller texture; the material's colour gives it the chosen paint, so a new colour is instant
  paint: () => paint(WW, WH, (u, v, x, y) => {
    const n = 236 + (fbm(u, v, 6, 8, 3, 141) - 0.5) * 16 + (hash(x, y, 7) - 0.5) * 6;
    return [n, n, n];
  }),
  // sage green paint above a panelled wainscot: two framed panels per segment under a chair rail at 95 cm
  sage: () => {
    const top = hex('#9eab90'), panel = hex('#a5b298'), dark = hex('#748069'), lite = hex('#c3ceb6');
    const yr = Math.round(WH * (1 - 0.95 / 2.11)), RAIL = 16, M = 30, half = WW / 2;
    return paint(WW, WH, (u, v, x, y) => {
      const n = (fbm(u, v, 5, 7, 3, 151) - 0.5) * 10;
      const add = p => [p[0] + n, p[1] + n, p[2] + n];
      if (y < yr) return add(top);
      if (y < yr + RAIL) { const k = (y - yr) / RAIL; return add(k < 0.2 ? lite : k > 0.8 ? dark : mix(lite, panel, 0.6)); }
      const px = x % half, py = y - yr - RAIL, ph = WH - yr - RAIL - 14;
      const inX = px > M && px < half - M, inY = py > M * 0.8 && py < ph - M * 0.4;
      if (inX && inY) {
        const ex = Math.min(px - M, half - M - px), ey = Math.min(py - M * 0.8, ph - M * 0.4 - py);
        if (ex < 3 || ey < 3) return add(px - M < 3 || py - M * 0.8 < 3 ? dark : lite);   // the panel's shadowed and lit edges
        return add(mix(panel, dark, 0.06));
      }
      return add(panel);
    });
  },
  // grasscloth: woven natural fibre, fine horizontal strands with a faint warp
  grasscloth: () => {
    const lo = hex('#b39d76'), hi = hex('#d6c5a2');
    return paint(WW, WH, (u, v, x, y) => {
      const row = Math.floor(y / 2.5), strand = hash(row, 0, 161);
      const along = fbm(u, v, 10, 360, 2, 171 + (row % 7));
      let p = mix(lo, hi, clamp01(strand * 0.6 + along * 0.5 - 0.05));
      if (x % 9 === 0) p = mix(p, lo, 0.25);
      return p;
    });
  },
  // zellige: small glazed tiles in deep green, each one uneven, glaze pooling darker at the edges
  zellige: () => {
    const N = 15, S = WW / N, grout = hex('#e7e0d3'), tones = ['#2f6b5a', '#2a5f50', '#357563', '#285a4c', '#3a7a68', '#2c6555'].map(hex);
    return paint(WW, WH, (u, v, x, y) => {
      const i = Math.floor(x / S), j = Math.floor(y / S), fx = x - i * S, fy = y - j * S;
      const e = Math.min(fx, S - fx, fy, S - fy);
      if (e < 2.2) return grout;
      const base = tones[Math.floor(hash(i, j, 181) * tones.length)];
      const m = fbm(u, v, 30, 42, 3, 191);
      const p = mix(mix(base, [10, 30, 25], 0.3), mix(base, [210, 235, 225], 0.22), clamp01(m * 1.2 - 0.1));
      const sh = 0.8 + 0.2 * Math.min(1, (e - 2.2) / 7);
      return [p[0] * sh, p[1] * sh, p[2] * sh];
    });
  },
});

// ---------------------------------------------------------------- floors: 1024 square over 1.5 x 1.5 m
const FS = 1024;
Object.assign(DRAW, {
  // 컬러 카펫: a short cut pile, near white so the material's colour dyes it. Tufts a few millimetres wide, and broad soft
  // patches where the pile leans the other way, which is what still reads from the room's distance
  carpet: () => paint(FS, FS, (u, v, x, y) => {
    const tuft = noise(u * 205, v * 205, 205, 205, 301), lean = fbm(u, v, 5, 5, 3, 311), nap = fbm(u, v, 48, 48, 2, 321);
    const n = 216 + (tuft - 0.5) * 34 + (lean - 0.5) * 16 + (nap - 0.5) * 38 + (hash(x, y, 331) - 0.5) * 22;
    return [n, n, n];
  }),
  // handmade terracotta squares, 5 across a tile (30 cm), each fired a little differently
  terracotta: () => {
    const N = 5, S = FS / N, grout = hex('#d8cab6'), dk = hex('#8e4a30'), lt = hex('#e09a72');
    const tones = ['#b9633f', '#c67148', '#ac5d3b', '#cd8157', '#bf6a44'].map(hex);
    return paint(FS, FS, (u, v, x, y) => {
      const i = Math.floor(x / S), j = Math.floor(y / S), fx = x - i * S, fy = y - j * S;
      const e = Math.min(fx, S - fx, fy, S - fy);
      if (e < 3) return grout;
      const base = tones[Math.floor(hash(i, j, 21) * tones.length)];
      const p = mix(mix(base, dk, 0.35), mix(base, lt, 0.3), fbm(u, v, 12, 12, 4, 33 + i * 7 + j));
      const sh = 0.84 + 0.16 * Math.min(1, (e - 3) / 10);
      return [p[0] * sh, p[1] * sh, p[2] * sh];
    });
  },
  // terrazzo: warm off-white with chips of terracotta, sage, charcoal and stone
  terrazzo: () => {
    const lo = hex('#ddd5c8'), hi = hex('#efe9df');
    const c = paint(FS, FS, (u, v) => mix(lo, hi, clamp01((fbm(u, v, 6, 6, 4, 61) - 0.3) * 1.8)));
    const g = c.getContext('2d');
    const chips = ['#c46f4c', '#d48a64', '#8f9c80', '#a8b29a', '#3d3a37', '#6b655e', '#d8c6a5', '#f7f3ec', '#a5a098'];
    let seed = 7; const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    for (let n = 0; n < 2600; n++) {
      const x = rnd() * FS, y = rnd() * FS, big = rnd() < 0.12, r = big ? 9 + rnd() * 12 : 2 + rnd() * 6;
      const sides = 5 + ((rnd() * 3) | 0), rot = rnd() * 6.3;
      g.fillStyle = chips[(rnd() * chips.length) | 0];
      for (const ox of [-FS, 0, FS]) for (const oy of [-FS, 0, FS]) {   // a chip over an edge comes round the other side
        const cx = x + ox, cy = y + oy;
        if (cx < -r || cx > FS + r || cy < -r || cy > FS + r) continue;
        g.beginPath();
        for (let k = 0; k < sides; k++) {
          const a = rot + (k / sides) * 6.283, rr = r * (0.65 + 0.35 * Math.sin(k * 2.7 + rot));
          if (k) g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); else g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
        }
        g.closePath(); g.fill();
      }
    }
    return c;
  },
  // a diagonal checkerboard in cream and cocoa, big 53 cm squares, honed stone with a thin grout line
  checker: () => {
    const p = FS / 2, cream = hex('#ece3d1'), cocoa = hex('#5f4a3b'), grout = hex('#cfc3b0');
    return paint(FS, FS, (u, v, x, y) => {
      const a = (x + y) / p, b = (x - y + FS * 4) / p, ia = Math.floor(a), ib = Math.floor(b);
      if ((a - ia) * p < 1.6 || (b - ib) * p < 1.6) return grout;
      const dark = (ia + ib) % 2 === 0, base = dark ? cocoa : cream;
      return mix(mix(base, [0, 0, 0], 0.06), mix(base, [255, 255, 255], dark ? 0.08 : 0.25), fbm(u, v, 10, 10, 4, dark ? 101 : 107));
    });
  },
});

Object.assign(DRAW, {
  // microcement: a seamless cool-warm grey, trowelled in soft overlapping clouds
  microcement: () => {
    const lo = hex('#aba59c'), hi = hex('#d0cbc3');
    return paint(FS, FS, (u, v, x, y) => {
      const n = fbm(u, v, 4, 4, 5, 231), t = fbm(u, v, 9, 9, 2, 241);
      const p = mix(lo, hi, clamp01((n - 0.3) * 1.7 + (t - 0.5) * 0.25));
      const g = (hash(x, y, 13) - 0.5) * 5;
      return [p[0] + g, p[1] + g, p[2] + g];
    });
  },
  // white marble in 75 cm slabs, soft grey-gold veining that wanders across the joints
  marble: () => {
    const base = hex('#eeebe6'), cloud = hex('#dcd6cd'), vein = hex('#9a8b78'), seam = hex('#d3ccc1');
    return paint(FS, FS, (u, v, x, y) => {
      const half = FS / 2;
      if (x % half < 1.2 || y % half < 1.2) return seam;
      const w = fbm(u, v, 3, 3, 4, 251);
      const n = fbm(u + w * 0.35, v + w * 0.2, 4, 4, 5, 261);
      let p = mix(base, cloud, clamp01((fbm(u, v, 5, 5, 3, 271) - 0.45) * 1.6));
      const vv = 1 - Math.min(1, Math.abs(n - 0.5) * 22);
      p = mix(p, vein, vv * 0.75);
      return p;
    });
  },
});

// ---------------------------------------------------------------- plank floors: the boards once, then any wood on them
// A layout is worked out once per floor (slow): for every pixel which tone its board takes, how much grain darkens it and
// how lit it is. Colouring it in with a wood is then quick, so a new wood shows at once.
const PLANKS = {
  // a chevron: 4 columns of planks cut at 45 degrees, the direction flipping every column
  chevron: put => {
    const COLS = 4, Wc = FS / COLS, ROWS = 14, P = FS / ROWS;
    for (let y = 0; y < FS; y++) for (let x = 0; x < FS; x++) {
      const col = Math.floor(x / Wc), xx = x - col * Wc, s = col % 2 ? 1 : -1;
      const t = y + s * xx + FS * 2, k = Math.floor(t / P), tm = t - k * P;
      if (xx < 1.5 || tm < 1.6) { put(x, y, 0, 1, 1); continue; }
      const grain = fbm((t % FS) / FS, xx / Wc, 40, 3, 3, 90 + col);
      const e = Math.min(xx, Wc - xx, tm, P - tm);              // a slight bevel at every edge
      put(x, y, Math.floor(hash(col, k % ROWS, 13) * 5), clamp01((grain - 0.48) * 2.4) * 0.45, 0.9 + 0.1 * Math.min(1, e / 5));
    }
  },
  // wide planks (25 cm) running left to right, the joints staggered row by row, a strong cathedral grain
  elm: put => {
    const ROWS = 6, H = FS / ROWS;
    for (let y = 0; y < FS; y++) for (let x = 0; x < FS; x++) {
      const r = Math.floor(y / H), fy = y - r * H;
      const j0 = hash(r, 1, 201) * FS, xx = (x - j0 + FS) % FS, seg = xx < FS * 0.55 ? 0 : 1;
      const jd = Math.min(xx, Math.abs(xx - FS * 0.55), FS - xx);
      if (fy < 2 || jd < 1.5) { put(x, y, 0, 1, 1); continue; }
      const g = fbm(x / FS, y / FS, 3, ROWS * 10, 4, 221 + r * 3 + seg);
      const ring = Math.abs(Math.sin((g * 7 + fy / H * 2.2) * Math.PI));
      put(x, y, Math.floor(hash(r, seg, 211) * 5), (clamp01((0.25 - ring) * 3) + clamp01((g - 0.55) * 1.5) * 0.4) * 0.5,
        0.9 + 0.1 * Math.min(1, Math.min(fy, H - fy) / 5));
    }
  },
  // the kit's own boards, read off its walnut picture (10 rows): darker than its middle tone is grain, lighter is sheen
  walnut: (put, img) => {
    const c = document.createElement('canvas'); c.width = c.height = FS;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0, FS, FS);
    const px = g.getImageData(0, 0, FS, FS).data;
    for (let y = 0; y < FS; y++) for (let x = 0; x < FS; x++) {
      const k = (y * FS + x) * 4, l = px[k] * 0.3 + px[k + 1] * 0.59 + px[k + 2] * 0.11;
      put(x, y, Math.floor(hash(Math.floor(y * 10 / FS), 0, 341) * 5), clamp01((68 - l) / 44), 1 + clamp01((l - 68) / 40) * 0.1);
    }
  },
};
const layouts = {}, planks = {};
function layoutOf(id, img) {
  if (layouts[id]) return layouts[id];
  if (!PLANKS[id] || (id === 'walnut' && !img)) return null;
  const n = FS * FS, tone = new Uint8Array(n), dark = new Uint8Array(n), lit = new Uint8Array(n);
  PLANKS[id]((x, y, t, a, s) => { const k = y * FS + x; tone[k] = t; dark[k] = a * 255; lit[k] = s * 200; }, img);
  return layouts[id] = { tone, dark, lit };
}
function layWood(c, id, wood, img) {
  const lay = layoutOf(id, img), w = WOODS[wood]; if (!lay || !w) return false;
  c.width = c.height = FS;
  const g = c.getContext('2d'), out = g.createImageData(FS, FS), px = out.data, gr = hex(w.groove);
  // the kit's boards run on from tile to tile, so a full step between tones would draw stripes across the whole room
  const tones = w.tones.map(hex).map((t, i, all) => id === 'walnut' ? mix(all[0], t, 0.4) : t);
  for (let k = 0, p = 0; k < FS * FS; k++, p += 4) {
    const b = tones[lay.tone[k]], d = lay.dark[k] / 255, s = lay.lit[k] / 200;
    const a = Math.min(1, d * (w.grain + (1 - w.grain) * d));    // a wood's own grain strength; the joints (1) stay as they are
    px[p] = (b[0] + (gr[0] - b[0]) * a) * s; px[p + 1] = (b[1] + (gr[1] - b[1]) * a) * s; px[p + 2] = (b[2] + (gr[2] - b[2]) * a) * s; px[p + 3] = 255;
  }
  g.putImageData(out, 0, 0);
  return true;
}
const woodOf = (f, woods) => WOODS[woods?.[f.id]] ? woods[f.id] : f.wood;
// one texture per plank floor, coloured again when the wood changes. null: the kit's own picture is the one to use
export function woodTexture(id, woods, anisotropy, img) {
  const f = finishInfo('floor', id); if (!f?.wood) return null;
  const wood = woodOf(f, woods); if (f.base && wood === f.wood) return null;
  let p = planks[id];
  if (!p) {
    const c = document.createElement('canvas'); c.width = c.height = FS;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = anisotropy;
    p = planks[id] = { t, wood: null };
  }
  if (p.wood !== wood) { if (!layWood(p.t.image, id, wood, img)) return null; p.wood = wood; p.t.needsUpdate = true; }
  return p.t;
}
export function woodSwatch(id, woods, size, img) {
  const f = finishInfo('floor', id), wood = woodOf(f, woods), key = id + ':' + wood;
  if (swatches[key]) return swatches[key];
  const full = document.createElement('canvas'); if (!layWood(full, id, wood, img)) return null;
  const c = document.createElement('canvas'); c.width = c.height = size;
  c.getContext('2d').drawImage(full, 0, 0, FS / 2, FS / 2, 0, 0, size, size);
  return swatches[key] = c.toDataURL('image/png');
}

// ---------------------------------------------------------------- textures, swatches, average colours (made once)
const canvases = {}, textures = {}, swatches = {}, avgs = {};
const canvasOf = id => canvases[id] ??= DRAW[id]?.() ?? null;
export function finishTexture(kind, id, anisotropy = 1) {
  const f = finishInfo(kind, id);
  if (!f || f.base || !DRAW[id]) return null;
  if (!textures[id]) {
    const t = new THREE.CanvasTexture(canvasOf(id));
    t.colorSpace = THREE.SRGBColorSpace; t.flipY = false;        // like the kit's own textures (glTF: v = 0 at the top)
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    textures[id] = t;
  }
  if (textures[id].anisotropy < anisotropy) { textures[id].anisotropy = anisotropy; textures[id].needsUpdate = true; }
  return textures[id];
}
// a small square picture for the 꾸미기 swatch: a piece of the canvas at about its size in the room
export function finishSwatch(kind, id, size = 112) {
  const f = finishInfo(kind, id); if (!f) return null;
  if (swatches[id]) return swatches[id];
  const c = document.createElement('canvas'); c.width = c.height = size;
  const g = c.getContext('2d'), src = f.base ? null : canvasOf(id);
  if (!src) { g.fillStyle = f.chip; g.fillRect(0, 0, size, size); }
  else if (kind === 'wall') g.drawImage(src, 0, src.height * 0.2, src.width * 0.5, src.width * 0.5, 0, 0, size, size);
  else g.drawImage(src, 0, 0, src.width * 0.5, src.height * 0.5, 0, 0, size, size);
  return swatches[id] = c.toDataURL('image/png');
}
// the finish's overall colour (the expand strip fills in with it)
export function finishColor(kind, id, tints = BASE_TINT) {
  const f = finishInfo(kind, id); if (!f) return null;
  if (f.tint) return tints[f.tint];
  if (f.wood) { const w = woodOf(f, tints.woods); return w === f.wood ? f.chip : WOODS[w].tones[0]; }
  if (f.base || !DRAW[id]) return f.chip;
  if (avgs[id]) return avgs[id];
  const c = document.createElement('canvas'); c.width = c.height = 1;
  const g = c.getContext('2d'); g.drawImage(canvasOf(id), 0, 0, 1, 1);
  const [r, gg, b] = g.getImageData(0, 0, 1, 1).data;
  return avgs[id] = '#' + [r, gg, b].map(n => n.toString(16).padStart(2, '0')).join('');
}
