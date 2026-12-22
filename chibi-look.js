// CARDRAW chibi look (커마): what the user's chibi wears and in which colours. Shared by every 3D scene that shows the
// chibi (room3d.js, vending3d.js), so a change made in the wardrobe shows everywhere. The parts are the user's own
// models in assets/3d/chibi (Chibi.mjs attaches them); this file only switches them on and off and recolours them:
//   hair:  the strand texture is near-black, so it is rebuilt on a canvas: its light and dark kept, the hue swapped
//   skin:  base_body is one flat colour, so the map gives way to the chosen colour
//   eyes:  each face has a picture that marks its irises, and only those pixels are tinted; the eyes (open, half shut,
//          shut) and the blush are layers of their own, so it blinks and each moves on its own (tools/chibi_faces.py draws them)
// game_look_save (supabase 017) checks a saved look against the same ids; colours may be any #rrggbb.
import * as THREE from 'three';

// the 8 wardrobe categories, in the order of the tabs. color: the look key the colour picker sets for that category;
// places: the look keys of its position sliders (PLACES)
export const SLOTS = [
  { id: 'hair',   label: '헤어',     icon: 'ph-scissors',       color: 'hairColor', colorLabel: '머리 색' },
  { id: 'skin',   label: '피부',     icon: 'ph-hand',           color: 'skinColor', colorLabel: '피부 색' },
  { id: 'face',   label: '얼굴',     icon: 'ph-smiley',         color: 'eyeColor',  colorLabel: '눈동자 색', places: ['eyeY', 'eyeX', 'blushY', 'blushX'] },
  { id: 'top',    label: '상의',     icon: 'ph-t-shirt' },
  { id: 'bottom', label: '하의',     icon: 'ph-pants' },
  { id: 'shoes',  label: '신발',     icon: 'ph-sneaker' },
  { id: 'gloves', label: '장갑',     icon: 'ph-hand-grabbing' },
  { id: 'acc',    label: '악세사리', icon: 'ph-sparkle' },
];
// where a part of the face sits, in whole steps from where it was drawn: Y up (+) or down (-), X the two sides apart (+) or
// together (-), so a face stays even. supabase 017 allows the same range
export const PLACES = [{ label: '눈', y: 'eyeY', x: 'eyeX' }, { label: '볼터치', y: 'blushY', x: 'blushX' }], PLACE_MAX = 10;
// what can go in each category: mesh is the chibi part (Chibi.mjs meshes key). none: the category may be left empty.
// A new part needs its GLB in assets/3d/chibi, a slot in Chibi.mjs (a hair_NN, face_NN, top_NN, bottom_NN or shoes_NN needs none), an entry here and the
// same id in supabase 017 and a new file like 022. A face also needs a line in tools/chibi_faces.py. Only what is worn
// is loaded with the chibi; the others come when picked, or when the wardrobe opens on their tab.
export const ITEMS = {
  hair:   { none: true,  list: [
    { id: 'hair_00', name: '앞머리 생머리', mesh: 'hair_00' }, { id: 'hair_01', name: '앞머리 단발', mesh: 'hair_01' },
    { id: 'hair_02', name: '반묶음 생머리', mesh: 'hair_02' }, { id: 'hair_03', name: '레이어드 웨이브', mesh: 'hair_03' },
    { id: 'hair_04', name: '댄디컷', mesh: 'hair_04' }, { id: 'hair_05', name: '웨이브 울프컷', mesh: 'hair_05' },
    { id: 'hair_06', name: '가르마컷', mesh: 'hair_06' }, { id: 'hair_07', name: '반삭', mesh: 'hair_07' }] },
  skin:   { none: false, list: [{ id: 'base', name: '기본 피부', mesh: 'base_body' }] },
  face:   { none: false, list: [
    { id: 'face_00', name: '기본 얼굴', mesh: 'face_00' }, { id: 'face_01', name: '울상 점눈', mesh: 'face_01' },
    { id: 'face_02', name: '도도한 고양이눈', mesh: 'face_02' }, { id: 'face_03', name: '시무룩한 처진눈', mesh: 'face_03' },
    { id: 'face_04', name: '나른한 눈', mesh: 'face_04' }, { id: 'face_05', name: '초롱초롱 별눈', mesh: 'face_05' }] },
  top:    { none: true,  list: [
    { id: 'outfit_00', name: '트레이닝 재킷', mesh: 'outfit_00' }, { id: 'top_01', name: '골지 후드', mesh: 'top_01' },
    { id: 'top_02', name: '카드로우 후드집업', mesh: 'top_02' }, { id: 'top_03', name: '카고 재킷', mesh: 'top_03' }] },
  bottom: { none: true,  list: [
    { id: 'bottom_01', name: '블랙 조거 팬츠', mesh: 'bottom_01' }, { id: 'bottom_02', name: '데님 팬츠', mesh: 'bottom_02' },
    { id: 'bottom_03', name: '사이드 라인 팬츠', mesh: 'bottom_03' }, { id: 'bottom_04', name: '플리츠 스커트', mesh: 'bottom_04' },
    { id: 'bottom_05', name: '블랙 쇼츠와 스타킹', mesh: 'bottom_05' }] },
  shoes:  { none: true,  list: [
    { id: 'shoes_00', name: '기본 신발', mesh: 'shoes_00' }, { id: 'shoes_01', name: '베이지 스니커즈', mesh: 'shoes_01' },
    { id: 'shoes_02', name: '블랙 워커', mesh: 'shoes_02' }, { id: 'shoes_03', name: '레그워머 부츠', mesh: 'shoes_03' }] },
  gloves: { none: false, list: [] },
  acc:    { none: true,  list: [{ id: 'prop_heart', name: '하트', mesh: 'prop_heart' }] },
};
export const DEFAULT_LOOK = { hair: 'hair_00', hairColor: null, skin: 'base', skinColor: null, face: 'face_00', eyeColor: null, eyeY: 0, eyeX: 0, blushY: 0, blushX: 0,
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
    for (const k of s.places || []) if (Number.isInteger(src[k])) out[k] = Math.max(-PLACE_MAX, Math.min(PLACE_MAX, src[k]));
  }
  return out;
}
// what a change costs (G); supabase 017 works the same sums out itself and refuses any other price.
// hair, skin, face: paid at every change, the part, its colour and its place together; nothing is kept. The rest: bought once and kept.
export const CHANGE_PRICE = 10000, ITEM_PRICE = 8000, PAY_EACH = ['hair', 'skin', 'face'];
export const STARTERS = ['outfit_00', 'shoes_00', 'prop_heart'];   // everyone's from the start
export const lookChanges = (from, to) => SLOTS.filter(s => PAY_EACH.includes(s.id) && [s.id, s.color, ...(s.places || [])].some(k => from[k] !== to[k]));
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
// a face's own pictures beside its GLB, made by tools/chibi_faces.py: _open, _half and _shut are its brows and eyes alone,
// _blush the blush alone, _iris marks the eye colour's place (red: eyes open, green: half shut)
const picture = url => new Promise((ok, bad) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => bad(Error('no ' + url)); i.src = url; });
const STEP = 0.0038, APART = 0.0022, CLOSER = 0.003;          // metres on the face for one step up or down, apart (little room beside the eyes), together
function faceState(c, st, key) {
  let f = st.faces[key]; if (f) return f;
  const mesh = c.meshes[key], src = mesh.material.map, pos = mesh.geometry.attributes.position, uv = mesh.geometry.attributes.uv;
  const span = (a, get) => { let lo = Infinity, hi = -Infinity; for (let i = 0; i < a.count; i++) { const v = a[get](i); lo = Math.min(lo, v); hi = Math.max(hi, v); } return hi - lo; };
  const perY = span(uv, 'getY') * src.image.height / span(pos, 'getY'), perX = span(uv, 'getX') * src.image.width / span(pos, 'getX');   // pixels a metre
  // whole: the picture in the GLB, eyes and blush together, for a face left as it was made
  f = st.faces[key] = { src, perX, perY, layers: { whole: { img: src.image } }, blush: null, iris: null, made: {}, done: false, ready: null };
  const get = n => picture(c.file(`${key}_${n}`));
  // the colour needs only _iris, moving and blinking need the layers: either may fail without the other
  f.ready = Promise.allSettled([
    get('iris.png').then(img => {
      const d = pixels({ image: img }).data.data, open = [], half = [];
      for (let p = 0; p < d.length / 4; p++) { if (d[p * 4] > 127) open.push(p); if (d[p * 4 + 1] > 127) half.push(p); }
      f.iris = { open: Uint32Array.from(open), half: Uint32Array.from(half) };
    }),
    Promise.all(['open', 'half', 'shut', 'blush'].map(n => get(n + '.webp'))).then(([open, half, shut, blush]) => {
      Object.assign(f.layers, { open: { img: open }, half: { img: half }, shut: { img: shut } }); f.blush = blush;
    }),
  ]).then(all => { f.done = true; all.forEach(r => r.reason && console.warn('face', key, r.reason)); });
  return f;
}
// one layer in the eye colour, as something to draw
function eyeLayer(f, name, hex) {
  const v = f.layers[name], at = f.iris?.[name === 'whole' ? 'open' : name]; if (!hex || !at) return v.img;
  if (v.hex === hex) return v.c;
  if (!v.base) { const p = pixels({ image: v.img }); v.c = p.c; v.g = p.g; v.base = p.data; v.out = new ImageData(new Uint8ClampedArray(p.data.data), p.data.width, p.data.height); }
  const d = v.base.data, o = v.out.data, [r, g, b] = tint(hex);
  for (const p of at) {
    const i = p * 4, l = lum(d, i), n = Math.max(0, Math.min(1, (l - 0.07) / 0.25)), k = 0.3 + 0.95 * n;
    const w = Math.max(0, Math.min(1, (l - 0.42) / 0.4));    // the light caught in the eye stays white
    o[i] = r * k * (1 - w) + d[i] * w; o[i + 1] = g * k * (1 - w) + d[i + 1] * w; o[i + 2] = b * k * (1 - w) + d[i + 2] * w;
  }
  v.g.putImageData(v.out, 0, 0); v.hex = hex;
  return v.c;
}
// the face as it is worn: the blush, then the eyes over it, each in its own place, in the eye colour
function faceMap(f, which, look) {
  const hex = look?.eyeColor || null, [ey, ex, by, bx] = ['eyeY', 'eyeX', 'blushY', 'blushX'].map(k => look?.[k] || 0), asMade = which === 'open' && !ey && !ex && !by && !bx;
  if (!f.blush && which !== 'open') return f.src;
  const whole = asMade || !f.blush;
  if (whole && (!hex || !f.iris)) return f.src;
  const id = [whole ? 'whole' : '', hex, ey, ex, by, bx].join();
  const m = f.made[which] ??= {}; if (m.id === id) return m.tex;
  if (!m.g) { const c = document.createElement('canvas'); c.width = f.src.image.width; c.height = f.src.image.height; m.g = c.getContext('2d'); }
  const { width: W, height: H } = m.g.canvas;
  m.g.clearRect(0, 0, W, H);
  // each half of the picture goes its own way, so the two sides stay a mirror of each other
  const put = (img, up, wide) => {
    const y = Math.round(-up * STEP * f.perY), x = Math.round(wide * (wide > 0 ? APART : CLOSER) * f.perX), h = W / 2;
    if (!x) { m.g.drawImage(img, 0, y); return; }
    m.g.drawImage(img, 0, 0, h, H, -x, y, h, H); m.g.drawImage(img, h, 0, h, H, h + x, y, h, H);
  };
  if (!whole) put(f.blush, by, bx);
  put(eyeLayer(f, whole ? 'whole' : which, hex), whole ? 0 : ey, whole ? 0 : ex);
  m.id = id;
  if (!m.tex) m.tex = madeTexture(f.src, m.g.canvas); else m.tex.needsUpdate = true;
  return m.tex;
}
function showFace(c, st, key, which = 'open') {
  const mat = c.meshes[key]?.material; if (!mat?.map) return;
  const t = faceMap(faceState(c, st, key), which, st.look);
  if (mat.map !== t) mat.map = t;
}
// every loaded face and hair in the look's colours, eyes open, for the wardrobe's pictures (applyLook only paints what is worn)
export function colourParts(c) {
  const st = state.get(c); if (!st) return;
  for (const k of Object.keys(c.meshes)) {
    if (k.startsWith('hair_')) colourHair(c, st, k, st.look?.hairColor);
    if (k.startsWith('face_')) showFace(c, st, k);
  }
}
// the pictures of these faces, or of the one worn: resolves once they are in, or after 5 s (never fails; a face without them just does not blink)
export function facesReady(c, keys) {
  const st = setup(c);
  const all = (keys || Object.keys(c.meshes)).filter(k => k.startsWith('face_') && c.meshes[k]).map(k => faceState(c, st, k).ready);
  return Promise.race([Promise.all(all), new Promise(ok => setTimeout(ok, 5000))]);
}

