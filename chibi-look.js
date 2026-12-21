// CARDRAW chibi look (커마): what the user's chibi wears and in which colours. Shared by every 3D scene that shows the
// chibi (room3d.js, vending3d.js), so a change made in the wardrobe shows everywhere. The parts are the user's own
// models in assets/3d/chibi (Chibi.mjs attaches them); this file only switches them on and off and recolours them:
//   hair:  the strand texture is near-black, so it is rebuilt on a canvas: its light and dark kept, the hue swapped
//   skin:  base_body is one flat colour, so the map gives way to the chosen colour
//   eyes:  the irises are found once in the face texture (a fill from inside each eye) and only those pixels are tinted
// game_look_save (supabase 017) checks a saved look against the same ids; colours may be any #rrggbb.
import * as THREE from 'three';

// the 8 wardrobe categories, in the order of the tabs. color: the look key the colour picker sets for that category
export const SLOTS = [
  { id: 'hair',   label: '헤어',     icon: 'ph-scissors',       color: 'hairColor', colorLabel: '머리 색' },
  { id: 'skin',   label: '피부',     icon: 'ph-hand',           color: 'skinColor', colorLabel: '피부 색' },
  { id: 'face',   label: '얼굴',     icon: 'ph-smiley',         color: 'eyeColor',  colorLabel: '눈동자 색' },
  { id: 'top',    label: '상의',     icon: 'ph-t-shirt' },
  { id: 'bottom', label: '하의',     icon: 'ph-pants' },
  { id: 'shoes',  label: '신발',     icon: 'ph-sneaker' },
  { id: 'gloves', label: '장갑',     icon: 'ph-hand-grabbing' },
  { id: 'acc',    label: '악세사리', icon: 'ph-sparkle' },
];
// what can go in each category: mesh is the chibi part (Chibi.mjs meshes key). none: the category may be left empty.
// A new part needs its GLB in assets/3d/chibi, a slot in Chibi.mjs (a hair_NN needs none), an entry here and the same id in
// supabase 017 (a hair also in 018). Only the hair worn is loaded with the chibi; the others come when picked, or when the wardrobe opens.
export const ITEMS = {
  hair:   { none: true,  list: [
    { id: 'hair_00', name: '앞머리 생머리', mesh: 'hair_00' }, { id: 'hair_01', name: '앞머리 단발', mesh: 'hair_01' },
    { id: 'hair_02', name: '반묶음 생머리', mesh: 'hair_02' }, { id: 'hair_03', name: '레이어드 웨이브', mesh: 'hair_03' },
    { id: 'hair_04', name: '댄디컷', mesh: 'hair_04' }, { id: 'hair_05', name: '웨이브 울프컷', mesh: 'hair_05' },
    { id: 'hair_06', name: '가르마컷', mesh: 'hair_06' }, { id: 'hair_07', name: '반삭', mesh: 'hair_07' }] },
  skin:   { none: false, list: [{ id: 'base', name: '기본 피부', mesh: 'base_body' }] },
  face:   { none: false, list: [{ id: 'face_00', name: '기본 얼굴', mesh: 'face_00' }] },
  top:    { none: true,  list: [{ id: 'outfit_00', name: '트레이닝 세트', mesh: 'outfit_00', covers: 'bottom' }] },
  bottom: { none: false, list: [] },
  shoes:  { none: true,  list: [{ id: 'shoes_00', name: '기본 신발', mesh: 'shoes_00' }] },
  gloves: { none: false, list: [] },
  acc:    { none: true,  list: [{ id: 'prop_heart', name: '하트', mesh: 'prop_heart' }] },
};
export const DEFAULT_LOOK = { hair: 'hair_00', hairColor: null, skin: 'base', skinColor: null, face: 'face_00', eyeColor: null,
  top: 'outfit_00', bottom: null, shoes: 'shoes_00', gloves: null, acc: 'prop_heart' };

// colours are free (any #rrggbb, picked on the page); BASE is what the model shows before one is picked,
// so the picker can start from the colour the user actually sees
export const BASE = { hairColor: '#24232b', skinColor: '#ffe1d3', eyeColor: '#2b2530' };
const HEX = /^#[0-9a-f]{6}$/;
export const isHex = v => typeof v === 'string' && HEX.test(v.toLowerCase());

