// CARDRAW showroom (쇼룸, stage 3): the first screen of the card game in game.html, the whole window. The user's chibi
// (assets/3d/chibi) walks about a small room: WASD or the arrow keys, or a thumb stick on touch screens.
// The room is put together here from the user's kit (assets/3d/room_kit.glb, made with GPT): a grid of 1.5 m square
// tiles, 2 x 2 to start; later gold buys one more row or column at a time, so nothing here assumes the size. Kit parts:
//   Floor_Tile   (0,0,0)-(1.5,0,1.5), top at y 0, 0.15 deep        Wall_Segment 1.5 wide along +X, its face toward +Z
//   Base_Edge    the open edge of the base, 1.5 along +X             Wall_Corner  the post where the two walls meet
//   Wall_EndCap  the cut end of a wall at the open side
// Materials M_Wallpaper / M_Floor / M_Edge / M_Baseboard keep their names so wallpaper and floors can be swapped later.
//
// Placement mode (배치모드): what the account owns (supabase/012_game_room.sql) minus what is placed is the inventory.
// A placed item is { type, x, z, ry, rf } (ry = quarter turns; rf = a finer turn in degrees, 0-75 in 15s, small props only). Furniture takes one whole tile and stands with its back to
// the tile's back edge; small props snap to a 0.25 m grid, several to a tile, never on a furniture tile. Models (made
// with GPT), each with its front toward +Z and its origin at the middle of its foot:
//   stand_card    acrylic card stand; 'Card_Mount' is where a card's bottom edge sits (+Y up the leaning card, +Z face)
//   futon         floor bedding: Mattress, Duvet, Pillow_L/R; 'Sleep_Spot', 'Use_Spot'
//   drawer_small  3-drawer chest: Body, Drawer_1..3 (slide out along +Z); 'Use_Spot', 'Top_Surface'
// A placed stand starts empty. Outside placement mode a click on a stand brings the camera up close to it (focus); from
// there the page lets the player put one of their game cards (game_cards.id, in item.card) in it.
// A click on a wardrobe piece (CATALOG use: 'wardrobe', the drawer chest for now) opens 커마: the chibi turns to the
// camera, the camera comes round to its front, and the page dresses it (chibi-look.js). Drag sideways to turn it.
import * as THREE from 'three';
import { applyLook } from './chibi-look.js?v=20261221b';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const KIT = 'assets/3d/room_kit.glb?v=20261220a';
export const CATALOG = {
  stand_card:   { glb: 'assets/3d/stand_card.glb?v=20261220a',   name: '카드 거치대', kind: 'prop',      size: [0.24, 0.2] },
  futon:        { glb: 'assets/3d/futon.glb?v=20261220a',        name: '이불',        kind: 'furniture', size: [1.1, 1.45] },
  drawer_small: { glb: 'assets/3d/drawer_small.glb?v=20261220a', name: '작은 서랍장', kind: 'furniture', size: [0.6, 0.36], use: 'wardrobe' },
};
// what a new account owns (the same list as game_rooms.owned's default in 012), all of it in the inventory
export const START_OWNED = { stand_card: 4, futon: 1, drawer_small: 1 };
const PROP_GRID = 0.25, FINE = 15;                  // props: a 0.25 m grid and 15° turns (Shift+R)
const CARD = { w: 0.25, h: 0.35 };               // a card in the room (about 4x real size, so it reads beside the chibi)
const CHIBI = 'assets/3d/chibi/', CHIBI_V = '?v=20261220a';
const TILE = 1.5, WALL_H = 2.2, WALL_T = 0.12, BASE = 0.15;
// looking down on the room from its open front-right corner, like a miniature on a table
const VIEW = new THREE.Vector3(1, 0.92, 1).normalize();
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const Y90 = Math.PI / 2;
const WALK = { rate: 2.3, speed: 0.28 * 2.3 };   // Walk_InPlace covers 0.28 m a cycle: speed follows the rate, no foot slide
// Shift held runs (keyboard only for now): Run_InPlace at its own pace, speed from Run_Forward's own stride
const RUN = { rate: 1.4, speed: WALK.speed * 2.5 };   // rate 1.4: the same steps a second as the walk
// 방 넓히기 (supabase 014): one whole column (+x, the open right side) or row (+z, the open left side) at a time, 4 x 4 at most.
// The price is 014's own formula: 2,500 G x the tiles after buying x the tiles bought, rounded up to 1,000 G.
export const ROOM_MAX = 4;
// the hammers that build the new land: drawn here until a model comes (set the path then). A model should lie with its
// handle along +x from the origin (the end held), the head at the far end, striking face toward -y, about 0.4 m long.
const HAMMER_GLB = './assets/3d/hammer.glb?v=20261221';
export function expandPrice(w, d, dir) {
  if (dir === 'x' ? w >= ROOM_MAX : d >= ROOM_MAX) return null;
  const after = dir === 'x' ? (w + 1) * d : w * (d + 1), bought = dir === 'x' ? d : w;
  return Math.ceil(2500 * after * bought / 1000) * 1000;
}
const BODY = 0.28;                               // how close the chibi gets to a wall or the open edge
const REACH = 0.14;                              // how close it gets to a piece of furniture

// small pictures of the pieces for the inventory, drawn once per page from the same three-quarter view as the room
const thumbCache = new Map();
export async function thumbs(types, px = 144) {
  const todo = types.filter(t => CATALOG[t] && !thumbCache.has(t));
  if (todo.length) {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    try {
      r.setPixelRatio(1); r.setSize(px, px, false);
      r.outputColorSpace = THREE.SRGBColorSpace; r.toneMapping = THREE.ACESFilmicToneMapping;
      const pm = new THREE.PMREMGenerator(r), env = pm.fromScene(new RoomEnvironment(r), 0.04).texture;
      const cam = new THREE.PerspectiveCamera(24, 1, 0.01, 50), box = new THREE.Box3(), sph = new THREE.Sphere();
      for (const t of todo) {
        const g = await new GLTFLoader().loadAsync(CATALOG[t].glb).catch(() => null);
        if (!g) { thumbCache.set(t, null); continue; }
        const sc = new THREE.Scene(); sc.environment = env;
        sc.add(new THREE.HemisphereLight(0xfff3e2, 0xcbbfae, 0.9));
        const sun = new THREE.DirectionalLight(0xffe9cf, 1.6); sun.position.set(2, 4, 3); sc.add(sun);
        g.scene.traverse(o => {                     // clear acrylic: drawn denser and a touch darker so it reads at icon size
          if (!o.isMesh || !o.material.transparent) return;
          o.material.opacity = 0.85; o.material.color.multiplyScalar(0.72); o.material.roughness = Math.max(o.material.roughness ?? 0, 0.35);
        });
        sc.add(g.scene);
        box.setFromObject(g.scene).getBoundingSphere(sph);
        const dist = sph.radius / Math.sin(THREE.MathUtils.degToRad(cam.fov / 2)) * 1.02;
        cam.position.copy(sph.center).addScaledVector(new THREE.Vector3(0.9, 0.75, 1).normalize(), dist);
        cam.lookAt(sph.center); cam.updateProjectionMatrix();
        r.render(sc, cam);
        thumbCache.set(t, r.domElement.toDataURL('image/png'));
        g.scene.traverse(o => { if (o.isMesh) { o.geometry.dispose(); [].concat(o.material).forEach(m => { m.map?.dispose(); m.dispose(); }); } });
      }
      env.dispose(); pm.dispose();
    } finally { r.dispose(); r.forceContextLoss(); }
  }
  return Object.fromEntries(types.map(t => [t, thumbCache.get(t) || null]));
}

export function supported() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