// ---------------------------------------------------------------- blinking
// call once a frame. Half, shut, half again in about a sixth of a second, every 3 to 6 seconds, now and then twice.
// shut: the eyes stay closed (asleep in the showroom's beds).
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const LIDS = [['half', 0.035], ['shut', 0.115], ['half', 0.165]];
export function blink(c, dt, shut = false) {
  const st = state.get(c), key = st?.look && faceOf(st.look); if (!key || !c.meshes[key]) return;
  const b = st.blink; b.t += dt;
  let which = 'open';
  if (shut && st.faces[key]?.blush) which = 'shut';
  else if (b.t >= 0 && !calm.matches) {
    const f = st.faces[key];
    const step = f?.blush && LIDS.find(l => b.t < l[1]);
    if (step) which = step[0];
    else { b.t = b.twice || Math.random() > 0.18 ? -(3 + Math.random() * 3) : -0.12; b.twice = b.t === -0.12; }
  }
  if (which !== b.which || b.key !== key) { b.which = which; b.key = key; showFace(c, st, key, which); }
}
function setup(c) {
  if (state.has(c)) return state.get(c);
  const st = { hairs: {}, faces: {}, look: null, skin: null, blink: { t: -2, which: 'open', key: null, twice: false } };
  const bm = c.meshes.base_body?.material;
  if (bm) st.skin = { map: bm.map, color: bm.color.clone() };
  state.set(c, st);
  return st;
}
export const hairOf = raw => itemOf('hair', normalizeLook(raw).hair)?.mesh || null;   // the hair to load with the chibi
export const faceOf = raw => itemOf('face', normalizeLook(raw).face)?.mesh || 'face_00';
const CLOTHES = ['top', 'bottom', 'shoes'];
const clothesOf = look => Object.fromEntries(CLOTHES.map(s => [s, itemOf(s, look[s])?.mesh || null]));
export const wornOf = raw => ({ hair: hairOf(raw), face: faceOf(raw), ...clothesOf(normalizeLook(raw)) });   // all that loads with the chibi
// onLate: called once a part that had to be fetched first is on
export function applyLook(c, raw, onLate) {
  if (!c?.meshes) return;
  const look = normalizeLook(raw), m = c.meshes, st = setup(c), hair = hairOf(look), face = faceOf(look);
  st.look = look;
  const clothes = clothesOf(look);
  c.equip({ hair, face, ...clothes, prop: !!look.acc });
  for (const s of CLOTHES) if (clothes[s] && !m[clothes[s]]) c.need(clothes[s]).then(() => { if (st.look[s] === look[s]) applyLook(c, st.look); onLate?.(); }).catch(e => console.warn(s, e));
  if (hair && !m[hair]) c.need(hair).then(() => { if (hairOf(st.look) === hair) applyLook(c, st.look); onLate?.(); }).catch(e => console.warn('hair', e));
  else if (hair) colourHair(c, st, hair, look.hairColor);
  if (!m[face]) c.need(face).then(() => facesReady(c, [face])).then(() => { if (faceOf(st.look) === face) applyLook(c, st.look); onLate?.(); }).catch(e => console.warn('face', e));
  else {
    const f = faceState(c, st, face);
    showFace(c, st, face, st.blink.key === face ? st.blink.which : 'open');
    if (!f.done) f.ready.then(() => { if (faceOf(st.look) === face) { showFace(c, st, face); onLate?.(); } });
  }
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