export function normalizeLook(raw) {
  const src = raw && typeof raw === 'object' ? raw : {}, out = { ...DEFAULT_LOOK };
  for (const s of SLOTS) {
    if (s.id in src) {
      const v = src[s.id], spec = ITEMS[s.id];
      if (v === null ? spec.none || !spec.list.length : spec.list.some(it => it.id === v)) out[s.id] = v;
    }
    if (s.color && s.color in src) out[s.color] = isHex(src[s.color]) ? src[s.color].toLowerCase() : null;
  }
  return out;
}
// what a change costs (G); supabase 017 works the same sums out itself and refuses any other price.
// hair, skin, face: paid at every change, the part and its colour together; nothing is kept. The rest: bought once and kept.
export const CHANGE_PRICE = 10000, ITEM_PRICE = 8000, PAY_EACH = ['hair', 'skin', 'face'];
export const STARTERS = ['outfit_00', 'shoes_00', 'prop_heart'];   // everyone's from the start
export const lookChanges = (from, to) => SLOTS.filter(s => PAY_EACH.includes(s.id) && (from[s.id] !== to[s.id] || from[s.color] !== to[s.color]));
export const lookFee = (from, to) => lookChanges(from, to).length * CHANGE_PRICE;
export const itemOf = (slot, id) => ITEMS[slot]?.list.find(it => it.id === id) || null;

