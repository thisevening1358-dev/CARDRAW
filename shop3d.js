// CARDRAW shop interiors (owner 2026-12-24): through a shop's door on the street (street3d.js) into its own room, walked in the same way:
// WASD or the arrow keys, Shift to run, or the thumb stick. A room has no front wall and no ceiling, so the camera can stay behind the chibi
// and look in; one leaves by walking out at the doorway in front, or by pressing it.
// assets/3d/shop-<id>.json is the one measure of a room (metres; x right, z towards the camera, 0 in the middle): its size, the doorway, where
// today's packs stand, where cards are sold, and the furniture one walks round. The model, shop-<id>.glb, is built to the same file
// (D:\\blender-mcp\\shops\\room) with the street's tools, and wears the street's surfaces; its shelves are filled with real packs and cards here.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { applyLook, blink, cachedLook, facesReady, wornOf } from './chibi-look.js?v=20261222b';
import { emotes } from './chibi-emote.js?v=20270101a';

const PLAN_V = '?v=20261229j', CHIBI = 'assets/3d/chibi/', CHIBI_V = '?v=20261222b', CHIBI_JS = '?v=20261222f';   // the chibi's addresses are the street's, so nothing is fetched twice
const SHEETS = ['wood', 'plaster', 'plants'].map(n => `assets/3d/town-${n}.webp?v=20261226f`), THUMBS = 'assets/3d/pack-thumbs', THUMBS_V = '?v=20261224a';   // the street's own addresses, too
const WALK = { rate: 2.99, speed: 0.28 * 2.99 }, RUN = { rate: 1.82, speed: 0.28 * 2.99 * 2.5 };
const BODY = 0.24, CELL = 0.1;                               // how near its middle comes to a thing; the grid ways are looked for on
const reduce = matchMedia('(prefers-reduced-motion: reduce)'), TOUCH = matchMedia('(pointer: coarse)').matches;

// a room before it is modelled: its walls and plain blocks to the plan's measures, each with its name over it (plan.draft)
function draft(plan) {
  const g = new THREE.Group(), { w, d, h } = plan.room, X = w / 2, Z = d / 2, D = plan.door, mats = new Map(), { WOOD = '#8d5f40', DARK = '#6b442e', TOP = '#b98f68', WALL = '#e8dfcc', FLOOR = '#c9a27a', GREEN = '#5c9f83', LINE = null } = plan.draft, CREAM = '#efe6d2', RED = '#c4534b', PRINT = ['#6fa8a0', '#d98a6a', '#e3c069', '#7f93b8', '#c9776f', '#efe6d2', '#86a86f'];
  const mat = c => { if (!mats.has(c)) mats.set(c, new THREE.MeshStandardMaterial({ color: c, roughness: 0.85, envMapIntensity: 0.35 })); return mats.get(c); };
  const box = (to, c, a, b, e, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(a, b, e), mat(c)); m.position.set(x, y + b / 2, z); m.castShadow = m.receiveShadow = true; to.add(m); return m; };
  const wall = (...v) => { box(g, ...v).castShadow = false; };
  wall(FLOOR, w, 0.1, d, 0, -0.1, 0); wall(WALL, w + 0.2, h, 0.1, 0, 0, -Z - 0.05); for (const s of [-1, 1]) { wall(WALL, 0.1, h, d, s * (X + 0.05), 0, 0); wall(DARK, 0.03, 0.14, d, s * (X - 0.015), 0, 0); wall(DARK, 0.05, 0.12, d, s * (X - 0.025), h - 0.12, 0); }
  wall(DARK, w, 0.12, 0.05, 0, h - 0.12, -Z + 0.025); for (const [a, b] of [[-X, D.x - D.w / 2], [D.x + D.w / 2, X]]) wall(DARK, b - a, 0.16, 0.14, (a + b) / 2, 0, Z + 0.07);
  wall(TOP, D.w, 0.04, 0.5, D.x, -0.04, Z + 0.25); wall(GREEN, D.w - 0.1, 0.012, 0.6, D.x, 0, Z - 0.32);
  let r = 5; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647, print = () => PRINT[Math.floor(rnd() * PRINT.length)];
  for (const p of plan.parts) {
    const o = new THREE.Group(); o.position.set(p.x, p.y && p.kind !== 'lamp' ? p.y : 0, p.z); o.rotation.y = (p.turn || 0) * Math.PI / 2; g.add(o); const W = p.w, H = p.h, E = p.d, F = E / 2;
    if (p.kind === 'shelf') {
      const n = Math.round(H / 0.42), step = (H - 0.12) / n; box(o, DARK, W, H, 0.03, 0, 0, -F + 0.015); for (const s of [-1, 1]) box(o, WOOD, 0.05, H, E, s * (W / 2 - 0.025), 0, 0);
      for (let i = 0; i <= n; i++) box(o, WOOD, W - 0.1, 0.035, E, 0, 0.08 + i * step - 0.035, 0);
      for (let i = 0; i < n; i++) for (let x = -W / 2 + 0.08; x < W / 2 - 0.2;) { const a = 0.1 + rnd() * 0.16; if (rnd() < 0.86) box(o, print(), a, step * (0.5 + rnd() * 0.25), E * 0.6, x + a / 2, 0.08 + i * step, 0.02); x += a + 0.012; }
    } else if (p.kind === 'counter' || p.kind === 'island') { box(o, WOOD, W - 0.06, H - 0.05, E - 0.06, 0, 0, 0); box(o, TOP, W, 0.05, E, 0, H - 0.05, 0); if (p.kind === 'island') for (let i = 0; i < 8; i++) box(o, print(), 0.2, 0.1 + rnd() * 0.14, 0.2, (i % 4 - 1.5) * 0.28, H, i < 4 ? -0.15 : 0.15); }
    else if (p.kind === 'stand') for (let i = 0; i < 4; i++) { const y = 0.3 + i * (H - 0.52) / 3, z = F - 0.1 - i * (E - 0.2) / 3; box(o, WOOD, W, y, 0.14, 0, 0, z); for (let k = 0; k < 7; k++) { const m = box(o, print(), 0.2, 0.26, 0.015, (k - 3) * W / 7.3, y, z); m.rotation.x = -0.2; } }
    else if (p.kind === 'rail') { box(o, WOOD, W, H, 0.04, 0, 0, -F + 0.02); box(o, WOOD, W, 0.55, E, 0, 0, 0); for (let i = 0; i < 18; i++) box(o, print(), 0.17, 0.3, 0.02, (i % 6 - 2.5) * 0.215, 0.7 + Math.floor(i / 6) * 0.39, -F + 0.06); }
    else if (p.kind === 'crates') for (const s of [-1, 1]) { box(o, RED, W / 2 - 0.03, 0.26, E, s * W / 4, 0, 0); for (let i = 0; i < 6; i++) box(o, print(), 0.12, H - 0.24, 0.16, s * W / 4 + (i % 3 - 1) * 0.135, 0.24, i < 3 ? -0.12 : 0.12); }
    else if (p.kind === 'capsule') for (let i = 0; i < 4; i++) { const x = (i % 2 - 0.5) * W / 2, y = i < 2 ? 0 : H / 2; box(o, i % 3 ? '#dcb04c' : RED, W / 2 - 0.02, H / 2 - 0.02, E, x, y, 0); box(o, CREAM, W / 2 - 0.1, H / 4, 0.02, x, y + H / 4 - 0.02, F); }
    else if (p.kind === 'arc') {                             // shelves bent round the middle of the room (x, z), their face p.r away, p.a degrees to either side
      const N = p.n || 8, half = p.a * Math.PI / 180, wide = 2 * Math.tan(half / N) * p.r, n = p.rows || 5, step = (H - 0.3) / n;
      for (let k = 0; k < N; k++) {
        const s = new THREE.Group(), t = ((k + 0.5) / N * 2 - 1) * half; s.position.set(Math.sin(t) * (p.r + F), 0, -Math.cos(t) * (p.r + F)); s.rotation.y = -t; o.add(s);
        box(s, DARK, wide + 0.05, H, 0.03, 0, 0, -F + 0.015); box(s, WOOD, wide, 0.22, E, 0, 0, 0); box(s, WOOD, wide + 0.03, 0.08, E, 0, H - 0.08, 0); for (const e of k ? [1] : [-1, 1]) box(s, WOOD, 0.045, H, E, e * wide / 2, 0, 0);
        if (LINE) box(s, LINE, wide, 0.02, 0.02, 0, H - 0.1, F).material = new THREE.MeshBasicMaterial({ color: LINE });
        for (let i = 0; i < n; i++) { const y = 0.22 + i * step; if (i) box(s, WOOD, wide - 0.04, 0.03, E - 0.02, 0, y - 0.03, 0); const boxes = (i + k) % 2, m = boxes ? 2 : 4; for (let q = 0; q < m; q++) box(s, print(), boxes ? wide / 2 - 0.12 : wide / 4 - 0.045, boxes ? step * 0.42 : step * 0.66, boxes ? 0.16 : 0.03, ((q + 0.5) / m - 0.5) * (wide - 0.08), y, 0.03); }
      }
    } else if (p.kind === 'desk') {                          // a counter bent towards the visitor: a slice of the ring round (x, z)
      const ring = (r1, r0, y, h1, c) => { const s = new THREE.Shape(), a0 = (-90 - p.a) * Math.PI / 180, a1 = (-90 + p.a) * Math.PI / 180; s.absarc(0, 0, r1, a0, a1, false); s.absarc(0, 0, r0, a1, a0, true); const m = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: h1, bevelEnabled: false, curveSegments: 40 }), mat(c)); m.rotation.x = -Math.PI / 2; m.position.y = y; m.castShadow = m.receiveShadow = true; o.add(m); return m; };
      ring(p.r - 0.03, p.r - E + 0.03, 0, H - 0.05, WOOD); ring(p.r, p.r - E, H - 0.05, 0.05, TOP); if (LINE) ring(p.r - 0.02, p.r - 0.04, H - 0.08, 0.02, LINE).material = new THREE.MeshBasicMaterial({ color: LINE });
    } else if (p.kind === 'drum') {                          // the round tables one sees from the street: three steps, cards leaning on each
      for (const [r1, y, h1, n] of [[p.r, 0, 0.46, 12], [p.r * 0.56, 0.46, 0.2, 7], [p.r * 0.24, 0.66, 0.16, 1]]) {
        const c = new THREE.Mesh(new THREE.CylinderGeometry(r1, r1, h1, 40), mat(WOOD)), s = new THREE.Mesh(new THREE.CylinderGeometry(r1 + 0.02, r1 + 0.02, 0.035, 40), mat(TOP)); c.position.y = y + h1 / 2; s.position.y = y + h1; for (const m of [c, s]) { m.castShadow = m.receiveShadow = true; o.add(m); }
        for (let i = 0; i < n; i++) { const q = i / n * 2 * Math.PI, e = n === 1 ? 0 : r1 - 0.12, m = box(o, print(), 0.17, 0.24, 0.012, Math.sin(q) * e, y + h1 + 0.02, Math.cos(q) * e); m.rotation.set(-0.35, q, 0, 'YXZ'); }
      }
    } else if (p.kind === 'ring') { const m = new THREE.Mesh(new THREE.TorusGeometry(p.r, 0.035, 10, 72), new THREE.MeshBasicMaterial({ color: 0xfff3da })); m.rotation.x = Math.PI / 2; m.position.y = p.y; o.position.y = 0; o.add(m); for (let i = 0; i < 3; i++) box(o, DARK, 0.008, h - p.y, 0.008, Math.sin(i * 2.094) * p.r, p.y, Math.cos(i * 2.094) * p.r); }
    else if (p.kind === 'frame') { box(o, TOP, W, H, 0.03, 0, 0, 0); box(o, print(), W - 0.07, H - 0.07, 0.034, 0, 0.035, 0.002); }
    else if (p.kind === 'bench') { box(o, TOP, W, 0.06, E, 0, H - 0.06, 0); for (const s of [-1, 1]) box(o, WOOD, 0.08, H - 0.06, E - 0.06, s * (W / 2 - 0.16), 0, 0); }
    else if (p.kind === 'till') box(o, '#77867f', W, H, E, 0, 0, 0);
    else if (p.kind === 'lamp') { const m = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.16, 24, 1, true), new THREE.MeshStandardMaterial({ color: GREEN, side: THREE.DoubleSide })); m.position.y = p.y; o.add(m); box(o, DARK, 0.012, h - p.y - 0.08, 0.012, 0, p.y + 0.08, 0); const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 16, 12), new THREE.MeshBasicMaterial({ color: 0xffe6b8 })); b.position.y = p.y - 0.05; o.add(b); }
    else { const c = new THREE.Mesh(new THREE.CylinderGeometry(p.r, p.r * 0.8, p.h || 0.32, 24), mat(p.kind === 'pail' ? '#9aa6a8' : '#b06a48')); c.position.y = (p.h || 0.32) / 2; c.castShadow = c.receiveShadow = true; o.add(c); const t = new THREE.Mesh(new THREE.SphereGeometry(p.r * 1.25, 16, 12), mat(p.kind === 'pail' ? '#e08a5a' : '#6f9a5a')); t.position.y = (p.h || 0.32) + p.r; t.castShadow = true; o.add(t); }
    if (!p.label) continue;
    const c = document.createElement('canvas'), q = c.getContext('2d'), font = '600 44px SUIT Variable, SUIT, Pretendard, sans-serif'; q.font = font; c.width = Math.ceil(q.measureText(p.label).width) + 56; c.height = 80; q.font = font; q.fillStyle = '#fffdf7'; q.beginPath(); q.roundRect(0, 0, c.width, 80, 40); q.fill(); q.fillStyle = '#2d3a34'; q.textBaseline = 'middle'; q.fillText(p.label, 28, 42);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, toneMapped: false })); s.scale.set(c.width / 80 * 0.16, 0.16, 1); if (p.tag) { s.position.set(...p.tag); g.add(s); continue; } const top = p.kind === 'counter' ? 0.3 : (p.h || 0.3) + (p.r ? p.r * 2.4 : 0) + (p.kind === 'island' ? 0.42 : 0.14); s.position.set(p.x + (p.kind === 'counter' ? 0 : -(p.turn ? Math.sign(p.x) * 0.25 : 0)), top, p.z + (p.kind === 'counter' ? p.d / 2 + 0.06 : p.kind === 'shelf' && !p.turn ? 0.3 : 0)); g.add(s);
  }
  return g;
}

