// CARDRAW 거리 (owner 2026-12-23): 팩 사러가기 leaves the showroom for this street, and the user's chibi walks it: WASD or the arrow keys,
// Shift to run, or the thumb stick. The street is assets/3d/town.glb, and town.json, written by the same script (D:\\blender-mcp\\town),
// says where one can walk, how the street bends and where the machine and the shop doors are. The camera follows from behind and turns
// with the street, never with the chibi: there is nothing built behind the start.
// The machine is used where it stands: view(true) brings the camera to its front and wakes the lanes (vending-lanes.js); game.html
// shows the buying panel beside it. The shops are rooms of their own (shop3d.js): enter(id) walks the chibi to that shop's door
// and says whether it got there; `at` starts it outside a door it has just come out of.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeLanes } from './vending-lanes.js?v=20261223b';
import { applyLook, blink, cachedLook, facesReady, wornOf } from './chibi-look.js?v=20261222b';
import { emotes } from './chibi-emote.js?v=20270101a';

// the same addresses as room3d.js, so nothing is fetched twice
const TOWN = 'assets/3d/town.glb?v=20261226f', PLAN = 'assets/3d/town.json?v=20261226f', MACHINE = 'assets/3d/chibi-vending.glb?v=20261220a';
const SHEETS = ['wood', 'plaster', 'print', 'shop', 'stone', 'turf', 'brick', 'dapple', 'leaves', 'plants', 'bark'].map(n => `assets/3d/town-${n}.webp?v=20261226f`);     // the stationer's surfaces and prints, the official shop's cards, the street's own surfaces, the water's ripples, the shade its leaves throw, its twigs and flowers, its bark
const THUMBS = 'assets/3d/pack-thumbs', THUMBS_V = '?v=20261224a';   // tools/pack_thumbs.py
const CHIBI = 'assets/3d/chibi/', CHIBI_V = '?v=20261222b', CHIBI_JS = '?v=20261222f';
const WALK = { rate: 2.99, speed: 0.28 * 2.99 }, RUN = { rate: 1.82, speed: 0.28 * 2.99 * 2.5 };   // as in the showroom
const LOGO = 'assets/logo-cardraw.png?v=20261205';
const PARK = [0.98, 0.98], NEAR = 3.2, MOVE = 1.15;            // beside the machine, in its own metres (its right, out of its front); how close counts as at it; the camera's way there, seconds
// the shops: where the door is along the front (x) and how far out of it the door's mat is, as in town.py's door(); the front's width, height and
// depth, to press on. Then, in metres inwards from the mat: from where (at) and how far beside the middle (half) a step in counts as entering, how
// far in it walks (to), and the height of the ground on the way (rise: from there on, so high)
const FRONT = {
  stationery: { x: -0.85, out: 1, w: 4.7, h: 3, d: 1, at: -0.38, half: 0.8, to: 1.9, rise: [[0.7, 0.07]] },
  cardraw: { x: 1.2, out: 0.95, w: 4.7, h: 3.2, d: 1, at: 0.1, half: 0.8, to: 1.6, rise: [[0.5, 0.07], [0.72, 0.1]] },
  official: { x: 0, out: 1.7, w: 7.6, h: 5.4, d: 2, at: 0.3, half: 1.1, to: 2.6, rise: [[0.65, 0.1], [1.05, 0.2], [1.3, 0.3]] },
};
const reduce = matchMedia('(prefers-reduced-motion: reduce)'), TOUCH = matchMedia('(pointer: coarse)').matches;

export function supported() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

