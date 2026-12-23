// CARDRAW 거리 (owner 2026-12-23): 팩 사러가기 leaves the showroom for this street. The user's own alley (assets/3d/street_alley.glb)
// with the vending machine in its place (Vending_Spot), and the user's chibi walking it: WASD or the arrow keys, Shift to run, or the
// thumb stick. The camera follows from behind and never turns round: only the far end of the alley has more street behind it.
// The shops themselves stay in game.html (#shop=...); clicking the machine walks the chibi over and calls onMachine.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { applyLook, blink, cachedLook, facesReady, wornOf } from './chibi-look.js?v=20261222b';

// the same addresses as vending3d.js and room3d.js, so nothing is fetched twice
const STREET = 'assets/3d/street_alley.glb?v=20261220a', MACHINE = 'assets/3d/chibi-vending.glb?v=20261220a';
const CHIBI = 'assets/3d/chibi/', CHIBI_V = '?v=20261222b', CHIBI_JS = '?v=20261222f';
const WALK = { rate: 2.99, speed: 0.28 * 2.99 }, RUN = { rate: 1.82, speed: 0.28 * 2.99 * 2.5 };   // as in the showroom
const BODY = 0.3, START = [0, 1.9], ENDS = [-3.4, 2.2];
const BUY = new THREE.Vector3(0.56, 0, -2.1), NEAR = 0.95;   // in front of the machine; how close counts as at it
const reduce = matchMedia('(prefers-reduced-motion: reduce)'), TOUCH = matchMedia('(pointer: coarse)').matches;

// the free floor, measured off the model below 1.05 m (walls, planters, poles, bucket): every 0.1 m from z -4.0, where it begins and
// ends across the alley, in tenths of a metre from x -2.3
const FROM = [6,8,8,8,10,10,10,10,8,8,8,9,10,10,10,11,11,11,11,10,9,9,9,9,9,9,9,9,9,9,9,9,9,10,10,10,11,12,11,11,7,7,7,7,7,7,7,7,7,7,8,8,8,7,7,7,7,7,7,7,7,8,11,11,11,7,11,12,11,7,7,7,7,7,10,11,11,10,9,6];
const TO = [40,37,36,36,36,36,35,35,35,35,39,39,40,40,32,32,32,32,32,32,32,32,32,32,32,34,40,40,40,40,40,40,36,36,36,36,40,40,40,36,36,36,36,35,35,35,37,39,39,39,39,39,39,38,39,38,39,36,35,35,35,35,35,35,35,35,35,39,39,39,39,39,36,35,35,36,40,38,38,40];
function free(x, z) {
  if (z < ENDS[0] || z > ENDS[1]) return false;
  const a = Math.floor((z - BODY + 4) * 10), b = Math.floor((z + BODY + 4) * 10);
  for (let k = Math.max(0, a); k <= Math.min(FROM.length - 1, b); k++) if (x - BODY < FROM[k] / 10 - 2.3 || x + BODY > TO[k] / 10 - 2.3) return false;
  return true;
}

export function supported() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

