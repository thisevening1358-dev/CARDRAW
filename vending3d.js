// CARDRAW 3D card vending machine (카드 자판기) for game.html.
// The model is assets/3d/chibi-vending.glb (the user's own model, made outside this repo). This module only shows it: the
// shelf data, prices, stock and buying stay in game.html (game_shop / game_open). The machine has 6 trays x 5 spiral lanes
// and no pack faces of its own, so the packs are planes built here and stood in the lanes. Each lane also gets a real
// <button> on top (keyboard and screen readers use those, not the canvas).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { applyLook, blink, cachedLook, faceOf, facesReady, hairOf } from './chibi-look.js?v=20261222a';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const GLB = 'assets/3d/chibi-vending.glb?v=20261220a';
const ROWS = 6, COLS = 5;
const PACK_H = 0.118, PACK_Z = [-0.035, -0.135, -0.235];    // tray space: a lane runs from z -0.405 (back) to 0 (front)
const FLOOR_Y = 0.2;                                         // top of the collection floor behind the glass
const TARGET = new THREE.Vector3(0.05, 0.68, 0);
const VIEW = new THREE.Vector3(0.62, 0.26, 3.55).normalize();
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
// the walk to the machine (stage 2): the user's chibi (assets/3d/chibi) walks up the user's alley (assets/3d/street_alley.glb,
// both made with GPT) to the machine. The alley's 'Vending_Spot' empty is where the machine stands (its +Z = the machine's
// front) and 'Walk_Start' is where the walk begins; the whole alley is moved so Vending_Spot lands on the machine.
const CHIBI = 'assets/3d/chibi/', CHIBI_V = '?v=20261221b', CHIBI_JS = '?v=20261221b';   // the models; the loader
const STREET = 'assets/3d/street_alley.glb?v=20261220a';
const WALK = { rate: 2.3, speed: 0.28 * 2.3 };   // Walk_InPlace covers 0.28 m a cycle: speed follows the rate, no foot slide
const WALK_MAX = 3.4;                            // metres of the walk shown (the alley's start is further than that)
// in machine space (front +Z, +X to its right): the chibi stops at the machine's right, a step out from the front
const PARK = new THREE.Vector3(0.98, 0, 0.82);
// the arrival view in the alley: from the machine's front-left down the alley, a little above (owner 2026-12-20: on the
// diagonal). The alley is 3.4 m wide, so the camera keeps inside it: never past ALLEY_Z (the far side's walls ~3.05 m).
const ALLEY_VIEW = new THREE.Vector3(-0.5, 0.3, 0.8).normalize();
const ALLEY_Z = 2.75, ALLEY_FOV = 38;
const fmt = n => Number(n).toLocaleString('ko-KR');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ease = k => 1 - Math.pow(1 - k, 3);

export function supported() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

