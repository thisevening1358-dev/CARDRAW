// The street outside the windows (owner 2026-12-23: rather than a village, show the street the game already has): the houses, shops,
// poles and trees of the alley the chibi walks up to the vending machine (assets/3d/street_alley.glb), set in one row across the
// road from the room, which looks down on it from upstairs. One stretch 3.4 m long repeats behind each wall. It is drawn on its own
// with the room's camera into a picture the size of the canvas, and the window panes (M_View, room-sun.js) show that picture at the
// same spot of the screen: so it is seen from the very angle the room is. Behind it room-sun.js keeps the sky, the moon, the ridges.
//   the light   worked out once in Blender, three greys in one picture: the sun with its shadows, the open sky, shops and street lamps
//   the lean    the camera looks down at the room: as the view tilts or turns, the street follows only part of the way, or it would
//               slip out of the panes. Every piece leans by its own foot (the 4th number), so houses stay upright and whole
//   the walls   each window also gets the thickness of the wall round its pane
// .bin (D:\blender-mcp\street\street.py): vertices, indices, 32-bit?, 0; then per vertex 4 x int16 (along, up, depth, depth of its
// foot; 1/4000 m), 4 x uint8 (colour, which light), 2 x uint16 (place in the light picture; for the branch its normal instead),
// 2 x uint16 (place in the alley's own picture)
import * as THREE from 'three';

const LONG = 3.402, OFF = [0.35, 1.9], V = '20261224g', AT = 'assets/3d/scenery/';   // OFF: the two walls do not start with the same house
const DEEP = 0.12;                                            // the wall's thickness
const TOUCH = matchMedia('(pointer: coarse)').matches;

const TONE = `
uniform float uNight; vec3 lit(vec3 alb, float sun, float sky, float lamp) {
  float eve = smoothstep(0.0, 0.42, uNight), dark = smoothstep(0.38, 1.0, uNight);
  vec3 s = mix(mix(vec3(0.86, 0.77, 0.60), vec3(0.98, 0.50, 0.30), eve), vec3(0.075, 0.115, 0.225), dark);
  vec3 a = mix(mix(vec3(0.40, 0.47, 0.56), vec3(0.42, 0.36, 0.46), eve), vec3(0.030, 0.046, 0.105), dark);
  return alb * (s * sun + a * sky + vec3(1.0, 0.50, 0.17) * lamp * smoothstep(0.35, 1.0, dark));
}
vec3 far(vec3 c, float s) {                                    // softer and paler the farther off
  float eve = smoothstep(0.0, 0.42, uNight), dark = smoothstep(0.38, 1.0, uNight);
  return mix(c, mix(mix(vec3(0.62, 0.77, 0.84), vec3(0.76, 0.48, 0.42), eve), vec3(0.030, 0.052, 0.125), dark), 0.52 * smoothstep(1.2, 3.6, s));
}
vec4 show(vec3 c) { return vec4(pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)), 1.0); }
`;
// a line of sight belongs to the wall it goes out through: past the corner the other wall's street has it
const WALLS = `
varying vec3 vW; flat varying float vSide;
void mine() { vec3 c = cameraPosition, d = vW - c; float t = vSide > 0.5 ? c.x / -d.x : c.z / -d.z; if ((vSide > 0.5 ? c.z + d.z * t : c.x + d.x * t) < 0.0) discard; }
`;
const PLACE = `
uniform vec2 uLean[2]; varying vec3 vW; flat varying float vSide;
vec4 place(vec3 p, float foot, float side) {                   // p: along, up, depth
  p.xy += uLean[int(side + 0.5)] * foot; vSide = side; vW = side > 0.5 ? vec3(-p.z, p.y, p.x) : vec3(p.x, p.y, -p.z);
  return projectionMatrix * viewMatrix * vec4(vW, 1.0);
}
`;

