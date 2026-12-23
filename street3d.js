// CARDRAW 거리 (owner 2026-12-23): 팩 사러가기 leaves the showroom for this street, and the user's chibi walks it: WASD or the arrow keys,
// Shift to run, or the thumb stick. The street is assets/3d/town.glb, and town.json, written by the same script (D:\\blender-mcp\\town),
// says where one can walk, how the street bends and where the machine and the shop doors are. The camera follows from behind and turns
// with the street, never with the chibi: there is nothing built behind the start.
// The machine is used where it stands: view(true) brings the camera to its front and wakes the lanes (vending-lanes.js); game.html
// shows the buying panel beside it. The shops themselves stay in game.html (#shop=...).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeLanes } from './vending-lanes.js?v=20261223b';
import { applyLook, blink, cachedLook, facesReady, wornOf } from './chibi-look.js?v=20261222b';

// the same addresses as vending3d.js and room3d.js, so nothing is fetched twice
const TOWN = 'assets/3d/town.glb?v=20261224v', PLAN = 'assets/3d/town.json?v=20261224v', MACHINE = 'assets/3d/chibi-vending.glb?v=20261220a';
const SHEETS = ['wood', 'plaster', 'print', 'shop'].map(n => `assets/3d/town-${n}.webp?v=20261224v`);     // the stationer's surfaces and prints, and the official shop's cards
const THUMBS = 'assets/3d/pack-thumbs', THUMBS_V = '?v=20261224a';   // tools/pack_thumbs.py
const CHIBI = 'assets/3d/chibi/', CHIBI_V = '?v=20261222b', CHIBI_JS = '?v=20261222f';
const WALK = { rate: 2.99, speed: 0.28 * 2.99 }, RUN = { rate: 1.82, speed: 0.28 * 2.99 * 2.5 };   // as in the showroom
const LOGO = 'assets/logo-cardraw.png?v=20261205';
const PARK = [0.98, 0.98], NEAR = 1.25, MOVE = 1.15;            // beside the machine, in its own metres (its right, out of its front); how close counts as at it; the camera's way there, seconds
const reduce = matchMedia('(prefers-reduced-motion: reduce)'), TOUCH = matchMedia('(pointer: coarse)').matches;

export function supported() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

