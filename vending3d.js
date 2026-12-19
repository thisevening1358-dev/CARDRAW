// CARDRAW 3D card vending machine (카드 자판기) for game.html.
// The model is assets/3d/vending.glb, made by tools/blender/vending.py. This module only shows it: the shelf data, prices,
// stock and buying stay in game.html (game_shop / game_open). Pack faces slot_00..slot_11 get today's pack art; each slot
// also gets a real <button> on top (keyboard and screen readers use those, not the canvas).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const GLB = 'assets/3d/vending.glb?v=20261219a';
const SLOTS = 12, COLS = 3;
const TARGET = new THREE.Vector3(0, 0.9, 0);
const VIEW = new THREE.Vector3(0.95, 0.32, 3.55).normalize();     // the Blender preview camera's direction
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
const fmt = n => Number(n).toLocaleString('ko-KR');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ease = k => 1 - Math.pow(1 - k, 3);

export function supported() {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

export async function mount(host, { onSelect } = {}) {
  host.innerHTML = '<canvas class="v3-canvas" aria-hidden="true"></canvas><div class="v3-slots" role="group" aria-label="자판기 칸"></div>';
  const canvas = host.querySelector('canvas'), layer = host.querySelector('.v3-slots');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;     // AgX greys the pack art out at this light level
  renderer.toneMappingExposure = 0.92;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  scene.add(new THREE.HemisphereLight(0xffffff, 0xdfe4ee, 0.5));
  const key = new THREE.DirectionalLight(0xffffff, 1.6);
  key.position.set(-1.6, 2.6, 2.2);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  Object.assign(key.shadow.camera, { left: -3, right: 3, top: 3, bottom: -3, near: 0.5, far: 10 });
  key.shadow.bias = -0.0006;
  key.shadow.radius = 5;
  scene.add(key);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), new THREE.ShadowMaterial({ opacity: 0.12 }));
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 30);
  const gltf = await new GLTFLoader().loadAsync(GLB);
  const root = gltf.scene, group = new THREE.Group();
  group.add(root);
  scene.add(group);
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  // real-time transmission renders the scene twice; plain transparency looks the same here and stays light on phones
  const glass = root.getObjectByName('glass');
  if (glass) {
    glass.material = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, transparent: true, opacity: 0.07,
      envMapIntensity: 1.4, depthWrite: false });
    glass.castShadow = false;
  }
  // the export bakes every transform into the vertices, so moving parts pivot on the machine's origin: put each pivot back
  // at its own center before anything turns or drops
  const pivot = o => {
    if (!o?.geometry) return o;
    o.geometry = o.geometry.clone();
    o.geometry.computeBoundingBox();
    const c = o.geometry.boundingBox.getCenter(new THREE.Vector3());
    o.geometry.translate(-c.x, -c.y, -c.z);
    o.position.add(c);
    return o;
  };
  root.traverse(o => { if (/^(slot_\d\d|coil_|pick_flap)/.test(o.name)) pivot(o); });
  const flap = root.getObjectByName('pick_flap');
  group.updateMatrixWorld(true);
  const trayY = flap ? root.worldToLocal(flap.getWorldPosition(new THREE.Vector3())).y : 0.46;   // the pick-up tray
  if (flap) flap.material = new THREE.MeshPhysicalMaterial({ color: 0x0b0d12, roughness: 0.1, transparent: true, opacity: 0.82 });

  const slots = [];
  for (let i = 0; i < SLOTS; i++) {
    const id = String(i).padStart(2, '0');
    const front = root.getObjectByName(`slot_${id}`);
    if (!front) continue;
    slots.push({ i, front, backs: [1, 2].map(k => root.getObjectByName(`slot_${id}_back${k}`)).filter(Boolean),
      coil: root.getObjectByName(`coil_${Math.floor(i / COLS)}${i % COLS}`), z0: front.position.z, pack: null });
  }
  const blank = slots[0]?.front.material;

  const loader = new THREE.TextureLoader(), mats = new Map();
  const matOf = id => {
    if (!mats.has(id)) mats.set(id, loader.loadAsync(`assets/sets/pokemon/${id}.png?v=20261210a`).then(t => {
      t.colorSpace = THREE.SRGBColorSpace;
      t.flipY = false;                                    // glTF UVs
      t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      return new THREE.MeshStandardMaterial({ map: t, roughness: 0.38, metalness: 0.05, alphaTest: 0.4, side: THREE.DoubleSide });
    }).catch(() => blank));
    return mats.get(id);
  };

  // ---------------------------------------------------------------- loop, framing, parallax
  let raf = 0, alive = true, onScreen = true, sel = -1, hover = -1;
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  const anims = [];
  const tween = (dur, step) => new Promise(res => anims.push({ t0: performance.now(), dur, step, res }));

  function fit() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const d = Math.max(1.0 * 1.06 / t, 0.56 * 1.16 / (t * camera.aspect));   // half height 0.92 + margin, half width 0.46
    camera.position.copy(TARGET).addScaledVector(VIEW, d);
    camera.lookAt(TARGET);
    camera.updateProjectionMatrix();
    kick();
  }
  const ro = new ResizeObserver(fit);
  ro.observe(host);
  const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) kick(); });
  io.observe(host);

  function onMove(e) {
    if (reduce.matches) return;
    const r = host.getBoundingClientRect();
    tilt.ty = ((e.clientX - r.left) / r.width - 0.5) * 0.09;
    tilt.tx = ((e.clientY - r.top) / r.height - 0.5) * 0.035;
    kick();
  }
  function onLeave() { tilt.tx = tilt.ty = 0; kick(); }
  host.addEventListener('pointermove', onMove);
  host.addEventListener('pointerleave', onLeave);

  const box = new THREE.Box3(), v = new THREE.Vector3();
  function place() {           // keep each slot button over its pack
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

  const want = s => s.z0 + (s.i === sel ? 0.03 : s.i === hover ? 0.012 : 0);   // the chosen pack comes forward a little
  function frame(now) {
    raf = 0;
    if (!alive) return;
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
    const moving = anims.length || Math.abs(tilt.tx - tilt.x) > 1e-4 || Math.abs(tilt.ty - tilt.y) > 1e-4 ||
      slots.some(s => Math.abs(s.front.position.z - want(s)) > 1e-4);
    if (moving && onScreen && !document.hidden) kick();
  }
  function kick() { if (!raf && alive) raf = requestAnimationFrame(frame); }
  document.addEventListener('visibilitychange', kick);

  // ---------------------------------------------------------------- slots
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

  // a short shelf fills the machine column by column: 3 packs -> one pack per column, down all 4 rows
  const packAt = (packs, i) => packs.length ? packs[packs.length <= COLS ? i % COLS : i] : null;
  async function setPacks(list) {
    const packs = (list || []).slice(0, slots.length);
    layer.innerHTML = slots.map(s => {
      const p = packAt(packs, s.i);
      const first = p && slots.findIndex(x => packAt(packs, x.i) === p) === s.i;
      if (!p) return `<button class="v3-slot" type="button" data-i="${s.i}" disabled hidden></button>`;
      if (!first) return `<button class="v3-slot" type="button" data-i="${s.i}" tabindex="-1" aria-hidden="true"></button>`;
      const out = p.stock != null && p.stock <= 0;
      return `<button class="v3-slot${out ? ' out' : ''}" type="button" data-i="${s.i}" aria-pressed="false"
        aria-label="${esc(p.name)}, 1팩 ${fmt(p.price)}G${out ? ', 품절' : p.stock != null ? `, 남은 재고 ${fmt(p.stock)}팩` : ''}">
        <span class="v3-tag">${out ? '품절' : `${fmt(p.price)}G`}</span></button>`;
    }).join('');
    await Promise.all(slots.map(async s => {
      const p = packAt(packs, s.i);
      s.pack = p || null;
      const left = !p ? 0 : p.stock == null ? 3 : Math.max(0, Math.min(3, p.stock));
      const m = p ? await matOf(p.id) : blank;
      [s.front, ...s.backs].forEach((o, k) => { o.material = m; o.visible = k < left; });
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

  // the coil turns and the pack (and the 1+1 pack) drops to the tray behind the flap
  async function vend(id, count = 1) {
    const s = slots[sel]?.pack?.id === id ? slots[sel] : slots.find(x => x.pack?.id === id);
    if (!s || reduce.matches || !onScreen) return;
    const coil = s.coil, r0 = coil ? coil.rotation.z : 0;
    const spin = tween(700 + (count - 1) * 380, k => { if (coil) coil.rotation.z = r0 - ease(k) * Math.PI * 2 * count; });
    const drops = [];
    for (let n = 0; n < count; n++) {
      drops.push(new Promise(res => setTimeout(res, 260 + n * 380)).then(async () => {
        const p = s.front.clone();
        p.material = s.front.material;
        p.visible = true;
        (s.front.parent || root).add(p);
        root.attach(p);                           // same spot on screen, now in machine space (tray at y 0.46)
        const y0 = p.position.y, z0 = p.position.z, rx = p.rotation.x;
        await tween(320, k => { p.position.z = z0 + ease(k) * 0.065; p.rotation.x = rx + ease(k) * 0.35; });
        const fall = y0 - trayY;
        await tween(Math.max(260, fall * 520), k => {
          p.position.y = y0 - fall * k * k;
          p.rotation.x = rx + 0.35 + k * 1.1;
        });
        root.remove(p);
        if (flap) {
          const fz = flap.position.z;
          tween(260, k => { flap.position.z = fz - Math.sin(k * Math.PI) * 0.012; });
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

  fit();
  return { setPacks, select, vend, dispose, refresh: fit };
}
