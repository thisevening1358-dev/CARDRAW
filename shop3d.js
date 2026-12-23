// CARDRAW shop interiors (owner 2026-12-24): through a shop's door on the street (street3d.js) into its own room, walked in the same way:
// WASD or the arrow keys, Shift to run, or the thumb stick. A room has no front wall and no ceiling, so the camera can stay behind the chibi
// and look in; one leaves by walking out at the doorway in front, or by pressing it.
// assets/3d/shop-<id>.json is the one measure of a room (metres; x right, z towards the camera, 0 in the middle): its size, the doorway, where
// today's packs stand, where cards are sold, and the furniture one walks round. The model, shop-<id>.glb, is built to the same file
// (D:\\blender-mcp\\shops\\room) with the street's tools, and wears the street's surfaces; its shelves are filled with real packs and cards here.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { applyLook, blink, cachedLook, facesReady, wornOf } from './chibi-look.js?v=20261222b';

const PLAN_V = '?v=20261225e', CHIBI = 'assets/3d/chibi/', CHIBI_V = '?v=20261222b', CHIBI_JS = '?v=20261222f';   // the chibi's addresses are the street's, so nothing is fetched twice
const SHEETS = ['wood', 'plaster', 'plants'].map(n => `assets/3d/town-${n}.webp?v=20261226f`), THUMBS = 'assets/3d/pack-thumbs', THUMBS_V = '?v=20261224a';   // the street's own addresses, too
const WALK = { rate: 2.99, speed: 0.28 * 2.99 }, RUN = { rate: 1.82, speed: 0.28 * 2.99 * 2.5 };
const BODY = 0.24, CELL = 0.1;                               // how near its middle comes to a thing; the grid ways are looked for on
const reduce = matchMedia('(prefers-reduced-motion: reduce)'), TOUCH = matchMedia('(pointer: coarse)').matches;

export function supported() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

