// CARDRAW 슬리브와 탑로더 (three.js): one card is put into a sleeve by hand, then, if one wants, into a toploader.
//   sealed  the sleeve's mouth still sticks together as it left the factory: pinched and tugged, it snaps open all at once
//   open    the card is dragged in from above
//   sleeved done, or on to the toploader (never without a sleeve). Here and at the end it can be turned to look at
//   loader  the sleeved card is dragged into the toploader; it stops halfway
//   slam    the toploader is brought down on the desk, and the card slides on by its own weight
//   done
// Everything is measured in millimetres, y up, the desk at y = 0. The films are bent in code every frame.
import * as THREE from 'three';

const CARD = { w: 63, h: 88 }, SLEEVE = { w: 66.5, h: 92 }, LOADER = { w: 77, h: 101, in: 3, r: 3.2, z: 1.9 };
const FEEL = {
  float: 30,            // how high the sleeve hangs over the desk
  welds: 9,             // places where the mouth sticks
  tug: 7,               // mm a pinch has to be pulled before the whole mouth goes
  rip: 0.05,            // seconds the tear takes from the pinch to the far side
  open: 11,             // how far each film stands off once open
  lane: 10,             // how far from the middle the card still finds the mouth
  half: 47,             // where the toploader stops the sleeved card
  turn: [0.34, 0.24], far: 1.05,   // how far it leans after the mouse, and how far it can be turned by dragging (radians)
  hover: 26, lift: 9,   // the toploader over the desk; how high it must go before the next blow counts
  soft: 95, hard: 1300, least: 0.2, most: 0.52,   // mm/s, and the part of the way left to go that such a blow brings
};
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, v) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };

export function supported() { try { return !!document.createElement('canvas').getContext('webgl2'); } catch (_) { return false; } }

// ---------------------------------------------------------------- clear plastic
// Drawn premultiplied: a faint body, darker where it is seen edge-on, and the lamps of a small studio caught in it.
const VERT = `attribute float aSeam; varying float vSeam; varying vec3 vN, vP; varying vec2 vXY;
  void main() { vSeam = aSeam; vXY = position.xy; vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }`;
const FRAG = `varying float vSeam; varying vec3 vN, vP; varying vec2 vXY;
  uniform vec3 uTint; uniform float uBody, uShine, uSweep, uFade, uPlate; uniform vec2 uSize;
  float box(vec2 p, vec2 c, vec2 h, float s) { vec2 d = smoothstep(h + s, h - s, abs(p - c)); return d.x * d.y; }
  void main() {
    vec3 V = normalize(cameraPosition - vP), N = normalize(vN); if (dot(N, V) < 0.) N = -N;
    if (uPlate > .5) N = normalize(N + vec3(vXY.x * .0032, (vXY.y - uSize.y * .5) * .0016, 0.));
    vec3 R = reflect(-V, N); vec2 q = R.xy / (abs(R.z) + .35);
    float lamp = box(q, vec2(-.62, .34), vec2(.13, .85), .07) * .85 + box(q, vec2(.74, .1), vec2(.05, .9), .05) * .6 + box(q, vec2(.1, 1.15), vec2(1.3, .2), .18) * .55;
    float rim = pow(1. - abs(dot(N, V)), 2.6), a = uBody + rim * .55 + vSeam, s = lamp * uShine;
    if (uPlate > .5) {                                   // a toploader's side: its welded border and its outline
      vec2 c = abs(vec2(vXY.x, vXY.y - uSize.y * .5)) - uSize * .5 + 3.2; float d = length(max(c, 0.)) + min(max(c.x, c.y), 0.) - 3.2;
      float open = smoothstep(uSize.y - 5., uSize.y - 2., vXY.y) * step(abs(vXY.x), uSize.x * .5 - 3.4);
      float inner = max(abs(vXY.x) - (uSize.x * .5 - 3.3), 3. - vXY.y);
      a += smoothstep(-.9, -.1, d) * .5 + (1. - open) * (smoothstep(-.3, .3, inner) * .13 + smoothstep(.55, .0, abs(inner)) * .24);
      s += smoothstep(.5, .0, abs(d + 1.1)) * .3;
    }
    else { float g = vXY.x * .42 + vXY.y + N.x * 60. - 40.; s += (smoothstep(9., 0., abs(g)) * .2 + smoothstep(2.4, 0., abs(g + 14.)) * .16) * uShine; }   // a sheen across the film that slides as it bends
    float w = (vXY.x * .5 + vXY.y) / 130.; s += smoothstep(.13, .0, abs(w - uSweep)) * .5;
    a = clamp(a, 0., .85); s = clamp(s, 0., .8);
    gl_FragColor = vec4(uTint * a + vec3(s), a * (1. - s) + s) * uFade;
  }`;
function plastic(o = {}) {
  return new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide, transparent: true, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { uTint: { value: new THREE.Color(o.tint ?? 0x5b6a8c).convertLinearToSRGB() }, uBody: { value: o.body ?? 0.05 }, uShine: { value: o.shine ?? 0.6 }, uSweep: { value: -1 }, uFade: { value: 1 }, uPlate: { value: o.plate ? 1 : 0 }, uSize: { value: new THREE.Vector2(LOADER.w, LOADER.h) } } });
}

