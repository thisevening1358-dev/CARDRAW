// 몽환 필터 for the showroom (room3d.js): a mist lens that keeps out of the way of play. Sharp around the chibi and softer
// towards the edges of the screen, a glow around the outside of the room, shadows toned (not lifted) to blue. The frame is
// drawn to the canvas as always, copied into a texture, blurred twice (tight for the soft focus, wide and bright-only for
// the glow) and laid back over itself. Everything works on the finished picture, so tone mapping, the transparent backdrop
// and the cards' own colours go in exactly as they were. Blur sizes are in CSS px: the same look on any screen.
import * as THREE from 'three';

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const BLUR = `varying vec2 vUv; uniform sampler2D t; uniform vec2 dir;
  void main() {
    vec4 s = texture2D(t, vUv) * .1964826;
    s += (texture2D(t, vUv + dir * 1.4117647) + texture2D(t, vUv - dir * 1.4117647)) * .2969069;
    s += (texture2D(t, vUv + dir * 3.2941176) + texture2D(t, vUv - dir * 3.2941176)) * .0944704;
    s += (texture2D(t, vUv + dir * 5.1764706) + texture2D(t, vUv - dir * 5.1764706)) * .0103814;
    gl_FragColor = s;
  }`;
// four taps shrink the frame without shimmer; cut > 0 keeps only what is bright
const SHRINK = `varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float cut;
  void main() {
    vec4 s = .25 * (texture2D(t, vUv + px * vec2(.5, .5)) + texture2D(t, vUv + px * vec2(-.5, .5))
      + texture2D(t, vUv + px * vec2(.5, -.5)) + texture2D(t, vUv + px * vec2(-.5, -.5)));
    if (cut > 0.) s *= smoothstep(cut, 1., dot(s.rgb, vec3(.3, .59, .11)));
    gl_FragColor = s;
  }`;
// colours are premultiplied (the canvas is see-through around the room), so every added tone is scaled by alpha
const MIX = `varying vec2 vUv; uniform sampler2D t, soft, glow; uniform float k, blurK; uniform vec2 res, eye;
  float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  void main() {
    float far = length((vUv - eye) * res) / min(res.x, res.y);                             // from the chibi, in short sides of the screen
    vec4 c = mix(texture2D(t, vUv), texture2D(soft, vUv), .75 * k * blurK * smoothstep(.22, .72, far));
    float l = dot(c.rgb, vec3(.3, .59, .11));
    c.rgb *= mix(vec3(1.), mix(vec3(.93, .98, 1.12), vec3(.985, .995, 1.01), smoothstep(.05, .6, l)), k);   // blue in the shadows; black stays black
    c.rgb *= 1. - .045 * k * l * l;                                                        // room at the top, so white things keep their folds
    vec3 g = texture2D(glow, vUv).rgb * vec3(.94, .98, 1.08) * .62 * k;
    g *= mix(1., .14, c.a);                                                                // the glow lives outside the room, barely on its floor
    c.rgb += g * (1. - c.rgb);
    c.a = max(c.a, max(g.r, max(g.g, g.b)));
    c.rgb += (hash(floor(vUv * res)) - .5) * .022 * k * c.a;                               // fine film grain
    gl_FragColor = vec4(clamp(c.rgb, 0., c.a), c.a);
  }`;

export function mistLens(renderer) {
  const mat = (fragmentShader, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader, uniforms,
    depthTest: false, depthWrite: false, blending: THREE.NoBlending, toneMapped: false });
  const u = v => ({ value: v }), V = () => new THREE.Vector2();
  const blur = mat(BLUR, { t: u(null), dir: u(V()) });
  const shrink = mat(SHRINK, { t: u(null), px: u(V()), cut: u(0) });
  const mix = mat(MIX, { t: u(null), soft: u(null), glow: u(null), k: u(1), blurK: u(1), res: u(V()), eye: u(V()) });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blur); quad.frustumCulled = false;
  const scene = new THREE.Scene().add(quad), cam = new THREE.Camera();
  const size = V(), at = V();
  let shot = null, rts = [], key = '';

  function fit() {                                           // the copy at full size, the blurs at 1/2 and 1/6 of the CSS size
    renderer.getDrawingBufferSize(size);
    const pr = renderer.getPixelRatio(), k = `${size.x}x${size.y}@${pr}`;
    if (k === key) return;
    key = k; free();
    shot = new THREE.FramebufferTexture(size.x, size.y); shot.minFilter = shot.magFilter = THREE.LinearFilter;
    const rt = n => new THREE.WebGLRenderTarget(Math.max(2, Math.round(size.x / pr / n)), Math.max(2, Math.round(size.y / pr / n)),
      { type: THREE.HalfFloatType, depthBuffer: false });
    rts = [rt(2), rt(2), rt(6), rt(6)];
  }
  function free() { shot?.dispose(); rts.forEach(r => r.dispose()); shot = null; rts = []; }
  function pass(m, to) { quad.material = m; renderer.setRenderTarget(to); renderer.render(scene, cam); }
  function smear(a, b, times) {
    for (let i = 0; i < times; i++) {
      const s = i + 1;
      blur.uniforms.t.value = a.texture; blur.uniforms.dir.value.set(s / a.width, 0); pass(blur, b);
      blur.uniforms.t.value = b.texture; blur.uniforms.dir.value.set(0, s / a.height); pass(blur, a);
    }
  }
  return {
    // call right after renderer.render(scene, camera) on the canvas. k: strength, blurK: the soft edges alone (0 = all sharp),
    // eye: what stays sharp, in 0..1 screen space from the bottom left
    apply(k, blurK, eye) {
      if (k < 0.01) return;
      fit();
      renderer.copyFramebufferToTexture(at, shot);
      const [s1, s2, g1, g2] = rts, su = shrink.uniforms;
      su.t.value = shot; su.px.value.set(1 / s1.width, 1 / s1.height); su.cut.value = 0; pass(shrink, s1);
      smear(s1, s2, 1);
      su.t.value = s1.texture; su.px.value.set(1 / g1.width, 1 / g1.height); su.cut.value = 0.45; pass(shrink, g1);
      smear(g1, g2, 3);
      const m = mix.uniforms;
      m.t.value = shot; m.soft.value = s1.texture; m.glow.value = g1.texture; m.k.value = k; m.blurK.value = blurK; m.eye.value.copy(eye); m.res.value.copy(size);
      pass(mix, null);
    },
    dispose() { free(); quad.geometry.dispose(); blur.dispose(); shrink.dispose(); mix.dispose(); },
  };
}
