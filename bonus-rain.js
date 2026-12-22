// CARDRAW bonus pack rain (출석 체크 보너스) for game.html: the falling packs and the chrome pack a catch turns into.
// startRain: packs fall around the middle under real 2D physics (matter-js), bounce, slide and pile up on the floor.
// chromeCatch: the caught pack as a chrome one (three.js), pulled to the middle; reveal(art) fades the light into the art.
// What the packs are, the server calls and the row of packs stay in game.html. Loaded only when there is a bonus to open.
import * as THREE from 'three';

const MATTER = 'https://cdn.jsdelivr.net/npm/matter-js@0.20.0/+esm';
const RATIO = 446 / 220;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const gauss = () => (Math.random() + Math.random() + Math.random() + Math.random() - 2) / 0.58;   // about a standard normal
const loadArt = url => new Promise((ok, bad) => { const im = new Image(); im.onload = () => ok(im); im.onerror = bad; im.src = url; });

/* ---------- the rain ---------- */
export async function startRain(canvas, { arts, onCatch }) {
  const mod = await import(MATTER), M = mod.default || mod;
  const { Engine, Bodies, Body, Composite, Query, Sleeping } = M;
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1, floor = [], raf = 0, over = false, spawned = 0, due = 0, acc = 0, last = 0, still = false;
  const engine = Engine.create({ enableSleeping: true });
  engine.gravity.y = 1.35;

  const phone = innerWidth < 520;
  const w = phone ? 54 : clamp(innerWidth * 0.052, 60, 112), h = w * RATIO;
  // packs in one layer push each other, layers pass each other: the heap gets depth and the count can be high
  const LAYERS = phone ? 4 : 3, SHADE = phone ? [0.3, 0.2, 0.1, 0] : [0.26, 0.13, 0];
  const total = LAYERS * Math.round(clamp(innerWidth * innerHeight * 0.25 / (w * h), 8, 34));
  const GAP = 5200 / total;                         // ms between packs: about five seconds of rain
  const packs = [];                                 // { body, art, layer }

  function resize() {
    W = innerWidth; H = innerHeight; dpr = Math.min(2, devicePixelRatio || 1);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
    if (over) return;
    Composite.remove(engine.world, floor);
    const o = { isStatic: true, friction: 0.8, collisionFilter: { category: 1, mask: 0xffff } };
    floor = [Bodies.rectangle(W / 2, H + 100, W * 3, 200, o),
      Bodies.rectangle(-100, H / 2, 200, H * 6, o), Bodies.rectangle(W + 100, H / 2, 200, H * 6, o)];
    Composite.add(engine.world, floor);
    packs.forEach(p => Sleeping.set(p.body, false)); still = false;
  }

  // each art drawn once per layer with its shadow and shade, then only stamped
  const PAD = 14, sprites = [];
  function sprite(im) {
    return SHADE.map(sh => {
      const c = document.createElement('canvas'), k = Math.min(2, devicePixelRatio || 1);
      c.width = Math.ceil((w + PAD * 2) * k); c.height = Math.ceil((h + PAD * 2) * k);
      const g = c.getContext('2d'); g.scale(k, k);
      g.save(); g.shadowColor = 'rgba(14,12,24,.36)'; g.shadowBlur = 10 * k; g.shadowOffsetY = 4 * k;
      g.drawImage(im, PAD, PAD, w, h); g.restore();
      if (sh) { g.globalCompositeOperation = 'source-atop'; g.fillStyle = `rgba(24,28,44,${sh})`; g.fillRect(PAD, PAD, w, h); }
      return c;
    });
  }
  const loads = arts.map(u => loadArt(u).then(im => { sprites.push(sprite(im)); }, () => {}));
  // the foil catching the light as a pack turns
  const sheen = document.createElement('canvas'); sheen.width = 64; sheen.height = 130;
  { const g = sheen.getContext('2d'), l = g.createLinearGradient(0, 0, 64, 130);
    l.addColorStop(.2, 'rgba(255,255,255,0)'); l.addColorStop(.46, 'rgba(255,255,255,.75)'); l.addColorStop(.54, 'rgba(255,255,255,.75)'); l.addColorStop(.8, 'rgba(255,255,255,0)');
    g.fillStyle = l; g.fillRect(0, 0, 64, 130); }

  function spawn() {
    const layer = spawned % LAYERS, cat = 2 << layer;
    const x = clamp(W / 2 + gauss() * W * (phone ? 0.17 : 0.1), w, W - w);
    const body = Bodies.rectangle(x, -h * (0.7 + Math.random() * 0.8), w * 0.96, h * 0.97, {
      angle: Math.random() * Math.PI * 2, chamfer: { radius: 3 }, restitution: 0.22, friction: 0.42, frictionStatic: 0.7,
      frictionAir: 0.006 + Math.random() * 0.008, density: 0.0012, sleepThreshold: 45, collisionFilter: { category: cat, mask: cat | 1 },
    });
    Body.setVelocity(body, { x: gauss() * 1.6, y: 3 + Math.random() * 5 });
    Body.setAngularVelocity(body, gauss() * 0.05);
    Composite.add(engine.world, body);
    packs.push({ body, layer, art: Math.random() * sprites.length | 0 });
    spawned++;
  }

  function draw() {
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let l = 0; l < LAYERS; l++) for (const p of packs) {
      if (p.layer !== l) continue;
      const { position: q, angle: a } = p.body, c = Math.cos(a) * dpr, s = Math.sin(a) * dpr;
      ctx.setTransform(c, s, -s, c, q.x * dpr, q.y * dpr);
      ctx.drawImage(sprites[p.art][l], -w / 2 - PAD, -h / 2 - PAD, w + PAD * 2, h + PAD * 2);
      const g = Math.sin(a * 2 + q.x / W * 5 + q.y / H * 2); 
      if (g > 0.55) { ctx.globalAlpha = (g - 0.55) * 0.8; ctx.drawImage(sheen, -w / 2, -h / 2, w, h); ctx.globalAlpha = 1; }
    }
  }

  const STEP = 1000 / 60;
  function tick(now) {
    raf = requestAnimationFrame(tick);
    const dt = Math.min(50, now - last); last = now;   // a hidden tab doesn't fling everything on return
    if (still) return;                                 // the heap has settled: nothing to draw
    if (!over && sprites.length && spawned < total) { due += dt; while (due > GAP && spawned < total) { due -= GAP; spawn(); } }
    acc += dt;
    while (acc >= STEP) { Engine.update(engine, STEP); acc -= STEP; }
    for (let i = packs.length - 1; i >= 0; i--) if (packs[i].body.position.y > H + h * 2) { Composite.remove(engine.world, packs[i].body); packs.splice(i, 1); }
    draw();
    if (over ? !packs.length : spawned >= total && packs.every(p => p.body.isSleeping)) still = true;
  }

  // the front pack under the point, else a near miss; no point = the keyboard: one still in the air, or any
  function pick(pt) {
    const front = packs.slice().sort((a, b) => b.layer - a.layer);
    if (!pt) return front.find(p => p.body.position.y > h * 0.4 && !p.body.isSleeping) || front[0];
    const hit = front.find(p => Query.point([p.body], pt).length); if (hit) return hit;
    const d = p => Math.hypot(p.body.position.x - pt.x, p.body.position.y - pt.y);
    const near = front.sort((a, b) => d(a) - d(b))[0];
    return near && d(near) < h * 0.8 ? near : null;
  }
  function grab(pt) {
    if (over) return;
    const p = pick(pt); if (!p) return;
    over = true; still = false;
    packs.splice(packs.indexOf(p), 1);
    Composite.remove(engine.world, p.body);
    Composite.remove(engine.world, floor);             // the floor opens and the rest drop out of the way
    engine.gravity.y = 2.4;
    packs.forEach(q => { Sleeping.set(q.body, false); q.body.collisionFilter.mask = 0; });
    onCatch({ x: p.body.position.x, y: p.body.position.y, angle: p.body.angle, h });
  }
  const onDown = e => grab({ x: e.clientX, y: e.clientY });
  canvas.addEventListener('pointerdown', onDown);
  addEventListener('resize', resize);
  resize();
  last = performance.now(); raf = requestAnimationFrame(tick);
  Promise.all(loads).then(() => { if (!sprites.length) console.warn('bonus rain: no pack art'); });

  return {
    grab: () => grab(null),
    stop() { over = true; cancelAnimationFrame(raf); removeEventListener('resize', resize); canvas.removeEventListener('pointerdown', onDown); Composite.clear(engine.world, false); Engine.clear(engine); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height); },
  };
}

