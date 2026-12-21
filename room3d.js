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
// the tile's back edge; small props snap to a 5 cm grid anywhere they touch nothing, on the floor or on a piece with a
// `top` (the drawer chest). Nothing extra is saved for that: a prop whose spot is inside such a piece stands on it (hostOf),
// and goes along when the piece is moved. A click on a placed piece brings the camera down to it (peek). Models (made
// with GPT), each with its front toward +Z and its origin at the middle of its foot:
//   stand_card    acrylic card stand; 'Card_Mount' is where a card's bottom edge sits (+Y up the leaning card, +Z face)
//   futon         floor bedding: Mattress, Duvet, Pillow_L/R; 'Sleep_Spot', 'Use_Spot'
//   drawer_small  3-drawer chest: Body, Drawer_1..3 (slide out along +Z); 'Use_Spot', 'Top_Surface'
// A placed stand starts empty. Outside placement mode a click on a stand brings the camera up close to it (focus); from
// there the page lets the player put one of their game cards (game_cards.id, in item.card) in it.
// A click on a wardrobe piece (CATALOG use: 'wardrobe', the drawer chest for now) opens 커마: the chibi turns to the
// camera, the camera comes round to its front, and the page dresses it (chibi-look.js). Drag sideways to turn it.
import * as THREE from 'three';
import { mistLens } from './room-mist.js?v=20261221d';
import { applyLook, colourHairs, hairOf } from './chibi-look.js?v=20261221d';
import { FINISH, BASE_FINISH, BASE_TINT, BASE_WOODS, WOODS, PAINT_PRESETS, CARPET_PRESETS, isHex, finishInfo, finishTexture, finishSwatch, finishColor,
  woodTexture, woodSwatch } from './room-finish.js?v=20261221h';
export { FINISH, BASE_FINISH, BASE_TINT, WOODS, PAINT_PRESETS, CARPET_PRESETS };
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const KIT = 'assets/3d/room_kit.glb?v=20261220a';
const PART_T = 0.08, PART_H = 2.2;                   // 가벽: 8 cm thick, as tall as the room's own walls (owner's call)
export const CATALOG = {
  stand_card:   { glb: 'assets/3d/stand_card.glb?v=20261220a',   name: '카드 거치대', kind: 'prop',      size: [0.24, 0.2] },
  futon:        { glb: 'assets/3d/futon.glb?v=20261220a',        name: '이불',        kind: 'furniture', size: [1.1, 1.45] },
  drawer_small: { glb: 'assets/3d/drawer_small.glb?v=20261220a', name: '작은 서랍장', kind: 'furniture', size: [0.6, 0.36], use: 'wardrobe', top: 0.72 },
  // 가벽: built here from the kit's own materials (no model file), so 벽지 and paint go onto it too. It stands on a line
  // between two tiles (never on the room's own walls or its open edges), ry 0 along x, 1 along z. Bought with gold
  // (supabase 016, the same price there).
  partition:    { build: 'partition', name: '가벽', kind: 'wall', size: [1.5, PART_T], price: 40000 },
};
// what the shop sells for the room, by type (016's game_room_item_price)
export const ITEM_PRICE = Object.fromEntries(Object.entries(CATALOG).filter(([, c]) => c.price).map(([t, c]) => [t, c.price]));
// what a new account owns (the same list as game_rooms.owned's default in 012), all of it in the inventory
export const START_OWNED = { stand_card: 4, futon: 1, drawer_small: 1 };
const PROP_GRID = 0.05, FINE = 15;                  // props: a 5 cm grid and 15° turns (Shift+R, Shift+Q)
const FOV = 26, PEEK_FOV = 46;                      // the room from above, and a placed piece seen from close by at eye level
const CARD = { w: 0.25, h: 0.35 };               // a card in the room (about 4x real size, so it reads beside the chibi)
const CHIBI = 'assets/3d/chibi/', CHIBI_V = '?v=20261221a';
const TILE = 1.5, WALL_H = 2.2, WALL_T = 0.12, BASE = 0.15;
// looking down on the room from its open front-right corner, like a miniature on a table
const VIEW = new THREE.Vector3(1, 0.92, 1).normalize();
// the angle can be turned from there by hand: round to either side as far as the two walls stay behind the room, and from
// about eye level to nearly overhead
const YAW0 = Math.atan2(VIEW.x, VIEW.z), TILT0 = Math.asin(VIEW.y), YAW_SPAN = 0.7, TILT_MIN = 0.175, TILT_MAX = 1.25;
const dirOf = (yaw, tilt, out = new THREE.Vector3()) => out.set(Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt));
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const Y90 = Math.PI / 2;
const WALK = { rate: 2.3, speed: 0.28 * 2.3 };   // Walk_InPlace covers 0.28 m a cycle: speed follows the rate, no foot slide
// Shift held runs (keyboard only for now): Run_InPlace at its own pace, speed from Run_Forward's own stride
const RUN = { rate: 1.4, speed: WALK.speed * 2.5 };   // rate 1.4: the same steps a second as the walk
// 방 넓히기 (supabase 014, 016): one whole column (+x, the open right side) or row (+z, the open left side) at a time.
// The price is 014's own formula: 2,500 G x the tiles after buying x the tiles bought, rounded up to 1,000 G; it climbs
// fast. ROOM_MAX is the cap each way, 10 x 10 (owner's call; 016 has the same).
export const ROOM_MAX = 10;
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
        const g = CATALOG[t].build === 'partition'
          ? await (thumbKit ??= new GLTFLoader().loadAsync(KIT).then(k => k.scene).catch(() => null)).then(k => k && { scene: partitionModel(k).clone() })
          : await new GLTFLoader().loadAsync(CATALOG[t].glb).catch(() => null);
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
        if (!CATALOG[t].build) g.scene.traverse(o => { if (o.isMesh) { o.geometry.dispose(); [].concat(o.material).forEach(m => { m.map?.dispose(); m.dispose(); }); } });
      }
      env.dispose(); pm.dispose();
    } finally { r.dispose(); r.forceContextLoss(); }
  }
  return Object.fromEntries(types.map(t => [t, thumbCache.get(t) || null]));
}