// ---------------------------------------------------------------- applying a look to a loaded chibi
const state = new WeakMap();                                  // chibi -> the original maps and the made textures
const lum = (d, i) => (0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]) / 255;
function pixels(tex, most = Infinity) {                         // most: the widest the copy may be
  const img = tex?.image; if (!img?.width) return null;
  const k = Math.min(1, most / img.width), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(img, 0, 0, c.width, c.height);
  return { c, g, data: g.getImageData(0, 0, c.width, c.height) };
}
function madeTexture(src, canvas) {
  const t = new THREE.CanvasTexture(canvas);
  t.flipY = src.flipY; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = src.wrapS; t.wrapT = src.wrapT;
  t.magFilter = src.magFilter; t.minFilter = src.minFilter; t.anisotropy = src.anisotropy; t.channel = src.channel;
  return t;
}
// the irises of the face texture: from a point inside each eye, every dark pixel joined to it, kept within the eye's width
// and below the upper lash line (so the outline and lashes never take the colour)
function irisMask(px) {
  const { width: W, height: H, data: d } = px.data, mask = new Uint8Array(W * H), top = Math.round(H * 0.355);
  const dark = i => d[i * 4 + 3] > 200 && lum(d, i * 4) < 0.5;
  for (const sx of [0.273, 0.723]) {
    const y0 = Math.round(H * 0.51), x0 = Math.round(W * sx);
    if (!dark(y0 * W + x0)) continue;
    let xl = x0, xr = x0;
    for (let y = top + 4; y <= y0; y += 4) {                 // the widest the iris gets between the lid and the middle
      let a = x0, b = x0;
      while (a > 0 && dark(y * W + a - 1)) a--;
      while (b < W - 1 && dark(y * W + b + 1)) b++;
      if (b - a < W * 0.3) { xl = Math.min(xl, a); xr = Math.max(xr, b); }
    }
    const st = [y0 * W + x0];
    while (st.length) {
      const i = st.pop(), x = i % W, y = (i / W) | 0;
      if (mask[i] || x < xl - 2 || x > xr + 2 || y < top || !dark(i)) continue;
      mask[i] = 1;
      if (x > 0) st.push(i - 1); if (x < W - 1) st.push(i + 1); if (y < H - 1) st.push(i + W); st.push(i - W);
    }
  }
  return mask;
}
function tint(hex) { const c = new THREE.Color(hex); c.convertLinearToSRGB(); return [c.r * 255, c.g * 255, c.b * 255]; }
// how dark and how light a hair's own strands run (its 5th and 97th percent): each model's texture has its own range
function strandRange(px) {
  const d = px.data, bins = new Uint32Array(256); let n = 0;
  for (let i = 0; i < d.length; i += 16) if (d[i + 3] > 120) { bins[Math.min(255, lum(d, i) * 255 | 0)]++; n++; }
  const at = p => { let s = 0; for (let b = 0; b < 256; b++) if ((s += bins[b]) >= n * p) return b / 255; return 1; };
  const lo = at(0.05), hi = at(0.97);
  return [lo, Math.max(0.05, hi - lo)];
}
function paintHair(h, hex) {
  if (h.hex === hex) return h.tex;
  const { src, base, range: [lo, span] } = h, out = h.g.createImageData(base.width, base.height), d = base.data, o = out.data;
  const [r, g, b] = tint(hex);
  for (let i = 0; i < d.length; i += 4) {
    const n = Math.max(0, Math.min(1, (lum(d, i) - lo) / span));   // the strands' own light and dark
    // the picked colour is the hair's own colour, as on the skin: the strands only shade it a little either way,
    // and no white is added, so a picked colour stays clear rather than greyed
    const k = 0.8 + 0.3 * n, w = n * n * 5;
    o[i] = Math.min(255, r * k + w); o[i + 1] = Math.min(255, g * k + w); o[i + 2] = Math.min(255, b * k + w); o[i + 3] = d[i + 3];
  }
  h.g.putImageData(out, 0, 0); h.hex = hex;
  if (!h.tex) h.tex = madeTexture(src, h.c); else h.tex.needsUpdate = true;
  return h.tex;
}
function colourHair(c, st, key, hex) {
  const mat = c.meshes[key]?.material; if (!mat?.map) return;
  let h = st.hairs[key];
  if (!h) { const p = pixels(mat.map, 1024); if (!p) return; h = st.hairs[key] = { orig: mat.map, src: mat.map, c: p.c, g: p.g, base: p.data, range: strandRange(p.data), tex: null, hex: null }; }
  const t = hex ? paintHair(h, hex) : h.orig;
  if (mat.map !== t) { mat.map = t; mat.needsUpdate = true; }
}
// every loaded hair in the look's colour, for the wardrobe's pictures (applyLook only paints the one worn)
export function colourHairs(c) {
  const st = state.get(c); if (!st) return;
  for (const k of Object.keys(c.meshes)) if (k.startsWith('hair_')) colourHair(c, st, k, st.look?.hairColor);
}
function paintEyes(st, hex) {
  const { src, base, mask } = st.eyes, out = new ImageData(new Uint8ClampedArray(base.data), base.width, base.height), o = out.data;
  const [r, g, b] = tint(hex);
  for (let p = 0; p < mask.length; p++) {
    if (!mask[p]) continue;
    const i = p * 4, n = Math.max(0, Math.min(1, (lum(base.data, i) - 0.07) / 0.25)), k = 0.3 + 0.95 * n;
    o[i] = Math.min(255, r * k); o[i + 1] = Math.min(255, g * k); o[i + 2] = Math.min(255, b * k);
  }
  st.eyes.g.putImageData(out, 0, 0);
  if (!st.eyes.tex) st.eyes.tex = madeTexture(src, st.eyes.c); else st.eyes.tex.needsUpdate = true;
  return st.eyes.tex;
}
function setup(c) {
  if (state.has(c)) return state.get(c);
  const m = c.meshes, st = { hairs: {}, look: null, eyes: null, skin: null };
  const fm = m.face_00?.material, fp = pixels(fm?.map);
  if (fp) st.eyes = { src: fm.map, orig: fm.map, c: fp.c, g: fp.g, base: fp.data, mask: irisMask(fp), tex: null };
  const bm = m.base_body?.material;
  if (bm) st.skin = { map: bm.map, color: bm.color.clone() };
  state.set(c, st);
  return st;
}
export const hairOf = raw => itemOf('hair', normalizeLook(raw).hair)?.mesh || null;   // the hair to load with the chibi
// onLate: called once a hair that had to be fetched first is on
export function applyLook(c, raw, onLate) {
  if (!c?.meshes) return;
  const look = normalizeLook(raw), m = c.meshes, st = setup(c), hair = hairOf(look);
  st.look = look;
  c.equip({ hair, face: true, outfit: !!look.top, shoes: !!look.shoes, prop: !!look.acc });
  if (hair && !m[hair]) c.need(hair).then(() => { if (hairOf(st.look) === hair) applyLook(c, st.look); onLate?.(); }).catch(e => console.warn('hair', e));
  else if (hair) colourHair(c, st, hair, look.hairColor);
  const fm = m.face_00?.material;
  if (fm && st.eyes) { const t = look.eyeColor ? paintEyes(st, look.eyeColor) : st.eyes.orig; if (fm.map !== t) { fm.map = t; fm.needsUpdate = true; } }
  const bm = m.base_body?.material;
  if (bm && st.skin) {
    const map = look.skinColor ? null : st.skin.map;
    if (bm.map !== map) { bm.map = map; bm.needsUpdate = true; }
    if (look.skinColor) bm.color.set(look.skinColor); else bm.color.copy(st.skin.color);
  }
  return look;
}
// the look a page shows before the server answers: the last one this browser saved
const KEY = 'cardraw.look';
export const cachedLook = () => { try { return normalizeLook(JSON.parse(localStorage.getItem(KEY) || 'null')); } catch (_) { return { ...DEFAULT_LOOK }; } };
export const cacheLook = look => { try { localStorage.setItem(KEY, JSON.stringify(normalizeLook(look))); } catch (_) {} };