// ---------------------------------------------------------------- the sleeve: two films, welded at the sides and the foot
const COLS = (() => { const l = [-1, -0.965]; for (let i = 1; i < 28; i++) l.push(-0.965 + 1.93 * i / 28); return [...l, 0.965, 1]; })();
const ROWS = (() => { const l = [0, 0.012]; for (let i = 1; i < 34; i++) l.push(0.012 + 0.974 * (1 - (1 - i / 34) ** 1.35)); return [...l, 0.986, 1]; })();   // closer together towards the mouth
export function makeSleeve() {
  const group = new THREE.Group(), nx = COLS.length, ny = ROWS.length;
  const films = [-1, 1].map(side => {
    const g = new THREE.BufferGeometry(), seam = new Float32Array(nx * ny), idx = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const u = Math.abs(COLS[i]), v = ROWS[j]; seam[j * nx + i] = Math.max(u > 0.96 ? 0.3 : 0, v < 0.01 ? 0.3 : 0, v > 0.99 ? 0.42 : v > 0.98 ? 0.1 : 0);
      if (i < nx - 1 && j < ny - 1) { const k = j * nx + i; idx.push(k, k + 1, k + nx, k + 1, k + nx + 1, k + nx); }
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nx * ny * 3), 3)); g.setAttribute('aSeam', new THREE.BufferAttribute(seam, 1)); g.setIndex(idx);
    const m = new THREE.Mesh(g, plastic({ body: 0.045, shine: 0.55 })); m.frustumCulled = false; m.renderOrder = side < 0 ? 3 : 5; group.add(m); return { side, g, m };
  });
  // s: { open 0..1, twist -1..1, pinch 0..1 at u = px pulled by tug mm, welds [0..1], card: height of the card's foot in the sleeve (null: none), push 0..1 }
  function bend(s) {
    const W = SLEEVE.w / 2, H = SLEEVE.h, n = s.welds.length;
    const off = COLS.map(u => { const p = (u + 1) / 2 * (n - 1), k = Math.min(n - 2, Math.floor(p)); return mix(s.welds[k], s.welds[k + 1], smooth(0, 1, p - k)); });
    for (const { side, g } of films) {
      const a = g.attributes.position.array; let q = 0;
      for (let j = 0; j < ny; j++) {
        const v = ROWS[j], y = v * H, down = H - y, near = Math.exp(-down / 24), far = Math.exp(-down / 34);
        for (let i = 0; i < nx; i++) {
          const u = COLS[i], pin = Math.pow(1 - u * u, 0.7), loose = off[i];
          let gap = 0.1 + FEEL.open * s.open * loose * pin * near;
          if (s.card != null) {                               // the films lie on the card, and swell a little before its foot
            gap = Math.max(gap, 0.42 * smooth(s.card - 5, s.card + 1, y) * smooth(1, 0.93, Math.abs(u)));
            gap += s.push * 1.5 * pin * Math.exp(-(((y - s.card + 4) / 8) ** 2));
          }
          const crease = Math.abs(s.twist) * (1 - loose) * pin * near;
          const both = s.twist * u * 13 * far * (1 - u * u * 0.3) + crease * 1.9 * Math.sin(u * 9 + down * 0.2 * Math.sign(s.twist)) + 0.16 * Math.sin(u * 5.1 + v * 7.3) * Math.sin(v * 11.7 - u * 2.2) * pin;
          // a pinch rubs the two films past each other: the front one goes one way and the back one the other, each with a fold of its own
          const way = side * (s.tug < -0.5 ? -1 : 1), slip = side * s.tug + way * 2.6 * s.pinch, du = u - s.px - way * 0.075 * s.pinch, r = Math.hypot(du * W, down + 3), hold = s.pinch * Math.exp(-((du / 0.5) ** 2)) * Math.exp(-down / 20), fold = s.pinch * Math.exp(-((du / 0.13) ** 2)) * Math.exp(-down / 15);
          const rays = s.pinch * 1.5 * Math.sin(Math.atan2(down + 3, du * W) * 9) * smooth(2, 9, r) * Math.exp(-r / 17) * pin;
          a[q++] = u * W + side * s.twist * 5.5 * pin * near * (0.25 + 0.75 * loose) - du * W * 0.42 * hold + slip * hold * 1.25;
          a[q++] = y - gap * gap * 0.022 * near - (side > 0 ? 4.4 : 1.2) * fold; a[q++] = side * (gap + (side > 0 ? 5.5 : 4.5) * fold + rays) + both;
        }
      }
      g.attributes.position.needsUpdate = true; g.computeVertexNormals();
    }
  }
  const set = (k, v) => films.forEach(f => { f.m.material.uniforms[k].value = v; });
  return { group, bend, set, dispose: () => films.forEach(f => { f.g.dispose(); f.m.material.dispose(); }) };
}
const round = (w, h, r) => { const s = new THREE.Shape(), x = w / 2; s.absarc(x - r, r, r, -Math.PI / 2, 0); s.absarc(x - r, h - r, r, 0, Math.PI / 2); s.absarc(-x + r, h - r, r, Math.PI / 2, Math.PI); s.absarc(-x + r, r, r, Math.PI, Math.PI * 1.5); s.closePath(); return s; };
const seamless = g => { g.setAttribute('aSeam', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count), 1)); return g; };
// the toploader: two stiff plates and the wall between them, open at the top
export function makeLoader() {
  const group = new THREE.Group(), face = seamless(new THREE.ShapeGeometry(round(LOADER.w, LOADER.h, LOADER.r), 10)), mats = [];
  const add = (g, m, order, z = 0) => { const o = new THREE.Mesh(g, m); o.renderOrder = order; o.position.z = z; mats.push(m); group.add(o); return o; };
  add(face, plastic({ plate: true, body: 0.05, shine: 0.3 }), 1, -LOADER.z); add(face, plastic({ plate: true, body: 0.035, shine: 0.62 }), 7, LOADER.z);
  const P = round(LOADER.w, LOADER.h, LOADER.r).getPoints(10), pos = [], idx = [];
  P.forEach((p, i) => { pos.push(p.x, p.y, -LOADER.z, p.x, p.y, LOADER.z); if (i < P.length - 1 && !(p.y > LOADER.h - 0.1 && P[i + 1].y > LOADER.h - 0.1)) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); });
  const wall = new THREE.BufferGeometry(); wall.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); wall.setIndex(idx); wall.computeVertexNormals(); seamless(wall);
  add(wall, plastic({ body: 0.16, shine: 0.5 }), 2);
  return { group, set: (k, v) => mats.forEach(m => { m.uniforms[k].value = v; }), dispose: () => { face.dispose(); wall.dispose(); mats.forEach(m => m.dispose()); } };
}
function cardGeometry() {
  const g = new THREE.ShapeGeometry(round(CARD.w, CARD.h, CARD.w * 0.046), 10), p = g.attributes.position, uv = g.attributes.uv;
  for (let k = 0; k < p.count; k++) uv.setXY(k, p.getX(k) / CARD.w + 0.5, p.getY(k) / CARD.h); return g;
}
function shadowTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'); g.scale(1, 0.5);
  const r = g.createRadialGradient(128, 128, 8, 128, 128, 126); r.addColorStop(0, 'rgba(38,44,70,.55)'); r.addColorStop(0.45, 'rgba(38,44,70,.22)'); r.addColorStop(1, 'rgba(38,44,70,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); return new THREE.CanvasTexture(c);
}