// the room for a w x d grid of tiles: the back wall runs along x at z 0, the left wall along z at x 0
function buildRoom(kit, w, d) {
  const part = n => { const o = kit.getObjectByName(n); if (!o) throw new Error('room kit: no ' + n); return o; };
  const room = new THREE.Group();
  const put = (name, x, z, ry = 0) => {
    const o = part(name).clone();
    o.position.set(x, 0, z); o.rotation.set(0, ry, 0);
    room.add(o); return o;
  };
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) put('Floor_Tile', i * TILE, j * TILE);
  for (let i = 0; i < w; i++) { put('Wall_Segment', i * TILE, 0); put('Base_Edge', i * TILE, d * TILE); }
  for (let j = 0; j < d; j++) { put('Wall_Segment', 0, (j + 1) * TILE, Y90); put('Base_Edge', w * TILE, (j + 1) * TILE, Y90); }
  put('Wall_Corner', 0, 0);
  put('Wall_EndCap', w * TILE, 0);
  put('Wall_EndCap', -WALL_T, d * TILE, -Y90);
  room.traverse(o => {
    if (!o.isMesh) return;
    o.receiveShadow = true;
    o.castShadow = o.material?.name !== 'M_Floor';
    o.material.envMapIntensity = 0.55;                       // the room light comes from the sun, the studio reflection stays faint
  });
  return room;
}