// progress(0..1) never goes back; the promise settles once the first picture is on the screen
export async function mount(host, { look = cachedLook(), progress = () => {}, stale = () => false, onNear, onMachine, onSelect, inset = () => ({}) } = {}) {
  const part = { street: 0, machine: 0, chibi: 0, draw: 0 }, WEIGHT = { street: 0.4, machine: 0.2, chibi: 0.25, draw: 0.15 };
  const tell = (k, v) => { part[k] = Math.max(part[k], Math.min(1, v)); progress(Object.keys(part).reduce((s, n) => s + part[n] * WEIGHT[n], 0)); };
  const late = ms => new Promise(res => setTimeout(() => res(null), ms));
  const glb = (url, k, size) => new GLTFLoader().loadAsync(url, e => tell(k, e.loaded / (e.lengthComputable ? e.total : size) * 0.9)).then(g => { tell(k, 1); return g; });
  const [town, plan, machine, chibi, ...sheets] = await Promise.all([
    Promise.race([glb(TOWN, 'street', 8.5e6), late(30000).then(() => { throw new Error('street: timed out'); })]),
    fetch(PLAN).then(r => { if (!r.ok) throw new Error('street plan ' + r.status); return r.json(); }),
    Promise.race([glb(MACHINE, 'machine', 1.65e6), late(20000)]).catch(err => { console.warn('machine', err); return null; }),
    Promise.race([import(`./${CHIBI}Chibi.mjs${CHIBI_JS}`).then(m => { tell('chibi', 0.3); return m.loadChibi(CHIBI, undefined, CHIBI_V, wornOf(look)); })
      .then(c => { tell('chibi', 0.8); return facesReady(c).then(() => c); }), late(20000)]).catch(err => { console.warn('chibi', err); return null; }),
    ...SHEETS.map(u => Promise.race([new THREE.TextureLoader().loadAsync(u), late(20000)]).catch(err => { console.warn('sheet', err); return null; })),
  ]);
  if (stale()) return null;                                  // left meanwhile: the stage may already belong to the next way out
  tell('machine', 1); tell('chibi', 1);

  host.innerHTML = '<canvas class="r3-canvas" aria-hidden="true"></canvas><div class="v3-slots" role="group" aria-label="자판기 칸" inert></div><div class="r3-stick" aria-hidden="true"><i></i></div>';
  const canvas = host.querySelector('canvas'), layer = host.querySelector('.v3-slots'), own = [...host.children];
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, TOUCH ? 1.75 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), pmrem = new THREE.PMREMGenerator(renderer), camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  scene.add(new THREE.HemisphereLight(0xdcefff, 0xd9c39c, 0.4));
  scene.fog = new THREE.Fog(0xcfe8f4, 45, 260); camera.far = 190;
  const SUN = new THREE.Vector3(1.6, 8.2, 5.6), sun = new THREE.DirectionalLight(0xffedcb, 2.7), REACH = 11;
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4;
  Object.assign(sun.shadow.camera, { left: -REACH, right: REACH, top: REACH, bottom: -REACH, near: 1, far: 34 });
  scene.add(sun, sun.target);
  const sky = document.createElement('canvas'); sky.width = 2; sky.height = 256;    // the same midday sky as at the machine
  const g2 = sky.getContext('2d'), grad = g2.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#4aa8e8'); grad.addColorStop(0.55, '#a5dbf5'); grad.addColorStop(1, '#e6f4fa'); g2.fillStyle = grad; g2.fillRect(0, 0, 2, 256);
  const skyTex = new THREE.CanvasTexture(sky); skyTex.colorSpace = THREE.SRGBColorSpace; scene.background = skyTex;

  // the model keeps the square root of its colours (dark tones keep their steps in 8 bits); leaves move a little in the wind
  const time = { value: 0 }, tinted = (m, leaf) => { m.onBeforeCompile = sh => {
    sh.uniforms.uT = time;
    sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb *= vColor.rgb; vColor.rgb = max(vec3(0.), mix(vec3(dot(vColor.rgb, vec3(.3, .59, .11))), vColor.rgb, 1.22));')
      .replace('#include <begin_vertex>', '#include <begin_vertex>' + (leaf ? `
        #ifdef USE_INSTANCING
          float ph = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z;
          transformed += vec3(sin(uT * 1.1 + ph + position.y * 2.), sin(uT * 1.7 + ph + position.x * 5.) * .5, cos(uT * .9 + ph + position.x * 2.)) * .022;
        #endif` : ''));
  }; m.customProgramCacheKey = () => leaf ? 'town-leaf' : 'town'; return m; };
  const [woodTex, plasterTex, printTex, shopTex] = sheets, fine = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const tile = (t, u, v) => { if (!t) return; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.001 / u, 0.001 / v); t.anisotropy = fine; };   // the model gives millimetres
  tile(woodTex, 0.9, 0.34); tile(plasterTex, 1.5, 1.5);
  for (const t of [printTex, shopTex]) if (t) { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = fine; }
  const LOOK = {                                             // what the matte 'Solid' cannot be: glossy, glazed, wooden, plastered, printed
    Solid: { envMapIntensity: 0.38 }, Gloss: { roughness: 0.3, envMapIntensity: 0.62 }, Glaze: { roughness: 0.46, envMapIntensity: 0.5 },
    Wood: { roughness: 0.68, envMapIntensity: 0.42, map: woodTex, bumpMap: woodTex, bumpScale: 0.6 }, Plaster: { roughness: 0.96, envMapIntensity: 0.62, map: plasterTex, bumpMap: plasterTex, bumpScale: 0.8 },
    Print: { roughness: 0.62, envMapIntensity: 0.6, map: printTex }, Chrome: { envMapIntensity: 1.25 },
  };
  // what the official shop sells: the model keeps the places (town.json's goods), setGoods() paints packs and cards into them
  const G = plan.goods, shelfArt = document.createElement('canvas'), pen = shelfArt.getContext('2d'); shelfArt.width = G.w; shelfArt.height = G.h;
  const plate = ([x, y, w, h], r = 0) => { pen.beginPath(); pen.roundRect(x, y, w, h, r); };
  pen.imageSmoothingQuality = 'high'; pen.fillStyle = '#ded8cc'; for (const c of [...G.cards, ...G.packs]) { plate(c, 7); pen.fill(); }     // blank until the pictures are in
  const goodsTex = new THREE.CanvasTexture(shelfArt); goodsTex.flipY = false; goodsTex.colorSpace = THREE.SRGBColorSpace; goodsTex.anisotropy = fine;
  goodsTex.wrapS = goodsTex.wrapT = THREE.ClampToEdgeWrapping; goodsTex.repeat.set(2048 / G.w, 2048 / G.h);        // the model measures in 2048ths
  async function setGoods({ packs = [], cards = [] } = {}) {   // packs: [{ id, img }], cards: [picture address]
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
    const small = Promise.all([get(THUMBS + '.webp' + THUMBS_V), fetch(THUMBS + '.json' + THUMBS_V).then(r => r.json())]).catch(() => null);   // the packs in one small sheet; a pack newer than the sheet comes from its own picture
    const packOf = async p => { const s = await small, n = s ? s[1].ids.indexOf(p.id) : -1; return n < 0 ? get(p.img) : { img: s[0].img, x: n % s[1].cols * s[1].w, y: Math.floor(n / s[1].cols) * s[1].h, w: s[1].w, h: s[1].h }; };
    await Promise.all([fill(G.packs, packs, packOf, false), fill(G.cards, cards, get, true)]); show();
  }
  const street = town.scene, made = new Map(), leaves = new Map(); scene.add(street); street.updateMatrixWorld(true);
  street.traverse(o => {
    if (!o.isMesh) return;
    const n = o.material.name;
    if (!made.has(n)) {
      let m = o.material;
      if (n === 'Glow') m = new THREE.MeshBasicMaterial({ vertexColors: true, name: n });
      if (n === 'Glass') Object.assign(m, { transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.6 });
      if (n === 'Pane') Object.assign(m, { transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 0.9 });   // the official shop's clearer glass
      if (n === 'Leaf') { m.side = THREE.DoubleSide; m.envMapIntensity = 0.4; }
      if (n === 'Lit' || n === 'Show') m = new THREE.MeshBasicMaterial({ vertexColors: true, name: n, map: n === 'Lit' ? printTex : shopTex });
      if (n === 'Show') { m.alphaTest = 0.5; m.alphaToCoverage = true; }          // the big cards are cut-outs, one before the other
      if (n === 'Goods') { m = new THREE.MeshBasicMaterial({ vertexColors: true, name: n, map: goodsTex, alphaTest: 0.5 }); m.alphaToCoverage = true; m.color.setScalar(1.12); }
      if (n === 'Lamp') { m = new THREE.MeshBasicMaterial({ vertexColors: true, name: n }); m.color.setScalar(2.1); }   // lights stay white where the tone curve greys plain white
      if (LOOK[n]) Object.assign(m, LOOK[n]);
      if (n === 'Wood' && woodTex) m.color.setScalar(1.19);
      if (n === 'Plaster' && plasterTex) m.color.setScalar(1.13);
      made.set(n, tinted(m, n === 'Leaf'));
    }
    o.material = made.get(n); o.receiveShadow = !['Glow', 'Lit', 'Show', 'Lamp', 'Goods'].includes(n); o.castShadow = ['Solid', 'Gloss', 'Glaze', 'Wood', 'Plaster'].includes(n);
    if (n === 'Leaf') { const k = o.geometry.uuid; if (!leaves.has(k)) leaves.set(k, []); leaves.get(k).push(o); }
  });
  for (const list of leaves.values()) {                      // one draw per kind of plant
    const im = new THREE.InstancedMesh(list[0].geometry, list[0].material, list.length);
    list.forEach((o, i) => { im.setMatrixAt(i, o.matrixWorld); o.removeFromParent(); });
    im.castShadow = im.receiveShadow = true; im.frustumCulled = false; scene.add(im);
  }
  // the words on the signs: the card shop's is the site's logo file (it will change one day: swap the file and its version here); the stationer's is painted on its board in the model
  const lay = (name, tall, t, wide) => { const at = street.getObjectByName(name); if (!alive || !at) { t.dispose(); return; } t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; at.add(new THREE.Mesh(new THREE.PlaneGeometry(tall * wide, tall), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }))); kick(); };
  new THREE.TextureLoader().load(LOGO, t => lay('Sign_Logo', 0.43, t, t.image.width / t.image.height));
  const spins = []; street.traverse(o => { if (/^Spin_/.test(o.name)) spins.push(o); });   // paper pinwheels
  let alive = true, raf = 0, last = 0, onScreen = true;
  // ---------------------------------------------------------------- the machine
  const V = plan.vend, box = machine?.scene, out = new THREE.Vector3(V.nx, 0, V.nz), side = new THREE.Vector3(V.nz, 0, -V.nx);   // out of its front; to its right
  const by = (r, o, y = 0) => new THREE.Vector3(V.x, y, V.z).addScaledVector(side, r).addScaledVector(out, o);                  // a place in its own metres
  let lanes = null;
  if (box) {
    box.position.set(V.x, V.y, V.z); box.rotation.y = Math.atan2(V.nx, V.nz);
    box.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    scene.add(box); box.updateMatrixWorld(true);
    lanes = makeLanes({ root: box, layer, host, camera, kick: () => kick(), onSelect, visible: () => onScreen && !document.hidden, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) });
  }

  // ---------------------------------------------------------------- the ground: a cell is free when the chibi's middle may be there
  const bits = [], cellOf = (x, z) => [Math.floor((x - plan.x0) / plan.cell), Math.floor((z - plan.z0) / plan.cell)];
  plan.free.forEach((r, j) => { const o = new Uint8Array(plan.nx); for (let i = 0; i < plan.nx; i++) o[i] = parseInt(r[i >> 2], 16) >> (3 - (i & 3)) & 1; bits[j] = o; });
  const free = (x, z) => { const [i, j] = cellOf(x, z); return !!bits[j]?.[i]; };
  const line = plan.line;                                    // [x, z, tx, tz] along the middle of the street, away from the start
  function alongAt(x, z) {                                   // the way the street runs where one stands
    let b = 0, m = Infinity; line.forEach((p, i) => { const d = (p[0] - x) ** 2 + (p[1] - z) ** 2; if (d < m) { m = d; b = i; } });
    const p = line[Math.min(line.length - 1, b + 5)]; return { yaw: Math.atan2(p[2], -p[3]), off: (x - line[b][0]) * -line[b][3] + (z - line[b][1]) * line[b][2] };
  }
  const clear = (ax, az, bx, bz) => { const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.02); for (let i = 1; i <= n; i++) if (!free(ax + (bx - ax) * i / n, az + (bz - az) * i / n)) return false; return true; };
  function wayTo(ax, az, bx, bz) {                           // round whatever stands between: the flood from the goal, then its corners only
    if (clear(ax, az, bx, bz)) return [[bx, bz]];
    const { nx, nz, cell } = plan, far = new Int32Array(nx * nz).fill(-1), [gi, gj] = cellOf(bx, bz), [si, sj] = cellOf(ax, az), q = [gj * nx + gi]; far[q[0]] = 0;
    for (let h = 0; h < q.length && far[sj * nx + si] < 0; h++) { const c = q[h], i = c % nx, j = (c - i) / nx; for (const [u, v] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = (j + v) * nx + i + u; if (bits[j + v]?.[i + u] && far[k] < 0) { far[k] = far[c] + 1; q.push(k); } } }
    if (far[sj * nx + si] < 0) return null;
    const P = [[ax, az]]; let i = si, j = sj;
    while (far[j * nx + i] > 0) { let b = null; for (const [u, v] of [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const f = far[(j + v) * nx + i + u]; if (bits[j + v]?.[i + u] && f >= 0 && (u === 0 || v === 0 || (bits[j][i + u] && bits[j + v][i])) && (!b || f < b[0])) b = [f, i + u, j + v]; } [, i, j] = b; P.push([plan.x0 + (i + 0.5) * cell, plan.z0 + (j + 0.5) * cell]); }
    P.push([bx, bz]); const W = []; let at = 0;
    while (at < P.length - 1) { let k = P.length - 1; while (k > at + 1 && !clear(...P[at], ...P[k])) k--; W.push(P[k]); at = k; }
    return W;
  }
  let park = by(...PARK); for (let r = 0; r < 1 && !free(park.x, park.z); r += 0.05) park = by(PARK[0], PARK[1] + r);

  // ---------------------------------------------------------------- the chibi
  const a = chibi?.actor, away = Math.PI;                    // away: facing down the alley, its back to the camera
  if (chibi) {
    a.traverse(o => { if (o.isMesh) o.castShadow = true; });
    applyLook(chibi, look, () => kick());
    a.position.set(plan.start[0], 0, plan.start[1]); a.rotation.y = away; scene.add(a);
    const rf = chibi.clips.Run_Forward, tr = rf?.tracks.find(t => t.name === 'Root.position');
    if (tr && rf.duration > 0) { const v = tr.values, d = Math.abs(v[v.length - 1] - v[2]) * a.scale.z; if (d > 0.05) RUN.speed = d / rf.duration * RUN.rate; }
    chibi.play('Idle', 0);
  }

  // ---------------------------------------------------------------- walking
  const KEY = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
  const keys = new Set(), stick = { x: 0, y: 0 };
  let shift = false, gait = '', trip = null, near = false, buying = false, heading = 0;   // heading: the way the camera looks, 0 = -z, right is +
  const typing = e => e.target.closest?.('input, textarea, select, [contenteditable="true"]');
  function onKey(e) {
    if (e.key === 'Shift') { shift = e.type === 'keydown'; kick(); }
    const k = KEY[e.code]; if (!k || buying || typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.type === 'keydown') keys.add(k); else keys.delete(k);
    if (e.code.startsWith('Arrow')) e.preventDefault();
    kick();
  }
  const clearKeys = () => { keys.clear(); shift = false; kick(); };
  addEventListener('keydown', onKey); addEventListener('keyup', onKey); addEventListener('blur', clearKeys);
  const pad = host.querySelector('.r3-stick'), knob = pad.firstElementChild; let padId = null;
  function padAt(e) {
    const r = pad.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R;
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    stick.x = x; stick.y = -y; knob.style.transform = `translate(${x * R * 0.55}px, ${y * R * 0.55}px)`; kick();
  }
  const padUp = e => { if (e.pointerId !== padId) return; padId = null; stick.x = stick.y = 0; knob.style.transform = ''; kick(); };
  pad.addEventListener('pointerdown', e => { padId = e.pointerId; pad.setPointerCapture(padId); padAt(e); });
  pad.addEventListener('pointermove', e => { if (e.pointerId === padId) padAt(e); });
  pad.addEventListener('pointerup', padUp); pad.addEventListener('pointercancel', padUp);

  function pace(name) {
    if (gait === name) return; gait = name;
    if (name === 'run') chibi.play('Run_InPlace', 0.18).setEffectiveTimeScale(RUN.rate);
    else if (name === 'walk') chibi.play('Walk_InPlace', 0.18).setEffectiveTimeScale(WALK.rate);
    else { chibi.play('Idle', 0.2); chibi.mixer.timeScale = 1; }
  }
  const faceIt = Math.atan2(V.x + side.x * 0.1 - park.x, V.z + side.z * 0.1 - park.z);
  const turnTo = (yaw, k) => { let t = yaw - a.rotation.y; t = Math.atan2(Math.sin(t), Math.cos(t)); a.rotation.y += t * k; return Math.abs(t); };
  function move(dt) {
    let x = stick.x, y = stick.y, amount;
    if (keys.has('u')) y += 1; if (keys.has('d')) y -= 1; if (keys.has('r')) x += 1; if (keys.has('l')) x -= 1;
    amount = Math.min(1, Math.hypot(x, y));
    let run = shift && !!chibi.clips.Run_InPlace, most = Infinity, sx, sz;
    if (amount >= 0.15 && !buying) {                         // as the camera sees it: up is down the street
      trip = null; const l = Math.hypot(x, y), c = Math.cos(heading), n = Math.sin(heading); x /= l; y /= l; sx = x * c + y * n; sz = x * n - y * c;
    } else if (trip) {                                       // on its way to the machine
      let dx, dz; trip.t += dt;
      while (trip.way.length) { [dx, dz] = [trip.way[0][0] - a.position.x, trip.way[0][1] - a.position.z]; most = Math.hypot(dx, dz); if (most > 0.05) break; trip.way.shift(); }
      if (!trip.way.length || trip.t > 14) { pace(''); if (turnTo(faceIt, Math.min(1, dt * 9)) < 0.03) trip = null; return; }
      amount = 1; run = trip.run && !!chibi.clips.Run_InPlace; sx = dx / most; sz = dz / most;
    } else { pace(''); return; }
    const d = Math.min(most, (run ? RUN.speed : WALK.speed * amount) * dt), p = a.position;
    if (free(p.x + sx * d, p.z + sz * d)) { p.x += sx * d; p.z += sz * d; }
    else for (const t of [0.35, -0.35, 0.8, -0.8, 1.25, -1.25]) {   // along whatever is in the way: the nearest direction that is open
      const c = Math.cos(t), n = Math.sin(t), ux = sx * c - sz * n, uz = sx * n + sz * c, e = d * Math.max(0.25, c);
      if (free(p.x + ux * e, p.z + uz * e)) { p.x += ux * e; p.z += uz * e; break; }
    }
    turnTo(Math.atan2(sx, sz), Math.min(1, dt * 12));
    pace(run ? 'run' : 'walk'); chibi.mixer.timeScale = run ? 1 : 0.4 + 0.6 * amount;
  }

  // ---------------------------------------------------------------- the camera: behind the chibi, or in front of the machine
  const eye = new THREE.Vector3(), aim = new THREE.Vector3(), eyeTo = new THREE.Vector3(), aimTo = new THREE.Vector3(), from = { eye: new THREE.Vector3(), aim: new THREE.Vector3(), x: 0, y: 0 }, shiftBy = { x: 0, y: 0 };
  let moved = 1, W = 1, H = 1;                               // moved: 0..1 of the way between the two
  const smooth = k => k * k * k * (k * (6 * k - 15) + 10);
  const probe = new THREE.PerspectiveCamera(), pv = new THREE.Vector3(), stand = { eye: new THREE.Vector3(), aim: new THREE.Vector3(), x: 0, y: 0 };
  function fitMachine() {                                    // the whole machine in what the panel leaves free, a little from its left
    const { right = 0, bottom = 0, top = 0 } = inset(), w = Math.max(120, W - right), h = Math.max(160, H - bottom - top), wide = w / h > 0.95;
    const lo = [-0.54, -0.4], hi = [wide ? PARK[0] + 0.34 : 0.54, 0.4], P = [];
    for (const r of [lo[0], hi[0]]) for (const o of [lo[1], hi[1]]) for (const y of [V.y - 0.02, V.y + 1.42]) P.push(by(r, o, y));
    if (wide) for (const y of [0, 1.28]) P.push(by(PARK[0] + 0.34, PARK[1] + 0.3, y));
    const view = by(-0.3, 1).sub(by(0, 0)).setY(0.17).normalize(); stand.aim.copy(by((lo[0] + hi[0]) / 2, wide ? 0.3 : 0.2, V.y + 0.7));
    probe.fov = camera.fov; probe.aspect = W / H; probe.near = 0.05; probe.far = 60; probe.updateProjectionMatrix();
    let a0 = 1, a1 = 14;
    for (let k = 0; k < 24; k++) {
      const d = (a0 + a1) / 2; probe.position.copy(stand.aim).addScaledVector(view, d); probe.lookAt(stand.aim); probe.updateMatrixWorld();
      if (P.every(p => { pv.copy(p).project(probe); return Math.abs(pv.x) < 0.92 * w / W && Math.abs(pv.y) < 0.92 * h / H; })) a1 = d; else a0 = d;
    }
    stand.eye.copy(stand.aim).addScaledVector(view, a1); stand.x = right / 2; stand.y = (bottom - top) / 2;
  }
  function follow(dt) {
    const x = a ? a.position.x : plan.start[0], z = a ? a.position.z : plan.start[1], n = Math.min(1, Math.max(0, 1 / camera.aspect - 1)), s = alongAt(x, z);   // n: a narrow screen stands farther back
    const now = dt < 0 || reduce.matches; heading += (s.yaw - heading) * (now ? 1 : 1 - Math.exp(-dt * 2.2));
    const tx = Math.sin(heading), tz = -Math.cos(heading), back = 4.8 + 0.5 * n, lean = THREE.MathUtils.clamp(s.off * 0.42, -1.3, 1.3);
    if (buying) { eyeTo.copy(stand.eye); aimTo.copy(stand.aim); }
    else {
      eyeTo.set(x - tx * back + tz * lean, 2.3 + 0.25 * n, z - tz * back - tx * lean);
      aimTo.set(x + tx * 1.6 + tz * lean * 0.5, 0.98, z + tz * 1.6 - tx * lean * 0.5);
    }
    if (moved < 1) {                                         // from one to the other in one sweep
      moved = now ? 1 : Math.min(1, moved + dt / MOVE); const k = smooth(moved);
      eye.lerpVectors(from.eye, eyeTo, k); aim.lerpVectors(from.aim, aimTo, k);
      shiftBy.x = from.x + ((buying ? stand.x : 0) - from.x) * k; shiftBy.y = from.y + ((buying ? stand.y : 0) - from.y) * k;
    } else {
      const k = now || buying ? 1 : 1 - Math.exp(-dt * 6);
      eye.lerp(eyeTo, k); aim.lerp(aimTo, k); shiftBy.x = buying ? stand.x : 0; shiftBy.y = buying ? stand.y : 0;
    }
    if (shiftBy.x || shiftBy.y) camera.setViewOffset(W, H, shiftBy.x, shiftBy.y, W, H); else if (camera.view?.enabled) camera.clearViewOffset();
    camera.position.copy(eye); camera.lookAt(aim);
    // the sun's shadows go along, in whole steps of the shadow picture so their edges stay still
    const cx = x + tx * 4.5, cz = z + tz * 4.5, g = 1.0; sun.target.position.set(Math.round(cx / g) * g, 0, Math.round(cz / g) * g); sun.position.copy(sun.target.position).addScaledVector(SUN, 1.6);
    return moved < 1 || eye.distanceToSquared(eyeTo) > 1e-6;
  }
  const ray = new THREE.Raycaster(), at = new THREE.Vector2(), solid = box && new THREE.Box3().setFromObject(box).expandByScalar(0.22);   // a little more than the machine: easy to hit with a thumb
  function onIt(e) {
    if (!solid) return false;
    const r = canvas.getBoundingClientRect(); at.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
    ray.setFromCamera(at, camera); return ray.ray.intersectsBox(solid);
  }
  canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') canvas.style.cursor = !buying && onIt(e) ? 'pointer' : ''; });
  canvas.addEventListener('click', e => { if (!buying && onIt(e)) onMachine?.(); });
  // to the machine (true) or back to the street (false); at once when the page opens there or motion is reduced
  function view(on, now = false) {
    if (on === buying || !lanes) return; buying = on; now = now || reduce.matches;
    keys.clear(); shift = false; padId = null; stick.x = stick.y = 0; knob.style.transform = ''; canvas.style.cursor = '';
    layer.inert = !on; layer.classList.toggle('on', on);
    if (on) {
      fitMachine();
      if (a) {
        const way = wayTo(a.position.x, a.position.z, park.x, park.z);
        if (now || !way) { a.position.set(park.x, 0, park.z); a.rotation.y = faceIt; trip = null; }
        else trip = { t: 0, way, run: Math.hypot(park.x - a.position.x, park.z - a.position.z) > 1.8 };
      }
    } else trip = null;
    from.eye.copy(eye); from.aim.copy(aim); from.x = shiftBy.x; from.y = shiftBy.y; moved = now ? 1 : 0;
    if (now) follow(-1); kick();
  }

  function fit() {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return; W = w; H = h;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = 40 + 16 * Math.min(1, Math.max(0, h / w - 1)); camera.updateProjectionMatrix(); if (buying) { fitMachine(); moved = 1; } follow(-1); kick();
  }
  function frame(now) {
    raf = 0; if (!alive) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
    if (chibi) {
      move(dt); if (!alive) return;
      chibi.mixer.update(dt); blink(chibi, dt);
      const is = !!lanes && !buying && Math.hypot(park.x - a.position.x, park.z - a.position.z) < NEAR; if (is !== near) { near = is; onNear?.(near); }
    }
    if (!reduce.matches) { time.value += dt; spins.forEach((o, i) => o.rotateZ(-dt * (1.5 + i * 0.35 + 1.2 * Math.sin(time.value * 0.45 + i * 1.3)))); }   // the wind comes and goes
    const drift = follow(dt), busy = lanes?.step(now);
    renderer.render(scene, camera);
    if (buying) lanes.place();
    if ((chibi || drift || busy) && onScreen && !document.hidden) kick(); else last = 0;
  }
  function kick() { if (!raf && alive) raf = requestAnimationFrame(frame); }
  const ro = new ResizeObserver(fit); ro.observe(host);
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) kick(); }); io.observe(host);
  document.addEventListener('visibilitychange', kick);

  function dispose() {
    if (!alive) return; alive = false; lanes?.settle(); cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
    document.removeEventListener('visibilitychange', kick);
    removeEventListener('keydown', onKey); removeEventListener('keyup', onKey); removeEventListener('blur', clearKeys);
    const seen = new Set();
    scene.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [].concat(o.material)) { if (seen.has(m)) continue; seen.add(m); m.map?.dispose(); m.dispose(); } });
    skyTex.dispose(); renderer.dispose(); pmrem.dispose(); own.forEach(n => n.remove());
  }

  fit(); tell('draw', 0.3);
  await renderer.compileAsync(scene, camera).catch(() => {});   // shaders ready off to the side where the browser can
  if (alive) { follow(-1); renderer.render(scene, camera); kick(); }
  tell('draw', 1);
  return { dispose, view, refit: () => { if (buying) { from.eye.copy(eye); from.aim.copy(aim); from.x = shiftBy.x; from.y = shiftBy.y; fitMachine(); moved = 0; kick(); } },
    ready: !!lanes, setGoods, setPacks: list => lanes?.setPacks(list), select: id => lanes?.select(id), vend: (id, n) => lanes ? lanes.vend(id, n) : Promise.resolve() };
}
