// CARDRAW 3D card vending machine (카드 자판기) for game.html.
// The model is assets/3d/chibi-vending.glb (the user's own model, made outside this repo). This module only shows it: the
// shelf data, prices, stock and buying stay in game.html (game_shop / game_open). The machine has 6 trays x 5 spiral lanes
// and no pack faces of its own, so the packs are planes built here and stood in the lanes. Each lane also gets a real
// <button> on top (keyboard and screen readers use those, not the canvas).
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const GLB = 'assets/3d/chibi-vending.glb?v=20261220a';
const ROWS = 6, COLS = 5;
const PACK_H = 0.118, PACK_Z = [-0.035, -0.135, -0.235];    // tray space: a lane runs from z -0.405 (back) to 0 (front)
const FLOOR_Y = 0.2;                                         // top of the collection floor behind the glass
const TARGET = new THREE.Vector3(0.05, 0.68, 0);
const VIEW = new THREE.Vector3(0.62, 0.26, 3.55).normalize();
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
  const gltf = await new GLTFLoader().loadAsync(GLB);
  const root = gltf.scene, group = new THREE.Group();
  group.add(root);
  scene.add(group);
  root.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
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

  function fit() {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const t = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const d = Math.max(0.685 * 1.2 / t, 0.6 * 1.16 / (t * camera.aspect));   // half height 0.685, half width 0.5 + the side panel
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

  fit();
  return { setPacks, select, vend, dispose, refresh: fit };
}
