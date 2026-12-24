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
// A placed item is { type, x, z, ry, rf } (ry = quarter turns; rf = a finer turn in degrees, 0-75 in 15s, small props only). Furniture moves on a 5 cm grid too, anywhere it touches no
// other piece, flush against a wall it comes near; small props snap to a 5 cm grid anywhere they touch nothing, on the floor or on a piece with a
// `top` (the drawer chest). Nothing extra is saved for that: a prop whose spot is inside such a piece stands on it (hostOf),
// and goes along when the piece is moved. A click on a placed piece picks it straight up (취소 puts it back). Models (made
// with GPT), each with its front toward +Z and its origin at the middle of its foot:
//   stand_card    acrylic card stand; 'Card_Mount' is where a card's bottom edge sits (+Y up the leaning card, +Z face)
//   futon         floor bedding: Mattress, Duvet, Pillow_L/R; 'Sleep_Spot', 'Use_Spot'
//   drawer_small  3-drawer chest: Body, Drawer_1..3 (slide out along +Z); 'Use_Spot', 'Top_Surface'
// A placed stand starts empty. Outside placement mode a click on a stand brings the camera up close to it (focus); from
// there the page lets the player put one of their game cards (game_cards.id, in item.card) in it.
// A click on a wardrobe piece (CATALOG use: 'wardrobe', the drawer chest for now) opens 커마: the chibi turns to the
// camera, the camera comes round to its front, and the page dresses it (chibi-look.js). Drag sideways to turn it.
import * as THREE from 'three';
import * as sfx from './room-sound.js?v=20261223d';
import { mistLens } from './room-mist.js?v=20261221d';
import { applyLook, blink, colourParts, facesReady, wornOf } from './chibi-look.js?v=20261222b';
import { FINISH, BASE_FINISH, BASE_TINT, BASE_WOODS, WOODS, PAINT_PRESETS, CARPET_PRESETS, isHex, finishInfo, finishTexture, finishSwatch, finishColor,
  woodTexture, woodSwatch } from './room-finish.js?v=20261221h';
