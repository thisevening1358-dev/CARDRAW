// CARDRAW 3D card vending machine (카드 자판기) for game.html.
// The model is assets/3d/chibi-vending.glb (the user's own model, made outside this repo). This module only shows it: the
// shelf data, prices, stock and buying stay in game.html (game_shop / game_open). The machine has 6 trays x 5 spiral lanes
// and no pack faces of its own, so the packs are planes built here and stood in the lanes. Each lane also gets a real
// <button> on top (keyboard and screen readers use those, not the canvas).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { applyLook, blink, cachedLook, facesReady, wornOf } from './chibi-look.js?v=20261222b';
import { makeLanes } from './vending-lanes.js?v=20261223b';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const GLB = 'assets/3d/chibi-vending.glb?v=20261220a';
const TARGET = new THREE.Vector3(0.05, 0.68, 0);
const VIEW = new THREE.Vector3(0.62, 0.26, 3.55).normalize();
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
// the walk to the machine (stage 2): the user's chibi (assets/3d/chibi) walks up the user's alley (assets/3d/street_alley.glb,
// both made with GPT) to the machine. The alley's 'Vending_Spot' empty is where the machine stands (its +Z = the machine's
// front) and 'Walk_Start' is where the walk begins; the whole alley is moved so Vending_Spot lands on the machine.
const CHIBI = 'assets/3d/chibi/', CHIBI_V = '?v=20261222b', CHIBI_JS = '?v=20261222f';   // the models; the loader
const STREET = 'assets/3d/street_alley.glb?v=20261220a';
const WALK = { rate: 2.3, speed: 0.28 * 2.3 };   // Walk_InPlace covers 0.28 m a cycle: speed follows the rate, no foot slide
const WALK_MAX = 3.4;                            // metres of the walk shown (the alley's start is further than that)
// in machine space (front +Z, +X to its right): the chibi stops at the machine's right, a step out from the front
const PARK = new THREE.Vector3(0.98, 0, 0.82);
// the arrival view in the alley: from the machine's front-left down the alley, a little above (owner 2026-12-20: on the
// diagonal). The alley is 3.4 m wide, so the camera keeps inside it: never past ALLEY_Z (the far side's walls ~3.05 m).
const ALLEY_VIEW = new THREE.Vector3(-0.5, 0.3, 0.8).normalize();
const ALLEY_Z = 2.75, ALLEY_FOV = 38;
const ease = k => 1 - Math.pow(1 - k, 3);

export function supported() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

export async function mount(host, { onSelect, intro = false, look = cachedLook() } = {}) {
  host.innerHTML = '<canvas class="v3-canvas" aria-hidden="true"></canvas><div class="v3-slots" role="group" aria-label="자판기 칸"></div>';
  intro = intro && !reduce.matches;
  // the chibi loads beside the machine; if it fails or is slow, the machine just shows as before
  const chibiP = reduce.matches ? Promise.resolve(null) : Promise.race([
    import(`./${CHIBI}Chibi.mjs${CHIBI_JS}`).then(m => m.loadChibi(CHIBI, undefined, CHIBI_V, wornOf(look)))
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
  group.updateMatrixWorld(true);

  // ---------------------------------------------------------------- loop, framing, parallax
  let raf = 0, alive = true, onScreen = true;
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  const v = new THREE.Vector3();
  const lanes = makeLanes({ root, layer, host, camera, kick: () => kick(), onSelect, onPacks: () => fit(), visible: () => onScreen,
    anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()) });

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
    const busy = lanes.step(now);
    renderer.render(scene, camera);
    lanes.place();
    const moving = busy || !!walk || !!chibi || Math.abs(tilt.tx - tilt.x) > 1e-4 || Math.abs(tilt.ty - tilt.y) > 1e-4;
    if (moving && onScreen && !document.hidden) kick(); else last = 0;
  }
  function kick() { if (!raf && alive) raf = requestAnimationFrame(frame); }
  document.addEventListener('visibilitychange', kick);

  function dispose() {
    alive = false; lanes.settle();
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
  return { setPacks: lanes.setPacks, select: lanes.select, vend: lanes.vend, dispose, refresh: fit, walking: () => !!walk, setLook };
}