// progress(0..1) never goes back; the promise settles once the first picture is on the screen
export async function mount(host, { look = cachedLook(), progress = () => {}, stale = () => false, at: from0 = null, tag = null, onNear, onMachine, onDoor, onSelect, onEmote, inset = () => ({}) } = {}) {
  const part = { street: 0, machine: 0, chibi: 0, draw: 0 }, WEIGHT = { street: 0.4, machine: 0.2, chibi: 0.25, draw: 0.15 };
  const tell = (k, v) => { part[k] = Math.max(part[k], Math.min(1, v)); progress(Object.keys(part).reduce((s, n) => s + part[n] * WEIGHT[n], 0)); };
  const late = ms => new Promise(res => setTimeout(() => res(null), ms));
  const glb = (url, k, size) => new GLTFLoader().loadAsync(url, e => tell(k, e.loaded / (e.lengthComputable ? e.total : size) * 0.9)).then(g => { tell(k, 1); return g; });
  const [town, plan, machine, chibi, ...sheets] = await Promise.all([
    Promise.race([glb(TOWN, 'street', 10.5e6), late(30000).then(() => { throw new Error('street: timed out'); })]),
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

  const CROWN = { x: -14, z: -34, w: 32, d: 44 };           // the ground the trees' shade is worked out for, in metres
  // the model keeps the square root of its colours (dark tones keep their steps in 8 bits); leaves move a little in the wind
  const LEAFY = `uniform sampler2D uLeaf, uCrown;
    float leafShade(vec2 p) {                                // 0 sun, 1 under a leaf; uCrown is how much canopy stands between here and the sun, uLeaf when each leaf begins to show
      float crown = texture2D(uCrown, (p - vec2(${CROWN.x}., ${CROWN.z}.)) / vec2(${CROWN.w}., ${CROWN.d}.)).r;
      vec2 sway = vec2(sin(uT * .8 + p.y * .6), cos(uT * .63 + p.x * .5)) * .022 + vec2(sin(uT * 1.9 + p.x * 1.3), 0.) * .007;
      return smoothstep(-.06, .06, crown - texture2D(uLeaf, (p + sway) / 4.2).r) * smoothstep(.02, .12, crown);
    }\n`;
  const time = { value: 0 }, shade = { value: null }, leafy = { uLeaf: { value: null }, uCrown: { value: null } }, tinted = (m, leaf, ground) => { m.onBeforeCompile = sh => {
    sh.uniforms.uT = time;
    if (ground) {                                            // round the trees, the shadows of their leaves, thinning out with the distance; on water, the glitter of ripples
      sh.uniforms.uShade = shade; Object.assign(sh.uniforms, leafy);
      sh.vertexShader = 'varying vec3 vAt;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vAt = vec3((modelMatrix * vec4(transformed, 1.)).xz, objectNormal.y);');
      sh.fragmentShader = 'uniform float uT;\nuniform sampler2D uShade;\nvarying vec3 vAt;\n' + (ground === 'water' ? '' : LEAFY) + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>' + (ground === 'water' ? `
        vec2 w = vAt.xy * .42; float r1 = texture2D(uShade, w + vec2(uT * .012, uT * .007)).g, r2 = texture2D(uShade, w.yx * 1.21 - vec2(uT * .009, -uT * .011)).g;
        diffuseColor.rgb *= .93 + .1 * r1; diffuseColor.rgb += vec3(.16, .2, .2) * smoothstep(.12, .0, abs(r1 - r2)) * smoothstep(.05, .4, r1) * smoothstep(.95, .6, r1);` : `
        diffuseColor.rgb *= mix(vec3(1.), mix(vec3(1.03, 1.015, .985), vec3(.65, .65, .75), leafShade(vAt.xy)), smoothstep(.4, .8, vAt.z));`));
    }
    sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb *= vColor.rgb; vColor.rgb = max(vec3(0.), mix(vec3(dot(vColor.rgb, vec3(.3, .59, .11))), vColor.rgb, 1.22));')
      .replace('#include <begin_vertex>', '#include <begin_vertex>' + (leaf ? `
        #ifdef USE_INSTANCING
          float ph = instanceMatrix[3].x * 1.7 + instanceMatrix[3].z;
          transformed += vec3(sin(uT * 1.1 + ph + position.y * 2.), sin(uT * 1.7 + ph + position.x * 5.) * .5, cos(uT * .9 + ph + position.x * 2.)) * .022;
        #endif` : ''));
    // the twigs and flowers: soft light on both faces, clean edges near and far, and the sun glowing through what stands against it
    if (leaf === 'plant') sh.fragmentShader = sh.fragmentShader.replace('#include <alphatest_fragment>', `
        vec2 tx = vMapUv * 2048.; float far = max(0., .5 * log2(max(dot(dFdx(tx), dFdx(tx)), dot(dFdy(tx), dFdy(tx))))), cut = diffuseColor.a * (1. + far * .2);
        cut = clamp((cut - .5) / max(fwidth(cut), .0001) + .5, 0., 1.); if (cut < .02) discard;`)
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize(vNormal);')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        #if NUM_DIR_LIGHTS > 0
          reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.05, 1., .5) * directionalLights[0].color * pow(clamp(dot(geometryViewDir, -directionalLights[0].direction) * .5 + .5, 0., 1.), 3.) * .16;
        #endif`)
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\n gl_FragColor.a = cut;');
  }; m.customProgramCacheKey = () => leaf ? 'town-' + leaf : ground ? 'town-' + ground : 'town'; return m; };
  const [woodTex, plasterTex, printTex, shopTex, stoneTex, turfTex, brickTex, dappleTex, leafTex, plantTex, barkTex] = sheets, fine = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const tile = (t, u, v) => { if (!t) return; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(0.001 / u, 0.001 / v); t.anisotropy = fine; };   // the model gives millimetres
  tile(woodTex, 0.9, 0.34); tile(plasterTex, 1.5, 1.5); tile(stoneTex, 1.7, 1.7); tile(turfTex, 1.1, 1.1); tile(brickTex, 1.0, 0.7);
  if (brickTex) brickTex.colorSpace = THREE.SRGBColorSpace; if (dappleTex) { dappleTex.wrapS = dappleTex.wrapT = THREE.RepeatWrapping; dappleTex.anisotropy = fine; shade.value = dappleTex; }
  tile(barkTex, 0.42, 0.9); if (plantTex) { plantTex.flipY = false; plantTex.colorSpace = THREE.SRGBColorSpace; plantTex.anisotropy = Math.min(4, fine); }
  if (leafTex) { leafTex.wrapS = leafTex.wrapT = THREE.RepeatWrapping; leafTex.anisotropy = fine; leafy.uLeaf.value = leafTex; }
  for (const t of [printTex, shopTex]) if (t) { t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = fine; }
  const LOOK = {                                             // what the matte 'Solid' cannot be: glossy, glazed, wooden, plastered, printed
    Solid: { envMapIntensity: 0.38 }, Gloss: { roughness: 0.3, envMapIntensity: 0.62 }, Glaze: { roughness: 0.46, envMapIntensity: 0.5 },
    Wood: { roughness: 0.68, envMapIntensity: 0.42, map: woodTex, bumpMap: woodTex, bumpScale: 0.6 }, Plaster: { roughness: 0.96, envMapIntensity: 0.62, map: plasterTex, bumpMap: plasterTex, bumpScale: 0.8 },
    Print: { roughness: 0.62, envMapIntensity: 0.6, map: printTex }, Chrome: { envMapIntensity: 1.25 },
    Stone: { roughness: 0.92, envMapIntensity: 0.4, map: stoneTex, bumpMap: stoneTex, bumpScale: 1.1 }, Turf: { roughness: 1, envMapIntensity: 0.3, map: turfTex }, Water: { roughness: 0.2, envMapIntensity: 0.5 },
    Bark: { roughness: 0.96, envMapIntensity: 0.4, map: barkTex, bumpMap: barkTex, bumpScale: 2.2 }, Plant: { roughness: 0.8, envMapIntensity: 0.42, map: plantTex, alphaTest: 0.5, side: THREE.DoubleSide, alphaToCoverage: true,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor },   // the edge's alpha only picks the samples: written out, the page behind the canvas would show as a white line
    Wall: { roughness: 0.95, envMapIntensity: 0.45, map: plasterTex }, Brick: { roughness: 0.92, envMapIntensity: 0.4, map: brickTex, bumpMap: brickTex, bumpScale: 0.8 },
  };
  // what the official shop and the card shop (singles) sell: the model keeps the places (town.json's goods), setGoods() paints packs and cards into them
  const G = plan.goods, shelfArt = document.createElement('canvas'), pen = shelfArt.getContext('2d'); shelfArt.width = G.w; shelfArt.height = G.h;
  const plate = ([x, y, w, h], r = 0) => { pen.beginPath(); pen.roundRect(x, y, w, h, r); };
  pen.imageSmoothingQuality = 'high'; pen.fillStyle = '#ded8cc'; for (const c of [...G.cards, ...G.packs, ...G.singles]) { plate(c, 7); pen.fill(); }     // blank until the pictures are in
  const goodsTex = new THREE.CanvasTexture(shelfArt); goodsTex.flipY = false; goodsTex.colorSpace = THREE.SRGBColorSpace; goodsTex.anisotropy = fine;
  goodsTex.wrapS = goodsTex.wrapT = THREE.ClampToEdgeWrapping; goodsTex.repeat.set(4096 / G.w, 4096 / G.h);        // the model measures in 4096ths
  async function setGoods({ packs = [], cards = [], singles = [] } = {}) {   // packs: [{ id, img }], cards and singles: [picture address]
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
    await Promise.all([fill(G.packs, packs, packOf, false), fill(G.cards, cards, get, true), fill(G.singles, singles, get, true)]); show();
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
      if (n === 'Stone' && stoneTex) m.color.setScalar(1.13);
      if (n === 'Turf' && turfTex) m.color.setScalar(1.34);
      if (n === 'Bark' && barkTex) m.color.setScalar(1.32);
      if (n === 'Plant') m.color.setScalar(1.42);
      if (n === 'Wall' && plasterTex) m.color.setScalar(1.1);
      made.set(n, tinted(m, n === 'Leaf' ? 'leaf' : n === 'Plant' ? 'plant' : '', n === 'Water' ? dappleTex && 'water' : (n === 'Stone' || n === 'Turf') && leafTex && 'ground'));
    }
    o.material = made.get(n); o.receiveShadow = !['Glow', 'Lit', 'Show', 'Lamp', 'Goods', 'Water'].includes(n); o.castShadow = ['Solid', 'Gloss', 'Glaze', 'Wood', 'Plaster', 'Stone', 'Wall', 'Brick', 'Bark'].includes(n);
    if (n === 'Plant' && !plantTex) { o.visible = false; return; }          // without their picture the cards would be bare boards
    if (n === 'Leaf' || n === 'Plant') { const k = o.geometry.uuid; if (!leaves.has(k)) leaves.set(k, []); leaves.get(k).push(o); }
  });
  const crowns = [];                                         // where each tree's shadow falls, and how wide
  for (const list of leaves.values()) {                      // one draw per kind of plant
    const im = new THREE.InstancedMesh(list[0].geometry, list[0].material, list.length);
    list.forEach((o, i) => { im.setMatrixAt(i, o.matrixWorld); o.removeFromParent(); });
    im.receiveShadow = true; im.castShadow = !(TOUCH ? /^Leaf_(?!tree)/ : /^Leaf_(tuft|cover|hill)/).test(list[0].name);   // a phone draws only the trees' shadows
    im.frustumCulled = false; scene.add(im);
    if (!leafTex || !/^Leaf_tree/.test(list[0].name)) continue;
    // a crown lets the sun through between its leaves: its shadow is cut to the same leaves the ground shows round it
    const thin = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide, map: plantTex, alphaTest: 0.5 });
    thin.onBeforeCompile = sh => {
      sh.uniforms.uT = time; Object.assign(sh.uniforms, leafy);
      sh.vertexShader = 'varying vec2 vOn;\n' + sh.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
        vec4 at = modelMatrix * instanceMatrix * vec4(transformed, 1.); vOn = at.xz - at.y * vec2(${(SUN.x / SUN.y).toFixed(4)}, ${(SUN.z / SUN.y).toFixed(4)});`);
      sh.fragmentShader = 'uniform float uT;\nvarying vec2 vOn;\n' + LEAFY + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n if (leafShade(vOn) < .5) discard;');
    };
    im.customDepthMaterial = thin; list[0].geometry.computeBoundingSphere();
    for (const o of list) { const p = new THREE.Vector3().setFromMatrixPosition(o.matrixWorld); crowns.push([p.x - p.y * SUN.x / SUN.y, p.z - p.y * SUN.z / SUN.y, list[0].geometry.boundingSphere.radius * o.matrixWorld.getMaxScaleOnAxis()]); }
  }
  const crownMap = new THREE.DataTexture(new Uint8Array(CROWN.w * CROWN.d * 16), CROWN.w * 4, CROWN.d * 4, THREE.RedFormat);
  for (let j = 0, k = 0; j < CROWN.d * 4; j++) for (let i = 0; i < CROWN.w * 4; i++, k++) {
    const x = CROWN.x + (i + .5) / 4, z = CROWN.z + (j + .5) / 4; let sun = 1;
    for (const [a, b, r] of crowns) sun *= THREE.MathUtils.smoothstep(Math.hypot(x - a, (z - b) * .86), r * .5, r * 2.15);
    crownMap.image.data[k] = 255 * (1 - sun) * .95;
  }
  crownMap.magFilter = crownMap.minFilter = THREE.LinearFilter; crownMap.needsUpdate = true; leafy.uCrown.value = crownMap;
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

  // ---------------------------------------------------------------- the shop doors
  const doors = Object.entries(plan.doors).filter(([id]) => FRONT[id]).map(([id, d]) => {
    const f = FRONT[id], m = new THREE.Matrix4().makeRotationY(Math.atan2(d.nx, d.nz));
    m.setPosition(d.x - d.nx * f.out - d.nz * f.x, 0, d.z - d.nz * f.out + d.nx * f.x);
    return { id, ...d, f, m, back: m.clone().invert(), box: new THREE.Box3(new THREE.Vector3(-f.w / 2, 0, -f.d), new THREE.Vector3(f.w / 2, f.h, 0.5)) };
  });
  const inTo = (d, x, z) => [(d.x - x) * d.nx + (d.z - z) * d.nz, Math.abs((x - d.x) * d.nz - (z - d.z) * d.nx)];   // how far in from the mat, how far beside the door's middle
  const atMouth = (d, x, z) => { const [s, l] = inTo(d, x, z); return s > d.f.at && l < d.f.half; };
  const begin = doors.find(d => d.id === from0);

  // ---------------------------------------------------------------- the chibi
  const a = chibi?.actor, away = Math.PI;                    // away: facing down the alley, its back to the camera
  if (chibi) {
    a.traverse(o => { if (o.isMesh) o.castShadow = true; });
    applyLook(chibi, look, () => kick());
    a.position.set(plan.start[0], 0, plan.start[1]); a.rotation.y = away; scene.add(a);
    if (begin) { a.position.set(begin.x, 0, begin.z); a.rotation.y = Math.atan2(begin.nx, begin.nz); }
    const rf = chibi.clips.Run_Forward, tr = rf?.tracks.find(t => t.name === 'Root.position');
    if (tr && rf.duration > 0) { const v = tr.values, d = Math.abs(v[v.length - 1] - v[2]) * a.scale.z; if (d > 0.05) RUN.speed = d / rf.duration * RUN.rate; }
    chibi.play('Idle', 0);
  }

  // ---------------------------------------------------------------- walking
  const KEY = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
  const keys = new Set(), stick = { x: 0, y: 0 };
  let shift = false, gait = '', trip = null, near = false, buying = false, inside = null, glance = 0, wasRun = false, heading = 0;   // heading: the way the camera looks, 0 = -z, right is +
  const endTrip = ok => { const t = trip || inside; trip = inside = null; t?.done?.(ok); };   // done: whoever sent it to a door hears whether it got there
  const typing = e => e.target.closest?.('input, textarea, select, [contenteditable="true"]');
  function onKey(e) {
    if (e.key === 'Shift') { shift = e.type === 'keydown'; kick(); }
    const k = KEY[e.code]; if (!k || buying || inside || typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.type === 'keyup') keys.delete(k); else if (!e.repeat) keys.add(k);   // a key held on while a door is pressed must not take the walk back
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

  // done the way it is facing, as in the showroom
  const em = emotes(chibi, { can: () => !gait && !trip && !inside && !buying, onEmote, kick });
  function pace(name) {
    if (gait === name) return; gait = name; if (name) em.end(false);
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
    if (inside) {                                            // over the threshold: no way back, and off the map of the street
      const q = inside, p = a.position; let l = 0, dx, dz;
      while (q.way.length) { [dx, dz] = [q.way[0][0] - p.x, q.way[0][1] - p.z]; l = Math.hypot(dx, dz); if (l > 0.05) break; q.way.shift(); }
      const [s] = inTo(q.door, p.x, p.z), y = q.door.f.rise.reduce((h, [from, to]) => s >= from ? to : h, 0); p.y += (y - p.y) * Math.min(1, dt * 14);
      if (q.done && s >= q.door.f.out) { q.done(true); q.done = null; }   // in the doorway: the loading may come, it walks on beneath it
      if (!q.way.length) { pace(''); return; }
      const d = Math.min(l, (q.run ? RUN.speed : WALK.speed) * dt); p.x += dx / l * d; p.z += dz / l * d;
      turnTo(Math.atan2(dx, dz), Math.min(1, dt * 12)); pace(q.run ? 'run' : 'walk'); chibi.mixer.timeScale = 1; return;
    }
    if (amount >= 0.15 && !buying) {                         // as the camera sees it: up is down the street
      endTrip(false); const l = Math.hypot(x, y), c = Math.cos(heading), n = Math.sin(heading); x /= l; y /= l; sx = x * c + y * n; sz = x * n - y * c;
    } else if (trip) {                                       // on its way to the machine or a door
      let dx, dz; trip.t += dt;
      while (trip.way.length) { [dx, dz] = [trip.way[0][0] - a.position.x, trip.way[0][1] - a.position.z]; most = Math.hypot(dx, dz); if (most > 0.05) break; trip.way.shift(); }
      if (trip.way.length && trip.t > trip.most) { pace(''); endTrip(false); return; }
      if (!trip.way.length) {
        if (trip.door) { const t = trip; trip = null; goIn(t.door, t.run, t.done); return; }   // straight on, in
        pace(''); if (turnTo(trip.yaw, Math.min(1, dt * 9)) < 0.03) trip = null; return;
      }
      amount = 1; run = trip.run && !!chibi.clips.Run_InPlace; sx = dx / most; sz = dz / most;
    } else { pace(''); return; }
    const d = Math.min(most, (run ? RUN.speed : WALK.speed * amount) * dt), p = a.position;
    if (free(p.x + sx * d, p.z + sz * d)) { p.x += sx * d; p.z += sz * d; }
    else for (const t of [0.35, -0.35, 0.8, -0.8, 1.25, -1.25]) {   // along whatever is in the way: the nearest direction that is open
      const c = Math.cos(t), n = Math.sin(t), ux = sx * c - sz * n, uz = sx * n + sz * c, e = d * Math.max(0.25, c);
      if (free(p.x + ux * e, p.z + uz * e)) { p.x += ux * e; p.z += uz * e; break; }
    }
    if (!trip) for (const q of doors) if (-(sx * q.nx + sz * q.nz) > 0.5 && atMouth(q, p.x, p.z)) { wasRun = run; onDoor?.(q.id); if (inside) return; }   // walked into a doorway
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
    let turn = 0;                                            // a narrow screen turns a little towards a shop beside it, which would be out of the picture; the walking keeps to the street
    if (n > 0 && !buying) for (const d of lanes ? [...doors, V] : doors) {
      const r = Math.hypot(d.x - x, d.z - z), t = Math.atan2(d.x - x, -(d.z - z)) - heading, off = Math.atan2(Math.sin(t), Math.cos(t));
      if (Math.abs(off) < 2.1) turn += THREE.MathUtils.clamp(off, -0.5, 0.5) * n * (1 - (d === V ? THREE.MathUtils.smoothstep(r, 3, 4.6) : THREE.MathUtils.smoothstep(r, 3.5, 6.5))) * (1 - (d === V ? THREE.MathUtils.smoothstep(Math.abs(off), 1.15, 1.6) : THREE.MathUtils.smoothstep(Math.abs(off), 1.5, 2.1))) * THREE.MathUtils.smoothstep(r, 0.3, 1.2);
    }
    turn *= THREE.MathUtils.smoothstep(plan.start[1] - z, 0, 1.6);   // the first look is down the whole street
    glance += (turn - glance) * (now ? 1 : 1 - Math.exp(-dt * 1.8));
    const tx = Math.sin(heading + glance), tz = -Math.cos(heading + glance), back = 4.8 + 0.5 * n, lean = THREE.MathUtils.clamp(s.off * 0.42, -1.3, 1.3);
    const door = inside?.door || (trip?.door && Math.hypot(trip.door.x - x, trip.door.z - z) < 2.6 ? trip.door : null);
    if (buying) { eyeTo.copy(stand.eye); aimTo.copy(stand.aim); }
    else if (door) {                                         // straight at the open door, closer once it stands there
      const b = inside ? 2.4 : 3.7;
      eyeTo.set(door.x + door.nx * b, 1.95, door.z + door.nz * b); aimTo.set(door.x - door.nx * 1.2, 1.0, door.z - door.nz * 1.2);
    }
    else {
      eyeTo.set(x - tx * back + tz * lean, 2.3 + 0.25 * n, z - tz * back - tx * lean);
      aimTo.set(x + tx * 1.6 + tz * lean * 0.5, 0.98, z + tz * 1.6 - tx * lean * 0.5);
    }
    if (moved < 1) {                                         // from one to the other in one sweep
      moved = now ? 1 : Math.min(1, moved + dt / MOVE); const k = smooth(moved);
      eye.lerpVectors(from.eye, eyeTo, k); aim.lerpVectors(from.aim, aimTo, k);
      shiftBy.x = from.x + ((buying ? stand.x : 0) - from.x) * k; shiftBy.y = from.y + ((buying ? stand.y : 0) - from.y) * k;
    } else {
      const k = now || buying ? 1 : 1 - Math.exp(-dt * (door ? 3.2 : 6));
      eye.lerp(eyeTo, k); aim.lerp(aimTo, k); shiftBy.x = buying ? stand.x : 0; shiftBy.y = buying ? stand.y : 0;
    }
    if (shiftBy.x || shiftBy.y) camera.setViewOffset(W, H, shiftBy.x, shiftBy.y, W, H); else if (camera.view?.enabled) camera.clearViewOffset();
    camera.position.copy(eye); camera.lookAt(aim);
    // the sun's shadows go along, in whole steps of the shadow picture so their edges stay still
    const cx = x + tx * 4.5, cz = z + tz * 4.5, g = 1.0; sun.target.position.set(Math.round(cx / g) * g, 0, Math.round(cz / g) * g); sun.position.copy(sun.target.position).addScaledVector(SUN, 1.6);
    return moved < 1 || Math.abs(turn - glance) > 1e-3 || eye.distanceToSquared(eyeTo) > 1e-6;
  }
  const ray = new THREE.Raycaster(), at = new THREE.Vector2(), solid = box && new THREE.Box3().setFromObject(box).expandByScalar(0.22);   // a little more than the machine: easy to hit with a thumb
  const hitAt = new THREE.Vector3(), here = new THREE.Ray();
  function pressed(e) {                                      // what is under the pointer, the nearest of it: 'vending', a shop's id or null
    const r = canvas.getBoundingClientRect(); at.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
    ray.setFromCamera(at, camera); let id = null, far = Infinity;
    if (solid && ray.ray.intersectBox(solid, hitAt)) { id = 'vending'; far = hitAt.distanceTo(camera.position); }
    for (const d of doors) if (here.copy(ray.ray).applyMatrix4(d.back).intersectBox(d.box, hitAt)) { const l = hitAt.applyMatrix4(d.m).distanceTo(camera.position); if (l < far) { id = d.id; far = l; } }
    return id;
  }
  canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') canvas.style.cursor = !buying && !inside && pressed(e) ? 'pointer' : ''; });
  canvas.addEventListener('click', e => { const id = !buying && !inside && pressed(e); if (id === 'vending') onMachine?.(); else if (id) onDoor?.(id); });
  const still = () => { keys.clear(); shift = false; padId = null; stick.x = stick.y = 0; knob.style.transform = ''; canvas.style.cursor = ''; };
  // to a shop's door and in: true when it stands there, false when something else was wanted on the way
  function enter(id) {
    const d = doors.find(q => q.id === id); if (!d || buying || inside) return Promise.resolve(false);
    endTrip(false); still();
    if (a && !reduce.matches && atMouth(d, a.position.x, a.position.z)) return new Promise(done => { goIn(d, wasRun, done); kick(); });
    const way = a && !reduce.matches && wayTo(a.position.x, a.position.z, d.x, d.z); if (!way) return Promise.resolve(true);
    return new Promise(done => { trip = { t: 0, most: 22, way, run: Math.hypot(d.x - a.position.x, d.z - a.position.z) > 1.8, door: d, done }; kick(); });
  }
  function goIn(d, run, done) { const deep = k => [d.x - d.nx * k, d.z - d.nz * k]; const [s, l] = inTo(d, a.position.x, a.position.z); inside = { door: d, run, done, way: [...(l > 0.15 ? [deep(s + 0.15)] : []), deep(d.f.out * 0.7), deep(d.f.to)] }; }   // first to the middle of the door: goods stand on either side
  // to the machine (true) or back to the street (false); at once when the page opens there or motion is reduced
  function view(on, now = false) {
    if (on === buying || !lanes) return; endTrip(false); em.end(); if (a) a.position.y = 0; buying = on; now = now || reduce.matches;
    still();
    layer.inert = !on; layer.classList.toggle('on', on);
    if (on) {
      fitMachine();
      if (a) {
        const way = wayTo(a.position.x, a.position.z, park.x, park.z);
        if (now || !way) { a.position.set(park.x, 0, park.z); a.rotation.y = faceIt; trip = null; }
        else trip = { t: 0, most: 14, yaw: faceIt, way, run: Math.hypot(park.x - a.position.x, park.z - a.position.z) > 1.8 };
      }
    }
    from.eye.copy(eye); from.aim.copy(aim); from.x = shiftBy.x; from.y = shiftBy.y; moved = now ? 1 : 0;
    if (now) follow(-1); kick();
  }

  // the machine's button hangs over it: tag is game.html's own button, kept within the picture
  const over = box ? new THREE.Vector3(V.x, V.y + 1.44, V.z) : null;
  function pin() {
    if (!tag || !over) return; pv.copy(over).project(camera);
    const w = tag.offsetWidth / 2 + 12, x = (pv.x + 1) / 2 * W, y = (1 - pv.y) / 2 * H, seen = pv.z < 1 && x > -w && x < W + w;
    tag.style.visibility = seen ? '' : 'hidden'; if (seen) tag.style.translate = `${Math.round(Math.min(W - w, Math.max(w, x)))}px ${Math.round(Math.min(H * 0.6, Math.max(136, y)))}px`;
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
      const is = !!lanes && !buying && !inside && !trip?.door && Math.hypot(park.x - a.position.x, park.z - a.position.z) < NEAR; if (is !== near) { near = is; onNear?.(near); if (near) pin(); }
    }
    if (!reduce.matches) { time.value += dt; spins.forEach((o, i) => o.rotateZ(-dt * (1.5 + i * 0.35 + 1.2 * Math.sin(time.value * 0.45 + i * 1.3)))); }   // the wind comes and goes
    const drift = follow(dt), busy = lanes?.step(now);
    renderer.render(scene, camera);
    if (near || (tag && !tag.hidden)) pin();      // while the button fades out it keeps to its place
    if (buying) lanes.place();
    if ((chibi || drift || busy) && onScreen && !document.hidden && !document.querySelector('.fit.on, .bd.on')) kick(); else last = 0;
  }
  function kick() { if (!raf && alive) raf = requestAnimationFrame(frame); }
  const ro = new ResizeObserver(fit); ro.observe(host);
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) kick(); }); io.observe(host);
  document.addEventListener('visibilitychange', kick); addEventListener('rest3d', kick);   // it rests while cards are being fitted over it (card-fit.js)

  function dispose() {
    if (!alive) return; em.end(false); alive = false; endTrip(false); lanes?.settle(); cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
    document.removeEventListener('visibilitychange', kick); removeEventListener('rest3d', kick);
    removeEventListener('keydown', onKey); removeEventListener('keyup', onKey); removeEventListener('blur', clearKeys);
    const seen = new Set();
    scene.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [].concat(o.material)) { if (seen.has(m)) continue; seen.add(m); m.map?.dispose(); m.dispose(); } });
    skyTex.dispose(); dappleTex?.dispose(); leafTex?.dispose(); crownMap.dispose(); renderer.dispose(); pmrem.dispose(); own.forEach(n => n.remove());
  }

  fit(); tell('draw', 0.3);
  await renderer.compileAsync(scene, camera).catch(() => {});   // shaders ready off to the side where the browser can
  if (alive) { follow(-1); renderer.render(scene, camera); kick(); }
  tell('draw', 1);
  return { dispose, view, enter, emote: em.emote, refit: () => { if (buying) { from.eye.copy(eye); from.aim.copy(aim); from.x = shiftBy.x; from.y = shiftBy.y; fitMachine(); moved = 0; kick(); } },
    ready: !!lanes, setGoods, setPacks: list => lanes?.setPacks(list), select: id => lanes?.select(id), vend: (id, n) => lanes ? lanes.vend(id, n) : Promise.resolve() };
}