// ---------------------------------------------------------------- the scene one plays in
// onStep(state): the state it has come to; onFeel(what, 0..1): something one would hear or feel (pinch, snap, enter, slide, seat, stop, tap, slam, and home for the blow that brings the card in)
// sleeved: the card wears its sleeve already, so it begins there. renew(img, sleeved): the next card on the same desk
export async function mount(host, { img, sleeved = false, inset = () => ({ top: 0, bottom: 0 }), onStep, onFeel } = {}) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1));
  const canvas = renderer.domElement; canvas.tabIndex = 0; canvas.setAttribute('role', 'application'); canvas.setAttribute('aria-label', '슬리브 끼우기. 엔터 키를 누르면 다음 동작을 대신 해 줍니다.');
  host.append(canvas); const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, 1, 20, 4000);

  const sleeve = makeSleeve(), loader = makeLoader(), cardGeo = cardGeometry();
  // the print, with a light that wanders over it as it is turned
  const cardMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }), lean = { value: new THREE.Vector2() };
  cardMat.onBeforeCompile = s => { s.uniforms.uLean = lean; s.fragmentShader = s.fragmentShader.replace('void main() {', 'uniform vec2 uLean;\nvoid main() {').replace('#include <dithering_fragment>', `#include <dithering_fragment>
    #ifdef USE_MAP
    { float k = min(1., length(uLean) * 3.2), w = vMapUv.x * .8 + vMapUv.y * .6 - .7 + uLean.x * 1.5 - uLean.y * 1.5; vec3 hue = .5 + .5 * cos(6.283 * (w * 1.4 + vec3(0., .33, .67)));
      vec3 add = hue * exp(-w * w * 9.) * .2 + exp(-w * w * 60.) * .22; gl_FragColor.rgb = 1. - (1. - gl_FragColor.rgb) * (1. - add * k); }
    #endif`); };
  const backMat = new THREE.MeshBasicMaterial({ color: 0x3c4a8f, side: THREE.BackSide }), card = new THREE.Group();
  card.add(new THREE.Mesh(cardGeo, cardMat), new THREE.Mesh(cardGeo, backMat));
  async function print(src) { let t = null; try { t = await new THREE.TextureLoader().loadAsync(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; } catch (_) {} cardMat.map?.dispose(); cardMat.map = t; cardMat.color.set(t ? 0xffffff : 0xdfe4f2); cardMat.needsUpdate = true; }
  await print(img);
  const pack = new THREE.Group(); pack.add(sleeve.group, card);   // the sleeve, and the card once it is in
  const shade = shadowTexture(), dark = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false })); dark.rotation.x = -Math.PI / 2; dark.position.y = 0.05; dark.renderOrder = 0;
  const stage = new THREE.Group(); stage.add(pack, loader.group); scene.add(stage, dark);
  // what a blow throws up from the desk: a ring of air and a little dust
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 1 }, f: { value: 0 } }, vertexShader: 'varying vec2 q; void main() { q = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 q; uniform float k, f; void main() { float r = length(q), e = mix(.34, .93, 1. - pow(1. - k, 3.)), w = mix(.2, .06, k); gl_FragColor = vec4(1., 1., 1., smoothstep(w, 0., abs(r - e)) * f * (1. - k) * step(r, 1.)); }' })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.3; ring.renderOrder = 0;
  const N = 26, bits = Array.from({ length: N }, () => ({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0 })), dustGeo = new THREE.BufferGeometry(); dustGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3));
  const puff = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), r = g.createRadialGradient(16, 16, 0, 16, 16, 16); r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
  const dust = new THREE.Points(dustGeo, new THREE.PointsMaterial({ map: puff, color: 0xf7f9ff, size: 5, transparent: true, opacity: 0, depthWrite: false })); dust.frustumCulled = false; dust.renderOrder = 8; scene.add(ring, dust);

  // ------------------------------------------------ what there is to know
  let state = 'sealed', alive = true, touched = false, auto = null, clock = 0, since = 0;
  const S = { twist: 0, twistTo: 0, open: 0, openV: 0, openTo: 0, welds: [], tear: null, px: 0, pinch: 0, pinchTo: 0, tug: 0, tugTo: 0, push: 0, sweep: -1 };
  const T = { x: 0, y: 0, tx: 0, ty: 0 };                    // how it is turned to look at
  const C = { x: 0, y: 0, z: 0, rz: 0, tx: 0, ty: 0, in: false, d: 0 };             // the card: its foot, in the sleeve's own measure
  const P = { x: 0, y: FEEL.float, tx: 0, ty: FEEL.float, z: 0, rz: 0, in: false, d: 0, dTo: 0, slide: null };   // the sleeve; d: how deep in the toploader
  const L = { x: 170, tx: 170, y: 0, ty: 0, rz: 0, hop: 0, hopV: 0, armed: true, hits: 0 };
  let shake = 0, still = 0, punch = 0, jolt = 0, blow = 9, drag = null;   // still: the blink in which a blow stops everything
  const step = s => { state = s; since = clock; if (drag) { if (s !== 'slam') drag = null; } touched = false; canvas.style.cursor = 'grab'; onStep?.(s); };
  const feel = (what, k = 1) => { onFeel?.(what, clamp(k)); };
  function reset() {
    S.welds = Array(FEEL.welds).fill(0); Object.assign(S, { twist: 0, twistTo: 0, open: 0, openV: 0, openTo: 0, tear: null, px: 0, pinch: 0, pinchTo: 0, tug: 0, tugTo: 0, push: 0, sweep: -1 }); Object.assign(T, { x: 0, y: 0, tx: 0, ty: 0 });
    Object.assign(C, { x: 0, tx: 0, y: SLEEVE.h + 150, ty: SLEEVE.h + 150, z: 0, rz: 0, in: false, d: 0 });
    Object.assign(P, { x: 0, y: FEEL.float, tx: 0, ty: FEEL.float, z: 0, rz: 0, in: false, d: 0, dTo: 0, slide: null });
    Object.assign(L, { x: 170, tx: 170, y: 0, ty: 0, rz: 0, hop: 0, hopV: 0, armed: true, hits: 0 }); settle(); drag = null; shake = still = punch = jolt = 0; blow = 9;
  }
  function begin(worn) {
    reset(); if (worn) { S.welds.fill(1); S.open = S.openTo = 0.12; S.tear = { t: 9 }; Object.assign(C, { in: true, d: SLEEVE.h - 1.6, y: 0, ty: -9 }); }
    step(worn ? 'sleeved' : 'sealed');
  }
  async function renew(src, worn = false) { await print(src); if (!alive) return; begin(worn); cam.y = SHOW[state][0]; cam.h = reach(); wake(); }

  // ------------------------------------------------ the picture: what each step needs to show, clear of the page's own bars
  const SHOW = { sealed: [FEEL.float + 74, 92, 82], open: [FEEL.float + 98, 208, 84], sleeved: [FEEL.float + 45, 142, 92], loader: [98, 218, 92], slam: [80, 186, 92], done: [62, 142, 92] };
  const cam = { y: SHOW.sealed[0], h: 0 }; let W = 1, H = 1;
  const shown = () => state === 'open' && clock - since < 0.75 && !drag && !auto ? 'sealed' : state;   // the mouth springs open: seen from near before the picture draws back
  function reach() { const [, h, w] = SHOW[shown()], { top = 0, bottom = 0 } = inset(), free = Math.max(160, H - top - bottom); return Math.max(h * H / free, w * H / W); }
  function look(dt) {
    const k = dt < 0 || reduce.matches ? 1 : 1 - Math.exp(-dt * 4.2), { top = 0, bottom = 0 } = inset(); cam.y += (SHOW[shown()][0] - cam.y) * k; cam.h += (reach() - cam.h) * k;
    const d = cam.h * (1 - punch) / 2 / Math.tan(camera.fov * Math.PI / 360), tilt = 0.3; camera.position.set(0, cam.y + Math.sin(tilt) * d + (reduce.matches ? 0 : Math.sin(clock * 88) * shake), Math.cos(tilt) * d); camera.lookAt(0, cam.y + (reduce.matches ? 0 : Math.sin(clock * 88) * shake), 0);
    camera.setViewOffset(W, H, 0, (bottom - top) / 2, W, H); camera.updateMatrixWorld();
  }
  function fit() { W = host.clientWidth || 1; H = host.clientHeight || 1; renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix(); look(-1); }

  // ------------------------------------------------ the hand
  const ray = new THREE.Raycaster(), flat = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), hit = new THREE.Vector3(), ndc = new THREE.Vector2();
  function where(e) { const r = canvas.getBoundingClientRect(); ndc.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(ndc, camera); return ray.ray.intersectPlane(flat, hit) ? [hit.x, hit.y] : [0, 0]; }
  const cardFoot = () => C.in ? SLEEVE.h - C.d : C.y;
  function over([x, y]) {                                   // what lies under the pointer that this step lets one hold; a finger gets some room
    const m = 8, on = (cx, y0, w, h) => Math.abs(x - cx) < w / 2 + m && y > y0 - m && y < y0 + h + m;
    if (state === 'sealed') return on(P.x, P.y + 25, SLEEVE.w + 20, SLEEVE.h - 10) ? 'mouth' : null;
    if (state === 'open') return on(P.x + C.x, P.y + cardFoot(), CARD.w, CARD.h) ? 'card' : null;
    if (state === 'loader') return on(P.x, P.y, SLEEVE.w, SLEEVE.h) ? 'pack' : null;
    if (state === 'slam') return on(L.x, L.y, LOADER.w, LOADER.h + 50) ? 'loader' : null;
    return 'turn';                                         // to be looked at: from anywhere
  }
  function down(e) {
    if (drag || auto || (e.pointerType === 'mouse' && e.button)) return; const p = where(e), what = over(p); if (!what) return;
    touched = true; canvas.setPointerCapture(e.pointerId); canvas.style.cursor = 'grabbing';
    drag = { id: e.pointerId, what, at: p, last: p, log: [[e.timeStamp, p[1]]], moved: 0, dx: 0, dy: 0 };
    if (what === 'card') { drag.dx = C.x - p[0]; drag.dy = cardFoot() - p[1]; C.tx = C.x; C.ty = cardFoot(); }
    if (what === 'pack') { drag.dx = P.x - p[0]; drag.dy = P.y - p[1]; P.tx = P.x; P.ty = P.y; }
    if (what === 'mouth') { S.px = clamp((p[0] - P.x) / (SLEEVE.w / 2), -0.72, 0.72); S.pinchTo = 1; feel('pinch', 0.5); }
    if (what === 'loader') { drag.dx = L.x - p[0]; drag.dy = L.y - p[1]; }
    if (what === 'turn') { drag.px = [e.clientX, e.clientY]; drag.from = [T.tx, T.ty]; }
  }
  function move(e) {
    if (!drag) { if (e.pointerType === 'mouse' && !auto) { canvas.style.cursor = over(where(e)) ? 'grab' : ''; if (looking() && !reduce.matches) { const r = canvas.getBoundingClientRect(); T.tx = ((e.clientX - r.left) / r.width * 2 - 1) * FEEL.turn[0]; T.ty = ((e.clientY - r.top) / r.height * 2 - 1) * FEEL.turn[1]; } } return; }
    if (e.pointerId !== drag.id) return; const p = where(e), dx = p[0] - drag.last[0]; drag.moved += Math.hypot(dx, p[1] - drag.last[1]); drag.last = p;
    drag.log.push([e.timeStamp, p[1]]); while (drag.log.length > 2 && e.timeStamp - drag.log[0][0] > 130) drag.log.shift();
    if (drag.what === 'mouth') { S.tugTo = clamp((p[0] - drag.at[0]) * 0.9, -9, 9); if (Math.hypot(p[0] - drag.at[0], p[1] - drag.at[1]) > FEEL.tug) snap(); return; }
    if (drag.what === 'turn') { const k = 2.6 / Math.min(W, H); T.tx = clamp(drag.from[0] + (e.clientX - drag.px[0]) * k, -FEEL.far, FEEL.far); T.ty = clamp(drag.from[1] + (e.clientY - drag.px[1]) * k, -0.7, 0.7); return; }
    if (drag.what === 'card') { C.tx = p[0] + drag.dx; C.ty = p[1] + drag.dy; }
    if (drag.what === 'pack') { P.tx = p[0] + drag.dx; P.ty = p[1] + drag.dy; }
    if (drag.what === 'loader') { const x = clamp(p[0] + drag.dx, -34, 34); L.lean = clamp((x - L.x) * 0.012, -0.07, 0.07); L.x = L.tx = x; bring(p[1] + drag.dy, speed()); }
  }
  const looking = () => state === 'sleeved' || state === 'done';
  const speed = () => { const b = drag.log.at(-1), a = drag.log.reduce((m, q) => q[1] >= m[1] ? q : m, b); return a === b ? 0 : (a[1] - b[1]) / Math.max(8, b[0] - a[0]) * 1000; };   // mm/s from the top of the swing
  function up(e) {
    if (!drag || e.pointerId !== drag.id) return; const { what, moved } = drag; drag = null; canvas.style.cursor = 'grab'; if (what === 'turn') T.tx = T.ty = 0;
    if (what === 'mouth') { S.pinchTo = 0; S.tugTo = 0; if (e.type === 'pointerup' && state === 'sealed') snap(); }   // a mere pinch does it too
    if (state === 'slam') { L.ty = FEEL.hover; L.tx = 0; if (what === 'loader' && moved < 3 && e.type === 'pointerup') next(); }   // a tap does one blow
  }
  canvas.addEventListener('pointerdown', down); canvas.addEventListener('pointermove', move); for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(t, up);
  canvas.addEventListener('pointerleave', () => { if (!drag) T.tx = T.ty = 0; });
  canvas.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); next(); }
    const a = { ArrowLeft: [-0.2, 0], ArrowRight: [0.2, 0], ArrowUp: [0, -0.2], ArrowDown: [0, 0.2] }[e.key]; if (a && looking()) { e.preventDefault(); T.tx = clamp(T.tx + a[0], -FEEL.far, FEEL.far); T.ty = clamp(T.ty + a[1], -0.7, 0.7); } });

  // ------------------------------------------------ the mouth
  function snap() {                                          // it tears open from the pinch outwards and stays there, without a wobble
    if (S.tear) return; S.tear = { t: 0 }; S.pinchTo = 0; S.pinch *= 0.6; S.tugTo = 0; S.openTo = 1; S.openV = 26; punch = Math.max(punch, 0.03);
    feel('snap', 1); C.ty = SLEEVE.h + 26; step('open');     // the card has waited out of the picture
  }
  // ------------------------------------------------ the desk
  function bring(y, v) {                                     // it is where the hand is, at once
    if (y > FEEL.lift) L.armed = true;
    L.ty = clamp(y, 0, 86); L.y = L.ty; if (y <= 0 && L.armed) land(v);
  }
  function land(v) {
    L.armed = false; if (v < FEEL.soft) { feel('tap', 0.2); return; }
    const k = clamp((v - FEEL.soft) / (FEEL.hard - FEEL.soft)), left = LOADER.h - LOADER.in - P.d, all = LOADER.h - LOADER.in - FEEL.half; let go = Math.max(all * mix(FEEL.least, FEEL.most, k), 6); if (left - go < 4) go = left;
    L.hits++; P.slide = { from: P.d, to: P.d + go, t: 0, T: 0.085 + go * 0.0014 }; L.hop = 0; L.hopV = 75 + 95 * k; feel(go === left ? 'home' : 'slam', 0.35 + 0.65 * k); if (reduce.matches) return;
    still = 0.03 + 0.045 * k; shake = 1.6 + 3.4 * k; punch = 0.02 + 0.045 * k; jolt = (Math.random() < 0.5 ? -1 : 1) * (0.012 + 0.03 * k); blow = 0; ring.material.uniforms.f.value = 0.55 + 0.45 * k; ring.position.x = L.x;
    bits.forEach((b, i) => { const s = i % 2 ? 1 : -1, u = Math.random(); b.x = L.x + s * (14 + 26 * u); b.y = 0.6; b.z = 3 + Math.random() * 8; b.vx = s * (30 + 120 * Math.random()) * (0.5 + 0.7 * k); b.vy = (18 + 55 * Math.random()) * (0.4 + 0.8 * k); b.vz = 10 + 50 * Math.random(); }); dust.material.userData.k = 0.35 + 0.5 * k;
  }

  // ------------------------------------------------ doing it for one: the same values, moved by a clock
  const run = (sec, fn) => new Promise(done => { auto = { t: 0, sec: reduce.matches ? 0.2 : sec, fn, done }; });
  const ease = k => k < 0.5 ? 4 * k * k * k : 1 - (2 - 2 * k) ** 3 / 2;
  let busy = false, turn = 0;                                // turn: a new step or card ends whatever was still being done for the one before
  const settle = () => { turn++; auto?.done(); auto = null; };
  async function next() {                                    // the next motion of this step
    if (busy || drag || !alive) return; busy = true; touched = true;
    try {
      if (state === 'sealed') { S.px = 0.2; S.pinchTo = 1; feel('pinch', 0.5); await run(0.32, () => {}); await run(0.1, k => { S.tugTo = 7 * k; }); snap(); await run(0.5, () => {}); }
      else if (state === 'open') { const x0 = C.x, y0 = cardFoot(), out = !C.in && y0 < SLEEVE.h + 4;
        if (out) await run(0.4, k => { C.tx = x0 * (1 - k); C.ty = mix(y0, SLEEVE.h + 14, ease(k)); });
        const y1 = cardFoot(); await run(1.15, k => { C.tx = C.x * (1 - k); C.ty = mix(y1, -4, ease(k)); }); }
      else if (state === 'loader') {                         // over the mouth first, once the toploader has come in
        if (!P.in && (P.y < LOADER.h + 4 || Math.abs(L.x) > 1)) { P.tx = 0; P.ty = LOADER.h + 12; for (let i = 0; i < 6 && state === 'loader' && (P.y < LOADER.h + 4 || Math.abs(L.x) > 1); i++) await run(0.25, () => {}); }
        const y0 = P.y; await run(1, k => { P.tx = 0; P.ty = mix(y0, LOADER.h - FEEL.half - 6, ease(k)); }); }
      else if (state === 'slam') { const y0 = L.y; await run(0.17, k => { L.y = L.ty = mix(y0, FEEL.hover + 20, ease(k)); L.armed = true; }); await run(0.07, k => { if (L.armed) bring(mix(FEEL.hover + 20, 0, k * k), 900); }); await run(0.22, () => {}); if (state === 'slam') L.ty = FEEL.hover; }
    } finally { busy = false; }
  }
  async function finish() {                                  // the rest of the sleeve, or of the toploader
    const goal = ['sealed', 'open'].includes(state) ? ['sleeved'] : ['done']; if (busy || state === 'sleeved' || state === 'done') return;
    drag = null; const mine = ++turn;
    for (let i = 0; i < 14 && alive && mine === turn && !goal.includes(state) && state !== 'sleeved'; i++) { await next(); if (mine === turn) await run(state === 'slam' ? 0.18 : 0.3, () => {}); }
  }
  function withLoader() { if (state !== 'sleeved') return; settle(); T.tx = T.ty = 0; P.tx = 0; P.ty = LOADER.h + 12; L.x = 170; L.tx = 0; L.ty = L.y = 0; step('loader'); }

  // ------------------------------------------------ time
  const to = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
  function tick(dt) {
    clock += dt; shake = to(shake, 0, still > 0 ? 2 : 11, dt); punch = to(punch, 0, still > 0 ? 0 : 9, dt); if (still > 0) { still -= dt; return; }
    if (auto) { const a = auto; a.t += dt; const k = Math.min(1, a.t / a.sec); a.fn(k); if (k >= 1 && auto === a) { auto = null; a.done(); } }
    // the mouth. Left alone, it stirs a little now and then to show where to take hold
    const idle = state === 'sealed' && !touched && !reduce.matches ? 0.42 * Math.max(0, Math.sin(clock * 0.9 - 0.6)) ** 4 * Math.sin(clock * 9) : 0;
    S.twist = to(S.twist, idle, 20, dt); S.pinch = to(S.pinch, S.pinchTo, S.tear ? 60 : 34, dt); S.tug = to(S.tug, S.tugTo, S.tear ? 50 : 40, dt);
    if (S.tear) { S.tear.t += dt; for (let i = 0; i < S.welds.length; i++) if (S.tear.t > Math.abs(i / (FEEL.welds - 1) * 2 - 1 - S.px) / 2 * FEEL.rip) S.welds[i] = to(S.welds[i], 1, 75, dt); }
    S.openV += ((S.openTo - S.open) * 1000 - S.openV * 64) * dt; S.open = clamp(S.open + S.openV * dt, 0, 1.55);
    const was = C.d;
    if (state === 'open') {                                  // the card, loose or in the mouth
      if (!C.in) {
        const lip = SLEEVE.h, high = C.ty > lip - 1 || C.y > lip - 0.5, near = high && Math.abs(C.tx) < FEEL.lane + 6 && C.ty < lip + 16 ? smooth(FEEL.lane + 6, FEEL.lane - 3, Math.abs(C.tx)) * smooth(lip + 16, lip + 4, C.ty) : 0;
        const x0 = C.x; C.x = to(C.x, C.tx * (1 - near), 24, dt); const old = C.y; let ty = C.ty;
        const lane = Math.abs(C.x) < 3.2 && Math.abs(C.tx) < FEEL.lane && C.z < 4; if (old >= lip - 0.5 && ty < lip && near > 0 && !lane) ty = lip + 0.5;   // over the mouth: it waits until it stands straight
        C.y = to(C.y, ty, drag || auto ? 24 : 6, dt); C.z = to(C.z, near > 0.4 ? 0 : C.y < lip + 6 ? 13 : 5, 16, dt); C.rz = to(C.rz, clamp((x0 - C.x) * 0.05, -0.14, 0.14) + (drag || auto ? 0 : reduce.matches ? 0 : Math.sin(clock * 1.3) * 0.012), 10, dt);
        if (old >= lip - 0.5 && C.y < lip && lane) { C.in = true; C.d = 0.2; feel('enter', 0.4); }
      } else {
        const want = clamp(SLEEVE.h - C.ty, -6, SLEEVE.h - 1.6), tight = mix(24, 10, smooth(8, 80, C.d)); C.d = to(C.d, want, tight, dt); C.x = to(C.x, 0, 20, dt); C.z = to(C.z, 0, 24, dt); C.rz = to(C.rz, clamp(C.tx * 0.0016, -0.012, 0.012) * (1 - C.d / 90), 14, dt);
        if (C.d < -1) { C.in = false; C.y = SLEEVE.h + 1; }
        if (C.d > 83) { C.ty = -9; S.openTo = 0.12; feel('seat', 0.8); S.sweep = -0.2; step('sleeved'); }
      }
    } else if (C.in) { C.d = to(C.d, SLEEVE.h - 1.6, 13, dt); C.x = to(C.x, 0, 20, dt); C.z = to(C.z, 0, 24, dt); C.rz = to(C.rz, 0, 14, dt); }
    const v = Math.abs(C.d - was) / Math.max(dt, 0.001); S.push = to(S.push, clamp(v / 160) * (C.d < 88 ? 1 : 0), 12, dt); if (C.in && v > 25) feel('slide', v / 400);

    // the toploader and the sleeve in it
    if (drag?.what !== 'loader') L.x = to(L.x, L.tx, state === 'slam' || state === 'done' ? 12 : 6, dt);
    if (state === 'loader') {
      if (!P.in) {
        const lip = LOADER.h, near = Math.abs(P.tx) < FEEL.lane + 6 && P.ty < lip + 14 && P.y > lip - 0.5 ? smooth(FEEL.lane + 6, FEEL.lane - 3, Math.abs(P.tx)) : 0, old = P.y, x0 = P.x; let ty = P.ty;
        P.x = to(P.x, P.tx * (1 - near), 22, dt); const lane = Math.abs(P.x) < 3 && Math.abs(P.tx) < FEEL.lane && P.z < 3 && Math.abs(L.x) < 2; if (old >= lip - 0.5 && ty < lip && near > 0 && !lane) ty = lip + 0.5;
        P.y = to(P.y, ty, 20, dt); P.z = to(P.z, near > 0.4 || P.y > lip + 8 ? 0 : 14, 16, dt); P.rz = to(P.rz, clamp((x0 - P.x) * 0.05, -0.12, 0.12), 10, dt);
        if (old >= lip - 0.5 && P.y < lip && lane) { P.in = true; P.d = 0.2; feel('enter', 0.6); }
      } else {
        const want = LOADER.h - P.ty, held = want > FEEL.half ? FEEL.half + 2.2 * (1 - Math.exp(-(want - FEEL.half) / 14)) : want, old = P.d; P.d = to(P.d, held, 18, dt); P.x = to(P.x, 0, 20, dt); P.z = to(P.z, 0, 20, dt); P.rz = to(P.rz, 0, 14, dt);
        if (P.d < 0) { P.in = false; P.y = LOADER.h + 1; } else if (P.d > FEEL.half - 1.5) { feel('stop', 0.6); P.dTo = FEEL.half; L.ty = FEEL.hover; L.armed = true; drag = null; step('slam'); }
        else if (Math.abs(P.d - old) / Math.max(dt, 0.001) > 25) feel('slide', 0.4);
      }
    }
    if (state === 'slam') {
      const idleUp = !touched && !drag && !auto && !reduce.matches ? 2.4 * Math.sin(clock * 2.2) : 0; if (!drag && !auto) L.y = to(L.y, L.ty + (L.ty > 8 ? idleUp : 0), 15, dt);
      L.lean = to(L.lean || 0, 0, 12, dt); L.rz = to(L.rz, L.lean * smooth(1, 16, L.y), 30, dt);
      if (!P.slide) P.d = to(P.d, P.dTo, 16, dt);
    } else { L.y = to(L.y, L.ty, 9, dt); L.rz = to(L.rz, 0, 10, dt); }
    if (P.slide) { const s = P.slide; s.t += dt; const k = Math.min(1, s.t / s.T); P.d = mix(s.from, s.to, 1 - (1 - k) ** 2.4); if (k >= 1) { P.dTo = P.d = s.to; P.slide = null; if (P.d > LOADER.h - LOADER.in - 0.2 && state === 'slam') { L.ty = 12; L.tx = 0; S.sweep = -0.2; feel('seat', 1); step('done'); } } }
    if (L.hop || L.hopV) { L.hopV -= 1500 * dt; L.hop += L.hopV * dt; if (L.hop <= 0) { L.hop = 0; L.hopV = L.hopV < -40 ? -L.hopV * 0.32 : 0; } }
    if (P.in) P.y = L.y + L.hop + LOADER.h - P.d; else if (state !== 'loader') { P.y = to(P.y, P.ty, 7, dt); P.x = to(P.x, P.tx, 9, dt); }
    jolt = to(jolt, 0, 9, dt); blow += dt; ring.material.uniforms.k.value = clamp(blow / 0.42);
    for (const b of bits) { b.x += b.vx * dt; b.y = Math.max(0.6, b.y + b.vy * dt); b.z += b.vz * dt; b.vx *= Math.exp(-5 * dt); b.vz *= Math.exp(-5 * dt); b.vy = b.vy * Math.exp(-4 * dt) - 60 * dt; }
    const turnable = looking(); T.x = to(T.x, turnable ? T.tx : 0, drag ? 22 : 9, dt); T.y = to(T.y, turnable ? T.ty : 0, drag ? 22 : 9, dt);
    if (S.sweep > -0.9) { S.sweep += dt * 1.5; if (S.sweep > 1.5) S.sweep = -1; }
  }
  function draw() {
    const inside = C.in ? SLEEVE.h - C.d : null; sleeve.bend({ open: S.open, twist: S.twist, welds: S.welds, card: inside, push: S.push, px: S.px, pinch: S.pinch, tug: S.tug }); sleeve.set('uSweep', state === 'done' ? -1 : S.sweep); loader.set('uSweep', state === 'done' ? S.sweep : -1);
    card.position.set(C.x, inside ?? C.y, C.z); card.rotation.z = C.rz; card.visible = state !== 'sealed' || cam.h > 0;
    loader.group.position.set(L.x, L.y + L.hop, 0); loader.group.rotation.z = L.rz + jolt * Math.cos(clock * 60); loader.group.visible = L.x < 168;
    if (P.in) { const r = loader.group.rotation.z, h = LOADER.h - P.d; pack.position.set(L.x + P.x - Math.sin(r) * h, L.y + L.hop + Math.cos(r) * h, P.z); pack.rotation.z = r; } else { pack.position.set(P.x, P.y, P.z); pack.rotation.z = P.rz; }
    const main = state === 'loader' || state === 'slam' || state === 'done', h = main ? L.y + L.hop : P.y, k = clamp(1 - h / 85); dark.position.x = main ? L.x : P.x; dark.scale.set(LOADER.w * mix(1.6, 1.22, k), mix(44, 20, k), 1); dark.material.opacity = mix(0.25, 1, k * k);
    // turned about its own middle
    const mid = main ? L.y + LOADER.h / 2 : P.y + SLEEVE.h / 2; stage.rotation.set(T.y, T.x, 0); hit.set(0, mid, 0).applyEuler(stage.rotation); stage.position.set(-hit.x, mid - hit.y, -hit.z); lean.value.set(T.x, T.y);
    ring.scale.set(190, 120, 1); ring.visible = blow < 0.42; const age = clamp(blow / 0.6); dust.visible = age < 1; dust.material.opacity = (dust.material.userData.k || 0) * (1 - age) ** 1.5;
    if (dust.visible) { const a = dustGeo.attributes.position; bits.forEach((b, i) => a.setXYZ(i, b.x, b.y, b.z)); a.needsUpdate = true; }
    renderer.render(scene, camera);
  }
  let raf = 0, last = 0;
  function frame(now) {
    raf = 0; if (!alive) return; let dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
    for (; dt > 0; dt -= 1 / 90) { tick(Math.min(dt, 1 / 90)); } look(Math.max(0.001, Math.min(0.05, (now - prev) / 1000))); prev = now; draw(); if (!document.hidden) raf = requestAnimationFrame(frame); else last = 0;
  }
  let prev = 0; const wake = () => { if (!raf && alive && !document.hidden) { last = 0; prev = performance.now(); raf = requestAnimationFrame(frame); } };
  const ro = new ResizeObserver(fit); ro.observe(host); document.addEventListener('visibilitychange', wake);
  state = sleeved ? 'sleeved' : 'sealed'; begin(sleeved); fit(); cam.y = SHOW[state][0]; cam.h = reach(); wake();
  return { next, finish, withLoader, renew, canvas, get state() { return state; }, peek: () => ({ state, hits: L.hits, card: +C.d.toFixed(1), cardIn: C.in, pack: +P.d.toFixed(1), welds: S.welds.filter(w => w > 0.5).length, turn: [+T.x.toFixed(2), +T.y.toFixed(2)], x: +L.x.toFixed(1), z: +C.z.toFixed(1), y: +L.y.toFixed(1) }),
    spot: (x, y) => { const v = new THREE.Vector3(x, y, 0).project(camera), r = canvas.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
    dispose() { if (!alive) return; alive = false; cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener('visibilitychange', wake); sleeve.dispose(); loader.dispose(); cardGeo.dispose(); cardMat.map?.dispose(); cardMat.dispose(); backMat.dispose(); shade.dispose(); puff.dispose(); ring.geometry.dispose(); ring.material.dispose(); dustGeo.dispose(); dust.material.dispose(); dark.geometry.dispose(); dark.material.dispose(); renderer.dispose(); canvas.remove(); } };
}
