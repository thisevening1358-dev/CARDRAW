// sunlight through the room's windows (owner 2026-12-23): a soft shaft from each window, its own light on the floor, the
// furniture and the chibi, and a few small motes of dust that glint in it. Shut it is faint; as the window opens the light
// spreads and brightens. All three read one function, sunThrough(window, spot), so they always agree:
//   the cookie  a small picture of each window seen along the sun: its bars dark, its glass and coloured panes as they are,
//               the sashes wherever they stand
//   the front   (every frame) how far each pixel's line of sight goes before it meets something, so a shaft ends there softly
//   the depth   how far the light gets from each window before a piece of furniture or a 가벽 stops it
// Cookie and depth are drawn only when something has moved. The chibi moves all the time, so it is two soft balls (head and body) instead.
// Night (same day): the chibi's sleep turns day into night and the next one back (room3d.js). uNight runs 0..1: the sky in every
// window goes through dusk to a dark blue with a few stars, and the same light comes in as the moon's, cool and low.
// The view: this file draws the sky, the moon, the clouds and the far ridges (the owner's picture village_far); the street in front
// of them is room-street.js. A branch hangs at some windows, and moves in the sunlight on the floor too (its picture: village_branch).
import * as THREE from 'three';
import { street } from './room-street.js?v=20261224g';

const MAX = 24, GRID = 5, TILE = 192, FAR = 3;                // windows at most; the atlas; how far the light is followed (m)
const LEAN = 0.34, DROP = 0.86;                               // the sun: per metre into the room, how far aside and how far down
const MOTES = 30;                                             // a window's motes when it is open; about a third of them when shut
const smoother = x => { x = Math.min(1, Math.max(0, x)); return x * x * x * (x * (x * 6 - 15) + 10); };