/* ---------- the chrome pack ---------- */
// a studio in greys with a breath of the brand blue: dark walls and hard strips of light are what makes chrome read as chrome
function studio(renderer) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const g = c.getContext('2d'), v = g.createLinearGradient(0, 0, 0, 512);
  [[0, '#ffffff'], [.3, '#e9eefa'], [.46, '#bcc6dc'], [.5, '#5d6883'], [.58, '#98a3bd'], [.78, '#d3dae9'], [1, '#f4f6fc']].forEach(s => v.addColorStop(...s));
  g.fillStyle = v; g.fillRect(0, 0, 1024, 512);
  g.filter = 'blur(5px)';
  [[60, 90, 70, 300, '#fff'], [250, 60, 26, 360, '#fff'], [345, 150, 34, 210, '#2b344c'], [470, 70, 60, 330, '#fff'], [610, 130, 30, 260, '#343e58'],
    [700, 60, 36, 350, '#fff'], [815, 140, 34, 220, '#4c5fd7'], [930, 80, 50, 320, '#fff']].forEach(([x, y, a, b, f]) => { g.fillStyle = f; g.globalAlpha = f === '#4c5fd7' ? .4 : .92; g.fillRect(x, y, a, b); });
  const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromEquirectangular(t).texture;
  t.dispose(); pm.dispose();
  return env;
}
// a foil pack one unit tall: full in the middle, crimped and saw-toothed at both ends, faintly creased
function packGeometry() {
  const nx = 72, ny = 144, geo = new THREE.PlaneGeometry(1 / RATIO, 1, nx, ny), p = geo.attributes.position, uv = geo.attributes.uv;
  const s01 = (a, b, x) => { const k = clamp((x - a) / (b - a), 0, 1); return k * k * (3 - 2 * k); };
  for (let i = 0; i < p.count; i++) {
    const u = uv.getX(i), v = uv.getY(i), end = Math.min(v, 1 - v), side = Math.min(u, 1 - u);
    const body = s01(0.045, 0.2, end) * s01(0, 0.3, side);
    let z = body * 0.05;
    z += body * 0.0035 * (Math.sin(u * 9 + v * 13) + Math.sin(u * 17 - v * 21 + 1.7) * 0.6);        // creases
    z += (1 - s01(0.05, 0.13, end)) * 0.002 * Math.sin(v * 260);                                     // crimp lines
    z += s01(0.05, 0.1, end) * (1 - s01(0.1, 0.24, end)) * 0.004 * Math.sin(u * 34);                 // puckers under the crimp
    p.setZ(i, z);
    if (end < 0.001 && (i % 2)) p.setY(i, p.getY(i) + (v > 0.5 ? -0.006 : 0.006));
  }
  geo.computeVertexNormals();
  return geo;
}