// progress(0..1) never goes back; the promise settles once the first picture is on the screen
export async function mount(host, { look = cachedLook(), packs = null, progress = () => {}, stale = () => false, onNear, onMachine } = {}) {
  const part = { street: 0, machine: 0, chibi: 0, draw: 0 }, WEIGHT = { street: 0.4, machine: 0.2, chibi: 0.25, draw: 0.15 };
  const tell = (k, v) => { part[k] = Math.max(part[k], Math.min(1, v)); progress(Object.keys(part).reduce((s, n) => s + part[n] * WEIGHT[n], 0)); };
  const late = ms => new Promise(res => setTimeout(() => res(null), ms));
  const glb = (url, k, size) => new GLTFLoader().loadAsync(url, e => tell(k, e.loaded / (e.lengthComputable ? e.total : size) * 0.9)).then(g => { tell(k, 1); return g; });
  const [alley, machine, chibi] = await Promise.all([
    Promise.race([glb(STREET, 'street', 3.0e6), late(20000).then(() => { throw new Error('street: timed out'); })]),
    Promise.race([glb(MACHINE, 'machine', 1.65e6), late(20000)]).catch(err => { console.warn('machine', err); return null; }),
    Promise.race([import(`./${CHIBI}Chibi.mjs${CHIBI_JS}`).then(m => { tell('chibi', 0.3); return m.loadChibi(CHIBI, undefined, CHIBI_V, wornOf(look)); })
      .then(c => { tell('chibi', 0.8); return facesReady(c).then(() => c); }), late(20000)]).catch(err => { console.warn('chibi', err); return null; }),
  ]);
  if (stale()) return null;                                  // left meanwhile: the stage may already belong to the next way out
  tell('machine', 1); tell('chibi', 1);

  host.innerHTML = '<canvas class="r3-canvas" aria-hidden="true"></canvas><div class="r3-stick" aria-hidden="true"><i></i></div>';
  const canvas = host.querySelector('canvas'), own = [...host.children];
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, TOUCH ? 1.75 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = new THREE.Scene(), pmrem = new THREE.PMREMGenerator(renderer), camera = new THREE.PerspectiveCamera(40, 1, 0.1, 60);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xdfe4ee, 0.45));
  const sun = new THREE.DirectionalLight(0xffffff, 2.1);
  sun.position.set(-3.4, 7, 3.6); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0008; sun.shadow.radius = 5;
  Object.assign(sun.shadow.camera, { left: -5.5, right: 5.5, top: 5.5, bottom: -5.5, near: 0.5, far: 20 });
  scene.add(sun);
  const sky = document.createElement('canvas'); sky.width = 2; sky.height = 256;    // the same midday sky as at the machine
  const g2 = sky.getContext('2d'), grad = g2.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#3fa9de'); grad.addColorStop(0.6, '#8fd0ef'); grad.addColorStop(1, '#d8eef8'); g2.fillStyle = grad; g2.fillRect(0, 0, 2, 256);
  const skyTex = new THREE.CanvasTexture(sky); skyTex.colorSpace = THREE.SRGBColorSpace; scene.background = skyTex;

  const street = alley.scene; scene.add(street); street.updateMatrixWorld(true);
  street.traverse(o => { if (o.isMesh) { o.receiveShadow = true; o.castShadow = !/Road|Lane|Cable/.test(o.name); } });
  let alive = true, raf = 0, last = 0, onScreen = true;
  const box = machine?.scene, texs = [];
  if (box) {
    const spot = street.getObjectByName('Vending_Spot');
    if (spot) { spot.getWorldPosition(box.position); spot.getWorldQuaternion(box.quaternion); } else { box.position.set(1.35, 0, -2.1); box.rotation.y = -Math.PI / 2; }
    box.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    const glass = box.getObjectByName('Window_•_clear'); if (glass) { glass.castShadow = false; glass.material.depthWrite = false; glass.renderOrder = 2; }
    scene.add(box); box.updateMatrixWorld(true);
    packs?.().then(stock).catch(() => {});                    // today's packs in it, whenever they come
  }
  // one pack in every lane, the way vending3d.js stocks a short shelf: a kind to a tray
  async function stock(ids) {
    if (!ids?.length || !alive) return;
    const loader = new THREE.TextureLoader(), geo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), trays = [];
    const mats = await Promise.all(ids.slice(0, 6).map(id => loader.loadAsync(`assets/sets/pokemon/${encodeURIComponent(id)}.png?v=20261210a`).then(t => {
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; texs.push(t);
      return new THREE.MeshStandardMaterial({ map: t, roughness: 0.36, metalness: 0.05, alphaTest: 0.4, side: THREE.DoubleSide });
    }).catch(() => null)));
    if (!alive) { texs.forEach(t => t.dispose()); return; }
    box.traverse(o => { if (/^Tray_0\d_•_pull/.test(o.name)) trays.push(o); });
    trays.sort((a, b) => b.position.y - a.position.y).forEach((tray, r) => {
      const m = mats[r % mats.length]; if (!m) return;
      for (const coil of tray.children.filter(c => /^Spiral_•_linked/.test(c.name))) {
        const p = new THREE.Mesh(geo, m); p.position.set(coil.position.x, 0.003, -0.035); p.rotation.x = -0.06; p.scale.set(0.118 * (m.map.image.width / m.map.image.height || 0.5), 0.118, 1); tray.add(p);
      }
    });
    kick();
  }

  // ---------------------------------------------------------------- the chibi
  const a = chibi?.actor, away = Math.PI;                    // away: facing down the alley, its back to the camera
  if (chibi) {
    a.traverse(o => { if (o.isMesh) o.castShadow = true; });
    applyLook(chibi, look, () => kick());
    a.position.set(START[0], 0, START[1]); a.rotation.y = away; scene.add(a);
    const rf = chibi.clips.Run_Forward, tr = rf?.tracks.find(t => t.name === 'Root.position');
    if (tr && rf.duration > 0) { const v = tr.values, d = Math.abs(v[v.length - 1] - v[2]) * a.scale.z; if (d > 0.05) RUN.speed = d / rf.duration * RUN.rate; }
    chibi.play('Idle', 0);
  }

  // ---------------------------------------------------------------- walking
  const KEY = { KeyW: 'u', ArrowUp: 'u', KeyS: 'd', ArrowDown: 'd', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r' };
  const keys = new Set(), stick = { x: 0, y: 0 };
  let shift = false, gait = '', trip = null, near = false;
  const typing = e => e.target.closest?.('input, textarea, select, [contenteditable="true"]');
  function onKey(e) {
    if (e.key === 'Shift') { shift = e.type === 'keydown'; kick(); }
    const k = KEY[e.code]; if (!k || typing(e) || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.type === 'keydown') keys.add(k); else keys.delete(k);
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

  function pace(name) {
    if (gait === name) return; gait = name;
    if (name === 'run') chibi.play('Run_InPlace', 0.18).setEffectiveTimeScale(RUN.rate);
    else if (name === 'walk') chibi.play('Walk_InPlace', 0.18).setEffectiveTimeScale(WALK.rate);
    else { chibi.play('Idle', 0.2); chibi.mixer.timeScale = 1; }
  }
  const turnTo = (yaw, k) => { let t = yaw - a.rotation.y; t = Math.atan2(Math.sin(t), Math.cos(t)); a.rotation.y += t * k; return Math.abs(t); };
  function move(dt) {
    let x = stick.x, y = stick.y, amount;
    if (keys.has('u')) y += 1; if (keys.has('d')) y -= 1; if (keys.has('r')) x += 1; if (keys.has('l')) x -= 1;
    amount = Math.min(1, Math.hypot(x, y));
    let run = shift && !!chibi.clips.Run_InPlace, most = Infinity;
    if (amount >= 0.15) trip = null;
    else if (trip) {                                         // on its way to the machine
      const dx = BUY.x - a.position.x, dz = BUY.z - a.position.z, far = Math.hypot(dx, dz); trip.t += dt;
      if (far < 0.04 || trip.t > 9) {
        pace(''); if (turnTo(Math.PI / 2, Math.min(1, dt * 10)) < 0.06 || trip.t > 10) { trip = null; onMachine?.(); }
        return;
      }
      x = dx; y = -dz; amount = 1; most = far; run = trip.run && !!chibi.clips.Run_InPlace;
    } else { pace(''); return; }
    const l = Math.hypot(x, y), sx = x / l, sz = -y / l, d = Math.min(most, (run ? RUN.speed : WALK.speed * amount) * dt), p = a.position;
    if (free(p.x + sx * d, p.z + sz * d)) { p.x += sx * d; p.z += sz * d; }
    else {                                                   // along whatever is in the way; stepping round a corner of it when walking straight into it
      const was = p.x + p.z * 100;
      if (free(p.x + sx * d, p.z)) p.x += sx * d; else if (free(p.x, p.z + sz * d)) p.z += sz * d;
      if (Math.abs(p.x + p.z * 100 - was) < d * 0.2 && Math.abs(sz) > 0.5) { const s = p.x > 0 ? -1 : 1; if (free(p.x + s * d * 0.7, p.z)) p.x += s * d * 0.7; }
    }
    turnTo(Math.atan2(sx, sz), Math.min(1, dt * 12));
    pace(run ? 'run' : 'walk'); chibi.mixer.timeScale = run ? 1 : 0.4 + 0.6 * amount;
  }

  // ---------------------------------------------------------------- the camera and the machine
  const eye = new THREE.Vector3(), aim = new THREE.Vector3(), eyeTo = new THREE.Vector3(), aimTo = new THREE.Vector3();
  function follow(dt) {
    const x = a ? a.position.x : 0, z = a ? a.position.z : START[1], n = Math.min(1, Math.max(0, 1 / camera.aspect - 1));   // n: a narrow screen stands farther back
    eyeTo.set(THREE.MathUtils.clamp(x * 0.55, -0.6, 0.6), 1.95 + 0.4 * n, z + 3.6 + 1 * n);
    aimTo.set(THREE.MathUtils.clamp(x * 0.7, -0.8, 0.8), 0.82, z - 1.2);
    const k = dt < 0 || reduce.matches ? 1 : 1 - Math.exp(-dt * 5);
    eye.lerp(eyeTo, k); aim.lerp(aimTo, k); camera.position.copy(eye); camera.lookAt(aim);
    return eye.distanceToSquared(eyeTo) > 1e-6;
  }
  const ray = new THREE.Raycaster(), at = new THREE.Vector2(), solid = box && new THREE.Box3().setFromObject(box);
  function onIt(e) {
    if (!solid) return false;
    const r = canvas.getBoundingClientRect(); at.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2);
    ray.setFromCamera(at, camera); return ray.ray.intersectsBox(solid);
  }
  canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') canvas.style.cursor = onIt(e) ? 'pointer' : ''; });
  canvas.addEventListener('click', e => { if (onIt(e)) toMachine(); else { trip = null; kick(); } });
  function toMachine() {
    if (!a || reduce.matches) { onMachine?.(); return; }
    trip = { t: 0, run: Math.hypot(BUY.x - a.position.x, BUY.z - a.position.z) > 1.5 }; kick();
  }

  function fit() {
    const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); follow(-1); kick();
  }
  function frame(now) {
    raf = 0; if (!alive) return;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0; last = now;
    if (chibi) {
      move(dt); if (!alive) return;
      chibi.mixer.update(dt); blink(chibi, dt);
      const by = !!box && Math.hypot(BUY.x - a.position.x, BUY.z - a.position.z) < NEAR; if (by !== near) { near = by; onNear?.(near); }
    }
    const drift = follow(dt);
    renderer.render(scene, camera);
    if ((chibi || drift) && onScreen && !document.hidden) kick(); else last = 0;
  }
  function kick() { if (!raf && alive) raf = requestAnimationFrame(frame); }
  const ro = new ResizeObserver(fit); ro.observe(host);
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) kick(); }); io.observe(host);
  document.addEventListener('visibilitychange', kick);

  function dispose() {
    if (!alive) return; alive = false; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect();
    document.removeEventListener('visibilitychange', kick);
    removeEventListener('keydown', onKey); removeEventListener('keyup', onKey); removeEventListener('blur', clearKeys);
    const seen = new Set();
    scene.traverse(o => { if (!o.isMesh) return; o.geometry.dispose(); for (const m of [].concat(o.material)) { if (seen.has(m)) continue; seen.add(m); m.map?.dispose(); m.dispose(); } });
    skyTex.dispose(); renderer.dispose(); pmrem.dispose(); own.forEach(n => n.remove());
  }

  fit(); tell('draw', 0.3);
  await renderer.compileAsync(scene, camera).catch(() => {});   // shaders ready off to the side where the browser can
  if (alive) { follow(-1); renderer.render(scene, camera); kick(); }
  tell('draw', 1);
  return { dispose, toMachine };
}