export async function mount(host, { size = [2, 2], items = [], owned = START_OWNED, cardImage = () => null, onEdit, onFocus,
  look = null, onDress, dressInset = () => ({ right: 0, bottom: 0, top: 0 }), onExpand } = {}) {
  const late = ms => new Promise(res => setTimeout(() => res(null), ms));
  const chibiP = Promise.race([
    import(`./${CHIBI}Chibi.mjs${CHIBI_V}`).then(m => m.loadChibi(CHIBI, undefined, CHIBI_V)), late(20000),
  ]).catch(err => { console.warn('chibi', err); return null; });
  // no kit (or no kit within 12 s), no room: mount throws and game.html says so (the shops stay reachable)
  const kit = (await Promise.race([new GLTFLoader().loadAsync(KIT),
    late(12000).then(() => { throw new Error('room kit: timed out'); })])).scene;

  host.innerHTML = '<canvas class="r3-canvas" aria-hidden="true"></canvas><div class="r3-stick" aria-hidden="true"><i></i></div>';
  const canvas = host.querySelector('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  scene.add(new THREE.HemisphereLight(0xfff3e2, 0xcbbfae, 0.6));
  // warm light falling in over the open front-right side, so the walls take soft shadows
  const sun = new THREE.DirectionalLight(0xffe9cf, 1.9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4;
  scene.add(sun, sun.target);

  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
  const group = new THREE.Group(); scene.add(group);
  let raf = 0, alive = true, onScreen = true;

  // ---------------------------------------------------------------- the room
  const [w, d] = size;
  const room = buildRoom(kit, w, d);
  group.add(room);
  const W = w * TILE, D = d * TILE;
  const centre = new THREE.Vector3(W / 2, 0, D / 2);
  sun.position.set(W + 2.6, 5.2, D + 1.8); sun.target.position.copy(centre);
  const R = Math.hypot(W, D) / 2 + 1;
  Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 0.5, far: 20 });
  sun.shadow.camera.updateProjectionMatrix();
  // what the camera must keep in frame: the whole room from the base up to the wall tops
  const bounds = new THREE.Box3(new THREE.Vector3(-WALL_T, -BASE, -WALL_T), new THREE.Vector3(W, WALL_H, D));
  const corners = Array.from({ length: 8 }, (_, k) => new THREE.Vector3(
    k & 1 ? bounds.max.x : bounds.min.x, k & 2 ? bounds.max.y : bounds.min.y, k & 4 ? bounds.max.z : bounds.min.z));

  // ---------------------------------------------------------------- placed things
  const models = new Map();                                  // type -> Promise<scene>, loaded once, cloned per piece
  function modelOf(type) {
    if (!models.has(type)) models.set(type, new GLTFLoader().loadAsync(CATALOG[type].glb).then(g => {
      g.scene.traverse(o => {
        if (!o.isMesh) return;
        o.castShadow = true; o.receiveShadow = true;
        if (o.material.transparent) { o.material.depthWrite = false; o.receiveShadow = false; }   // clear acrylic
      });
      return g.scene;
    }).catch(err => { console.warn(type, err); return null; }));
    return models.get(type);
  }
  const angle = it => it.ry * Y90 + (it.rf || 0) * Math.PI / 180;
  const half = it => {                                       // the floor box round a piece at any turn
    const [sx, sz] = CATALOG[it.type].size, a = angle(it), c = Math.abs(Math.cos(a)), s2 = Math.abs(Math.sin(a));
    return [(c * sx + s2 * sz) / 2, (s2 * sx + c * sz) / 2];
  };
  const boxOf = (it, pad = 0) => { const [hx, hz] = half(it); return { x0: it.x - hx - pad, x1: it.x + hx + pad, z0: it.z - hz - pad, z1: it.z + hz + pad }; };
  const hit = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.z0 < b.z1 && b.z0 < a.z1;
  const tileOf = it => [Math.floor(it.x / TILE), Math.floor(it.z / TILE)];
  const sameTile = (a, b) => { const [i, j] = tileOf(a), [k, l] = tileOf(b); return i === k && j === l; };

  let placed = items.filter(it => CATALOG[it.type]).map(it => ({ type: it.type, x: +it.x, z: +it.z, ry: (it.ry | 0) & 3,
    rf: CATALOG[it.type].kind === 'prop' ? Math.round(((+it.rf || 0) % 90) / FINE) * FINE % 90 : 0,
    card: it.type === 'stand_card' && typeof it.card === 'string' ? it.card : null }));
  const objs = new Map();                                    // placed item -> its object in the scene
  const tex = new THREE.TextureLoader(); tex.setCrossOrigin('anonymous');
  const cardGeo = new THREE.PlaneGeometry(CARD.w, CARD.h).translate(0, CARD.h / 2, 0.003);
  let version = 0;
  async function paintItems() {
    const v = ++version;
    const list = placed.slice();
    await Promise.all([...new Set(list.map(it => it.type))].map(modelOf));
    if (!alive || v !== version) return;
    for (const [it, o] of objs) if (!list.includes(it)) { o.removeFromParent(); objs.delete(it); }
    for (const it of list) {
      let o = objs.get(it);
      if (!o) {
        const m = await modelOf(it.type);
        if (!m || !alive || v !== version) continue;
        o = m.clone(); o.userData.item = it; group.add(o); objs.set(it, o);
      }
      o.position.set(it.x, 0, it.z); o.rotation.y = angle(it);
    }
    paintCards();
    unstick();
  }
  // each stand's own card (item.card); a card that just went in slides down into the groove
  function paintCards(arrive = null) {
    for (const it of placed) {
      const o = objs.get(it); if (!o || it.type !== 'stand_card') continue;
      const mount = o.getObjectByName('Card_Mount'), url = it.card ? cardImage(it.card) : null;
      const old = mount?.children.find(x => x.userData.card);
      if (old && old.userData.card === url) continue;
      if (old) { old.material.map?.dispose(); old.material.dispose(); old.removeFromParent(); }
      if (!url || !mount) continue;
      // the printed card keeps its own colours: unlit and outside the tone mapping, a shade under white so it sits in the room
      const m = new THREE.MeshBasicMaterial({ color: 0xd8d4cc, side: THREE.DoubleSide, toneMapped: false });
      const face = new THREE.Mesh(cardGeo, m);
      face.castShadow = true; face.userData.card = url;
      mount.add(face);
      if (arrive === it && !reduce.matches) {
        m.transparent = true; m.opacity = 0; face.position.y = CARD.h * 0.7;
        tween(620, k => { face.position.y = CARD.h * 0.7 * (1 - k); m.opacity = Math.min(1, k * 2.2); },
          () => { m.transparent = false; m.opacity = 1; m.needsUpdate = true; });   // opaque again, so the acrylic sorts behind it
      }
      tex.loadAsync(url).then(t => {
        if (!alive || !face.parent) return t.dispose();
        t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        m.map = t; m.color.set(0xf2f0ec); m.needsUpdate = true; kick();
      }).catch(() => {});                                     // a host without CORS: a plain card stays in the stand
    }
    kick();
  }
  // small timed animations run by the render loop: fn(k) with k eased 0..1
  const tweens = [];
  const ticks = new Set();                                   // things that run every frame for a while (the building)
  const ease = x => x >= 1 ? 1 : 1 - Math.pow(2, -10 * x);  // exponential ease-out
  function tween(ms, fn, done) {
    if (reduce.matches || ms <= 0) { fn(1); done?.(); kick(); return; }
    tweens.push({ t0: performance.now(), ms, fn, done }); kick();
  }
  function runTweens(now) {
    for (let k = tweens.length - 1; k >= 0; k--) {
      const tw = tweens[k], x = Math.min(1, (now - tw.t0) / tw.ms);
      tw.fn(ease(x));
      if (x >= 1) { tweens.splice(k, 1); tw.done?.(); }
    }
  }

  // ---------------------------------------------------------------- the chibi, in the middle of the room
  let chibi = null, last = 0;
  chibiP.then(c => {
    if (!c || !alive) return;
    chibi = c;
    c.actor.traverse(o => { if (o.isMesh) o.castShadow = true; });
    if (look) applyLook(c, look);
    const rf = c.clips.Run_Forward, tr = rf?.tracks.find(t => t.name === 'Root.position');
    if (tr && rf.duration > 0) {                             // metres a second at RUN.rate, so the feet don't slide
      const v = tr.values, d = Math.abs(v[v.length - 1] - v[2]) * c.actor.scale.z;
      if (d > 0.05) RUN.speed = d / rf.duration * RUN.rate;
    }
    c.actor.position.copy(centre);
    unstick();
    c.actor.rotation.y = Math.atan2(VIEW.x, VIEW.z);         // facing the camera
    group.add(c.actor);
    if (reduce.matches) c.play('Idle', 0);
    else { c.play('Wave_Hello', 0); waveT = setTimeout(() => { if (alive && !walking) chibi.play('Idle', 0.4); }, 2300); }
    kick();
  });

  // ---------------------------------------------------------------- moving: keys and the thumb stick, relative to the view
  // up on the screen is away from the camera along the floor; right on the screen is the floor direction to its right
  const fwd = new THREE.Vector3(-VIEW.x, 0, -VIEW.z).normalize(), side = new THREE.Vector3(-fwd.z, 0, fwd.x);
  const keys = new Set(), stick = { x: 0, y: 0 };
  let walking = false, running = false, shift = false, waveT = 0;
  const KEY = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
  const typing = e => e.target.closest?.('input, textarea, select, [contenteditable="true"]');
  function onKey(e) {
    if (e.key === 'Shift') { shift = e.type === 'keydown'; kick(); }   // run while held (also outside the room's keys)
    const k = KEY[e.code];
    if (!k || typing(e) || !onScreen || edit.on || view || grow.on || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.type === 'keydown') keys.add(k); else keys.delete(k);
    if (e.code.startsWith('Arrow')) e.preventDefault();      // arrows move the chibi, not the page
    kick();
  }
  const clearKeys = () => { keys.clear(); shift = false; kick(); };
  addEventListener('keydown', onKey); addEventListener('keyup', onKey); addEventListener('blur', clearKeys);
  const pad = host.querySelector('.r3-stick'), knob = pad.firstElementChild;
  let padId = null;
  function padAt(e) {
    const r = pad.getBoundingClientRect(), R = r.width / 2;
    let x = (e.clientX - r.left - R) / R, y = (e.clientY - r.top - R) / R;
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    stick.x = x; stick.y = -y;
    knob.style.transform = `translate(${x * R * 0.55}px, ${y * R * 0.55}px)`;
    kick();
  }
  pad.addEventListener('pointerdown', e => { padId = e.pointerId; pad.setPointerCapture(padId); padAt(e); });
  pad.addEventListener('pointermove', e => { if (e.pointerId === padId) padAt(e); });
  const padUp = e => { if (e.pointerId !== padId) return; padId = null; stick.x = stick.y = 0; knob.style.transform = ''; kick(); };
  pad.addEventListener('pointerup', padUp); pad.addEventListener('pointercancel', padUp);

  const step = new THREE.Vector3();
  function move(dt) {
    if (!chibi || view) return;
    let x = stick.x, y = stick.y;
    if (keys.has('u')) y += 1; if (keys.has('d')) y -= 1;
    if (keys.has('r')) x += 1; if (keys.has('l')) x -= 1;
    const amount = Math.min(1, Math.hypot(x, y));
    if (amount < 0.15) {
      if (walking) { walking = false; running = false; chibi.play('Idle', 0.2); }
      return;
    }
    const run = shift && !!chibi.clips.Run_InPlace;
    step.copy(fwd).multiplyScalar(y).addScaledVector(side, x).normalize();
    const a = chibi.actor;
    a.position.addScaledVector(step, (run ? RUN.speed : WALK.speed * amount) * dt);
    a.position.x = THREE.MathUtils.clamp(a.position.x, BODY, W - BODY);
    a.position.z = THREE.MathUtils.clamp(a.position.z, BODY, D - BODY);
    pushOut(a.position);                                     // step round furniture instead of through it
    let turn = Math.atan2(step.x, step.z) - a.rotation.y;    // turn the short way round, quickly but not in one frame
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    a.rotation.y += turn * Math.min(1, dt * 12);
    if (!walking || run !== running) {                       // start, or switch between a walk and a run
      walking = true; running = run; clearTimeout(waveT);
      chibi.play(run ? 'Run_InPlace' : 'Walk_InPlace', 0.18).setEffectiveTimeScale(run ? RUN.rate : WALK.rate);
    }
    chibi.mixer.timeScale = run ? 1 : 0.4 + 0.6 * amount;   // a light push on the stick is a slow walk
  }

  // the chibi never stands inside a piece: pushed out the short way, and after a layout change moved to a free spot
  function pushOut(p) {
    for (const it of placed) {
      const b = boxOf(it, REACH);
      if (p.x <= b.x0 || p.x >= b.x1 || p.z <= b.z0 || p.z >= b.z1) continue;
      const m = [[p.x - b.x0, 'x', b.x0], [b.x1 - p.x, 'x', b.x1], [p.z - b.z0, 'z', b.z0], [b.z1 - p.z, 'z', b.z1]]
        .filter(([, ax, to]) => ax === 'x' ? to >= BODY && to <= W - BODY : to >= BODY && to <= D - BODY)
        .sort((u, v2) => u[0] - v2[0])[0];
      if (m) p[m[1]] = m[2];
    }
  }
  const inside = p => placed.some(it => { const b = boxOf(it, REACH); return p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1; });
  function unstick() {
    if (!chibi) return;
    const p = chibi.actor.position;
    if (!inside(p)) return;
    let best = null, bd = Infinity;
    for (let x = BODY; x <= W - BODY + 1e-6; x += 0.1) for (let z = BODY; z <= D - BODY + 1e-6; z += 0.1) {
      const q = { x, z }, dd = (x - p.x) ** 2 + (z - p.z) ** 2;
      if (dd < bd && !inside(q)) { bd = dd; best = q; }
    }
    if (best) { p.x = best.x; p.z = best.z; kick(); }
  }

  // ---------------------------------------------------------------- placement mode
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), floorPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const grid = (() => {                                      // tile lines on the floor, shown only while placing
    const pts = [];
    for (let i = 0; i <= w; i++) pts.push(i * TILE, 0.004, 0, i * TILE, 0.004, D);
    for (let j = 0; j <= d; j++) pts.push(0, 0.004, j * TILE, W, 0.004, j * TILE);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 }));
    l.visible = false; group.add(l); return l;
  })();
  const edit = { on: false, held: null, ghost: null, snapshot: null, valid: false };
  const ownedLeft = () => {
    const left = { ...owned };
    for (const it of placed) left[it.type] = (left[it.type] || 0) - 1;
    if (edit.held) left[edit.held.type] -= 1;           // in the hand: not in the bag
    return left;
  };
  const report = () => onEdit?.({ on: edit.on, holding: edit.held?.type || null, fine: edit.held ? CATALOG[edit.held.type].kind === 'prop' : false,
    valid: edit.valid, left: ownedLeft() });
  // where the held piece would go for a floor point, and whether it may
  function snap(it, px, pz) {
    const [hx, hz] = half(it);
    if (CATALOG[it.type].kind === 'furniture') {
      const i = THREE.MathUtils.clamp(Math.floor(px / TILE), 0, w - 1), j = THREE.MathUtils.clamp(Math.floor(pz / TILE), 0, d - 1);
      const cx = (i + 0.5) * TILE, cz = (j + 0.5) * TILE, gap = 0.02;
      // its back to the tile's back edge: ry 0 backs onto -z, 1 onto -x, 2 onto +z, 3 onto +x
      it.x = cx + [0, -(TILE / 2 - hx - gap), 0, TILE / 2 - hx - gap][it.ry];
      it.z = cz + [-(TILE / 2 - hz - gap), 0, TILE / 2 - hz - gap, 0][it.ry];
    } else {
      // on the grid, and wholly inside one tile, so the tile rule below holds for its whole body, not just its middle
      const gx = Math.round(px / PROP_GRID) * PROP_GRID, gz = Math.round(pz / PROP_GRID) * PROP_GRID;
      it.gx = gx; it.gz = gz;                                // the grid point it was aimed at: the next step starts here
      const i = THREE.MathUtils.clamp(Math.floor(gx / TILE), 0, w - 1), j = THREE.MathUtils.clamp(Math.floor(gz / TILE), 0, d - 1);
      it.x = THREE.MathUtils.clamp(gx, i * TILE + hx + 0.02, (i + 1) * TILE - hx - 0.02);
      it.z = THREE.MathUtils.clamp(gz, j * TILE + hz + 0.02, (j + 1) * TILE - hz - 0.02);
    }
    return allowed(it);
  }
  function allowed(it) {
    const furn = CATALOG[it.type].kind === 'furniture', b = boxOf(it, -0.005);
    for (const o of placed) {
      if (o === it) continue;
      const oFurn = CATALOG[o.type].kind === 'furniture';
      if ((furn || oFurn) && sameTile(o, it)) return false;  // furniture keeps its tile to itself
      if (hit(b, boxOf(o, -0.005))) return false;
    }
    return true;
  }
  async function makeGhost(it) {
    edit.ghost?.removeFromParent();
    const m = await modelOf(it.type);
    if (!m || edit.held !== it) return;
    const g = m.clone();
    g.traverse(o => {                                        // its own materials, so tinting it leaves the placed copies alone
      if (!o.isMesh) return;
      o.material = o.material.clone();
      o.material.transparent = true; o.material.opacity = Math.min(o.material.opacity, 0.6); o.material.depthWrite = false;
      o.material.emissive = new THREE.Color(0x000000); o.castShadow = false;
    });
    edit.ghost = g; group.add(g); paintGhost();
  }
  function paintGhost() {
    const it = edit.held, g = edit.ghost; if (!it || !g) return;
    g.position.set(it.x, 0.01, it.z); g.rotation.y = angle(it);
    g.traverse(o => { if (o.isMesh) o.material.emissive.set(edit.valid ? 0x1f6f3a : 0x8a1c1c); });
    report(); kick();
  }
  function hold(it) {
    edit.held = it;
    edit.valid = snap(it, it.x, it.z);
    makeGhost(it); report();
  }
  function dropGhost() { edit.ghost?.removeFromParent(); edit.ghost = null; edit.held = null; edit.valid = false; }
  function floorAt(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.ray.intersectPlane(floorPlane, new THREE.Vector3());
  }
  function pieceAt(e) {
    floorAt(e);                                              // sets the ray
    const hits = ray.intersectObjects([...objs.values()], true);
    for (const h of hits) { let o = h.object; while (o && !o.userData.item) o = o.parent; if (o) return o.userData.item; }
    return null;
  }
  let downAt = null;
  canvas.addEventListener('pointermove', e => {
    if (!edit.on || !edit.held || e.pointerType === 'touch') return;
    const p = floorAt(e); if (!p) return;
    edit.valid = snap(edit.held, p.x, p.z); paintGhost();
  });
  canvas.addEventListener('pointerdown', e => { downAt = [e.clientX, e.clientY]; });
  // outside placement mode: a stand under the pointer shows it can be opened; a click on it brings the camera close
  const usable = e => { const it = pieceAt(e); return it && (it.type === 'stand_card' || CATALOG[it.type].use === 'wardrobe') ? it : null; };
  canvas.addEventListener('pointermove', e => {
    if (edit.on || view || grow.on || e.pointerType !== 'mouse') return;
    canvas.style.cursor = usable(e) ? 'pointer' : '';
  });
  canvas.addEventListener('pointerup', e => {
    if (edit.on || view || grow.on || !downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 8) return;
    const it = usable(e); if (!it) return;
    canvas.style.cursor = '';
    if (it.type === 'stand_card') api.focus(it); else api.dress();
  });
  // in 커마, a sideways drag turns the chibi round (it springs back to face the camera when the wardrobe closes)
  let spin = null;
  canvas.addEventListener('pointerdown', e => {
    if (view?.kind !== 'dress' || !chibi) return;
    spin = { id: e.pointerId, x: e.clientX, r: chibi.actor.rotation.y }; canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', e => {
    if (!spin || e.pointerId !== spin.id || !chibi) { if (view?.kind === 'dress' && e.pointerType === 'mouse') canvas.style.cursor = 'grab'; return; }
    chibi.actor.rotation.y = spin.r + (e.clientX - spin.x) * 0.012; kick();
  });
  const spinEnd = e => { if (spin && e.pointerId === spin.id) { spin = null; canvas.style.cursor = view?.kind === 'dress' ? 'grab' : ''; } };
  canvas.addEventListener('pointerup', spinEnd); canvas.addEventListener('pointercancel', spinEnd);
  canvas.addEventListener('pointerup', e => {
    if (!edit.on) return;
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 8) { downAt = null; return; }
    downAt = null;
    if (edit.held) {
      const p = floorAt(e); if (!p) return;
      edit.valid = snap(edit.held, p.x, p.z); paintGhost();
      if (e.pointerType !== 'touch') api.place();            // touch: the tap moves it, 놓기 puts it down
      return;
    }
    const it = pieceAt(e);                                   // a placed piece: pick it up
    if (!it) return;
    placed = placed.filter(o => o !== it);
    hold({ ...it, from: it });
    paintItems();
  });
  // ---------------------------------------------------------------- 방 넓히기
  // the land each purchase adds lies flat beside the open edge: pale tiles with a dashed outline, warmer under the pointer
  const grow = { on: false, hover: null, strips: {} };
  function makeStrip(dir) {
    const g = new THREE.Group(), n = dir === 'x' ? d : w, gap = 0.05;
    // a pale wood tone, the colour of the base's own edge, so the land reads on the light and the dark backdrop alike
    const fill = new THREE.MeshBasicMaterial({ color: 0xd9b07a, transparent: true, opacity: 0.26, depthWrite: false });
    const edge = new THREE.LineDashedMaterial({ color: 0xc89a5e, transparent: true, opacity: 0.85, dashSize: 0.12, gapSize: 0.08 });
    const tileGeo = new THREE.PlaneGeometry(TILE - gap * 2, TILE - gap * 2).rotateX(-Math.PI / 2);
    for (let k = 0; k < n; k++) {
      const [i, j] = dir === 'x' ? [w, k] : [k, d];
      const m = new THREE.Mesh(tileGeo, fill); m.position.set((i + 0.5) * TILE, 0.003, (j + 0.5) * TILE); g.add(m);
      const x0 = i * TILE + gap, x1 = (i + 1) * TILE - gap, z0 = j * TILE + gap, z1 = (j + 1) * TILE - gap, y = 0.004;
      const pts = [x0, y, z0, x1, y, z0, x1, y, z0, x1, y, z1, x1, y, z1, x0, y, z1, x0, y, z1, x0, y, z0];
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      const l = new THREE.LineSegments(lg, edge); l.computeLineDistances(); g.add(l);
    }
    g.userData = { fill, edge, tileGeo };
    return g;
  }
  function paintStrips() {
    for (const [dir, g] of Object.entries(grow.strips)) {
      const on = grow.hover === dir;
      g.userData.fill.opacity = on ? 0.5 : 0.26; g.userData.fill.color.set(on ? 0xe8bf82 : 0xd9b07a);
      g.userData.edge.opacity = on ? 1 : 0.85;
    }
    kick();
  }
  const stripAt = e => {                                       // which strip lies under the pointer
    const p = floorAt(e); if (!p) return null;
    if (grow.strips.x && p.x >= W && p.x <= W + TILE && p.z >= 0 && p.z <= D) return 'x';
    if (grow.strips.z && p.z >= D && p.z <= D + TILE && p.x >= 0 && p.x <= W) return 'z';
    return null;
  };
  canvas.addEventListener('pointermove', e => {
    if (!grow.on) return;
    const s = stripAt(e);
    if (e.pointerType === 'mouse') canvas.style.cursor = s ? 'pointer' : '';
    if (s !== grow.hover) { grow.hover = s; paintStrips(); onExpand?.({ hover: s }); }
  });
  canvas.addEventListener('pointerup', e => {
    if (!grow.on || !downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 8) return;
    const s = stripAt(e); if (s) onExpand?.({ pick: s });
  });
  const growCorners = () => {                                  // the room plus the land on offer, for the camera
    const mx = grow.strips.x ? W + TILE : W, mz = grow.strips.z ? D + TILE : D;
    return Array.from({ length: 8 }, (_, k) => new THREE.Vector3(k & 1 ? mx : -WALL_T, k & 2 ? WALL_H : -BASE, k & 4 ? mz : -WALL_T));
  };
  function growPose(out) {
    const pts = growCorners(), c = new THREE.Vector3();
    pts.forEach(p => c.add(p)); c.multiplyScalar(1 / 8); c.y = WALL_H * 0.3;
    out.aim = c;
    out.pos.copy(c).addScaledVector(VIEW, fitDistance(0.84, 0.62, pts, c));
    const cam = new THREE.PerspectiveCamera(); cam.position.copy(out.pos); cam.lookAt(c); out.quat.copy(cam.quaternion);
    return out;
  }
  function growSpots() {                                       // where each strip's middle lands on screen, for its price tag
    const cam = new THREE.PerspectiveCamera(camera.fov, camera.aspect, 0.1, 60);
    cam.position.copy(camTo.pos); cam.quaternion.copy(camTo.quat); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const out = {};
    for (const dir of Object.keys(grow.strips)) {
      const p = dir === 'x' ? new THREE.Vector3(W + TILE / 2, 0, D / 2) : new THREE.Vector3(W / 2, 0, D + TILE / 2);
      p.project(cam);
      out[dir] = { x: (p.x + 1) / 2 * host.clientWidth, y: (1 - p.y) / 2 * host.clientHeight };
    }
    return out;
  }

  // the building: a hammer over each new tile knocks three times, each blow puffing dust, and the pale land fills in wood
  let hammerP = null;
  function hammerModel() {
    return hammerP ??= (HAMMER_GLB ? new GLTFLoader().loadAsync(HAMMER_GLB).then(g => g.scene).catch(() => null) : Promise.resolve(null)).then(m => {
      if (m) { m.traverse(o => { if (o.isMesh) o.castShadow = true; }); return m; }
      const h = new THREE.Group();                         // stand-in: a wooden handle with a dark grip and a steel head
      const wood = new THREE.MeshStandardMaterial({ color: 0xb98a55, roughness: 0.7 });
      const grip = new THREE.MeshStandardMaterial({ color: 0x3a3330, roughness: 0.85 });
      const steel = new THREE.MeshStandardMaterial({ color: 0x6a6f77, metalness: 0.65, roughness: 0.35 });
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.019, 0.36, 12).rotateZ(Y90), wood); handle.position.x = 0.18;
      const band = new THREE.Mesh(new THREE.CylinderGeometry(0.021, 0.021, 0.1, 12).rotateZ(Y90), grip); band.position.x = 0.06;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.15, 0.07), steel); head.position.set(0.36, 0, 0);
      const face = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.03, 16), steel); face.position.set(0.36, -0.085, 0);
      h.add(handle, band, head, face);
      h.traverse(o => { if (o.isMesh) o.castShadow = true; });
      return h;
    });
  }
  let dustTex = null;
  const dustTexture = () => dustTex ??= (() => {             // one soft round puff, drawn once
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31);
    r.addColorStop(0, 'rgba(255,255,255,.95)'); r.addColorStop(0.45, 'rgba(255,255,255,.45)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  // dust: soft sprites that drift, swell and fade. One list for all of it, run by one tick
  const rnd = (a, b) => a + Math.random() * (b - a);
  function dustBits() {
    const bits = [];
    const add = (pos, vel, life, s0, s1, peak, drag = 2.4) => {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: dustTexture(), color: 0xdcd2c4, transparent: true, depthWrite: false, opacity: 0 }));
      sp.position.copy(pos); sp.material.rotation = rnd(0, Math.PI * 2); group.add(sp);
      bits.push({ sp, v: vel, t: 0, life, s0, s1, peak, drag, spin: rnd(-0.6, 0.6) });
    };
    const step = dt => {
      for (let k = bits.length - 1; k >= 0; k--) {
        const p = bits[k]; p.t += dt; const x = Math.min(1, p.t / p.life);
        if (x >= 1) { p.sp.removeFromParent(); p.sp.material.dispose(); bits.splice(k, 1); continue; }
        p.v.multiplyScalar(Math.max(0, 1 - p.drag * dt)); p.sp.position.addScaledVector(p.v, dt);
        const sz = p.s0 + (p.s1 - p.s0) * (1 - (1 - x) ** 3); p.sp.scale.set(sz, sz, 1);
        p.sp.material.rotation += p.spin * dt;
        p.sp.material.opacity = p.peak * (x < 0.14 ? x / 0.14 : (1 - x) ** 1.3);
      }
    };
    const clear = () => { bits.forEach(p => { p.sp.removeFromParent(); p.sp.material.dispose(); }); bits.length = 0; };
    return { add, step, clear, get count() { return bits.length; } };
  }
  async function build(dir) {
    const g = grow.strips[dir]; if (!g) return;
    const fill = g.userData.fill, wood = new THREE.Color(0x7b4b2d), pale = fill.color.clone(), op0 = fill.opacity;
    grow.hover = null; g.userData.edge.opacity = 1;
    const tiles = g.children.filter(o => o.isMesh).map(o => o.position.clone());
    if (reduce.matches) { fill.color.copy(wood); fill.opacity = 0.9; kick(); return; }
    const model = await hammerModel();
    const HSIZE = 1.9, CLOUD = 0.62;                       // toy-big hammers (about 0.75 m); a cloud as wide and tall as the chibi
    const dust = dustBits(), V = (x, y, z) => new THREE.Vector3(x, y, z);
    // a billow over the tile: puffs rise from anywhere inside it and swell up to the chibi's height
    const billow = (c, n) => { for (let k = 0; k < n; k++) {
      const a = rnd(0, Math.PI * 2), r = Math.sqrt(Math.random()) * CLOUD * 0.8;
      dust.add(V(c.x + Math.cos(a) * r, rnd(0.08, 0.4), c.z + Math.sin(a) * r), V(Math.cos(a) * rnd(0.08, 0.3), rnd(0.45, 0.85), Math.sin(a) * rnd(0.08, 0.3)),
        rnd(1.3, 1.9), rnd(0.35, 0.5), rnd(0.85, 1.25), rnd(0.5, 0.68), 0.9);
    } };
    // a blow at the rim: a round burst rolling out along the floor, and puffs thrown in toward the middle
    const burst = (at, c, big) => {
      const n = big ? 20 : 14, off = rnd(0, Math.PI * 2);
      for (let k = 0; k < n; k++) {
        const a = off + (k / n) * Math.PI * 2 + rnd(-0.15, 0.15), v = (big ? 1.7 : 1.35) * rnd(0.85, 1.15);
        dust.add(V(at.x, 0.05, at.z), V(Math.cos(a) * v, rnd(0.03, 0.14), Math.sin(a) * v), rnd(0.8, 1.15), 0.16, rnd(0.5, 0.75), rnd(0.5, 0.66));
      }
      const tx = c.x - at.x, tz = c.z - at.z;
      for (let k = 0; k < (big ? 7 : 5); k++)
        dust.add(V(at.x, rnd(0.1, 0.3), at.z), V(tx * rnd(0.8, 1.6), rnd(0.55, 0.95), tz * rnd(0.8, 1.6)), rnd(1.1, 1.6), 0.3, rnd(0.85, 1.2), rnd(0.5, 0.66), 1.4);
    };
    // hammers stand on the cloud's edge, each at its own spot round it, handle out, knocking in
    const hammers = tiles.flatMap((c, ti) => {
      const n = tiles.length < 3 ? 3 : 2, a0 = rnd(0, Math.PI * 2);
      return Array.from({ length: n }, (_, j) => {
        const a = a0 + (j / n) * Math.PI * 2 + rnd(-0.5, 0.5), rim = CLOUD * rnd(0.85, 1.1);
        const at = V(c.x + Math.cos(a) * rim, 0, c.z + Math.sin(a) * rim), yaw = Math.PI - a + rnd(-0.35, 0.35);
        const pivot = new THREE.Group(), h = model.clone();
        pivot.rotation.order = 'YXZ'; pivot.rotation.set(rnd(-0.3, 0.3), yaw, 0);
        pivot.position.copy(at).add(V(-Math.cos(yaw) * 0.36 * HSIZE, 0, Math.sin(yaw) * 0.36 * HSIZE));
        pivot.add(h); group.add(pivot); pivot.scale.setScalar(0.001);
        const period = rnd(0.3, 0.42), strikes = 3 + (Math.random() < 0.45);
        return { pivot, h, at, c, y0: 0.1 * HSIZE, lift: rnd(0.04, 0.42), swing: rnd(0.75, 1.55), period, strikes,
          start: ti * 0.14 + rnd(0, 0.3), hits: 0, end: strikes * period };
      });
    });
    const allHits = hammers.reduce((a, m) => a + m.strikes, 0);
    const lastHit = Math.max(...hammers.map(m => m.start + m.end));
    const total = lastHit + 0.9;                           // let the dust thin before the room is swapped
    let t = 0, landed = 0, feed = 0;
    tiles.forEach(c => billow(c, 16));
    await new Promise(res => {
      const f = dt => {
        t += dt;
        if (t < lastHit) { feed += dt * 38 * tiles.length; const k = Math.floor(feed); if (k) { feed -= k; for (let i = 0; i < k; i++) billow(tiles[(Math.random() * tiles.length) | 0], 1); } }
        for (const m of hammers) {
          const lt = t - m.start;
          const grow = THREE.MathUtils.clamp((lt + 0.18) / 0.18, 0.001, 1), gone = lt > m.end ? Math.max(0.001, 1 - (lt - m.end) / 0.22) : 1;
          m.pivot.scale.setScalar(HSIZE * grow * gone);
          if (lt < 0) { m.h.rotation.z = m.swing; m.pivot.position.y = m.y0 + m.lift; continue; }
          const n = Math.floor(lt / m.period), ph = (lt % m.period) / m.period;
          let up;                                            // 1 = all the way back, 0 = on the floor
          if (n >= m.strikes) up = Math.min(1, (lt - m.end) / 0.18) * 0.6;
          else if (ph < 0.45) up = 1 - (1 - ph / 0.45) ** 3;           // snap back up
          else if (ph < 0.56) up = 1;                                   // a beat at the top
          else if (ph < 0.7) up = 1 - ((ph - 0.56) / 0.14) ** 2;       // and down hard
          else up = 0.12 * Math.sin((ph - 0.7) / 0.3 * Math.PI) * (1 - (ph - 0.7) / 0.3);   // a little bounce off the floor
          m.h.rotation.z = m.swing * up;
          m.pivot.position.y = m.y0 + m.lift * up;
          if (n < m.strikes && ph >= 0.7 && m.hits <= n) {
            m.hits = n + 1; landed++; burst(m.at, m.c, n === m.strikes - 1);
            const k = landed / allHits;
            fill.color.copy(pale).lerp(wood, k); fill.opacity = op0 + (0.9 - op0) * k;
          }
        }
        dust.step(dt);
        if (t >= total) { ticks.delete(f); hammers.forEach(m => m.pivot.removeFromParent()); fill.color.copy(wood); fill.opacity = 0.9; res(); }
      };
      ticks.add(f); kick();
    });
    // what dust is left keeps fading on its own, under the frame held over the swap
    const tail = dt => { dust.step(dt); if (!dust.count) ticks.delete(tail); };
    ticks.add(tail); kick();
  }

  function onEditKey(e) {
    if (view && e.key === 'Escape' && !typing(e) && !e.defaultPrevented) { e.preventDefault(); api.unfocus(); return; }
    if (!edit.on || typing(e)) return;
    if (e.key === 'Escape' && edit.held) { e.preventDefault(); api.cancelHold(); }
    else if ((e.key === 'r' || e.key === 'R') && edit.held) { e.preventDefault(); if (e.shiftKey) api.turnFine(); else api.rotate(); }
    else if (edit.held && e.key.startsWith('Arrow') && !typing(e)) {   // keys move the held piece too
      e.preventDefault();
      const it = edit.held, st = CATALOG[it.type].kind === 'furniture' ? TILE : PROP_GRID;
      // the view looks along the floor diagonal, so each arrow takes one floor axis: up/down along z, left/right along x
      const ax = [e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0, e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0];
      edit.valid = snap(it, (it.gx ?? it.x) + ax[0] * st, (it.gz ?? it.z) + ax[1] * st); paintGhost();
    }
    else if (e.key === 'Enter' && edit.held && !e.target.closest?.('button')) { e.preventDefault(); api.place(); }
  }
  addEventListener('keydown', onEditKey);

  // ---------------------------------------------------------------- focus: up close to one stand
  let view = null;                                           // { kind: 'stand', item } or { kind: 'dress' } while the camera is close
  const camTo = { pos: new THREE.Vector3(), quat: new THREE.Quaternion() };
  function focusPose(it, out) {
    const o = objs.get(it), mount = o?.getObjectByName('Card_Mount');
    if (!mount) return false;
    o.updateMatrixWorld(true);
    const centre = mount.localToWorld(new THREE.Vector3(0, CARD.h / 2, 0));
    const a = angle(it), dir = new THREE.Vector3(Math.sin(a), 0, Math.cos(a));
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    // far enough back that the card takes about half the height and never more than 62% of the width
    const dist = Math.max(CARD.h / 0.5 / (2 * tan), CARD.w / 0.62 / (2 * tan * camera.aspect));
    out.pos.copy(centre).addScaledVector(dir, dist).add(new THREE.Vector3(0, dist * 0.16, 0));
    const look = centre.clone().add(new THREE.Vector3(0, -dist * tan * 0.22, 0));   // the card a little above the middle: the buttons sit below
    const m = new THREE.Matrix4().lookAt(out.pos, look, new THREE.Vector3(0, 1, 0));
    out.quat.setFromRotationMatrix(m);
    return true;
  }
  // 커마: the chibi's front, framed in the part of the window the page leaves free (dressInset: its panel's px)
  const facing = Math.atan2(VIEW.x, VIEW.z), flat = new THREE.Vector3(VIEW.x, 0, VIEW.z).normalize();
  let tall = 0;
  function dressPose(out) {
    if (!chibi) return false;
    const a = chibi.actor;
    if (!tall) { const b = new THREE.Box3().setFromObject(a); tall = Math.max(0.4, b.max.y - b.min.y); }
    const cw = host.clientWidth || 1, ch = host.clientHeight || 1, ins = dressInset() || {};
    const left = 0, right = cw - (ins.right || 0), top = ins.top || 0, bottom = ch - (ins.bottom || 0);
    const fw = Math.max(0.2, (right - left) / cw), fh = Math.max(0.2, (bottom - top) / ch);
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    // tall enough to fill most of the free height, never wider than the free width
    const dist = Math.max(tall / (0.84 * fh) / (2 * tan), tall * 0.62 / (0.8 * fw) / (2 * tan * camera.aspect));
    const nx = ((left + right) / 2) / cw * 2 - 1, ny = 1 - ((top + bottom) / 2) / ch * 2;
    const mid = a.position.clone().add(new THREE.Vector3(0, tall * 0.5, 0));
    const rightV = new THREE.Vector3(flat.z, 0, -flat.x);    // the screen's right, seen from the front
    const look = mid.clone().addScaledVector(rightV, -nx * dist * tan * camera.aspect).add(new THREE.Vector3(0, -ny * dist * tan, 0));
    out.pos.copy(look).addScaledVector(flat, dist);
    out.quat.setFromRotationMatrix(new THREE.Matrix4().lookAt(out.pos, look, new THREE.Vector3(0, 1, 0)));
    return true;
  }
  const hidden = [];                                         // pieces between the camera and the chibi, out of sight in 커마
  function flyTo(pos, quat, ms, done) {
    const p0 = camera.position.clone(), q0 = camera.quaternion.clone();
    tween(ms, k => { camera.position.lerpVectors(p0, pos, k); camera.quaternion.slerpQuaternions(q0, quat, k); }, done);
  }

  // a part on its own, from the front, drawn by the room's renderer into a corner and copied out in the same task
  // (the drawing buffer still holds it), then the frame is drawn again as normal
  function shoot(sets, px) {
    const a = chibi.actor, pr = renderer.getPixelRatio(), n = Math.round(px / pr), out = {};
    const keep = [];
    const hideAll = node => {                                // everything but the chibi and the lights
      for (const ch of node.children) {
        if (ch === a || ch.isLight) continue;
        let holds = false; a.traverseAncestors(p => { if (p === ch) holds = true; });
        if (holds) hideAll(ch); else { keep.push([ch, ch.visible]); ch.visible = false; }
      }
    };
    hideAll(scene);
    const parts = Object.values(chibi.meshes), was = parts.map(m => m.visible);
    const cam = new THREE.PerspectiveCamera(24, 1, 0.02, 20), size = new THREE.Vector2();
    renderer.getSize(size);
    const g = document.createElement('canvas'); g.width = g.height = px;
    const ctx = g.getContext('2d');
    const fwdA = new THREE.Vector3(0, 0, 1).applyAxisAngle(new THREE.Vector3(0, 1, 0), a.rotation.y);
    const sideA = new THREE.Vector3(fwdA.z, 0, -fwdA.x);
    a.updateMatrixWorld(true);
    renderer.setScissorTest(true);
    for (const [key, list] of Object.entries(sets)) {
      parts.forEach(m => { m.visible = false; });
      const box = new THREE.Box3();
      for (const k of list) {
        const m = chibi.meshes[k]; if (!m) continue;
        m.visible = true;
        m.computeBoundingBox?.();
        if (m.boundingBox) box.union(m.boundingBox.clone().applyMatrix4(m.matrixWorld)); else box.expandByObject(m);
      }
      if (box.isEmpty()) continue;
      const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3());
      const r = Math.max(s.y, s.x, s.z) * 0.62;
      const dist = r / Math.tan(THREE.MathUtils.degToRad(12));
      cam.position.copy(c).addScaledVector(fwdA, dist * 0.94).addScaledVector(sideA, dist * 0.34).add(new THREE.Vector3(0, dist * 0.12, 0));
      cam.lookAt(c);
      renderer.setViewport(0, 0, n, n); renderer.setScissor(0, 0, n, n);
      renderer.setClearColor(0x000000, 0); renderer.clear();
      renderer.render(scene, cam);
      ctx.clearRect(0, 0, px, px);
      ctx.drawImage(renderer.domElement, 0, renderer.domElement.height - n * pr, n * pr, n * pr, 0, 0, px, px);
      out[key] = g.toDataURL('image/png');
    }
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, size.x, size.y);
    parts.forEach((m, i) => { m.visible = was[i]; });
    keep.forEach(([o, v]) => { o.visible = v; });
    renderer.render(scene, camera);
    return out;
  }

  const api = {
    refreshCards: () => paintCards(),
    focus(it) {
      if (edit.on || view || !objs.get(it)) return;
      keys.clear(); stick.x = stick.y = 0;
      if (walking && chibi) { walking = false; chibi.play('Idle', 0.2); }
      if (!focusPose(it, camTo)) return;
      view = { kind: 'stand', item: it };
      host.classList.add('focused');
      if (chibi) chibi.actor.visible = false;               // nothing between the eye and the stand
      flyTo(camTo.pos, camTo.quat, 820);
      onFocus?.({ card: it.card });
    },
    dress() {                                                // 커마: up to the chibi's front
      if (edit.on || view || !chibi) return;
      keys.clear(); stick.x = stick.y = 0;
      if (walking) { walking = false; chibi.play('Idle', 0.2); }
      clearTimeout(waveT);
      view = { kind: 'dress' };
      host.classList.add('dressing');
      const a = chibi.actor, r0 = a.rotation.y;
      let turn = facing - r0; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
      tween(520, k => { a.rotation.y = r0 + turn * k; });
      for (const [it, o] of objs) {                          // whatever stands in front of the chibi (toward the camera)
        const dx = it.x - a.position.x, dz = it.z - a.position.z;
        if (dx * flat.x + dz * flat.z > 0.12 && o.visible) { o.visible = false; hidden.push(o); }
      }
      if (!dressPose(camTo)) return;
      flyTo(camTo.pos, camTo.quat, 820, () => {           // a wave hello once the camera is there
        if (view?.kind !== 'dress' || reduce.matches) return;
        chibi.play('Wave_Hello', 0.25);
        waveT = setTimeout(() => { if (alive && !walking) chibi.play('Idle', 0.4); }, 2300);
      });
      onDress?.(true);
    },
    reframe() { if (view?.kind === 'dress' && dressPose(camTo)) flyTo(camTo.pos, camTo.quat, 380); },
    setLook(l) { look = l; if (chibi) { applyLook(chibi, l); kick(); } },
    // pictures of the chibi's parts for the wardrobe grid: { key: [mesh keys] } -> { key: dataURL }, drawn from the front
    partThumbs(sets, px = 120) { return chibi ? shoot(sets, px) : {}; },
    spinBack() { if (chibi) { const a = chibi.actor, r0 = a.rotation.y; let t = facing - r0; t = Math.atan2(Math.sin(t), Math.cos(t)); tween(420, k => { a.rotation.y = r0 + t * k; }); } },
    unfocus() {
      if (!view) return;
      const was = view.kind;
      view = null; spin = null; canvas.style.cursor = '';
      host.classList.remove('focused', 'dressing');
      while (hidden.length) hidden.pop().visible = true;
      if (was === 'dress') {
        clearTimeout(waveT); chibi?.play('Idle', 0.3); api.spinBack();   // a turned-round chibi faces the camera again
        const back = new THREE.PerspectiveCamera(camera.fov, camera.aspect);
        back.position.copy(aim).addScaledVector(VIEW, fitDistance(0.9, 0.74)); back.lookAt(aim);
        flyTo(back.position, back.quaternion, 640);
        onDress?.(false);
        return;
      }
      const back = new THREE.PerspectiveCamera(camera.fov, camera.aspect);
      back.position.copy(aim).addScaledVector(VIEW, fitDistance(0.9, 0.74)); back.lookAt(aim);
      flyTo(back.position, back.quaternion, 560, () => { if (chibi && !view) { chibi.actor.visible = true; kick(); } });
      onFocus?.(null);
    },
    focusedCard: () => view?.item?.card || null,
    setCard(id) {                                            // the focused stand's card (null takes it out)
      if (view?.kind !== 'stand') return null;
      const it = view.item, before = it.card;
      it.card = id || null; paintCards(it);
      onFocus?.({ card: it.card });
      return before;
    },
    // 방 넓히기: the land each purchase adds, shown beside the open edges (dirs: the ones still on offer)
    startExpand(dirs = ['x', 'z'], instant = false) {
      if (edit.on || view || grow.on) return false;
      keys.clear(); stick.x = stick.y = 0;
      if (walking && chibi) { walking = false; running = false; chibi.play('Idle', 0.2); }
      grow.on = true; grow.hover = null;
      for (const dir of dirs) { const g = makeStrip(dir); grow.strips[dir] = g; group.add(g); }
      grid.visible = true; host.classList.add('expanding');
      growPose(camTo);
      if (instant) { camera.position.copy(camTo.pos); camera.quaternion.copy(camTo.quat); kick(); } else flyTo(camTo.pos, camTo.quat, 700);
      onExpand?.({ spots: growSpots() });
      return true;
    },
    build: dir => build(dir),                                // the hammers on a strip just bought; resolves when done
    snapshot() { renderer.render(scene, camera); return canvas.toDataURL('image/png'); },   // the frame as it is now
    expandHover(dir) { if (grow.on && grow.hover !== dir) { grow.hover = dir; paintStrips(); } },
    endExpand() {
      if (!grow.on) return;
      grow.on = false; grow.hover = null; canvas.style.cursor = '';
      for (const g of Object.values(grow.strips)) {
        g.removeFromParent(); g.userData.tileGeo.dispose(); g.userData.fill.dispose(); g.userData.edge.dispose();
        g.traverse(o => { if (o.isLineSegments) o.geometry.dispose(); });
      }
      grow.strips = {}; grid.visible = false; host.classList.remove('expanding');
      const back = new THREE.PerspectiveCamera(camera.fov, camera.aspect);
      back.position.copy(aim).addScaledVector(VIEW, fitDistance(0.9, 0.74)); back.lookAt(aim);
      flyTo(back.position, back.quaternion, 560);
    },
    startEdit() {
      if (grow.on) return;
      edit.on = true; edit.snapshot = placed.map(it => ({ ...it }));
      keys.clear(); stick.x = stick.y = 0; host.classList.add('editing'); grid.visible = true;
      report(); kick();
    },
    take(type) {                                             // a piece out of the inventory
      if (!edit.on || !(ownedLeft()[type] > 0)) return;
      if (edit.held) api.cancelHold();
      const it = { type, x: W / 2, z: D / 2, ry: 0, rf: 0 };
      hold(it);
    },
    rotate() {
      const it = edit.held; if (!it) return;
      it.ry = (it.ry + 1) & 3;
      edit.valid = snap(it, it.gx ?? it.x, it.gz ?? it.z); paintGhost();
    },
    turnFine() {                                             // small props only: 15° at a time
      const it = edit.held; if (!it || CATALOG[it.type].kind !== 'prop') return;
      it.rf = (it.rf || 0) + FINE;
      if (it.rf >= 90) { it.rf = 0; it.ry = (it.ry + 1) & 3; }
      edit.valid = snap(it, it.gx ?? it.x, it.gz ?? it.z); paintGhost();
    },
    place() {
      const it = edit.held; if (!it || !edit.valid) return false;
      const { from, ...clean } = it;
      dropGhost(); placed.push(clean); paintItems(); report();
      return true;
    },
    cancelHold() {                                           // a picked-up piece goes back where it was; a new one back in the bag
      const it = edit.held; if (!it) return;
      dropGhost();
      if (it.from) { placed.push(it.from); paintItems(); }
      report(); kick();
    },
    store() {                                                // the held piece into the inventory
      if (!edit.held) return;
      dropGhost(); report(); kick();
    },
    layout: () => placed.map(({ type, x, z, ry, rf, card }) => ({ type, x: +x.toFixed(3), z: +z.toFixed(3), ry, rf: rf || 0,
      ...(type === 'stand_card' && card ? { card } : {}) })),
    endEdit(keep, saved) {                                   // keep: what the server saved; otherwise back to how it was
      if (edit.held) { const it = edit.held; dropGhost(); if (!keep && it.from) placed.push(it.from); }
      if (keep) placed = (saved || api.layout()).map(it => ({ ...it })); else placed = edit.snapshot || placed;
      edit.on = false; edit.snapshot = null; host.classList.remove('editing'); grid.visible = false;
      objs.forEach(o => o.removeFromParent()); objs.clear();   // the list was rebuilt: draw it afresh
      paintItems(); report();
    },
    dispose,
  };

  // ---------------------------------------------------------------- loop and framing
  const aim = new THREE.Vector3(W / 2, WALL_H * 0.36, D / 2);
  const probe = new THREE.PerspectiveCamera(), v = new THREE.Vector3();
  function fitDistance(mx, my, pts = corners, at = aim) {   // back off along VIEW until every corner sits inside
    probe.fov = camera.fov; probe.aspect = camera.aspect; probe.near = 0.1; probe.far = 80; probe.updateProjectionMatrix();
    let lo = 1, hi = 60;
    for (let k = 0; k < 28; k++) {
      const dist = (lo + hi) / 2;
      probe.position.copy(at).addScaledVector(VIEW, dist); probe.lookAt(at); probe.updateMatrixWorld();
      const ok = pts.every(p => { v.copy(p).project(probe); return Math.abs(v.x) < mx && Math.abs(v.y) < my; });
      if (ok) hi = dist; else lo = dist;
    }
    return hi;
  }
  function fit() {
    const cw = host.clientWidth, ch = host.clientHeight;
    if (!cw || !ch) return;
    renderer.setSize(cw, ch, false);
    camera.aspect = cw / ch;
    camera.updateProjectionMatrix();
    if (view && (view.kind === 'dress' ? dressPose(camTo) : focusPose(view.item, camTo))) { camera.position.copy(camTo.pos); camera.quaternion.copy(camTo.quat); }
    else if (grow.on) { growPose(camTo); camera.position.copy(camTo.pos); camera.quaternion.copy(camTo.quat); onExpand?.({ spots: growSpots() }); }
    else {
      camera.position.copy(aim).addScaledVector(VIEW, fitDistance(0.9, 0.74));   // full window: room above and below for the logo and the shop button
      camera.lookAt(aim);
    }
    kick();
  }
  function frame(t) {
    raf = 0;
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
    last = t;
    runTweens(t);
    for (const f of [...ticks]) f(dt);
    move(dt);
    if (!walking && chibi) chibi.mixer.timeScale = 1;
    chibi?.mixer.update(dt);
    renderer.render(scene, camera);
    if ((chibi || tweens.length || ticks.size) && onScreen && !document.hidden && alive) kick(); else last = 0;
  }
  function kick() { if (!raf && alive) raf = requestAnimationFrame(frame); }
  const ro = new ResizeObserver(fit); ro.observe(host);
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) kick(); }); io.observe(host);
  document.addEventListener('visibilitychange', kick);

  function dispose() {
    alive = false;
    cancelAnimationFrame(raf);
    ro.disconnect(); io.disconnect();
    document.removeEventListener('visibilitychange', kick);
    removeEventListener('keydown', onKey); removeEventListener('keyup', onKey); removeEventListener('blur', clearKeys);
    removeEventListener('keydown', onEditKey);
    clearTimeout(waveT);
    cardGeo.dispose(); grid.geometry.dispose(); grid.material.dispose();
    const seen = new Set();
    scene.traverse(o => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      [].concat(o.material).forEach(m => { if (seen.has(m)) return; seen.add(m); m.map?.dispose(); m.dispose(); });
    });
    renderer.dispose(); pmrem.dispose();
    host.innerHTML = '';
  }

  fit();
  paintItems();
  return api;
}