// a 가벽 from the kit's materials: a wood core with wallpaper on both faces and a post at each end
// (posts of two walls meeting at a grid point fall on the same spot, so an L or a T joint closes cleanly)
function partitionModel(kit, wallMat) {
  const mat = n => { let m = null; kit.traverse(o => { if (!m && o.isMesh && o.material.name === n) m = o.material; }); return m; };
  const edge = mat('M_Edge') || new THREE.MeshStandardMaterial({ color: 0xc9a173, roughness: 0.6 });
  const paper = wallMat || mat('M_Wallpaper') || edge;
  // the kit's meshes carry vertex colours (COLOR_0) and its materials read them: give ours the kit's own average tint
  const tint = new Map();
  kit.traverse(o => {
    if (!o.isMesh || tint.has(o.material) || !o.geometry.attributes.color) return;
    const c = o.geometry.attributes.color, sum = [0, 0, 0];
    for (let k = 0; k < c.count; k++) { sum[0] += c.getX(k); sum[1] += c.getY(k); sum[2] += c.getZ(k); }
    tint.set(o.material, sum.map(v => v / c.count));
  });
  const g = new THREE.Group(), L = TILE - PART_T, add = (geo, m, x, y, z) => {
    if (m.vertexColors) {
      const [r, gg, b] = tint.get(m) || [1, 1, 1], n = geo.attributes.position.count, arr = new Float32Array(n * 3);
      for (let k = 0; k < n; k++) arr.set([r, gg, b], k * 3);
      geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    }
    const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o;
  };
  add(new THREE.BoxGeometry(L, PART_H, PART_T), edge, 0, PART_H / 2, 0);
  for (const x of [-TILE / 2, TILE / 2]) add(new THREE.BoxGeometry(PART_T + 0.004, PART_H + 0.004, PART_T + 0.004), edge, x, (PART_H + 0.004) / 2, 0);
  // the faces take the wall's own texture just as the room's walls do (v 0 at the top, 2.19 m; 1 at the floor)
  const face = side => {
    const geo = new THREE.PlaneGeometry(L, PART_H), uv = geo.attributes.uv, pos = geo.attributes.position;
    for (let k = 0; k < uv.count; k++) {
      const x = pos.getX(k), y = pos.getY(k) + PART_H / 2;
      uv.setXY(k, side > 0 ? (x + L / 2) / TILE : (L / 2 - x) / TILE, Math.max(0, 1 - y / 2.192));
    }
    const o = add(geo, paper, 0, PART_H / 2, side * (PART_T / 2 + 0.001));
    if (side < 0) o.rotation.y = Math.PI;
  };
  face(1); face(-1);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  return g;
}
let thumbKit = null;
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
  // no skirting board (걸레받이, the owner had it taken out): the kit's wallpaper starts above it at 8 cm, so its lower edge
  // is brought down to the floor. The UVs stay, so every finish still ends at its own bottom edge
  const skirts = [];
  part('Wall_Segment').traverse(o => {
    if (!o.isMesh) return;
    if (o.material.name === 'M_Baseboard') skirts.push(o);
    if (o.material.name !== 'M_Wallpaper') return;
    const pos = o.geometry.attributes.position;
    for (let k = 0; k < pos.count; k++) if (pos.getY(k) < 0.1) pos.setY(k, 0);
    pos.needsUpdate = true; o.geometry.computeBoundingBox(); o.geometry.computeBoundingSphere();
  });
  skirts.forEach(o => o.removeFromParent());
  for (let i = 0; i < w; i++) for (let j = 0; j < d; j++) put('Floor_Tile', i * TILE, j * TILE);
  // the base's edge runs on under the ends of the walls, so wall and floor read as one block: the piece next to a wall is
  // drawn out by the wall's thickness (8%, too little to see in the grain)
  const under = (o, atWall, back) => { if (atWall) { o.scale.x = 1 + WALL_T / TILE; if (back) o.position.x -= WALL_T; } };
  for (let i = 0; i < w; i++) { put('Wall_Segment', i * TILE, 0); under(put('Base_Edge', i * TILE, d * TILE), i === 0, true); }
  for (let j = 0; j < d; j++) { put('Wall_Segment', 0, (j + 1) * TILE, Y90); under(put('Base_Edge', w * TILE, (j + 1) * TILE, Y90), j === 0, false); }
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
  look = null, onDress, dressInset = () => ({ right: 0, bottom: 0, top: 0 }), onExpand, onTurn, onEmote, finish = {} } = {}) {
  const late = ms => new Promise(res => setTimeout(() => res(null), ms));
  const chibiP = Promise.race([
    import(`./${CHIBI}Chibi.mjs${CHIBI_V}`).then(m => m.loadChibi(CHIBI, undefined, CHIBI_V, { hair: hairOf(look) })), late(20000),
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

  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 240);
  const group = new THREE.Group(); scene.add(group);
  let raf = 0, alive = true, onScreen = true;
  // the dreamy lens over every frame: sharp round the chibi wherever it walks, soft towards the edges. Close up on a card or
  // in 커마 it thins out so colours stay true; while placing furniture or choosing land nothing is blurred, and zooming in
  // clears the edges too
  const lens = mistLens(renderer), eye = new THREE.Vector2(0.5, 0.5), eyeV = new THREE.Vector3();
  let mist = 1, edgeBlur = 1;
  function draw(dt = 0) {
    const calm = !chibi, ease = calm ? 1 : Math.min(1, dt * 4);   // no chibi: no steady frames to ease over
    mist += ((view ? 0.3 : 1) - mist) * ease;
    edgeBlur += ((view || edit.on || grow.on ? 0 : 1 / Math.max(1, zoom.nowK) ** 2) - edgeBlur) * ease;
    if (chibi) { chibi.actor.getWorldPosition(eyeV); eyeV.y += 0.5; eyeV.project(camera); eye.set(eyeV.x / 2 + 0.5, eyeV.y / 2 + 0.5); }
    renderer.render(scene, camera); lens.apply(mist, edgeBlur, eye);
  }

  // ---------------------------------------------------------------- the room
  const [w, d] = size;
  const room = buildRoom(kit, w, d);
  group.add(room);
  // 벽지·바닥 (room-finish.js): every clone shares the kit's M_Wallpaper / M_Floor, so one material swap repaints them
  // all. The wall corner gets its own copy: its UVs are squeezed into a 12 cm strip, so it takes the finish's plain colour.
  const mats = {}, corner = [];
  room.traverse(o => {
    if (!o.isMesh) return;
    const n = o.material.name;
    if (n === 'M_Wallpaper' || n === 'M_Floor') {
      let inCorner = false; for (let p = o; p; p = p.parent) if (p.name === 'Wall_Corner') inCorner = true;
      if (inCorner) { o.material = o.material.clone(); corner.push(o.material); }
      else mats[n === 'M_Wallpaper' ? 'wall' : 'floor'] ??= o.material;
    }
  });
  const orig = {};
  for (const k in mats) orig[k] = { map: mats[k].map, color: mats[k].color.clone(), roughness: mats[k].roughness };
  const cornerOrig = corner.map(m => ({ map: m.map, color: m.color.clone() }));
  const fin = { ...BASE_FINISH, ...BASE_TINT, woods: { ...BASE_WOODS } };
  // 컬러 벽지: the kit's paper with its ivory taken out and its fibres brought up, so any colour sits on a real paper grain.
  // lift: what the material colour is scaled by, so the wall averages the very colour that was picked
  let paper = null;
  function paperTexture() {
    const src = orig.wall?.map, img = src?.image; if (!img) return null;
    if (paper) return paper;
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const id = g.getImageData(0, 0, c.width, c.height), px = id.data; let sum = 0;
    for (let k = 0; k < px.length; k += 4) sum += px[k + 1];
    const mean = sum / (px.length / 4), MID = 226;
    for (let k = 0; k < px.length; k += 4) px[k] = px[k + 1] = px[k + 2] = MID + (px[k + 1] - mean) * 2.6;
    g.putImageData(id, 0, 0);
    const t = src.clone(); t.image = c; t.source = new THREE.Source(c); t.needsUpdate = true;
    return paper = { tex: t, lift: 1 / new THREE.Color(`rgb(${MID},${MID},${MID})`).r };
  }
  function setFinish(kind, id, tints) {                       // tints { paint, paper, carpet, woods }: the free choices, each kept on its own
    const m = mats[kind], f = finishInfo(kind, id); if (!m || !f) return;
    fin[kind] = id;
    for (const k in BASE_TINT) if (isHex(tints?.[k])) fin[k] = tints[k].toLowerCase();
    for (const k in BASE_WOODS) if (WOODS[tints?.woods?.[k]]) fin.woods = { ...fin.woods, [k]: tints.woods[k] };
    const own = f.tint === 'paper' ? paperTexture() : null;
    const aniso = renderer.capabilities.getMaxAnisotropy();
    const tex = own?.tex || (f.wood ? woodTexture(id, fin.woods, aniso, orig.floor?.map?.image) : finishTexture(kind, id, aniso));
    if (!tex) { m.map = orig[kind].map; m.color.copy(orig[kind].color); m.roughness = orig[kind].roughness; m.bumpMap = null; }
    else {
      m.map = tex; m.color.set(f.tint ? fin[f.tint] : 0xffffff); m.color.multiplyScalar(own?.lift ?? f.lift ?? 1);
      m.roughness = own || f.base ? orig[kind].roughness : f.rough ?? 0.8; m.bumpMap = f.bump || own ? tex : null; m.bumpScale = 1.2;
    }
    m.needsUpdate = true;
    if (kind === 'wall') corner.forEach((c, i) => {
      if (tex) { c.map = null; c.color.set(finishColor(kind, id, fin)); } else { c.map = cornerOrig[i].map; c.color.copy(cornerOrig[i].color); }
      c.needsUpdate = true;
    });
    kick();
  }
  // a swatch for 꾸미기; the kit's own look is cut from its texture
  function swatchOf(kind, id, woods, size = 112) {
    const f = finishInfo(kind, id); if (!f) return null;
    if (f.wood && !(f.base && (woods?.[id] ?? f.wood) === f.wood)) return woodSwatch(id, woods, size, orig.floor?.map?.image);
    const img = f.tint === 'paper' ? paperTexture()?.tex.image : f.base ? orig[kind]?.map?.image : null;
    if (!img) return finishSwatch(kind, id, size);
    const c = document.createElement('canvas'); c.width = c.height = size;
    c.getContext('2d').drawImage(img, 0, 0, img.width * 0.5, img.height * 0.5, 0, 0, size, size);
    return c.toDataURL('image/png');
  }
  const W = w * TILE, D = d * TILE;
  const centre = new THREE.Vector3(W / 2, 0, D / 2);
  sun.position.set(W + 2.6, 5.2, D + 1.8); sun.target.position.copy(centre);
  const R = Math.hypot(W, D) / 2 + 1;
  Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: 0.5, far: 20 + R * 2 });
  sun.position.addScaledVector(new THREE.Vector3(W + 2.6, 5.2, D + 1.8).sub(centre).normalize(), Math.max(0, R - 4));   // farther off in a big room
  if (R > 8) sun.shadow.mapSize.set(4096, 4096);
  sun.shadow.camera.updateProjectionMatrix();
  // what the camera must keep in frame: the whole room from the base up to the wall tops
  const bounds = new THREE.Box3(new THREE.Vector3(-WALL_T, -BASE, -WALL_T), new THREE.Vector3(W, WALL_H, D));
  const corners = Array.from({ length: 8 }, (_, k) => new THREE.Vector3(
    k & 1 ? bounds.max.x : bounds.min.x, k & 2 ? bounds.max.y : bounds.min.y, k & 4 ? bounds.max.z : bounds.min.z));

  // ---------------------------------------------------------------- placed things
  const models = new Map();                                  // type -> Promise<scene>, loaded once, cloned per piece
  function modelOf(type) {
    if (CATALOG[type].build === 'partition') { if (!models.has(type)) models.set(type, Promise.resolve(partitionModel(kit, mats.wall))); return models.get(type); }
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

  // the piece a prop stands on: one with a flat top whose box holds the spot (null: the floor)
  const hostAt = (x, z) => placed.find(o => {
    if (!CATALOG[o.type].top) return false;
    const b = boxOf(o, 0.001); return x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1;
  }) || null;
  const hostOf = it => CATALOG[it.type].kind === 'prop' ? hostAt(it.x, it.z) : null;
  const heightOf = it => { const h = hostOf(it); return h ? CATALOG[h.type].top : 0; };
  const ridersOf = o => CATALOG[o.type].top ? placed.filter(p => p !== o && hostOf(p) === o) : [];
  // where a prop on top goes when its piece has moved or turned: the same spot on the top
  function carry(r, from, to) {
    const a = angle(from), b = angle(to), dx = r.x - from.x, dz = r.z - from.z;
    const lx = dx * Math.cos(a) - dz * Math.sin(a), lz = dx * Math.sin(a) + dz * Math.cos(a);
    return { ...r, x: to.x + lx * Math.cos(b) + lz * Math.sin(b), z: to.z - lx * Math.sin(b) + lz * Math.cos(b), ry: (r.ry + to.ry - from.ry + 4) & 3 };
  }

  let placed = items.filter(it => CATALOG[it.type]).map(it => ({ type: it.type, x: +it.x, z: +it.z, ry: (it.ry | 0) & 3,
    rf: CATALOG[it.type].kind === 'prop' ? Math.round(((+it.rf || 0) % 90) / FINE) * FINE % 90 : 0,
    card: it.type === 'stand_card' && typeof it.card === 'string' ? it.card : null }));
  const objs = new Map();                                    // placed item -> its object in the scene
  const tex = new THREE.TextureLoader(); tex.setCrossOrigin('anonymous');
  const cardGeo = (() => {                                   // a card face with the dex's own rounded corners (4.6% of its width)
    const x = CARD.w / 2, h = CARD.h, r = CARD.w * 0.046, s = new THREE.Shape();
    s.absarc(x - r, r, r, -Math.PI / 2, 0); s.absarc(x - r, h - r, r, 0, Math.PI / 2);
    s.absarc(-x + r, h - r, r, Math.PI / 2, Math.PI); s.absarc(-x + r, r, r, Math.PI, Math.PI * 1.5); s.closePath();
    const g = new THREE.ShapeGeometry(s, 10), p = g.attributes.position, uv = g.attributes.uv;
    for (let k = 0; k < p.count; k++) uv.setXY(k, p.getX(k) / CARD.w + 0.5, p.getY(k) / h);
    return g.translate(0, 0, 0.003);
  })();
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
      o.position.set(it.x, heightOf(it), it.z); o.rotation.y = angle(it);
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
        tween(720, k => {                                    // down into the groove, then a small give as it lands
          const q = Math.max(0, (k - 0.86) / 0.14), s = Math.sin(q * Math.PI * 3) * (1 - q) * 0.07;
          face.position.y = CARD.h * 0.7 * (1 - k); face.scale.set(1 + s * 0.6, 1 - s, 1); m.opacity = Math.min(1, k * 2.2); },
          () => { face.scale.set(1, 1, 1); m.transparent = false; m.opacity = 1; m.needsUpdate = true; });   // opaque again, so the acrylic sorts behind it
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
  // a 가벽 just put down rises out of the floor with a little dust along its foot
  function raise(it) {
    const o = objs.get(it); if (!o || reduce.matches) return;
    o.scale.y = 0.001;
    tween(560, k => { o.scale.y = Math.max(0.001, k); });
    const dust = dustBits(), along = (it.ry & 1) ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(1, 0, 0);
    const out = new THREE.Vector3(along.z, 0, along.x);
    for (let k = 0; k < 14; k++) {
      const s = rnd(-0.7, 0.7), side = Math.random() < 0.5 ? -1 : 1;
      const p = new THREE.Vector3(it.x, 0.05, it.z).addScaledVector(along, s);
      dust.add(p, out.clone().multiplyScalar(side * rnd(0.4, 0.9)).add(new THREE.Vector3(0, rnd(0.05, 0.25), 0)), rnd(0.7, 1.1), 0.12, rnd(0.35, 0.55), rnd(0.4, 0.55));
    }
    const f = dt => { dust.step(dt); if (!dust.count) ticks.delete(f); };
    ticks.add(f); kick();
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
    if (look) applyLook(c, look, kick);
    const rf = c.clips.Run_Forward, tr = rf?.tracks.find(t => t.name === 'Root.position');
    if (tr && rf.duration > 0) {                             // metres a second at RUN.rate, so the feet don't slide
      const v = tr.values, d = Math.abs(v[v.length - 1] - v[2]) * c.actor.scale.z;
      if (d > 0.05) RUN.speed = d / rf.duration * RUN.rate;
    }
    c.actor.position.copy(centre);
    unstick();
    c.actor.rotation.y = Math.atan2(VIEW.x, VIEW.z);         // facing the camera
    group.add(c.actor);
    c.mixer.addEventListener('finished', e => { if (emoting && e.action.getClip().name === emoting.name) endEmote(); });
    if (reduce.matches) c.play('Idle', 0);
    else { c.play('Wave_Hello', 0); waveT = setTimeout(() => { if (alive && !walking) chibi.play('Idle', 0.4); }, 2300); }
    kick();
  });

  // ---------------------------------------------------------------- moving: keys and the thumb stick, relative to the view
  // up on the screen is away from the camera along the floor; right on the screen is the floor direction to its right
  const fwd = new THREE.Vector3(), side = new THREE.Vector3();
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

  // 감정표현: the user's own motions, facing whoever looks. A dance goes on until something else happens, the rest play once
  let emoting = null;                                        // { name, prop: was the heart out before }
  function emote(name) {                                     // the one that is playing, asked again, stops if it is a dance
    if (!chibi || view || edit.on || grow.on || walking || !chibi.clips[name]) return;
    if (emoting?.name === name && name.startsWith('Dance_')) { endEmote(); return; }
    clearTimeout(waveT);
    const heart = chibi.meshes.prop_heart, prop = emoting ? emoting.prop : heart?.visible;
    const mine = emoting = { name, prop };
    if (heart) heart.visible = prop || name === 'Shy_FingerHeart';
    chibi.play(name, 0.2);
    const a = chibi.actor, r0 = a.rotation.y, t = turned.yaw - r0, by = Math.atan2(Math.sin(t), Math.cos(t));
    if (Math.abs(by) > 0.02) tween(420, k => { if (emoting === mine) a.rotation.y = r0 + by * k; });
    onEmote?.(name); kick();
  }
  function endEmote(rest = true) {
    if (!emoting) return;
    const heart = chibi.meshes.prop_heart; if (heart) heart.visible = emoting.prop;
    emoting = null; if (rest) chibi.play('Idle', 0.35);
    onEmote?.(null); kick();
  }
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
    fwd.set(-Math.sin(turned.nowYaw), 0, -Math.cos(turned.nowYaw)); side.set(-fwd.z, 0, fwd.x);
    step.copy(fwd).multiplyScalar(y).addScaledVector(side, x).normalize();
    const a = chibi.actor;
    a.position.addScaledVector(step, (run ? RUN.speed : WALK.speed * amount) * dt);
    a.position.x = THREE.MathUtils.clamp(a.position.x, BODY, W - BODY);
    a.position.z = THREE.MathUtils.clamp(a.position.z, BODY, D - BODY);
    pushOut(a.position);                                     // step round furniture instead of through it
    let turn = Math.atan2(step.x, step.z) - a.rotation.y;    // turn the short way round, quickly but not in one frame
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    a.rotation.y += turn * Math.min(1, dt * 12);
    endEmote(false);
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
  // while a piece is held: faint lines from it along the room's own axes, up the walls they meet (x red, y green, z blue),
  // its outline with a tick at the front, so its turn reads against the walls; and for props the 5 cm grid around it
  const guide = (() => {
    const g = new THREE.Group(); g.visible = false; group.add(g);
    const lines = (n, colors, opacity) => {
      const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 6), 3));
      if (colors) b.setAttribute('color', new THREE.Float32BufferAttribute(colors.flatMap(h => { const c = new THREE.Color(h); return [c.r, c.g, c.b, c.r, c.g, c.b]; }), 3));
      const l = new THREE.LineSegments(b, new THREE.LineBasicMaterial({ color: colors ? 0xffffff : 0x4f6fa8, vertexColors: !!colors, transparent: true, opacity, depthWrite: false }));
      l.frustumCulled = false; g.add(l); return l;
    };
    const axes = lines(5, [0xff7a6e, 0x74cf88, 0x7eaaff, 0x5fae71, 0x5fae71], 0.6), shape = lines(5, null, 0.75);
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, uniforms: { at: { value: new THREE.Vector2() }, r: { value: 0.8 }, ink: { value: new THREE.Color() }, step5: { value: PROP_GRID } },
      vertexShader: 'varying vec2 p; void main(){ vec4 w = modelMatrix * vec4(position, 1.); p = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `varying vec2 p; uniform vec2 at; uniform float r, step5; uniform vec3 ink;
        float net(float s){ vec2 q = p / s, d = fwidth(q), a = abs(fract(q - .5) - .5) / max(d, vec2(1e-5));
          return (1. - min(min(a.x, a.y), 1.)) * (1. - smoothstep(.25, .6, max(d.x, d.y))); }
        void main(){ float k = max(net(step5) * .34, net(step5 * 5.) * .6) * (1. - smoothstep(r * .45, r, distance(p, at)));
          gl_FragColor = vec4(ink, k); }`,
    }));
    g.add(mesh);
    for (const o of [axes, shape, mesh]) o.renderOrder = -1;   // under the see-through piece in the hand
    const put = (l, segs) => { l.geometry.attributes.position.array.set(segs.flat()); l.geometry.attributes.position.needsUpdate = true; };
    return {
      hide() { g.visible = false; },
      show(it) {
        g.visible = true;
        // pale lines on a dark floor, slate blue ones on a light floor or on a white chest
        const f = new THREE.Color(finishColor('floor', fin.floor, fin) || '#c9a173'), dark = !hostOf(it) && f.getHSL({}, THREE.SRGBColorSpace).l < 0.52;
        axes.material.color.setScalar(dark ? 1 : 0.62); axes.material.opacity = dark ? 0.6 : 0.5;
        shape.material.color.set(dark ? 0xe6eeff : 0x4f6fa8); mesh.material.uniforms.ink.value.set(dark ? 0xdfe9ff : 0x7d92ba);
        const host = hostOf(it), h = heightOf(it), y = h + 0.007, x = it.x, z = it.z, e = 0.006;
        put(axes, [[0, y, z, W, y, z], [x, h, z, x, WALL_H, z], [x, y, 0, x, y, D], [x, 0, e, x, WALL_H, e], [e, 0, z, e, WALL_H, z]]);
        const [sx, sz] = CATALOG[it.type].size, a = angle(it), c = Math.cos(a), s = Math.sin(a);
        const at = (u, v) => [x + u * c + v * s, y + 0.002, z - u * s + v * c], hx = sx / 2, hz = sz / 2;
        const p = [at(-hx, -hz), at(hx, -hz), at(hx, hz), at(-hx, hz)];
        put(shape, [...p.map((q, k) => [...q, ...p[(k + 1) % 4]]), [...at(0, hz), ...at(0, hz + 0.16)]]);
        mesh.visible = CATALOG[it.type].kind === 'prop';
        // on the floor a patch round the prop, kept inside the room; on a piece, its whole top
        const b = host ? boxOf(host) : { x0: Math.max(0, x - 0.8), x1: Math.min(W, x + 0.8), z0: Math.max(0, z - 0.8), z1: Math.min(D, z + 0.8) };
        mesh.scale.set(b.x1 - b.x0, 1, b.z1 - b.z0); mesh.position.set((b.x0 + b.x1) / 2, h + 0.005, (b.z0 + b.z1) / 2);
        mesh.material.uniforms.at.value.set(x, z);
      },
      dispose() { for (const l of [axes, shape]) { l.geometry.dispose(); l.material.dispose(); } },
    };
  })();
  const edit = { on: false, held: null, ghost: null, snapshot: null, valid: false };
  const ownedLeft = () => {
    const left = { ...owned };
    for (const it of placed) left[it.type] = (left[it.type] || 0) - 1;
    for (const it of edit.held ? [edit.held, ...(edit.held.riders || [])] : []) left[it.type] -= 1;   // in the hand: not in the bag
    return left;
  };
  const report = () => onEdit?.({ on: edit.on, holding: edit.held?.type || null, fine: edit.held ? CATALOG[edit.held.type].kind === 'prop' : false,
    turns: edit.held ? !isWall(edit.held) : false, picked: view?.kind === 'piece' ? { type: view.item.type, on: ridersOf(view.item).length } : null,
    valid: edit.valid, left: ownedLeft() });
  // where the held piece would go for a floor point, and whether it may
  const isWall = it => CATALOG[it.type]?.kind === 'wall';
  // the 가벽 (if any) on the edge a piece of furniture backs onto: ry 0 backs onto -z, 1 onto -x, 2 onto +z, 3 onto +x
  function backWall(i, j, ry) {
    const [x, z, r] = [[(i + 0.5) * TILE, j * TILE, 0], [i * TILE, (j + 0.5) * TILE, 1], [(i + 0.5) * TILE, (j + 1) * TILE, 0], [(i + 1) * TILE, (j + 0.5) * TILE, 1]][ry];
    return placed.find(o => isWall(o) && (o.ry & 1) === r && Math.abs(o.x - x) < 0.01 && Math.abs(o.z - z) < 0.01) || null;
  }
  function snap(it, px, pz) {
    const [hx, hz] = half(it);
    if (isWall(it)) {
      // a 가벽 goes on the nearest line between two tiles: ry 0 along x (a line z = j), ry 1 along z (a line x = i)
      it.ry &= 1; it.rf = 0; it.gx = px; it.gz = pz;
      if (it.ry === 0) {
        it.x = (THREE.MathUtils.clamp(Math.floor(px / TILE), 0, w - 1) + 0.5) * TILE;
        it.z = THREE.MathUtils.clamp(Math.round(pz / TILE), 1, Math.max(1, d - 1)) * TILE;
        if (d < 2) return false;
      } else {
        it.x = THREE.MathUtils.clamp(Math.round(px / TILE), 1, Math.max(1, w - 1)) * TILE;
        it.z = (THREE.MathUtils.clamp(Math.floor(pz / TILE), 0, d - 1) + 0.5) * TILE;
        if (w < 2) return false;
      }
      return allowed(it);
    }
    if (CATALOG[it.type].kind === 'furniture') {
      const i = THREE.MathUtils.clamp(Math.floor(px / TILE), 0, w - 1), j = THREE.MathUtils.clamp(Math.floor(pz / TILE), 0, d - 1);
      const cx = (i + 0.5) * TILE, cz = (j + 0.5) * TILE;
      // backed onto a 가벽: off its face, as far as the tile allows a deep piece (the futon) to stay inside
      const deep = 2 * (it.ry & 1 ? hx : hz), gap = backWall(i, j, it.ry) ? Math.max(0.02, Math.min(PART_T / 2 + 0.02, TILE - deep - 0.004)) : 0.02;
      // its back to the tile's back edge: ry 0 backs onto -z, 1 onto -x, 2 onto +z, 3 onto +x
      it.x = cx + [0, -(TILE / 2 - hx - gap), 0, TILE / 2 - hx - gap][it.ry];
      it.z = cz + [-(TILE / 2 - hz - gap), 0, TILE / 2 - hz - gap, 0][it.ry];
    } else {
      // on the grid, inside the room or, over a piece with a flat top, inside that top
      const clamp = THREE.MathUtils.clamp, inner = (v, lo, hi, h) => hi - lo > h * 2 ? clamp(v, lo + h, hi - h) : (lo + hi) / 2;
      const set = host => {
        const b = host ? boxOf(host) : { x0: 0.01, x1: W - 0.01, z0: 0.01, z1: D - 0.01 };
        it.gx = clamp(Math.round(px / PROP_GRID) * PROP_GRID, b.x0, b.x1);   // the grid point it was aimed at: the next step starts here
        it.gz = clamp(Math.round(pz / PROP_GRID) * PROP_GRID, b.z0, b.z1);
        it.x = inner(it.gx, b.x0, b.x1, hx); it.z = inner(it.gz, b.z0, b.z1, hz);
      };
      const host = hostAt(px, pz); set(host);
      if (!host && hostOf(it)) set(hostOf(it));              // rounded over the edge of a chest: then it is on it
    }
    return allowed(it);
  }
  // furniture backed onto the edge a new 가벽 takes: it steps forward off the wall once the wall is down
  const backedOn = (fu, wl) => {
    if (CATALOG[fu.type].kind !== 'furniture') return false;
    const [i, j] = tileOf(fu), r = fu.ry;
    const [x, z, a] = [[(i + 0.5) * TILE, j * TILE, 0], [i * TILE, (j + 0.5) * TILE, 1], [(i + 0.5) * TILE, (j + 1) * TILE, 0], [(i + 1) * TILE, (j + 0.5) * TILE, 1]][r];
    return (wl.ry & 1) === a && Math.abs(wl.x - x) < 0.01 && Math.abs(wl.z - z) < 0.01;
  };
  function allowed(it) {
    const furn = CATALOG[it.type].kind === 'furniture', wall = isWall(it), b = boxOf(it, -0.005), host = hostOf(it);
    for (const o of placed) {
      if (o === it || o === host) continue;
      if (host && hostOf(o) !== host) continue;              // up on a piece only its neighbours up there are in the way
      const oFurn = CATALOG[o.type].kind === 'furniture', oWall = isWall(o);
      if (wall && oWall) {                                    // walls meet at their ends; only the same edge twice is refused
        if ((o.ry & 1) === (it.ry & 1) && Math.abs(o.x - it.x) < 0.01 && Math.abs(o.z - it.z) < 0.01) return false;
        continue;
      }
      if (wall && backedOn(o, it)) continue;
      if (furn && oFurn && sameTile(o, it)) return false;   // one piece of furniture to a tile; props may stand beside it
      if (hit(b, boxOf(o, -0.005))) return false;
    }
    return true;
  }
  async function makeGhost(it) {
    edit.ghost?.removeFromParent();
    const m = await modelOf(it.type), tops = await Promise.all((it.riders || []).map(r => modelOf(r.type)));
    if (!m || edit.held !== it) return;
    const g = m.clone();
    (it.riders || []).forEach((r, k) => {                    // what stands on it comes along
      if (!tops[k]) return;
      const c = carry(r, it.from, { x: 0, z: 0, ry: 0 }), o = tops[k].clone();
      o.position.set(c.x, CATALOG[it.type].top, c.z); o.rotation.y = angle(c); g.add(o);
    });
    g.traverse(o => {                                        // its own materials, so tinting it leaves the placed copies alone
      if (!o.isMesh) return;
      o.material = o.material.clone();
      o.material.transparent = true; o.material.opacity = 0.62; o.material.depthWrite = false;
      o.material.emissive = new THREE.Color(0x000000); o.castShadow = false;
    });
    edit.ghost = g; group.add(g); paintGhost();
  }
  function paintGhost() {
    const it = edit.held, g = edit.ghost; if (!it || !g) return;
    g.position.set(it.x, heightOf(it) + 0.01, it.z); g.rotation.y = angle(it);
    g.traverse(o => { if (o.isMesh) o.material.emissive.set(edit.valid ? 0x1f6f3a : 0x8a1c1c); });
    guide.show(it); report(); kick();
  }
  function hold(it) {
    edit.held = it;
    edit.valid = snap(it, it.x, it.z);
    makeGhost(it); report();
  }
  function dropGhost() { edit.ghost?.removeFromParent(); edit.ghost = null; edit.held = null; edit.valid = false; guide.hide(); }
  function floorAt(e) {
    const r = canvas.getBoundingClientRect();
    ndc.set((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.ray.intersectPlane(floorPlane, new THREE.Vector3());
  }
  function aimAt(e) {                                        // where the held piece should go: a prop over a chest means its top
    const p = floorAt(e);
    if (CATALOG[edit.held.type].kind !== 'prop') return p;
    const hosts = placed.filter(o => CATALOG[o.type].top && objs.get(o)), h = ray.intersectObjects(hosts.map(o => objs.get(o)), true)[0];
    if (!h) return p;
    const o = hosts.find(q => { let n = h.object; while (n && n !== objs.get(q)) n = n.parent; return !!n; }), b = boxOf(o);
    return { x: THREE.MathUtils.clamp(h.point.x, b.x0, b.x1), z: THREE.MathUtils.clamp(h.point.z, b.z0, b.z1) };
  }
  function pieceAt(e) {
    floorAt(e);                                              // sets the ray
    const hits = ray.intersectObjects([...objs.values()], true);
    for (const h of hits) { let o = h.object; while (o && !o.userData.item) o = o.parent; if (o) return o.userData.item; }
    return null;
  }
  let downAt = null;
  canvas.addEventListener('pointermove', e => {
    if (!edit.on || view || orbit || e.pointerType === 'touch') return;   // a held piece waits while the view turns
    if (!edit.held) { if (e.pointerType === 'mouse' && !e.buttons) canvas.style.cursor = pieceAt(e) ? 'pointer' : ''; return; }
    const p = aimAt(e); if (!p) return;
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
    if (!edit.on || view) return;
    if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 8) { downAt = null; return; }
    downAt = null;
    if (edit.held) {
      const p = aimAt(e); if (!p) return;
      edit.valid = snap(edit.held, p.x, p.z); paintGhost();
      if (e.pointerType !== 'touch') api.place();            // touch: the tap moves it, 놓기 puts it down
      return;
    }
    const it = pieceAt(e);                                   // a placed piece: up close, with 옮기기 and 회수
    if (it) api.peek(it);
  });
  // ---------------------------------------------------------------- 방 넓히기
  // the land each purchase adds lies flat beside the open edge: tiles in the brand colour with a dashed outline, fuller under the pointer
  const grow = { on: false, hover: null, strips: {} }, STRIP = { rest: 0x6b7ee8, on: 0x4c5fd7 };
  function makeStrip(dir) {
    const g = new THREE.Group(), n = dir === 'x' ? d : w, gap = 0.05;
    // the site's --brand; a shade lighter at rest so it reads on the dark backdrop too
    const fill = new THREE.MeshBasicMaterial({ color: STRIP.rest, transparent: true, opacity: 0.24, depthWrite: false, toneMapped: false });
    const edge = new THREE.LineDashedMaterial({ color: STRIP.rest, transparent: true, opacity: 0.85, dashSize: 0.12, gapSize: 0.08, toneMapped: false });
    const tileGeo = new THREE.PlaneGeometry(TILE - gap * 2, TILE - gap * 2).rotateX(-Math.PI / 2);
    for (let k = 0; k < n; k++) {
      const [i, j] = dir === 'x' ? [w, k] : [k, d];
      const m = new THREE.Mesh(tileGeo, fill); m.position.set((i + 0.5) * TILE, 0.003, (j + 0.5) * TILE); g.add(m);
      const x0 = i * TILE + gap, x1 = (i + 1) * TILE - gap, z0 = j * TILE + gap, z1 = (j + 1) * TILE - gap, y = 0.004;
      const pts = [x0, y, z0, x1, y, z0, x1, y, z0, x1, y, z1, x1, y, z1, x0, y, z1, x0, y, z1, x0, y, z0];
      const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
      const l = new THREE.LineSegments(lg, edge); l.computeLineDistances(); g.add(l);
    }
    g.userData = { fill, edge, tileGeo, lit: false, run: 0 };
    return g;
  }
  function paintStrips() {
    for (const [dir, g] of Object.entries(grow.strips)) {
      const on = grow.hover === dir, u = g.userData;
      if (u.lit === on) continue;
      u.lit = on;
      const run = ++u.run, o0 = u.fill.opacity, c0 = u.fill.color.clone(), c1 = new THREE.Color(on ? STRIP.on : STRIP.rest);
      u.edge.color.copy(c1); u.edge.opacity = on ? 1 : 0.85;
      tween(420, k => { if (u.run === run) { u.fill.opacity = o0 + ((on ? 0.56 : 0.24) - o0) * k; u.fill.color.lerpColors(c0, c1, k); } });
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
    const cam = new THREE.PerspectiveCamera(camera.fov, camera.aspect, 0.1, 240);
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
    const fill = g.userData.fill, wood = new THREE.Color(finishColor('floor', fin.floor, fin) || '#7b4b2d'), pale = fill.color.clone(), op0 = fill.opacity;
    grow.hover = null; g.userData.edge.opacity = 1; g.userData.run++;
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
    const every = Math.max(1, Math.ceil(tiles.length / 5));       // a long strip: hammers on every few tiles, not all of them
    const hammers = tiles.flatMap((c, ti) => {
      if (ti % every) return [];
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
          start: (ti / every) * 0.14 + rnd(0, 0.3), hits: 0, end: strikes * period };
      });
    });
    const allHits = hammers.reduce((a, m) => a + m.strikes, 0);
    const lastHit = Math.max(...hammers.map(m => m.start + m.end));
    const total = lastHit + 0.9;                           // let the dust thin before the room is swapped
    let t = 0, landed = 0, feed = 0;
    const per = Math.min(1, 5 / tiles.length);                   // the same dust overall past five tiles, spread along
    tiles.forEach(c => billow(c, Math.max(4, Math.round(16 * per))));
    await new Promise(res => {
      const f = dt => {
        t += dt;
        if (t < lastHit) { feed += dt * 38 * Math.min(tiles.length, 5); const k = Math.floor(feed); if (k) { feed -= k; for (let i = 0; i < k; i++) billow(tiles[(Math.random() * tiles.length) | 0], 1); } }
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
    else if ((e.code === 'KeyR' || e.code === 'KeyQ') && edit.held && !e.ctrlKey && !e.metaKey && !e.altKey) {   // R turns right, Q left; by key, so 한글 mode works too
      e.preventDefault(); const dir = e.code === 'KeyR' ? 1 : -1;
      if (e.shiftKey) api.turnFine(dir); else api.rotate(dir);
    }
    else if (edit.held && e.key.startsWith('Arrow') && !typing(e)) {   // keys move the held piece too
      e.preventDefault();
      const it = edit.held, st = CATALOG[it.type].kind === 'prop' ? PROP_GRID : TILE;
      // the view looks along the floor diagonal, so each arrow takes one floor axis: up/down along z, left/right along x
      // turned well round to the right, the axes on the screen have changed places
      const r = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0, d1 = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
      const ax = turned.yaw > YAW0 + 0.3 ? [d1, -r] : [r, d1];
      edit.valid = snap(it, (it.gx ?? it.x) + ax[0] * st, (it.gz ?? it.z) + ax[1] * st); paintGhost();
      const v = new THREE.Vector3(it.x, heightOf(it), it.z).project(camera);   // zoomed in: the view goes along with it
      if (Math.max(Math.abs(v.x), Math.abs(v.y)) > 0.55) { zoom.at.set(it.x, aim.y, it.z); drag = false; }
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
  // a placed piece from close by, standing in front of it at about eye level. In front may be a wall (a prop turned to
  // it): then from the nearest side with room to stand. Whatever else is in the way is out of sight meanwhile
  function peekPose(it, out) {
    const o = objs.get(it); if (!o) return false;
    group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(o);
    for (const r of ridersOf(it)) if (objs.get(r)) box.expandByObject(objs.get(r));
    const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), a = angle(it);
    const [sx, sz] = CATALOG[it.type].size, tan = Math.tan(THREE.MathUtils.degToRad(PEEK_FOV / 2));
    const want = Math.max((s.y / 2 + sz * 0.15) / (0.6 * tan), sx / 2 / (0.7 * tan * camera.aspect)) + sz / 2;
    const reach = dir => {                                   // how far back one can stand that way before a wall of the room
      const x = dir.x < -0.01 ? (c.x - 0.15) / -dir.x : Infinity, z = dir.z < -0.01 ? (c.z - 0.15) / -dir.z : Infinity;
      return Math.min(x, z);
    };
    let best = null, room = -1;
    for (const t of isWall(it) ? [0, Math.PI] : [0, 0.6, -0.6, 1.2, -1.2, Math.PI]) {
      const dir = new THREE.Vector3(Math.sin(a + t), 0, Math.cos(a + t)), free = Math.min(want, reach(dir));
      if (free > room + 0.05) { room = free; best = dir; }
      if (room >= want - 0.01) break;
    }
    out.pos.copy(c).addScaledVector(best, room); out.pos.y = Math.max(0.3, c.y + room * (isWall(it) ? 0.05 : 0.3));
    const look = c.clone(); look.y -= room * tan * 0.16;     // a little above the middle: the buttons sit below
    out.quat.setFromRotationMatrix(new THREE.Matrix4().lookAt(out.pos, look, new THREE.Vector3(0, 1, 0)));
    while (hidden.length) hidden.pop().visible = true;
    const mine = new Set([it, hostOf(it), ...ridersOf(it)]), others = [...objs].filter(([q]) => !mine.has(q));
    const sight = new THREE.Raycaster();
    for (const [u, v] of [[0, 0], [-0.4, 0.4], [0.4, 0.4], [-0.4, -0.35], [0.4, -0.35]]) {
      const way = c.clone().add(new THREE.Vector3(best.z * u * sx, v * s.y, -best.x * u * sx)).sub(out.pos);
      sight.far = Math.max(0.05, way.length() - sz / 2); sight.set(out.pos, way.normalize());
      for (const [, q] of others) if (q.visible && sight.intersectObject(q, true).length) { q.visible = false; hidden.push(q); }
    }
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
  let flights = 0;                                           // while the camera is on its way the zoom leaves it alone
  let flight = 0;                                            // the newest one steers; an older one still on its way lets go
  function flyTo(pos, quat, ms, done, fov = FOV) {
    const p0 = camera.position.clone(), q0 = camera.quaternion.clone(), f0 = camera.fov, my = ++flight;
    pos = pos.clone(); quat = quat.clone(); flights++;
    tween(ms, k => {
      if (my !== flight) return;
      camera.position.lerpVectors(p0, pos, k); camera.quaternion.slerpQuaternions(q0, quat, k);
      if (camera.fov !== fov) { camera.fov = f0 + (fov - f0) * k; camera.updateProjectionMatrix(); }
    }, () => { flights--; done?.(); });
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
      const px4 = ctx.getImageData(0, 0, px, px).data; let seen = false;   // the heart is not there until its pose: it keeps the icon
      for (let i = 3; i < px4.length && !seen; i += 4) seen = px4[i] > 8;
      if (seen) out[key] = g.toDataURL('image/png');
    }
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, size.x, size.y);
    parts.forEach((m, i) => { m.visible = was[i]; });
    keep.forEach(([o, v]) => { o.visible = v; });
    draw();
    return out;
  }

  const api = {
    refreshCards: () => paintCards(),
    level() { drag = false; turnTo(YAW0, TILT0); },          // back to the angle the room opens with
    setFinish,                                               // (kind 'wall' | 'floor', id from FINISH, { paint, paper, carpet, woods })
    finish: () => ({ ...fin }),
    finishSwatch: swatchOf,
    focus(it) {
      if (edit.on || view || !objs.get(it)) return;
      keys.clear(); stick.x = stick.y = 0;
      endEmote();
      if (walking && chibi) { walking = false; chibi.play('Idle', 0.2); }
      if (!focusPose(it, camTo)) return;
      view = { kind: 'stand', item: it };
      host.classList.add('focused');
      if (chibi) chibi.actor.visible = false;               // nothing between the eye and the stand
      flyTo(camTo.pos, camTo.quat, 820);
      onFocus?.({ card: it.card });
    },
    emote,
    dress() {                                                // 커마: up to the chibi's front
      if (edit.on || view || !chibi) return;
      endEmote();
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
    setLook(l) { look = l; if (chibi) { applyLook(chibi, l, kick); kick(); } },
    // the wardrobe's other parts, fetched when it opens (a part that fails just keeps its icon)
    loadParts: keys => chibi ? Promise.allSettled(keys.map(k => chibi.need(k))) : Promise.resolve([]),
    // pictures of the chibi's parts for the wardrobe grid: { key: [mesh keys] } -> { key: dataURL }, drawn from the front
    partThumbs(sets, px = 120) { if (!chibi) return {}; colourHairs(chibi); return shoot(sets, px); },
    spinBack() { if (chibi) { const a = chibi.actor, r0 = a.rotation.y; let t = facing - r0; t = Math.atan2(Math.sin(t), Math.cos(t)); tween(420, k => { a.rotation.y = r0 + t * k; }); } },
    unfocus() {
      if (!view) return;
      const was = view.kind;
      view = null; spin = null; canvas.style.cursor = '';
      host.classList.remove('focused', 'dressing');
      while (hidden.length) hidden.pop().visible = true;
      if (was === 'dress') {
        clearTimeout(waveT); chibi?.play('Idle', 0.3); api.spinBack();   // a turned-round chibi faces the camera again
        const back = homePose();
        flyTo(back.position, back.quaternion, 640);
        onDress?.(false);
        return;
      }
      const back = homePose();
      if (was === 'piece') report();
      flyTo(back.position, back.quaternion, 560, () => { if (chibi && !view) { chibi.actor.visible = true; kick(); } });
      if (was === 'stand') onFocus?.(null);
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
      endEmote();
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
    snapshot() { draw(); return canvas.toDataURL('image/png'); },   // the frame as it is now
    expandHover(dir) { if (grow.on && grow.hover !== dir) { grow.hover = dir; paintStrips(); } },
    endExpand() {
      if (!grow.on) return;
      grow.on = false; grow.hover = null; canvas.style.cursor = '';
      for (const g of Object.values(grow.strips)) {
        g.removeFromParent(); g.userData.tileGeo.dispose(); g.userData.fill.dispose(); g.userData.edge.dispose();
        g.traverse(o => { if (o.isLineSegments) o.geometry.dispose(); });
      }
      grow.strips = {}; grid.visible = false; host.classList.remove('expanding');
      const back = homePose();
      flyTo(back.position, back.quaternion, 560);
    },
    peek(it) {                                               // 배치모드: a placed piece up close
      if (!edit.on || edit.held || view || !peekPose(it, camTo)) return;
      view = { kind: 'piece', item: it }; canvas.style.cursor = '';
      if (chibi) chibi.actor.visible = false;
      flyTo(camTo.pos, camTo.quat, 720, null, PEEK_FOV);
      report();
    },
    pickUp() {                                               // the piece in view into the hand, and the camera back over the room
      if (view?.kind !== 'piece') return;
      const it = view.item, riders = ridersOf(it);
      if (CATALOG[it.type].kind === 'prop') { zoom.k = Math.max(zoom.k, 2.4); zoom.at.set(it.x, aim.y, it.z); }   // near enough for 5 cm steps
      api.unfocus();
      placed = placed.filter(o => o !== it && !riders.includes(o));
      hold({ ...it, from: it, riders });
      paintItems();
    },
    recall() {                                               // 회수: the piece in view, or in the hand, back into the inventory
      const it = view?.kind === 'piece' ? view.item : edit.held; if (!it) return null;
      const riders = it.riders || ridersOf(it), n = riders.length;
      if (edit.held) dropGhost();
      else { api.unfocus(); placed = placed.filter(o => o !== it && !riders.includes(o)); paintItems(); }
      report(); kick();
      return { type: it.type, on: n };
    },
    startEdit() {
      endEmote();
      if (grow.on) return;
      edit.on = true; edit.snapshot = placed.map(it => ({ ...it }));
      keys.clear(); stick.x = stick.y = 0; host.classList.add('editing'); grid.visible = true;
      report(); kick();
    },
    setOwned(next) { owned = { ...next }; report(); },      // after a purchase in placement mode
    take(type) {                                             // a piece out of the inventory
      if (!edit.on || !(ownedLeft()[type] > 0)) return;
      if (edit.held) api.cancelHold();
      const it = { type, x: zoom.at.x, z: zoom.at.z, ry: 0, rf: 0 };   // the middle of what is on screen
      hold(it);
    },
    rotate(dir = 1) {                                        // 1: to the right (clockwise from above), -1: to the left
      const it = edit.held; if (!it) return;
      it.ry = isWall(it) ? (it.ry & 1) ^ 1 : (it.ry - dir + 4) & 3;
      edit.valid = snap(it, it.gx ?? it.x, it.gz ?? it.z); paintGhost();
    },
    turnFine(dir = 1) {                                             // small props only: 15° at a time
      const it = edit.held; if (!it || CATALOG[it.type].kind !== 'prop') return;
      it.rf = (it.rf || 0) - dir * FINE;
      if (it.rf >= 90) { it.rf -= 90; it.ry = (it.ry + 1) & 3; }
      if (it.rf < 0) { it.rf += 90; it.ry = (it.ry + 3) & 3; }
      edit.valid = snap(it, it.gx ?? it.x, it.gz ?? it.z); paintGhost();
    },
    place() {
      const it = edit.held; if (!it || !edit.valid) return false;
      const { from, riders = [], ...clean } = it;
      dropGhost(); placed.push(clean, ...riders.map(r => carry(r, from, clean)));
      if (isWall(clean)) for (const o of placed.slice()) if (backedOn(o, clean)) {   // off the new wall's face, with what is on it
        const was = { ...o }, on = ridersOf(o); snap(o, o.x, o.z);
        for (const r of on) Object.assign(r, carry(r, was, o));
      }
      const shown = paintItems(); report();
      if (isWall(clean) && !from) shown.then(() => raise(clean));
      return true;
    },
    cancelHold() {                                           // a picked-up piece goes back where it was; a new one back in the bag
      const it = edit.held; if (!it) return;
      dropGhost();
      if (it.from) { placed.push(it.from, ...(it.riders || [])); paintItems(); }
      report(); kick();
    },
    layout: () => placed.map(({ type, x, z, ry, rf, card }) => ({ type, x: +x.toFixed(3), z: +z.toFixed(3), ry, rf: rf || 0,
      ...(type === 'stand_card' && card ? { card } : {}) })),
    endEdit(keep, saved) {                                   // keep: what the server saved; otherwise back to how it was
      if (view?.kind === 'piece') api.unfocus();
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
  function fitDistance(mx, my, pts = corners, at = aim, dir = VIEW) {   // back off along a direction until every corner sits inside
    probe.fov = camera.fov; probe.aspect = camera.aspect; probe.near = 0.1; probe.far = 240; probe.updateProjectionMatrix();
    let lo = 1, hi = 200;
    for (let k = 0; k < 28; k++) {
      const dist = (lo + hi) / 2;
      probe.position.copy(at).addScaledVector(dir, dist); probe.lookAt(at); probe.updateMatrixWorld();
      const ok = pts.every(p => { v.copy(p).project(probe); return Math.abs(v.x) < mx && Math.abs(v.y) < my; });
      if (ok) hi = dist; else lo = dist;
    }
    return hi;
  }
  // ---------------------------------------------------------------- zoom and pan: the wheel and a right-button drag, or two fingers
  // A zoom is how near the camera is (k: 1 = the whole room from this angle) and which spot it looks at (at).
  // The spot under the pointer stays under it. Walking while zoomed in brings the chibi back to the middle.
  let base = 20;                                             // the distance that shows the whole room, set in fit()
  const NEAREST = 5.5, FARTHEST = 0.7;
  const zoom = { k: 1, at: aim.clone(), nowK: 1, nowAt: aim.clone() };
  const zoomable = () => !view && !grow.on;
  // the angle: a drag with the wheel held down, or one finger. yaw and tilt are where it is going, now... where it is
  const turned = { yaw: YAW0, tilt: TILT0, nowYaw: YAW0, nowTilt: TILT0, off: false };
  const dirTo = new THREE.Vector3(), dirNow = new THREE.Vector3();
  const wholeRoom = dir => fitDistance(0.9, 0.74, corners, aim, dir);   // room above and below for the logo and the shop button
  let orbit = null;                                          // the hand turning the view: raw angles, past the limits too
  // past a limit the view gives a little, less and less, and goes back when let go
  const soft = (x, lo, hi) => { const c = THREE.MathUtils.clamp(x, lo, hi), o = Math.abs(x - c); return c + Math.sign(x - c) * 0.07 * (1 - Math.exp(-o / 0.3)); };
  function turnTo(yaw, tilt) {
    turned.yaw = yaw; turned.tilt = tilt;
    base = wholeRoom(dirOf(yaw, tilt, dirTo));
    const off = Math.abs(yaw - YAW0) > 0.03 || Math.abs(tilt - TILT0) > 0.03;
    if (off !== turned.off) { turned.off = off; onTurn?.(off); }
    kick();
  }
  function orbitStart(e) { orbit = { id: e.pointerId, x: e.clientX, y: e.clientY, yaw: turned.yaw, tilt: turned.tilt, s: e.pointerType === 'touch' ? 0.0065 : 0.005 }; }
  function orbitMove(e) {                                    // the room follows the hand
    orbit.yaw -= (e.clientX - orbit.x) * orbit.s; orbit.tilt += (e.clientY - orbit.y) * orbit.s;
    orbit.x = e.clientX; orbit.y = e.clientY; drag = true;
    turnTo(soft(orbit.yaw, YAW0 - YAW_SPAN, YAW0 + YAW_SPAN), soft(orbit.tilt, TILT_MIN, TILT_MAX));
  }
  function orbitEnd() {
    if (!orbit) return;
    orbit = null; drag = false; canvas.style.cursor = '';
    turnTo(THREE.MathUtils.clamp(turned.yaw, YAW0 - YAW_SPAN, YAW0 + YAW_SPAN), THREE.MathUtils.clamp(turned.tilt, TILT_MIN, TILT_MAX));
  }
  function holdZoom() {                                      // inside its limits: the middle of the screen never leaves the room
    zoom.k = THREE.MathUtils.clamp(zoom.k, FARTHEST, Math.max(1.5, base / NEAREST));
    zoom.at.x = THREE.MathUtils.clamp(zoom.at.x, 0, W);
    zoom.at.z = THREE.MathUtils.clamp(zoom.at.z, 0, D);
    zoom.at.y = aim.y;
  }
  function homePose() {                                      // where the camera rests outside the close-ups, at the zoom chosen
    holdZoom(); zoom.nowK = zoom.k; zoom.nowAt.copy(zoom.at); turned.nowYaw = turned.yaw; turned.nowTilt = turned.tilt;
    const c = new THREE.PerspectiveCamera(camera.fov, camera.aspect);
    c.position.copy(zoom.at).addScaledVector(dirOf(turned.yaw, turned.tilt, dirTo), base / zoom.k); c.lookAt(zoom.at);
    return c;
  }
  const zoomPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -aim.y);
  function spotAt(x, y) {                                    // the spot under a screen point once the zoom has settled
    const r = canvas.getBoundingClientRect();
    probe.fov = camera.fov; probe.aspect = camera.aspect; probe.near = 0.1; probe.far = 240; probe.updateProjectionMatrix();
    probe.position.copy(zoom.at).addScaledVector(dirOf(turned.yaw, turned.tilt, dirTo), base / zoom.k); probe.lookAt(zoom.at); probe.updateMatrixWorld();
    ndc.set((x - r.left) / r.width * 2 - 1, 1 - (y - r.top) / r.height * 2);
    ray.setFromCamera(ndc, probe);
    ray.ray.direction.y = Math.min(ray.ray.direction.y, -0.18);   // near eye level the top of the screen looks past the room
    return ray.ray.intersectPlane(zoomPlane, new THREE.Vector3());
  }
  function zoomBy(f, x, y, x1 = x, y1 = y) {                 // f times nearer; what was under (x, y) ends up under (x1, y1)
    const p = spotAt(x, y);
    zoom.k = THREE.MathUtils.clamp(zoom.k * f, FARTHEST, Math.max(1.5, base / NEAREST));
    const q = p && spotAt(x1, y1);
    if (q) zoom.at.add(p).sub(q);
    holdZoom(); kick();
  }
  let drag = false, pan = null;                              // drag: the view is held by a hand, so it keeps right up with it
  canvas.addEventListener('contextmenu', e => e.preventDefault());
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' || e.button !== 2) return;
    downAt = null;                                           // the right button never opens or picks up a piece
    if (!zoomable()) return;
    pan = { id: e.pointerId, x: e.clientX, y: e.clientY }; canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', e => {
    if (!pan || e.pointerId !== pan.id) return;
    if (!(e.buttons & 2) || !zoomable()) { panEnd(e); return; }
    drag = true; zoomBy(1, pan.x, pan.y, e.clientX, e.clientY);
    pan.x = e.clientX; pan.y = e.clientY; canvas.style.cursor = 'grabbing';
  });
  const panEnd = e => { if (pan && e.pointerId === pan.id) { pan = null; canvas.style.cursor = ''; } };
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(n, panEnd);
  canvas.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); });   // no page autoscroll on a wheel press
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType === 'touch' || e.button !== 1) return;
    downAt = null;
    if (!zoomable() || pan) return;
    orbitStart(e); canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing';
  });
  canvas.addEventListener('pointermove', e => {
    if (!orbit || e.pointerId !== orbit.id || e.pointerType === 'touch') return;
    if (!(e.buttons & 4) || !zoomable()) { orbitEnd(); return; }
    orbitMove(e); canvas.style.cursor = 'grabbing';
  });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture'])
    canvas.addEventListener(n, e => { if (orbit && e.pointerId === orbit.id && !(e.buttons & 4)) orbitEnd(); });
  canvas.addEventListener('wheel', e => {
    if (!zoomable()) return;
    e.preventDefault();
    const dy = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1) * (e.ctrlKey ? 6 : 1);   // ctrl: a trackpad pinch
    drag = false;
    zoomBy(Math.exp(-THREE.MathUtils.clamp(dy, -160, 160) * 0.0016), e.clientX, e.clientY);
    if (dy > 0 && zoom.k < 1.3) { zoom.at.lerp(aim, 0.3); holdZoom(); }   // on the way out the room settles back in the middle
  }, { passive: false });
  const fingers = new Map();
  let lone = null;                                           // where a single finger went down: from 8 px on it turns the view
  canvas.addEventListener('pointerdown', e => {
    if (e.pointerType !== 'touch') return;
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
    lone = fingers.size === 1 ? [e.pointerId, e.clientX, e.clientY] : null;
    if (fingers.size > 1) { downAt = null; orbitEnd(); }     // two fingers are never a tap, nor a turn
  });
  canvas.addEventListener('pointermove', e => {
    const was = fingers.get(e.pointerId); if (!was) return;
    const other = [...fingers].find(([id]) => id !== e.pointerId)?.[1], now = [e.clientX, e.clientY];
    fingers.set(e.pointerId, now);
    if (lone && lone[0] === e.pointerId && zoomable()) {
      if (orbit) orbitMove(e);
      else if (Math.hypot(now[0] - lone[1], now[1] - lone[2]) > 8) { downAt = null; orbitStart(e); }
      return;
    }
    if (!other || fingers.size !== 2 || !zoomable()) return;
    const gap = p => Math.max(24, Math.hypot(p[0] - other[0], p[1] - other[1])), mid = p => [(p[0] + other[0]) / 2, (p[1] + other[1]) / 2];
    drag = true; zoomBy(gap(now) / gap(was), ...mid(was), ...mid(now));
  });
  for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => {
    fingers.delete(e.pointerId);
    if (e.pointerType === 'touch') { lone = null; orbitEnd(); }
  });
  function zoomStep(dt) {                                    // ease the camera to the zoom chosen
    if (flights || !zoomable()) return;
    if (walking && chibi && !pan && fingers.size < 2) {      // zoomed in: after the chibi; the whole room in view: back to its middle
      const a = zoom.k > 1.02 ? chibi.actor.position : aim, m = 1 - Math.exp(-dt * 3.2);
      zoom.at.x += (a.x - zoom.at.x) * m; zoom.at.z += (a.z - zoom.at.z) * m; holdZoom();
    }
    const m = reduce.matches ? 1 : 1 - Math.exp(-dt * (drag ? 32 : 11));
    const turning = Math.abs(turned.nowYaw - turned.yaw) + Math.abs(turned.nowTilt - turned.tilt) > 1e-4;
    if (!turning && Math.abs(zoom.nowK - zoom.k) < 1e-4 && zoom.nowAt.distanceToSquared(zoom.at) < 1e-8) return;
    // nearness and spot move together, so the spot under the pointer holds still on the way too
    const d0 = 1 / zoom.nowK, d1 = 1 / zoom.k;
    zoom.nowK = 1 / (d0 + (d1 - d0) * m); zoom.nowAt.lerp(zoom.at, m);
    turned.nowYaw += (turned.yaw - turned.nowYaw) * m; turned.nowTilt += (turned.tilt - turned.nowTilt) * m;
    dirOf(turned.nowYaw, turned.nowTilt, dirNow);
    camera.position.copy(zoom.nowAt).addScaledVector(dirNow, (turning ? wholeRoom(dirNow) : base) / zoom.nowK); camera.lookAt(zoom.nowAt);
    if (!chibi) kick();
  }
  function fit() {
    const cw = host.clientWidth, ch = host.clientHeight;
    if (!cw || !ch) return;
    renderer.setSize(cw, ch, false);
    camera.aspect = cw / ch; camera.fov = FOV;
    camera.updateProjectionMatrix();
    base = wholeRoom(dirOf(turned.yaw, turned.tilt, dirTo));
    if (view?.kind === 'piece' && peekPose(view.item, camTo)) {
      flight++; camera.fov = PEEK_FOV; camera.updateProjectionMatrix(); camera.position.copy(camTo.pos); camera.quaternion.copy(camTo.quat);
    } else if (view && (view.kind === 'dress' ? dressPose(camTo) : focusPose(view.item, camTo))) { camera.position.copy(camTo.pos); camera.quaternion.copy(camTo.quat); }
    else if (grow.on) { growPose(camTo); camera.position.copy(camTo.pos); camera.quaternion.copy(camTo.quat); onExpand?.({ spots: growSpots() }); }
    else {
      const at = homePose(); camera.position.copy(at.position); camera.quaternion.copy(at.quaternion);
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
    zoomStep(dt);
    draw(dt);
    if ((chibi || tweens.length || ticks.size) && onScreen && !document.hidden && alive) kick(); else last = 0;
  }
  function kick() { if (!raf && alive) raf = requestAnimationFrame(frame); }
  const ro = new ResizeObserver(fit); ro.observe(host);
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) kick(); }); io.observe(host);
  document.addEventListener('visibilitychange', kick);

  function dispose() {
    alive = false;
    onTurn?.(false); onEmote?.(null);
    cancelAnimationFrame(raf);
    ro.disconnect(); io.disconnect();
    document.removeEventListener('visibilitychange', kick);
    removeEventListener('keydown', onKey); removeEventListener('keyup', onKey); removeEventListener('blur', clearKeys);
    removeEventListener('keydown', onEditKey);
    clearTimeout(waveT);
    cardGeo.dispose(); guide.dispose(); grid.geometry.dispose(); grid.material.dispose();
    const seen = new Set();
    scene.traverse(o => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      [].concat(o.material).forEach(m => { if (seen.has(m)) return; seen.add(m); m.map?.dispose(); m.dispose(); });
    });
    lens.dispose(); renderer.dispose(); pmrem.dispose();
    host.innerHTML = '';
  }

  fit();
  paintItems();
  setFinish('wall', finishInfo('wall', finish.wall) ? finish.wall : fin.wall, finish);   // the saved 벽지·바닥 and colours
  setFinish('floor', finishInfo('floor', finish.floor) ? finish.floor : fin.floor, finish);
  return api;
}