export function chromeCatch(canvas, from) {
  const W = innerWidth, H = innerHeight, phone = W < 520;
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.setSize(W, H, false);
  const scene = new THREE.Scene(), env = studio(renderer);
  const FOV = 26, dist = H / 2 / Math.tan(FOV * Math.PI / 360);       // one unit at z 0 is one CSS pixel
  const cam = new THREE.PerspectiveCamera(FOV, W / H, 10, dist * 3); cam.position.z = dist;
  const u = { uArt: { value: null }, uMix: { value: 0 } };
  const mat = new THREE.MeshStandardMaterial({ color: '#eef2fc', metalness: 1, roughness: 0.09, envMap: env, envMapIntensity: 1.15, transparent: true, side: THREE.DoubleSide });
  mat.defines = { USE_UV: '' };
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.fragmentShader = 'uniform sampler2D uArt; uniform float uMix;\n' + s.fragmentShader.replace('#include <dithering_fragment>', `#include <dithering_fragment>
      vec4 art = texture2D(uArt, vUv);
      float m = smoothstep(0., 1., uMix * 1.9 - (1. - vUv.y) * .55 - vUv.x * .35);   // the light leaves from the top left down
      gl_FragColor.rgb = mix(gl_FragColor.rgb, art.rgb, m) + m * (1. - m) * .5;
      gl_FragColor.a *= mix(1., art.a, m);`);
  };
  const pack = new THREE.Mesh(packGeometry(), mat); scene.add(pack);
  // the light it gives off: a soft bloom behind it, wider than tall enough to spill past the edges
  const gc = document.createElement('canvas'); gc.width = gc.height = 256;
  { const g = gc.getContext('2d'), r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    [[0, 'rgba(255,255,255,1)'], [.3, 'rgba(244,247,255,.72)'], [.55, 'rgba(214,224,255,.26)'], [1, 'rgba(200,212,255,0)']].forEach(s => r.addColorStop(...s));
    g.fillStyle = r; g.fillRect(0, 0, 256, 256); }
  const gt = new THREE.CanvasTexture(gc); gt.colorSpace = THREE.SRGBColorSpace;
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: gt, transparent: true, depthWrite: false, opacity: 0 }));
  glow.renderOrder = -1; scene.add(glow);

  const size = Math.min(H * (phone ? 0.4 : 0.46), 420);
  const x0 = from.x - W / 2, y0 = H / 2 - from.y, a0 = -Math.atan2(Math.sin(from.angle), Math.cos(from.angle));
  const t0 = performance.now(), FLY = 900;
  let raf = 0, revealAt = 0, revealed = null, gone = false, arrive;
  const arrived = new Promise(r => { arrive = r; });
  const out = k => 1 - Math.pow(1 - k, 4);
  const back = k => 1 + 2.2 * Math.pow(k - 1, 3) + 1.2 * Math.pow(k - 1, 2);     // a small overshoot as it lands in the hand
  const REVEAL = 1300;
  function frame(now) {
    if (gone) return;
    raf = requestAnimationFrame(frame);
    const t = now - t0, k = clamp(t / FLY, 0, 1), b = back(k), e = out(k);
    const r = revealAt ? clamp((now - revealAt) / REVEAL, 0, 1) : 0, calm = 1 - out(clamp(r * 1.6, 0, 1));
    const s = from.h + (size - from.h) * b;
    pack.position.set(x0 * (1 - e), y0 * (1 - e), 0);
    pack.scale.setScalar(s);
    pack.rotation.set(Math.sin(t / 900) * 0.1 * e * calm, (1 - e) * -Math.PI * 2 + Math.sin(t / 620) * 0.34 * e * calm, a0 * (1 - e));   // turns once on the way, then sways so the reflections run
    u.uMix.value = r;
    glow.position.set(pack.position.x, pack.position.y, -s * 0.3); glow.scale.set(s * 2.3, s * 2.7, 1);
    glow.material.opacity = clamp(t / 260, 0, 1) * (0.82 + Math.sin(t / 380) * 0.08) * (1 - out(r));
    renderer.render(scene, cam);
    if (k >= 1) arrive();
    if (r >= 1) revealed?.();
  }
  raf = requestAnimationFrame(frame);

  return {
    arrived, size,
    async reveal(url) {
      const im = await loadArt(url), t = new THREE.Texture(im); t.needsUpdate = true; u.uArt.value = t;   // raw sRGB, mixed after the colour conversion
      const done = new Promise(r => { revealed = r; });
      revealAt = performance.now();
      return done;
    },
    dispose() {
      gone = true; cancelAnimationFrame(raf); arrive();
      u.uArt.value?.dispose(); env.dispose(); gt.dispose(); mat.dispose(); pack.geometry.dispose(); glow.geometry.dispose(); glow.material.dispose();
      renderer.dispose(); renderer.forceContextLoss();
    },
  };
}