async function load(name) {
  const b = await (await fetch(`${AT}${name}.bin?v=${V}`)).arrayBuffer(), [n, m, big] = new Uint32Array(b, 0, 4), g = new THREE.InstancedBufferGeometry();
  const i16 = new THREE.InterleavedBuffer(new Int16Array(b, 16, n * 10), 10), u8 = new THREE.InterleavedBuffer(new Uint8Array(b, 16, n * 20), 20), u16 = new THREE.InterleavedBuffer(new Uint16Array(b, 16, n * 10), 10), i8 = new THREE.InterleavedBuffer(new Int8Array(b, 16, n * 20), 20);
  g.setAttribute('position', new THREE.InterleavedBufferAttribute(i16, 3, 0)); g.setAttribute('foot', new THREE.InterleavedBufferAttribute(i16, 1, 3)); g.setAttribute('tint', new THREE.InterleavedBufferAttribute(u8, 4, 8, true));
  if (name === 'branch') g.setAttribute('nor', new THREE.InterleavedBufferAttribute(i8, 3, 12, true)); else { g.setAttribute('spot', new THREE.InterleavedBufferAttribute(u16, 2, 6, true)); g.setAttribute('part', new THREE.InterleavedBufferAttribute(u16, 2, 8, true)); }
  g.setIndex(new THREE.BufferAttribute(big ? new Uint32Array(b, 16 + n * 20, m) : new Uint16Array(b, 16 + n * 20, m), 1));
  return g;
}