export function supported() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

// onLeave: it went out by the door; onPack(id), onSell: a pack or the counter was pressed, and game.html answers with view(): the camera and
// the chibi go there and the panel (inset() says what it covers) opens beside it. onNear({ kind, id } or null): it has walked up to one; tag, a
// button of game.html's, then hangs over it
export async function mount(host, id, { look = cachedLook(), progress = () => {}, stale = () => false, tag = null, inset = () => ({}), onLeave, onNear, onPack, onSell, onOripa, onSeat, onGlass, onEmote } = {}) {
  const late = ms => new Promise(res => setTimeout(() => res(null), ms));
  let part = 0; const tell = v => { part = Math.max(part, v); progress(part); };
  const planned = fetch(`assets/3d/shop-${id}.json${PLAN_V}`).then(r => { if (!r.ok) throw new Error('shop plan ' + r.status); return r.json(); });
  const needs = (what, get) => planned.then(p => p[what] ? get(p) : null);      // a room without card shelves asks for none of their sheets; a draft (plan.draft) has no model yet and is drawn from its plan
  const sheet = u => Promise.race([new THREE.TextureLoader().loadAsync(u), late(20000)]).catch(err => { console.warn('sheet', err); return null; });
  const [plan, chibi, model, woodTex, plasterTex, plantTex, printTex, boxTex, packSheet, boxAt] = await Promise.all([
    planned,
    Promise.race([import(`./${CHIBI}Chibi.mjs${CHIBI_JS}`).then(m => { tell(0.25); return m.loadChibi(CHIBI, undefined, CHIBI_V, wornOf(look)); })
      .then(c => { tell(0.6); return facesReady(c).then(() => c); }), late(20000)]).catch(err => { console.warn('chibi', err); return null; }),
    planned.then(p => p.draft ? { scene: draft(p) } : Promise.race([new GLTFLoader().loadAsync(`assets/3d/shop-${id}.glb${PLAN_V}`), late(30000).then(() => { throw new Error('shop model: timed out'); })])),
    ...SHEETS.map(sheet), planned.then(p => p.draft ? null : sheet(`assets/3d/shop-${id}-print.webp${PLAN_V}`)), needs('goods', p => sheet(`assets/3d/shop-${p.goods.sheet || 'boxes'}.webp${PLAN_V}`)), needs('goods', p => p.goods.singles ? sheet(`assets/3d/shop-packs.webp${PLAN_V}`) : null),
    needs('goods', () => fetch(`assets/3d/shop-${id}-boxes.json${PLAN_V}`).then(r => r.ok ? r.json() : []).catch(() => [])).then(v => v || []),
  ]);
  if (stale()) return null;
  if (!chibi) throw new Error('shop: no chibi');              // nobody to walk: the list sells the same packs
  tell(0.75);

  host.innerHTML = '<canvas class="r3-canvas" aria-hidden="true"></canvas><div class="r3-stick" aria-hidden="true"><i></i></div>';
  const canvas = host.querySelector('canvas'), own = [...host.children];
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, TOUCH ? 1.75 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), pmrem = new THREE.PMREMGenerator(renderer), camera = new THREE.PerspectiveCamera(40, 1, 0.1, 40);
  scene.background = new THREE.Color(0xe9d3ae); scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  const L = plan.light || {};                                // a room's own daylight, where it differs from the card shop's
  scene.add(new THREE.HemisphereLight(L.sky || 0xffeadc, L.ground || 0xc7946e, L.fill ?? 0.34));
  const { w: RW, d: RD, h: RH } = plan.room, X = RW / 2, Z = RD / 2, D = plan.door;
  const key = new THREE.DirectionalLight(L.keyTone || 0xffdcc0, L.key ?? 0.72); key.position.set(2.2, 7, 4.8); key.castShadow = true;
  key.shadow.mapSize.set(TOUCH ? 1024 : 2048, TOUCH ? 1024 : 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02; key.shadow.radius = 5;
  Object.assign(key.shadow.camera, { left: -4.6, right: 4.6, top: 4.6, bottom: -4.6, near: 1, far: 16 }); scene.add(key);
  // the sun through a window behind the camera: its panes and the leaves before them lie on the floor
  const pane = document.createElement('canvas'); pane.width = pane.height = L.leaves ? 1024 : 512; if (L.leaves) {      // no window: the sun straight through a tree, in loose patches
    const g = pane.getContext('2d'); let r = 23; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647, leaf = (x, y, a, c, k) => { g.globalAlpha = k; g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, a * (0.42 + rnd() * 0.3), rnd() * 3.2, 0, 7); g.fill(); };
    g.fillStyle = '#1d1d1d'; g.fillRect(0, 0, 1024, 1024); const soft = g.filter !== undefined; g.filter = 'blur(3.5px)';
    for (let k = 0; k < 74; k++) { const x = 60 + rnd() * 904, y = 60 + rnd() * 904, n = 4 + Math.floor(rnd() * 7), s = 26 + rnd() * 34; for (let i = 0; i < n; i++) leaf(x + (rnd() - 0.5) * s * 3.4, y + (rnd() - 0.5) * s * 2, 13 + rnd() * 24, '#fff', 0.55 + rnd() * 0.45); }
    for (let k = 0; k < 420; k++) leaf(rnd() * 1024, rnd() * 1024, 8 + rnd() * 15, '#1d1d1d', 0.5 + rnd() * 0.5);
    if (!soft) { const s = document.createElement('canvas'); s.width = s.height = 200; const q = s.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(pane, 0, 0, 200, 200); g.globalAlpha = 1; g.filter = 'none'; g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(s, 0, 0, 1024, 1024); }      // Safari has no canvas filter: soften by shrinking and stretching
  } else {
    const g = pane.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.filter = 'blur(5px)'; g.fillStyle = '#fff';
    for (const x0 of [70, 286]) for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) g.fillRect(x0 + i * 80, 118 + j * 92, 70, 82);
    g.fillStyle = '#000'; let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 230; k++) { const u = rnd(), v = rnd(); if (rnd() < 0.4 + 0.6 * Math.abs(u - 0.5) * 2) { g.globalAlpha = 0.45 + rnd() * 0.5; g.beginPath(); g.ellipse(40 + u * 432, 90 + v * 330, 9 + rnd() * 15, 5 + rnd() * 7, rnd() * 3, 0, 7); g.fill(); } }
  }
  const sunMap = new THREE.CanvasTexture(pane), sun = new THREE.SpotLight(0xffcf9e, L.sun ?? 4.3, 0, L.spread ?? 0.23, 0.2, 0); sun.position.set(4.4, 10.6, 9.6); sun.target.position.set(...(L.at || [-0.1, 0, 0.75])); sun.map = sunMap;
  sun.castShadow = !TOUCH; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02; sun.shadow.camera.near = 6; sun.shadow.camera.far = 22; scene.add(sun, sun.target);
  for (const p of plan.parts.filter(q => q.kind === 'lamp').slice(0, TOUCH ? 3 : 4)) { const l = new THREE.PointLight(0xffbd80, 1.35, 3.6, 1.8); l.position.set(p.x, p.y - 0.16, p.z); scene.add(l); }

  if (L.contact) {                                           // the soft dark where furniture meets the floor: one sheet, drawn from the plan
    const c = document.createElement('canvas'), q = c.getContext('2d'), m = 120; c.width = Math.round(RW * m); c.height = Math.round(RD * m); q.shadowColor = '#000';
    for (const [blur, k, out] of [[46, 0.5, 0], [14, 0.62, 0]]) for (const p of plan.parts) { if (['lamp', 'till', 'ring', 'frame'].includes(p.kind)) continue; const [a, b] = p.r ? [p.r * 1.7, p.r * 1.7] : p.turn ? [p.d, p.w] : [p.w, p.d]; q.globalAlpha = k; q.shadowBlur = blur; q.shadowOffsetX = 4000; q.beginPath(); const x = (p.x + X) * m - 4000, y = (p.z + Z) * m; if (p.kind === 'arc' || p.kind === 'desk') { const s = p.kind === 'arc' ? -1 : 1, e = p.a * Math.PI / 180, r1 = p.kind === 'arc' ? p.r + p.d : p.r - 0.04, r0 = r1 - p.d; q.arc(x, y, r1 * m, s * Math.PI / 2 - e, s * Math.PI / 2 + e); q.arc(x, y, r0 * m, s * Math.PI / 2 + e, s * Math.PI / 2 - e, true); } else if (p.r) q.arc(x, y, p.r * (p.kind === 'drum' ? 0.95 : 0.8) * m, 0, 7); else q.rect(x - a / 2 * m - out, y - b / 2 * m - out, a * m, b * m); q.fill(); }
    const t = new THREE.CanvasTexture(c), s = new THREE.Mesh(new THREE.PlaneGeometry(RW, RD), new THREE.MeshBasicMaterial({ map: t, color: 0x3a2010, transparent: true, opacity: L.contact, depthWrite: false })); s.rotation.x = -Math.PI / 2; s.position.y = 0.004; s.renderOrder = -1; scene.add(s); L.sheet = t;
  }

  // ---------------------------------------------------------------- the room: the street's surfaces on the model (town.py's and pack.py's ways)
  const fine = Math.min(8, renderer.capabilities.getMaxAnisotropy()), extra = [sunMap]; if (L.sheet) extra.push(L.sheet);
  const tile = (t, u, v) => { if (!t) return; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.001 / u, 0.001 / v); t.anisotropy = fine; };   // the model gives millimetres
  tile(woodTex, 0.9, 0.34); tile(plasterTex, 1.5, 1.5);
  if (plantTex) { plantTex.flipY = false; plantTex.colorSpace = THREE.SRGBColorSpace; plantTex.anisotropy = Math.min(4, fine); }
  if (printTex) { printTex.flipY = false; printTex.colorSpace = THREE.SRGBColorSpace; printTex.anisotropy = fine; printTex.repeat.set(1, 2048 / printTex.image.height); }        // the model reckons with a sheet 2048 high
  const shelves = plan.parts.filter(p => p.kind === 'shelf' && p.game).map(p => p.game);
  // real packs and cards: the model keeps the places (town.json's goods, the same here), setGoods() paints them
  const row = (n, cols, w, h, y0, dx, dy) => Array.from({ length: n }, (_, i) => [1 + dx * (i % cols), y0 + dy * Math.floor(i / cols), w, h]);
  const G = { w: 2048, h: plan.goods && !plan.goods.singles ? 1604 : 3272, cards: row(36, 12, 168, 235, 1, 170, 238), packs: row(42, 14, 144, 293, 715, 146, 296), singles: row(80, 12, 168, 235, 1604, 170, 238) };
  const shelfArt = document.createElement('canvas'), pen = shelfArt.getContext('2d'); shelfArt.width = G.w; shelfArt.height = G.h;
  const plate = ([x, y, w, h], r = 0) => { pen.beginPath(); pen.roundRect(x, y, w, h, r); };
  pen.imageSmoothingQuality = 'high'; pen.fillStyle = '#ded8cc'; for (const c of [...G.cards, ...G.packs, ...G.singles]) { plate(c, 7); pen.fill(); }     // blank until the pictures are in
  const goodsTex = new THREE.CanvasTexture(shelfArt); goodsTex.flipY = false; goodsTex.colorSpace = THREE.SRGBColorSpace; goodsTex.anisotropy = fine; goodsTex.repeat.set(4096 / G.w, 4096 / G.h);
  let dressBoxes = null;
  async function setGoods({ packs = [], cards = [], singles = [], boxes = [] } = {}) {   // as street3d.js's: packs [{ id, img }], cards and singles [picture address]
    let painted = 0, shown = 0, timer = 0; dressBoxes?.(boxes);
    const show = () => { clearTimeout(timer); timer = 0; if (alive && painted > shown) { shown = painted; goodsTex.needsUpdate = true; kick(); } };
    const get = async u => { const i = new Image(); i.crossOrigin = 'anonymous'; i.src = u; await i.decode(); return { img: i, x: 0, y: 0, w: i.naturalWidth, h: i.naturalHeight }; };
    const paint = (q, [x, y, w, h], round) => {
      pen.clearRect(x - 1, y - 1, w + 2, h + 2); pen.save();
      if (round) { plate([x, y, w, h], w * 0.046); pen.clip(); pen.drawImage(q.img, q.x, q.y, q.w, q.h, x, y, w, h); }
      else { const k = Math.min(w / q.w, h / q.h), a = q.w * k, b = q.h * k; pen.drawImage(q.img, q.x, q.y, q.w, q.h, x + (w - a) / 2, y + h - b, a, b); }
      pen.restore(); painted++; if (!timer) timer = setTimeout(show, 600);
    };
    const fill = async (places, list, load, round) => {
      const spare = list.slice(places.length), good = [], empty = [];
      await Promise.all(places.map(async (c, k) => {
        for (let u = list[k]; u && alive; u = spare.pop()) try { const q = await load(u); if (alive) { paint(q, c, round); good.push(q); } return; } catch { /* a missing picture: the next one takes its place */ }
        empty.push(c);
      }));
      if (alive && good.length) empty.forEach((c, k) => paint(good[k % good.length], c, round));
    };
    const small = Promise.all([get(THUMBS + '.webp' + THUMBS_V), fetch(THUMBS + '.json' + THUMBS_V).then(r => r.json())]).catch(() => null);
    const packOf = async p => { const s = await small, n = s ? s[1].ids.indexOf(p.id) : -1; return n < 0 ? get(p.img) : { img: s[0].img, x: n % s[1].cols * s[1].w, y: Math.floor(n / s[1].cols) * s[1].h, w: s[1].w, h: s[1].h }; };
    // a shelf keeps to one game: its packs come from the sheet tools/shop_boxes.py lays out, its cards as a list of its own (singles: one a shelf), so a missing one is made up from the same game
    const own = plan.goods && shelves.length ? plan.goods.singles : 0;
    if (own && packSheet) { const [x, y] = G.packs[0]; pen.clearRect(0, y - 1, G.w, 889); pen.drawImage(packSheet.image, x - 1, y - 1); painted++; show(); }
    await Promise.all([own && packSheet ? 0 : fill(G.packs, packs, packOf, false), fill(G.cards, cards, get, true), ...(own ? singles.map((s, i) => fill(G.singles.slice(i * own, i * own + own), s, get, true)) : plan.goods && !plan.goods.singles ? [] : [fill(G.singles, singles, get, true)])]); show();
  }
  // the booster boxes: one mesh, each in its own print (tools/shop_boxes.py: a row a shelf, 256 x 364 a box: front, side beside it, lid below)
  if (boxTex && boxAt.length) {
    const [w, h, d] = [plan.goods.box[0], plan.goods.box[2], plan.goods.box[1]], g = new RoundedBoxGeometry(w, h, d, 1, 0.0028).translate(0, h / 2, 0), uv = g.attributes.uv, n = uv.count / 6, TW = boxTex.image.width, TH = boxTex.image.height, NP = plan.goods.packs;
    const at = [[152, 1, 103, 258], [152, 1, 103, 258], [1, 260, 150, 103], [1, 260, 150, 103], [1, 1, 150, 258], [152, 1, 103, 258]];      // right, left, lid, bottom, front, back
    for (let i = 0; i < uv.count; i++) { const [x, y, a, b] = at[Math.floor(i / n)], c = v => Math.min(1, Math.max(0, v)); uv.setXY(i, (x + 0.6 + c(uv.getX(i)) * (a - 1.2)) / TW, (y + 0.6 + (1 - c(uv.getY(i))) * (b - 1.2)) / TH); }
    g.setAttribute('cell', new THREE.InstancedBufferAttribute(Float32Array.from(boxAt.flatMap(b => [b[4] % NP * 256 / TW, Math.floor(b[4] / NP) * 364 / TH])), 2));
    boxTex.flipY = false; boxTex.colorSpace = THREE.SRGBColorSpace; boxTex.anisotropy = fine; extra.push(boxTex);
    const m = new THREE.MeshStandardMaterial({ map: boxTex, roughness: 0.85, envMapIntensity: 0.32 }); m.color.setScalar(0.8);      // only a trace of the film's shine: the print has to read from across the counter
    m.onBeforeCompile = sh => { sh.vertexShader = 'attribute vec2 cell;\n' + sh.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv = uv + cell;'); }; m.customProgramCacheKey = () => 'room-box';
    const im = new THREE.InstancedMesh(g, m, boxAt.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0); boxAt.forEach(([x, y, z, a, , s], i) => im.setMatrixAt(i, M.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(up, a), new THREE.Vector3(s, s, s))));
    im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
    const ids = plan.goods.ids; if (ids) { im.visible = false; dressBoxes = on => { const cells = on.map(id => ids.indexOf(id)).filter(n => n >= 0), c = g.attributes.cell; if (!cells.length) return; boxAt.forEach((b, i) => { const n = cells[b[4] % cells.length]; c.setXY(i, n % NP * 256 / TW, Math.floor(n / NP) * 364 / TH); }); c.needsUpdate = true; im.visible = true; kick(); }; }      // the official shop: only the boxes on sale today, unseen until they are known
  }
  const LOOK = {
    Solid: { roughness: 0.82, envMapIntensity: 0.34 }, Gloss: { roughness: 0.36, envMapIntensity: 0.5 }, Glaze: { roughness: 0.46, envMapIntensity: 0.45 }, Chrome: { envMapIntensity: 1.1 }, Plaster: { roughness: 0.96, envMapIntensity: 0.4, map: plasterTex, bumpMap: plasterTex, bumpScale: 0.8, k: 1.13 },
    Wood: { roughness: 0.6, envMapIntensity: 0.38, map: woodTex, bumpMap: woodTex, bumpScale: 0.6, k: 1.19 }, Bark: { roughness: 0.68, envMapIntensity: 0.36, map: woodTex, bumpMap: woodTex, bumpScale: 0.6, k: 1.19 },   // Bark: the beams and posts, which cast no shadow; Wall: the plaster and nothing in its light either
    Wall: { roughness: 0.96, envMapIntensity: 0.4, map: plasterTex, k: 1.1 }, Print: { roughness: 0.7, envMapIntensity: 0.4, map: printTex }, Goods: { roughness: 1, envMapIntensity: 0.3, /* no shine and less light: a sheen greyed the blacks and bleached the pale prints */ map: goodsTex, alphaTest: 0.5, alphaToCoverage: true, k: 0.78 },
    Plant: { roughness: 0.8, envMapIntensity: 0.42, map: plantTex, alphaTest: 0.5, side: THREE.DoubleSide, k: 1.42 },
  };
  // what stands between the camera and the oripa cabinet thins out while one looks at it (the play table and its lamp)
  const veil = { value: 0 }, veiled = sh => {
    sh.uniforms.uVeil = veil; sh.vertexShader = 'varying vec3 vRoom;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRoom = (modelMatrix * vec4(position, 1.)).xyz;');
    sh.fragmentShader = 'varying vec3 vRoom; uniform float uVeil;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      if (uVeil > 0. && vRoom.x > 1.2 && vRoom.x < 2.47 && vRoom.z > -1.2 && vRoom.z < 1.1 && vRoom.y > .0015 && vRoom.y < 2.9 && fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) < uVeil) discard;`);
  };
  const made = new Map(), leaves = new Map(), shopRoom = model.scene; scene.add(shopRoom); shopRoom.updateMatrixWorld(true);
  shopRoom.traverse(o => {
    if (!o.isMesh || plan.draft) return; const n = o.material.name;
    if (!made.has(n)) {
      let m = o.material; if (n === 'Glow' || n === 'Lamp') { m = new THREE.MeshBasicMaterial({ vertexColors: true, name: n }); if (n === 'Lamp') m.color.setScalar(2.1); }
      if (n === 'Pane') Object.assign(m, { transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1 });
      if (n === 'Jar') Object.assign(m, { transparent: true, opacity: 1, depthWrite: false, side: THREE.FrontSide, roughness: 0.1, envMapIntensity: 0.9 });      // a room's own glass: clear in the middle, bright along its edges and where it mirrors
      const { k, ...L } = LOOK[n] || {}; Object.assign(m, L); if (k && L.map) m.color.setScalar(k); if (n === 'Wall' && plan.light?.wall) { m.map = null; m.color.setScalar(plan.light.wall); }      /* smooth painted walls instead of plaster */
      m.onBeforeCompile = sh => {                            // the model keeps the square root of its colours; the plants' leaves are cut and lit softly, as on the street
        sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb *= vColor.rgb; vColor.rgb = max(vec3(0.), mix(vec3(dot(vColor.rgb, vec3(.3, .59, .11))), vColor.rgb, 1.16));');
        if (n !== 'Plant') veiled(sh);
        if (n === 'Jar') sh.fragmentShader = sh.fragmentShader.replace('#include <opaque_fragment>', 'float rim = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 2.4), shine = dot(reflectedLight.directSpecular + reflectedLight.indirectSpecular, vec3(.33)); diffuseColor.a = clamp(.035 + .5 * rim + 1.5 * max(0., shine - .03), 0., .85);\n#include <opaque_fragment>');
        if (n === 'Plant') sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);');
      };
      m.customProgramCacheKey = () => 'room' + (n === 'Plant' ? '-plant' : n === 'Jar' ? '-jar' : ''); made.set(n, m);
    }
    o.material = made.get(n); o.castShadow = ['Solid', 'Gloss', 'Glaze', 'Wood', 'Plaster', 'Goods'].includes(n); o.receiveShadow = !['Glow', 'Lamp', 'Pane', 'Jar'].includes(n);
    if (n === 'Plant') { if (!plantTex) o.visible = false; else { const k = o.geometry.uuid; if (!leaves.has(k)) leaves.set(k, []); leaves.get(k).push(o); } }
  });
  for (const list of leaves.values()) {                      // one draw per kind of plant
    const im = new THREE.InstancedMesh(list[0].geometry, list[0].material, list.length); list.forEach((o, i) => { im.setMatrixAt(i, o.matrixWorld); o.removeFromParent(); });
    im.receiveShadow = true; im.castShadow = !TOUCH; im.frustumCulled = false; scene.add(im);
  }
  extra.push(goodsTex, woodTex, plasterTex, plantTex, printTex);

  const solids = [];                                         // what stands in the way: [x0, x1, z0, z1] or [x, z, r]
  for (const p of plan.parts) {
    if (['lamp', 'ring', 'frame'].includes(p.kind)) continue;
    if (p.kind === 'arc') solids.push({ bent: true, x: p.x, z: p.z, r: p.r - BODY, a: (p.to || p.a) * Math.PI / 180 + BODY / p.r });      // from its face back to the wall
    else if (p.r) solids.push([p.x, p.z, p.r + BODY]);
    else { const [a, b] = p.turn ? [p.d, p.w] : [p.w, p.d]; solids.push([p.x - a / 2 - BODY, p.x + a / 2 + BODY, p.z - b / 2 - BODY, p.z + b / 2 + BODY]); }
  }

  // ---------------------------------------------------------------- today's packs, each on its place; an empty place stays a bare stand
  const puff = (w, h) => {                                   // a sealed pack is full in the middle and flat at its crimped ends
    const g = new THREE.PlaneGeometry(w, h, 14, 24), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) / w * 2, v = p.getY(i) / h * 2; p.setZ(i, 0.034 * Math.pow(Math.max(0, 1 - u * u), 0.6) * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v) / 0.9, 5)), 0.7)); }
    g.computeVertexNormals(); return g;
  }, puffed = puff(plan.packs.h * 220 / 446, plan.packs.h);
  const C = plan.sell, S = plan.packs, PH = S.h, PW = PH * 220 / 446, STEP = 0.034, slots = S.at.map(([x, z]) => {
    const g = new THREE.Group(); g.position.set(x, S.y, z); scene.add(g);
    const face = new THREE.Mesh(puffed, new THREE.MeshStandardMaterial({ color: 0xcfcfcf, roughness: 0.75, envMapIntensity: 0.38, alphaTest: 0.5, alphaToCoverage: true })); face.position.set(0, STEP + PH / 2, 0.01); face.rotation.x = -0.09; face.castShadow = face.receiveShadow = true; g.add(face); face.visible = false;
    return { x, z, g, face, lift: 0, id: null, box: new THREE.Box3(new THREE.Vector3(x - PW / 2 - 0.1, S.y - 0.3, z - 0.25), new THREE.Vector3(x + PW / 2 + 0.1, S.y + PH + 0.1, z + 0.3)) };
  });
  // ---------------------------------------------------------------- the oripa cabinets: numbered foil packs, the poster of what is in them, two sliding glass doors each
  const O = plan.oripa, oripas = O ? plan.parts.filter(p => p.kind === 'oripa').map(p => [p, O.sets.find(s => s.id === p.id)]).filter(q => q[1]) : [];
  const most = O && Math.max(...O.rows), foilArt = oripas.length ? foils() : null, cabinets = oripas.map(([p, s]) => cabinet(p, s)), oripaOf = v => cabinets.find(c => c.id === v?.id) || cabinets[0];
  if (cabinets.length) {                                     // the front wall from within: only seen when one looks along the room at a cabinet; from outside it isn't there
    const g = new THREE.PlaneGeometry(RW, RH), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * RW * 1000, uv.getY(i) * RH * 1000);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: plasterTex, color: new THREE.Color('#f9e1b8').multiplyScalar(plasterTex ? 1.1 : 1), roughness: 0.96, envMapIntensity: 0.4 })); m.rotation.y = Math.PI; m.position.set(0, RH / 2, Z + 0.09); m.receiveShadow = true; scene.add(m);
  }
  // what every pack shares: its shape, a sheet with each number once (how the film lies: creases, crimped seals, the number pressed in), and the light it mirrors
  function foils() {
    const n = 20, cols = 5, rows = 4, K = Math.min(innerWidth, innerHeight) < 600 ? 0.71 : 1, cw = Math.round(152 * K), ch = Math.round(cw * O.pack[1] / O.pack[0]), W0 = cw * cols, H0 = ch * rows, [w, h] = O.pack;      // twenty ways of creasing; the numbers have a sheet of their own
    const sheet = (w1 = W0, h1 = H0) => { const c = document.createElement('canvas'); c.width = w1; c.height = h1; return c; };
    const shade = sheet(), deep = sheet(), a = shade.getContext('2d'), b = deep.getContext('2d', { willReadFrequently: true }), face = new THREE.CanvasTexture(shade), relief = new THREE.CanvasTexture(deep);
    face.colorSpace = THREE.SRGBColorSpace;
    const most1 = Math.max(...oripas.map(q => q[1].count)), J = K * 0.82, nw = Math.round(152 * J), nh = Math.round(100 * J), NC = 14, NR = Math.ceil(most1 / NC), digits = sheet(nw * NC, nh * NR), num = new THREE.CanvasTexture(digits);      // red, green: the slope of the pressed number; blue: how light or dark it makes the foil
    for (const x of [face, relief, num]) { x.flipY = false; x.anisotropy = fine; extra.push(x); }
    const SEAL = 0.075;                                      // how much of its height each seal takes
    const rest = () => new Promise(r => setTimeout(r));      // between two steps the page may draw and answer
    async function press() {
      let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      a.fillStyle = '#e6e9f1'; a.fillRect(0, 0, W0, H0);
      a.fillStyle = 'rgba(60,70,100,.3)'; for (let r = 0; r < rows; r++) for (const y of [SEAL, 1 - SEAL]) a.fillRect(0, (r + y) * ch - 1.5, W0, 3);
      b.fillStyle = '#800000'; b.fillRect(0, 0, W0, H0); b.lineCap = 'round';
      for (let i = 0; i < n; i++) {
        const x0 = i % cols * cw, y0 = Math.floor(i / cols) * ch; b.save(); b.beginPath(); b.rect(x0, y0, cw, ch); b.clip();
        for (let q = 0; q < 15; q++) {                       // most start at a seal or a corner and die out towards the full middle
          const top = q % 2, u = rnd(), x = x0 + u * cw, y = y0 + (top ? SEAL : 1 - SEAL) * ch, l = ch * (0.1 + rnd() * 0.24), lean = (0.5 - u) * 1.1 + (rnd() - 0.5) * 0.7, ex = x + l * lean, ey = y + (top ? l : -l), g = b.createLinearGradient(x, y, ex, ey), c = rnd() < 0.5 ? '255,0,0' : '0,0,0';
          g.addColorStop(0, `rgba(${c},.75)`); g.addColorStop(1, `rgba(${c},0)`); b.strokeStyle = g; b.lineWidth = (4 + rnd() * 7) * K; b.beginPath(); b.moveTo(x, y); b.quadraticCurveTo(x + l * lean * 0.2, y + (top ? l : -l) * 0.6, ex, ey); b.stroke();
        }
        for (let q = 0; q < 3; q++) { const y = y0 + ch * (0.2 + rnd() * 0.6), s = rnd() < 0.5 ? 0 : 1, x = x0 + s * cw, l = cw * (0.14 + rnd() * 0.16) * (s ? -1 : 1), g = b.createLinearGradient(x, y, x + l, y); g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); b.strokeStyle = g; b.lineWidth = (6 + rnd() * 6) * K; b.beginPath(); b.moveTo(x, y); b.lineTo(x + l, y + (rnd() - 0.5) * 22 * K); b.stroke(); }
        b.restore();
      }
      await rest();
      const soft = async (d, W1, H1, r, times) => {          // the red of a picture as heights, through a box blur: Safari has no canvas filter
        const N = W1 * H1; let p = new Float32Array(N), q = new Float32Array(N); for (let i = 0; i < N; i++) p[i] = d[i * 4] / 255;
        for (let t = 0; t < times; t++) for (const s of [1, W1]) { const line = s === 1 ? W1 : H1, lines = N / line, step = s === 1 ? W1 : 1; for (let L = 0; L < lines; L++) { const o = L * step; let sum = 0; for (let i = -r; i <= r; i++) sum += p[o + Math.min(line - 1, Math.max(0, i)) * s]; for (let i = 0; i < line; i++) { q[o + i * s] = sum / (2 * r + 1); sum += p[o + Math.min(line - 1, i + r + 1) * s] - p[o + Math.max(0, i - r) * s]; } } [p, q] = [q, p]; await rest(); }
        return p;
      };
      const slopes = async (z, d, W1, H1, k, blue) => { for (let y = 0; y < H1; y++) { if (y % 256 === 255) await rest(); for (let x = 0; x < W1; x++) {
        const i = y * W1 + x, dx = (x ? z[i - 1] : z[i]) - (x < W1 - 1 ? z[i + 1] : z[i]), dy = (y ? z[i - W1] : z[i]) - (y < H1 - 1 ? z[i + W1] : z[i]), X1 = dx * k, Y1 = dy * k, l = 127.5 / Math.hypot(X1, Y1, 1);   // the sheet's v runs down, and so does the slope
        d[i * 4] = 127.5 + X1 * l; d[i * 4 + 1] = 127.5 + Y1 * l; d[i * 4 + 2] = blue ? blue[i * 4] : 127.5 + l; d[i * 4 + 3] = 255;
      } } };
      const D0 = b.getImageData(0, 0, W0, H0), z = await soft(D0.data, W0, H0, K < 1 ? 2 : 3, 2); for (let y = 0; y < H0; y++) { const v = y % ch / ch, e = Math.min(v, 1 - v), rib = e < SEAL ? Math.sin(e / SEAL * Math.PI * 2 * 4) * 0.16 : 0; for (let x = 0; x < W0; x++) z[y * W0 + x] = z[y * W0 + x] * 2.6 + rib; }
      await rest(); await slopes(z, D0.data, W0, H0, 1.7 * K);
      // the numbers: the upper edge throws its shadow into the hollow, the lower one catches the light
      const W2 = digits.width, H2 = digits.height, g = digits.getContext('2d', { willReadFrequently: true });
      const word = (c, dy, fill) => { c.fillStyle = fill; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; for (let i = 0; i < most1; i++) { const s = i < 99 ? 84 : 66; c.font = `800 ${s * J}px "SUIT Variable", SUIT, sans-serif`; c.fillText(i + 1, (i % NC + 0.5) * nw, (Math.floor(i / NC) + 0.5) * nh + (s * 0.357 + dy) * J); } };
      g.fillStyle = '#000'; g.fillRect(0, 0, W2, H2); word(g, 0, '#fff'); const D1 = g.getImageData(0, 0, W2, H2); await rest(); const y1 = await soft(D1.data, W2, H2, 1, 2); for (let i = 0; i < y1.length; i++) y1[i] *= -1.5;
      const hollow = sheet(W2, H2), k = hollow.getContext('2d'); word(k, 0, '#252525'); k.globalCompositeOperation = 'source-atop'; word(k, 5, '#565656'); g.fillStyle = '#cccccc'; g.fillRect(0, 0, W2, H2); word(g, 3, '#e4e4e4'); g.drawImage(hollow, 0, 0); hollow.width = 0;
      await rest(); await slopes(y1, D1.data, W2, H2, 1.7 * J, g.getImageData(0, 0, W2, H2).data); if (alive) { g.putImageData(D1, 0, 0); num.needsUpdate = true; }
      if (!alive) return;
      b.putImageData(D0, 0, 0); face.needsUpdate = relief.needsUpdate = true;
    }
    const geo = new THREE.PlaneGeometry(w, h, 12, 12), P = geo.attributes.position, uv = geo.attributes.uv;       // full in the middle, flat and saw-toothed at the seals
    for (let i = 0; i < P.count; i++) {
      const u = P.getX(i) / w * 2, v = P.getY(i) / h * 2, e = (1 - Math.abs(v)) / 2, k = THREE.MathUtils.smoothstep(e, SEAL * 0.8, 0.3);
      P.setZ(i, 0.0095 * Math.pow(Math.max(0, 1 - u * u), 0.5) * k); /* one card in it: thin */ P.setX(i, P.getX(i) * (1 - 0.035 * k)); if (e < 1e-4) P.setY(i, P.getY(i) - Math.sign(v) * (i % 2) * 0.0035); uv.setY(i, 1 - uv.getY(i));
    }
    geo.computeVertexNormals();
    // what makes foil read as foil: hard bright strips between dark ones. A little studio of its own, warm below as the shop's floor is
    const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const g = c.getContext('2d'), v = g.createLinearGradient(0, 0, 0, 512);
    [[0, '#ffffff'], [0.2, '#ebebec'], [0.33, '#9c9da2'], [0.4, '#5a5b62'], [0.47, '#bdbec2'], [0.54, '#8f9095'], [0.62, '#6f6c6b'], [0.8, '#a8957f'], [1, '#cdb99c']].forEach(s => v.addColorStop(...s)); g.fillStyle = v; g.fillRect(0, 0, 1024, 512);
    for (let i = 0, x = 0; x < 1024; i++) { const wide = [26, 54, 18, 80, 34, 46][i % 6]; g.fillStyle = i % 2 ? 'rgba(255,255,255,.85)' : 'rgba(34,34,40,.5)'; const h0 = [250, 190, 300, 160][i % 4]; g.fillRect(x, 60 + (i % 3) * 24, wide, h0); x += wide + [44, 70, 30, 58][i % 4]; }
    const eq = new THREE.CanvasTexture(c); eq.mapping = THREE.EquirectangularReflectionMapping; eq.colorSpace = THREE.SRGBColorSpace; const rt = pmrem.fromEquirectangular(eq); eq.dispose(); extra.push(rt);
    const ready = Promise.all([document.fonts.load('800 84px "SUIT Variable"', '0123456789,G구' + O.sets.map(s => s.title).join('')), document.fonts.load('700 44px "SUIT Variable"', '힛 리스트1회')]).catch(() => {}).then(async () => { if (alive) { await press(); kick(); } });
    return { geo, face, relief, num, NC, NR, tall: nh / nw * w / h, env: rt.texture, ready, cols, rows };
  }
  function cabinet(p, S0) {
    const g = new THREE.Group(); g.position.set(p.x, 0, p.z); g.rotation.y = (p.turn || 0) * Math.PI / 2; scene.add(g);      // its own x runs along the front, z out of it
    const N = O.rows.length, q = (p.w - 2 * O.side) / most, gap = (O.top - O.base) / N, h = O.pack[1], F = p.d / 2, places = [], A = foilArt;
    O.rows.forEach((n, r) => { for (let i = 0; i < n; i++) places.push([-p.w / 2 + O.side + q * (i + 0.5), O.base + gap * (N - 1 - r)]); });
    // number n is instance n - 1: the front layer first, then the one behind it. seat: the place it stands in
    const seats = places.length, total = Math.min(S0.count, seats * (S0.layers || 1)), all = Array.from({ length: total }, (_, i) => i), geo = A.geo.clone();
    geo.setAttribute('cell', new THREE.InstancedBufferAttribute(Float32Array.from(all.flatMap(i => { const c = (i * 7 + Math.floor(i / 20) * 3) % (A.cols * A.rows); return [c % A.cols, Math.floor(c / A.cols)]; })), 2));
    geo.setAttribute('digit', new THREE.InstancedBufferAttribute(Float32Array.from(all.flatMap(i => [i % A.NC, Math.floor(i / A.NC)])), 2));
    const out = new Float32Array(total), rim = new THREE.InstancedBufferAttribute(out, 1); geo.setAttribute('chosen', rim);      // 0: in its place, 1: taken out to look at
    const metal = new THREE.MeshStandardMaterial({ color: S0.foil, metalness: 1, roughness: 0.17, envMap: A.env, envMapIntensity: 1.05, map: A.face, normalMap: A.relief, side: THREE.DoubleSide });
    metal.onBeforeCompile = sh => {
      sh.uniforms.uNum = { value: A.num };
      sh.vertexShader = 'attribute vec2 cell, digit; attribute float chosen; varying vec2 vPack, vDigit; varying float vChosen;\n' + sh.vertexShader.replace('#include <uv_vertex>', `#include <uv_vertex>\n vPack = uv; vDigit = digit; vChosen = chosen; vMapUv = vNormalMapUv = (uv + cell) * vec2(${(1 / A.cols).toFixed(6)}, ${(1 / A.rows).toFixed(6)});`);
      sh.fragmentShader = 'uniform sampler2D uNum; varying vec2 vPack, vDigit; varying float vChosen;\n' + sh.fragmentShader
        .replace('#include <map_fragment>', `#include <map_fragment>\n vec3 no = texture2D(uNum, (vDigit + clamp(vec2(vPack.x, (vPack.y - .5) / ${A.tall.toFixed(5)} + .5), .012, .988)) / vec2(${A.NC}., ${A.NR}.)).rgb; diffuseColor.rgb *= no.b * 1.25;`)
        .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;', 'mapN.xy *= normalScale; mapN.xy += no.xy * 2. - 1.;'))
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n vec2 rimAt = min(vPack, 1. - vPack) * vec2(.148, .242); totalEmissiveRadiance += vChosen * vec3(1., .8, .42) * (1. - smoothstep(.0035, .0065, min(rimAt.x, rimAt.y)));')      // a thin warm edge round a chosen one
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = mix(roughnessFactor, .4, smoothstep(4.2, 8., vViewPosition.z));');      // calmer from across the room, or it would sparkle as one walks
    };
    metal.customProgramCacheKey = () => 'room-foil';
    const packs = new THREE.InstancedMesh(geo, metal, total), M = new THREE.Matrix4(), e = new THREE.Euler(), Q = new THREE.Quaternion(), Q1 = new THREE.Quaternion(), V = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), none = new THREE.Vector3(); packs.frustumCulled = false; packs.receiveShadow = true;
    let gone = new Set(), chosen = [];
    const pose = i => {                                      // those behind stand a little higher, so their seals show; when the front one is sold the rest move up
      const seat = i % seats, [x, y] = places[seat], r = k => { const v = Math.sin((i + 1) * k) * 43758.5; return v - Math.floor(v) - 0.5; }; let back = 0; for (let j = seat; j < i; j += seats) if (!gone.has(j + 1)) back++;
      e.set(-0.12 + r(12.9) * 0.03, r(78.2) * (total > seats ? 0.07 : 0.16), r(37.7) * 0.022); Q.setFromEuler(e); V.set(x + (back ? r(51.3) * 0.006 : 0), y + h / 2 + 0.001 + back * 0.0125, 0.034 - back * 0.021);
      const k = out[i] * out[i] * (3 - 2 * out[i]); if (k) { const turn = Math.max(0, chosen.filter(n => (n - 1) % seats === seat).indexOf(i + 1)); V.x += (x + turn * 0.014 - V.x) * k; V.y += (y + h / 2 + 0.026 - turn * 0.008 - V.y) * k; V.z += (F + 0.03 + turn * 0.012 - V.z) * k; Q.slerp(Q1.setFromEuler(e.set(-0.13, 0, 0)), k); }      /* leaning as the rest do, or it would mirror the dark side of the room */
      packs.setMatrixAt(i, M.compose(V, Q, gone.has(i + 1) ? none : one));
    };
    const lay = (sold = []) => { gone = new Set(sold); all.forEach(pose); packs.instanceMatrix.needsUpdate = true; };
    lay(); g.add(packs);
    // the poster, in the place the two short rows leave
    const short = O.rows.filter(n => n < most).length, px = -p.w / 2 + O.side + q * Math.min(...O.rows) + 0.03, pw = p.w / 2 - 0.06 - px, ph = gap * short - 0.05, card = document.createElement('canvas'); card.width = 1000; card.height = Math.round(1000 * ph / pw);
    const c = card.getContext('2d'), sheetTex = new THREE.CanvasTexture(card); sheetTex.colorSpace = THREE.SRGBColorSpace; sheetTex.anisotropy = fine; extra.push(sheetTex);
    const poster = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshStandardMaterial({ map: sheetTex, color: new THREE.Color(1.22, 1.2, 1.16), roughness: 0.8, envMapIntensity: 0.5 })); poster.position.set(px + pw / 2, O.top - 0.022 - ph / 2, 0.026); poster.receiveShadow = true; g.add(poster);
    function print({ title, count, price }, hits) {
      const W1 = card.width, H1 = card.height, m = 40, top = 150, foot = 160, font = (w, s) => { c.font = `${w} ${s}px "SUIT Variable", SUIT, sans-serif`; }; c.fillStyle = '#f3e8d2'; c.fillRect(0, 0, W1, H1); c.fillStyle = '#34437f'; c.fillRect(0, 0, W1, top); c.fillStyle = '#d0a24c'; c.fillRect(0, top, W1, 7);
      c.textBaseline = 'middle'; c.textAlign = 'left'; c.fillStyle = '#fdf6e6'; font(800, 84); c.fillText(title, m, top / 2 + 4); c.textAlign = 'right'; font(700, 54); c.fillStyle = '#e9c987'; c.fillText('힛 리스트', W1 - m, top / 2 + 8);
      const y0 = top + 7 + 28, H2 = H1 - y0 - foot, N1 = Math.max(1, hits.length); let best = null;      // as large as so many cards can be
      for (let cols = 1; cols <= N1; cols++) { const rows = Math.ceil(N1 / cols), t = Math.min((H2 - (rows - 1) * 16) / rows, (W1 - 2 * m - (cols - 1) * 16) / cols * 88 / 63); if (!best || t > best.t) best = { cols, rows, t }; }
      const { cols, rows, t } = best, s = t * 63 / 88, gx = Math.min(36, cols > 1 ? (W1 - 2 * m - cols * s) / (cols - 1) : 0), gy = Math.min(30, rows > 1 ? (H2 - rows * t) / (rows - 1) : 0), yy = y0 + (H2 - rows * t - (rows - 1) * gy) / 2;
      for (let i = 0; i < hits.length; i++) { const r = Math.floor(i / cols), inRow = Math.min(cols, hits.length - r * cols), x = (W1 - inRow * s - (inRow - 1) * gx) / 2 + (i % cols) * (s + gx), y = yy + r * (t + gy); c.save(); c.beginPath(); c.roundRect(x, y, s, t, 9); c.clip(); c.drawImage(hits[i], x, y, s, t); c.restore(); }
      const y1 = H1 - foot / 2 + 4, G1 = `${price.toLocaleString('ko-KR')}G`; c.fillStyle = '#34437f'; c.textAlign = 'left'; font(800, 100); c.fillText(`${count}구`, m, y1); c.textAlign = 'right'; c.fillText(G1, W1 - m, y1); const l = c.measureText(G1).width; font(700, 60); c.fillText('1회', W1 - m - l - 20, y1 + 10);
      for (const [x, s] of [[0, 1], [W1, -1]]) { const e = c.createLinearGradient(x, 0, x + s * 34, 0); e.addColorStop(0, 'rgba(96,56,28,.85)'); e.addColorStop(1, 'rgba(96,56,28,0)'); c.fillStyle = e; c.fillRect(Math.min(x, x + s * 34), 0, 34, H1); }      // the frame's shade: a bright hairline past the post would break up as one walks
      sheetTex.needsUpdate = true;
    }
    // the doors: the left one runs before the right one, so an open door lies on the other and hides nothing new
    const inner = p.w - 0.096, dw = inner / 2 + 0.013, y0 = O.base + 0.001, dh = O.top - 0.014 - y0, st = 0.026, doors = [];
    const oak = new THREE.MeshStandardMaterial({ color: new THREE.Color('#a87446').multiplyScalar(woodTex ? 1.19 : 1), roughness: 0.6, envMapIntensity: 0.38, map: woodTex }), brass = new THREE.MeshStandardMaterial({ color: 0xd0a24c, metalness: 0.9, roughness: 0.32, envMapIntensity: 0.9 }), glass = new THREE.MeshStandardMaterial({ color: 0xe6eef0, transparent: true, opacity: 0.05, roughness: 0.12, envMapIntensity: 0.6, depthWrite: false });
    const bar = (bw, bh, x, y) => { const k = new THREE.BoxGeometry(bw, bh, 0.018), t = k.attributes.uv, up = bh > bw; for (let i = 0; i < t.count; i++) { const u = t.getX(i), v = t.getY(i); if (up) t.setXY(i, v * bh * 1000, u * bw * 1000 + 40); else t.setXY(i, u * bw * 1000, v * bh * 1000 + 90); } return k.translate(x, y, 0); };
    [-1, 1].forEach(s => {
      const o = new THREE.Group(), shut = s * (inner / 2 - dw / 2); o.position.set(shut, y0, F - (s < 0 ? 0.018 : 0.042)); const f = new THREE.Mesh(mergeGeometries([bar(st, dh, -dw / 2 + st / 2, dh / 2), bar(st, dh, dw / 2 - st / 2, dh / 2), bar(dw - 2 * st, st, 0, st / 2), bar(dw - 2 * st, st, 0, dh - st / 2)]), oak); f.receiveShadow = true;
      const pull = new THREE.Mesh(new THREE.CapsuleGeometry(0.006, 0.075, 4, 10).scale(1, 1, 0.5).translate(s * (dw / 2 - st / 2), 1.0 - y0, 0.0095), brass), sheetG = new THREE.Mesh(new THREE.PlaneGeometry(dw - 2 * st, dh - 2 * st).translate(0, dh / 2, 0), glass); sheetG.renderOrder = 2;
      o.add(f, pull, sheetG); g.add(o); doors.push({ o, shut });
    });
    const state = { ...S0, seats }, ready = A.ready.then(() => { if (alive) { print(state, []); kick(); } });
    let run = 0, side = 0; const open = [0, 0], going = [0, 0];
    return {
      id: p.id, g, seats, z0: p.z - p.w / 2, z1: p.z + p.w / 2, front: p.x - F, mid: p.z, h: p.h, state, box: new THREE.Box3(new THREE.Vector3(p.x - F - 0.04, 0, p.z - p.w / 2), new THREE.Vector3(X, p.h, p.z + p.w / 2)),
      async set({ hits = [], sold = [], ...v } = {}) {      // hits: picture addresses, best first; a missing one is passed over
        const mine = ++run; Object.assign(state, v); lay(sold); const got = await Promise.all(hits.map(async u => { const i = new Image(); i.crossOrigin = 'anonymous'; i.src = u; try { await i.decode(); return i; } catch { return null; } }));
        await ready; if (alive && mine === run) { print(state, got.filter(Boolean)); kick(); }
      },
      // the door before the number last chosen runs aside, the other one stays; side: 0 left, 1 right
      slide(to, dt) {
        let cue = null; doors.forEach((d, i) => { const want = to && i === side ? 1 : 0; if (going[i] === want) return; going[i] = want; if (want || !cue) cue = [want, want ? open[i] * 0.9 : (1 - open[i]) * 0.7]; });
        if (cue && dt >= 0 && !reduce.matches) onGlass?.(p.id, !!cue[0], cue[1]);      // heard once, also when one door shuts as the other opens; the seconds already behind it are left out
        doors.forEach((d, i) => { const want = to && i === side ? 1 : 0; if (open[i] === want) return; open[i] = dt < 0 || reduce.matches ? want : want > open[i] ? Math.min(1, open[i] + dt / 0.9) : Math.max(0, open[i] - dt / 0.7); const k = open[i] * open[i] * (3 - 2 * open[i]); d.o.position.x = d.shut + (doors[1 - i].shut - d.shut) * k; }); },
      choose(list) { chosen = [...list]; if (list.length) side = places[(list.at(-1) - 1) % seats][0] > 0 ? 1 : 0; else side = 0; },
      tick(dt) { let some = false; for (let i = 0; i < total; i++) { const to = chosen.includes(i + 1) ? 1 : 0; if (out[i] === to) { if (to) pose(i); continue; } out[i] = reduce.matches ? to : THREE.MathUtils.clamp(out[i] + (to ? 1 : -1) * dt / 0.42, 0, 1); pose(i); some = true; } if (some || chosen.length) { packs.instanceMatrix.needsUpdate = true; rim.needsUpdate = true; } },
      seatAt(r) {                                            // which place a ray falls on, or -1
        const q0 = r.clone().applyMatrix4(M.copy(g.matrixWorld).invert()), on = (z, up) => {
          const k = (z - q0.origin.z) / q0.direction.z, x = q0.origin.x + q0.direction.x * k + p.w / 2 - O.side, row = N - 1 - Math.floor((q0.origin.y + q0.direction.y * k - up - O.base) / gap), col = Math.floor(x / q);
          return k > 0 && row >= 0 && row < N && col >= 0 && col < O.rows[row] ? O.rows.slice(0, row).reduce((a, b) => a + b, 0) + col : -1;
        }, near = on(F + 0.03, 0.02);                        // one that was taken out stands nearer than the rest
        return near >= 0 && chosen.some(n => (n - 1) % seats === near) ? near : on(0.06, 0);
      },
    };
  }
  let alive = true, packRun = 0;
  async function setPacks(list) {                            // [{ id, img }]; three packs take the middle places
    const run = ++packRun, off = Math.floor((slots.length - Math.min(slots.length, list.length)) / 2);
    await Promise.all(slots.map(async (s, k) => {
      const p = list[k - off]; s.id = p?.id || null; if (!p) { s.face.visible = false; return; }
      const t = await new THREE.TextureLoader().loadAsync(p.img).catch(() => null); if (!t) return;
      if (!alive || run !== packRun) { t.dispose(); return; }
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; s.face.material.map?.dispose(); s.face.material.map = t; s.face.material.needsUpdate = true; s.face.visible = true;
    }));
    kick();
  }

  // ---------------------------------------------------------------- where one can walk
  const OUT = Z + 0.5, free = (x, z) => {
    if (z > Z - BODY) return z < OUT && Math.abs(x - D.x) < D.w / 2 - BODY + 0.06;                                        // in the doorway
    if (Math.abs(x) > X - BODY || z < -Z + BODY) return false;
    return !solids.some(s => s.bent ? Math.hypot(x - s.x, z - s.z) > s.r && Math.abs(Math.atan2(x - s.x, s.z - z)) < s.a : s.length === 3 ? Math.hypot(x - s[0], z - s[1]) < s[2] : x > s[0] && x < s[1] && z > s[2] && z < s[3]);
  };
  const nx = Math.ceil(RW / CELL), nz = Math.ceil((RD + 0.5) / CELL), mid = (i, j) => [-X + (i + 0.5) * CELL, -Z + (j + 0.5) * CELL], bits = Array.from({ length: nz }, (_, j) => Uint8Array.from({ length: nx }, (_, i) => +free(...mid(i, j))));
  const clear = (ax, az, bx, bz) => { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.03); for (let i = 1; i <= n; i++) if (!free(ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return false; return true; };
  function near(x, z) { let b = null; for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) if (bits[j][i]) { const c = mid(i, j), d = Math.hypot(c[0] - x, c[1] - z); if (!b || d < b[0]) b = [d, i, j]; } return b; }
  function wayTo(ax, az, bx, bz) {                           // the flood from the goal, then its corners only (as on the street)
    if (clear(ax, az, bx, bz)) return [[bx, bz]];
    const [, gi, gj] = near(bx, bz), [, si, sj] = near(ax, az), far = new Int32Array(nx * nz).fill(-1), q = [gj * nx + gi]; far[q[0]] = 0;
    for (let h = 0; h < q.length; h++) { const c = q[h], i = c % nx, j = (c - i) / nx; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (j + v) * nx + i + u; if (bits[j + v]?.[i + u] && far[k] < 0) { far[k] = far[c] + 1; q.push(k); } } }
    if (far[sj * nx + si] < 0) return null;
    const P = [[ax, az]]; let i = si, j = sj; P.push(mid(i, j));
    while (far[j * nx + i] > 0) { for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (bits[j + v]?.[i + u] && far[(j + v) * nx + i + u] === far[j * nx + i] - 1) { i += u; j += v; break; } P.push(mid(i, j)); }
    P.push([bx, bz]); const W = []; let at = 0;
    while (at < P.length - 1) { let k = P.length - 1; while (k > at + 1 && !clear(...P[at], ...P[k])) k--; W.push(P[k]); at = k; }
    return W;
  }

  // ---------------------------------------------------------------- the chibi and its walking
  const a = chibi.actor; a.traverse(o => { if (o.isMesh) o.castShadow = true; }); applyLook(chibi, look, () => kick());
  const IN = [D.x, Z - 0.75]; a.position.set(D.x, 0, Z + 0.25); a.rotation.y = Math.PI; scene.add(a);
  { const rf = chibi.clips.Run_Forward, tr = rf?.tracks.find(t => t.name === 'Root.position'); if (tr && rf.duration > 0) { const v = tr.values, d = Math.abs(v[v.length - 1] - v[2]) * a.scale.z; if (d > 0.05) RUN.speed = d / rf.duration * RUN.rate; } }
  chibi.play('Idle', 0);
  const KEY = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' }, keys = new Set(), stick = { x: 0, y: 0 };
  let shift = false, gait = '', trip = null, gone = false, viewing = null, by = null;   // viewing: { kind: 'pack' | 'sell', id }; by: what it has walked up to
  const typing = e => e.target.closest?.('input, textarea, select, [contenteditable="true"]');
  function onKey(e) {
    if (e.key === 'Shift') { shift = e.type === 'keydown'; kick(); }
    const k = KEY[e.code]; if (!k || gone || viewing || typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.type === 'keyup') keys.delete(k); else if (!e.repeat) keys.add(k);
    if (e.code.startsWith('Arrow')) e.preventDefault(); kick();
  }
  const clearKeys = () => { keys.clear(); shift = false; kick(); };
  addEventListener('keydown', onKey); addEventListener('keyup', onKey); addEventListener('blur', clearKeys);
  const pad = host.querySelector('.r3-stick'), knob = pad.firstElementChild; let padId = null;
  function padAt(e) {
    const r = pad.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    stick.x = x; stick.y = -y; knob.style.transform = `translate(${x * R * 0.55}px, ${y * R * 0.55}px)`; kick();
  }
  const padUp = e => { if (e.pointerId !== padId) return; padId = null; stick.x = stick.y = 0; knob.style.transform = ''; kick(); };
  pad.addEventListener('pointerdown', e => { padId = e.pointerId; pad.setPointerCapture(padId); padAt(e); }); pad.addEventListener('pointermove', e => { if (e.pointerId === padId) padAt(e); });
  pad.addEventListener('pointerup', padUp); pad.addEventListener('pointercancel', padUp);
  // done the way it is facing, as in the showroom
  const em = emotes(chibi, { can: () => !gait && !trip && !gone && !viewing, onEmote, kick });
  function pace(name) {
    if (gait === name) return; gait = name; if (name) em.end(false);
    if (name === 'run') chibi.play('Run_InPlace', 0.18).setEffectiveTimeScale(RUN.rate); else if (name === 'walk') chibi.play('Walk_InPlace', 0.18).setEffectiveTimeScale(WALK.rate); else { chibi.play('Idle', 0.2); chibi.mixer.timeScale = 1; }
  }
  const turnTo = (yaw, k) => { let t = yaw - a.rotation.y; t = Math.atan2(Math.sin(t), Math.cos(t)); a.rotation.y += t * k; return Math.abs(t); };
  function leave() { if (gone) return; gone = true; trip = null; keys.clear(); onLeave?.(); }
  function move(dt) {
    const p = a.position; let x = stick.x, y = stick.y, run = shift && !!chibi.clips.Run_InPlace, most = Infinity, sx, sz;
    if (gone) { p.z += WALK.speed * dt; pace('walk'); chibi.mixer.timeScale = 1; turnTo(0, Math.min(1, dt * 12)); return; }                 // out, beneath the loading
    if (keys.has('u')) y += 1; if (keys.has('d')) y -= 1; if (keys.has('r')) x += 1; if (keys.has('l')) x -= 1;
    let amount = viewing ? 0 : Math.min(1, Math.hypot(x, y));
    if (amount >= 0.15) { trip = null; const l = Math.hypot(x, y); sx = x / l; sz = -y / l; }
    else if (trip) {
      let dx, dz; trip.t += dt; if (trip.t > 14) { trip = null; pace(''); return; }
      while (trip.way.length) { [dx, dz] = [trip.way[0][0] - p.x, trip.way[0][1] - p.z]; most = Math.hypot(dx, dz); if (most > 0.04) break; trip.way.shift(); }
      if (!trip.way.length) { const t = trip; if (t.leave) { leave(); return; } pace(''); if (t.yaw == null || turnTo(t.yaw, Math.min(1, dt * 9)) < 0.03) { trip = null; t.done?.(); } return; }
      amount = 1; run = trip.run && !!chibi.clips.Run_InPlace; sx = dx / most; sz = dz / most;
    } else { pace(''); return; }
    const d = Math.min(most, (run ? RUN.speed : WALK.speed * amount) * dt);
    if (trip || free(p.x + sx * d, p.z + sz * d)) { p.x += sx * d; p.z += sz * d; }
    else for (const t of [0.35, -0.35, 0.8, -0.8, 1.25, -1.25]) { const c = Math.cos(t), n = Math.sin(t), ux = sx * c - sz * n, uz = sx * n + sz * c, e = d * Math.max(0.25, c); if (free(p.x + ux * e, p.z + uz * e)) { p.x += ux * e; p.z += uz * e; break; } }
    turnTo(Math.atan2(sx, sz), Math.min(1, dt * 12)); pace(run ? 'run' : 'walk'); chibi.mixer.timeScale = run ? 1 : 0.4 + 0.6 * amount;
    if (!trip && sz > 0.5 && p.z > Z - 0.02) leave();        // walked out at the door
  }
  // up to a pack or the counter (v), or back to walking about (null)
  const spotOf = v => { if (v.kind === 'oripa') { const o = oripaOf(v); if (!o) return null; const x = 2.72, z = W < H ? o.z1 + 0.7 : o === cabinets[0] ? o.z0 - 0.3 : o.z1 + 0.27; /* beside it, never before the other one; on a phone out of the picture */ return { x, z, yaw: Math.atan2(o.front - x, o.mid - z) }; } if (v.kind === 'sell') return C && { x: C.x, z: C.z, yaw: Math.atan2(C.to[0] - C.x, C.to[1] - C.z) }; const s = slots.find(q => q.id && q.id === v.id); if (!s) return null; const x = s.x + 0.47, z = s.z + S.reach; return { x, z, yaw: Math.atan2(s.x - x, s.z - z) + 0.15, s }; };
  function view(v, now = false) {
    const to = v && spotOf(v); if (v && !to) return false; now = now || reduce.matches;
    em.end(); viewing = v || null; if (plan.draft) shopRoom.traverse(o => { if (o.isSprite) o.visible = !viewing; }); trip = null; keys.clear(); shift = false; padId = null; stick.x = stick.y = 0; knob.style.transform = ''; canvas.style.cursor = '';
    if (to) { fitView(); if (now) { a.position.set(to.x, 0, to.z); a.rotation.y = to.yaw; } else send(to.x, to.z, { yaw: to.yaw }); }
    from.eye.copy(eye); from.aim.copy(aim); from.x = shiftBy.x; from.y = shiftBy.y; moved = now ? 1 : 0; if (now) { follow(-1); for (const o of cabinets) o.slide(viewing?.kind === 'oripa' && oripaOf(viewing) === o ? 1 : 0, -1); veil.value = viewing?.kind === 'oripa' ? 1 : 0; } kick(); return true;
  }
  function send(x, z, o) { const way = wayTo(a.position.x, a.position.z, x, z); if (!way) return; trip = { t: 0, way, run: Math.hypot(x - a.position.x, z - a.position.z) > 1.8, ...o }; kick(); }

  // ---------------------------------------------------------------- the camera: behind the chibi, looking in; never beyond the side walls
  const eye = new THREE.Vector3(), aim = new THREE.Vector3(), eyeTo = new THREE.Vector3(), aimTo = new THREE.Vector3(), from = { eye: new THREE.Vector3(), aim: new THREE.Vector3(), x: 0, y: 0 }, shiftBy = { x: 0, y: 0 };
  const stand = { eye: new THREE.Vector3(), aim: new THREE.Vector3(), x: 0, y: 0 }, probe = new THREE.PerspectiveCamera(), pv = new THREE.Vector3(); let moved = 1, W = 1, H = 1;
  const smooth = k => k * k * k * (k * (6 * k - 15) + 10);
  function fitView() {                                       // the pack (or the counter) and, where there is room, the chibi beside it, in what the panel leaves free
    const to = spotOf(viewing); if (!to) return;
    if (viewing.kind === 'oripa') {                          // square on: the whole cabinet, and where there is room the chibi beside it
      const o = oripaOf(viewing), { right = 0, bottom = 0, top = 0 } = inset(), t = Math.tan(camera.fov * Math.PI / 360) * 2, across = t * W / H * Math.max(120, W - right) / W, up = t * Math.max(140, H - bottom - top) / H, wide = across > up * 0.8;
      const d = Math.min(o.front + X - 0.5, Math.max((o.h + 0.06) / up, (o.z1 - o.z0 + (wide ? 0.7 : 0.1)) / across));      // never back into the shelf across the room
      stand.aim.set(o.front, o.h / 2, o.mid + (wide ? (o === cabinets[0] ? -0.25 : 0.25) : 0)); stand.eye.set(o.front - d, o.h / 2 + 0.16, stand.aim.z); stand.x = right / 2; stand.y = (bottom - top) / 2; return;
    }
    const { right = 0, bottom = 0, top = 0 } = inset(), w = Math.max(120, W - right), h = Math.max(140, H - bottom - top), wide = w / h > 0.8, P = [], dir = new THREE.Vector3();
    const block = (x0, x1, y0, y1, z0, z1) => { for (const x of [x0, x1]) for (const y of [y0, y1]) for (const z of [z0, z1]) P.push(new THREE.Vector3(x, y, z)); };
    if (to.s) { const { x, z } = to.s; block(x - 0.32, x + (wide ? 0.8 : 0.34), S.y - 0.12, S.y + PH + 0.16, z, z + 0.1); if (wide) block(to.x - 0.2, to.x + 0.3, 0.1, 1.2, to.z - 0.1, to.z + 0.2); dir.set(C && x - C.to[0] < 0.8 ? -0.17 : -0.3, 0.2, 1);     // from its left, past the chibi; at the pack beside the counter from straight in front, or the counter fills the view
      }
    else { block(C.to[0] - 0.3, C.x + 0.3, 0.1, 1.25, C.z - 0.6, C.z + 0.6); dir.set(0.75, 0.42, 1); }
    stand.aim.set(0, 0, 0); P.forEach(p => stand.aim.add(p)); stand.aim.divideScalar(P.length); dir.normalize();
    probe.fov = camera.fov; probe.aspect = W / H; probe.near = 0.05; probe.far = 40; probe.updateProjectionMatrix(); let a0 = 0.8, a1 = 9;
    for (let k = 0; k < 22; k++) { const d = (a0 + a1) / 2; probe.position.copy(stand.aim).addScaledVector(dir, d); probe.lookAt(stand.aim); probe.updateMatrixWorld(); if (P.every(p => { pv.copy(p).project(probe); return Math.abs(pv.x) < 0.9 * w / W && Math.abs(pv.y) < 0.9 * h / H; })) a1 = d; else a0 = d; }
    stand.eye.copy(stand.aim).addScaledVector(dir, a1); stand.x = right / 2; stand.y = (bottom - top) / 2;
  }
  function follow(dt) {
    const { x, z } = a.position, n = Math.min(1, Math.max(0, 1 / camera.aspect - 1)), near1 = THREE.MathUtils.smoothstep(z, 0.6, 1.8), side = 0.62 + (0.34 - 0.2 * near1) * n, zz = Math.min(z, Z - 0.7);
    eyeTo.set(THREE.MathUtils.clamp(x * side, -X + 0.7, X - 0.7), 2.45 + 0.2 * n, Math.max(Z + 0.5, zz + 4.5 + 0.5 * n)); aimTo.set(x * (side + 0.08 - 0.22 * n * near1), 0.95 - 0.06 * n, zz - 1.3);
    if (viewing) { eyeTo.copy(stand.eye); aimTo.copy(stand.aim); }
    const at1 = dt < 0 || reduce.matches, sx = viewing ? stand.x : 0, sy = viewing ? stand.y : 0;
    if (moved < 1 && !at1) { moved = Math.min(1, moved + dt / 0.95); const k = smooth(moved); eye.lerpVectors(from.eye, eyeTo, k); aim.lerpVectors(from.aim, aimTo, k); shiftBy.x = from.x + (sx - from.x) * k; shiftBy.y = from.y + (sy - from.y) * k; }
    else { moved = 1; const k = at1 ? 1 : 1 - Math.exp(-dt * 5); eye.lerp(eyeTo, k); aim.lerp(aimTo, k); shiftBy.x = sx; shiftBy.y = sy; }
    if (shiftBy.x || shiftBy.y) camera.setViewOffset(W, H, shiftBy.x, shiftBy.y, W, H); else if (camera.view?.enabled) camera.clearViewOffset();
    camera.position.copy(eye); camera.lookAt(aim);
    return eye.distanceToSquared(eyeTo) > 1e-6;
  }

  // ---------------------------------------------------------------- pressing a pack, the counter or the way out
  const ray = new THREE.Raycaster(), at = new THREE.Vector2(), hit = new THREE.Vector3();
  const till = C && new THREE.Box3(new THREE.Vector3(C.to[0] - 0.35, 0, C.to[1] - 0.62), new THREE.Vector3(C.to[0] + 0.35, 1.15, C.to[1] + 0.62));
  const exit = new THREE.Box3(new THREE.Vector3(D.x - D.w / 2, -0.02, Z - 0.6), new THREE.Vector3(D.x + D.w / 2, 0.1, Z + 0.2));
  function pressed(e) {
    const r = canvas.getBoundingClientRect(); at.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(at, camera);
    let got = null, far = Infinity; const tryBox = (b, v) => { if (ray.ray.intersectBox(b, hit)) { const l = hit.distanceTo(camera.position); if (l < far) { far = l; got = v; } } };
    for (const s of slots) if (s.id) tryBox(s.box, s); if (viewing?.kind === 'oripa') { got = null; far = Infinity; for (const o of cabinets) tryBox(o.box, o); if (!got || got !== oripaOf(viewing)) return got; const seat = got.seatAt(ray.ray); return seat < 0 ? null : { seat }; } if (viewing) return viewing.kind === 'pack' && got?.id !== viewing.id ? got : null; if (till) tryBox(till, 'sell'); for (const o of cabinets) tryBox(o.box, o); tryBox(exit, 'exit'); return got;
  }
  canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') canvas.style.cursor = !gone && pressed(e) ? 'pointer' : ''; });
  canvas.addEventListener('click', e => {
    const g = !gone && pressed(e); if (!g) return; keys.clear();
    if (g.seat >= 0) onSeat?.(oripaOf(viewing).id, g.seat);
    else if (g === 'exit') send(D.x, Z + 0.05, { leave: true });
    else if (g === 'sell') onSell?.();
    else if (cabinets.includes(g)) onOripa?.(g.id);
    else onPack?.(g.id);
  });


  // ---------------------------------------------------------------- what it has walked up to, and the button over it
  function around() {
    const { x, z } = a.position; let b = null;
    if (!viewing && !gone && !trip) {
      if (C && Math.hypot(C.x - x, C.z - z) < 0.62) b = { kind: 'sell' };
      else if (cabinets.length && x > cabinets[0].front - 0.8 && z > cabinets[0].z0 - 0.1 && z < cabinets.at(-1).z1 + 0.35) b = { kind: 'oripa', id: [...cabinets].sort((p, q) => Math.abs(p.mid - z) - Math.abs(q.mid - z))[0].id };
      else { let m = 0.5; for (const s of slots) if (s.id && z < s.z + 1.05 && Math.abs(s.x - x) < m) { m = Math.abs(s.x - x); b = { kind: 'pack', id: s.id }; } }
    }
    if (b?.kind !== by?.kind || b?.id !== by?.id) { by = b; onNear?.(by); }
  }
  function pin() {
    const by = tag?.at; if (!by || tag.hidden) return; /* what the button is for; while it fades out it keeps to its place */ const s = by.kind === 'pack' && slots.find(q => q.id === by.id); if (s) pv.set(s.x, S.y + PH + 0.12, s.z); else if (by.kind === 'oripa') pv.set(oripaOf(by).front, 1.5, oripaOf(by).mid); else pv.set(C.to[0], 1.2, C.to[1]); pv.project(camera);
    const w = tag.offsetWidth / 2 + 12, x = (pv.x + 1) / 2 * W, y = (1 - pv.y) / 2 * H; tag.style.translate = `${Math.round(Math.min(W - w, Math.max(w, x)))}px ${Math.round(Math.min(H * 0.7, Math.max(136, y)))}px`;
  }

  // ---------------------------------------------------------------- drawing
  let raf = 0, last = 0, onScreen = true;
  function fit() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; W = w; H = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = 40 + 14 * Math.min(1, Math.max(0, h / w - 1)); camera.updateProjectionMatrix(); if (viewing) fitView(); follow(-1); kick(); }
  function frame(now) {
    raf = 0; if (!alive) return; const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
    move(dt); if (!alive) return; chibi.mixer.update(dt); blink(chibi, dt); around(); follow(dt);
    for (const s of slots) { const to = viewing?.id && viewing.id === s.id ? 0.05 : 0; if (s.lift !== to) { s.lift = Math.abs(to - s.lift) < 1e-3 ? to : s.lift + (to - s.lift) * Math.min(1, dt * 8); s.face.position.y = STEP + PH / 2 + s.lift; } }   // the chosen pack stands up a little
    if (cabinets.length) { const on = viewing?.kind === 'oripa'; for (const o of cabinets) { o.slide(on && moved > 0.75 && oripaOf(viewing) === o ? 1 : 0, dt); o.tick(dt); } const to = on ? 1 : 0; if (veil.value !== to) veil.value = reduce.matches ? to : THREE.MathUtils.clamp(veil.value + (to ? 1 : -1) * dt / 0.45, 0, 1); }
    renderer.render(scene, camera); pin();
    if (onScreen && !document.hidden && !document.querySelector('.fit.on, .bd.on')) kick(); else last = 0;
  }
  function kick() { if (!raf && alive) raf = requestAnimationFrame(frame); }
  const ro = new ResizeObserver(fit); ro.observe(host);
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) kick(); }); io.observe(host);
  document.addEventListener('visibilitychange', kick); addEventListener('rest3d', kick);   // it rests while cards are being fitted over it (card-fit.js)
  function dispose() {
    if (!alive) return; em.end(false); alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', kick); removeEventListener('rest3d', kick);
    removeEventListener('keydown', onKey); removeEventListener('keyup', onKey); removeEventListener('blur', clearKeys);
    const seen = new Set(); scene.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [].concat(o.material)) { if (seen.has(m)) continue; seen.add(m); m.map?.dispose(); m.dispose(); } if (o.isInstancedMesh) o.dispose(); });
    for (const t of extra) t?.dispose(); key.dispose(); sun.dispose(); shelfArt.width = shelfArt.height = 0;
    renderer.dispose(); pmrem.dispose(); own.forEach(n => n.remove());
  }
  fit(); tell(0.85); await renderer.compileAsync(scene, camera).catch(() => {});
  if (alive) { follow(-1); renderer.render(scene, camera); kick(); } tell(1);
  // arrive: the last steps in from the door, once the loading lifts
  return { dispose, emote: em.emote, setPacks, setOripa: (id, v) => cabinets.find(c => c.id === id)?.set(v), chooseOripa: (id, list) => { cabinets.find(c => c.id === id)?.choose(list); kick(); }, oripas: cabinets.map(c => c.state), shelves, bare: !plan.goods, perShelf: plan.goods?.singles, setGoods, view, refit: () => { if (!viewing) return; from.eye.copy(eye); from.aim.copy(aim); from.x = shiftBy.x; from.y = shiftBy.y; fitView(); moved = 0; kick(); }, arrive() { if (reduce.matches) { a.position.set(IN[0], 0, IN[1]); follow(-1); } else if (!trip && !gone && a.position.z > IN[1]) { trip = { t: 0, way: [[...IN]], run: false }; } kick(); } };
}