const GLSL = `
uniform int uSunN; uniform vec4 uSunA[${MAX}]; uniform vec4 uSunB[${MAX}]; uniform vec4 uSunBody[2];
uniform sampler2D uSunCookie; uniform sampler2D uSunDepth;
vec3 sunThrough(int i, vec3 p, float lod, bool body) {        // A: middle along the wall, which wall, middle height, spread   B: half size, strength, blur
  vec4 A = uSunA[i], B = uSunB[i];
  float a = (A.y > 0.5 ? p.z : p.x) - A.x, s = A.y > 0.5 ? p.x : p.z;
  if (s < 0.0 || s > ${FAR.toFixed(1)}) return vec3(0.0);
  float w = 1.0 + A.w * s;
  vec2 q = vec2(a - ${LEAN} * s, p.y - A.z + ${DROP} * s) / (w * B.xy);
  if (abs(q.x) > 0.96 || abs(q.y) > 0.96) return vec3(0.0);
  vec2 cell = vec2(float(i % ${GRID}), float(i / ${GRID})), uv = (cell + q * 0.5 + 0.5) / ${GRID}.0;
  float r = (0.006 + 0.012 * s * (1.0 + B.w)) / ${GRID}.0, l = lod + min(1.6, s * 0.7 * (1.0 + B.w));   // farther in, softer
  vec3 c = (textureLod(uSunCookie, uv + vec2(r, r * 0.4), l).rgb + textureLod(uSunCookie, uv + vec2(-r * 0.4, r), l).rgb
    + textureLod(uSunCookie, uv + vec2(-r, -r * 0.4), l).rgb + textureLod(uSunCookie, uv + vec2(r * 0.4, -r), l).rgb) * 0.25;
  float z = s / ${FAR.toFixed(1)} - 0.018, e = 0.0032;
  float d = (smoothstep(-0.006, 0.006, textureLod(uSunDepth, uv + vec2(e, e * 0.4), 0.0).r - z) + smoothstep(-0.006, 0.006, textureLod(uSunDepth, uv + vec2(-e * 0.4, e), 0.0).r - z)
    + smoothstep(-0.006, 0.006, textureLod(uSunDepth, uv + vec2(-e, -e * 0.4), 0.0).r - z) + smoothstep(-0.006, 0.006, textureLod(uSunDepth, uv + vec2(e * 0.4, -e), 0.0).r - z)) * 0.25;
  if (body) {                                                 // the chibi in the way
    vec3 L = normalize(A.y > 0.5 ? vec3(-1.0, ${DROP}, -${LEAN}) : vec3(-${LEAN}, ${DROP}, -1.0));
    for (int k = 0; k < 2; k++) {
      vec3 o = uSunBody[k].xyz - p; float t = dot(o, L), R = uSunBody[k].w;
      if (R > 0.0 && t > 0.0) d *= mix(1.0, smoothstep(R * 0.7, R * 1.35, length(o - L * t)), smoothstep(0.0, R, t));
    }
  }
  return c * d * B.z * (1.0 - smoothstep(${(FAR - 1).toFixed(1)}, ${FAR.toFixed(1)}, s));
}`;
// for the shafts and the motes: one reading of each picture, not four. They are soft already, and a shaft asks twelve times a pixel
const LITE = GLSL.replace(/vec3 c = \([^;]*;/, 'vec3 c = textureLod(uSunCookie, uv, l).rgb;')
  .replace(/float d = \([^;]*;/, 'float d = smoothstep(-0.012, 0.012, textureLod(uSunDepth, uv, 0.0).r - z);');
// the branch: p in metres from the middle of the pane's top edge, right and down as seen from the room. L: which one (0 none, 1 from the
// left, 2 from the right), half the pane's width, its own moment in the wind, how many metres the picture is wide
const LEAF = `uniform sampler2D uBranch;
vec4 leafAt(vec2 p, vec4 L, float t, float lod) {
  bool left = L.x < 1.5; vec2 q = p - vec2(left ? -L.y - 0.02 : L.y + 0.02, -0.03);
  float a = (0.040 * sin(t * 0.8 + L.z) + 0.022 * sin(t * 1.9 + L.z * 2.3)) * (0.35 + 1.5 * length(q)), c = cos(a), s = sin(a);
  q = vec2(c * q.x - s * q.y, s * q.x + c * q.y) / L.w;
  vec2 uv = (left ? vec2(0.1055, 0.161) : vec2(0.892, 0.127)) + q * vec2(1.0, 1.5);
  if (uv.y < 0.02 || uv.y > 0.98 || (left ? uv.x < 0.01 || uv.x > 0.42 : uv.x < 0.6 || uv.x > 0.99)) return vec4(0.0);
  return textureLod(uBranch, uv, lod);
}
`;
// on things: the same light, with the branch's shadow stirring in it
const SURF = (LEAF + 'uniform float uSunT; uniform vec4 uSunLeaf[' + MAX + '];\n' + GLSL).replace('  return c * d * B.z', `  if (uSunLeaf[i].x > 0.5) c *= 1.0 - 0.6 * leafAt(vec2((A.y > 0.5 ? -q.x : q.x) * B.x, B.y / 1.16 - q.y * B.y), uSunLeaf[i], uSunT, 2.6 + s * 0.6).a;
  return c * d * B.z`);
const STEPS = matchMedia('(pointer: coarse)').matches ? 8 : 12;
const NIGHT = `uniform float uNight, uLow;
vec3 lightHue(vec3 day, vec3 moon) { return mix(day, moon, smoothstep(0.35, 0.65, uNight)); }
float lightHigh() { float x = uNight * 2.0 - 1.0; return mix(1.0, 0.74, uNight) * (1.0 - 0.85 * exp(-x * x * 9.0)); }   // one sinks away before the other comes up
`;
const WARM = 'lightHue(vec3(1.0, 0.86, 0.66), vec3(1.25, 1.75, 2.75) * uLow) * lightHigh()';

export function windowSun(renderer, scene, { W, D, H, home = new THREE.Vector3(1, 1, 1), wake }) {
  const rt = (o = {}) => new THREE.WebGLRenderTarget(GRID * TILE, GRID * TILE, { depthBuffer: true, ...o });
  const cookies = rt({ generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false });
  const depths = rt({ minFilter: THREE.LinearFilter, generateMipmaps: false });
  const vec4s = n => Array.from({ length: n }, () => new THREE.Vector4());
  const U = { uSunN: { value: 0 }, uSunA: { value: vec4s(MAX) }, uSunB: { value: vec4s(MAX) }, uSunBody: { value: vec4s(2) },
    uSunCookie: { value: cookies.texture }, uSunDepth: { value: depths.texture } };
  const leaves = { value: vec4s(MAX) };
  const time = { value: 0 }, fade = { value: 1 }, px = { value: 1 }, night = { value: 0 }, low = { value: 1 }, moon = { value: new THREE.Vector4(0, -9, 0, 0) };

  // ---- the pictures: fetched when the first window hangs. Kept premultiplied, so no edge goes dark when they are seen small
  const none = new THREE.DataTexture(new Uint8Array(4), 1, 1); none.needsUpdate = true;
  const pics = { far: { value: none }, branch: { value: none } }; let asked = false, gone = false;
  function fetchPics() {
    if (asked) return; asked = true;
    for (const k in pics) new THREE.TextureLoader().load(`assets/3d/scenery/village_${k}.webp?v=20261224c`, t => {
      if (gone) return t.dispose();
      t.flipY = false; t.premultiplyAlpha = true; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4;
      if (k !== 'branch') t.wrapS = THREE.RepeatWrapping;
      renderer.initTexture(t); pics[k].value = t;
    }, undefined, () => {});                                 // without them there is still the sky
  }

  // ---- what is seen in a window (M_View), drawn by where each spot is in the room. One moon only, in one window (moon: where, and
  // w 1 when there is one). view: this window's own { leaf, pane: the middle of its top edge, along the wall and up }
  let out = null;                                             // the street: made when the first window hangs
  const skies = new WeakSet(), homeV = { value: home.clone() };
  function sky(m) {
    if (!m || m.name !== 'M_View' || skies.has(m)) return;
    skies.add(m); fetchPics(); out ??= street(renderer, { W, D, home, night, time, wake });
    const key = m.customProgramCacheKey(); m.customProgramCacheKey = () => key + '|sky';
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { uNight: night, uMoon: moon, uT: time, uFar: pics.far, uHome: homeV, ...out.U });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSky; varying float vSkyX;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvSky = (modelMatrix * vec4(transformed, 1.0)).xyz; vSkyX = abs((modelMatrix * vec4(0.0, 0.0, 1.0, 0.0)).x);');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 vSky; varying float vSkyX; uniform float uNight, uT; uniform vec4 uMoon; uniform vec3 uHome; uniform vec2 uStreetPx; uniform sampler2D uFar, uStreet;
float skyHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 puffs(vec2 p) {                                          // round toy clouds: how much of one is here, how near its top
  vec2 o = vec2(0.0); float n = floor(p.x / 0.95);
  for (int k = -1; k < 2; k++) {
    float c = n + float(k), h = skyHash(vec2(c, 4.7)); if (h < 0.3) continue;
    vec2 at = p - vec2((c + 0.3 + 0.4 * skyHash(vec2(c, 9.1))) * 0.95, 1.56 + 0.2 * skyHash(vec2(c, 2.3))); at /= 0.75 + 0.5 * h;
    float d = min(min(length(at) - 0.075, length(at - vec2(0.085, -0.018)) - 0.055), min(length(at + vec2(0.09, 0.022)) - 0.05, length(at - vec2(0.03, 0.03)) - 0.06));
    d = max(d, -at.y - 0.055 + 0.02 * smoothstep(0.05, 0.14, abs(at.x)));
    float a = 1.0 - smoothstep(-0.008, 0.012, d); if (a > o.x) o = vec2(a, smoothstep(-0.05, 0.07, at.y));
  }
  return o;
}`)
        .replace('#include <colorspace_fragment>', `#include <colorspace_fragment>
{
  bool side = vSkyX > 0.5; vec3 ray = vSky - cameraPosition; float turn = side ? -1.0 : 1.0, into = max(0.05, side ? -ray.x : -ray.z);
  // how far this line of sight leans from the one the room opens with: times a layer's distance, how far the layer has slid
  vec2 lean = vec2(turn * ((side ? ray.z : ray.x) / into + (side ? uHome.z / uHome.x : uHome.x / uHome.z)), ray.y / into + uHome.y / (side ? uHome.x : uHome.z));
  lean = clamp(lean, vec2(-2.5), vec2(2.5)) * vec2(1.0, 0.4);
  float wide = max(fwidth(vSky.y), max(fwidth(vSky.x), fwidth(vSky.z)));
  vec2 p = vec2(turn * (side ? vSky.z : vSky.x), vSky.y);
  vec2 ps = p + lean * 1.6 + vec2(40.0, 0.0); float h = clamp((ps.y - 0.75) / 1.1, 0.0, 1.0);
  float eve = smoothstep(0.0, 0.42, uNight), dark = smoothstep(0.38, 1.0, uNight);
  vec3 day = mix(vec3(0.86, 0.93, 0.965), vec3(0.50, 0.71, 0.88), smoothstep(0.15, 1.0, h));
  vec3 dusk = mix(vec3(0.95, 0.72, 0.58), vec3(0.46, 0.50, 0.70), smoothstep(0.25, 1.0, h));
  vec3 deep = mix(vec3(0.27, 0.35, 0.54), vec3(0.085, 0.125, 0.26), smoothstep(0.2, 1.0, h));
  vec2 c = floor(ps / 0.13), at = (c + 0.2 + 0.6 * vec2(skyHash(c + 3.1), skyHash(c + 17.7))) * 0.13;
  float pick = skyHash(c), r = max(0.0032 + 0.0035 * skyHash(c + 9.4), wide * 0.75);
  float star = step(0.52, pick) * (1.0 - smoothstep(r * 0.35, r, length(ps - at))) * (0.35 + 0.65 * skyHash(c + 5.2)) * (0.8 + 0.2 * sin(uT * (0.5 + pick) + pick * 50.0)) * smoothstep(0.3, 0.6, h);
  vec2 q = p + lean * 0.12 - vec2(turn * (side ? uMoon.z : uMoon.x), uMoon.y);
  float m = uMoon.w > 0.0 && abs(side ? vSky.x - uMoon.x : vSky.z - uMoon.z) < 0.2 ? length(q) : 9.0, disc = 1.0 - smoothstep(0.078 - max(wide, 0.002), 0.078 + max(wide, 0.002), m);
  float seas = (1.0 - smoothstep(0.0, 0.045, length(q - vec2(-0.022, 0.018)))) * 0.5 + (1.0 - smoothstep(0.0, 0.034, length(q - vec2(0.026, -0.012)))) * 0.4 + (1.0 - smoothstep(0.0, 0.024, length(q - vec2(-0.012, -0.036)))) * 0.35;
  vec3 glow = vec3(0.30, 0.38, 0.52) * (0.55 * exp(-m * 7.0) + 0.2 * exp(-m * 2.4));
  vec3 nightSky = mix(deep + star * vec3(0.86, 0.9, 1.0) * (1.0 - disc) + glow, vec3(0.965, 0.955, 0.89) * (1.0 - 0.13 * seas), disc);
  vec3 col = mix(mix(day, dusk, eve), nightSky, dark);
  vec2 puff = puffs(ps + vec2(uT * 0.004, 0.0));
  col = mix(col, mix(mix(mix(vec3(0.86, 0.90, 0.95), vec3(0.985), puff.y), mix(vec3(0.80, 0.60, 0.62), vec3(1.0, 0.84, 0.74), puff.y), eve), mix(vec3(0.17, 0.22, 0.38), vec3(0.30, 0.37, 0.56), puff.y), dark), puff.x * mix(0.9, 0.55, dark));
  // the land, from the back: softer and paler the farther off
  vec3 tone = mix(mix(vec3(1.0), vec3(0.98, 0.80, 0.74), eve), vec3(0.20, 0.27, 0.47), dark), haze = mix(mix(vec3(0.80, 0.89, 0.94), vec3(0.88, 0.70, 0.64), eve), vec3(0.20, 0.27, 0.45), dark);
  vec2 f = p + lean * 1.4, u = vec2(f.x / 5.0 + 0.13, ((1.31 - f.y) / 5.0 * 1536.0 + 30.0) / 640.0);
  vec4 t = texture2D(uFar, vec2(u.x, clamp(u.y, 0.0, 0.235)), 1.2);   // the two ridges at the back; fetched outside the if: which mip to take is undefined inside
  if (u.y > 0.0) col = mix(t.rgb * tone, haze * t.a, 0.34) + col * (1.0 - t.a);
  t = textureLod(uStreet, gl_FragCoord.xy / uStreetPx, 0.0); col = t.rgb + col * (1.0 - t.a);
  gl_FragColor.rgb = col;
}`);
    };
    m.needsUpdate = true;
  }

  // ---- the light on things: added to the material's own colour, so grain and cloth show in it and the tone mapping rounds it off
  const sunlit = new WeakSet();                               // not in userData: a clone copies that, but not the hook
  function hook(m) {
    if (!m || sunlit.has(m) || !(m.isMeshStandardMaterial || m.isMeshToonMaterial || m.isMeshLambertMaterial)) return;
    sunlit.add(m);
    const was = m.onBeforeCompile, key = m.customProgramCacheKey();
    m.customProgramCacheKey = () => key + '|sun';
    m.onBeforeCompile = function (sh, r) {
      was.call(this, sh, r);
      Object.assign(sh.uniforms, U, { uSunFade: fade, uNight: night, uLow: low, uBranch: pics.branch, uSunT: time, uSunLeaf: leaves });
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSunW;')
        .replace('#include <project_vertex>', '#include <project_vertex>\nvSunW = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vSunW; uniform float uSunFade;\n${NIGHT}${SURF}`)
        .replace('#include <opaque_fragment>', `{
  vec3 sunSum = vec3(0.0);
  for (int i = 0; i < uSunN; i++) {
    #ifdef USE_SKINNING
      vec3 c = sunThrough(i, vSunW, 2.0, false);
    #else
      vec3 c = sunThrough(i, vSunW, 0.0, true);
    #endif
    if (c.r + c.g + c.b < 0.002) continue;
    vec3 L = normalize(uSunA[i].y > 0.5 ? vec3(-1.0, ${DROP}, -${LEAN}) : vec3(-${LEAN}, ${DROP}, -1.0));
    float f = dot(normal, normalize((viewMatrix * vec4(L, 0.0)).xyz));
    #ifdef USE_SKINNING
      f = (f * 0.6 + 0.4) * 0.7;                                      // round and soft: it wraps
    #endif
    sunSum += c * clamp(f * 1.45, 0.0, 1.0);
  }
  float pale = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b));   // white cloth and marble take less, or their pattern burns out
  outgoingLight += diffuseColor.rgb * sunSum * ${WARM} * 0.9 * (1.0 - 0.62 * smoothstep(0.25, 0.9, pale)) * uSunFade;
}
#include <opaque_fragment>`);
    };
    m.needsUpdate = true;
  }

  // ---- the shafts: one box per window, bent along the light; each pixel adds up what the light does along its line of sight
  const SHAFT_V = `
attribute float win; uniform vec4 uSunA[${MAX}]; uniform vec4 uSunB[${MAX}]; varying vec3 vW; flat varying int vI;
void main() {
  int i = int(win + 0.5); vec4 A = uSunA[i], B = uSunB[i];
  float s = position.z * ${FAR.toFixed(1)}, w = 1.0 + A.w * s;
  float a = A.x + ${LEAN} * s + position.x * B.x * w, y = A.z - ${DROP} * s + position.y * B.y * w;
  vW = A.y > 0.5 ? vec3(s, y, a) : vec3(a, y, s); vI = i;
  gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.0);
}`;
  const SHAFT_F = `
varying vec3 vW; flat varying int vI; uniform vec2 uRoom, uFrontPx; uniform sampler2D uFront; uniform float uSunFade;
${NIGHT}${LITE}
float t0, t1;
void side(vec3 o, vec3 d, vec3 n, float k) {                  // keep where dot(n, p) <= k
  float a = dot(n, o) - k, b = dot(n, d);
  if (abs(b) < 1e-5) { if (a > 0.0) t1 = -1.0; return; }
  float t = -a / b; if (b > 0.0) t1 = min(t1, t); else t0 = max(t0, t);
}
void main() {
  vec4 A = uSunA[vI], B = uSunB[vI];
  vec3 o = cameraPosition, d = normalize(vW - o);
  bool x = A.y > 0.5; vec3 al = x ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0), sn = x ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 0.0, 1.0), up = vec3(0.0, 1.0, 0.0);
  t0 = 0.0; t1 = 1e4; bool mine;
  side(o, d, al - sn * (${LEAN} + B.x * A.w), A.x + B.x);  side(o, d, -al + sn * (${LEAN} - B.x * A.w), B.x - A.x);
  side(o, d, up + sn * (${DROP} - B.y * A.w), A.z + B.y);  side(o, d, -up - sn * (${DROP} + B.y * A.w), B.y - A.z);
side(o, d, -sn, 0.0); side(o, d, sn, ${FAR.toFixed(1)});
  mine = distance(vW, o) > (max(t0, 0.0) + t1) * 0.5;              // the far side of the box: each pixel once, from inside it too
  side(o, d, -sn, -0.02); side(o, d, -up, 0.0);
  side(o, d, vec3(1.0, 0.0, 0.0), uRoom.x); side(o, d, vec3(0.0, 0.0, 1.0), uRoom.y);
  float far = textureLod(uFront, gl_FragCoord.xy / uFrontPx, 0.0).r; t1 = min(t1, far);
  if (t1 <= t0) discard;
  float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))), st = (t1 - t0) / ${STEPS}.0;
  vec3 sum = vec3(0.0);
  for (int k = 0; k < ${STEPS}; k++) {
    vec3 p = o + d * (t0 + (float(k) + n) * st);
    float s = x ? p.x : p.z;
    float edge = smoothstep(0.0, 0.5, min(uRoom.x - p.x, uRoom.y - p.z)) * smoothstep(0.0, 0.75, s);   // comes up softly off the wall; gone before the room's open edge
    sum += sunThrough(vI, p, 1.9, true) * edge * exp(-0.42 * s);
  }
  float lum = max(sum.r, max(sum.g, sum.b)); if (lum < 1e-4) discard;
  float k = (1.0 - exp(-lum * st * 1.5)) * 0.54 * uSunFade * lightHigh();
  gl_FragColor = vec4(mix(vec3(1.0), sum / lum, 0.7) * lightHue(vec3(1.0, 0.945, 0.82), vec3(0.60, 0.72, 0.96)), k + (n - 0.5) / 255.0);
}`;
  const front = new THREE.WebGLRenderTarget(2, 2, { type: THREE.HalfFloatType, samples: 4 }), frontPx = { value: new THREE.Vector2(1, 1) };
  const over = { transparent: true, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor,
    blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor };
  const room = { value: new THREE.Vector2(W, D) };
  const boxes = new THREE.BufferGeometry();
  {
    const b = new THREE.BoxGeometry(2, 2, 1).translate(0, 0, 0.5), n = b.attributes.position.count, pos = new Float32Array(MAX * n * 3), win = new Float32Array(MAX * n), idx = [];
    for (let i = 0; i < MAX; i++) { pos.set(b.attributes.position.array, i * n * 3); win.fill(i, i * n, (i + 1) * n); for (const v of b.index.array) idx.push(v + i * n); }
    boxes.setAttribute('position', new THREE.BufferAttribute(pos, 3)); boxes.setAttribute('win', new THREE.BufferAttribute(win, 1)); boxes.setIndex(idx); b.dispose();
  }
  // z=0 wall and x=0 wall are mirror images, so a face's front is not the same side on both: each pixel is kept once, by hand
  const shaftMat = new THREE.ShaderMaterial({ vertexShader: SHAFT_V, uniforms: { ...U, uNight: night, uLow: low, uRoom: room, uSunFade: fade, uFront: { value: front.texture }, uFrontPx: frontPx }, side: THREE.DoubleSide, ...over, depthTest: false,
    fragmentShader: SHAFT_F.replace('if (t1 <= t0) discard;', 'if (t1 <= t0 || !mine) discard;') });
  const shafts = new THREE.Mesh(boxes, shaftMat); shafts.renderOrder = 5;

  // ---- the motes: their brightness is the light where they are, so one that drifts behind a bar goes out and comes back
  const MOTE_V = `
attribute vec4 seed; attribute vec2 who; uniform float uT, uPx, uSunFade; uniform vec2 uRoom; varying float vK; varying vec3 vC;
${NIGHT}${LITE}
void main() {
  int i = int(who.x + 0.5); vec4 A = uSunA[i], B = uSunB[i];
  float s = 0.12 + seed.x * 2.1, w = 1.0 + A.w * s, sp = 0.6 + seed.w * 0.8;
  float fall = fract(seed.y - uT * 0.011 * sp);               // sinks through the light in about a minute and a half
  vec2 q = vec2(seed.z * 1.7 - 0.85, fall * 1.8 - 0.9);
  float a = A.x + ${LEAN} * s + q.x * B.x * w, y = A.z - ${DROP} * s + q.y * B.y * w;
  a += 0.07 * sin(uT * 0.21 * sp + seed.w * 40.0) + 0.03 * sin(uT * 0.53 + seed.x * 30.0);
  y += 0.05 * sin(uT * 0.17 * sp + seed.z * 50.0); s += 0.06 * sin(uT * 0.19 + seed.y * 60.0);
  vec3 p = A.y > 0.5 ? vec3(s, y, a) : vec3(a, y, s);
  vec3 c = i < uSunN ? sunThrough(i, p, 0.5, true) : vec3(0.0);
  float open = clamp((B.z - 0.92) / 0.46, 0.0, 1.0), here = 1.0 - smoothstep(0.34 + 0.66 * open - 0.05, 0.36 + 0.66 * open, who.y);
  float glint = pow(0.5 + 0.5 * sin(uT * (0.5 + seed.w * 0.7) + seed.x * 90.0), 5.0);   // it turns, and now and then catches the sun
  float lum = max(c.r, max(c.g, c.b));
  vK = min(1.0, lum * 1.3) * here * (0.45 + 0.55 * glint) * smoothstep(0.03, 0.2, p.y) * smoothstep(0.0, 0.1, fall) * (1.0 - smoothstep(0.9, 1.0, fall)) * uSunFade * lightHigh();
  if (p.x > uRoom.x || p.z > uRoom.y) vK = 0.0;
  vC = mix(vec3(1.0), c / max(lum, 1e-3), 0.5) * lightHue(vec3(1.0, 0.975, 0.9), vec3(0.82, 0.9, 1.0));
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  gl_PointSize = vK < 0.01 ? 0.0 : max(2.6, uPx * (0.013 + 0.010 * seed.w) * projectionMatrix[1][1] / gl_Position.w);
}`;
  const MOTE_F = `
varying float vK; varying vec3 vC;
void main() { float r = length(gl_PointCoord - 0.5) * 2.0; float a = vK * (1.0 - smoothstep(0.15, 1.0, r)); if (a < 0.01) discard; gl_FragColor = vec4(vC, a); }`;
  const dots = new THREE.BufferGeometry();
  {
    const n = MAX * MOTES, seed = new Float32Array(n * 4), who = new Float32Array(n * 2);
    for (let k = 0; k < n; k++) { for (let j = 0; j < 4; j++) seed[k * 4 + j] = Math.random(); who[k * 2] = Math.floor(k / MOTES); who[k * 2 + 1] = (k % MOTES) / MOTES; }
    dots.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); dots.setAttribute('seed', new THREE.BufferAttribute(seed, 4)); dots.setAttribute('who', new THREE.BufferAttribute(who, 2));
  }
  const moteMat = new THREE.ShaderMaterial({ vertexShader: MOTE_V, fragmentShader: MOTE_F, uniforms: { ...U, uNight: night, uLow: low, uT: time, uPx: px, uSunFade: fade, uRoom: room }, ...over });
  const motes = new THREE.Points(dots, moteMat); motes.renderOrder = 6;
  for (const o of [shafts, motes]) { o.frustumCulled = false; o.visible = false; o.raycast = () => {}; scene.add(o); }

  // ---- the two small pictures
  const cam = new THREE.Camera(), stage = new THREE.Scene(), stops = new THREE.ShaderMaterial({ side: THREE.DoubleSide,
    vertexShader: `varying float vS;
void main() { gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); vS = (gl_Position.w - 1.0) / (projectionMatrix[0][3] + projectionMatrix[2][3]) / ${FAR.toFixed(1)}; }`,
    fragmentShader: 'varying float vS; void main() { gl_FragColor = vec4(vS); }' });
  const reach = new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: `#include <common>
#include <skinning_pars_vertex>
varying vec3 vP;
void main() {
  #include <begin_vertex>
  #include <skinbase_vertex>
  #include <skinning_vertex>
  vP = (modelMatrix * vec4(transformed, 1.0)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.0);
}`, fragmentShader: 'varying vec3 vP; void main() { gl_FragColor = vec4(distance(vP, cameraPosition)); }' });
  const flat = (color, more) => new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, toneMapped: false, depthTest: false, depthWrite: false, ...more });
  const veil = { transparent: true, blending: THREE.MultiplyBlending };
  const sheet = { sky: flat(0xffffff), bar: flat(0x000000, { transparent: true }), glass: flat(new THREE.Color(0.9, 0.9, 0.88), veil), reed: flat(new THREE.Color(0.74, 0.76, 0.76), veil),
    paper: flat(new THREE.Color(0.62, 0.57, 0.48), veil), stain: flat(new THREE.Color(1.5, 1.5, 1.5), { ...veil, vertexColors: true }) };
  const looks = new Map();                                    // window object -> { copy, pairs, half, mid }
  function lookOf(o) {
    let L = looks.get(o); if (L) return L;
    const own = [], jambs = [];
    const copy = new THREE.Group(), pairs = [], box = new THREE.Box3(); copy.matrixAutoUpdate = false;
    o.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(o.matrixWorld).invert();
    o.traverse(q => {
      const n = q.isMesh && q.material.name; if (!n || !n.startsWith('M_') || q.renderOrder === -3.5) return;   // not the pivot one's lid, rim and glass at the back
      const kind = n === 'M_View' ? 'sky' : n === 'M_Glass' ? 'glass' : n === 'M_Reed' ? 'reed' : n === 'M_Paper' ? 'paper' : n === 'M_Stain' && q.geometry.attributes.color ? 'stain' : 'bar';
      const m = new THREE.Mesh(q.geometry, sheet[kind]); m.matrixAutoUpdate = false; m.frustumCulled = false; m.renderOrder = kind === 'sky' ? 0 : 1;
      copy.add(m); pairs.push([m, q]); if (kind !== 'sky' && kind !== 'glass' && kind !== 'reed') q.layers.enable(2);
      if (kind === 'sky') { q.material = q.material.clone(); own.push(q.material); q.receiveShadow = false; sky(q.material); if (!o.userData.wall) jambs.push(out.jamb(q, o.matrixWorld)); q.geometry.computeBoundingBox(); box.union(q.geometry.boundingBox.clone().applyMatrix4(inv.clone().multiply(q.matrixWorld))); }
    });
    if (box.isEmpty()) return null;
    L = { copy, pairs, own, jambs, box: box.clone().applyMatrix4(o.matrixWorld), raw: (box.max.x - box.min.x) / 2, top: box.max.y, half: [(box.max.x - box.min.x) / 2 * 1.22, (box.max.y - box.min.y) / 2 * 1.16], mid: (box.max.y + box.min.y) / 2 };
    looks.set(o, L); return L;
  }
  function aim(A, B) {                                        // the world as the sun sees it through this window, x along the wall and y up
    const x = A.y > 0.5, k = A.w, f = 2 / FAR + k;            // w = 1 + k s; z runs from -1 at the wall to 1 at FAR
    const row = (al, up, sn, c) => x ? [sn, up, al, c] : [al, up, sn, c];
    const X = row(1 / B.x, 0, -LEAN / B.x, -A.x / B.x), Y = row(0, 1 / B.y, DROP / B.y, -A.z / B.y), Zr = row(0, 0, f, -1), Wr = row(0, 0, k, 1);
    cam.projectionMatrix.set(...X, ...Y, ...Zr, ...Wr); cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  }
  const clear = new THREE.Color(), clearFar = new THREE.Color(200, 200, 200), size = new THREE.Vector2();
  function paint(list, depthToo) {
    const auto = renderer.shadowMap.autoUpdate, was = renderer.getRenderTarget(), a0 = renderer.getClearAlpha(), over0 = scene.overrideMaterial;
    renderer.getClearColor(clear); renderer.shadowMap.autoUpdate = false;
    const go = (target, i, sc) => {
      target.viewport.set((i % GRID) * TILE, Math.floor(i / GRID) * TILE, TILE, TILE); target.scissor.copy(target.viewport); target.scissorTest = true;
      renderer.setRenderTarget(target); renderer.clear(); renderer.render(sc, cam);
    };
    for (const { i, L, o } of list) {
      aim(U.uSunA.value[i], U.uSunB.value[i]);
      for (const [m, q] of L.pairs) m.matrix.copy(q.matrixWorld);
      stage.clear(); stage.add(L.copy); renderer.setClearColor(0x000000, 0); cam.layers.set(0); go(cookies, i, stage);
      if (depthToo) { renderer.setClearColor(0xffffff, 1); scene.overrideMaterial = stops; cam.layers.set(1); go(depths, i, scene); scene.overrideMaterial = over0; }
    }
    renderer.setRenderTarget(was); renderer.setClearColor(clear, a0); renderer.shadowMap.autoUpdate = auto;
  }

  function look(camera) {                                     // the front: furniture, 가벽, window frames and the chibi (the room itself is worked out in the shader)
    renderer.getSize(size); const w = Math.max(2, Math.round(size.x)), h = Math.max(2, Math.round(size.y));
    if (front.width !== w || front.height !== h) front.setSize(w, h);
    renderer.getDrawingBufferSize(frontPx.value);
    const auto = renderer.shadowMap.autoUpdate, a0 = renderer.getClearAlpha(), mask = camera.layers.mask, over0 = scene.overrideMaterial;
    renderer.getClearColor(clear); renderer.shadowMap.autoUpdate = false; renderer.setClearColor(clearFar, 1);   // smoothed edges: a pixel half on a thing goes on past it
    camera.layers.set(2); scene.overrideMaterial = reach; renderer.setRenderTarget(front); renderer.render(scene, camera);
    renderer.setRenderTarget(null); scene.overrideMaterial = over0; camera.layers.mask = mask; renderer.setClearColor(clear, a0); renderer.shadowMap.autoUpdate = auto;
  }

  // ---- every frame, before the room is drawn. wins: [{ o, side, along, sill, t }]; things: the objects that stop light;
  // lit: what takes the light besides the floor and the chibi (actor); body: its head and middle, or null; k: how much of it all
  // to show. A room without a window costs nothing: no material is touched before the first one hangs
  const seen = new Map(), up = new Map(); let mark = NaN, count = 0;
  function frame(dt, { wins, things, lit, floor, actor, body, k, still, height, camera, dark = 0, held = false }) {
    night.value = dark; low.value = 0.48 / renderer.toneMappingExposure;   // the moonlight on things looks the same however far the room is turned down
    fade.value += (k - fade.value) * (still || !dt ? 1 : Math.min(1, dt * 4));
    if (!still) time.value += dt;
    px.value = height / 2;
    const list = wins.slice(0, MAX);
    if (!list.length && !looks.size) { shafts.visible = motes.visible = false; U.uSunN.value = 0; mark = NaN; if (held) out?.render(camera, [], true); return; }
    for (const o of [...looks.keys()]) if (!list.some(q => q.o === o)) { looks.get(o).own.forEach(m => m.dispose()); looks.get(o).jambs.forEach(out.drop); looks.delete(o); up.delete(o); seen.delete(o); }
    U.uSunBody.value.forEach((v, i) => { if (body?.[i]) v.copy(body[i]); else v.set(0, 0, 0, 0); });
    let sum = things.length;                                  // has any furniture come, gone or moved?
    for (const o of things) { const e = o.matrixWorld.elements; sum = (sum * 31 + e[12] * 7.13 + e[14] * 3.71 + e[13] * 1.3 + e[0] * 2.3 + e[2] * 1.7 + e[5] * 5.9) % 1e6; }
    const moved = sum !== mark; mark = sum;
    if (moved || lit.length !== frame.lit) {
      frame.lit = lit.length; hook(floor);
      for (const o of lit) o.traverse(q => { if (q.isMesh && !q.material.transparent) hook(q.material); });
    }
    if (actor && count++ % 20 === 0) actor.traverse(q => { if (q.isMesh) { [].concat(q.material).forEach(hook); q.layers.enable(2); } });   // clothes change
    if (moved) scene.traverse(q => { if (q.isLight) { q.layers.enable(1); q.layers.enable(2); } });   // the same lights in both pictures, or every material is set up again
    if (moved) for (const o of things) o.traverse(q => { if (q.isMesh && (!q.material.transparent || q.material.customProgramCacheKey?.() === 'wall-cut')) { q.layers.enable(1); q.layers.enable(2); } });
    const redo = [], views = []; let n = 0;
    for (const v of list) {
      const L = lookOf(v.o); if (!L) continue;
      const i = n++, e = smoother(v.t), on = Math.min(1, (up.get(v.o) ?? 0) + (still ? 1 : dt * 1.6)); up.set(v.o, on);
      U.uSunA.value[i].set(v.along, v.side, v.sill + L.mid, 0.03 + 0.2 * e);
      U.uSunB.value[i].set(L.half[0], L.half[1], (0.92 + 0.46 * e) * smoother(on), 0.2 + 0.8 * e);
      // a branch at two windows of three; which, and when it stirs, goes by the place
      const r = Math.abs(Math.sin(v.along * 12.9898 + v.side * 78.233) * 43758.5453) % 1;
      leaves.value[i].set(r < 0.36 ? 1 : r < 0.7 ? 2 : 0, L.raw, r * 40, 1.0); views.push({ side: v.side, along: v.along, top: v.sill + L.top, half: L.raw, leaf: leaves.value[i].x, when: leaves.value[i].z, box: L.box });
      const sig = `${i} ${v.along} ${v.side} ${v.t}`;
      if (moved || seen.get(v.o) !== sig) { seen.set(v.o, sig); v.o.updateMatrixWorld(true); redo.push({ i, L, o: v.o }); }
    }
    // the moon: in the clear window nearest the room's corner, up on the side away from it
    let best = null, near = 1e9; for (const v of list) { const L = looks.get(v.o), far = v.along + (L?.pairs.some(([m]) => m.material === sheet.paper || m.material === sheet.stain || m.material === sheet.reed) ? 50 : 0); if (L && far < near) { near = far; best = { v, L }; } }
    if (best) { const { v, L } = best, a = v.along + L.half[0] * 0.36, y = v.sill + L.mid + L.half[1] * 0.62; moon.value.set(v.side ? 0 : a, y, v.side ? a : 0, 1); } else moon.value.w = 0;
    U.uSunN.value = n; shafts.visible = motes.visible = n > 0 && fade.value > 0.01;
    boxes.setDrawRange(0, n * 36); dots.setDrawRange(0, n * MOTES);
    if (redo.length) paint(redo, true);
    if (shafts.visible) look(camera);
    out?.render(camera, views, held);
  }
  function dispose() { gone = true; out?.dispose(); none.dispose(); for (const k in pics) pics[k].value.dispose(); cookies.dispose(); depths.dispose(); front.dispose(); reach.dispose(); boxes.dispose(); dots.dispose(); shaftMat.dispose(); moteMat.dispose(); stops.dispose(); Object.values(sheet).forEach(m => m.dispose()); motes.removeFromParent(); shafts.removeFromParent(); }
  return { hook, sky, frame, dispose, U, get street() { return out; } };
}