export function street(renderer, { W, D, home, night, time, wake }) {
  const scene = new THREE.Scene(), pic = new THREE.WebGLRenderTarget(2, 2, { samples: 4 }), full = new THREE.Vector2(1, 1);
  const U = { uStreet: { value: pic.texture }, uStreetPx: { value: full } };   // for the panes
  const lean = { value: [new THREE.Vector2(), new THREE.Vector2()] }, lamp = { value: null }, skin = { value: null };
  scene.matrixWorldAutoUpdate = false;
  const base = { side: THREE.DoubleSide, toneMapped: false };
  const landMat = new THREE.ShaderMaterial({ ...base, uniforms: { uNight: night, uLean: lean, uLamp: lamp, uSkin: skin },
    vertexShader: `attribute vec4 tint; attribute float foot; attribute vec2 spot, part, copy; varying vec4 vC; varying vec2 vU, vP; varying float vS;\n${PLACE}
void main() { vec3 q = position / 4000.0; q.x = copy.x > 0.5 ? copy.y - q.x : q.x + copy.y;   // the other wall runs the other way: or its shop signs would be mirrored
  vC = tint; vU = spot; vP = part; vS = q.z; gl_Position = place(q, foot / 4000.0, copy.x); }`,
    fragmentShader: `varying vec4 vC; varying vec2 vU, vP; varying float vS; uniform sampler2D uLamp, uSkin;\n${TONE}${WALLS}
void main() {
  mine(); vec3 l = texture2D(uLamp, vec2(vU.x, 1.0 - vU.y)).rgb, skin = texture2D(uSkin, vec2(vP.x, 1.0 - vP.y)).rgb; l *= l; l.g = max(l.g, 0.2);
  vec3 c = far(lit(pow(vC.rgb * skin, vec3(2.05)) * 1.2, l.r, l.g, l.b), vS);
  float dark = smoothstep(0.38, 1.0, uNight), on = vC.a < 0.01 ? 0.0 : smoothstep(vC.a * 0.85, vC.a * 0.85 + 0.1, dark - 0.05);   // one after the other
  gl_FragColor = mix(show(c), vec4(min(vec3(1.0), vec3(1.0, 0.83, 0.52) * (0.66 + 0.3 * skin + 0.45 * dot(skin, vec3(0.3, 0.6, 0.1)))), 1.0), on);
}` });
  const twigMat = new THREE.ShaderMaterial({ ...base, uniforms: { uNight: night, uLean: lean, uT: time },
    vertexShader: `attribute vec4 tint; attribute vec3 nor; attribute vec4 root, way; varying vec3 vC, vN; uniform float uT;\n${PLACE}
void main() {                                                  // root: along, up, depth, which wall; way: to which side, its moment in the wind, size
  vec3 q = position / 4000.0 * way.z; float r = length(q.xy);
  float a = (0.040 * sin(uT * 0.8 + way.y) + 0.022 * sin(uT * 1.9 + way.y * 2.3)) * (0.35 + 1.5 * r) + 0.03 * sin(uT * 2.6 + q.x * 21.0 + way.y) * r, c = cos(a), s = sin(a);
  q.xy = vec2(c * q.x - s * q.y, s * q.x + c * q.y); q.x *= way.x; vC = tint.rgb; vN = nor * vec3(way.x, 1.0, 1.0);
  gl_Position = place(root.xyz + q, root.z, root.w);
}`,
    fragmentShader: `varying vec3 vC, vN;\n${TONE}${WALLS}
void main() { mine(); vec3 n = normalize(vN); if (n.z > 0.0) n = n * vec3(1.0, 1.0, -1.0);
  float up = 0.5 + 0.5 * n.y; gl_FragColor = show(lit(pow(vC, vec3(2.2)), clamp(dot(n, normalize(vec3(-0.6, 0.9, -0.35))) * 0.55 + 0.4, 0.0, 1.0), 0.55 + 0.45 * up, 0.0)); }` });
  const jambMat = new THREE.ShaderMaterial({ ...base, uniforms: { uNight: night },
    vertexShader: `attribute vec2 way; varying vec3 vC; varying float vK; void main() { vK = way.x; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); vC = vec3(way.y); }`,
    // way: 0 at the pane .. 1 outside; how much sun the face takes
    fragmentShader: `varying vec3 vC; varying float vK;\n${TONE}\nvoid main() { gl_FragColor = show(lit(vec3(0.86, 0.80, 0.70), vC.x * (0.35 + 0.65 * vK), 0.62 + 0.38 * vK, 0.0)); }` });

  let gone = false, land = null, twig = null;
  const geos = [];
  Promise.all([load('street'), load('branch'), ...['light', 'atlas'].map(n => new THREE.TextureLoader().loadAsync(`${AT}street_${n}.webp?v=${V}`))]).then(([g, b, ...pics]) => {
    if (gone) { pics.forEach(t => t.dispose()); return; }
    for (const t of pics) { t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; renderer.initTexture(t); }
    [lamp.value, skin.value] = pics;
    const copies = []; for (const [side, len] of [[0, W], [1, D]]) for (let a = OFF[side] - LONG * (side ? 2 : 3); a < len + LONG * (side ? 3 : 1); a += LONG) copies.push(side, a);
    g.setAttribute('copy', new THREE.InstancedBufferAttribute(new Float32Array(copies), 2)); g.instanceCount = copies.length / 2;
    b.setAttribute('root', new THREE.InstancedBufferAttribute(new Float32Array(24 * 4), 4)); b.setAttribute('way', new THREE.InstancedBufferAttribute(new Float32Array(24 * 4), 4)); b.instanceCount = 0;
    land = new THREE.Mesh(g, landMat); twig = new THREE.Mesh(b, twigMat); geos.push(g, b);
    for (const m of [land, twig]) { m.frustumCulled = false; m.matrixAutoUpdate = false; scene.add(m); }
    wake?.();
  }).catch(() => {});                                          // without it there are still the sky and the ridges

  // the wall round a pane: its outline (edges only one triangle has) drawn back by the wall's thickness
  function jamb(q, room) {
    const g = q.geometry, P = g.attributes.position, I = g.index, n = I ? I.count : P.count, id = new Map(), key = [], edge = new Map(), v = new THREE.Vector3(), M = new THREE.Matrix4().copy(room).invert().multiply(q.matrixWorld), at = [];
    for (let k = 0; k < P.count; k++) { v.fromBufferAttribute(P, k).applyMatrix4(M); const s = `${Math.round(v.x * 2e3)},${Math.round(v.y * 2e3)}`; if (!id.has(s)) { id.set(s, at.length); at.push(v.clone()); } key.push(id.get(s)); }
    for (let k = 0; k < n; k += 3) for (let e = 0; e < 3; e++) { const a = key[I ? I.getX(k + e) : k + e], b = key[I ? I.getX(k + (e + 1) % 3) : k + (e + 1) % 3]; if (a === b) continue; const s = a < b ? `${a},${b}` : `${b},${a}`; edge.has(s) ? edge.set(s, null) : edge.set(s, [a, b]); }
    const pos = [], way = [], mid = at.reduce((s, p) => s.add(p), new THREE.Vector3()).divideScalar(at.length);
    for (const e of edge.values()) {
      if (!e) continue; const a = at[e[0]], b = at[e[1]];
      let nx = b.y - a.y, ny = a.x - b.x; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l; if (nx * (mid.x - a.x) + ny * (mid.y - a.y) < 0) { nx = -nx; ny = -ny; }
      const sun = Math.max(0, ny * 0.78 + Math.abs(nx) * 0.16);
      for (const [p, k] of [[a, 0], [b, 0], [b, 1], [a, 0], [b, 1], [a, 1]]) { pos.push(p.x, p.y, p.z - k * DEEP); way.push(k, sun); }
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('way', new THREE.Float32BufferAttribute(way, 2));
    const m = new THREE.Mesh(geo, jambMat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.matrixWorld.copy(room); scene.add(m); return m;
  }

  const clear = new THREE.Color(), size = new THREE.Vector2(), f = new THREE.Vector3(), c = new THREE.Vector3(), v = new THREE.Vector3();
  const m0 = [-home.x / home.z, -home.z / home.x], k0 = [-home.y / home.z, -home.y / home.x];
  // wins: [{ side, along, top, half, foot, leaf: 0 none 1 from the left 2 from the right, when, box: Box3 }]; held: a window in the hand may be anywhere
  function render(camera, wins, held) {
    if (!land) { U.uStreetPx.value = full; return; }
    camera.updateMatrixWorld();
    for (const s of [0, 1]) {
      // how this wall's windows are looked at: along the view up close, from afar towards their middle
      camera.getWorldDirection(f); const own = wins.filter(w => w.side === s);
      if (own.length) {
        c.set(0, 0, 0); for (const w of own) c.add(s ? v.set(0, w.top - 0.6, w.along) : v.set(w.along, w.top - 0.6, 0));
        c.divideScalar(own.length).sub(camera.position); const l = c.length(); f.lerp(c.divideScalar(l), THREE.MathUtils.smoothstep(l, 2.5, 5)).normalize();
      }
      const into = Math.max(0.05, s ? -f.x : -f.z), m = (s ? f.z : f.x) / into, k = f.y / into, cl = THREE.MathUtils.clamp;
      lean.value[s].set(m - (m0[s] + cl(0.6 * (m - m0[s]), -1.3, 1.3)), k - (k0[s] + cl(0.42 * (k - k0[s]), -0.4, 0.4)));
    }
    const R = twig.geometry.attributes.root, Y = twig.geometry.attributes.way; let n = 0;
    for (const w of wins) {
      if (!w.leaf || n >= 24) continue;
      const turn = w.side ? -1 : 1, dir = (w.leaf === 1 ? 1 : -1) * turn, s = 0.24;   // out of the pane's corner as it is seen from the room's first angle
      R.setXYZW(n, w.along - dir * (w.half + 0.03) + m0[w.side] * s, w.top + 0.05 + k0[w.side] * s, s, w.side); Y.setXYZW(n, dir, w.when, 1, 0); n++;
    }
    twig.geometry.instanceCount = n; twig.visible = n > 0; R.needsUpdate = Y.needsUpdate = true;
    renderer.getDrawingBufferSize(full); const pr = renderer.getPixelRatio(), z = Math.min(1, (TOUCH ? 1.25 : 1.5) / pr), w = Math.max(2, Math.round(full.x * z)), h = Math.max(2, Math.round(full.y * z));
    if (pic.width !== w || pic.height !== h) pic.setSize(w, h);
    let x0 = 0, y0 = 0, x1 = w, y1 = h;                         // only where there are panes
    if (!held) {
      x0 = w; y0 = h; x1 = y1 = 0; let behind = false;
      for (const { box } of wins) for (let i = 0; i < 8; i++) {
        c.set(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z).applyMatrix4(camera.matrixWorldInverse); if (c.z > -0.1) { behind = true; break; }
        c.applyMatrix4(camera.projectionMatrix); const px = (c.x + 1) / 2 * w, py = (c.y + 1) / 2 * h; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
      }
      if (behind) { x0 = y0 = 0; x1 = w; y1 = h; }
      x0 = Math.max(0, Math.floor(x0) - 2); y0 = Math.max(0, Math.floor(y0) - 2); x1 = Math.min(w, Math.ceil(x1) + 2); y1 = Math.min(h, Math.ceil(y1) + 2);
      if (x1 <= x0 || y1 <= y0) return;
    }
    const was = renderer.getRenderTarget(), a0 = renderer.getClearAlpha(), auto = renderer.shadowMap.autoUpdate; renderer.getClearColor(clear);
    pic.scissor.set(x0, y0, x1 - x0, y1 - y0); pic.scissorTest = true; pic.viewport.set(0, 0, w, h);
    renderer.shadowMap.autoUpdate = false; renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(pic); renderer.clear(); renderer.render(scene, camera);
    renderer.setRenderTarget(was); renderer.setClearColor(clear, a0); renderer.shadowMap.autoUpdate = auto;
  }
  function dispose() { gone = true; pic.dispose(); lamp.value?.dispose(); skin.value?.dispose(); geos.forEach(g => g.dispose()); for (const m of [landMat, twigMat, jambMat]) m.dispose(); }
  return { U, render, jamb, drop(m) { m.removeFromParent(); m.geometry.dispose(); }, dispose, scene };
}