// onLeave: it went out by the door; onPack(id), onSell: a pack or the counter was pressed, and game.html answers with view(): the camera and
// the chibi go there and the panel (inset() says what it covers) opens beside it. onNear({ kind, id } or null): it has walked up to one; tag, a
// button of game.html's, then hangs over it
export async function mount(host, id, { look = cachedLook(), progress = () => {}, stale = () => false, tag = null, inset = () => ({}), onLeave, onNear, onPack, onSell } = {}) {
  const late = ms => new Promise(res => setTimeout(() => res(null), ms));
  let part = 0; const tell = v => { part = Math.max(part, v); progress(part); };
  const [plan, chibi, model, woodTex, plasterTex, plantTex, printTex] = await Promise.all([
    fetch(`assets/3d/shop-${id}.json${PLAN_V}`).then(r => { if (!r.ok) throw new Error('shop plan ' + r.status); return r.json(); }),
    Promise.race([import(`./${CHIBI}Chibi.mjs${CHIBI_JS}`).then(m => { tell(0.25); return m.loadChibi(CHIBI, undefined, CHIBI_V, wornOf(look)); })
      .then(c => { tell(0.6); return facesReady(c).then(() => c); }), late(20000)]).catch(err => { console.warn('chibi', err); return null; }),
    Promise.race([new GLTFLoader().loadAsync(`assets/3d/shop-${id}.glb${PLAN_V}`), late(30000).then(() => { throw new Error('shop model: timed out'); })]),
    ...[...SHEETS, `assets/3d/shop-${id}-print.webp${PLAN_V}`].map(u => Promise.race([new THREE.TextureLoader().loadAsync(u), late(20000)]).catch(err => { console.warn('sheet', err); return null; })),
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
  scene.add(new THREE.HemisphereLight(0xffeadc, 0xc7946e, 0.34));
  const { w: RW, d: RD, h: RH } = plan.room, X = RW / 2, Z = RD / 2, D = plan.door;
  const key = new THREE.DirectionalLight(0xffdcc0, 0.72); key.position.set(2.2, 7, 4.8); key.castShadow = true;
  key.shadow.mapSize.set(TOUCH ? 1024 : 2048, TOUCH ? 1024 : 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02; key.shadow.radius = 5;
  Object.assign(key.shadow.camera, { left: -4.6, right: 4.6, top: 4.6, bottom: -4.6, near: 1, far: 16 }); scene.add(key);
  // the sun through a window behind the camera: its panes and the leaves before them lie on the floor
  const pane = document.createElement('canvas'); pane.width = pane.height = 512; {
    const g = pane.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.filter = 'blur(5px)'; g.fillStyle = '#fff';
    for (const x0 of [70, 286]) for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) g.fillRect(x0 + i * 80, 118 + j * 92, 70, 82);
    g.fillStyle = '#000'; let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 230; k++) { const u = rnd(), v = rnd(); if (rnd() < 0.4 + 0.6 * Math.abs(u - 0.5) * 2) { g.globalAlpha = 0.45 + rnd() * 0.5; g.beginPath(); g.ellipse(40 + u * 432, 90 + v * 330, 9 + rnd() * 15, 5 + rnd() * 7, rnd() * 3, 0, 7); g.fill(); } }
  }
  const sunMap = new THREE.CanvasTexture(pane), sun = new THREE.SpotLight(0xffcf9e, 4.3, 0, 0.23, 0.2, 0); sun.position.set(4.4, 10.6, 9.6); sun.target.position.set(-0.1, 0, 0.75); sun.map = sunMap;
  sun.castShadow = !TOUCH; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.02; sun.shadow.camera.near = 6; sun.shadow.camera.far = 22; scene.add(sun, sun.target);
  for (const p of plan.parts.filter(q => q.kind === 'lamp').slice(0, TOUCH ? 3 : 4)) { const l = new THREE.PointLight(0xffbd80, 1.35, 3.6, 1.8); l.position.set(p.x, p.y - 0.16, p.z); scene.add(l); }

  // ---------------------------------------------------------------- the room: the street's surfaces on the model (town.py's and pack.py's ways)
  const fine = Math.min(8, renderer.capabilities.getMaxAnisotropy()), extra = [sunMap];
  const tile = (t, u, v) => { if (!t) return; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.001 / u, 0.001 / v); t.anisotropy = fine; };   // the model gives millimetres
  tile(woodTex, 0.9, 0.34); tile(plasterTex, 1.5, 1.5);
  if (plantTex) { plantTex.flipY = false; plantTex.colorSpace = THREE.SRGBColorSpace; plantTex.anisotropy = Math.min(4, fine); }
  if (printTex) { printTex.flipY = false; printTex.colorSpace = THREE.SRGBColorSpace; printTex.anisotropy = fine; printTex.repeat.set(1, 2); }        // the sheet is half as high as the model reckons
  // real packs and cards: the model keeps the places (town.json's goods, the same here), setGoods() paints them
  const row = (n, cols, w, h, y0, dx, dy) => Array.from({ length: n }, (_, i) => [1 + dx * (i % cols), y0 + dy * Math.floor(i / cols), w, h]);
  const G = { w: 2048, h: 2556, cards: row(36, 12, 168, 235, 1, 170, 238), packs: row(42, 14, 144, 293, 715, 146, 296), singles: row(48, 12, 168, 235, 1604, 170, 238) };
  const shelfArt = document.createElement('canvas'), pen = shelfArt.getContext('2d'); shelfArt.width = G.w; shelfArt.height = G.h;
  const plate = ([x, y, w, h], r = 0) => { pen.beginPath(); pen.roundRect(x, y, w, h, r); };
  pen.imageSmoothingQuality = 'high'; pen.fillStyle = '#ded8cc'; for (const c of [...G.cards, ...G.packs, ...G.singles]) { plate(c, 7); pen.fill(); }     // blank until the pictures are in
  const goodsTex = new THREE.CanvasTexture(shelfArt); goodsTex.flipY = false; goodsTex.colorSpace = THREE.SRGBColorSpace; goodsTex.anisotropy = fine; goodsTex.repeat.set(4096 / G.w, 4096 / G.h);
  async function setGoods({ packs = [], cards = [], singles = [] } = {}) {   // as street3d.js's: packs [{ id, img }], cards and singles [picture address]
    let painted = 0, shown = 0, timer = 0;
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
    await Promise.all([fill(G.packs, packs, packOf, false), fill(G.cards, cards, get, true), fill(G.singles, singles, get, true)]); show();
  }
  const LOOK = {
    Solid: { roughness: 0.82, envMapIntensity: 0.34 }, Gloss: { roughness: 0.36, envMapIntensity: 0.5 }, Glaze: { roughness: 0.46, envMapIntensity: 0.45 }, Chrome: { envMapIntensity: 1.1 }, Plaster: { roughness: 0.96, envMapIntensity: 0.4, map: plasterTex, bumpMap: plasterTex, bumpScale: 0.8, k: 1.13 },
    Wood: { roughness: 0.6, envMapIntensity: 0.38, map: woodTex, bumpMap: woodTex, bumpScale: 0.6, k: 1.19 }, Bark: { roughness: 0.68, envMapIntensity: 0.36, map: woodTex, bumpMap: woodTex, bumpScale: 0.6, k: 1.19 },   // Bark: the beams and posts, which cast no shadow; Wall: the plaster and nothing in its light either
    Wall: { roughness: 0.96, envMapIntensity: 0.4, map: plasterTex, k: 1.1 }, Print: { roughness: 0.7, envMapIntensity: 0.4, map: printTex }, Goods: { roughness: 0.5, envMapIntensity: 0.42, map: goodsTex, alphaTest: 0.5, alphaToCoverage: true, k: 1.1 },
    Plant: { roughness: 0.8, envMapIntensity: 0.42, map: plantTex, alphaTest: 0.5, side: THREE.DoubleSide, k: 1.42 },
  };
  const made = new Map(), leaves = new Map(), shopRoom = model.scene; scene.add(shopRoom); shopRoom.updateMatrixWorld(true);
  shopRoom.traverse(o => {
    if (!o.isMesh) return; const n = o.material.name;
    if (!made.has(n)) {
      let m = o.material; if (n === 'Glow' || n === 'Lamp') { m = new THREE.MeshBasicMaterial({ vertexColors: true, name: n }); if (n === 'Lamp') m.color.setScalar(2.1); }
      if (n === 'Pane') Object.assign(m, { transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1 });
      const { k, ...L } = LOOK[n] || {}; Object.assign(m, L); if (k && L.map) m.color.setScalar(k);
      m.onBeforeCompile = sh => {                            // the model keeps the square root of its colours; the plants' leaves are cut and lit softly, as on the street
        sh.vertexShader = sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb *= vColor.rgb; vColor.rgb = max(vec3(0.), mix(vec3(dot(vColor.rgb, vec3(.3, .59, .11))), vColor.rgb, 1.16));');
        if (n === 'Plant') sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);');
      };
      m.customProgramCacheKey = () => 'room' + (n === 'Plant' ? '-plant' : ''); made.set(n, m);
    }
    o.material = made.get(n); o.castShadow = ['Solid', 'Gloss', 'Glaze', 'Wood', 'Plaster', 'Goods'].includes(n); o.receiveShadow = !['Glow', 'Lamp', 'Pane'].includes(n);
    if (n === 'Plant') { if (!plantTex) o.visible = false; else { const k = o.geometry.uuid; if (!leaves.has(k)) leaves.set(k, []); leaves.get(k).push(o); } }
  });
  for (const list of leaves.values()) {                      // one draw per kind of plant
    const im = new THREE.InstancedMesh(list[0].geometry, list[0].material, list.length); list.forEach((o, i) => { im.setMatrixAt(i, o.matrixWorld); o.removeFromParent(); });
    im.receiveShadow = true; im.castShadow = !TOUCH; im.frustumCulled = false; scene.add(im);
  }
  extra.push(goodsTex, woodTex, plasterTex, plantTex, printTex);

  const solids = [];                                         // what stands in the way: [x0, x1, z0, z1] or [x, z, r]
  for (const p of plan.parts) {
    if (p.kind === 'lamp') continue;
    if (p.r) solids.push([p.x, p.z, p.r + BODY]);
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
    const face = new THREE.Mesh(puffed, new THREE.MeshStandardMaterial({ color: 0xe2e2e2, roughness: 0.42, envMapIntensity: 0.55, alphaTest: 0.5, alphaToCoverage: true })); face.position.set(0, STEP + PH / 2, 0.01); face.rotation.x = -0.09; face.castShadow = face.receiveShadow = true; g.add(face); face.visible = false;
    return { x, z, g, face, lift: 0, id: null, box: new THREE.Box3(new THREE.Vector3(x - PW / 2 - 0.1, S.y - 0.3, z - 0.25), new THREE.Vector3(x + PW / 2 + 0.1, S.y + PH + 0.1, z + 0.3)) };
  });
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
    return !solids.some(s => s.length === 3 ? Math.hypot(x - s[0], z - s[1]) < s[2] : x > s[0] && x < s[1] && z > s[2] && z < s[3]);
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
  function pace(name) {
    if (gait === name) return; gait = name;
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
  const spotOf = v => { if (v.kind === 'sell') return C && { x: C.x, z: C.z, yaw: Math.atan2(C.to[0] - C.x, C.to[1] - C.z) }; const s = slots.find(q => q.id && q.id === v.id); if (!s) return null; const x = s.x + 0.47, z = s.z + S.reach; return { x, z, yaw: Math.atan2(s.x - x, s.z - z) + 0.15, s }; };
  function view(v, now = false) {
    const to = v && spotOf(v); if (v && !to) return false; now = now || reduce.matches;
    viewing = v || null; trip = null; keys.clear(); shift = false; padId = null; stick.x = stick.y = 0; knob.style.transform = ''; canvas.style.cursor = '';
    if (to) { fitView(); if (now) { a.position.set(to.x, 0, to.z); a.rotation.y = to.yaw; } else send(to.x, to.z, { yaw: to.yaw }); }
    from.eye.copy(eye); from.aim.copy(aim); from.x = shiftBy.x; from.y = shiftBy.y; moved = now ? 1 : 0; if (now) follow(-1); kick(); return true;
  }
  function send(x, z, o) { const way = wayTo(a.position.x, a.position.z, x, z); if (!way) return; trip = { t: 0, way, run: Math.hypot(x - a.position.x, z - a.position.z) > 1.8, ...o }; kick(); }

  // ---------------------------------------------------------------- the camera: behind the chibi, looking in; never beyond the side walls
  const eye = new THREE.Vector3(), aim = new THREE.Vector3(), eyeTo = new THREE.Vector3(), aimTo = new THREE.Vector3(), from = { eye: new THREE.Vector3(), aim: new THREE.Vector3(), x: 0, y: 0 }, shiftBy = { x: 0, y: 0 };
  const stand = { eye: new THREE.Vector3(), aim: new THREE.Vector3(), x: 0, y: 0 }, probe = new THREE.PerspectiveCamera(), pv = new THREE.Vector3(); let moved = 1, W = 1, H = 1;
  const smooth = k => k * k * k * (k * (6 * k - 15) + 10);
  function fitView() {                                       // the pack (or the counter) and, where there is room, the chibi beside it, in what the panel leaves free
    const to = spotOf(viewing); if (!to) return; const { right = 0, bottom = 0, top = 0 } = inset(), w = Math.max(120, W - right), h = Math.max(140, H - bottom - top), wide = w / h > 0.8, P = [], dir = new THREE.Vector3();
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
    for (const s of slots) if (s.id) tryBox(s.box, s); if (viewing) return viewing.kind === 'pack' && got?.id !== viewing.id ? got : null; if (till) tryBox(till, 'sell'); tryBox(exit, 'exit'); return got;
  }
  canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') canvas.style.cursor = !gone && pressed(e) ? 'pointer' : ''; });
  canvas.addEventListener('click', e => {
    const g = !gone && pressed(e); if (!g) return; keys.clear();
    if (g === 'exit') send(D.x, Z + 0.05, { leave: true });
    else if (g === 'sell') onSell?.();
    else onPack?.(g.id);
  });

  // ---------------------------------------------------------------- what it has walked up to, and the button over it
  function around() {
    const { x, z } = a.position; let b = null;
    if (!viewing && !gone && !trip) {
      if (C && Math.hypot(C.x - x, C.z - z) < 0.62) b = { kind: 'sell' };
      else { let m = 0.5; for (const s of slots) if (s.id && z < s.z + 1.05 && Math.abs(s.x - x) < m) { m = Math.abs(s.x - x); b = { kind: 'pack', id: s.id }; } }
    }
    if (b?.kind !== by?.kind || b?.id !== by?.id) { by = b; onNear?.(by); }
  }
  function pin() {
    if (!tag || !by) return; const s = by.kind === 'pack' && slots.find(q => q.id === by.id); if (s) pv.set(s.x, S.y + PH + 0.12, s.z); else pv.set(C.to[0], 1.2, C.to[1]); pv.project(camera);
    const w = tag.offsetWidth / 2 + 12, x = (pv.x + 1) / 2 * W, y = (1 - pv.y) / 2 * H; tag.style.translate = `${Math.round(Math.min(W - w, Math.max(w, x)))}px ${Math.round(Math.min(H * 0.7, Math.max(136, y)))}px`;
  }

  // ---------------------------------------------------------------- drawing
  let raf = 0, last = 0, onScreen = true;
  function fit() { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; W = w; H = h; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = 40 + 14 * Math.min(1, Math.max(0, h / w - 1)); camera.updateProjectionMatrix(); if (viewing) fitView(); follow(-1); kick(); }
  function frame(now) {
    raf = 0; if (!alive) return; const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
    move(dt); if (!alive) return; chibi.mixer.update(dt); blink(chibi, dt); around(); follow(dt);
    for (const s of slots) { const to = viewing?.id && viewing.id === s.id ? 0.05 : 0; if (s.lift !== to) { s.lift = Math.abs(to - s.lift) < 1e-3 ? to : s.lift + (to - s.lift) * Math.min(1, dt * 8); s.face.position.y = STEP + PH / 2 + s.lift; } }   // the chosen pack stands up a little
    renderer.render(scene, camera); if (by) pin();
    if (onScreen && !document.hidden) kick(); else last = 0;
  }
  function kick() { if (!raf && alive) raf = requestAnimationFrame(frame); }
  const ro = new ResizeObserver(fit); ro.observe(host);
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) kick(); }); io.observe(host);
  document.addEventListener('visibilitychange', kick);
  function dispose() {
    if (!alive) return; alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', kick);
    removeEventListener('keydown', onKey); removeEventListener('keyup', onKey); removeEventListener('blur', clearKeys);
    const seen = new Set(); scene.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [].concat(o.material)) { if (seen.has(m)) continue; seen.add(m); m.map?.dispose(); m.dispose(); } if (o.isInstancedMesh) o.dispose(); });
    for (const t of extra) t?.dispose(); key.dispose(); sun.dispose(); shelfArt.width = shelfArt.height = 0;
    renderer.dispose(); pmrem.dispose(); own.forEach(n => n.remove());
  }
  fit(); tell(0.85); await renderer.compileAsync(scene, camera).catch(() => {});
  if (alive) { follow(-1); renderer.render(scene, camera); kick(); } tell(1);
  // arrive: the last steps in from the door, once the loading lifts
  return { dispose, setPacks, setGoods, view, refit: () => { if (!viewing) return; from.eye.copy(eye); from.aim.copy(aim); from.x = shiftBy.x; from.y = shiftBy.y; fitView(); moved = 0; kick(); }, arrive() { if (reduce.matches) { a.position.set(IN[0], 0, IN[1]); follow(-1); } else if (!trip && !gone && a.position.z > IN[1]) { trip = { t: 0, way: [[...IN]], run: false }; } kick(); } };
}