export async function mount(host, { onSelect, intro = false, look = cachedLook() } = {}) {
  host.innerHTML = '<canvas class="v3-canvas" aria-hidden="true"></canvas><div class="v3-slots" role="group" aria-label="자판기 칸"></div>';
  intro = intro && !reduce.matches;
  // the chibi loads beside the machine; if it fails or is slow, the machine just shows as before
  const chibiP = reduce.matches ? Promise.resolve(null) : Promise.race([
    import(`./${CHIBI}Chibi.mjs${CHIBI_JS}`).then(m => m.loadChibi(CHIBI, undefined, CHIBI_V, { hair: hairOf(look), face: faceOf(look) }))
      .then(c => facesReady(c).then(() => c))
      .then(c => { applyLook(c, look); return c; }),          // dressed as in the showroom's wardrobe (chibi-look.js)
    new Promise(res => setTimeout(() => res(null), 20000)),
  ]).catch(err => { console.warn('chibi', err); return null; });
  // the walk waits up to 6 s for the chibi; any other visit shows the machine at once and the chibi joins when it lands
  const late = ms => new Promise(res => setTimeout(() => res(null), ms));
  // the alley is the whole set, so the machine waits for it (8 s at most; without it the machine shows as before)
  const streetP = reduce.matches ? Promise.resolve(null)
    : Promise.race([new GLTFLoader().loadAsync(STREET), late(8000)]).catch(err => { console.warn('street', err); return null; });
  const canvas = host.querySelector('canvas'), layer = host.querySelector('.v3-slots');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xdfe4ee, 0.45));
  const key = new THREE.DirectionalLight(0xffffff, 1.5);
  key.position.set(-1.6, 2.6, 2.4);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2.2, bottom: -1, near: 0.5, far: 8 });
  key.shadow.bias = -0.0005;
  key.shadow.radius = 5;
  scene.add(key);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), new THREE.ShadowMaterial({ opacity: 0.12 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 30);
  const [gltf, early, alley] = await Promise.all([new GLTFLoader().loadAsync(GLB), intro ? Promise.race([chibiP, late(6000)]) : null, streetP]);
  let chibi = early;
  const root = gltf.scene, group = new THREE.Group();
  group.add(root);
  scene.add(group);
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

  // the alley: its Vending_Spot onto the machine (position and facing), the floor and the light made for daylight
  let walkFrom = null;
  if (alley) {
    const street = alley.scene;
    street.updateMatrixWorld(true);
    const spot = street.getObjectByName('Vending_Spot'), go = street.getObjectByName('Walk_Start');
    if (spot) {
      const inv = spot.matrixWorld.clone().invert();
      street.applyMatrix4(inv);
      street.updateMatrixWorld(true);
    }
    if (go) walkFrom = go.getWorldPosition(new THREE.Vector3()).setY(0);
    street.traverse(o => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = !/Road|Lane|Cable/.test(o.name); } });
    group.add(street);
    floor.visible = false;                                   // the road takes the shadows now
    // a clear midday sky behind the alley
    const sky = document.createElement('canvas'); sky.width = 2; sky.height = 256;
    const g2 = sky.getContext('2d'), grad = g2.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#3fa9de'); grad.addColorStop(0.6, '#8fd0ef'); grad.addColorStop(1, '#d8eef8');
    g2.fillStyle = grad; g2.fillRect(0, 0, 2, 256);
    const skyTex = new THREE.CanvasTexture(sky); skyTex.colorSpace = THREE.SRGBColorSpace;
    scene.background = skyTex;
    key.position.set(-3.2, 6.5, 4.2); key.intensity = 2.1;
    Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.5, far: 20 });
    key.shadow.camera.updateProjectionMatrix();
    key.shadow.bias = -0.0008;
  }
  const glass = root.getObjectByName('Window_•_clear');
  if (glass) { glass.castShadow = false; glass.material.depthWrite = false; glass.renderOrder = 2; }
  const flap = root.getObjectByName('Pickup_flap_•_rotate_X');
  group.updateMatrixWorld(true);

  // trays top to bottom, lanes left to right: each lane = its spiral + 3 pack planes (the front one is the one that drops)
  const trays = [];
  root.traverse(o => { if (/^Tray_0\d_•_pull/.test(o.name)) trays.push(o); });
  trays.sort((a, b) => b.position.y - a.position.y);
  const packGeo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0);
  const slots = [];
  trays.slice(0, ROWS).forEach((tray, r) => {
    const coils = tray.children.filter(c => /^Spiral_•_linked/.test(c.name)).sort((a, b) => a.position.x - b.position.x);
    coils.slice(0, COLS).forEach((coil, c) => {
      const packs = PACK_Z.map(z => {
        const m = new THREE.Mesh(packGeo);
        m.position.set(coil.position.x, 0.003, z);
        m.rotation.x = -0.06;                 // leans back into the spiral a little
        m.castShadow = true;
        m.visible = false;
        tray.add(m);
        return m;
      });
      slots.push({ i: slots.length, r, c, tray, coil, front: packs[0], backs: packs.slice(1), z0: PACK_Z[0], pack: null });
    });
  });

  const loader = new THREE.TextureLoader(), mats = new Map();
  const matOf = id => {
    if (!mats.has(id)) mats.set(id, loader.loadAsync(`assets/sets/pokemon/${id}.png?v=20261210a`).then(t => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.36, metalness: 0.05, alphaTest: 0.4, side: THREE.DoubleSide });
      m.userData.aspect = t.image.width / t.image.height || 0.5;
      return m;
    }).catch(() => null));
    return mats.get(id);
  };

  // ---------------------------------------------------------------- loop, framing, parallax
  let raf = 0, alive = true, onScreen = true, sel = -1, hover = -1;
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  const anims = [];
  const tween = (dur, step) => new Promise(res => anims.push({ t0: performance.now(), dur, step, res }));

  const finalPos = new THREE.Vector3();
  let AIM = TARGET;
  let walk = null;
  // the camera backs off along the view line until every corner of what must show sits inside the frame
  const MACHINE_BOX = new THREE.Box3(new THREE.Vector3(-0.52, 0, -0.36), new THREE.Vector3(0.52, 1.38, 0.38));
  const CHIBI_BOX = new THREE.Box3(new THREE.Vector3(PARK.x - 0.3, 0, PARK.z - 0.28), new THREE.Vector3(PARK.x + 0.3, 1.28, PARK.z + 0.28));
  const corners = b => Array.from({ length: 8 }, (_, k) => new THREE.Vector3(k & 1 ? b.max.x : b.min.x, k & 2 ? b.max.y : b.min.y, k & 4 ? b.max.z : b.min.z));
  const probe = new THREE.PerspectiveCamera();
  function fitDistance(view, aim, pts, margin) {
    probe.fov = camera.fov; probe.aspect = camera.aspect; probe.near = 0.05; probe.far = 60; probe.updateProjectionMatrix();
    let lo = 0.5, hi = 30;
    for (let k = 0; k < 30; k++) {
      const d = (lo + hi) / 2;
      probe.position.copy(aim).addScaledVector(view, d); probe.lookAt(aim); probe.updateMatrixWorld();
      const ok = pts.every(p => { v.copy(p).project(probe); return Math.abs(v.x) < margin && Math.abs(v.y) < margin && v.z < 1; });
      if (ok) hi = d; else lo = d;
    }
    return hi;
  }
  function fit() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    if (alley) {
      // a wide stage takes in the chibi beside the machine; a phone keeps the machine big (the lanes are the buying UI)
      const boxes = chibi && camera.aspect >= 1 ? [MACHINE_BOX, CHIBI_BOX] : [MACHINE_BOX];
      const all = new THREE.Box3(); boxes.forEach(b => all.union(b));
      AIM = all.getCenter(new THREE.Vector3());
      camera.fov = ALLEY_FOV;
      let d = fitDistance(ALLEY_VIEW, AIM, boxes.flatMap(corners), 0.84);
      d = Math.min(d, (ALLEY_Z - AIM.z) / ALLEY_VIEW.z);       // a phone wants more room than the alley has: crop instead
      finalPos.copy(AIM).addScaledVector(ALLEY_VIEW, d);
    } else {
      const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      AIM = TARGET;
      const d = Math.max(0.685 * 1.2 / t, 0.6 * 1.16 / (t * camera.aspect));   // half height 0.685, half width 0.5 + the side panel
      finalPos.copy(AIM).addScaledVector(VIEW, d);
    }
    if (!walk) { camera.position.copy(finalPos); camera.lookAt(AIM); }
    camera.updateProjectionMatrix();
    kick();
  }
  const ro = new ResizeObserver(fit);
  ro.observe(host);
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) kick(); });
  io.observe(host);

  function onMove(e) {
    if (reduce.matches || walk || alley) return;            // the alley stays put: no parallax tilt on a whole street
    const r = host.getBoundingClientRect();
    tilt.ty = ((e.clientX - r.left) / r.width - 0.5) * 0.09;
    tilt.tx = ((e.clientY - r.top) / r.height - 0.5) * 0.035;
    kick();
  }
  function onLeave() { tilt.tx = tilt.ty = 0; kick(); }
  host.addEventListener('pointermove', onMove);
  host.addEventListener('pointerleave', onLeave);

  const box = new THREE.Box3(), v = new THREE.Vector3();
  function place() {           // keep each lane button over its front pack
    const w = host.clientWidth, h = host.clientHeight;
    for (const s of slots) {
      const b = layer.children[s.i];
      if (!b || b.hidden) continue;
      box.setFromObject(s.front, true);
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      for (let k = 0; k < 8; k++) {
        v.set(k & 1 ? box.max.x : box.min.x, k & 2 ? box.max.y : box.min.y, k & 4 ? box.max.z : box.min.z).project(camera);
        const px = (v.x + 1) / 2 * w, py = (1 - v.y) / 2 * h;
        x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py);
      }
      b.style.transform = `translate(${x0.toFixed(1)}px, ${y0.toFixed(1)}px)`;
      b.style.width = `${(x1 - x0).toFixed(1)}px`;
      b.style.height = `${(y1 - y0).toFixed(1)}px`;
    }
  }

  const want = s => s.z0 + (s.i === sel ? 0.022 : s.i === hover ? 0.01 : 0);   // the chosen pack comes forward a little
  let last = 0;
  function frame(now) {
    raf = 0;
    if (!alive) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
    last = now;
    walk?.step(dt);
    if (chibi) { chibi.mixer.update(dt); blink(chibi, dt); }
    tilt.x += (tilt.tx - tilt.x) * 0.08;
    tilt.y += (tilt.ty - tilt.y) * 0.08;
    group.rotation.set(tilt.x, tilt.y, 0);
    for (const s of slots) s.front.position.z += (want(s) - s.front.position.z) * 0.18;
    for (let k = anims.length - 1; k >= 0; k--) {
      const a = anims[k], p = Math.min(1, (now - a.t0) / a.dur);
      a.step(p);
      if (p >= 1) { anims.splice(k, 1); a.res(); }
    }
    renderer.render(scene, camera);
    place();
    const moving = anims.length || !!walk || !!chibi || Math.abs(tilt.tx - tilt.x) > 1e-4 || Math.abs(tilt.ty - tilt.y) > 1e-4 ||
      slots.some(s => Math.abs(s.front.position.z - want(s)) > 1e-4);
    if (moving && onScreen && !document.hidden) kick(); else last = 0;
  }
  function kick() { if (!raf && alive) raf = requestAnimationFrame(frame); }
  document.addEventListener('visibilitychange', kick);

  // ---------------------------------------------------------------- lanes
  layer.addEventListener('click', e => {
    const b = e.target.closest('[data-i]');
    if (!b || b.disabled) return;
    const s = slots[+b.dataset.i];
    if (s?.pack) { choose(s.i); onSelect?.(s.pack.id); }
  });
  layer.addEventListener('pointerover', e => { const b = e.target.closest('[data-i]'); hover = b ? +b.dataset.i : -1; kick(); });
  layer.addEventListener('pointerout', () => { hover = -1; kick(); });

  function choose(i) {
    sel = i;
    for (const b of layer.children) b.setAttribute('aria-pressed', String(+b.dataset.i === i));
    kick();
  }

  // a short shelf repeats to fill all 30 lanes: up to 6 packs -> one pack per tray (3 packs: A B C A B C from the top),
  // more than 6 -> lane by lane
  const packAt = (packs, s) => !packs.length ? null : packs.length <= ROWS ? packs[s.r % packs.length] : packs[s.i % packs.length];
  async function setPacks(list) {
    const packs = (list || []).slice(0, slots.length);
    layer.innerHTML = slots.map(s => {
      const p = packAt(packs, s);
      const first = p && slots.find(x => packAt(packs, x) === p) === s;
      if (!p) return `<button class="v3-slot" type="button" data-i="${s.i}" disabled hidden></button>`;
      if (!first) return `<button class="v3-slot" type="button" data-i="${s.i}" tabindex="-1" aria-hidden="true"></button>`;
      const out = p.stock != null && p.stock <= 0;
      return `<button class="v3-slot${out ? ' out' : ''}" type="button" data-i="${s.i}" aria-pressed="false"
        aria-label="${esc(p.name)}, 1팩 ${fmt(p.price)}G${out ? ', 품절' : p.stock != null ? `, 남은 재고 ${fmt(p.stock)}팩` : ''}">
        <span class="v3-tag">${out ? '품절' : `${fmt(p.price)}G`}</span></button>`;
    }).join('');
    await Promise.all(slots.map(async s => {
      const p = packAt(packs, s);
      s.pack = p || null;
      const m = p ? await matOf(p.id) : null;
      const left = !p || !m ? 0 : p.stock == null ? 3 : Math.max(0, Math.min(3, p.stock));
      [s.front, ...s.backs].forEach((o, k) => {
        if (m) { o.material = m; o.scale.set(PACK_H * m.userData.aspect, PACK_H, 1); }
        o.visible = k < left;
      });
    }));
    if (sel >= 0 && !slots[sel]?.pack) sel = -1;
    choose(sel);
    fit();
  }

  function select(id) {
    if (slots[sel]?.pack?.id === id) return;
    const s = slots.find(x => x.pack?.id === id);
    choose(s ? s.i : -1);
  }

  // the chosen lane's spiral turns and its front pack (and the 1+1 pack) drops to the floor behind the glass
  async function vend(id, count = 1) {
    const s = slots[sel]?.pack?.id === id ? slots[sel] : slots.find(x => x.pack?.id === id);
    if (!s || reduce.matches || !onScreen) return;
    const coil = s.coil, r0 = coil.rotation.z;
    const spin = tween(760 + (count - 1) * 420, k => { coil.rotation.z = r0 + ease(k) * Math.PI * 2 * count; });
    const drops = [];
    for (let n = 0; n < count; n++) {
      drops.push(new Promise(res => setTimeout(res, 300 + n * 420)).then(async () => {
        const p = s.front.clone();
        p.visible = true;
        s.tray.add(p);
        p.position.z = s.z0;
        await tween(300, k => { p.position.z = s.z0 + ease(k) * 0.05; p.rotation.x = -0.06 + ease(k) * 0.3; });
        root.attach(p);                       // same spot on screen, now in machine space
        const y0 = p.position.y, rx = p.rotation.x, fall = y0 - FLOOR_Y;
        await tween(Math.max(280, fall * 520), k => {
          p.position.y = y0 - fall * k * k;
          p.rotation.x = rx + k * 1.15;
        });
        await new Promise(res => setTimeout(res, 220));
        root.remove(p);
        if (flap) {                            // the pick-up door on the right nods once: the pack is ready to take
          const fx = flap.rotation.x;
          tween(380, k => { flap.rotation.x = fx - Math.sin(k * Math.PI) * 0.35; });
        }
      }));
    }
    kick();
    await Promise.all([spin, ...drops]);
    await new Promise(res => setTimeout(res, 160));
  }

  function dispose() {
    alive = false;
    cancelAnimationFrame(raf);
    ro.disconnect(); io.disconnect();
    host.removeEventListener('pointermove', onMove);
    host.removeEventListener('pointerleave', onLeave);
    document.removeEventListener('visibilitychange', kick);
    renderer.dispose(); pmrem.dispose();
    host.innerHTML = '';
  }

  // ---------------------------------------------------------------- the walk to the machine
  const faceMachine = Math.atan2(0.1 - PARK.x, 0.35 - PARK.z);   // at the end: turned to the machine's front
  function startWalk() {
    const actor = chibi.actor;
    actor.traverse(o => { if (o.isMesh) o.castShadow = true; });
    group.add(actor);
    const dir = new THREE.Vector3().subVectors(PARK, walkFrom).setY(0);
    const dist = Math.min(dir.length(), WALK_MAX);
    dir.normalize();
    const from = PARK.clone().addScaledVector(dir, -dist);
    const side = new THREE.Vector3(dir.z, 0, -dir.x);              // to the walker's left
    if (side.z < 0) side.negate();                                 // keep the camera out in the alley, away from the wall
    actor.position.copy(from);
    actor.rotation.y = Math.atan2(dir.x, dir.z);
    chibi.play('Walk_InPlace', 0).setEffectiveTimeScale(WALK.rate);
    layer.style.visibility = 'hidden'; layer.inert = true;
    const skipBtn = document.createElement('button');
    skipBtn.type = 'button'; skipBtn.className = 'v3-skip'; skipBtn.textContent = '건너뛰기';
    host.appendChild(skipBtn);
    const followPos = new THREE.Vector3(), followAt = new THREE.Vector3(), camAt = new THREE.Vector3();
    const SETTLE = 1.4;                                            // seconds: the camera swings to the machine view
    const heading0 = actor.rotation.y;
    let t = 0, phase = 'walk', waved = false, done;
    const finished = new Promise(res => { done = res; });
    function follow() {                                            // behind and above the shoulder
      const n = Math.min(1, Math.max(0, 1 / camera.aspect - 1));   // a narrow stage: further back
      followPos.copy(actor.position).addScaledVector(dir, -(3.4 + 1.6 * n)).addScaledVector(side, 0.55).setY(2.05 + 0.4 * n);
      followAt.copy(actor.position).addScaledVector(dir, 2.4).setY(0.55);
      followPos.z = Math.min(followPos.z, ALLEY_Z);
    }
    function end() {
      if (!walk) return;
      walk = null;
      actor.position.copy(PARK); actor.rotation.y = faceMachine;
      if (!waved) chibi.play('Idle', 0.2);
      camera.position.copy(finalPos); camera.lookAt(AIM);
      layer.style.visibility = ''; layer.inert = false;
      skipBtn.remove();
      host.removeEventListener('pointerdown', skipTap);
      kick(); done();
    }
    const skipTap = e => { if (e.target !== skipBtn) end(); };
    skipBtn.addEventListener('click', end);
    host.addEventListener('pointerdown', skipTap);
    let turn = faceMachine - heading0;                             // the short way round
    turn = Math.atan2(Math.sin(turn), Math.cos(turn));
    walk = {
      step(dt) {
        t += dt;
        if (phase === 'walk') {
          const k = Math.min(1, WALK.speed * t / dist);
          actor.position.lerpVectors(from, PARK, k);
          follow();
          camera.position.copy(followPos); camera.lookAt(followAt);
          if (k >= 1) { phase = 'settle'; t = 0; chibi.play('Idle', 0.25); }
          return;
        }
        // settle: turn to the machine and swing the camera round to the diagonal machine view
        const k = Math.min(1, t / SETTLE), e = ease(k);
        actor.rotation.y = heading0 + turn * ease(Math.min(1, t / 0.5));
        follow();
        camera.position.lerpVectors(followPos, finalPos, e);
        camAt.lerpVectors(followAt, AIM, e);
        camera.lookAt(camAt);
        if (k > 0.55 && !waved) { waved = true; chibi.play('Wave_Hello', 0.25); setTimeout(() => alive && chibi.play('Idle', 0.4), 2300); }
        if (k >= 1) end();
      },
    };
    follow(); camera.position.copy(followPos); camera.lookAt(followAt);
    kick();
    return finished;
  }

  const park = () => {                            // the chibi waits by the machine
    chibi.actor.position.copy(PARK); chibi.actor.rotation.y = faceMachine; group.add(chibi.actor);
  };
  fit();
  if (chibi && intro && walkFrom) startWalk();
  else if (alley) chibiP.then(c => { if (!c || !alive) return; chibi = c; park(); fit(); });   // no alley: the machine alone, as before
  // a look changed in the showroom's wardrobe while this scene was kept: the chibi changes too (and any chibi still loading)
  function setLook(l) { look = l; if (chibi) { applyLook(chibi, l, kick); kick(); } }   // a chibi still loading picks up look when it lands
  return { setPacks, select, vend, dispose, refresh: fit, walking: () => !!walk, setLook };
}