export { FINISH, BASE_FINISH, BASE_TINT, WOODS, PAINT_PRESETS, CARPET_PRESETS };
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { windowSun } from './room-sun.js?v=20261224k';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const KIT = 'assets/3d/room_kit.glb?v=20261220a';
const PART_T = 0.08, PART_H = 2.2;                   // 가벽: 8 cm thick, as tall as the room's own walls (owner's call)
export const CATALOG = {
  stand_card:   { glb: 'assets/3d/stand_card.glb?v=20261220a',   name: '카드 거치대', kind: 'prop',      size: [0.24, 0.2], group: 'stand', price: 5000, slots: 1 },
  futon:        { glb: 'assets/3d/futon.glb?v=20261220a',        name: '이불',        kind: 'furniture', size: [1.1, 1.45], use: 'bed', at: 0.12, h: 0.25 },
  drawer_small: { glb: 'assets/3d/drawer_small.glb?v=20261220a', name: '작은 서랍장', kind: 'furniture', size: [0.6, 0.36], use: 'wardrobe', top: 0.72 },
  // 가벽: built here from the kit's own materials (no model file), so 벽지 and paint go onto it too. It stands on a line
  // between two tiles (never on the room's own walls or its open edges), ry 0 along x, 1 along z. Bought with gold
  // (supabase 016, the same price there).
  partition:    { build: 'partition', name: '가벽', kind: 'wall', size: [1.5, PART_T], price: 40000 },
};
// 가구 64종 (assets/3d/furniture, made with GPT): eight kinds in eight styles, '<kind>_<style>.glb', each with its front
// toward +Z and its origin at the middle of its foot; its picture for the tray is thumbs/<id>.webp beside it. Sizes are
// the set's own inventory.csv: width, depth, height, and the seat / mattress / top height (at). How each kind is used:
//   bed      furniture, a click lies the chibi down on it          seat   a click sits it down (sofas are furniture,
//   table    furniture with a top for props                                 chairs and cushions stand like props)
//   storage  furniture with a top, a click opens 커마 (wardrobe)    shelf  furniture with a top
//   light    a prop, a click turns it on and off (floor lamps stay on the floor)
//   textile  rugs lie under anything, the chibi walks over them; cushions are seats on the floor
//   prop     small things, on the floor or on a top
// Prices per kind (G), the same as supabase/020_game_room_furniture.sql's game_room_item_price.
export const STYLES = { medieval: '중세', gothic: '고딕', rococo: '로코코', modern: '모던', nordic: '북유럽', midcentury: '미드센추리', industrial: '인더스트리얼', korean: '자개' };
export const SHOP = [                                // the tray's tabs, in this order (거치대: a price of its own per piece)
  { id: 'stand', name: '거치대', icon: 'ph-cards' },
  { id: 'bed', name: '침대', icon: 'ph-bed', price: 60000 }, { id: 'seat', name: '의자', icon: 'ph-armchair', price: 40000 },
  { id: 'table', name: '테이블', icon: 'ph-desk', price: 35000 }, { id: 'storage', name: '수납장', icon: 'ph-lockers', price: 45000 },
  { id: 'shelf', name: '책장', icon: 'ph-books', price: 45000 }, { id: 'light', name: '조명', icon: 'ph-lamp', price: 25000 },
  { id: 'textile', name: '러그', icon: 'ph-rectangle', price: 20000 }, { id: 'prop', name: '소품', icon: 'ph-plant', price: 12000 },
  { id: 'window', name: '창문', icon: 'ph-grid-four', price: 30000 },
];
{
  // [name, width, depth, height, at] in the order of STYLES
  const T = {
    bed: [['중세 원목 침대', 1.1, 1.45, 0.98, 0.3], ['고딕 벨벳 침대', 1.1, 1.45, 1.3, 0.3], ['로코코 침대', 1.1, 1.45, 1.04, 0.3], ['모던 침대', 1.1, 1.45, 0.85, 0.3],
      ['북유럽 침대', 1.1, 1.45, 0.87, 0.3], ['미드센추리 침대', 1.1, 1.45, 0.78, 0.3], ['인더스트리얼 침대', 1.1, 1.45, 0.89, 0.3], ['자개 침대', 1.1, 1.45, 0.83, 0.3]],
    seat: [['중세 원목 의자', 0.45, 0.45, 0.81, 0.28], ['고딕 벨벳 소파', 1.3, 0.65, 1.17, 0.28], ['로코코 의자', 0.45, 0.45, 0.78, 0.28], ['모던 소파', 1.3, 0.65, 0.62, 0.28],
      ['북유럽 안락의자', 0.45, 0.45, 0.66, 0.28], ['미드센추리 소파', 1.3, 0.65, 0.65, 0.28], ['인더스트리얼 가죽 의자', 0.45, 0.45, 0.62, 0.28], ['자개 평상 소파', 1.3, 0.65, 0.63, 0.28]],
    table: [['중세 원목 테이블', 1, 0.6, 0.5, 0.5], ['고딕 책상', 1, 0.6, 0.5, 0.4043], ['로코코 티테이블', 1, 0.6, 0.5, 0.5], ['모던 책상', 1, 0.6, 0.5, 0.5],
      ['북유럽 타원 테이블', 1, 0.6, 0.5, 0.5], ['미드센추리 책상', 1, 0.6, 0.5, 0.5], ['인더스트리얼 책상', 1, 0.6, 0.5, 0.5], ['자개 소반 테이블', 1, 0.6, 0.5, 0.5]],
    storage: [['중세 수납장', 0.77, 0.36, 0.88], ['고딕 옷장', 0.9, 0.45, 1.5], ['로코코 서랍장', 0.6, 0.36, 0.72], ['모던 옷장', 0.9, 0.45, 1.5],
      ['북유럽 서랍장', 0.6, 0.36, 0.72], ['미드센추리 수납장', 0.96, 0.36, 0.7], ['인더스트리얼 서랍장', 0.6, 0.36, 0.72], ['자개 이층장', 0.75, 0.36, 0.93]],
    shelf: [['중세 책장', 0.9, 0.35, 1.5], ['고딕 책장', 0.9, 0.35, 1.5], ['로코코 진열장', 0.9, 0.35, 1.5], ['모던 유리 진열장', 0.9, 0.35, 1.5],
      ['북유럽 책장', 0.9, 0.35, 1.5], ['미드센추리 진열장', 0.9, 0.35, 1.5], ['인더스트리얼 책장', 0.9, 0.35, 1.5], ['자개 진열장', 0.9, 0.35, 1.5]],
    light: [['중세 랜턴', 0.22, 0.22, 0.39], ['고딕 촛대', 0.37, 0.24, 0.69], ['로코코 촛대', 0.16, 0.16, 0.35], ['모던 플로어 스탠드', 0.53, 0.33, 1.3],
      ['북유럽 플로어 스탠드', 0.52, 0.52, 1.3], ['미드센추리 버섯 램프', 0.27, 0.27, 0.35], ['인더스트리얼 데스크 램프', 0.24, 0.11, 0.35], ['한지 등', 0.23, 0.23, 0.43]],
    textile: [['중세 러그', 1.4, 1.4, 0.015], ['고딕 방석', 0.35, 0.35, 0.118, 0.118], ['로코코 러그', 1.4, 1.4, 0.015], ['모던 방석', 0.35, 0.35, 0.118, 0.118],
      ['북유럽 원형 러그', 1.4, 1.4, 0.015], ['미드센추리 호박 방석', 0.35, 0.35, 0.118, 0.118], ['인더스트리얼 가죽 러그', 1.4, 1.4, 0.015], ['학 자수 방석', 0.35, 0.35, 0.118, 0.118]],
    prop: [['중세 화분', 0.27, 0.27, 0.28], ['고딕 탁상시계', 0.2, 0.09, 0.3], ['로코코 꽃병', 0.23, 0.17, 0.3], ['탁상 액자', 0.19, 0.11, 0.25],
      ['곰 인형', 0.18, 0.16, 0.27], ['미드센추리 탁상시계', 0.19, 0.08, 0.16], ['인더스트리얼 다육 화분', 0.19, 0.19, 0.22], ['학 무늬 화병', 0.18, 0.18, 0.26]],
  };
  const price = Object.fromEntries(SHOP.map(s => [s.id, s.price]));
  for (const [group, rows] of Object.entries(T)) Object.keys(STYLES).forEach((style, k) => {
    const [name, sx, sz, h, at] = rows[k], id = `${group}_${style}`, f = 'assets/3d/furniture/';
    const c = { glb: `${f}${id}.glb?v=20261222a`, pic: `${f}thumbs/${id}.webp?v=20261222a`, name, group, style, size: [sx, sz], h, price: price[group] };
    if (group === 'bed') Object.assign(c, { kind: 'furniture', use: 'bed', at });
    else if (group === 'seat') Object.assign(c, sx > 1 ? { kind: 'furniture' } : { kind: 'prop', floor: true }, { use: 'seat', at });
    else if (group === 'table') Object.assign(c, { kind: 'furniture', top: at });
    else if (group === 'storage') Object.assign(c, { kind: 'furniture', top: h, use: 'wardrobe' });
    else if (group === 'shelf') Object.assign(c, { kind: 'furniture', top: h });
    else if (group === 'light') Object.assign(c, { kind: 'prop', use: 'light' }, h > 1 ? { floor: true } : {});
    else if (group === 'textile') Object.assign(c, at ? { kind: 'prop', floor: true, use: 'seat', at } : { kind: 'rug' });
    else Object.assign(c, { kind: 'prop' });
    CATALOG[id] = c;
  });
  // 거치대 (2026-12-23): card stands with several places, Card_Mount_01.. in the model from the top left. Each place holds one
  // game card (item.cards, by place). The small ones stand on the floor or on a top like the one-card stand; the 대형 ones are
  // furniture: on the floor only, nothing on them. eye: how steeply one looks down on it (its rows hide each other).
  // Prices (G) are the same as in supabase/024_game_room_stands.sql.
  // [name, width, depth, height, places, price, more]
  const STANDS = {
    acrylic3: ['3구 아크릴 거치대', 0.95, 0.3, 0.5, 3, 15000], case9: ['9칸 거치대', 0.9, 0.25, 1.3, 9, 35000],
    step6: ['계단식 대형 거치대', 1.15, 1.2, 1.5, 24, 45000, { kind: 'furniture', eye: 0.82 }], tall: ['세로형 대형 거치대', 0.9, 0.45, 1.8, 12, 60000, { kind: 'furniture' }],
    double: ['2단 대형 거치대', 1.4, 0.77, 2, 25, 80000, { kind: 'furniture' }],
  };
  for (const [k, [name, sx, sz, h, slots, cost, more]] of Object.entries(STANDS)) {
    const id = `stand_${k}`, f = 'assets/3d/furniture/';
    CATALOG[id] = { glb: `${f}${id}.glb?v=20261223b`, pic: `${f}thumbs/${id}.webp?v=20261223b`, name, group: 'stand', size: [sx, sz], h, slots, price: cost, kind: 'prop', ...more };
  }
  // 창문 11종 (made in Blender, 2026-12-23): they hang on the room's own two walls (never on a 가벽), each at its own
  // height (sill). Origin: the middle of the foot, on the wall; front +Z. A click opens and shuts them: Door_L and Door_R
  // swing on their hinges, Slide slides, Pivot turns on its middle (its back half goes through the wall). The box one is fixed.
  // [name, width, depth, height, sill, how far it opens: radians, or metres for a slide]
  const WIN = {
    medieval: ['중세 격자창', 1.18, 0.13, 1.41, 0.46, 1.3], gothic: ['고딕 스테인드글라스 창', 1.2, 0.14, 1.67, 0.36, 1.3], rococo: ['로코코 금장식 창', 1.29, 0.17, 1.75, 0.42, 1.3],
    modern: ['모던 여닫이창', 1.06, 0.16, 1.36, 0.4, 1.3], nordic: ['북유럽 원목 창', 1.12, 0.14, 1.33, 0.44, 1.3], midcentury: ['미드센추리 컬러 창', 1.18, 0.16, 1.4, 0.4, 1.3],
    industrial: ['인더스트리얼 철제 창', 1.22, 0.24, 1.38, 0.4, 1.3], korean: ['자개 한지 창', 1.19, 0.11, 1.47, 0.34, 1.3], slim: ['슬림 미닫이창', 1.19, 0.12, 1.57, 0.29, 0.5],
    box: ['원목 돌출창', 1.18, 0.28, 1.31, 0.37, 0], pivot: ['골유리 회전창', 0.93, 0.07, 1.62, 0.3, 0.8],
  };
  for (const [style, [name, sx, sz, h, sill, open]] of Object.entries(WIN)) {
    const id = `window_${style}`, f = 'assets/3d/furniture/';
    CATALOG[id] = { glb: `${f}${id}.glb?v=20261223a`, pic: `${f}thumbs/${id}.webp?v=20261223a`, name, group: 'window', style, size: [sx, sz], h, sill,
      price: price.window, kind: 'window', ...(open ? { use: 'window', open } : {}) };
  }
}
// what the shop sells for the room, by type (016's game_room_item_price)
export const ITEM_PRICE = Object.fromEntries(Object.entries(CATALOG).filter(([, c]) => c.price).map(([t, c]) => [t, c.price]));
// what a new account owns (the same list as game_rooms.owned's default in 012), all of it in the inventory
export const START_OWNED = { stand_card: 4, futon: 1, drawer_small: 1 };
const PROP_GRID = 0.05, FINE = 15;
const loose = t => ['prop', 'rug'].includes(CATALOG[t]?.kind);   // off the tile grid: 5 cm steps, 15° turns                  // props: a 5 cm grid and 15° turns (Shift+R, Shift+Q)
const FOV = 26, PEEK_FOV = 46;                      // the room from above, and a placed piece seen from close by at eye level
const CARD = { w: 0.25, h: 0.35 };               // a card in the room (about 4x real size, so it reads beside the chibi)
const CHIBI = 'assets/3d/chibi/', CHIBI_V = '?v=20261222b', CHIBI_JS = '?v=20261222f';   // the models; the loader
const TILE = 1.5, WALL_H = 2.2, WALL_T = 0.12, BASE = 0.15;
// looking down on the room from its open front-right corner, like a miniature on a table
const VIEW = new THREE.Vector3(1, 0.92, 1).normalize();
// the angle can be turned from there by hand: round to either side as far as the two walls stay behind the room, and from
// about eye level to nearly overhead
const YAW0 = Math.atan2(VIEW.x, VIEW.z), TILT0 = Math.asin(VIEW.y), YAW_SPAN = 0.7, TILT_MIN = 0.175, TILT_MAX = 1.25;
const dirOf = (yaw, tilt, out = new THREE.Vector3()) => out.set(Math.sin(yaw) * Math.cos(tilt), Math.sin(tilt), Math.cos(yaw) * Math.cos(tilt));
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const Y90 = Math.PI / 2;
const WALK = { rate: 2.99, speed: 0.28 * 2.99 };   // Walk_InPlace covers 0.28 m a cycle: speed follows the rate, no foot slide
// Shift held runs (keyboard only for now): Run_InPlace at its own pace, speed from Run_Forward's own stride
const RUN = { rate: 1.82, speed: WALK.speed * 2.5 };   // rate 1.82: the same steps a second as the walk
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
function partitionModel(kit, wallMat, edgeMat) {
  const mat = n => { let m = null; kit.traverse(o => { if (!m && o.isMesh && o.material.name === n) m = o.material; }); return m; };
  let edge = mat('M_Edge') || new THREE.MeshStandardMaterial({ color: 0xc9a173, roughness: 0.6 });
  const paper = wallMat || mat('M_Wallpaper') || edge;
  if (edgeMat) edge = edgeMat;
  // the kit's meshes carry vertex colours (COLOR_0) and its materials read them: give ours the kit's own average tint
  const tint = new Map();
  kit.traverse(o => {
    if (!o.isMesh || tint.has(o.material) || !o.geometry.attributes.color) return;
    const c = o.geometry.attributes.color, sum = [0, 0, 0];
    for (let k = 0; k < c.count; k++) { sum[0] += c.getX(k); sum[1] += c.getY(k); sum[2] += c.getZ(k); }
    tint.set(o.material, sum.map(v => v / c.count)); tint.set(o.material.name, tint.get(o.material));
  });
  const g = new THREE.Group(), L = TILE - PART_T, add = (geo, m, x, y, z) => {
    if (m.vertexColors) {
      const [r, gg, b] = tint.get(m) || tint.get(m.name) || [1, 1, 1], n = geo.attributes.position.count, arr = new Float32Array(n * 3);
      for (let k = 0; k < n; k++) arr.set([r, gg, b], k * 3);
      geo.setAttribute('color', new THREE.BufferAttribute(arr, 3));
    }
    const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o;
  };
  // the wood core: only its top and ends show (the paper covers its two faces), so those two are not drawn: a fading
  // 가벽 then shows the room through its rim, not the wood behind the paper. BoxGeometry groups: px nx py ny pz nz
  const core = new THREE.BoxGeometry(L, PART_H, PART_T);
  const pz = core.groups[4]; core.setDrawRange(0, pz.start);
  add(core, edge, 0, PART_H / 2, 0);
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

// day and night (owner 2026-12-23): every time the chibi falls asleep the one turns into the other. Kept here, not in the room, so it
// lasts when the room is built again (넓히기, back from a shop); a reload starts with day
const sky = { to: 0, at: 0 };
// the LED lines in the big cases, measured off the models: one rectangle a panel, [centre y, z, half width, half height, leaning back]
const LED = { stand_tall: [[0.979, 0.066, 0.4025, 0.7815, 0]], stand_double: [[1.41, -0.25, 0.665, 0.563, 0], [0.4413, 0.1435, 0.665, 0.371, Math.PI / 6]] };
export async function mount(host, { size = [2, 2], items = [], owned = START_OWNED, cardImage = () => null, onEdit, onFocus,
  look = null, onDress, dressInset = () => ({ right: 0, bottom: 0, top: 0 }), onExpand, onTurn, onEmote, finish = {}, progress = () => {}, hold = false } = {}) {
  // progress(0..1): the kit, the chibi and every kind of furniture as they come in. hold: a loading lies over the room, so the
  // chibi keeps its hello until arrive() (see ready, below)
  const part = { kit: 0, chibi: 0, items: 0 }, tell = (k, v) => { part[k] = Math.max(part[k], v); progress(part.kit * 0.25 + part.chibi * 0.35 + part.items * 0.4); };
  const late = ms => new Promise(res => setTimeout(() => res(null), ms));
  const chibiP = Promise.race([
    import(`./${CHIBI}Chibi.mjs${CHIBI_JS}`).then(m => m.loadChibi(CHIBI, undefined, CHIBI_V, wornOf(look)))
      .then(c => facesReady(c).then(() => c)), late(20000),
  ]).catch(err => { console.warn('chibi', err); return null; });
  // no kit (or no kit within 12 s), no room: mount throws and game.html says so (the shops stay reachable)
  const kit = (await Promise.race([new GLTFLoader().loadAsync(KIT),
    late(12000).then(() => { throw new Error('room kit: timed out'); })])).scene;
  tell('kit', 1);

  host.innerHTML = '<canvas class="r3-canvas" aria-hidden="true"></canvas><div class="r3-stick" aria-hidden="true"><i></i></div>';
  const canvas = host.querySelector('canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.localClippingEnabled = true;                      // the pivot window's glass is cut at the wall (dressWindow)
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  const hemi = new THREE.HemisphereLight(0xfff3e2, 0xcbbfae, 0.6); scene.add(hemi);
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
    placeCut(dt); nightfall(dt); shine(dt); renderer.render(scene, camera); lens.apply(mist, edgeBlur, eye);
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
  // ---------------------------------------------------------------- seeing the chibi through a 가벽
  // A 가벽 standing between the camera and the chibi drops its fragments inside a circle round the chibi: clear in the
  // middle, then a grain dissolve that thins out towards the rim, so the hole has a soft edge and no outline. Only the
  // walls that really hide it open (a ray test each frame, below), and only above the floor.
  // The rim fades by alpha (the 가벽 alone are drawn see-through), with a faint grain through it; fragments only drop
  // inside the box of a hiding 가벽 (uOcc) and off the room's walls (x, z > 0).
  const OCC = 4;                                              // at most this many 가벽 open at once
  const cutU = { uCut: { value: new THREE.Vector3() }, uGrain: { value: 1 }, uOcc: { value: Array.from({ length: OCC }, () => new THREE.Vector4()) } };
  // the 가벽 get their own copies of the kit's wallpaper and edge, drawn see-through, so only they fade (the room's walls
  // stay plain opaque); syncPaper keeps the copy on the chosen 벽지·페인트
  let kitEdge = null; kit.traverse(o => { if (!kitEdge && o.isMesh && o.material.name === 'M_Edge') kitEdge = o.material; });
  const partMats = { paper: mats.wall?.clone(), edge: kitEdge?.clone() };
  const hookCut = m => {
    m.transparent = true;                                     // alpha is 1 everywhere but the rim, so nothing else changes
    m.customProgramCacheKey = () => 'wall-cut';
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, cutU);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vCutW;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvCutW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
uniform vec3 uCut; uniform float uGrain; uniform vec4 uOcc[${OCC}]; varying vec3 vCutW;`)
        .replace('void main() {', 'void main() {\n  float cutKeep = 1.0;')
        .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
if (uCut.z > 0.0 && vCutW.y > 0.02 && vCutW.x > 0.012 && vCutW.z > 0.012) {   // never the room's own walls (inner faces at x 0 / z 0)
  float front = 0.0;                                                     // this bit of wall is one of the 가벽 standing between camera and chibi
  for (int i = 0; i < ${OCC}; i++) {
    vec4 o = uOcc[i]; vec2 d = vCutW.xz - o.xy;
    vec2 la = o.z > 0.5 ? d.yx : d;                                       // (along, across) the wall
    if (o.w > 0.0 && abs(la.x) < 0.8 && abs(la.y) < 0.07) front = max(front, o.w);
  }
  if (front > 0.0) {
    vec2 q = gl_FragCoord.xy - uCut.xy; if (q.y > 0.0) q.y /= 1.3;          // a little taller above the middle
    float r = length(q) / uCut.z;
    float e = smoothstep(0.34, 1.0, r);
    cutKeep = mix(1.0, e * e * (3.0 - 2.0 * e), front);                  // 0: gone, 1: solid; a long, feathered rim
    float band = cutKeep * (1.0 - cutKeep) * 4.0;                          // 1 halfway through the rim, 0 at both ends
    vec2 cell = floor(gl_FragCoord.xy / uGrain);
    float n = fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
    cutKeep = clamp(cutKeep + (n - 0.5) * 0.22 * band, 0.0, 1.0);         // a faint grain through the fade
    if (cutKeep < 0.004) discard;                                          // no depth left behind where it is gone
  }
}`).replace('#include <opaque_fragment>', 'diffuseColor.a *= cutKeep;\n#include <opaque_fragment>');
    };
    m.needsUpdate = true;
  };
  Object.values(partMats).forEach(m => m && hookCut(m));
  function syncPaper() {                                      // after a 벽지 change: the 가벽's copy follows, keeping its fade
    const p = partMats.paper; if (!p || !mats.wall) return;
    const ob = p.onBeforeCompile, key = p.customProgramCacheKey;
    p.copy(mats.wall); p.onBeforeCompile = ob; p.customProgramCacheKey = key; p.transparent = true; p.needsUpdate = true;
  }
  const cutC = new THREE.Vector3(), cutQ = new THREE.Vector3(), cutUp = new THREE.Vector3(), cutBuf = new THREE.Vector2();
  const occAmt = new Map(), occRay = new THREE.Ray(), occBox = new THREE.Box3(), occP = new THREE.Vector3(), occHit = new THREE.Vector3();
  function placeCut(dt) {                                     // the circle on screen, in drawing-buffer pixels, round the chibi's middle
    try { cutAt(dt); } catch { cutU.uCut.value.z = 0; }      // a frame drawn before the chibi's state exists: no cut
  }
  // which 가벽 hide the chibi: a ray from the camera to its head, chest or feet that meets the wall before reaching it.
  // Each wall's opening eases in and out (about 0.2 s), at once with reduced motion
  function occluding(a, it) {
    const along = Math.abs(Math.sin(angle(it))) > 0.5, h = TILE / 2, t = PART_T / 2 + 0.01;
    occBox.min.set(it.x - (along ? t : h), 0, it.z - (along ? h : t)); occBox.max.set(it.x + (along ? t : h), PART_H, it.z + (along ? h : t));
    for (const y of [0.15, 0.55, 0.95]) {
      a.getWorldPosition(occP); occP.y += y;
      occRay.origin.copy(camera.position); occRay.direction.copy(occP).sub(camera.position);
      const far = occRay.direction.length(); occRay.direction.divideScalar(far);
      if (occRay.intersectBox(occBox, occHit) && occHit.distanceTo(camera.position) < far - 0.05) return true;
    }
    return false;
  }
  function cutAt(dt = 0) {
    const a = chibi?.actor, on = a && a.visible && view?.kind !== 'dress';
    const walls = placed.filter(isWall), k = reduce.matches || !dt ? 1 : Math.min(1, dt * 9);
    for (const it of [...occAmt.keys()]) if (!walls.includes(it)) occAmt.delete(it);
    for (const it of walls) { const v = occAmt.get(it) || 0, to = on && occluding(a, it) ? 1 : 0; occAmt.set(it, v + (to - v) * k < 0.01 && to === 0 ? 0 : v + (to - v) * k); }
    const list = walls.filter(it => occAmt.get(it) > 0).sort((p, q) => occAmt.get(q) - occAmt.get(p)).slice(0, OCC);
    cutU.uOcc.value.forEach((o, i) => { const it = list[i]; if (it) o.set(it.x, it.z, Math.abs(Math.sin(angle(it))) > 0.5 ? 1 : 0, occAmt.get(it)); else o.set(0, 0, 0, 0); });
    if (!on || !list.length) { cutU.uCut.value.z = 0; return; }
    renderer.getDrawingBufferSize(cutBuf);
    a.getWorldPosition(cutC); cutC.y += (rest?.asleep ? 0.3 : 0.55);
    cutUp.set(0, 1, 0).applyQuaternion(camera.quaternion);
    cutQ.copy(cutC).addScaledVector(cutUp, 0.95).project(camera);
    const c = cutC.clone().project(camera);
    const px = v => [(v.x + 1) / 2 * cutBuf.x, (v.y + 1) / 2 * cutBuf.y];
    const [cx, cy] = px(c), [qx, qy] = px(cutQ);
    cutU.uCut.value.set(cx, cy, Math.hypot(qx - cx, qy - cy));
    cutU.uGrain.value = Math.max(1, renderer.getPixelRatio());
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
    if (kind === 'wall') syncPaper();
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
    if (CATALOG[type].build === 'partition') { if (!models.has(type)) models.set(type, Promise.resolve(partitionModel(kit, partMats.paper, partMats.edge))); return models.get(type); }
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
  const isWin = it => CATALOG[it.type]?.kind === 'window';
  const boxOf = (it, pad = 0) => {
    const [hx, hz] = half(it);
    if (isWin(it)) {                                         // from the wall outwards
      const x = it.x + Math.sin(angle(it)) * CATALOG[it.type].size[1] / 2, z = it.z + Math.cos(angle(it)) * CATALOG[it.type].size[1] / 2;
      return { x0: x - hx - pad, x1: x + hx + pad, z0: z - hz - pad, z1: z + hz + pad };
    }
    return { x0: it.x - hx - pad, x1: it.x + hx + pad, z0: it.z - hz - pad, z1: it.z + hz + pad };
  };
  const hit = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.z0 < b.z1 && b.z0 < a.z1;

  // the piece a prop stands on: one with a flat top whose box holds the spot (null: the floor)
  const hostAt = (x, z) => placed.find(o => {
    if (!CATALOG[o.type].top) return false;
    const b = boxOf(o, 0.001); return x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1;
  }) || null;
  const hostOf = it => CATALOG[it.type].kind === 'prop' && !CATALOG[it.type].floor ? hostAt(it.x, it.z) : null;   // chairs, floor lamps: never up on a top
  const heightOf = it => {
    if (isWin(it)) return CATALOG[it.type].sill;
    const h = hostOf(it); return h ? CATALOG[h.type].top : 0;
  };
  // from the floor up: how low and how high a piece reaches (a low chest and a window over it are not in each other's way)
  const spanOf = it => { const c = CATALOG[it.type], y = heightOf(it); return [y, c.build ? PART_H : y + (c.h ?? c.top ?? 0.35)]; };
  const level = (a, b) => { const [a0, a1] = spanOf(a), [b0, b1] = spanOf(b); return a0 < b1 - 0.005 && b0 < a1 - 0.005; };
  const ridersOf = o => CATALOG[o.type].top ? placed.filter(p => p !== o && hostOf(p) === o) : [];
  // where a prop on top goes when its piece has moved or turned: the same spot on the top
  function carry(r, from, to) {
    const a = angle(from), b = angle(to), dx = r.x - from.x, dz = r.z - from.z;
    const lx = dx * Math.cos(a) - dz * Math.sin(a), lz = dx * Math.sin(a) + dz * Math.cos(a);
    return { ...r, x: to.x + lx * Math.cos(b) + lz * Math.sin(b), z: to.z - lx * Math.sin(b) + lz * Math.cos(b), ry: (r.ry + to.ry - from.ry + 4) & 3 };
  }

  // a window saved anywhere but on the room's two walls stays in the bag
  const onWall = it => Math.abs((it.ry & 1) ? +it.x : +it.z) < 0.01;
  // the cards in a stand: item.card in the one-card stand, item.cards (one entry a place, null: empty) in the others.
  // The list is never changed in place: copies of an item (the edit snapshot, a held piece) share it
  const slotsOf = it => CATALOG[it.type].slots || 0;
  const cardsIn = it => { const n = slotsOf(it), ok = c => typeof c === 'string' && c ? c : null;
    return n > 1 ? { cards: Array.from({ length: n }, (_, k) => ok(it.cards?.[k])) } : { card: n ? ok(it.card) : null }; };
  const cardAt = (it, k) => slotsOf(it) > 1 ? it.cards?.[k] : it.card;
  const mountsOf = o => o.userData.mounts ??= (() => { const l = []; o.traverse(q => { if (/^Card_Mount/.test(q.name)) l.push(q); }); return l.sort((a, b) => a.name < b.name ? -1 : 1); })();
  let placed = items.filter(it => CATALOG[it.type] && (!isWin(it) || onWall(it))).map(it => ({ type: it.type, x: +it.x, z: +it.z, ry: (it.ry | 0) & 3,
    rf: loose(it.type) ? Math.round(((+it.rf || 0) % 90) / FINE) * FINE % 90 : 0,
    ...cardsIn(it) }));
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
  const readySounds = () => sfx.preload(placed.flatMap(it => [slotsOf(it) ? ['stand_card', 'stand'] : [it.type, CATALOG[it.type].use], ...(LED[it.type] ? [['light_modern', 'light']] : [])]));
  async function paintItems() {
    readySounds();
    const v = ++version;
    const list = placed.slice();
    const kinds = [...new Set(list.map(it => it.type))]; let got = 0;
    await Promise.all(kinds.map(k => modelOf(k).then(() => tell('items', ++got / kinds.length)))); tell('items', 1);
    if (!alive || v !== version) return;
    for (const [it, o] of objs) if (!list.includes(it)) { clearFaces(o); o.removeFromParent(); objs.delete(it); }
    for (const it of list) {
      let o = objs.get(it);
      if (!o) {
        const m = await modelOf(it.type);
        if (!m || !alive || v !== version) continue;
        o = m.clone(); o.userData.item = it; group.add(o); objs.set(it, o);
        if (isWin(it)) dressWindow(o);
        if (LED[it.type]) dressLed(it, o);
        if (CATALOG[it.type].use === 'light') o.traverse(q => {   // its own bulb, so each lamp turns on alone
          if (q.isMesh && /Glow/.test(q.material.name)) { q.material = q.material.clone(); q.userData.glow = q.material.emissiveIntensity ?? 1; }
        });
      }
      o.position.set(it.x, heightOf(it), it.z); o.rotation.y = angle(it);
      if (isWin(it)) {
        const f = o.userData.wall; if (f) { f.normal.set(-Math.sin(angle(it)), 0, -Math.cos(angle(it))); f.constant = -(f.normal.x * it.x + f.normal.z * it.z); }
        swingWindow(it);
      }
    }
    paintCards();
    paintLights();
    unstick();
  }
  // ---- windows. The pivot one needs a hole in the wall it hangs on, for its back half. Nothing is cut: its sky is painted first, without
  // depth, then the hole's sides and the turning sash, then a sheet of depth alone over the opening, so the wall (drawn
  // after) stays out of it.
  function dressWindow(o) {
    const sash = o.getObjectByName('Pivot'); if (!sash) return;
    o.traverse(q => { if (q.isMesh) q.material = q.material.clone(); });   // its own: they are changed below
    let sky = null; o.traverse(q => { if (q.isMesh && q.material.name === 'M_View') sky = q; });
    const wall = new THREE.Plane(), panes = [];
    sash.traverse(q => { if (q.isMesh && !/Glass|Reed/.test(q.material.name)) { q.renderOrder = -4; q.receiveShadow = false; } else if (q.isMesh) panes.push(q); });
    for (const q of panes) {                                 // the glass: the half in front in its normal turn, the half behind the wall before the lid
      const m = q.material.clone(), back = new THREE.Mesh(q.geometry, m);
      Object.assign(m, { clippingPlanes: [wall], transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
        blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor });
      back.renderOrder = -3.5; q.add(back);
    }
    o.userData.wall = wall;
    if (!sky) return;
    sky.renderOrder = -5; sky.material.depthWrite = false; sky.receiveShadow = false;
    const lid = new THREE.Mesh(sky.geometry, new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide }));
    lid.renderOrder = -3; sky.add(lid);
    const X = 0.445, Y0 = 0.02, Y1 = 1.6, R = 0.145, deep = WALL_T;   // the opening (window_pivot.glb's own)
    const line = [[-X, Y1 - R], [-X, Y0], [X, Y0], [X, Y1 - R]];
    for (let k = 1; k < 9; k++) line.push([X - R + R * Math.cos(k * Y90 / 9), Y1 - R + R * Math.sin(k * Y90 / 9)]);
    for (let k = 0; k < 9; k++) line.push([-X + R - R * Math.sin(k * Y90 / 9), Y1 - R + R * Math.cos(k * Y90 / 9)]);
    const pos = [], quad = (a, b) => pos.push(a[0], a[1], 0, b[0], b[1], 0, b[0], b[1], -deep, a[0], a[1], 0, b[0], b[1], -deep, a[0], a[1], -deep);
    line.forEach((a, k) => quad(a, line[(k + 1) % line.length]));
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals();
    const rim = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xd9ccb8, roughness: 0.9, side: THREE.DoubleSide }));
    rim.renderOrder = -4; o.add(rim);
  }
  // ---- the sun through them (room-sun.js): shafts, light on the floor and the furniture, motes of dust
  const sunny = windowSun(renderer, scene, { W, D, home: VIEW, wake: () => kick() });
  const sunBody = [new THREE.Vector4(), new THREE.Vector4()], sunV = new THREE.Vector3();
  // night: the sky and the light through the windows (room-sun.js), and the room itself turned down and cooler, so the moonlight
  // shows. Where colours have to be true (커마, 꾸미기, a card up close) the room comes back up; without a window it stays as it is
  const HUE = [[sun.color, 0xffe9cf, 0x9db6f0], [hemi.color, 0xfff3e2, 0xa9bdf0], [hemi.groundColor, 0xcbbfae, 0x7f8bb0]].map(([c, a, b]) => [c, new THREE.Color(a), new THREE.Color(b)]);
  const NIGHT_T = 4.2, DIM = 0.52;                           // seconds from one to the other; how far the room goes down
  let slept = false, dim = -1;
  function nightfall(dt) {
    const now = !!rest?.asleep;
    if (now && !slept) sky.to = 1 - sky.to;
    slept = now;
    const go = reduce.matches ? 1 : dt / NIGHT_T;
    sky.at = sky.at < sky.to ? Math.min(sky.to, sky.at + go) : Math.max(sky.to, sky.at - go);
    const windows = [...objs.keys()].some(isWin), show = !windows || view?.kind === 'dress' ? 0 : view && view.kind !== 'piece' ? 0.3 : edit.on ? 0.45 : 1;
    const want = smooth(sky.at) * show, was = dim;
    dim = dim < 0 || reduce.matches ? want : dim + (want - dim) * Math.min(1, dt * 5);
    if (Math.abs(dim - want) < 0.001) dim = want;
    if (dim === was) return;
    renderer.toneMappingExposure = 1 - DIM * dim;
    for (const [c, a, b] of HUE) c.lerpColors(a, b, dim);
    paintLights();
  }
  function shine(dt) {
    const wins = [], things = [], lit = [];
    for (const [it, o] of objs) {
      if (isWin(it)) wins.push({ o, side: it.ry & 1, along: it.ry & 1 ? it.z : it.x, sill: heightOf(it), t: winAt.get(lampKey(it))?.t || 0 });
      else { if (CATALOG[it.type].kind !== 'rug') things.push(o); if (!isWall(it)) lit.push(o); }
    }
    const dress = view?.kind === 'dress', who = chibi && chibi.actor.visible && !dress;
    if (who && wins.length) ['Head', 'Hips'].forEach((n, i) => {
      const b = chibi.skeleton.getBoneByName(n); if (!b) return sunBody[i].set(0, 0, 0, 0);
      b.getWorldPosition(sunV); sunBody[i].set(sunV.x, sunV.y + (i ? 0.02 : 0.14), sunV.z, i ? 0.13 : 0.23);
    });
    sunny.frame(dt, { wins, things, lit, floor: mats.floor, actor: chibi?.actor, body: who ? sunBody : null, k: dress ? 0 : view?.kind === 'piece' || !view ? 1 : 0.35,
      still: reduce.matches, height: renderer.domElement.height, camera, dark: smooth(sky.at), held: !!edit.held && isWin(edit.held) });
  }
  const SWING = 1.05;                                        // seconds; the window sounds are made to it
  const winAt = new Map();                                   // key -> { t: 0 shut .. 1 open, to }
  const smoother = x => { x = THREE.MathUtils.clamp(x, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };
  function swingWindow(it) {
    const o = objs.get(it), t = winAt.get(lampKey(it))?.t || 0, far = CATALOG[it.type].open; if (!o || !far) return;
    const part = n => o.getObjectByName(n), one = smoother(t);
    // two sashes: the left one, with the latch, leads; on the way back it comes last
    const L = part('Door_L'), R = part('Door_R'), door = part('Door'), slide = part('Slide'), pivot = part('Pivot');
    if (L) L.rotation.y = -far * smoother(t / 0.88);
    if (R) R.rotation.y = far * smoother((t - 0.12) / 0.88);
    if (door) door.rotation.y = -far * one;
    if (pivot) pivot.rotation.y = far * one;
    if (slide) { slide.userData.x0 ??= slide.position.x; slide.position.x = slide.userData.x0 - far * one; }
  }
  function moveWindows(dt) {
    let moving = false;
    for (const it of placed) {
      const w1 = isWin(it) && winAt.get(lampKey(it)); if (!w1 || w1.t === w1.to) continue;
      w1.t = reduce.matches ? w1.to : w1.t + Math.sign(w1.to - w1.t) * Math.min(Math.abs(w1.to - w1.t), dt / SWING);
      if (w1.t !== w1.to) moving = true;
      swingWindow(it);
    }
    if (!moving) ticks.delete(moveWindows);
  }
  const winMoving = it => { const w1 = winAt.get(lampKey(it)); return !!w1 && w1.t !== w1.to; };
  function toggleWindow(it) {
    const key = lampKey(it), now = winAt.get(key) || { t: 0, to: 0 };
    now.to = now.to ? 0 : 1; winAt.set(key, now); ticks.add(moveWindows); kick();
    const done = reduce.matches ? (now.to ? 0 : 0.7) : now.to ? now.t : 1 - now.t;   // turned back half way (or no motion): the sound joins in there
    sfx.play(it.type + (now.to ? '_open' : '_close'), { chan: key, skip: done * SWING });
  }

  // a card's picture for a place in a big stand: drawn small (there are up to 25 in one), the full one only up close
  const smallCard = url => new THREE.ImageLoader().setCrossOrigin('anonymous').loadAsync(url).then(img => {
    const c = document.createElement('canvas'); c.width = 256; c.height = 358;
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
    return new THREE.CanvasTexture(c);
  });
  const clearFaces = o => { o.userData.led?.forEach(m => m.dispose()); for (const m of mountsOf(o)) for (const f of m.children.filter(x => x.userData.card)) { f.material.map?.dispose(); f.material.dispose(); f.removeFromParent(); } };   // its pictures go with it
  const faceAt = (it, k) => { const o = objs.get(it); return o && mountsOf(o)[k]?.children.find(x => x.userData.card); };
  const wear = (m, t) => {
    t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    m.map?.dispose(); m.map = t; m.color.set(0xf2f0ec); m.needsUpdate = true; kick();
  };
  // the place looked at up close wears the full picture until the eye moves on
  let sharp = null;
  function sharpen(it = null, k = 0) {
    const face = it && slotsOf(it) > 1 ? faceAt(it, k) : null, was = sharp;
    if (was && was === face) return;
    sharp = face || null;
    if (was?.parent) smallCard(was.userData.card).then(t => { if (alive && was.parent && was !== sharp) wear(was.material, t); else t.dispose(); }).catch(() => {});
    if (face) tex.loadAsync(face.userData.card).then(t => { if (alive && face.parent && sharp === face) wear(face.material, t); else t.dispose(); }).catch(() => {});
  }
  // each stand's cards; one that just went in (arrive: { it, k }) slides down into the groove
  function paintCards(arrive = null) {
    for (const it of placed) {
     const o = objs.get(it), many = slotsOf(it) > 1; if (!o || !slotsOf(it)) continue;
     mountsOf(o).forEach((mount, k) => {
      const id = cardAt(it, k), url = id ? cardImage(id) : null;
      const old = mount.children.find(x => x.userData.card);
      if (old && old.userData.card === url) return;
      if (old) { old.material.map?.dispose(); old.material.dispose(); old.removeFromParent(); }
      if (!url) return;
      // the printed card keeps its own colours: unlit and outside the tone mapping, a shade under white so it sits in the room
      const m = new THREE.MeshBasicMaterial({ color: 0xd8d4cc, side: THREE.DoubleSide, toneMapped: false });
      const face = new THREE.Mesh(cardGeo, m);
      face.castShadow = true; face.userData.card = url;
      mount.add(face);
      if (arrive?.it === it && arrive.k === k && !reduce.matches) {
        const drop = CARD.h * (many ? 0.09 : 0.7);           // in a case there is a shelf right above
        m.transparent = true; m.opacity = 0; face.position.y = drop;
        tween(720, k => {                                    // down into the groove, then a small give as it lands
          const q = Math.max(0, (k - 0.86) / 0.14), s = Math.sin(q * Math.PI * 3) * (1 - q) * 0.07;
          face.position.y = drop * (1 - k); face.scale.set(1 + s * 0.6, 1 - s, 1); m.opacity = Math.min(1, k * 2.2); },
          () => { face.scale.set(1, 1, 1); m.transparent = false; m.opacity = 1; m.needsUpdate = true; });   // opaque again, so the acrylic sorts behind it
      }
      (many ? smallCard(url) : tex.loadAsync(url)).then(t => {
        if (!alive || !face.parent || sharp === face) return t.dispose();
        wear(m, t);
      }).catch(() => {});                                     // a host without CORS: a plain card stays in the stand
     });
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
  let greeted = !hold;
  function hello() {
    if (reduce.matches) { chibi.play('Idle', 0); return; }
    chibi.play('Wave_Hello', 0); waveT = setTimeout(() => { if (alive && !walking) chibi.play('Idle', 0.4); }, 2300);
  }
  const chibiIn = chibiP.then(c => {
    tell('chibi', 1); if (!c || !alive) return;
    chibi = c;
    c.actor.traverse(o => { if (o.isMesh) o.castShadow = true; });
    if (look) applyLook(c, look, kick);
    const rf = c.clips.Run_Forward, tr = rf?.tracks.find(t => t.name === 'Root.position');
    if (tr && rf.duration > 0) {                             // metres a second at RUN.rate, so the feet don't slide
      const v = tr.values, d = Math.abs(v[v.length - 1] - v[2]) * c.actor.scale.z;
      if (d > 0.05) RUN.speed = d / rf.duration * RUN.rate;
    }
    c.actor.position.copy(centre);
    preparePoses(c);
    unstick();
    c.actor.rotation.y = Math.atan2(VIEW.x, VIEW.z);         // facing the camera
    group.add(c.actor);
    c.mixer.addEventListener('finished', e => { if (emoting && e.action.getClip().name === emoting.name) endEmote(); });
    if (greeted) hello(); else c.play('Idle', 0);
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

  // 감정표현: the user's own motions, done the way the chibi is facing. A dance goes on until something else happens, the rest play once
  let emoting = null;                                        // { name, prop: was the heart out before }
  function emote(name) {                                     // the one that is playing, asked again, stops if it is a dance
    if (!chibi || view || edit.on || grow.on || walking || !chibi.clips[name]) return;
    getUp(true);
    if (emoting?.name === name && name.startsWith('Dance_')) { endEmote(); return; }
    clearTimeout(waveT);
    const heart = chibi.meshes.prop_heart, prop = emoting ? emoting.prop : heart?.visible;
    emoting = { name, prop };
    if (heart) heart.visible = prop || name === 'Shy_FingerHeart';
    chibi.play(name, 0.2);
    onEmote?.(name); kick();
  }
  function endEmote(rest = true) {
    if (!emoting) return;
    const heart = chibi.meshes.prop_heart; if (heart) heart.visible = emoting.prop;
    emoting = null; if (rest) chibi.play('Idle', 0.35);
    onEmote?.(null); kick();
  }
  // ---------------------------------------------------------------- lamps: a click turns one on, another click off
  // Warm, soft and bright enough to light the room round it. A few point lights made once and handed to the lamps that are
  // on (a new light would recompile every material); more lamps than that just glow. Not saved: the room opens with them off.
  // A gentle falloff (decay 1.4) and a dimmer bulb and halo keep the spot right by the lamp from burning out.
  const LAMP = { color: 0xffc58a, power: 5, reach: 3.6, decay: 1.4, halo: 0.45, core: 0.7 }, lit = new Map();   // key -> brightness 0..1 now
  const lampKey = it => `${it.type}@${it.x.toFixed(2)},${it.z.toFixed(2)}`;
  const pool = Array.from({ length: 4 }, () => { const l = new THREE.PointLight(LAMP.color, 0, LAMP.reach, LAMP.decay); scene.add(l); return l; });
  const haloTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,226,180,.75)'); r.addColorStop(0.35, 'rgba(255,200,140,.35)'); r.addColorStop(1, 'rgba(255,190,120,0)');
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  // ---- the LED line inside the frame of the two big cases: a switch in the stand's own view (api.toggleLed). The line itself
  // shines, a soft falloff lies on the case on both sides of it (one sheet at the line, a fainter one before the door's frame),
  // and a little light reaches the floor in front, from the lamps' pool. The sheets are drawn, not lit: the cards are unlit too
  const LED_COLOR = new THREE.Color(0xffe6c2), LED_POWER = 2.4, LED_EDGE = 0.045;
  const ledGeo = {};
  function dressLed(it, o) {
    const mats = o.userData.led = [];
    o.traverse(q => { if (q.isMesh && q.material.name === 'M_Glow') { q.material = q.material.clone(); q.userData.led = q.material.color.clone(); } });
    LED[it.type].forEach(([y, z, hw, hh, tilt], n) => {
      const geo = ledGeo[it.type + n] ??= new THREE.PlaneGeometry((hw + LED_EDGE) * 2, (hh + LED_EDGE) * 2);
      for (const [out, k, soft] of [[0.005, 0.62, 0.085], [0.036, 0.5, 0.024]]) {
        const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, toneMapped: false,
          blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcColorFactor,   // screen: it lightens, never burns a card out
          blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor,   // past the walls the canvas is see-through and stays so (it went black there)
          uniforms: { half2: { value: new THREE.Vector2(hw, hh) }, color: { value: LED_COLOR }, k: { value: 0 }, soft: { value: soft } },
          vertexShader: 'varying vec2 p; void main() { p = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
          fragmentShader: `varying vec2 p; uniform vec2 half2; uniform vec3 color; uniform float k, soft;
            void main() {
              vec2 q = abs(p) - half2; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.);   // to the line: outside +, inside -
              float a = exp(-abs(d) / soft) * (1. - smoothstep(0., ${LED_EDGE.toFixed(3)}, d));
              gl_FragColor = vec4(color * a * k, 1.);         // as seen on the screen: no colour conversion
            }` });
        m.userData.k = k; mats.push(m);
        const g = new THREE.Mesh(geo, m); g.rotation.x = -tilt; g.position.set(0, y + Math.sin(tilt) * out, z + Math.cos(tilt) * out);
        g.renderOrder = 4; g.visible = false; g.raycast = () => {}; g.userData.sheet = true; o.add(g);
      }
    });
  }
  function toggleLed(it) {
    const key = lampKey(it), on = !lampOn.has(key);
    if (on) lampOn.add(key); else lampOn.delete(key);
    sfx.play('light_modern' + (on ? '_on' : '_off'), { chan: key });
    ticks.add(fadeLamps); kick();
  }
  const lampOn = new Set();                                  // keys switched on
  const lampAt = new Map();                                  // key -> when it may start to glow: a match is struck first, a chain pulled
  const STRIKE = { light_gothic: 170, light_rococo: 160, light_medieval: 200, light_korean: 180, light_nordic: 140, light_midcentury: 70 };
  function paintLights() {
    const up = 1 / renderer.toneMappingExposure; let k = 0;   // at night the picture is turned down, not the lamps
    for (const it of placed) {
      const o = objs.get(it); if (!o || CATALOG[it.type].use !== 'light') continue;
      const key = lampKey(it), lv = lit.get(key) || 0, at = o.getObjectByName('Light_Point');
      o.traverse(m => { if (m.isMesh && m.userData.glow !== undefined) m.material.emissiveIntensity = m.userData.glow * LAMP.core * lv * up; });
      let halo = o.userData.halo;
      if (!halo && at) { halo = o.userData.halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); halo.scale.setScalar(0.5); at.add(halo); }
      if (halo) { halo.visible = lv > 0.01; halo.material.opacity = LAMP.halo * lv; }
      if (lv > 0.01 && at && k < pool.length) { o.updateMatrixWorld(true); at.getWorldPosition(pool[k].position); pool[k].color.set(LAMP.color); pool[k].intensity = LAMP.power * lv * (1 + (up - 1) * 0.6); k++; }
    }
    for (const it of placed) {                               // the LED lines: what the lamps leave of the pool
      const o = LED[it.type] && objs.get(it); if (!o?.userData.led) continue;
      const lv = lit.get(lampKey(it)) || 0;
      o.traverse(m => {
        if (m.userData.sheet) m.visible = lv > 0.01;
        else if (m.isMesh && m.userData.led) { m.material.color.copy(m.userData.led).multiplyScalar(0.4 + 0.6 * lv); m.material.emissiveIntensity = lv * up; }
      });
      for (const m of o.userData.led) m.uniforms.k.value = m.userData.k * lv;
      if (lv > 0.01 && k < pool.length) { o.updateMatrixWorld(true); pool[k].color.copy(LED_COLOR); o.localToWorld(pool[k].position.set(0, 0.75, 0.75)); pool[k].intensity = LED_POWER * lv * (1 + (up - 1) * 0.6); k++; }
    }
    for (; k < pool.length; k++) pool[k].intensity = 0;
    kick();
  }
  function fadeLamps(dt) {                                   // each lamp eases to on or off in about a quarter of a second
    let moving = false;
    for (const key of new Set([...lit.keys(), ...lampOn])) {
      if (lampAt.get(key) > performance.now()) { moving = true; continue; }
      const to = lampOn.has(key) ? 1 : 0, now = lit.get(key) || 0, next = reduce.matches ? to : now + Math.sign(to - now) * Math.min(Math.abs(to - now), dt * 4);
      if (next <= 0) lit.delete(key); else lit.set(key, next);
      if (next !== to) moving = true;
    }
    paintLights();
    if (!moving) ticks.delete(fadeLamps);
  }
  function toggleLamp(it) {
    const key = lampKey(it);
    if (lampOn.has(key)) lampOn.delete(key); else lampOn.add(key);
    lampAt.delete(key);
    if (sfx.play(it.type + (lampOn.has(key) ? '_on' : '_off'), { chan: key }) && lampOn.has(key)) lampAt.set(key, performance.now() + (STRIKE[it.type] || 0));
    ticks.add(fadeLamps); kick();
  }

  // ---------------------------------------------------------------- sitting and lying down
  // A click on a seat sits the chibi on it, facing the way the seat does (a sofa: the end nearer to it); a click on a bed
  // lays it on its back, head on the pillows, eyes shut. Another click anywhere else, a move, or any other thing to do
  // gets it up in front. No motion files for these yet: the poses are the Idle clip with the legs bent here (a clip
  // named Sit_Chair, Sit_Floor or Lie_Sleep in Chibi_Anims.glb is used instead once there is one).
  // Sitting down (owner 2026-12-22): it walks round to the front of the seat, turns its back to it in small steps, dips,
  // hops up backwards and sinks into the cushion. Done on the bones here, not in a clip: every seat has its own height
  // and depth, and the hop has to end exactly on it. Lying down (same day): it belly flops over the edge of the bed, kicks
  // its way up, crawls to the pillow, rolls over onto its back and falls asleep with both hands on its belly. Getting up
  // from there: the eyes open first, it rolls onto its side, lets its legs down over the edge, sits up and stands.
  let rest = null, dims = null;                              // rest: { it, kind: 'sit' | 'lie', back: where it gets up to }
  function preparePoses(c) {
    const a = c.actor, ry = a.rotation.y;
    a.rotation.order = 'YXZ'; a.rotation.y = 0; a.updateMatrixWorld(true);
    const bone = n => c.skeleton.getBoneByName(n), at = n => bone(n)?.getWorldPosition(new THREE.Vector3());
    const box = new THREE.Box3().setFromObject(a), p = a.position;
    if (bone('Hips') && bone('Shin_L') && bone('Foot_L')) dims = {
      hip: at('Hips').y - p.y, thigh: at('Shin_L').distanceTo(at('Thigh_L')), shin: at('Foot_L').distanceTo(at('Shin_L')),
      back: p.z - box.min.z, tall: box.max.y - p.y,
    };
    // spots on the face, kept in the head's own space so they go where it goes: the forehead (over the fringe), the nose and which way a bubble leaves it (toward the chin, clear of the eyes)
    const head = bone('Head'), on = (x, y, z) => head.worldToLocal(new THREE.Vector3(p.x + x, p.y + y, p.z + z));
    if (head && dims) { dims.brow = on(0, 0.84, 0.37); dims.nose = on(0, 0.562, 0.25); dims.nose2 = on(0, 0.49, 0.32); }
    a.rotation.y = ry;
    const X = new THREE.Vector3(1, 0, 0), turn = r => new THREE.Quaternion().setFromAxisAngle(X, r), idle = c.clips.Idle;
    const first = (n, prop) => { const t = idle?.tracks.find(t => t.name === `${n}.${prop}`); return t ? Array.from(t.values.slice(0, prop === 'quaternion' ? 4 : 3)) : null; };
    const from = n => { const v = first(n, 'quaternion'); return v ? new THREE.Quaternion().fromArray(v) : bone(n)?.quaternion.clone(); };
    // thighs swung forward by `up`, shins bent back down by `knee` (both about the hips' own x)
    const pose = (name, up, knee) => {
      if (c.clips[name] || !idle || !dims) return;
      const clip = idle.clone(); clip.name = name;
      const put = (n, prop, v) => {
        clip.tracks = clip.tracks.filter(t => t.name !== `${n}.${prop}`);
        clip.tracks.push(new (prop === 'quaternion' ? THREE.QuaternionKeyframeTrack : THREE.VectorKeyframeTrack)(`${n}.${prop}`, [0], v));
      };
      for (const s of ['L', 'R']) {
        const t0 = from('Thigh_' + s), s0 = from('Shin_' + s); if (!t0 || !s0) return;
        const t1 = turn(-up).multiply(t0), s1 = t1.clone().invert().multiply(turn(knee)).multiply(t1).multiply(s0);
        put('Thigh_' + s, 'quaternion', t1.toArray()); put('Shin_' + s, 'quaternion', s1.toArray());
      }
      const hp = first('Hips', 'position'); if (hp) put('Hips', 'position', hp);   // no bobbing through the seat
      c.clips[name] = clip;
    };
    pose('Sit_Chair', Math.PI / 2, Math.PI / 2 * 0.92);
    pose('Sit_Floor', Math.PI / 2 * 0.94, 0.25);
    if (idle && !c.clips.Lie_Sleep) c.clips.Lie_Sleep = idle;
  }
  // what is laid over the playing clip, in radians: legs [left, right] (up: thigh forward, knee, foot), the back, the
  // head and the arms, plus the squash of the whole body. The mixer does not write a bone whose value stays the same,
  // so what was added is taken off again before it runs
  // leg: both thighs swung sideways. hands: where the wrists are held, in the body's own space ({ x, y, z, w: how firmly, lay: the palm turned down onto it }), the arms bent to reach
  const FLEX = () => ({ up: [0, 0], knee: [0, 0], foot: [0, 0], leg: 0, lean: 0, sway: 0, neck: 0, nod: 0, look: 0, arm: 0, swing: 0, squash: 0, hands: null });
  const AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0), AZ = new THREE.Vector3(0, 0, 1);
  const bent = [], qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), va = new THREE.Vector3();
  let flex = null, plain = null;                             // plain: the actor's own scale
  function bend(name, axis, r) {                             // about an axis of the body, whatever way the bone itself points
    const b = r && chibi.skeleton.getBoneByName(name); if (!b) return;
    bent.push([b, b.quaternion.clone()]);
    chibi.actor.getWorldQuaternion(qa); b.parent.getWorldQuaternion(qb);
    va.copy(axis).applyQuaternion(qa).applyQuaternion(qb.invert());
    b.quaternion.premultiply(qa.setFromAxisAngle(va, r));
  }
  // the arm bent at the elbow so the wrist comes to a spot; the elbow points out and a little back
  const spot = b => chibi.actor.worldToLocal(b.getWorldPosition(new THREE.Vector3()));
  const swingTo = (b, from, to, w) => {
    bent.push([b, b.quaternion.clone()]);
    const q = new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(from.normalize(), to.normalize()), w);
    chibi.actor.getWorldQuaternion(qa); b.parent.getWorldQuaternion(qb);
    const inv = qa.invert().multiply(qb);                    // the parent, seen from the body
    b.quaternion.premultiply(inv.clone().invert().multiply(q).multiply(inv));
  };
  function reach(s, out, h) {
    const b = n => chibi.skeleton.getBoneByName(n + s), U = b('UpperArm_'), L = b('LowerArm_'), H = b('Hand_');
    if (!U || !L || !H || h.w < 0.01) return;
    const S = spot(U), E = spot(L), W = spot(H), a = E.distanceTo(S), c = W.distanceTo(E);
    const T = new THREE.Vector3(h.x, h.y, h.z), to = T.clone().sub(S), d = THREE.MathUtils.clamp(to.length(), Math.abs(a - c) + 0.005, a + c - 0.002);
    to.normalize(); T.copy(S).addScaledVector(to, d);
    const along = (a * a - c * c + d * d) / (2 * d), pole = new THREE.Vector3(out, -0.25, -0.35);
    pole.addScaledVector(to, -pole.dot(to)).normalize();
    const E1 = S.clone().addScaledVector(to, along).addScaledVector(pole, Math.sqrt(Math.max(0, a * a - along * along)));
    swingTo(U, E.sub(S), E1.sub(S), h.w);
    const E2 = spot(L); swingTo(L, spot(H).sub(E2), T.sub(E2), h.w);
    bend('Hand_' + s, AZ, -out * 0.75 * h.lay * h.w); bend('Hand_' + s, AX, 0.7 * h.lay * h.w);
  }
  function unflex() {
    while (bent.length) { const [b, q] = bent.pop(); b.quaternion.copy(q); }
    if (plain) chibi.actor.scale.copy(plain);
  }
  function reflex() {
    if (!flex) return;
    plain ??= chibi.actor.scale.clone();
    const f = flex;
    ['L', 'R'].forEach((s, k) => { bend('Thigh_' + s, AX, -f.up[k]); bend('Thigh_' + s, AY, f.leg); bend('Shin_' + s, AX, f.knee[k]); bend('Foot_' + s, AX, f.foot[k]); });
    bend('Spine', AX, f.lean * 0.6); bend('Chest', AX, f.lean * 0.4);
    bend('Spine', AZ, f.sway); bend('Neck', AX, f.neck);
    bend('Head', AX, f.nod); bend('Head', AY, f.look);
    ['L', 'R'].forEach((s, k) => { bend('UpperArm_' + s, AZ, k ? -f.arm : f.arm); bend('UpperArm_' + s, AX, f.swing); });
    if (f.hands) ['L', 'R'].forEach((s, k) => reach(s, k ? -1 : 1, f.hands[k]));
    chibi.actor.scale.set(plain.x * (1 + f.squash / 2), plain.y * (1 - f.squash), plain.z * (1 + f.squash / 2));
  }
  // one body, one move at a time: sitting down or getting up. Starting another, or anything that needs the chibi at once, ends it
  let mover = null;
  const smooth = x => { x = THREE.MathUtils.clamp(x, 0, 1); return x * x * (3 - 2 * x); };
  function moving(dt) { if (mover) { mover.t += dt; mover.step(mover.t); } if (!mover) ticks.delete(moving); }
  function setMover(m) { mover = m; if (m) { m.t = 0; ticks.add(moving); kick(); } }
  let pressed = null;                                        // the floor cushion under it: { o, y: its own height scale }
  const press = k => { if (pressed) pressed.o.scale.y = pressed.y * k; };
  function limp() { setMover(null); flex = null; press(1); pressed = null; }   // everything back to how the clip has it
  const local = (it, lx, lz) => { const a = angle(it), c = Math.cos(a), s = Math.sin(a); return new THREE.Vector3(it.x + lx * c + lz * s, 0, it.z - lx * s + lz * c); };
  function surfaceAt(it, p, fallback) {                      // the height of the piece's top at a spot (its cushion, its duvet)
    const o = objs.get(it); if (!o) return fallback;
    o.updateMatrixWorld(true);
    const h = new THREE.Raycaster(new THREE.Vector3(p.x, 3, p.z), new THREE.Vector3(0, -1, 0)).intersectObject(o, true)[0];
    return h && h.point.y < fallback + 0.25 ? h.point.y : fallback;
  }
  function restOn(it) {
    if (!chibi || !dims || view || edit.on || grow.on || rest?.it === it) return;
    if (rest || mover) getUp(true);
    endEmote(false); clearTimeout(waveT); walking = running = false;
    if (CATALOG[it.type].use === 'seat') sitDown(it); else lieDown(it);
  }
  const seatEnds = it => CATALOG[it.type].size[0] > 1 ? [-0.3, 0.3] : [0];   // a sofa seats it at either end
  const nearEnd = it => seatEnds(it).sort((u, v2) => local(it, u, 0).distanceToSquared(chibi.actor.position) - local(it, v2, 0).distanceToSquared(chibi.actor.position));
  const short = r => Math.atan2(Math.sin(r), Math.cos(r));   // the short way round
  // round on the spot, the head first, the feet in small steps (x: 0..1 of the way); returns how much it bobs
  function pivot(f, x, r0, turn) {
    const far = Math.abs(turn), steps = Math.max(1, Math.round(far / 0.8)); chibi.actor.rotation.y = r0 + turn * smooth(x);
    if (x >= 1 || far < 0.15) return 0;
    const ph = x * steps, k = Math.floor(ph) % 2, up = Math.sin((ph % 1) * Math.PI);
    f.up[k] = up * 0.5; f.knee[k] = up * 0.85; f.foot[k] = -up * 0.2;
    f.look = Math.sign(turn) * Math.min(0.45, far * 0.3) * Math.sin(Math.PI * Math.pow(x, 0.75)); f.arm = 0.12 * Math.sin(Math.PI * x);
    return up * 0.012;
  }
  const turnTime = turn => Math.abs(turn) < 0.15 ? 0.1 : 0.26 + 0.3 * Math.abs(turn) / Math.PI;
  function crouch(f, dip) {                                  // into the knees, feet flat and under the hips; returns how far down that is
    if (dip <= 0) return 0;
    const A = 0.68, B = Math.asin(Math.min(0.95, dims.thigh * Math.sin(A) / dims.shin)), p = A * dip, q = B * dip;
    for (const k of [0, 1]) { f.up[k] += p; f.knee[k] += p + q; f.foot[k] -= q; }
    f.lean += 0.34 * dip; f.nod -= 0.16 * dip; f.swing += 0.75 * dip; f.squash += 0.05 * dip;
    return dims.thigh * (1 - Math.cos(p)) + dims.shin * (1 - Math.cos(q));
  }
  const standStill = () => { const idle = chibi.mixer.clipAction(chibi.clips.Idle); if (!idle.isRunning()) chibi.play('Idle', 0.2); };
  function sitDown(it) {
    const c = CATALOG[it.type], a = chibi.actor, sz = c.size[1], floor = c.at < 0.2, soft = floor || c.size[0] > 1;
    const lx = local(it, 0, 0).distanceTo(a.position) ? nearEnd(it)[0] : 0, to = local(it, lx, floor ? -0.04 : -sz * 0.14);
    to.y = surfaceAt(it, to, heightOf(it) + c.at) - dims.hip + dims.thigh * (floor ? 0.3 : 0.36);
    const clip = floor ? 'Sit_Floor' : 'Sit_Chair', p0 = a.position.clone(), r0 = a.rotation.y;
    const turn = short(angle(it) - r0);
    p0.y = 0; rest = { it, kind: 'sit', back: p0.clone(), up: false };
    if (floor) { const o = objs.get(it); if (o) pressed = { o, y: o.scale.y }; }
    const HOLD = floor ? 0.12 * c.at : 0;                    // how far a floor cushion stays pressed in under it
    if (reduce.matches) {
      a.position.copy(to); a.position.y -= HOLD; a.rotation.y = r0 + turn; press(1 - HOLD / c.at); rest.up = true;
      if (chibi.clips[clip]) chibi.play(clip, 0, true);
      sfx.play(it.type + '_sit', { chan: 'body' }); kick(); return;
    }
    standStill();
    const way = Math.hypot(to.x - p0.x, to.z - p0.z);
    // the times, in seconds: the turn, the dip (it starts as the last step comes down), the push, the hop
    const tTurn = turnTime(turn);
    const tDip = tTurn * 0.86, tPush = tDip + 0.27, tHop = tPush + 0.08, air = THREE.MathUtils.clamp(0.3 + way * 0.1, 0.32, 0.42), tSit = tHop + air;
    const high = 0.1 + Math.max(0, to.y) * 0.35, fall = (to.y - 4 * high) / air;   // how high the hop goes; the speed it lands with
    const w = soft ? 14 : 21, damp = soft ? 6.5 : 10, give = floor ? 0.9 : soft ? 0.55 : 0.35;   // a cushion gives and sways, a chair only a little
    const step = t => {
      const f = flex = FLEX();
      // 1. round it goes
      let y = pivot(f, Math.min(1, t / tTurn), r0, turn);
      // 2. down into the knees, a moment there, and up out of them
      const dip = t < tPush ? smooth((t - tDip) / 0.21) : Math.max(0, 1 - ((t - tPush) / 0.08) ** 2);
      y -= crouch(f, dip);
      if (t < tHop) { a.position.set(p0.x, y, p0.z); return; }
      // 3. a small hop backwards, the legs folding on the way
      if (!rest.up) { rest.up = true; if (chibi.clips[clip]) chibi.play(clip, air * 0.75, true); }
      const u = Math.min(1, (t - tHop) / air), e = smooth(u), bow = Math.sin(Math.PI * u);
      a.position.set(p0.x + (to.x - p0.x) * e, 0, p0.z + (to.z - p0.z) * e);
      if (t < tSit) {
        y = to.y * u + 4 * high * u * (1 - u);
        f.arm += 0.95 * Math.sin(Math.PI * 0.75 * u); f.swing -= 0.35 * bow; f.lean += 0.16 * bow; f.nod += 0.1 * bow;
        for (const k of [0, 1]) { f.up[k] += 0.3 * bow; f.knee[k] -= 0.12 * bow; }
        f.squash -= 0.055 * bow; a.position.y = y + dims.hip * f.squash * u;
        return;
      }
      // 4. into the cushion: it lands at the speed it fell with, sinks, comes back up and settles; the head, the arms
      // and the feet follow a little later, each at its own pace
      const s = t - tSit, out = 1 - smooth((s - 0.75) / 0.45), late = Math.max(0, s - 0.05);
      if (!rest.down) { rest.down = true; sfx.play(it.type + '_sit', { chan: 'body' }); }
      const sway = Math.exp(-damp * s) * Math.sin(w * s) * out;
      const sink = fall / w * sway * give - HOLD * (1 - Math.exp(-16 * s));
      if (floor) press(THREE.MathUtils.clamp(1 + sink / c.at, 0.55, 1.06));
      f.squash = 0.13 * sway;
      f.lean = 0.3 * Math.exp(-5.5 * s) * Math.sin(10 * s) * out;
      f.nod = 0.34 * Math.exp(-5 * late) * Math.sin(10.5 * late) * out;
      f.arm = 0.95 * Math.sin(Math.PI * 0.75) * Math.exp(-5.5 * s) * Math.cos(6 * s) * out;
      const kickUp = Math.exp(-4.5 * late) * Math.sin(11 * late) * out;
      for (const k of [0, 1]) { const v = k ? kickUp * 0.8 : kickUp; f.up[k] = v * (floor ? 0.16 : 0.1); f.knee[k] = -v * (floor ? 0.05 : 0.42); }
      a.position.y = to.y + sink + dims.hip * f.squash;      // the squash is about the feet: keep the hips on the seat
      if (s >= 1.2) { flex = null; a.position.y = to.y - HOLD; press(1 - HOLD / c.at); setMover(null); }
    };
    setMover({ step });
  }
  // where to climb onto a bed: over its foot when that is low, or over a side, over a high foot (high: how much) only when
  // both sides are taken; { q: to stand, x, z: the edge, out: which way
  // it faces }, in the bed's own space. The nearest free one, or (at) the one the chibi is at, whatever stands there
  function edgeOf(it, at = false) {
    const p = chibi.actor.position; let best = null, bd = Infinity;
    for (const e of edgesOf(it, at)) {
      const d = (e.q.x - p.x) ** 2 + (e.q.z - p.z) ** 2 + (e.high && !at ? 1e6 : 0);
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }
  function edgesOf(it, at = false) {
    const [sx, sz] = CATALOG[it.type].size, off = REACH + 0.04, all = [], got = [];
    const flat = surfaceAt(it, local(it, 0, 0.1), 0.5), foot = Math.max(...[0.72, 0.68, 0.64].map(z => surfaceAt(it, local(it, 0.15, z), 0.9)));
    const high = foot < flat + 0.06 ? 0 : foot - flat;
    for (const x of [-0.16, 0.16]) all.push({ x, z: sz / 2, out: [0, 1], high });
    for (const k of [-1, 1]) all.push({ x: k * sx / 2, z: 0.4, out: [k, 0], high: 0 });
    for (const e of all) for (let far = off; far <= off + 0.33; far += 0.04) {
      const q = local(it, e.x + e.out[0] * far, e.z + e.out[1] * far);
      if (!at && (q.x < BODY || q.x > W - BODY || q.z < BODY || q.z > D - BODY || inside(q))) continue;
      got.push({ ...e, q });
      break;
    }
    return got;
  }
  const blend = (a, b, k) => typeof a === 'number' ? a + (b - a) * k : Array.isArray(a) ? a.map((v, n) => blend(v, b[n], k)) : Object.fromEntries(Object.keys(a).map(n => [n, blend(a[n], b[n], k)]));
  // the shapes it goes through on the bed. h: the hips over the mattress, pitch: forward from upright (a quarter turn is flat
  // on its face). The head is as big as the body, so it is held up all the way
  const B_HANG = { h: 0.13, pitch: 1.2, neck: -0.3, nod: -0.4, up: [0.1, 0.1], knee: [0.25, 0.25], foot: [0.6, 0.6], hand: [0.15, 0.6, 0.06, 0.9, 0] };
  const B_CRAWL = { h: 0.165, pitch: 1.2, neck: -0.35, nod: -0.55, up: [1.2, 1.2], knee: [1.57, 1.57], foot: [0.7, 0.7], hand: [0.13, 0.43, 0.17, 1, 0] };
  const B_FLAT = { h: 0.14, pitch: 1.36, neck: -0.25, nod: -0.4, up: [0, 0], knee: [0.12, 0.12], foot: [0.8, 0.8], hand: [0.13, 0.5, 0.13, 1, 0] };
  const B_BACK = { h: 0, pitch: Math.PI / 2 - 0.16, neck: 0, nod: 0, up: [0, 0], knee: [0, 0], foot: [0, 0], hand: [0.095, 0.305, 0.13, 1, 1] };
  const onBelly = z => [1, -1].map(k => ({ x: k * B_BACK.hand[0], y: B_BACK.hand[1], z: B_BACK.hand[2] + z, w: 1, lay: 1 }));
  function lieDown(it) {
    const c = CATALOG[it.type], a = chibi.actor, sz = c.size[1], g = angle(it), low = c.at < 0.2;
    // on its back, the top of the head just short of the headboard: the back on the duvet (the big head's hair goes into
    // the pillow), the head end raised a little as on a pillow
    const top = surfaceAt(it, local(it, 0, 0.1), heightOf(it) + c.at), to = local(it, 0, -sz / 2 + 0.14 + dims.tall), rx = -B_BACK.pitch;
    to.y = top + dims.hip * 0.42;
    const p0 = a.position.clone(), r0 = a.rotation.y; p0.y = 0;
    const own = chibi.clips.Lie_Sleep !== chibi.clips.Idle;  // a sleeping clip of the user's own, once there is one: its arms stay as they are
    const asleep = () => {
      flex = own ? null : Object.assign(FLEX(), { hands: onBelly(0) });
      a.position.copy(to); a.rotation.set(rx, g, 0); rest.up = rest.asleep = true;
      ticks.add(dream); kick();
    };
    const e = edgeOf(it, true);
    rest = { it, kind: 'lie', back: p0.clone(), up: false, asleep: false, high: e.high, yaw: g + Math.atan2(e.out[0], e.out[1]) };   // yaw: which way it gets up again
    if (reduce.matches) { if (own) chibi.play('Lie_Sleep', 0, true); sfx.play(it.type + '_lie', { chan: 'body' }); asleep(); return; }
    standStill();
    const yawE = rest.yaw + Math.PI, turn = short(yawE - r0), bow = short(g + Math.PI - yawE);
    // the way of the hips, in the bed's own space: the edge, a bit further in, off the middle by the pillow, the middle
    const lie = new THREE.Vector3(0, dims.hip, 0).applyEuler(new THREE.Euler(rx, 0, 0)), zLie = -sz / 2 + 0.14 + dims.tall + lie.z, hLie = to.y + lie.y - top;
    const side = Math.sign(e.out[0] || e.x) || 1, xOff = side * 0.16;
    const P1 = [e.x + e.out[0] * -0.02, e.z + e.out[1] * -0.02], inset = e.high ? 0.27 : 0.13, P2 = [e.x - e.out[0] * inset, e.z - e.out[1] * inset], P3 = [xOff, zLie + 0.02], P4 = [0, zLie];
    const steps = Math.max(3, Math.round(Math.hypot(P3[0] - P2[0], P3[1] - P2[1]) / 0.12 + Math.abs(bow)));
    const tTurn = turnTime(turn), tDip = tTurn * 0.86, tPush = tDip + 0.27, tHop = tPush + 0.08, air = low ? 0.28 : 0.36, tOn = tHop + air;
    const tKick = tOn + (low ? 0.12 : 0.8), tKnee = tKick + 0.26, tCrawl = tKnee + steps * 0.23, tFlop = tCrawl + 0.36, tRoll = tFlop + 0.72, tEnd = tRoll + 1.15;
    const spring = (s, w, damp) => s > 0 ? Math.exp(-damp * s) * Math.sin(w * s) : 0;
    const part = (t, from, till) => THREE.MathUtils.clamp((t - from) / (till - from), 0, 1);
    const Q = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v = new THREE.Vector3();
    let heard = false;                                       // only the jump onto it is heard, not the roll (owner 2026-12-22)
    const step = t => {
      const f = flex = FLEX();
      // 1. facing the bed, down into the knees
      if (t < tHop) {
        let y = pivot(f, Math.min(1, t / tTurn), r0, turn);
        y -= crouch(f, t < tPush ? smooth((t - tDip) / 0.21) : Math.max(0, 1 - ((t - tPush) / 0.08) ** 2));
        a.position.set(p0.x, y, p0.z); return;
      }
      rest.up = true;
      // 2. what shape it is in, and where the hips are
      const first = low ? B_CRAWL : { ...B_HANG, h: B_HANG.h + e.high };   // over a footboard it hangs on that
      let S, x, z, yaw = yawE, roll = 0, lift = 0;
      const hop = part(t, tHop, tOn), knee = smooth(part(t, tKick, tKnee)), go = part(t, tKnee, tCrawl), flop = smooth(part(t, tCrawl, tCrawl + 0.24)), over = smooth(part(t, tFlop, tRoll));
      const mix2 = (A, B, k) => [A[0] + (B[0] - A[0]) * k, A[1] + (B[1] - A[1]) * k];
      const up0 = { h: dims.hip - top, pitch: 0, neck: 0, nod: 0, up: [0, 0], knee: [0, 0], foot: [0, 0], hand: [0.2, 0.52, 0.12, 0, 0] };
      if (t < tOn) {                                         // off the floor and over the edge, belly first
        const h = up0.h + (first.h - up0.h) * hop + 4 * (low ? 0.07 : 0.1) * hop * (1 - hop);
        S = blend(up0, first, smooth(hop)); S.h = h;
        const l = local(it, P1[0], P1[1]).lerp(p0, 1 - smooth(hop)); v.set(l.x, 0, l.z);
      } else {
        if (!heard) { heard = true; sfx.play(it.type + '_lie', { chan: 'body' }); }
        // the kicks pull it in by two heaves, then the knees come under it, then it crawls and turns to the pillow
        const kick = part(t, tOn, tKick), heave = (kick * 2 - Math.sin(kick * 4 * Math.PI) / (2 * Math.PI)) / 2;
        S = blend(first, B_CRAWL, knee);
        [x, z] = mix2(P1, P2, low ? kick : heave * 0.65 + knee * 0.35);
        if (!low && t < tKnee) {                             // the feet in the air behind it, one after the other
          const amp = Math.sin(Math.PI * Math.min(1, kick)) ** 0.6 * (1 - knee), ph = kick * 5 * Math.PI;
          for (const k of [0, 1]) { const m = Math.sin(ph + k * Math.PI); S.up[k] += (0.16 + 0.34 * m) * amp; S.knee[k] += (0.45 - 0.4 * m) * amp; }
          f.sway += 0.13 * Math.sin(ph) * amp; f.look += 0.12 * Math.sin(ph - 0.7) * amp;
        }
        if (go > 0) {
          const n = go * steps, pace = (n - 0.6 * Math.sin(2 * Math.PI * n) / (2 * Math.PI)) / steps;   // a small surge with every step
          [x, z] = mix2(P2, P3, pace); yaw = yawE + bow * smooth(go * 1.15);
          lift += 0.008 * Math.abs(Math.sin(Math.PI * n)) * (1 - flop);
        }
        if (flop > 0) S = blend(S, B_FLAT, flop);
        // over onto the back, the body lifted off the mattress on the way round, a knee and the arms drawn in
        if (over > 0) {
          S = blend(S, { ...B_BACK, h: hLie }, over); roll = -side * Math.PI * over; [x, z] = mix2(P3, P4, over);
          const b = Math.sin(Math.PI * over); lift += 0.13 * b; S.up[0] += 0.55 * b; S.knee[0] += 0.9 * b; S.up[1] += 0.25 * b; S.knee[1] += 0.5 * b;
        }
        const l = local(it, x, z); v.set(l.x, 0, l.z);
      }
      // it sinks in where it comes down on the mattress and sways up again
      const sink = -0.035 * spring(t - tOn, 14, 6.5) - 0.045 * spring(t - tCrawl - 0.13, 15, 7) - 0.05 * spring(t - tRoll + 0.1, 13, 6);
      Q.setFromAxisAngle(AY, yaw).multiply(q2.setFromAxisAngle(AX, S.pitch)).multiply(q2.setFromAxisAngle(AY, roll));
      v.y = top + S.h + lift + sink;
      a.quaternion.copy(Q); a.position.copy(v).sub(v.set(0, dims.hip, 0).applyQuaternion(Q));
      f.up = S.up; f.knee = S.knee; f.foot = S.foot; f.neck = S.neck; f.nod = S.nod - 0.1 * spring(t - tOn - 0.05, 11, 5) - 0.12 * spring(t - tCrawl - 0.18, 11, 5);
      // 3. the hands. On all fours each is planted on the mattress and stays there while the body goes over it
      const W4 = S.hand;
      f.hands = [1, -1].map((m, k) => ({ x: m * W4[0], y: W4[1], z: W4[2], w: W4[3], lay: W4[4] }));
      const crawl = knee * (1 - flop);
      if (crawl > 0) {
        const n = go * steps, ease4 = Math.min(1, n) * Math.min(1, steps - n);
        a.updateMatrixWorld(true);
        const fw = new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw));
        [1, -1].forEach((m, k) => {
          const ph = Math.PI * (n + k), out = -Math.cos(ph) * 0.055 * ease4, high = Math.max(0, Math.sin(ph)) * 0.05 * ease4;
          const h = a.localToWorld(new THREE.Vector3(m * 0.13, 0.441, 0)).addScaledVector(fw, 0.03 + out); h.y = top + 0.045 + high;
          a.worldToLocal(h);
          const o = f.hands[k]; f.hands[k] = blend(o, { x: h.x, y: h.y, z: h.z, w: 1, lay: 0 }, crawl);
          f.up[k] += Math.cos(ph) * 0.36 * ease4 * crawl; f.knee[k] += Math.max(0, -Math.sin(ph)) * 0.3 * ease4 * crawl;   // the other knee with it
        });
        f.sway += 0.1 * Math.cos(Math.PI * n) * ease4 * crawl; f.look -= 0.1 * Math.cos(Math.PI * n) * ease4 * crawl;
      }
      if (over > 0) {                                        // drawn in while it rolls, thrown out as it lands, then one hand after the other onto the belly
        [1, -1].forEach((m, k) => {
          const s = t - tRoll, open = smooth(part(over, 0.45, 1)) * (1 - smooth(part(s, 0.12 + k * 0.2, 0.62 + k * 0.2))), o = f.hands[k];
          const arc = Math.sin(Math.PI * part(s, 0.12 + k * 0.2, 0.62 + k * 0.2));
          f.hands[k] = blend(o, { x: m * 0.27, y: 0.37, z: 0.05, w: 1, lay: 0 }, open); f.hands[k].z += 0.06 * arc;
        });
        f.look = 0.16 * Math.sin(Math.PI * part(t, tRoll + 0.1, tRoll + 0.95)) * -side;   // the head finds its place on the pillow
      }
      if (own && over >= 1) for (const h of f.hands) h.w = 1 - smooth(part(t, tRoll, tEnd));
      if (own && over >= 1 && !rest.clip) { rest.clip = true; chibi.play('Lie_Sleep', 0.6, true); }
      if (t > tRoll + 0.55) rest.asleep = true;              // the eyes close
      if (t >= tEnd) { setMover(null); asleep(); }
    };
    setMover({ step });
  }
  // the side of a bed it gets up on: a free one it can walk away from, the nearer to where it climbed on; { k: which, z: along the bed, q: to stand }
  function sideOf(it, near) {
    const sx = CATALOG[it.type].size[0]; let best = null, bd = Infinity;
    for (const k of [-1, 1]) [0.34, 0.46, 0.22].forEach((z, n) => {
      for (let far = REACH + 0.04; far <= REACH + 0.37; far += 0.04) {
        const q = local(it, k * (sx / 2 + far), z);
        if (q.x < BODY || q.x > W - BODY || q.z < BODY || q.z > D - BODY || inside(q)) continue;
        const d = q.distanceTo(near) + n * 0.15;
        if (d < bd && wayRound(q, near, null)) { bd = d; best = { k, z, q }; }
        break;
      }
    });
    return best;
  }
  function wakeUp(was, { k: m, z, q }) {                     // m: 1 or -1, the side of the bed
    const it = was.it, c = CATALOG[it.type], a = chibi.actor, sx = c.size[0], yaw = angle(it) + m * Math.PI / 2, f0 = flex;
    const top = surfaceAt(it, local(it, 0, 0.1), heightOf(it) + c.at), out = local(it, m, 0).sub(local(it, 0, 0));
    const q0 = a.quaternion.clone(), sit = new THREE.Quaternion().setFromAxisAngle(AY, yaw), LEAN = Math.PI / 2 - 0.35;
    const onSide = r => sit.clone().multiply(new THREE.Quaternion().setFromAxisAngle(AZ, -m * r));   // facing out, the head toward the pillow by r
    // the hips: where they are, on the side nearer the edge, sitting on the edge
    const H0 = new THREE.Vector3(0, dims.hip, 0).applyQuaternion(q0).add(a.position), H1 = H0.clone().addScaledVector(out, sx / 2 - 0.3), H2 = local(it, m * (sx / 2 - 0.1), z);
    H1.y = top + 0.17; H2.y = top + dims.thigh * 0.36;
    const prop = local(it, m * (sx / 2 - 0.15), z - 0.26); prop.y = top + 0.045;   // where the lower hand pushes
    const tRoll = 0.62, tLegs = 1.02, tRise = 1.36, tSit = 1.92, tHop = 2.2, tLand = 2.5, tEnd = 3.05;
    const part = (t, from, till) => THREE.MathUtils.clamp((t - from) / (till - from), 0, 1), v = new THREE.Vector3(), H = new THREE.Vector3(), Q = new THREE.Quaternion();
    const spring = (s, w, damp) => s > 0 ? Math.exp(-damp * s) * Math.sin(w * s) : 0;
    const start = f0?.hands || [1, -1].map(n => ({ x: n * 0.2, y: 0.3, z: 0.05, w: 0, lay: 0 }));
    const finish = () => { limp(); a.rotation.set(0, yaw, 0); a.position.set(q.x, 0, q.z); unstick(); kick(); };
    let heard = false;
    if (chibi.clips.Lie_Sleep !== chibi.clips.Idle) chibi.play('Idle', 0.4);
    const step = t => {
      const f = flex = FLEX();
      // 1. the eyes open, close once more, and the head turns to the side it will get up on
      mover.shut = t > 0.26 && t < 0.38;
      const roll = smooth(part(t, tRoll, tLegs + 0.08)), legs = smooth(part(t, tLegs, tRise)), rise = smooth(part(t, tRise, tSit)), hop = part(t, tHop, tLand);
      f.look = m * 0.34 * smooth(part(t, 0.3, 0.6)) * (1 - roll) + (f0?.look || 0) * (1 - smooth(part(t, 0, 0.25)));
      // 2. onto its side with the knees drawn up, 3. the legs out over the edge and down, the body coming up after them
      Q.slerpQuaternions(q0, onSide(LEAN), roll); if (rise > 0) Q.copy(onSide(LEAN * (1 - rise)));
      const edge = smooth(part(t, tLegs - 0.06, tRise + 0.04)), y1 = H0.y + (H1.y - H0.y) * roll;   // to the very edge first, so the legs hang free of the mattress
      H.lerpVectors(H0, H1, roll).lerp(H2, edge); H.y = y1 + (H2.y - y1) * rise;
      H.y += 0.05 * Math.sin(Math.PI * roll) - 0.02 * spring(t - tSit + 0.06, 14, 7);
      const down = Math.sin(Math.PI * part(t, tRise - 0.1, tSit)), dangle = 0.16 * spring(t - tSit + 0.1, 11, 4);
      for (const n of [0, 1]) {
        f.up[n] = 0.95 * roll + 0.5 * legs; f.knee[n] = 1.15 * roll * (1 - legs) + 0.3 * legs + 1.1 * rise + (n ? -dangle : dangle);
      }
      f.leg = m * 0.75 * down;
      f.sway = -m * 0.16 * Math.sin(Math.PI * rise); f.nod = 0.16 * Math.sin(Math.PI * part(t, tRise + 0.2, tHop));   // the heavy head comes last
      f.lean = 0.1 * rise;
      if (t >= tRise && !heard) { heard = true; sfx.play(it.type + '_up', { chan: 'body' }); }
      // 4. off the edge: the feet reach the floor with the knees bent, then it stands up
      let left = 1;
      if (hop > 0) {
        left = 1 - smooth(hop);
        for (const n of [0, 1]) { f.up[n] *= left; f.knee[n] *= left; } f.lean *= left; f.nod *= left;
        const dip = hop < 1 ? smooth((hop - 0.3) / 0.7) : 1 - smooth(part(t, tLand + 0.03, tEnd - 0.12)), low = crouch(f, 0.85 * dip);
        v.set(q.x, dims.hip - low, q.z); H.lerp(v, smooth(hop)); H.y += 0.045 * Math.sin(Math.PI * hop);
        f.arm = 0.4 * Math.sin(Math.PI * part(t, tHop, tEnd));
      }
      a.quaternion.copy(Q); a.position.copy(H).sub(v.set(0, dims.hip, 0).applyQuaternion(Q));
      // the hands: off the belly, the lower one pushes it up from the mattress, then both beside it on the edge
      a.updateMatrixWorld(true);
      const push = smooth(part(t, tLegs - 0.1, tRise)) * (1 - smooth(part(t, tSit - 0.12, tSit + 0.12))), P = a.worldToLocal(prop.clone()), sat = smooth(part(t, tSit - 0.2, tSit + 0.1));
      f.hands = [1, -1].map((n, i) => {
        let h = blend(start[i], { x: n * 0.1, y: 0.4, z: 0.17, w: 1, lay: 0.4 }, roll);
        h = blend(h, { x: n * 0.2, y: 0.27, z: 0.03, w: 1, lay: 0 }, sat);
        if (n === m) h = blend(h, { x: P.x, y: P.y, z: P.z, w: 1, lay: 0 }, push);
        h.w *= left; return h;
      });
      if (t >= tEnd) { const next = mover.next; finish(); next?.(); }
    };
    setMover({ finish, step });
  }
  function getUp(now = false) {
    trip = null;                                             // anything else to do also ends a walk over to a piece
    if (!chibi) return;
    if (!rest) { if (now) mover?.finish?.(); else if (mover) mover.next = null; return; }
    const a = chibi.actor, was = rest, sat = was.kind === 'sit', off = was.up, to = was.back; rest = null;
    const by = was.asleep && !now && !reduce.matches && sideOf(was.it, to);
    if (by) { wakeUp(was, by); return; }                     // from its sleep, over a side; with both sides taken, the short way below
    if (off) { sfx.play(was.it.type + '_up', { chan: 'body' }); chibi.play('Idle', 0.3); }   // still on its feet: it only stops
    to.x = THREE.MathUtils.clamp(to.x, BODY, W - BODY); to.z = THREE.MathUtils.clamp(to.z, BODY, D - BODY); to.y = 0;
    const p0 = a.position.clone(), q0 = a.quaternion.clone(), q1 = new THREE.Quaternion().setFromAxisAngle(AY, sat || !off ? a.rotation.y : was.yaw), f0 = flex, k0 = pressed ? pressed.o.scale.y / pressed.y : 1;
    const finish = () => { limp(); a.quaternion.copy(q1); a.rotation.set(0, sat || !off ? a.rotation.y : was.yaw, 0); a.position.copy(to); unstick(); kick(); };
    if (now || reduce.matches) return finish();
    const T = off ? sat ? 0.44 : 0.62 : 0.16, fade = v => typeof v === 'number' ? v * left : v && (Array.isArray(v) ? v.map(fade) : { ...v, w: v.w * left });
    let left = 1;
    setMover({ finish, step: t => {
      const x = Math.min(1, t / T), k = smooth(x);
      left = 1 - k;
      a.position.lerpVectors(p0, to, k); if (off) a.position.y += Math.sin(Math.PI * x) * (sat ? 0.05 : 0.16 + (was.high || 0));   // off the seat with a small bounce, over the edge of the bed
      a.quaternion.slerpQuaternions(q0, q1, k);
      {
        flex = f0 ? Object.fromEntries(Object.entries(f0).map(([n, v]) => [n, fade(v)])) : FLEX();
        if (off) { const b = Math.sin(Math.PI * x); flex.lean += 0.3 * b; flex.arm += 0.35 * b; }
      }
      press(1 + (k0 - 1) * Math.exp(-8 * t) * Math.cos(15 * t));   // the cushion plumps up again
      if (x >= 1) { const next = mover?.next; finish(); next?.(); }
    } });
  }
  // ---------------------------------------------------------------- opening and shutting a window by hand (owner 2026-12-23)
  // A click walks the chibi to where its hands find the sash. Two sashes: it stands between them, takes both by their
  // edges and steps back as they come. One: it walks round with it, a hand on the edge to pull it, both to push it shut.
  // The slim one is walked along its rail; the pivot is pushed on one half to open, on the other to shut. The window
  // leads (moveWindows, and its sound), the feet and hands follow it. Everything below is in the window's own space:
  // x along the wall, z out into the room; t: 0 shut .. 1 open.
  const HEAD = 0.34;                                         // how far a sash keeps from the middle of the chibi
  function sashOf(it) {                                      // t -> [[hinge x, z, edge x, z]]
    const o = objs.get(it), far = CATALOG[it.type].open; if (!o || !far) return null;
    const at = n => o.getObjectByName(n)?.position, L = at('Door_L'), R = at('Door_R'), door = at('Door'), slide = o.getObjectByName('Slide'), pivot = at('Pivot');
    const arm = (h, len, a) => [h.x, h.z, h.x + len * Math.cos(a), h.z + Math.abs(len) * Math.sin(a)];
    if (L && R) return { kind: 'pair', at: t => [arm(L, -L.x - 0.02, far * smoother(t / 0.88)), arm(R, -R.x + 0.02, far * smoother((t - 0.12) / 0.88))] };
    if (door) return { kind: 'door', at: t => [arm(door, -2 * door.x - 0.02, far * smoother(t))] };
    if (slide) { const x0 = (slide.userData.x0 ??= slide.position.x) - 0.52, z = slide.position.z + 0.04; return { kind: 'slide', at: t => [[x0 - far * smoother(t) + 0.5, z, x0 - far * smoother(t), z]] }; }
    return pivot ? { kind: 'pivot', at: t => [arm(pivot, -0.41, far * smoother(t)), arm(pivot, 0.41, -far * smoother(t))] } : null;
  }
  function wayWith(it, opening) {                            // { pos(t), grips(t) }, or null where there is no room for it
    const sash = sashOf(it); if (!sash) return null;
    const N = 20, free = q => { const p = local(it, q[0], q[1]); return p.x >= BODY && p.x <= W - BODY && p.z >= BODY && p.z <= D - BODY && !inside(p); };
    const gap = (q, [ax, az, bx, bz]) => { const u = THREE.MathUtils.clamp(((q[0] - ax) * (bx - ax) + (q[1] - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2), 0, 1); return Math.hypot(q[0] - ax - u * (bx - ax), q[1] - az - u * (bz - az)); };
    const clear = (q, t, R = HEAD) => sash.at(t).every(g => gap(q, g) >= R - 0.02);
    const on = ([ax, az, bx, bz], k, off = 0) => { const l = Math.hypot(bx - ax, bz - az), side = Math.sign(bx - ax) || 1; return [ax + (bx - ax) * k - (bz - az) / l * off * side, az + (bz - az) * k + Math.abs(bx - ax) / l * off]; };
    const half = opening ? 1 : 0;                            // the pivot's: the half that goes out through the wall, or the one that came in
    const grips = t => { const g = sash.at(t); return sash.kind === 'pair' ? g.map(v2 => on(v2, 0.94, 0.02)) : sash.kind === 'pivot' ? [on(g[half], 0.88, 0.03), on(g[half], 0.5, 0.03)] : sash.kind === 'slide' ? [on(g[0], 1, 0.03), on(g[0], 0.78, 0.03)] : [on(g[0], 0.94, 0.03), on(g[0], 0.68, 0.03)]; };
    const table = list => ({ grips, kind: sash.kind, pos: t => { const v2 = THREE.MathUtils.clamp(t, 0, 1) * N, k = Math.min(N - 1, Math.floor(v2)), f = v2 - k; return [0, 1].map(c => list[k][c] * (1 - f) + list[k + 1][c] * f); } });
    for (let R = HEAD; R <= 0.92; R += 0.08) {               // farther out when a chest stands under it
      let list = [];
      for (let k = 0; k <= N; k++) {
        const t = k / N, g = sash.at(t);
        if (sash.kind === 'pair') { let z = g[0][1] + R; while (z < 1.4 && !clear([0, z], t, R)) z += 0.01; list.push([0, z]); }
        else if (sash.kind === 'pivot') list.push(opening ? [0.24, g[1][1] + R] : on(g[0], 0.7, R));
        else list.push(sash.kind === 'slide' ? [g[0][2] + 0.06, g[0][1] + R] : on(g[0], 0.78, R));
      }
      if (sash.kind === 'pair') { for (let k = 1; k <= N; k++) list[k][1] = Math.max(list[k][1], list[k - 1][1]); list = list.map((q, k) => [0, [-2, -1, 0, 1, 2].reduce((n, d2) => n + list[THREE.MathUtils.clamp(k + d2, 0, N)][1], 0) / 5]); }
      if (list.every((q, k) => free(q) && clear(q, k / N))) return table(list);
    }
    // no room to go along: from one spot the sash swings clear of, the nearest to it
    let best = null, bd = 1.5;
    for (let x = -1.6; x <= 1.6; x += 0.08) for (let z = 0.42; z <= 1.6; z += 0.08) {
      const q = [x, z], dd = [0, 0.4, 0.8].reduce((n, t) => n + Math.hypot(...grips(t)[0].map((v2, c) => v2 - q[c])), 0) / 3;
      if (dd < bd && free(q) && [0, 0.2, 0.35, 0.5, 0.65, 0.8, 1].every(t => clear(q, t))) { bd = dd; best = q; }
    }
    return best && table(Array(N + 1).fill(best));
  }
  const winT = it => winAt.get(lampKey(it))?.t || 0, opens = it => !winAt.get(lampKey(it))?.to;
  function handleWindow(it) {
    const opening = opens(it), way = chibi && dims && !reduce.matches && wayWith(it, opening), a = chibi.actor;
    const from = way && local(it, ...way.pos(winT(it)));
    if (!way || Math.hypot(from.x - a.position.x, from.z - a.position.z) > 0.3) { face(it); toggleWindow(it); return; }   // no way to it: from here
    endEmote(false); clearTimeout(waveT); walking = running = false; standStill();
    const S = ['L', 'R'].map(k => spot(chibi.skeleton.getBoneByName('UpperArm_' + k))), arm = spot(chibi.skeleton.getBoneByName('LowerArm_L')).distanceTo(S[0]) + spot(chibi.skeleton.getBoneByName('LowerArm_L')).distanceTo(spot(chibi.skeleton.getBoneByName('Hand_L')));
    const o = objs.get(it), low = o.getObjectByName('Door_L') || o.getObjectByName('Door') || o.getObjectByName('Slide') || o.getObjectByName('Pivot');
    const high = Math.max(new THREE.Box3().setFromObject(low).min.y + 0.07, S[0].y + 0.05);   // the hands: at the shoulder, or the foot of the sash
    const p0 = a.position.clone(), r0 = a.rotation.y; p0.y = 0;
    const aside = way.kind === 'pair' ? 0.25 : way.kind === 'door' && opening ? 0.95 : 0.6;   // turned a little to the camera: from straight behind, its head hides what the hands do
    let tilt = 0;
    const yawAt = t => { const q = way.pos(t), g = way.grips(t), n = g.length, m = g.reduce((v2, h) => [v2[0] + h[0] / n, v2[1] + h[1] / n], [0, 0]); const p = local(it, ...q), to = local(it, ...m); return Math.atan2(to.x - p.x, to.z - p.z) + tilt; };
    tilt = THREE.MathUtils.clamp(short(turned.nowYaw - yawAt(0)), -aside, aside);   // the same side all the way through
    const t0 = winT(it), turn = short(yawAt(t0) - r0), tTurn = turnTime(turn), tGo = tTurn + 0.24;
    const only = way.kind === 'door' && opening;             // pulled with the hand on the edge's side
    let went = false, freed = 0, done = 0, ph = 0, gait = 0, last = null, t1 = 0;
    // which hand takes what, as it will stand
    const side = (() => { const p = local(it, ...way.pos(t0)), c = Math.cos(r0 + turn), s = Math.sin(r0 + turn); return way.grips(t0).map(q => { const v2 = local(it, ...q); return (v2.x - p.x) * c - (v2.z - p.z) * s; }); })();
    const hands = side.length > 1 && !only ? (side[0] >= side[1] ? [0, 1] : [1, 0]) : side[0] >= 0 ? [0, null] : [null, 0];
    const finish = () => { limp(); a.position.y = 0; a.rotation.set(0, a.rotation.y, 0); unstick(); kick(); };
    setMover({ finish, step: t => {
      const dt = Math.max(1e-3, t - t1), f = flex = FLEX(); t1 = t;
      if (!went && t >= tGo) { went = true; if (opens(it) === opening) toggleWindow(it); }
      const now = winT(it), p = local(it, ...way.pos(now)), k = smooth(t / tTurn);
      let y = 0;
      if (t < tTurn) { y = pivot(f, t / tTurn, r0, turn); a.position.set(p0.x + (p.x - p0.x) * k, y, p0.z + (p.z - p0.z) * k); }
      else { a.position.set(p.x, 0, p.z); a.rotation.y += short(yawAt(now) - a.rotation.y) * Math.min(1, dt * 14); }
      // the feet keep up with it
      if (went && last) {
        const mx = p.x - last.x, mz = p.z - last.z, way2 = Math.hypot(mx, mz), ahead = Math.sign(mx * Math.sin(a.rotation.y) + mz * Math.cos(a.rotation.y)) || 1;
        gait += (Math.min(1, way2 / dt / 0.45) - gait) * Math.min(1, dt * 12); ph += way2 / 0.42 * ahead;
        for (const j of [0, 1]) { const w1 = (ph + j / 2) * Math.PI * 2; f.up[j] += 0.42 * Math.sin(w1) * gait + 0.12 * gait; f.knee[j] += 0.55 * Math.max(0, Math.cos(w1)) * gait + 0.14 * gait; }
        a.position.y = 0.012 * gait * Math.abs(Math.sin(ph * Math.PI * 2));
      }
      last = p;
      const still = went && !winMoving(it); if (still) freed = Math.min(1, freed + dt / 0.34);
      const take = smooth((t - tTurn * 0.6) / 0.26) * (1 - smooth(freed)), part = went ? Math.min(1, Math.abs(now - t0)) : 0, haul = Math.sin(Math.PI * Math.min(1, part * 1.15));
      // leaning in to reach it, back to pull, into it to push
      const pull = opening && way.kind !== 'pivot' && way.kind !== 'slide';
      const heave = Math.sin(Math.PI * THREE.MathUtils.clamp((t - tGo + 0.12) / 0.34, 0, 1));   // a small bend of the knees as it takes the weight
      a.position.y -= crouch(f, 0.3 * heave);
      f.lean += 0.14 * take * (1 - haul) + (pull ? -0.26 : 0.24) * haul * (1 - freed); f.nod -= 0.12 * take + (pull ? -0.1 : 0.1) * haul * (1 - freed);
      a.updateMatrixWorld(true);
      const g = way.grips(now).map(q => { const v2 = local(it, ...q); v2.y = high; return a.worldToLocal(v2); });
      f.hands = hands.map((n, j) => {
        if (n === null) return { x: 0, y: 0, z: 0, w: 0, lay: 0 };
        const d1 = g[n].distanceTo(S[j]) / arm;              // out of its reach: the arm lets go
        return { x: g[n].x, y: g[n].y, z: g[n].z, w: take * (1 - 0.85 * smooth((d1 - 2.6) / 0.8)), lay: 0 };
      });
      if (freed >= 1) { done += dt; if (done > 0.05) { const next = mover?.next; finish(); next?.(); } }
    } });
  }
  // asleep: a soft z now and then off the forehead, and a bubble at the nose that swells as it breathes out and draws in
  // as it breathes in (none with less motion)
  const zTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'); g.font = '700 92px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    g.lineWidth = 18; g.strokeStyle = 'rgba(66,78,130,.9)'; g.strokeText('z', 64, 68); g.fillStyle = '#fff'; g.fillText('z', 64, 68);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const dropTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), f = g.createRadialGradient(64, 64, 10, 64, 64, 58);
    f.addColorStop(0, 'rgba(190,224,255,.45)'); f.addColorStop(0.7, 'rgba(140,198,248,.6)'); f.addColorStop(1, 'rgba(84,152,222,.9)');
    g.fillStyle = f; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill();
    g.lineWidth = 4; g.strokeStyle = 'rgba(84,146,208,.9)'; g.beginPath(); g.arc(64, 64, 57, 0, 7); g.stroke();
    g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(43, 40, 14, 9, -0.75, 0, 7); g.fill();
    g.fillStyle = 'rgba(255,255,255,.6)'; g.beginPath(); g.arc(86, 88, 5, 0, 7); g.fill();
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const zs = [], BREATH = 2.1;                               // radians a second: a breath every 3 s
  let zWait = 0.6, snore = 0, drop = null;                   // drop: { s: the sprite, born, r: its size now, gone: since it burst }
  function dream(dt) {
    const asleep = rest?.asleep && !reduce.matches, head = chibi?.skeleton.getBoneByName('Head');
    const breath = Math.sin((snore += dt) * BREATH);         // 1: breathed in
    if (asleep && flex?.hands && !mover) { flex.hands = onBelly(0.006 * breath); flex.lean = -0.012 * breath; }   // the belly goes up and down under the hands
    if (asleep && !drop && head && dims.nose) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dropTex, transparent: true, depthWrite: false }));
      s.scale.setScalar(0.001); group.add(s); drop = { s, born: 0, r: 0, gone: 0 };
    }
    if (drop) {
      const u = drop; u.born += dt;
      if (asleep) {
        const out = smooth((1 - Math.sin(snore * BREATH - 0.35)) / 2);   // a little behind the belly
        u.r = (0.016 + 0.052 * out) * smooth(u.born / 1.2);
        const wob = 0.045 * out * Math.sin(u.born * 9);      // thin as it is, it trembles when it is big
        u.s.scale.set(u.r * 2 * (1 + wob), u.r * 2 * (1 - wob), 1);
        const p = head.localToWorld(dims.nose.clone()), way = head.localToWorld(dims.nose2.clone()).sub(p).normalize();
        u.s.position.copy(p).addScaledVector(way, u.r * 0.92);
      } else {                                               // awake: it bursts
        u.gone += dt; const q = Math.min(1, u.gone / 0.14);
        u.s.scale.setScalar(u.r * 2 * (1 + 0.5 * q)); u.s.material.opacity = 1 - q;
        if (q >= 1) { u.s.removeFromParent(); u.s.material.dispose(); drop = null; }
      }
    }
    if (asleep && (zWait -= dt) <= 0 && zs.length < 3) {
      zWait = 1.15;
      const p = head && dims.brow ? head.localToWorld(dims.brow.clone()) : chibi.actor.position.clone();
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: zTex, transparent: true, depthWrite: false, opacity: 0 }));
      s.position.copy(p); s.scale.setScalar(0.001); s.userData = { t: 0, x: p.x, z: p.z, y: p.y + 0.02, k: Math.random() < 0.5 ? -1 : 1 };
      group.add(s); zs.push(s);
    }
    for (let k = zs.length - 1; k >= 0; k--) {
      const s = zs[k], u = s.userData; u.t += dt;
      const q = u.t / 2.4;
      s.position.set(u.x + Math.sin(q * 5) * 0.04 * u.k, u.y + q * 0.42, u.z); s.scale.setScalar(0.13 + q * 0.14);
      s.material.opacity = Math.min(1, q * 5) * Math.min(1, (1 - q) * 3) * 0.95;
      if (q >= 1 || !asleep && s.material.opacity <= 0.02) { s.removeFromParent(); s.material.dispose(); zs.splice(k, 1); }
      else if (!asleep) s.material.opacity *= 0.85;
    }
    if (!asleep && !zs.length && !drop) { ticks.delete(dream); zWait = 0.6; snore = 0; }
  }

  const step = new THREE.Vector3();
  function move(dt) {
    if (!chibi || view) return;
    let x = stick.x, y = stick.y;
    if (keys.has('u')) y += 1; if (keys.has('d')) y -= 1;
    if (keys.has('r')) x += 1; if (keys.has('l')) x -= 1;
    const amount = Math.min(1, Math.hypot(x, y));
    if (amount >= 0.15) trip = null;                         // the keys or the stick take over from a walk to a piece
    else if (trip) { travel(dt); return; }
    if (rest || mover) { if (amount < 0.15) return; getUp(true); }   // a move gets it up first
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

  // a click on a piece out of reach: the chibi walks over first (runs if it is a tile or more away), then uses it
  let trip = null;                                           // { it, act, to, via, run, best, stuck, front, use: false when it only gets near }
  // a seat is used from its front, a bed from an edge, a window from where its sash is held: the free spots there, [{ q, more }]
  // (more: how much farther it may walk before it takes that one)
  function frontsOf(it) {
    if (CATALOG[it.type].use === 'bed') return edgesOf(it).map(e => ({ q: e.q, more: e.high ? 1e3 : 0 }));
    if (isWin(it)) { const way = wayWith(it, opens(it)); return way ? [{ q: local(it, ...way.pos(winT(it))), more: 0 }] : []; }
    const near = CATALOG[it.type].size[1] / 2 + REACH + 0.04, got = [];
    for (const lx of nearEnd(it)) for (let out = 0; out <= 0.36; out += 0.04) {
      const q = local(it, lx, near + out);
      if (q.x >= BODY && q.x <= W - BODY && q.z >= BODY && q.z <= D - BODY && !inside(q)) got.push({ q, more: out });
    }
    return got;                                              // none: a table or a wall there, it is used from the side
  }
  // the straight line from u to v2 misses the box
  function misses(u, v2, b) {
    let t0 = 0, t1 = 1;
    for (const [from, d, lo, hi] of [[u.x, v2.x - u.x, b.x0, b.x1], [u.z, v2.z - u.z, b.z0, b.z1]]) {
      if (Math.abs(d) < 1e-9) { if (from <= lo || from >= hi) return true; continue; }
      const m = (lo - from) / d, n = (hi - from) / d; t0 = Math.max(t0, Math.min(m, n)); t1 = Math.min(t1, Math.max(m, n));
    }
    return t0 >= t1;
  }
  // every way from p, round the furniture: shortest lines over its free corners (Dijkstra, once for all the places asked for).
  // to(q): { d: how far to walk, line: the corners on the way }, or null: no way
  function waysFrom(p) {
    const within = (q, b) => q.x > b.x0 && q.x < b.x1 && q.z > b.z0 && q.z < b.z1;
    const solid = placed.filter(o => CATALOG[o.type].kind !== 'rug' && !hostOf(o)), walls = solid.map(o => boxOf(o, REACH - 0.02));
    const start = { x: p.x, z: p.z, d: 0, in: walls.filter(b => within(p, b)) }, nodes = [start], known = [];   // in: standing in a piece, it may walk out of it
    const clear = (u, v2) => walls.every(b => misses(u, v2, b) || (u.in && u.in.includes(b)));
    for (const o of solid) {
      const b = boxOf(o), can = q => q.x >= BODY && q.x <= W - BODY && q.z >= BODY && q.z <= D - BODY && !inside(q);
      for (const [x, sx] of [[b.x0, -1], [b.x1, 1]]) for (const [z, sz] of [[b.z0, -1], [b.z1, 1]]) {   // a little off the corner, or right on it where it is that tight
        const q = [0.02, 0.0005].flatMap(m => [0.02, 0.0005].map(n => ({ x: x + sx * (REACH + m), z: z + sz * (REACH + n), d: Infinity }))).find(can); if (q) nodes.push(q);
      }
    }
    for (;;) {
      let n = null; for (const q of nodes) if (!q.done && q.d < (n ? n.d : Infinity)) n = q;
      if (!n) break;
      n.done = true; known.push(n);
      for (const q of nodes) { if (q.done) continue; const d = n.d + Math.hypot(q.x - n.x, q.z - n.z); if (d < q.d && clear(n, q)) { q.d = d; q.from = n; } }
    }
    return {
      to(q, under = Infinity) {                              // under: only a way shorter than this is of use
        let last = null, bd = under;
        for (const n of known) {                             // the nearest first
          if (n.d >= bd) break;
          const d = n.d + Math.hypot(q.x - n.x, q.z - n.z); if (d < bd && clear(n, q)) { bd = d; last = n; }
        }
        if (!last) return null;
        const line = []; for (let n = last; n !== start; n = n.from) line.unshift(new THREE.Vector3(n.x, 0, n.z));
        return { d: bd, line };
      },
    };
  }
  const wayRound = (p, to, none = []) => waysFrom(p).to(to)?.line || none;   // [] : straight on; none: what to answer when there is no way at all
  // nothing of a partition wall between p and the piece: it is never used through one
  function openTo(p, it) {
    const b = boxOf(hostOf(it) || it), q = { x: THREE.MathUtils.clamp(p.x, b.x0, b.x1), z: THREE.MathUtils.clamp(p.z, b.z0, b.z1) };
    return placed.every(o => !isWall(o) || o === it || misses(p, q, boxOf(o, -0.005)));
  }
  function goTo(it, act, side = false) {
    if (!chibi) return;
    if (rest?.it === it) return;
    if (rest) getUp();                                       // off this one first, then over to the other
    if (mover) { mover.next = () => goTo(it, act, side); return; }
    const p = chibi.actor.position, b = boxOf(hostOf(it) || it, REACH + 0.06), cl = THREE.MathUtils.clamp, seat = /^(seat|bed|window)$/.test(CATALOG[it.type].use);
    const ways = waysFrom(p);
    const set = (q, way, more) => {
      endEmote(false); clearTimeout(waveT);
      const line = [...way.line, new THREE.Vector3(q.x, 0, q.z)];
      trip = { it, act, to: line.shift(), via: line, run: way.d >= TILE && !!chibi.clips.Run_InPlace, best: Infinity, stuck: 0, side: null, aside: 0, tries: 0, ...more };
      kick();
    };
    // of these spots, the one with the shortest walk
    const pick = spots => {
      let got = null, bd = Infinity;
      for (const { q, more } of spots) {
        if (Math.hypot(q.x - p.x, q.z - p.z) + more >= bd || !openTo(q, it)) continue;
        const way = ways.to(q, bd - more); if (way) { bd = way.d + more; got = { q, way }; }
      }
      return got;
    };
    const front = seat && !side ? pick(frontsOf(it)) : null;
    if (front) {
      if (front.way.d < 0.08) { trip = null; act(); return; }
      set(front.q, front.way, { front: true }); return;
    }
    if (p.x >= b.x0 - 0.12 && p.x <= b.x1 + 0.12 && p.z >= b.z0 - 0.12 && p.z <= b.z1 + 0.12 && openTo(p, it)) { trip = null; if (!seat) face(it); act(); return; }
    // where to stand: a free spot round the piece's edge (not inside a table that stands beside it)
    const spots = [];
    const room = q => ({ x: cl(q.x, BODY, W - BODY), z: cl(q.z, BODY, D - BODY) });
    for (let k = 0; k <= 40; k++) {
      const u = k / 40;
      for (const q of [{ x: b.x0 + (b.x1 - b.x0) * u, z: b.z0 - 0.04 }, { x: b.x0 + (b.x1 - b.x0) * u, z: b.z1 + 0.04 },
        { x: b.x0 - 0.04, z: b.z0 + (b.z1 - b.z0) * u }, { x: b.x1 + 0.04, z: b.z0 + (b.z1 - b.z0) * u }].map(room)) if (!inside(q)) spots.push({ q, more: 0 });
    }
    const spot = pick(spots);
    if (spot) { set(spot.q, spot.way); return; }
    // walled in: as near as it gets. A stand can be looked at from there, and a piece with others against every side is used from there; anything else only when it is all but in reach
    const box = boxOf(hostOf(it) || it), gap = q => Math.hypot(q.x - cl(q.x, box.x0, box.x1), q.z - cl(q.z, box.z0, box.z1)), all = [{ q: { x: p.x, z: p.z }, g: gap(p) }];
    for (let x = BODY; x <= W - BODY + 1e-6; x += 0.2) for (let z = BODY; z <= D - BODY + 1e-6; z += 0.2) { const q = { x, z }, g = gap(q); if (g < all[0].g && !inside(q)) all.push({ q, g }); }
    all.sort((m, n) => m.g - n.g);
    for (const { q, g } of all) { const way = ways.to(q); if (way) { set(q, way, { use: !!slotsOf(it) || !spots.length || (g < 0.6 && openTo(q, it)) }); return; } }
  }
  function face(it) { const a = chibi.actor; a.rotation.y = Math.atan2(it.x - a.position.x, it.z - a.position.z); }
  function travel(dt) {
    const a = chibi.actor, t = trip, dx = t.to.x - a.position.x, dz = t.to.z - a.position.z, far = Math.hypot(dx, dz);
    const stop = there => {                                  // there (it uses the piece), or no way round (it just stops, looking at it)
      const use = there && t.use !== false; if (there && !use) face(t.it);
      trip = null; walking = running = false; chibi.play('Idle', 0.2); chibi.mixer.timeScale = 1;
      if (use && placed.includes(t.it)) { if (!/^(seat|bed|window)$/.test(CATALOG[t.it.type].use)) face(t.it); t.act(); }   // a seat, a bed, a window: it turns by itself
      kick();
    };
    if (t.via.length && far < 0.05) { t.to = t.via.shift(); t.best = Infinity; t.stuck = 0; return; }   // round the corner
    if (far < 0.05) return stop(true);
    if (t.aside > 0) t.aside -= dt;                          // stepping round something in the way
    else if (far < t.best - 0.005) { t.best = far; t.stuck = 0; } else t.stuck += dt;
    if (t.stuck > 0.4) {
      if (!t.via.length && far < (t.front ? 0.15 : 0.45)) return stop(true);   // close enough to reach it
      if (t.tries >= 4 && t.front) { walking = running = false; chibi.play('Idle', 0.2); goTo(t.it, t.act, true); return; }   // no way to its front: from any side
      if (t.tries >= 4) return stop(!!slotsOf(t.it));        // walled in: never used from across the room, but a stand can be looked at from there
      // a side step, square to the way it wants to go: the side with room, the other side the next time
      const sx = -dz / far, sz = dx / far, sign = t.tries % 2 ? -1 : 1, p = a.position;
      const free = k => { const q = { x: p.x + sx * k * 0.35, z: p.z + sz * k * 0.35 }; return q.x > BODY && q.x < W - BODY && q.z > BODY && q.z < D - BODY && !inside(q); };
      const k = free(sign) ? sign : free(-sign) ? -sign : sign;
      t.side = [sx * k, sz * k]; t.aside = 0.45; t.tries++; t.stuck = 0; t.best = Infinity;
    }
    if (t.aside > 0) step.set(t.side[0] * 0.85 + dx / far * 0.15, 0, t.side[1] * 0.85 + dz / far * 0.15).normalize();
    else step.set(dx / far, 0, dz / far);
    a.position.addScaledVector(step, Math.min(far, (t.run ? RUN.speed : WALK.speed) * dt));
    a.position.x = THREE.MathUtils.clamp(a.position.x, BODY, W - BODY);
    a.position.z = THREE.MathUtils.clamp(a.position.z, BODY, D - BODY);
    pushOut(a.position);
    let turn = Math.atan2(step.x, step.z) - a.rotation.y; turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    a.rotation.y += turn * Math.min(1, dt * 12);
    if (!walking || t.run !== running) {
      walking = true; running = t.run;
      chibi.play(t.run ? 'Run_InPlace' : 'Walk_InPlace', 0.18).setEffectiveTimeScale(t.run ? RUN.rate : WALK.rate);
    }
    chibi.mixer.timeScale = 1;
  }

  // the chibi never stands inside a piece: pushed out the short way, and after a layout change moved to a free spot
  function pushOut(p) {
    for (const it of placed) {
      if (CATALOG[it.type].kind === 'rug') continue;         // walked over
      const b = boxOf(it, REACH);
      if (p.x <= b.x0 || p.x >= b.x1 || p.z <= b.z0 || p.z >= b.z1) continue;
      const m = [[p.x - b.x0, 'x', b.x0], [b.x1 - p.x, 'x', b.x1], [p.z - b.z0, 'z', b.z0], [b.z1 - p.z, 'z', b.z1]]
        .filter(([, ax, to]) => ax === 'x' ? to >= BODY && to <= W - BODY : to >= BODY && to <= D - BODY)
        .sort((u, v2) => u[0] - v2[0])[0];
      if (m) p[m[1]] = m[2];
    }
  }
  const inside = p => placed.some(it => { if (CATALOG[it.type].kind === 'rug') return false; const b = boxOf(it, REACH); return p.x > b.x0 && p.x < b.x1 && p.z > b.z0 && p.z < b.z1; });
  function unstick() {
    if (!chibi || rest) return;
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
        const at = (u, v) => [x + u * c + v * s, y + 0.002, z - u * s + v * c], hx = sx / 2, win = isWin(it), hz = win ? sz : sz / 2, bz = win ? 0.01 : -hz;
        const p = [at(-hx, bz), at(hx, bz), at(hx, hz), at(-hx, hz)];
        put(shape, [...p.map((q, k) => [...q, ...p[(k + 1) % 4]]), [...at(0, hz), ...at(0, hz + 0.16)]]);
        mesh.visible = !isWall(it) && !win;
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
  // pieces put down to try, past what is owned: 완료 asks about them (a trial takes the place of an owned one put away)
  const unbought = () => {
    const over = {}, out = []; for (const it of placed) over[it.type] = (over[it.type] || 0) + 1;
    for (const t in over) over[t] -= owned[t] || 0;
    for (const it of placed.slice().reverse()) if (it.trial && over[it.type] > 0) { over[it.type]--; out.push(it); }
    return out;
  };
  const report = () => onEdit?.({ on: edit.on, holding: edit.held?.type || null, fine: edit.held ? loose(edit.held.type) : false,
    turns: edit.held ? !isWall(edit.held) && !isWin(edit.held) : false, picked: view?.kind === 'piece' ? { type: view.item.type, on: ridersOf(view.item).length, unpaid: unbought().includes(view.item) } : null,
    valid: edit.valid, left: ownedLeft() });
  // where the held piece would go for a floor point, and whether it may
  const isWall = it => CATALOG[it.type]?.kind === 'wall';
  const isRug = it => CATALOG[it.type]?.kind === 'rug';
  // furniture near a wall (the room's or a 가벽) goes flush against it; one a little way into a 가벽 is pushed out the side
  // its middle is on
  const NEAR = 0.15, GAP = 0.02;
  function flush(it) {
    const [hx, hz] = half(it), cl = THREE.MathUtils.clamp;
    it.x = cl(it.x, hx + GAP, W - hx - GAP); it.z = cl(it.z, hz + GAP, D - hz - GAP);
    if (it.x - hx < NEAR) it.x = hx + GAP;
    if (it.z - hz < NEAR) it.z = hz + GAP;
    for (const o of placed) {
      if (o === it || !(isWall(o) || (isWin(o) && level(it, o)))) continue;   // and in front of a window it would stand in
      const wb = boxOf(o), alongZ = o.ry & 1;                // alongZ: the wall runs along z, its faces look along x
      const [c, h, lo, hi, s0, s1, sh] = alongZ ? [it.x, hx, wb.x0, wb.x1, wb.z0, wb.z1, hz] : [it.z, hz, wb.z0, wb.z1, wb.x0, wb.x1, hx];
      const side = alongZ ? it.z : it.x;
      if (side + sh <= s0 || side - sh >= s1) continue;      // not alongside this wall
      let to = null;
      if (c >= (lo + hi) / 2) { const gap = c - h - hi; if (gap > -h && gap < NEAR) to = hi + GAP + h; }
      else if (!isWin(o)) { const gap = lo - (c + h); if (gap > -h && gap < NEAR) to = lo - GAP - h; }
      if (to !== null) { if (alongZ) it.x = to; else it.z = to; }
    }
    it.x = cl(it.x, hx + GAP, W - hx - GAP); it.z = cl(it.z, hz + GAP, D - hz - GAP);
  }
  // a window hangs on the room's two walls only (owner: not on a 가벽)
  const faces = [{ ry: 0, line: 0, lo: 0.02, hi: W - 0.02 }, { ry: 1, line: 0, lo: 0.02, hi: D - 0.02 }];
  function hang(it, f, along) {
    const h = CATALOG[it.type].size[0] / 2, a = THREE.MathUtils.clamp(Math.round(along / PROP_GRID) * PROP_GRID, f.lo + h, f.hi - h);
    it.ry = f.ry; it.rf = 0; it.x = it.gx = f.ry ? f.line : a; it.z = it.gz = f.ry ? a : f.line;
    return f.hi - f.lo >= h * 2 && allowed(it);
  }
  function snap(it, px, pz) {
    const [hx, hz] = half(it);
    if (isWin(it)) {                                         // the nearest wall face
      let best = null, bd = Infinity;
      for (const f of faces) {
        const u = f.ry ? pz : px, v2 = f.ry ? px : pz, dd = Math.hypot(Math.max(f.lo - u, 0, u - f.hi), v2 - f.line) - (f.ry === (it.ry & 1) ? 0.001 : 0);
        if (dd < bd) { bd = dd; best = f; }
      }
      return hang(it, best, best.ry ? pz : px);
    }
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
    if (CATALOG[it.type].kind === 'furniture') {           // the 5 cm grid like everything else, flush to a wall when near one
      it.gx = THREE.MathUtils.clamp(Math.round(px / PROP_GRID) * PROP_GRID, 0, W);
      it.gz = THREE.MathUtils.clamp(Math.round(pz / PROP_GRID) * PROP_GRID, 0, D);
      it.x = it.gx; it.z = it.gz; flush(it);
    } else {
      // on the grid, inside the room or, over a piece with a flat top, inside that top
      const clamp = THREE.MathUtils.clamp, inner = (v, lo, hi, h) => hi - lo > h * 2 ? clamp(v, lo + h, hi - h) : (lo + hi) / 2;
      const set = host => {
        const b = host ? boxOf(host) : { x0: 0.01, x1: W - 0.01, z0: 0.01, z1: D - 0.01 };
        it.gx = clamp(Math.round(px / PROP_GRID) * PROP_GRID, b.x0, b.x1);   // the grid point it was aimed at: the next step starts here
        it.gz = clamp(Math.round(pz / PROP_GRID) * PROP_GRID, b.z0, b.z1);
        it.x = inner(it.gx, b.x0, b.x1, hx); it.z = inner(it.gz, b.z0, b.z1, hz);
      };
      const host = CATALOG[it.type].floor || isRug(it) ? null : hostAt(px, pz); set(host);   // a rug: on the floor, on the 5 cm grid
      if (!host && hostOf(it)) set(hostOf(it));              // rounded over the edge of a chest: then it is on it
    }
    return allowed(it);
  }
  // furniture a new 가벽 would cut only a little into (its back by the line): it steps off the wall's face once the wall is down
  const backedOn = (fu, wl) => {
    if (CATALOG[fu.type].kind !== 'furniture' || (isWin(wl) && !level(fu, wl))) return false;
    const fb = boxOf(fu), wb = boxOf(wl); if (!hit(boxOf(fu, GAP + 0.005), wb)) return false;
    const pen = wl.ry & 1 ? Math.min(fb.x1 - wb.x0, wb.x1 - fb.x0) : Math.min(fb.z1 - wb.z0, wb.z1 - fb.z0);
    return pen < 0.35;
  };
  // whether a piece has room to step out from behind a new window
  function stepsOut(fu, wn) {
    const t = { ...fu }, wb = boxOf(wn), [hx, hz] = half(t), on = ridersOf(fu);
    if (wn.ry & 1) t.x = wb.x1 + GAP + hx; else t.z = wb.z1 + GAP + hz;
    const b = boxOf(t, -0.005);
    return b.x1 <= W && b.z1 <= D && !placed.some(o => o !== fu && !on.includes(o) && !isRug(o) && level(t, o) && hit(b, boxOf(o, -0.005)));
  }
  // a wide stand up on a smaller top reaches past it: not through a wall, not into what stands beside
  const reaches = it => slotsOf(it) > 1;
  function pokes(it, host, y) {
    const b = boxOf(it, -0.005), y1 = y + CATALOG[it.type].h;
    return b.x0 < 0 || b.z0 < 0 || b.x1 > W || b.z1 > D || placed.some(o => {
      if (o === it || o === host || isRug(o) || hostOf(o) === host) return false;
      const [o0, o1] = spanOf(o); return y < o1 - 0.005 && o0 < y1 - 0.005 && hit(b, boxOf(o, -0.005));
    });
  }
  function allowed(it) {
    const up = hostOf(it);
    if (up && reaches(it) && pokes(it, up, CATALOG[up.type].top)) return false;
    if (up && CATALOG[up.type].top + (CATALOG[it.type].h || 0) > WALL_H) return false;   // it would stick out over the walls: the 9칸 on a bookcase or a wardrobe
    if (it.riders?.some(r => reaches(r) && pokes(carry(r, it.from, it), it, CATALOG[it.type].top))) return false;
    const wall = isWall(it), win = isWin(it), b = boxOf(it, -0.005), host = hostOf(it), rug = isRug(it);
    for (const o of placed) {
      if (o === it || o === host) continue;
      if (rug) { if ((isWall(o) || isRug(o)) && hit(b, boxOf(o, -0.005))) return false; continue; }   // a rug goes under any piece; not over another rug, not through a 가벽
      if (isRug(o)) continue;                                // and anything stands on it
      if (host && hostOf(o) !== host) continue;              // up on a piece only its neighbours up there are in the way
      const oWall = isWall(o);
      if (wall && oWall) {                                    // walls meet at their ends; only the same edge twice is refused
        if ((o.ry & 1) === (it.ry & 1) && Math.abs(o.x - it.x) < 0.01 && Math.abs(o.z - it.z) < 0.01) return false;
        continue;
      }
      if (wall && backedOn(o, it)) continue;
      if (win && backedOn(o, it)) { if (stepsOut(o, it)) continue; return false; }
      if (win && hostOf(o) && backedOn(hostOf(o), it)) continue;   // it steps out with the chest it is on
      if ((win || isWin(o)) && !level(it, o)) continue;       // over it or under it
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
      o.material = o.material.clone(); sunny.sky(o.material);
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
  // a held window: the spot on the wall under the pointer (off the walls: the floor, and the wall nearest to it)
  function wallAt() {
    let best = null, bt = Infinity; const { origin: o, direction: q } = ray.ray;
    for (const f of faces) {
      const t = f.ry ? (f.line - o.x) / q.x : (f.line - o.z) / q.z; if (!(t > 0) || t >= bt) continue;
      const u = f.ry ? o.z + q.z * t : o.x + q.x * t, y = o.y + q.y * t;
      if (y < 0 || y > WALL_H || u < f.lo - 0.05 || u > f.hi + 0.05) continue;
      bt = t; best = f.ry ? { x: f.line, z: u } : { x: u, z: f.line };
    }
    return best;
  }
  function aimAt(e) {                                        // where the held piece should go: a prop over a chest means its top
    const p = floorAt(e);
    if (isWin(edit.held)) return wallAt() || p;
    if (CATALOG[edit.held.type].kind !== 'prop' || CATALOG[edit.held.type].floor) return p;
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
  canvas.addEventListener('pointerup', sfx.wake);            // before the click is acted on, below
  // outside placement mode: a stand under the pointer shows it can be opened; a click on it brings the camera close
  const usable = e => { const it = pieceAt(e); return it && (slotsOf(it) || CATALOG[it.type].use) ? it : null; };
  canvas.addEventListener('pointermove', e => {
    if (rack()) { hoverSlot(e); return; }
    if (edit.on || view || grow.on || e.pointerType !== 'mouse') return;
    canvas.style.cursor = usable(e) ? 'pointer' : '';
  });
  canvas.addEventListener('pointerup', e => {
    if (rack()) {
      if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 8) return;
      const k = slotAt(e); if (k >= 0) api.slot(k);
      return;
    }
    if (edit.on || view || grow.on || !downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 8) return;
    const it = usable(e);
    if (!it) { trip = null; getUp(); return; }               // a click anywhere else gets the chibi up (or stops its walk)
    const use = CATALOG[it.type].use;
    if (use === 'window' && !chibi) { toggleWindow(it); return; }
    canvas.style.cursor = '';
    goTo(it, () => {
      if (use === 'light') toggleLamp(it);
      else if (use === 'window') handleWindow(it);
      else if (use === 'seat' || use === 'bed') restOn(it);
      else if (slotsOf(it)) api.focus(it); else api.dress(it);
    });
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
    const it = pieceAt(e);                                   // a placed piece: straight into the hand (취소 puts it back, 회수 bags it)
    if (it) api.grab(it);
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
    if (rack() && e.key.startsWith('Arrow') && !typing(e) && !e.defaultPrevented) {   // from place to place
      e.preventDefault();
      const n = slotsOf(view.item), row = mountsOf(objs.get(view.item)).filter((m, _, l) => Math.abs(m.position.y - l[0].position.y) < 0.01).length;
      const to = view.slot == null ? 0 : view.slot + ({ ArrowRight: 1, ArrowLeft: -1, ArrowDown: row, ArrowUp: -row })[e.key];
      if (to >= 0 && to < n) api.slot(to);
      return;
    }
    if (!edit.on || typing(e)) return;
    if (e.key === 'Escape' && edit.held) { e.preventDefault(); api.cancelHold(); }
    else if ((e.code === 'KeyR' || e.code === 'KeyQ') && edit.held && !e.ctrlKey && !e.metaKey && !e.altKey) {   // R turns right, Q left; by key, so 한글 mode works too
      e.preventDefault(); const dir = e.code === 'KeyR' ? 1 : -1;
      if (e.shiftKey) api.turnFine(dir); else api.rotate(dir);
    }
    else if (edit.held && e.key.startsWith('Arrow') && !typing(e)) {   // keys move the held piece too
      e.preventDefault();
      const it = edit.held, st = isWall(it) ? TILE : PROP_GRID;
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
  // ---- a stand with several places: first the whole of it (view.slot null), a click on a place goes up to that one
  const rack = () => view?.kind === 'stand' && slotsOf(view.item) > 1;
  const slotM = new THREE.Matrix4(), slotRay = new THREE.Ray(), slotP = new THREE.Vector3(), SLOT = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  function slotAt(e) {                                       // the place under the pointer: the nearest one the ray goes through
    floorAt(e);
    let best = -1, near = Infinity;
    mountsOf(objs.get(view.item)).forEach((m, k) => {
      slotRay.copy(ray.ray).applyMatrix4(slotM.copy(m.matrixWorld).invert());
      if (!slotRay.intersectPlane(SLOT, slotP) || Math.abs(slotP.x) > CARD.w / 2 + 0.006 || slotP.y < -0.01 || slotP.y > CARD.h + 0.01) return;
      const d = slotP.applyMatrix4(m.matrixWorld).distanceTo(ray.ray.origin);
      if (d < near) { near = d; best = k; }
    });
    return best;
  }
  // the empty places show as faint cards while the stand is open; the one under the pointer a little more
  const markMat = [0.2, 0.46].map(opacity => new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  const markEdge = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.7, depthWrite: false, toneMapped: false });
  const markLine = new THREE.BufferGeometry().setFromPoints((() => { const p = cardGeo.parameters.shapes.getPoints(6); return [...p, p[0]].map(q => new THREE.Vector3(q.x, q.y, 0.004)); })());
  let marks = [], over = -1;
  function paintMarks() {
    for (const m of marks) m.removeFromParent();
    marks = [];
    if (rack()) mountsOf(objs.get(view.item)).forEach((mount, k) => {
      const empty = !cardAt(view.item, k), hot = k === over || k === view.slot;
      if (!empty && k !== over) return;
      const g = new THREE.Group(), line = new THREE.Line(markLine, markEdge);
      if (empty) { const f = new THREE.Mesh(cardGeo, markMat[hot ? 1 : 0]); f.renderOrder = 3; g.add(f); }
      line.renderOrder = 3; g.add(line); mount.add(g); marks.push(g);
    });
    kick();
  }
  function hoverSlot(e) {
    const k = e.pointerType === 'mouse' ? slotAt(e) : -1, at = k === view.slot ? -1 : k;
    canvas.style.cursor = at >= 0 ? 'pointer' : '';
    if (at !== over) { over = at; paintMarks(); }
  }
  // something solid of a piece on the line of sight: a lamp's glow is a sprite, which needs the camera to be tested and hides nothing
  const blocks = (sight, o) => { sight.camera = camera; return sight.intersectObject(o, true).some(h => !h.object.isSprite); };
  function slotPose(it, k, out) {
    const o = objs.get(it), mount = o && mountsOf(o)[k]; if (!mount) return false;
    group.updateMatrixWorld(true);
    const centre = mount.localToWorld(new THREE.Vector3(0, CARD.h / 2, 0)), n = new THREE.Vector3(0, 0, 1).transformDirection(mount.matrixWorld);
    const a = angle(it), up = Math.max(0.16, Math.asin(n.y), CATALOG[it.type].eye || 0), dir = dirOf(a, up), tan = Math.tan(THREE.MathUtils.degToRad(PEEK_FOV / 2));
    let dist = Math.max(CARD.h / 0.5 / (2 * tan), CARD.w / 0.62 / (2 * tan * camera.aspect));
    for (const [d, c] of [[dir.x, centre.x], [dir.z, centre.z]]) if (d < -0.01) dist = Math.min(dist, Math.max(0.35, (c - 0.12) / -d));   // turned to a wall: this side of it
    out.pos.copy(centre).addScaledVector(dir, dist);
    const look = centre.clone(); look.y -= dist * tan * 0.2;
    out.quat.setFromRotationMatrix(new THREE.Matrix4().lookAt(out.pos, look, new THREE.Vector3(0, 1, 0)));
    const sight = new THREE.Raycaster(out.pos, centre.clone().sub(out.pos).normalize(), 0.02, dist);   // another piece between
    for (const [q, s] of objs) if (q !== it && s.visible && blocks(sight, s)) { s.visible = false; hidden.push(s); }
    return true;
  }
  const standPose = out => !rack() ? focusPose(view.item, out) : view.slot == null ? peekPose(view.item, out) : slotPose(view.item, view.slot, out);
  const tellFocus = () => {
    const it = view.item, k = view.slot, n = slotsOf(it);
    onFocus?.(n > 1 ? { type: it.type, led: LED[it.type] ? lampOn.has(lampKey(it)) : null, slots: n, slot: k, filled: it.cards.filter(Boolean).length, card: k == null ? null : it.cards[k] } : { card: it.card });
  };
  // a placed piece from close by, standing in front of it at about eye level. In front may be a wall (a prop turned to
  // it): then from the nearest side with room to stand. Whatever else is in the way is out of sight meanwhile
  function peekPose(it, out) {
    const o = objs.get(it); if (!o) return false;
    group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(o);
    for (const r of ridersOf(it)) if (objs.get(r)) box.expandByObject(objs.get(r));
    const c = box.getCenter(new THREE.Vector3()), s = box.getSize(new THREE.Vector3()), a = angle(it);
    const [sx, sz] = CATALOG[it.type].size, tan = Math.tan(THREE.MathUtils.degToRad(PEEK_FOV / 2));
    const many = slotsOf(it) > 1, eye = isWall(it) ? 0.05 : CATALOG[it.type].eye ?? (many ? 0.16 : 0.3);   // a stand of cards fills more of the view
    const want = (Math.max((s.y / 2 + sz * 0.15) / ((many ? 0.74 : 0.6) * tan), sx / 2 / ((many ? 0.86 : 0.7) * tan * camera.aspect)) + sz / 2) / (many ? Math.hypot(1, eye) : 1);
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
    out.pos.copy(c).addScaledVector(best, room); out.pos.y = Math.max(0.3, c.y + room * eye);
    const look = c.clone(); look.y -= room * tan * 0.16;     // a little above the middle: the buttons sit below
    out.quat.setFromRotationMatrix(new THREE.Matrix4().lookAt(out.pos, look, new THREE.Vector3(0, 1, 0)));
    while (hidden.length) hidden.pop().visible = true;
    const mine = new Set([it, hostOf(it), ...ridersOf(it)]), others = [...objs].filter(([q]) => !mine.has(q));
    const sight = new THREE.Raycaster();
    for (const [u, v] of [[0, 0], [-0.4, 0.4], [0.4, 0.4], [-0.4, -0.35], [0.4, -0.35], ...(many ? [[-0.5, 0], [0.5, 0], [-0.52, -0.48], [0.52, -0.48]] : [])]) {
      const way = c.clone().add(new THREE.Vector3(best.z * u * sx, v * s.y, -best.x * u * sx)).sub(out.pos);
      sight.far = Math.max(0.05, way.length() - sz / 2); sight.set(out.pos, way.normalize());
      for (const [, q] of others) if (q.visible && blocks(sight, q)) { q.visible = false; hidden.push(q); }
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
    if (out.pos.y < 0.3) {                                   // a phone's panel would put the eye under the floor: it stays above, a step
      const d = dist * 1.15, foot = 1 - (bottom - 0.06 * (bottom - top)) / ch * 2;   // back and looking down, the shoes just over the panel
      look.addScaledVector(rightV, -nx * (d - dist) * tan * camera.aspect);
      out.pos.copy(look).addScaledVector(flat, d); out.pos.y = 0.3;
      look.y = 0.3 - d * Math.tan(Math.atan2(0.3, d) + Math.atan(foot * tan));
    }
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
      const front = list.length === 1 && list[0].startsWith('face_');   // a face: straight on and close, the eyes fill the picture
      const r = front ? Math.max(s.x, s.y) * 0.5 : Math.max(s.y, s.x, s.z) * 0.62;
      const dist = r / Math.tan(THREE.MathUtils.degToRad(12));
      cam.position.copy(c).addScaledVector(fwdA, dist * 0.94).addScaledVector(sideA, front ? 0 : dist * 0.34).add(new THREE.Vector3(0, front ? 0 : dist * 0.12, 0));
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
    sound: () => sfx.on(),                                   // the furniture's sounds
    setSound(v) { sfx.set(v); readySounds(); },
    level() { drag = false; turnTo(YAW0, TILT0); },          // back to the angle the room opens with
    setFinish,                                               // (kind 'wall' | 'floor', id from FINISH, { paint, paper, carpet, woods })
    finish: () => ({ ...fin }),
    finishSwatch: swatchOf,
    focus(it) {
      if (edit.on || view || !objs.get(it)) return;
      getUp(true);
      keys.clear(); stick.x = stick.y = 0;
      endEmote();
      if (walking && chibi) { walking = false; chibi.play('Idle', 0.2); }
      if (slotsOf(it) > 1 && !it.cards) Object.assign(it, cardsIn(it));   // a stand without its list of places counts as empty
      view = { kind: 'stand', item: it, slot: null };
      let ok = false; try { ok = standPose(camTo); } catch (err) { console.error('stand view', err); }
      if (!ok) { view = null; while (hidden.length) hidden.pop().visible = true; return; }   // the room stays as it was, still in use
      sfx.play('stand_card', { after: 0.12 });
      host.classList.add('focused');
      if (chibi) chibi.actor.visible = false;               // nothing between the eye and the stand
      flyTo(camTo.pos, camTo.quat, 820, null, rack() ? PEEK_FOV : FOV);
      over = -1; tellFocus(); paintMarks();                    // the page's buttons first: there is always a way back
    },
    slot(k) {                                                // up to one place of the open stand (null: back to the whole of it)
      if (!rack() || k === view.slot || !(k == null || mountsOf(objs.get(view.item))[k])) return;
      view.slot = k; over = -1; canvas.style.cursor = '';
      if (standPose(camTo)) flyTo(camTo.pos, camTo.quat, 520, null, PEEK_FOV);
      sharpen(k == null ? null : view.item, k); paintMarks(); tellFocus();
    },
    toggleLed() { if (rack() && LED[view.item.type]) { toggleLed(view.item); tellFocus(); } },   // the open stand's own light
    emptySlot: () => rack() ? view.item.cards.findIndex(c => !c) : -1,
    emote,
    dress(it) {                                              // 커마: up to the chibi's front
      if (edit.on || view || !chibi) return;
      getUp(true); endEmote();
      keys.clear(); stick.x = stick.y = 0;
      if (walking) { walking = false; chibi.play('Idle', 0.2); }
      clearTimeout(waveT);
      view = { kind: 'dress', from: it?.type };               // the wardrobe that was opened
      if (it) sfx.play(it.type + '_open', { chan: 'closet' });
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
    loadParts: keys => chibi ? Promise.allSettled(keys.map(k => chibi.need(k))).then(all => facesReady(chibi, keys).then(() => all)) : Promise.resolve([]),
    // pictures of the chibi's parts for the wardrobe grid: { key: [mesh keys] } -> { key: dataURL }, drawn from the front
    partThumbs(sets, px = 120) { if (!chibi) return {}; colourParts(chibi); return shoot(sets, px); },
    spinBack() { if (chibi) { const a = chibi.actor, r0 = a.rotation.y; let t = facing - r0; t = Math.atan2(Math.sin(t), Math.cos(t)); tween(420, k => { a.rotation.y = r0 + t * k; }); } },
    unfocus(all = false) {                                   // one step back: a place, its stand, the room (all: straight to the room)
      if (!view) return;
      if (rack() && view.slot != null && !all) { api.slot(null); return; }
      const was = view.kind;
      if (was === 'dress' && view.from) sfx.play(view.from + '_close', { chan: 'closet' });
      view = null; spin = null; over = -1; sharpen(); paintMarks(); canvas.style.cursor = '';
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
    focused: () => !!view,
    focusedCard: () => view?.kind === 'stand' ? (rack() ? view.item.cards[view.slot] : view.item.card) || null : null,
    // the focused place: held on to over a save, so a refused card comes out of the place it went into
    focusedSlot: () => view?.kind === 'stand' && !(rack() && view.slot == null) ? { it: view.item, k: view.slot || 0 } : null,
    setCard(id, at = api.focusedSlot()) {                    // the card there (null takes it out); gives back the one before
      if (!at) return null;
      const { it, k } = at, before = cardAt(it, k) || null;
      if (slotsOf(it) > 1) it.cards = it.cards.map((c, n) => n === k ? id || null : c); else it.card = id || null;
      paintCards(at);
      if (view?.item === it) { if (view.slot === k) sharpen(it, k); paintMarks(); tellFocus(); }
      return before;
    },
    // 방 넓히기: the land each purchase adds, shown beside the open edges (dirs: the ones still on offer)
    startExpand(dirs = ['x', 'z'], instant = false) {
      if (edit.on || view || grow.on) return false;
      keys.clear(); stick.x = stick.y = 0;
      getUp(true); endEmote();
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
      if (loose(it.type)) { zoom.k = Math.max(zoom.k, 2.4); zoom.at.set(it.x, aim.y, it.z); }   // near enough for 5 cm steps
      api.unfocus();
      placed = placed.filter(o => o !== it && !riders.includes(o));
      hold({ ...it, from: it, riders });
      paintItems();
    },
    grab(it) {                                               // a placed piece into the hand where it stands, the camera kept as it is
      if (!edit.on || edit.held || view || !placed.includes(it)) return;
      const riders = ridersOf(it);
      placed = placed.filter(o => o !== it && !riders.includes(o));
      hold({ ...it, from: it, riders });
      paintItems(); canvas.style.cursor = '';
    },
    recall() {                                               // 회수: the piece in view, or in the hand, back into the inventory
      const it = view?.kind === 'piece' ? view.item : edit.held; if (!it) return null;
      const riders = it.riders || ridersOf(it), n = riders.length, unpaid = !!it.trial && ownedLeft()[it.type] < 0;
      if (edit.held) dropGhost();
      else { api.unfocus(); placed = placed.filter(o => o !== it && !riders.includes(o)); paintItems(); }
      report(); kick();
      return { type: it.type, on: n, unpaid };
    },
    startEdit() {
      getUp(true); endEmote();
      if (grow.on) return;
      edit.on = true; edit.snapshot = placed.map(it => ({ ...it }));
      keys.clear(); stick.x = stick.y = 0; host.classList.add('editing'); grid.visible = true;
      report(); kick();
    },
    setOwned(next) { owned = { ...next }; report(); },      // after a purchase in placement mode
    // a piece out of the inventory; trial: one from the shop, put down first and paid for at 완료
    take(type, trial = false) {
      if (!edit.on || !CATALOG[type] || !(trial || ownedLeft()[type] > 0)) return;
      if (edit.held) api.cancelHold();
      const it = { type, x: zoom.at.x, z: zoom.at.z, ry: 0, rf: 0, ...cardsIn({ type }), ...(trial ? { trial } : {}) };   // the middle of what is on screen
      hold(it);
    },
    rotate(dir = 1) {                                        // 1: to the right (clockwise from above), -1: to the left
      const it = edit.held; if (!it) return;
      if (isWin(it)) {                                       // over to the other wall
        edit.valid = hang(it, faces[it.ry ^ 1], it.ry ? it.z : it.x); paintGhost(); return;
      }
      it.ry = isWall(it) ? (it.ry & 1) ^ 1 : (it.ry - dir + 4) & 3;
      edit.valid = snap(it, it.gx ?? it.x, it.gz ?? it.z); paintGhost();
    },
    turnFine(dir = 1) {                                             // small props only: 15° at a time
      const it = edit.held; if (!it || !loose(it.type)) return;
      it.rf = (it.rf || 0) - dir * FINE;
      if (it.rf >= 90) { it.rf -= 90; it.ry = (it.ry + 1) & 3; }
      if (it.rf < 0) { it.rf += 90; it.ry = (it.ry + 3) & 3; }
      edit.valid = snap(it, it.gx ?? it.x, it.gz ?? it.z); paintGhost();
    },
    place() {
      const it = edit.held; if (!it || !edit.valid) return false;
      const { from, riders = [], ...clean } = it;
      dropGhost(); placed.push(clean, ...riders.map(r => carry(r, from, clean)));
      if (isWall(clean) || isWin(clean)) for (const o of placed.slice()) if (backedOn(o, clean)) {   // off the new wall's (or window's) face, with what is on it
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
    unbought: () => unbought().map(it => it.type),
    layout: (paidOnly = false, out = paidOnly ? unbought() : []) => placed.filter(it => !out.includes(it)).map(({ type, x, z, ry, rf, card, cards }) => ({ type, x: +x.toFixed(3), z: +z.toFixed(3), ry, rf: rf || 0,
      ...(card ? { card } : {}), ...(cards?.some(Boolean) ? { cards } : {}) })),
    endEdit(keep, saved) {                                   // keep: what the server saved; otherwise back to how it was
      if (view?.kind === 'piece') api.unfocus();
      if (edit.held) { const it = edit.held; dropGhost(); if (!keep && it.from) placed.push(it.from); }
      if (keep) placed = (saved || api.layout()).map(it => ({ ...it, ...cardsIn(it) })); else placed = edit.snapshot || placed;
      edit.on = false; edit.snapshot = null; host.classList.remove('editing'); grid.visible = false;
      objs.forEach(o => { clearFaces(o); o.removeFromParent(); }); objs.clear();   // the list was rebuilt: draw it afresh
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
    } else if (rack() && standPose(camTo)) {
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
    try { step1(t, dt); }                                    // an error in one frame never stops the ones after it
    finally { if ((chibi || tweens.length || ticks.size) && onScreen && !document.hidden && alive && !document.querySelector('.fit.on, .bd.on')) kick(); else last = 0; }
  }
  function step1(t, dt) {
    runTweens(t);
    for (const f of [...ticks]) f(dt);
    move(dt);
    if (!walking && chibi) chibi.mixer.timeScale = 1;
    if (chibi) { unflex(); chibi.mixer.update(dt); reflex(); blink(chibi, dt, !!(rest?.asleep || mover?.shut)); }
    zoomStep(dt);
    draw(dt);
  }
  function kick() { if (!raf && alive) raf = requestAnimationFrame(frame); }
  const ro = new ResizeObserver(fit); ro.observe(host);
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) kick(); }); io.observe(host);
  document.addEventListener('visibilitychange', kick); addEventListener('rest3d', kick);   // it rests while cards are being fitted over it (card-fit.js)

  function dispose() {
    alive = false;
    onTurn?.(false); onEmote?.(null);
    cancelAnimationFrame(raf);
    ro.disconnect(); io.disconnect();
    document.removeEventListener('visibilitychange', kick); removeEventListener('rest3d', kick);
    removeEventListener('keydown', onKey); removeEventListener('keyup', onKey); removeEventListener('blur', clearKeys);
    removeEventListener('keydown', onEditKey);
    clearTimeout(waveT);
    cardGeo.dispose(); guide.dispose(); haloTex.dispose(); zTex.dispose(); dropTex.dispose(); grid.geometry.dispose(); grid.material.dispose();
    const seen = new Set();
    scene.traverse(o => {
      if (!o.isMesh) return;
      o.geometry.dispose();
      [].concat(o.material).forEach(m => { if (seen.has(m)) return; seen.add(m); m.map?.dispose(); m.dispose(); });
    });
    sunny.dispose(); lens.dispose(); renderer.dispose(); pmrem.dispose();
    host.innerHTML = '';
  }

  fit();
  // ready: the furniture stands and the chibi is in; arrive(): the loading is off the room, the chibi says hello
  api.ready = Promise.all([paintItems(), chibiIn]).catch(err => console.warn('room', err));
  api.arrive = () => { if (greeted) return; greeted = true; if (chibi && alive && !walking) { hello(); kick(); } };
  setFinish('wall', finishInfo('wall', finish.wall) ? finish.wall : fin.wall, finish);   // the saved 벽지·바닥 and colours
  setFinish('floor', finishInfo('floor', finish.floor) ? finish.floor : fin.floor, finish);
  return api;
}
