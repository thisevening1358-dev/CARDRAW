// Card effects shared by the dex (index.html) and the wishlist (wishlist.html): what glows behind a card
// (auraHTML, then startSparks on each .bwr-glow) and the detail view's foil layers (FOIL_HTML).
window.CardFx = (() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  // Landscape prints (Weiss Schwarz climax cards and the like): the saved cards on the wishlist and my page carry only
  // an image path, so the frame learns its shape from the image itself. Each card image marks its frame, and the tile
  // or detail card around it, .is-wide when it is wider than tall (and unmarks it when a detail swaps to an upright one).
  document.addEventListener('load', e => {
    const img = e.target;
    if (img.tagName !== 'IMG') return;
    const frame = img.closest('.card, .dcard, .face, .sp-face, .thumb');
    if (!frame) return;
    const wide = img.naturalWidth > img.naturalHeight;
    frame.classList.toggle('is-wide', wide);
    frame.closest('.tile, .peek-card')?.classList.toggle('is-wide', wide);
  }, true);
  const HAKI_CARDS = {
    op13: new Set(['OP13-076 P1',                                      // Kamusari, Roger's and Oden's blades clashing
      'OP13-080 P2', 'OP13-083 P2', 'OP13-084 P2', 'OP13-089 P2', 'OP13-091 P2']),    // the Five Elders
    op17: new Set(['EB04-007 P2', 'OP12-056 P2', 'P-107 P1', 'OP14-108 P1', 'OP16-098 P2', 'ST32-002 P1']),    // SP
  };
  const HALO_CARDS = {
    op13: { 'OP09-004 P5': 'gold', 'OP09-004 P6': 'silver' },                                                          // Shanks
    op14: { 'OP09-051 P5': 'gold', 'OP09-051 P6': 'silver' },                                                          // Buggy
    op17: { 'OP13-028 P2': 'gold', 'ST27-005 P1': 'gold', 'ST31-004 P1': 'gold', 'P-084 P1': 'gold' },         // Shanks, Blackbeard, Luffy, Buggy
    bt11: { 'EX1-073 P2': 'gold', 'BT2-032 P3': 'gold', 'ST10-06 P2': 'gold' },                                // the gold prints: Machinedramon, UlforceVeedramon, Mastemon
  };
  // the one-colour prints of the Digimon BT17 ACEs, each with sunlight of its own colour behind it: Gallantmon, ShineGreymon, Imperialdramon (sky blue to green), Omegamon
  const RAY_CARDS = { bt17: { 'BT17-018 P2': 'red', 'BT17-041 P2': 'gold', 'BT17-077 P2': 'sky', 'BT17-078 P2': 'foil' } };
  // what sits behind a card: gold for every MUR, black mist and lightning for Zekrom, white mist and embers for Reshiram,
  // ribbons of gold dust on black for the VSTAR Universe URs (set 506) only
  // plus a hidden mark on the English Van Gogh Pikachu (SVP 085), which bursts into brush strokes when tossed
  const auraHTML = c => (c.code === 'SVP 085' && c.set === 'promo' ? '<i class="vg-mark" hidden></i>' : '') + auraBase(c);
  const auraBase = c =>
    c.grade === 'MUR' ? '<span class="mur-glow" aria-hidden="true"></span>'
    // Korean Black Bolt / White Flare (797 / 796), and the English prints: Zekrom ex 172 and Reshiram ex 173 only (their
    // other BWR, Victini, gets its own: red mist and bright yellow sparks)
    : c.grade === 'BWR' && (c.set === '797' || (c.set === 'black-bolt' && c.code.startsWith('172/'))) ? '<span class="bwr-glow" aria-hidden="true"><canvas></canvas></span>'
    : c.grade === 'BWR' && (c.set === '796' || (c.set === 'white-flare' && c.code.startsWith('173/'))) ? '<span class="bwr-glow" data-fx="flare" aria-hidden="true"><canvas></canvas></span>'
    // ... and the Korean/Japanese Victini promo 202/SV-P (the BWR tournament prize) wears Victini's too
    : (c.grade === 'BWR' && ((c.set === 'black-bolt' && c.code.startsWith('171/')) || (c.set === 'white-flare' && c.code.startsWith('172/')))) || (c.set === 'promo' && c.code === '202/SV-P') ? '<span class="bwr-glow" data-fx="victini" aria-hidden="true"><canvas></canvas></span>'
    : c.grade === 'UR' && c.set === '506' ? '<span class="bwr-glow" data-fx="ur" aria-hidden="true"><canvas></canvas></span>'
    // Fusion Arts 119/100 Mew VMAX Blue Sky Stream 083/067 Rayquaza VMAX Skyscraping Perfect 083/067 Duraludon VMAX and the four Eevee Heroes VMAX special arts (089/091/093/095): red Gigantamax clouds
    : (c.set === '392' && c.code === '119/100') || (c.set === '379' && c.code === '083/067') || (c.set === '380' && c.code === '083/067') || (c.set === '376' && ['089/069','091/069','093/069','095/069'].includes(c.code)) ? '<span class="bwr-glow" data-fx="crimson" aria-hidden="true"><canvas></canvas></span>'
    // One Piece EB04-061 P3 (Luffy, op17): pale sky-blue auspicious clouds with gold line work round the card
    : c.set === 'op17' && c.code === 'EB04-061 P3' ? '<span class="bwr-glow" data-fx="sky" aria-hidden="true"><canvas></canvas></span>'
    // ... and OP17-118 P2 (Rocks D. Xebec) the same clouds in black with gold line work
    : c.set === 'op17' && c.code === 'OP17-118 P2' ? '<span class="bwr-glow" data-fx="ink" aria-hidden="true"><canvas></canvas></span>'
    // One Piece: a quiet gold or silver halo, narrow in a list and wider in the detail view
    : RAY_CARDS[c.set]?.[c.code] ? `<span class="bwr-glow" data-fx="rays" data-tone="${RAY_CARDS[c.set][c.code]}" aria-hidden="true"><canvas></canvas></span>`
    // Apocalymon, Omegamon, Veedramon: the printed grid and binary round the card, in lists (the detail view has its own, bitsFor)
    : BITS_CARDS[c.set]?.includes(c.code) ? `<span class="bwr-glow" data-fx="bits" data-bits="${c.code}" aria-hidden="true"><canvas></canvas></span>`
    // the Digimon burst modes: their digisoul, in lists (the detail view has its own, digiFor)
    : DIGI_CARDS[c.set]?.includes(c.code) ? `<span class="bwr-glow" data-fx="soul" data-soul="${c.code}" aria-hidden="true"><canvas></canvas></span>`
    : HALO_CARDS[c.set]?.[c.code] ? `<span class="bwr-glow" data-fx="halo" data-tone="${HALO_CARDS[c.set][c.code]}" aria-hidden="true"><canvas></canvas></span>`
    // One Piece: conqueror's haki (HAKI_CARDS), black lightning edged in red round the rim
    : HAKI_CARDS[c.set]?.has(c.code) ? '<span class="bwr-glow" data-fx="haki" aria-hidden="true"><canvas></canvas></span>' : '';

  /* --- Mist with lightning (Zekrom) or embers (Reshiram, and Victini in red and yellow); gold-dust ribbons (UR) ---
     One canvas, 1.5x the card, behind it. Soft lumpy smoke puffs are born along the card's edge, swell,
     drift outward and fade, so the halo billows and has no boundary. Drawn back to front:
     back smoke, faint blue glow at each bolt, the bolts, then a thinner front smoke that veils them.
     Stops itself when its card leaves the page, and sleeps while off screen. */
  const R = (a, b) => a + Math.random() * (b - a);
  // the auspicious clouds' body colours (gold line work on both): fill, then a soft light-to-edge wash over each lobe.
  // sky: Luffy's pale blue watercolour. ink: Xebec's flat black lacquer, barely lifted at the centre
  const CLOUD_COL = {
    sky: { fill: '#aedcf0', c0: 'rgba(238,250,255,.75)', c1: 'rgba(190,230,247,.15)', c2: 'rgba(118,186,224,.5)' },
    ink: { fill: '#141416', c0: 'rgba(38,36,35,.3)', c1: 'rgba(20,20,22,0)', c2: 'rgba(0,0,0,.18)' },
  };
  const fogCache = {};
  const fogSet = rgb => fogCache[rgb] || (fogCache[rgb] = makeFogSprites(rgb));
  function makeFogSprites(rgb) {
    return [0, 1, 2, 3].map(() => {
      const s = 128, c = document.createElement('canvas');
      c.width = c.height = s;
      const g = c.getContext('2d');
      for (let i = 0; i < 11; i++) {          // overlapping soft blobs make one lumpy puff
        const x = s / 2 + R(-27, 27), y = s / 2 + R(-27, 27), r = R(16, 38);
        const grad = g.createRadialGradient(x, y, 0, x, y, r);
        grad.addColorStop(0, `rgba(${rgb},.5)`);
        grad.addColorStop(1, `rgba(${rgb},0)`);
        g.fillStyle = grad;
        g.fillRect(0, 0, s, s);
      }
      g.globalCompositeOperation = 'destination-in';  // guarantees nothing reaches the sprite's own edge
      const fall = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      fall.addColorStop(0, 'rgba(0,0,0,1)');
      fall.addColorStop(0.55, 'rgba(0,0,0,.7)');
      fall.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = fall;
      g.fillRect(0, 0, s, s);
      return c;
    });
  }
  // the crimson fade mask, grain and texture depend only on size, so every card of one size shares them
  const CRIMSON_LAYERS = new Map();
  /* the card's rim, for the effects that live on it (halo, haki) */
  // the gap between the cards of the list this one is in
  const listGap = box => { const list = box.closest('.tile')?.parentElement; return (list && parseFloat(getComputedStyle(list).columnGap)) || Infinity; };
  const cardRadius = (box, cw) => {
    const face = box.parentElement?.querySelector('.dcard, .face'), rs = face ? getComputedStyle(face).borderTopLeftRadius : '';
    return Math.min(cw * .12, (parseFloat(rs) || 0) * (rs.includes('%') ? cw / 100 : 1) || cw * .045);
  };
  // a point off the edge at u (in turns, clockwise from the top left), with its outward normal. The card is centred in
  // w x h; geo: its corner radius r, half its straight sides hx / hy, the length arc a corner counts for, and the total per
  const edgeAt = (w, h, { r, hx, hy, arc, per }, u, off) => {
    let s = (u - Math.floor(u)) * per;
    const out = (x, y, nx, ny) => ({ x: w / 2 + x + nx * (r + off), y: h / 2 + y + ny * (r + off), nx, ny });
    const turn = (x, y, a0) => { const n = a0 + s / arc * Math.PI / 2; return out(x, y, Math.cos(n), Math.sin(n)); };
    if (s < 2 * hx) return out(s - hx, -hy, 0, -1); s -= 2 * hx;
    if (s < arc) return turn(hx, -hy, -Math.PI / 2); s -= arc;
    if (s < 2 * hy) return out(hx, s - hy, 1, 0); s -= 2 * hy;
    if (s < arc) return turn(hx, hy, 0); s -= arc;
    if (s < 2 * hx) return out(hx - s, hy, 0, 1); s -= 2 * hx;
    if (s < arc) return turn(-hx, hy, Math.PI / 2); s -= arc;
    if (s < 2 * hy) return out(-hx, hy - s, -1, 0); s -= 2 * hy;
    return turn(-hx, -hy, Math.PI);
  };

  /* halo (HALO_CARDS, gold or silver): light standing behind the card. Every pixel round the card knows how far it is from the card's
     edge and where along the edge it belongs; the light falls off with the distance, and how far it gets differs along
     the edge and shifts slowly. Over that: fine rays straight out of the edge, one brighter stretch that wanders round
     the card in about 20 s, a thin lit rim, and gold dust lifting off it. Nothing is ever drawn further out than
     HALO_REACH, which in a list is narrower than the gap between cards. */
  const HALO_REACH = { list: .074, peek: .2 };                 // of the card's width
  // at: the colour at the card's edge; out: what it gains on the way out; hot: what the rim and the rays add. Silver is a
  // brushed grey with near-white rays and rim (ray, rim: how much they add): an even grey would read as a shadow on this pale page
  const HALO_TONE = {
    gold: { at: [236, 160, 26], out: [16, 38, 62], hot: [14, 48, 84], glow: 1, ray: 1, rim: .55, halo: '#f0a51e', dust: '#dc9a1c', glint: ['rgba(255,214,110,.6)', 'rgba(255,190,60,0)'] },
    silver: { at: [136, 144, 162], out: [66, 64, 58], hot: [122, 114, 98], glow: 1.15, ray: 1.4, rim: .9, halo: '#f4f7ff', dust: '#8b93a5', glint: ['rgba(232,240,255,.8)', 'rgba(190,206,236,0)'] },
  };
  function startHalo(box) {
    const tone = HALO_TONE[box.dataset.tone] || HALO_TONE.gold, [r0, g0, b0] = tone.at, [r1, g1, b1] = tone.out, [r2, g2, b2] = tone.hot;
    const cvs = box.querySelector('canvas'), ctx = cvs.getContext('2d'), peek = !!box.closest('.peek-card');
    // in a list the gap between cards caps it: on a wide phone the cards grow and the gap does not
    let gap = Infinity;
    const N = 2048, TAU = Math.PI * 2, reachOf = cw => (peek ? cw * HALO_REACH.peek : Math.min(cw * HALO_REACH.list, gap * .85));
    // noise round the edge: cells random values on a closed loop, read smoothly at u (in turns)
    const loopNoise = cells => {
      const v = Array.from({ length: cells }, Math.random);
      return u => { const x = (u - Math.floor(u)) * cells, i = Math.floor(x), f = x - i, k = f * f * (3 - 2 * f); return v[i % cells] * (1 - k) + v[(i + 1) % cells] * k; };
    };
    const swell = loopNoise(9), swell2 = loopNoise(14), rayA = loopNoise(peek ? 310 : 120), rayB = loopNoise(peek ? 187 : 77);
    const soft = new Float32Array(257), thin = new Float32Array(257);              // falloffs: the glow, the rays
    for (let i = 0; i <= 256; i++) { const x = i / 256; soft[i] = (1 - x) ** 1.9; thin[i] = (1 - x) ** 1.2 * Math.min(1, .2 + x * 4); }
    const len = new Float32Array(N), ray = new Float32Array(N), lit = new Float32Array(N);
    let w = 0, h = 0, raf = 0, last = 0, buf = null, bctx = null, img = null, px = null, dist = null, at = null, grain = null, dust = [], glints = [], geo = null;
    const build = () => {
      gap = peek ? Infinity : listGap(box);
      const W = Math.ceil(w), H = Math.ceil(h), cw = w * 2 / 3, ch = h * 2 / 3, reach = reachOf(cw);
      const r = cardRadius(box, cw);
      const hx = cw / 2 - r, hy = ch / 2 - r, arc = (r + reach * .6) * Math.PI / 2, per = 4 * (hx + hy) + 4 * arc;
      geo = { r, hx, hy, arc, per };
      buf = document.createElement('canvas'); buf.width = W; buf.height = H; bctx = buf.getContext('2d'); img = bctx.createImageData(W, H);
      const P = [], D = [], A = [];
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const X = x + .5 - w / 2, Y = y + .5 - h / 2, qx = Math.abs(X) - hx, qy = Math.abs(Y) - hy;
        const d = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
        if (d > reach || d < -cw * .12) continue;               // a little goes under the card, for when it lifts or tilts
        // where along the edge: clockwise from the top left, the corners counted as the arcs the rays fan out over
        let s;
        if (qx > 0 && qy > 0) {
          const a = Math.atan2(qy, qx) / (Math.PI / 2);          // 0 beside the card, 1 above or below it
          s = Y < 0 ? (X > 0 ? 2 * hx + (1 - a) * arc : 4 * hx + 4 * hy + 3 * arc + a * arc) : (X > 0 ? 2 * hx + arc + 2 * hy + a * arc : 4 * hx + 2 * hy + 2 * arc + (1 - a) * arc);
        } else if (qy > qx) s = Y < 0 ? X + hx : 2 * hx + 2 * hy + 2 * arc + hx - X;
        else s = X > 0 ? 2 * hx + arc + Y + hy : 4 * hx + 2 * hy + 3 * arc + hy - Y;
        P.push(y * W + x); D.push(Math.max(0, d)); A.push(Math.max(0, Math.min(N - 1, Math.floor(s / per * N))));
      }
      px = Int32Array.from(P); dist = Float32Array.from(D); at = Uint16Array.from(A);
      grain = Float32Array.from(P, () => (Math.random() - .5) * 5);                // hides banding in the long fade
      dust = Array.from({ length: peek ? 34 : 12 }, () => newDust(true)); glints = [];
    };
    const edge = (u, off) => edgeAt(w, h, geo, u, off);
    const newDust = aged => { const life = R(3.2, 6.5); return { u: Math.random(), du: R(-.004, .004), go: R(.45, .86), life, age: aged ? Math.random() * life : 0, s: R(.45, 1.05), f: R(1.6, 3.8), p: R(0, TAU) }; };
    const wander = t => t / 21;                                    // where the brighter stretch is
    const draw = (t, dt) => {
      const cw = w * 2 / 3, reach = reachOf(cw), breath = .94 + .06 * Math.sin(t * .9), data = img.data;
      for (let i = 0; i < N; i++) {
        const u = i / N, near = .5 + .5 * Math.cos((u - wander(t)) * TAU), sw = swell(u + t * .006) * .6 + swell2(u - t * .009) * .4;
        len[i] = reach * Math.min(1, (.7 + .32 * sw + .12 * near * near) * breath);
        const a = rayA(u + t * .0016), b = rayB(u - t * .0022);
        ray[i] = Math.min(1, (a * b) ** 1.5 * 2.6);
        lit[i] = (.74 + .18 * sw + .24 * near ** 3) * breath;
      }
      const kGlow = (peek ? 118 : 132) * tone.glow, kRay = (peek ? 64 : 66) * tone.ray, rim = Math.max(1.1, cw * .0055), kRim = (peek ? 70 : 60) * (tone.rim / .55);
      for (let j = 0; j < px.length; j++) {
        const i = at[j], d = dist[j], o = px[j] * 4, x = d / len[i];
        if (x >= 1) { data[o + 3] = 0; continue; }
        const q = x * 256 | 0, e = d < rim * 3 ? Math.exp(-d / rim) : 0;
        const al = (soft[q] * kGlow + thin[q] * ray[i] * kRay + e * kRim) * lit[i];
        // deep colour at the card, lighter and paler further out; the rim and the rays burn hotter
        const hot = Math.min(1, e * tone.rim + ray[i] * thin[q] * .5 * tone.ray);
        data[o] = r0 + r1 * x + r2 * hot; data[o + 1] = g0 + g1 * x + g2 * hot; data[o + 2] = b0 + b1 * x + b2 * hot;
        data[o + 3] = al > 3 ? al + grain[j] : al;
      }
      bctx.putImageData(img, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(buf, 0, 0);
      const k = Math.max(.75, Math.min(1.5, cw / 260));
      for (let i = 0; i < dust.length; i++) {
        let g = dust[i]; g.age += dt;
        if (g.age >= g.life) g = dust[i] = newDust(false);
        const a = g.age / g.life, e = 1 - (1 - a) ** 1.8, p = edge(g.u + g.du * g.age, reach * g.go * e);
        const al = Math.sin(Math.PI * a) ** .8 * (.55 + .45 * Math.sin(t * g.f + g.p)), s = g.s * k;
        ctx.globalAlpha = al * .14; ctx.fillStyle = tone.halo; ctx.beginPath(); ctx.arc(p.x, p.y, s * 2.4, 0, TAU); ctx.fill();
        ctx.globalAlpha = al * .85; ctx.fillStyle = tone.dust; ctx.beginPath(); ctx.arc(p.x, p.y, s * .8, 0, TAU); ctx.fill();
      }
      // detail view only: now and then the rim catches a glint, mostly in the brighter stretch
      if (peek && dt && glints.length < 2 && Math.random() < dt * .55) glints.push({ u: wander(t) + R(-.2, .2), age: 0, life: R(.9, 1.4), L: R(.022, .04) * cw });
      for (const g of glints) {
        g.age += dt;
        const a = Math.sin(Math.PI * Math.min(1, g.age / g.life)) ** 1.5, p = edge(g.u, 1.5), L = g.L * (.5 + .5 * a), b = L * .07;
        const halo = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, L * .8);
        halo.addColorStop(0, tone.glint[0]); halo.addColorStop(1, tone.glint[1]);
        ctx.globalAlpha = a; ctx.fillStyle = halo; ctx.fillRect(p.x - L, p.y - L, L * 2, L * 2);
        ctx.fillStyle = '#fffaf0'; ctx.beginPath();
        for (let i = 0; i < 8; i++) { const r = i % 2 ? b : i % 4 ? L * .62 : L, n = i * Math.PI / 4; ctx.lineTo(p.x + Math.sin(n) * r, p.y - Math.cos(n) * r); }
        ctx.closePath(); ctx.fill();
      }
      glints = glints.filter(g => g.age < g.life);
      ctx.globalAlpha = 1;
    };
    const fit = () => {
      const cw = cvs.clientWidth, ch = cvs.clientHeight;
      if (!cw || !ch) return false;
      const d = Math.min(window.devicePixelRatio || 1, 2), pw = Math.round(cw * d), ph = Math.round(ch * d);
      if (cvs.width !== pw || cvs.height !== ph) { cvs.width = pw; cvs.height = ph; }
      ctx.setTransform(d, 0, 0, d, 0, 0);
      if (cw !== w || ch !== h) { w = cw; h = ch; build(); }
      return true;
    };
    const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
    const loop = now => {
      if (!cvs.isConnected) { stop(); io.disconnect(); return; }
      raf = requestAnimationFrame(loop);
      if (now - last < 1000 / 31) return;                          // slow light: 30 frames a second are plenty
      const dt = Math.min(.12, (now - last) / 1000); last = now;
      if (fit()) draw(now / 1000, dt);
    };
    const io = new IntersectionObserver(([e]) => {
      if (reduce) { if (e.isIntersecting && fit()) draw(4, 0); return; }
      if (e.isIntersecting) { if (!raf) raf = requestAnimationFrame(loop); } else stop();
    });
    io.observe(box);
  }

  /* rays (RAY_CARDS): sunlight coming out from behind the middle of the card. Nothing has an edge: every beam starts at that
     middle and is first seen where it passes the card, broad beams with finer ones in them, each reaching its own length and
     thinning out to nothing. They swell and fade slowly, and a faint unevenness travels outwards along them, so the light
     flows. It is nearest, and strongest, at the middles of the sides. The light stands still behind the card while the card
     lifts or tilts; in the detail view its source slides a little the other way. In a list all of it ends short of
     the next card. Every card is drawn by one shared WebGL context and copied to its own canvas. */
  const RAY_REACH = { list: .1, peek: .38 }, RAY_ROOM = { list: 1.5, peek: 1.8 };      // of the card's width; how much larger than the card the canvas is (card-fx.css)
  // near: the light where it leaves the card; far: what it deepens to; a: how strong. Two colours run from the left side to the
  // right one, as on the print. foil: silver white with the pale rainbow of the print's foil in it, since white alone would
  // be lost on this pale page
  const RAY_TONE = {
    red: { near: [[252, 104, 92]], far: [[228, 38, 54]], a: .8 },
    gold: { near: [[255, 218, 96]], far: [[243, 170, 22]], a: .95 },
    sky: { near: [[204, 240, 255], [174, 238, 204]], far: [[158, 216, 246], [104, 208, 158]], a: .84 },
    foil: { near: [[255, 255, 255]], far: [[150, 160, 186]], a: 1.1, foil: 1 },
  };
  let raysGL = null;
  const raysStart = () => {
    const cv = document.createElement('canvas'), gl = cv.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
    if (!gl) return { cv, gl: null };
    const prog = gl.createProgram(), add = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s); };
    add(gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }');
    add(gl.FRAGMENT_SHADER, `precision highp float;
      uniform vec2 uS, uC, uLean; uniform float uD, uR, uReach, uA, uFoil, uT; uniform vec3 uB0, uB1, uE0, uE1;
      float hash(vec2 p) { p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 43.7); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + 1.), f.x), f.y); }
      void main() {
        vec2 p = gl_FragCoord.xy / uD - uS * .5; p.y = -p.y;                       // from the middle of the card, y down
        vec2 all = uC + uR, q = abs(p) - uC; float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - uR;
        if (d > uReach || d < -uC.x * .3) { gl_FragColor = vec4(0.); return; }     // a little goes under the card, for when it tilts
        d = max(d, 0.);
        vec2 from = p + uLean * all * .3; float far = length(from), z = d / uReach; vec2 at = from / far;
        // beams: noise read along a circle, so it is the same all the way out from the middle
        float broad = noise(at * 2.3 + vec2(uT * .05, 7.)), mid = noise(at * 5.2 + vec2(31., -uT * .07)), fine = noise(at * 12. + vec2(uT * .09, 61.));
        float beam = smoothstep(.2, .84, broad * .5 + mid * .38 + fine * .12), thin = smoothstep(.4, .95, fine * .5 + mid * .5);
        float len = .68 + .32 * beam, x = clamp(z / len, 0., 1.);
        float flow = .86 + .28 * noise(vec2(d / uReach * 2.6 - uT * .22, broad * 5. + mid * 3.));
        // nearer the middle of the card, more light: the middles of the sides over the corners
        float sun = mix(1.12, .74, smoothstep(all.x * .95, length(all), far)) * (.95 + .05 * sin(uT * .7));
        float soft = pow(1. - z, 3.6) * .44, ray = pow(1. - x, 2.3) * (.14 + .66 * beam + .16 * thin);
        float al = clamp((soft + ray * flow) * sun * uA, 0., .94);
        float m = smoothstep(-.62, .62, from.x / all.x + .1 * sin(uT * .3 + p.y * .008));
        vec3 near = mix(uB0, uB1, m), deep = mix(uE0, uE1, m), col = mix(near, deep, smoothstep(0., .42, z) * .75 + .2 * beam);
        if (uFoil > .5) {                                                          // silver, then the pale colours of the foil fanned out along the beams
          float h = atan(at.y, at.x) / 6.28318 * 2. + z * .55 + mid * .28 + uT * .018;
          vec3 hue = .5 + .5 * cos(6.28318 * (h + vec3(0., .36, .68)));
          col = mix(mix(vec3(.985, .99, 1.), uE0, smoothstep(.02, .5, z) * .62), vec3(.7) + .3 * hue, .2 + .26 * smoothstep(0., .3, z));
          col = mix(col, vec3(1.), thin * .5 * (1. - z));
        }
        gl_FragColor = vec4(max(col * al + (hash(gl_FragCoord.xy) - .5) / 200. * al, 0.), al);
      }`);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.warn('sun rays:', gl.getProgramInfoLog(prog)); return { cv, gl: null }; }
    gl.useProgram(prog); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(prog, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(prog, 'a'), 2, gl.FLOAT, false, 0, 0);
    const U = {}; for (const n of ['uS', 'uC', 'uLean', 'uA', 'uFoil', 'uD', 'uR', 'uReach', 'uT', 'uB0', 'uB1', 'uE0', 'uE1']) U[n] = gl.getUniformLocation(prog, n);
    cv.addEventListener('webglcontextlost', () => { raysGL = null; });            // the next frame starts a new one
    return { cv, gl, U };
  };
  function startRays(box) {
    const tone = RAY_TONE[box.dataset.tone], cvs = box.querySelector('canvas'), ctx = cvs.getContext('2d'), holder = box.closest('.peek-card'), peek = !!holder, room = RAY_ROOM[peek ? 'peek' : 'list'];
    const unit = c => c.map(v => v / 255), near = tone.near.map(unit), far = tone.far.map(unit);
    let w = 0, h = 0, D = 1, cw = 0, r = 0, reach = 0, raf = 0, last = 0, lean = [0, 0];
    const draw = t => {
      const o = raysGL || (raysGL = raysStart()), { cv, gl, U } = o, W = cvs.width, H = cvs.height, ch = h / room;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, W, H);
      if (!gl) {                                                                    // no WebGL: the light without its beams, still
        ctx.setTransform(D, 0, 0, D, 0, 0); const g = ctx.createLinearGradient((w - cw) / 2, 0, (w + cw) / 2, 0); tone.far.forEach((c, i) => g.addColorStop(i, `rgb(${c.join(' ')} / .5)`));
        ctx.filter = `blur(${(reach * .3).toFixed(1)}px)`; ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect((w - cw) / 2, (h - ch) / 2, cw, ch, r); ctx.fill(); ctx.filter = 'none'; return;
      }
      if (cv.width < W || cv.height < H) { cv.width = Math.max(cv.width, W); cv.height = Math.max(cv.height, H); }
      gl.viewport(0, 0, W, H);
      if (peek) { const st = holder.style, to = n => (parseFloat(st.getPropertyValue(n)) || 50) / 50 - 1; lean = [lean[0] + (to('--lx') - lean[0]) * .12, lean[1] + (to('--ly') - lean[1]) * .12]; }
      gl.uniform2f(U.uS, w, h); gl.uniform2f(U.uC, cw / 2 - r, ch / 2 - r); gl.uniform2f(U.uLean, ...lean); gl.uniform1f(U.uA, tone.a); gl.uniform1f(U.uFoil, tone.foil || 0);
      gl.uniform1f(U.uD, D); gl.uniform1f(U.uR, r); gl.uniform1f(U.uReach, reach); gl.uniform1f(U.uT, t % 3600);
      gl.uniform3f(U.uB0, ...near[0]); gl.uniform3f(U.uB1, ...(near[1] || near[0])); gl.uniform3f(U.uE0, ...far[0]); gl.uniform3f(U.uE1, ...(far[1] || far[0]));
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      ctx.drawImage(cv, 0, cv.height - H, W, H, 0, 0, W, H);
    };
    const fit = () => {
      const a = cvs.clientWidth, b = cvs.clientHeight; if (!a || !b) return false;
      D = Math.min(window.devicePixelRatio || 1, 2); const W = Math.round(a * D), H = Math.round(b * D);
      if (cvs.width !== W || cvs.height !== H || a !== w || b !== h) {
        cvs.width = W; cvs.height = H; w = a; h = b; cw = w / room; r = cardRadius(box, cw);
        reach = peek ? cw * RAY_REACH.peek : Math.min(cw * RAY_REACH.list, listGap(box) * .85);
      }
      return true;
    };
    const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
    const loop = now => {
      if (!cvs.isConnected) { stop(); io.disconnect(); return; }
      raf = requestAnimationFrame(loop);
      if (now - last < 1000 / 31) return;                          // slow light, as in the halo
      last = now; if (fit()) draw(now / 1000);
    };
    const io = new IntersectionObserver(([e]) => {
      if (reduce) { if (e.isIntersecting && fit()) draw(4); return; }
      if (e.isIntersecting) { if (!raf) raf = requestAnimationFrame(loop); } else stop();
    });
    io.observe(box);
  }

  /* soul (DIGI_CARDS, lists only): the digisoul of the burst modes' detail view (digiFor) made small, in the same colours and
     without the words: hollow squares crowded into a shape that licks up round the card like a flame, a soft light behind
     them, loose ones living and dying along its edge. All of it ends before the next card, and over the name below. */
  function startSoul(box) {
    if (box.closest('.peek-card')) return;                        // there digiFor draws it
    const cvs = box.querySelector('canvas'), ctx = cvs.getContext('2d'), SOUL = DIGI_SOULS[box.dataset.soul], TAU = Math.PI * 2, rnd = Math.random;
    const SIZES = [1.6, 2.2, 3, 3.8, 5], EDGE = 132, cv = (a, b) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(a)); c.height = Math.max(1, Math.ceil(b)); return [c, c.getContext('2d')]; };
    let w = 0, h = 0, D = 1, raf = 0, last = 0, C, lim, max, k, rim, sheet, cell, sheets, crowd, kz, mask, mz, haze, hz, bits;
    const pick = (a, steps) => { const z = rnd(); let i = 0; while (i < steps.length && z > steps[i]) i++; return a + i; };
    const put = (p, any) => {
      do { p.x = C.l - lim.s * 1.2 + rnd() * (C.r - C.l + lim.s * 2.4); p.y = C.t - lim.t * 1.2 + rnd() * (C.b - C.t + lim.t * 1.2 + lim.b * 1.2); } while (p.x > C.l + 3 && p.x < C.r - 3 && p.y > C.t + 3 && p.y < C.b - 3);
      p.s = pick(0, [.2, .52, .82, .96]); p.c = pick(0, [.5, .78]); p.v = 7 + rnd() * 15; p.ph = rnd() * TAU; p.end = 1.3 + rnd() * 2; p.life = any ? rnd() * p.end : 0; p.far = rnd() < .2 ? 1.18 : 1.04; return p;
    };
    const build = () => {
      const cw = w * 2 / 3, ch = h * 2 / 3, r = cardRadius(box, cw), gap = listGap(box), hx = cw / 2 - r, hy = ch / 2 - r, arc = r * Math.PI / 2;
      C = { l: w / 6, r: w / 6 + cw, t: h / 6, b: h / 6 + ch }; k = 560 / ch;                                     // the detail card is about 560 tall: the tongues keep its proportions
      lim = { s: Math.min(cw * .085, gap * .68), b: Math.min(cw * .045, 8) }; lim.t = lim.s * 1.3; max = Math.min(cw * .11, gap * .92);
      const geo = { r, hx, hy, arc, per: 4 * (hx + hy) + 4 * arc }; rim = Array.from({ length: EDGE }, (_, i) => edgeAt(w, h, geo, i / EDGE, 0));
      cell = Math.round(8 * D); let x; [sheet, x] = cv(cell * SIZES.length, cell * 3);
      SOUL.slice(0, 3).forEach((p, j) => SIZES.forEach((s, i) => { const z = Math.max(2, Math.round(s * D)), l = i * cell + 1, t = j * cell + 1; x.fillStyle = p; x.fillRect(l, t, z, z); if (z > 3) { const q = z > 7 ? 2 : 1; x.clearRect(l + q, t + q, z - q * 2, z - q * 2); x.globalAlpha = .18; x.fillRect(l + q, t + q, z - q * 2, z - q * 2); x.globalAlpha = 1; } }));
      [crowd, kz] = cv(w * D, h * D); [haze, hz] = cv(w / 2, h / 2); [mask, mz] = cv(w / 2, h / 2);
      // sheets of squares that repeat both ways, thick in places and thin in others
      const T = Math.round(112 * D), m = 25; sheets = [0, 1, 2].map(j => {
        const [c, q] = cv(T, T); for (let y = 0; y < m; y++) for (let i = 0; i < m; i++) {
          const n = .5 + .25 * Math.sin(i / m * TAU * 2 + j * 2 + Math.sin(y / m * TAU) * 2) + .25 * Math.sin(y / m * TAU * 2 + j * 4 + Math.sin(i / m * TAU) * 2); if (rnd() > .34 + n * .5) continue;
          const s = pick(0, [.2, .55, .86, .98]), a = pick(0, [.56, .8]), X = Math.round((i + rnd()) / m * T), Y = Math.round((y + rnd()) / m * T); for (const u of [0, -T]) for (const v of [0, -T]) if (X + u + cell > 0 && Y + v + cell > 0) q.drawImage(sheet, s * cell, a * cell, cell, cell, X + u, Y + v, cell, cell);
        }
        return kz.createPattern(c, 'repeat');
      });
      bits = Array.from({ length: Math.min(260, (cw + ch) * 2 * lim.s / 80 | 0) }, () => put({}, 1));
    };
    // how far it reaches from the card at a spot: tongues that travel upwards, as in digiFor
    const reach = (x, y, nx, ny, t) => { const m = Math.abs(nx) * lim.s + Math.abs(ny) * (ny < 0 ? lim.t : lim.b), p = (ny < -.5 ? x * .034 : y * .024 + x * .006) * k; return m * (.6 + .22 * Math.sin(p + t * 2.1 + nx * 1.7) + .12 * Math.sin(p * 2.3 + t * 3.3 + 1) + .06 * Math.sin(p * 4.9 + t * 4.7)); };
    const draw = (t, dt) => {
      const W = cvs.width, H = cvs.height;
      for (const z of [hz, mz]) { z.setTransform(1, 0, 0, 1, 0, 0); z.clearRect(0, 0, haze.width, haze.height); z.setTransform(.5, 0, 0, .5, 0, 0); }
      const ring = (z, add) => { z.beginPath(); rim.forEach(p => { const d = Math.max(0, reach(p.x, p.y, p.nx, p.ny, t) + add); z.lineTo(p.x + p.nx * d, p.y + p.ny * d); }); z.closePath(); z.fill(); };
      hz.shadowColor = SOUL[4]; hz.shadowBlur = lim.s * .32; hz.fillStyle = SOUL[3]; ring(hz, -lim.s * .22); mz.fillStyle = '#000'; ring(mz, 0);
      kz.globalCompositeOperation = 'source-over'; kz.clearRect(0, 0, W, H);
      sheets.forEach((s, j) => { s.setTransform(new DOMMatrix([1, 0, 0, 1, Math.round((j * 37 + Math.sin(t * (.9 + j * .3) + j * 2) * 2.5) * D), Math.round(-t * [7, 12, 18][j] * D)])); kz.fillStyle = s; kz.globalAlpha = .78 + .22 * Math.sin(t * (2.6 + j) + j * 2.1); kz.fillRect(0, 0, W, H); });
      kz.globalCompositeOperation = 'destination-in'; kz.globalAlpha = 1; kz.drawImage(mask, 0, 0, W, H);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, W, H); ctx.save();
      ctx.beginPath(); ctx.rect((C.l - max) * D, 0, (C.r - C.l + max * 2) * D, H); ctx.clip();                     // never into the next card
      ctx.imageSmoothingQuality = 'high'; ctx.globalAlpha = .72 + .06 * Math.sin(t * 2.1); ctx.drawImage(haze, 0, 0, W, H);
      ctx.globalAlpha = .95; ctx.drawImage(crowd, 0, 0);
      for (const p of bits) {
        p.life += dt; p.y -= p.v * dt; if (p.life > p.end || (p.x > C.l + 3 && p.x < C.r - 3 && p.y > C.t + 3 && p.y < C.b - 3)) put(p);
        const X = p.x + Math.sin(p.y * .06 + t * 2.2 + p.ph) * 1.8, dx = X < C.l ? X - C.l : X > C.r ? X - C.r : 0, dy = p.y < C.t ? p.y - C.t : p.y > C.b ? p.y - C.b : 0, d = Math.hypot(dx, dy) || 1, over = reach(X, p.y, dx / d, dy / d, t) * p.far + 1 - d; if (over <= 0) continue;
        const a = Math.min(1, over / 3) * Math.min(1, p.life * 5, (p.end - p.life) * 4) * (.72 + .28 * Math.sin(t * 7 + p.ph * 9)); if (a <= .03) continue;
        ctx.globalAlpha = a; ctx.drawImage(sheet, p.s * cell, p.c * cell, cell, cell, Math.round(X * D), Math.round(p.y * D), cell, cell);
      }
      ctx.restore();
    };
    const fit = () => {
      const a = cvs.clientWidth, b = cvs.clientHeight; if (!a || !b) return false;
      const d = Math.min(window.devicePixelRatio || 1, 2), W = Math.round(a * d), H = Math.round(b * d);
      if (cvs.width !== W || cvs.height !== H || a !== w || b !== h) { cvs.width = W; cvs.height = H; D = d; w = a; h = b; build(); }
      return true;
    };
    const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
    const loop = now => {
      if (!cvs.isConnected) { stop(); io.disconnect(); return; }
      raf = requestAnimationFrame(loop);
      if (now - last < 1000 / 31) return;
      const dt = Math.min(.1, (now - last) / 1000); last = now; if (fit()) draw(now / 1000, dt);
    };
    const io = new IntersectionObserver(([e]) => {
      if (reduce) { if (e.isIntersecting && fit()) draw(3, 0); return; }
      if (e.isIntersecting) { if (!raf) raf = requestAnimationFrame(loop); } else stop();
    });
    io.observe(box);
  }

  /* bits (BITS_CARDS, lists only): the grid and binary of the detail view (bitsFor) in the narrow room round a small card:
     the printed grid goes on for a cell, with a column of digits down each side and a row along the top. All of it ends before
     the next card, and over the name below. */
  function startBits(box) {
    if (box.closest('.peek-card')) return;                        // there bitsFor draws it
    const cvs = box.querySelector('canvas'), ctx = cvs.getContext('2d'), rnd = Math.random, { x: GX, y: GY, step: GS, ink: INK, line: LINE, text: TEXT } = BITS_LOOK[box.dataset.bits], STEP = 62;
    let w = 0, h = 0, D = 1, raf = 0, last = 0, age = 0, waver = 0, read = 0, grid, sheet, cell, tracks = null, runs = [], font = false;
    // a run of digits inside one stretch of a track (a side of the card, or its top)
    const write = (span, at) => {
      const n = Math.min(span.n, 3 + rnd() * (span.n - 2) | 0), from = span.from + (rnd() * (span.n - n + 1) | 0), ink = rnd() < .5 ? 0 : 1;
      const list = Array.from({ length: n }, (_, i) => ({ b: +TEXT[(read + i) % TEXT.length], x: span.x + (from + i) * span.dx, y: span.y + (from + i) * span.dy, k: i, w: -1 })); read += n;
      return { span, ink, kind: span.kind, list, n, at, end: at + n * STEP + 8000 + rnd() * 14000 };
    };
    const build = () => {
      const cw = w * 2 / 3, ch = h * 2 / 3, l = w / 6, t = h / 6, r = l + cw, b = t + ch, s = cw * GS, gap = listGap(box), off = s - cw * GX, oy = t + ch * GY, up = s - ch * GY, side = Math.min(off + s + 1, gap * .94), head = up + s + 1, foot = Math.min(7, ch * .025);
      // the lines: those of the print, carried on to the left and up; the right side mirrors the left. They thin away outwards
      grid = document.createElement('canvas'); grid.width = cvs.width; grid.height = cvs.height; const g = grid.getContext('2d'), hair = Math.max(1, Math.round(D * .75)), px = v => Math.round(v * D); g.fillStyle = `rgb(${LINE} / .34)`;
      for (const x of [l - off, l - off - s, r + off, r + off + s]) if (x >= l - side && x <= r + side) g.fillRect(px(x), px(t - head), hair, px(ch + head + foot));
      for (let x = l + cw * GX; x < r; x += s) g.fillRect(px(x), px(t - head), hair, px(head + 4));
      for (let y = oy - s * 2; y < b + foot; y += s) if (y > t - head) g.fillRect(px(l - side), px(y), px(cw + side * 2), hair);
      g.globalCompositeOperation = 'destination-in'; const fade = (x0, y0, x1, y1, a, z) => { const q = g.createLinearGradient(x0 * D, y0 * D, x1 * D, y1 * D); q.addColorStop(0, 'rgb(0 0 0 / .12)'); q.addColorStop(a, '#000'); q.addColorStop(1 - z, '#000'); q.addColorStop(1, 'rgb(0 0 0 / .12)'); g.fillStyle = q; g.fillRect(0, 0, grid.width, grid.height); };
      fade(l - side, 0, r + side, 0, side / (cw + side * 2), side / (cw + side * 2)); fade(0, t - head, 0, b + foot, head / (ch + head + foot), .03);
      // the digits: one to a cell down the sides, two to a cell along the top
      cell = Math.ceil(s * 1.1 * D); sheet = document.createElement('canvas'); sheet.width = cell * 4; sheet.height = cell * 2; const q = sheet.getContext('2d'); q.textAlign = 'center'; const size = [Math.min(s * .78, (side - off) * 1.12), s * .68];
      size.forEach((z, i) => { q.font = `700 ${z * D}px CardrawBits, "Share Tech Mono", ui-monospace, Consolas, monospace`; const m = q.measureText('0'), rise = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2; INK.forEach((c, j) => { q.fillStyle = c; for (const v of [0, 1]) q.fillText(v, (j * 2 + v + .5) * cell, (i + .5) * cell + rise); }); });
      const mid = (off + side) / 2, rows = Math.floor((b - oy) / s), cols = Math.floor((r - l - cw * GX) / s) * 2; tracks = [];
      const cut = (n, parts, o) => { const len = Math.floor((n - parts + 1) / parts); for (let i = 0; i < parts; i++) tracks.push({ ...o, from: i * (len + 1), n: len }); };
      cut(rows, 2, { x: l - mid, y: oy + s / 2, dx: 0, dy: s, kind: 0 }); cut(rows, 2, { x: r + mid, y: oy + s / 2, dx: 0, dy: s, kind: 0 }); cut(cols, 3, { x: l + cw * GX + s / 4, y: oy - s * 1.5, dx: s / 2, dy: 0, kind: 1 });
      runs = tracks.map(o => write(o, reduce ? -9000 : age + 150 + rnd() * 1100));
    };
    const draw = () => {
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.clearRect(0, 0, cvs.width, cvs.height); ctx.drawImage(grid, 0, 0);
      for (const n of runs) for (const d of n.list) {
        const t = age - n.at - d.k * STEP, gone = age - n.end - d.k * 34; if (t <= 0 || gone > 180) continue;
        let b = d.b, a = .92 * Math.min(1, .35 + t / 190); if (t < 210) b = (t / 70 | 0) % 2 ? d.b : 1 - d.b; else if (d.w > 0) { const v = age - d.w; if (v < 330) { b = (v / 66 | 0) % 2 ? d.b : 1 - d.b; a *= .72; } else d.w = -1; }
        if (gone > 0) a *= 1 - gone / 180; ctx.globalAlpha = a; ctx.drawImage(sheet, (n.ink * 2 + b) * cell, n.kind * cell, cell, cell, Math.round(d.x * D - cell / 2), Math.round(d.y * D - cell / 2), cell, cell);
      }
    };
    const fit = () => {
      const a = cvs.clientWidth, b = cvs.clientHeight; if (!a || !b || !font) return false;
      const d = Math.min(window.devicePixelRatio || 1, 2), W = Math.round(a * d), H = Math.round(b * d);
      if (cvs.width !== W || cvs.height !== H || a !== w || b !== h) { cvs.width = W; cvs.height = H; D = d; w = a; h = b; build(); }
      return true;
    };
    const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; last = 0; };
    const loop = now => {
      if (!cvs.isConnected) { stop(); io.disconnect(); return; }
      raf = requestAnimationFrame(loop); if (now - last < 1000 / 31) return; age += last ? Math.min(100, now - last) : 0; last = now; if (!fit()) return;
      if (age > waver) { waver = age + 500 + rnd() * 900; const n = runs[rnd() * runs.length | 0], d = n.list[rnd() * n.n | 0]; if (age > n.at + n.n * STEP + 400 && age < n.end) d.w = age; }
      runs = runs.map(n => age > n.end + n.n * 34 + 200 ? write(n.span, age + 200 + rnd() * 900) : n); draw();
    };
    let seen = false; const io = new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (reduce) { if (seen && fit()) draw(); } else if (seen) { if (!raf) raf = requestAnimationFrame(loop); } else stop(); });
    bitsFont().then(() => { font = true; if (reduce && seen && fit()) draw(); }); io.observe(box);
  }

  /* haki (HAKI_CARDS): conqueror's haki as real lightning, in the card's colours: a thin black core in a red glow. A
     bolt is built the way lightning looks in photographs: a wandering line broken again and again at its midpoints, so it
     is crooked at every scale, forking forward into ever thinner branches, with bare red filaments off those. It races
     along the card's rim, in over the art and out again, flickers while it lives (about 12 times a second) and then
     starves, unevenly, until it breaks up. Every few seconds a surge sends several at once and the dark red haze behind
     them swells. The canvas lies over the card; all of it is held inside HAKI_REACH, in a list inside the gap. */
  const HAKI_REACH = { list: .074, peek: .16 };                // of the card's width
  function startHaki(box) {
    const cvs = box.querySelector('canvas'), ctx = cvs.getContext('2d'), peek = !!box.closest('.peek-card');
    let w = 0, h = 0, raf = 0, last = 0, geo = null, cw = 0, reach = 0, inner = 0, sway = 0, haze = null, bolts = [], next = 0, surgeAt = 0, surge = 0;
    const build = () => {
      cw = w * 2 / 3; const ch = h * 2 / 3, r = cardRadius(box, cw);
      reach = peek ? cw * HAKI_REACH.peek : Math.min(cw * HAKI_REACH.list, listGap(box) * .85);
      inner = Math.min(cw * .05, r * .9); sway = Math.min(reach * .62, cw * .05);
      const hx = cw / 2 - r, hy = ch / 2 - r, arc = r * Math.PI / 2;
      geo = { r, hx, hy, arc, per: 4 * (hx + hy) + 4 * arc };
      // the haze: near-black against the card, dark red further out, nothing over the card itself
      haze = document.createElement('canvas'); haze.width = Math.ceil(w); haze.height = Math.ceil(h);
      const g = haze.getContext('2d'), body = grow => { g.beginPath(); g.roundRect(w / 6 - grow, h / 6 - grow, cw + grow * 2, ch + grow * 2, r + grow); g.fill(); };
      g.filter = `blur(${(reach * .3).toFixed(1)}px)`; g.fillStyle = 'rgba(196,10,30,.6)'; body(reach * .22);
      g.filter = `blur(${(reach * .14).toFixed(1)}px)`; g.fillStyle = 'rgba(34,0,8,.62)'; body(reach * .06);
      g.filter = 'none'; g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; body(-.5);
      bolts = [];
    };
    // smooth noise along a line: a few random values, read at v (0..1)
    const wave = (n, a, b) => { const k = Array.from({ length: n + 1 }, () => R(a, b)); return v => { const x = Math.max(0, Math.min(.9999, v)) * n, i = Math.floor(x); return k[i] + (k[i + 1] - k[i]) * (x - i); }; };
    // break every stretch of a line at its middle, pushed aside by a share of its length, down to stretches of `fine` px.
    // Points are [along the rim, off it], both in px
    const crook = (line, fine) => {
      for (let go = true; go;) {
        go = false; const out = [line[0]];
        for (let i = 1; i < line.length; i++) {
          const [x0, y0] = line[i - 1], [x1, y1] = line[i], dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy);
          if (len > fine) { go = true; const at = R(.36, .64), k = R(.06, .25) * (Math.random() < .5 ? -1 : 1); out.push([x0 + dx * at - dy * k, y0 + dy * at + dx * k]); }
          out.push(line[i]);
        }
        line = out;
      }
      return line;
    };
    const fineness = () => Math.max(2.2, cw * .0095);
    // points to a drawable line: W its width at the root, tail the share of it left at the tip
    // the black never gets so thin that an ordinary (1x) screen blends it away into the red; what is thinner is a hair, all red
    const strand = (line, W, tail, from, kind) => {
      const least = kind === 'main' ? 2 : kind === 'fork' ? 1.1 : 0;
      const n = line.length - 1, thick = wave(Math.max(2, Math.round(n / 7)), .72, 1.15), frail = wave(Math.max(2, Math.round(n / 5)), .7, 2.3);
      return { from, main: kind === 'main', hair: kind === 'hair', pts: line.map(([x, off], i) => { const v = i / n; return { x, off, v, wd: Math.max(least * (kind === 'main' ? 1 : 1 - v), W * (1 - (1 - tail) * v) * thick(v)), frail: frail(v) }; }) };
    };
    // forks leave a line forward, at 20 to 60 degrees, mostly away from the card; each is thinner and shorter than its parent
    const fork = (lines, line, W, from, span, len, deep) => {
      const n = line.length - 1, i = Math.round(R(.08, .9) * n), a = line[Math.max(0, i - 3)], b = line[Math.min(n, i + 3)], p = line[i];
      const lean = R(.35, 1.05), base = Math.atan2(b[1] - a[1], b[0] - a[0]), up = Math.sin(base + lean) > Math.sin(base - lean) ? 1 : -1;
      let dir = base + lean * (Math.random() < .78 ? up : -up);
      const way = [p.slice()], steps = Math.max(2, Math.round(len / (cw * .05)));
      for (let k = 0; k < steps; k++) { const q = way[way.length - 1]; dir += R(-.42, .42); way.push([q[0] + Math.cos(dir) * len / steps, q[1] + Math.sin(dir) * len / steps]); }
      const path = crook(way, fineness()), at = from + span * i / n, hair = W < cw * .0034;
      lines.push(strand(path, hair ? 0 : W, .12, at, hair ? 'hair' : 'fork'));
      if (deep > 0) for (let k = Math.round(R(0, 2.4)); k > 0; k--) fork(lines, path, W * R(.4, .62), at, .18, len * R(.35, .65), deep - 1);
    };
    const spawn = (big, t) => {
      const W = cw * R(.0072, .0108) * (peek ? 1 : 1.35) * (big ? 1.25 : 1), L = cw * (big ? R(.55, 1.15) : R(.28, .62)), dir = Math.random() < .5 ? 1 : -1;
      // of a few places along the rim, the one furthest from the bolts already there, so they never pile up into a knot
      const apart = (a, b) => { const x = Math.abs(a - b) % 1; return Math.min(x, 1 - x); }, half = dir * L / geo.per / 2;
      let mid = 0, best = -1;
      for (let i = 0; i < 6; i++) { const m = Math.random(), far = Math.min(1, ...bolts.map(b => apart(m, b.mid) - b.half)); if (far > best || !i) { best = far; mid = m; } }
      if (bolts.length && best < Math.abs(half) * .55) return;
      // the way it takes: along the rim, wandering in over the card and out again; then crooked at every scale
      const x0 = (mid - half) * geo.per, way = [], legs = Math.max(3, Math.round(L / (cw * .13))), lines = [];
      let off = R(-.6, .8);
      for (let i = 0; i <= legs; i++) { way.push([x0 + dir * L * (i + (i && i < legs ? R(-.28, .28) : 0)) / legs, off > 0 ? off * sway : off * inner]); off = Math.max(-1, Math.min(1, off * .25 + R(-1, 1))); }
      const path = crook(way, fineness());
      lines.push(strand(path, W, .35, 0, 'main'));
      for (let k = Math.round(L / cw * (peek ? R(9, 14) : R(6, 10))); k > 0; k--) fork(lines, path, W * R(.3, .66), 0, 1, cw * (peek ? .05 + .2 * Math.random() ** 2 : .04 + .1 * Math.random() ** 2), peek ? 2 : 1);
      bolts.push({ lines, x0, L: dir * L, mid: (mid + 1) % 1, half: Math.abs(half), born: t, run: R(.1, .2) * (big ? 1.4 : 1), hold: R(.22, .5), die: R(.2, .38), shake: 0, glow: 1 });
    };
    // a strand as a closed outline: down its left side, back up its right. rim: how much the red adds on each side; it
    // narrows with the strand, so the ends stay needles
    const outline = (path, b, line, head, gone, rim) => {
      const tip = line.main ? head : Math.min(1, (head - line.from) / .22);
      if (tip <= 0) return;
      const P = [], far = reach * .94;
      for (const p of line.pts) {
        if (p.v > tip && P.length > 1) break;
        // the flicker moves a stretch of the bolt and its forks together
        const f = (p.x - b.x0) / b.L, x = p.x + (b.jx ? b.jx(f) : 0), o = p.off + (b.jo ? b.jo(f) : 0);
        // the limits are soft: a branch bends along them instead of being cut
        const q = edgeAt(w, h, geo, x / geo.per, o > 0 ? far * (1 - Math.exp(-o / far * 1.15)) : -inner * (1 - Math.exp(o / inner)));
        const k = (line.main ? Math.min(1, p.v * 14, (tip - p.v) * 9 + .04) : 1) * Math.max(0, 1 - gone * p.frail);
        P.push({ x: q.x, y: q.y, r: (p.wd / 2 + rim * (line.main ? 1 : line.hair ? .42 * (1 - .7 * p.v) : .8 - .5 * p.v)) * k });
      }
      const n = P.length;
      if (n < 2) return;
      const N = P.map((p, i) => { const a = P[Math.max(0, i - 1)], c = P[Math.min(n - 1, i + 1)], dx = c.x - a.x, dy = c.y - a.y, m = Math.hypot(dx, dy) || 1; return [-dy / m * p.r, dx / m * p.r]; });
      path.moveTo(P[0].x + N[0][0], P[0].y + N[0][1]);
      for (let i = 1; i < n; i++) path.lineTo(P[i].x + N[i][0], P[i].y + N[i][1]);
      for (let i = n - 1; i >= 0; i--) path.lineTo(P[i].x - N[i][0], P[i].y - N[i][1]);
      path.closePath();
    };
    const draw = t => {
      ctx.clearRect(0, 0, w, h);
      ctx.save();
      ctx.beginPath(); ctx.roundRect(w / 6 - reach, h / 6 - reach, cw + reach * 2, h * 2 / 3 + reach * 2, geo.r + reach); ctx.clip();
      ctx.globalAlpha = Math.min(1, .42 + .07 * Math.sin(t * 1.7) + surge * .5); ctx.drawImage(haze, 0, 0);
      const e = Math.max(.75, cw * .0034), body = new Path2D(), hot = new Path2D(), red = new Path2D();
      for (const b of bolts) {
        const a = t - b.born, head = Math.min(1, a / b.run), gone = Math.max(0, (a - b.run - b.hold) / b.die);
        if (a <= 0) continue;
        if (t - b.shake > .082) { b.shake = t; b.jx = wave(6, -.009 * cw, .009 * cw); b.jo = wave(6, -.009 * cw, .009 * cw); b.glow = R(.7, 1.25); }
        for (const l of b.lines) { if (!l.hair) outline(body, b, l, head, gone, 0); outline(hot, b, l, head, gone, e * b.glow); outline(red, b, l, head, gone, e * 2 * b.glow); }
      }
      ctx.globalAlpha = 1;
      // light round the bolts: a wide soft red, a tight strong one, then the hot edge and the black core
      const d = ctx.getTransform().a;                            // shadows are measured in device pixels
      ctx.fillStyle = 'rgba(206,12,32,.5)';
      ctx.shadowColor = 'rgba(224,10,34,.75)'; ctx.shadowBlur = Math.min(cw * .06, reach * .95) * d; ctx.fill(red);
      ctx.shadowColor = 'rgba(232,16,36,.9)'; ctx.shadowBlur = Math.max(2.4, cw * .012) * d; ctx.fill(red);
      ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0;
      ctx.fillStyle = '#f5222c'; ctx.fill(hot);
      ctx.fillStyle = '#0b0204'; ctx.fill(body);
      ctx.restore();
    };
    const step = (t, dt) => {
      bolts = bolts.filter(b => t - b.born < b.run + b.hold + b.die);
      surge = Math.max(0, surge - dt * .8);
      if (!surgeAt) { surgeAt = t + R(.5, 1); next = t; }
      if (t > surgeAt) { for (let i = peek ? 5 : 3; i > 0; i--) spawn(true, t + R(0, .28)); surge = 1; surgeAt = t + R(3.4, 5.6); next = t + R(.5, .9); }
      else if (t > next) { spawn(false, t); next = t + (peek ? R(.14, .4) : R(.16, .46)); }
    };
    const fit = () => {
      const a = cvs.clientWidth, b = cvs.clientHeight;
      if (!a || !b) return false;
      const d = Math.min(window.devicePixelRatio || 1, 2), pw = Math.round(a * d), ph = Math.round(b * d);
      if (cvs.width !== pw || cvs.height !== ph) { cvs.width = pw; cvs.height = ph; }
      ctx.setTransform(d, 0, 0, d, 0, 0);
      if (a !== w || b !== h) { w = a; h = b; build(); }
      return true;
    };
    const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
    const loop = now => {
      if (!cvs.isConnected) { stop(); io.disconnect(); return; }
      raf = requestAnimationFrame(loop);
      if (now - last < 1000 / 31) return;
      const dt = Math.min(.12, (now - last) / 1000); last = now;
      if (fit()) { step(now / 1000, dt); draw(now / 1000); }
    };
    const io = new IntersectionObserver(([e]) => {
      // reduced motion: a few bolts at full size, standing still
      if (reduce) { if (e.isIntersecting && fit()) { bolts = []; for (let i = 0; i < 4; i++) spawn(i < 2, 0); draw(.3); } return; }
      if (e.isIntersecting) { if (!raf) { bolts = []; surgeAt = 0; raf = requestAnimationFrame(loop); } } else stop();
    });
    io.observe(box);
  }

  function startSparks(box) {
    if (box.dataset.fx === 'halo') { startHalo(box); return; }
    if (box.dataset.fx === 'haki') { startHaki(box); return; }
    if (box.dataset.fx === 'rays') { startRays(box); return; }
    if (box.dataset.fx === 'soul') { startSoul(box); return; }
    if (box.dataset.fx === 'bits') { startBits(box); return; }
    const cvs = box.querySelector('canvas'), ctx = cvs.getContext('2d');
    // Reshiram: white smoke, with a faint grey-blue underside so white reads on this pale page
    const flare = box.dataset.fx === 'flare';
    // UR: gold-dust ribbons over a faint black smoke (see drawAura)
    const ur = box.dataset.fx === 'ur';
    // crimson: solid red Gigantamax clouds drawn live around the card (see drawCrimson), no smoke
    const crimson = box.dataset.fx === 'crimson';
    // sky: pale blue clouds outlined in gold (see drawSky), no smoke
    const sky = box.dataset.fx === 'sky' || box.dataset.fx === 'ink', skyCol = CLOUD_COL[box.dataset.fx === 'ink' ? 'ink' : 'sky'];
    if (sky && box.closest('.peek-card')) return;          // list only: the detail view hides it (card-fx.css)
    // Victini (English BWR): Reshiram's embers in bright yellow over a red mist with a deep red underside
    const victini = box.dataset.fx === 'victini';
    const fog = fogSet(flare ? '255,255,255' : victini ? '232,40,44' : '6,8,15');
    const under = flare ? fogSet('98,106,136') : victini ? fogSet('120,8,18') : null;
    const gold = null;
    const motes = flare || victini;
    const WHITE_BOOST = 1.5;
    let bolts = [], puffs = [], raf = 0, last = 0, nextBurst = 0, w = 0, h = 0;
    const fit = () => {
      const cw = cvs.clientWidth, ch = cvs.clientHeight;
      if (!cw || !ch) return false;
      const d = Math.min(window.devicePixelRatio || 1, 2);
      const pw = Math.round(cw * d), ph = Math.round(ch * d);
      if (cvs.width !== pw || cvs.height !== ph) { cvs.width = pw; cvs.height = ph; }
      ctx.setTransform(d, 0, 0, d, 0, 0);
      if (cw !== w || ch !== h) { w = cw; h = ch; seedPuffs(); }
      return true;
    };
    // a point on the card's edge (the card fills the middle two thirds of the canvas), with its outward normal
    const rimPoint = () => {
      const x0 = w / 6, x1 = w * 5 / 6, y0 = h / 6, y1 = h * 5 / 6;
      const cw = x1 - x0, ch = y1 - y0;
      let t = Math.random() * 2 * (cw + ch);
      if (t < cw) return { x: x0 + t, y: y0, nx: 0, ny: -1 };
      t -= cw;
      if (t < ch) return { x: x1, y: y0 + t, nx: 1, ny: 0 };
      t -= ch;
      if (t < cw) return { x: x1 - t, y: y1, nx: 0, ny: 1 };
      t -= cw;
      return { x: x0, y: y1 - t, nx: -1, ny: 0 };
    };

    /* smoke */
    const BACK = ur || crimson || sky ? 0 : 104, FRONT = ur || crimson || sky ? 0 : 22;
    // birth point for smoke: anywhere on the rim, but thinning down the sides and rare along the bottom
    const fogPoint = () => {
      let p = rimPoint();
      for (let i = 0; i < 10; i++) {
        const v = (p.y - h / 6) / (h * 2 / 3);
        const keep = p.ny === 1 ? 0.13 : 1 - 0.8 * Math.max(0, (v - 0.5) / 0.5);
        if (Math.random() < keep) break;
        p = rimPoint();
      }
      return p;
    };
    const newPuff = (front, aged) => {
      // squared random: most puffs sit right against the card, few wander out, and those are fainter
      const cw = w * 2 / 3, p = fogPoint(), reach = Math.pow(Math.random(), 2.2), out = (-0.035 + reach * 0.08) * cw, tang = R(-0.008, 0.008) * cw;
      const life = R(5, 10.5);
      return {
        front, sprite: Math.floor(Math.random() * fog.length),
        x: p.x + p.nx * out, y: p.y + p.ny * out,
        vx: p.nx * R(0.0015, 0.0055) * cw - p.ny * tang, vy: p.ny * R(0.0015, 0.0055) * cw + p.nx * tang,
        r: R(0.09, 0.155) * cw, rot: R(0, 6.28), spin: R(-0.09, 0.09),
        life, age: aged ? R(0, life) : 0, peak: (front ? R(0.14, 0.26) : R(0.32, 0.54)) * (1 - reach * 0.72),
      };
    };
    function seedPuffs() {
      puffs = [];
      for (let i = 0; i < BACK; i++) puffs.push(newPuff(false, true));
      for (let i = 0; i < FRONT; i++) puffs.push(newPuff(true, true));
    }
    const drawPuffs = front => {
      for (const p of puffs) {
        if (p.front !== front) continue;
        const t = p.age / p.life, size = p.r * 2 * (1 + t * 0.26);
        ctx.globalAlpha = Math.min(1, Math.sin(Math.PI * t) * p.peak * (1 - 0.5 * t) * (flare ? WHITE_BOOST : 1));   // thins as it drifts away from the card
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        if (under && !front) { const a = ctx.globalAlpha; ctx.globalAlpha = a * 0.4; ctx.drawImage(under[p.sprite], -size * 0.56, -size * 0.52, size * 1.12, size * 1.12); ctx.globalAlpha = a; }
        ctx.drawImage(fog[p.sprite], -size / 2, -size / 2, size, size);
        if (gold && !front) { const a = ctx.globalAlpha; ctx.globalAlpha = a * 0.6; ctx.drawImage(gold[p.sprite], -size * 0.36, -size * 0.36, size * 0.72, size * 0.72); ctx.globalAlpha = a; }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    };
    const stepPuffs = dt => {
      puffs = puffs.map(p => {
        p.age += dt;
        if (p.age >= p.life) return newPuff(p.front, false);
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.spin * dt;
        return p;
      });
    };

    /* embers (Reshiram): small sparks of fire that lift off the rim and flutter upward on a shifting breeze,
       cooling from pale gold through orange to red before they go out */
    const EMBERS = ur ? 14 : victini ? 44 : 34;
    let embers = [], breeze = 0;
    const newEmber = aged => {
      const cw = w * 2 / 3, p = fogPoint(), out = R(0, 0.09) * cw, life = ur ? R(1.8, 3.6) : R(1.1, 2.9);
      return {
        x: p.x + p.nx * out, y: p.y + p.ny * out,
        vx: (p.nx * R(0.004, 0.03) + R(-0.018, 0.018)) * cw, vy: -(ur ? R(0.018, 0.05) : R(0.035, 0.1)) * cw,
        phase: R(0, 6.28), freq: R(1.5, 3.6), sway: R(0.012, 0.042) * cw,
        size: ur ? R(0.5, 1.2) : R(0.55, 1.5), life, age: aged ? R(0, life) : 0,
      };
    };
    const stepEmbers = dt => {
      const cw = w * 2 / 3;
      breeze += dt;
      const wind = Math.sin(breeze * 0.7) * 0.03 * cw;
      if (embers.length < EMBERS) embers = embers.concat(Array.from({ length: EMBERS - embers.length }, () => newEmber(embers.length === 0)));
      embers = embers.map(e => {
        e.age += dt;
        e.x += (e.vx + Math.cos(e.phase + e.age * e.freq) * e.sway + wind) * dt;
        e.y += e.vy * dt;
        const gone = e.age >= e.life || e.x < 3 || e.x > w - 3 || e.y < 3;
        return gone ? newEmber(false) : e;
      });
    };
    const drawEmbers = () => {
      const k = Math.max(0.8, Math.min(1.9, w / 300));
      ctx.lineCap = 'round';
      for (const e of embers) {
        const t = e.age / e.life;
        // embers cool from pale gold to red; UR motes stay gold, deepening to amber; Victini's stay a vivid yellow,
        // from near white to lemon, only warming a little as they go out
        const [r, g, b] = ur ? (t < 0.4 ? [255, 246 - t * 100, 200 - t * 270] : [255 - (t - 0.4) * 68, 206 - (t - 0.4) * 93, 92 - (t - 0.4) * 87])
          : victini ? (t < 0.3 ? [255, 252 - t * 30, 200 - t * 560] : [255, 243 - (t - 0.3) * 60, 32 - (t - 0.3) * 30])
          : t < 0.35 ? [255, 240 - t * 200, 184 - t * 370] : [255 - (t - 0.35) * 40, 170 - (t - 0.35) * 150, 52 - (t - 0.35) * 40];
        const edge = Math.min(1, Math.min(e.x, w - e.x, e.y) / (w * 0.07));        // never clipped by the canvas edge
        ctx.globalAlpha = Math.min(1, t * 9) * Math.pow(1 - t, 0.7) * R(0.68, 1) * edge;
        ctx.strokeStyle = `rgb(${Math.round(r)},${Math.round(g)},${Math.round(b)})`;
        // Victini's yellow would vanish on the pale page: an amber halo and a slightly heavier stroke carry it
        ctx.shadowColor = ur ? '#ffbf3a' : victini ? '#ff9800' : '#ff7a1a'; ctx.shadowBlur = (victini ? 7 : 5) * k;
        ctx.lineWidth = e.size * k * (victini ? 2.1 : 1);
        ctx.beginPath();
        ctx.moveTo(e.x, e.y);
        ctx.lineTo(e.x - e.vx * (victini ? 0.08 : 0.05), e.y - e.vy * (victini ? 0.08 : 0.05));
        ctx.stroke();
      }
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    };

    /* aura (UR): silk of gold dust. A few ribbons ride the rim of the card (a rounded-rectangle path); each is
       a sheet of fine particles hanging off one bright crest line. The sheet's width swings through zero along its
       length, so it twists like cloth, and the whole ribbon slides around the card while the dust streams along it.
       Star glints flash on the crest, gold specks drift up, and a faint black smoke sits behind so the gold reads
       on the pale page. The top edge lifts like heat; everything thins toward the bottom. */
    let ribbons = null, glints = [];
    const makeRibbons = () => {
      const cw = w * 2 / 3;
      return Array.from({ length: 4 }, (_, i) => ({
        th0: R(0, 6.28), span: R(1.7, 2.9), drift: R(0.04, 0.1) * (i % 2 ? -1 : 1),
        d: R(0.02, 0.07) * cw, amp: R(0.012, 0.028) * cw, k: 2 + Math.floor(R(0, 3)), ph: R(0, 6.28), sp: R(0.35, 0.8),
        W: R(0.06, 0.11) * cw, tw: R(1, 2.2), ts: R(0.25, 0.6), tp: R(0, 6.28), flow: R(0.025, 0.06),
        hot: i < 2 ? 1 : 0.7,
        dots: Array.from({ length: 340 }, () => ({ u: Math.random(), v: Math.pow(Math.random(), 2.2), j: R(-1, 1), s: R(0.55, 1.5), tw: R(0, 6.28), f: R(2, 6) })),
      }));
    };
    // a point on the card's rounded-rectangle outline at angle th, pushed outward by off
    const rimAt = (th, off) => {
      const c = Math.cos(th), sn = Math.sin(th);
      const ex = Math.sign(c) * Math.pow(Math.abs(c), 0.25), ey = Math.sign(sn) * Math.pow(Math.abs(sn), 0.25);
      return [w / 2 + ex * w / 3 + c * off, h / 2 + ey * h / 3 + sn * off];
    };
    // the ribbon's frame at u (0..1 along it): angle, crest offset, signed sheet width, end taper
    const frame = (r, u, t) => {
      const cw = w * 2 / 3, th = r.th0 + r.drift * t + u * r.span, up = Math.max(0, -Math.sin(th));
      const taper = Math.pow(Math.sin(Math.PI * u), 0.6);
      const crest = r.d + up * 0.025 * cw + r.amp * Math.sin(r.k * th + r.ph + r.sp * t) * (1 + up);
      // biased outward: the sheet still pinches and folds, but mostly hangs off the card instead of behind it
      const width = r.W * (0.3 + 0.7 * Math.sin(r.tw * Math.PI * u + r.tp + r.ts * t)) * taper * (1 + up * 0.5);
      return { th, crest, width, taper };
    };
    const fadeY = y => (y < h * 0.55 ? 1 : Math.max(0.1, 1 - ((y - h * 0.55) / (h * 0.4)) * 0.9));
    const fadeEdge = (x, y) => Math.max(0, Math.min(1, Math.min(x, w - x, y, h - y) / (w * 0.06)));
    const drawAura = (t, dt) => {
      if (!ribbons) ribbons = makeRibbons();
      const k = Math.max(0.8, Math.min(1.9, w / 300)), cw = w * 2 / 3;
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.globalCompositeOperation = 'lighter';
      for (const r of ribbons) {
        // dust
        ctx.fillStyle = 'rgb(255,190,78)';
        for (const p of r.dots) {
          const u = (p.u + r.flow * t) % 1, f = frame(r, u, t);
          const [x, y] = rimAt(f.th, f.crest + p.v * f.width + p.j * 0.004 * cw);
          const al = r.hot * f.taper * (1 - p.v * 0.7) * (0.5 + 0.5 * Math.sin(t * p.f + p.tw)) * fadeY(y) * fadeEdge(x, y);
          if (al < 0.02) continue;
          ctx.globalAlpha = Math.min(1, al * 1.6);
          const s = p.s * k;
          ctx.fillRect(x - s / 2, y - s / 2, s, s);
        }
        // crest: a soft wide pass, then a hot thin core, brightest in patches that slide along it
        const N = 44;
        for (let i = 0; i < N; i++) {
          const u0 = i / N, u1 = (i + 1) / N, f0 = frame(r, u0, t), f1 = frame(r, u1, t);
          const [x0, y0] = rimAt(f0.th, f0.crest), [x1, y1] = rimAt(f1.th, f1.crest);
          const patch = Math.pow(0.5 + 0.5 * Math.sin(u0 * 9 + t * 1.3 + r.ph), 3);
          const al = r.hot * f0.taper * (0.25 + 0.75 * patch) * fadeY(y0) * fadeEdge(x0, y0);
          if (al < 0.02) continue;
          ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1);
          ctx.globalAlpha = al * 0.07; ctx.strokeStyle = 'rgb(255,150,30)'; ctx.lineWidth = 16 * k; ctx.stroke();
          ctx.globalAlpha = al * 0.16; ctx.strokeStyle = 'rgb(255,160,40)'; ctx.lineWidth = 7 * k; ctx.stroke();
          ctx.globalAlpha = al * 0.35; ctx.strokeStyle = 'rgb(255,190,70)'; ctx.lineWidth = 2.6 * k; ctx.stroke();
          ctx.globalAlpha = al;        ctx.strokeStyle = 'rgb(255,236,175)'; ctx.lineWidth = 0.9 * k; ctx.stroke();
        }
      }
      // star glints: born on a crest, swell and shrink in under a second
      if (dt && Math.random() < dt * 2.6) {
        const r = ribbons[Math.floor(Math.random() * ribbons.length)], u = R(0.15, 0.85), f = frame(r, u, t);
        const [x, y] = rimAt(f.th, f.crest);
        if (fadeY(y) > 0.4 && fadeEdge(x, y) > 0.5) glints.push({ x, y, age: 0, life: R(0.5, 0.9), L: R(3.5, 7.5) });
      }
      ctx.strokeStyle = 'rgb(255,243,205)'; ctx.fillStyle = 'rgb(255,243,205)';
      ctx.shadowColor = '#ffb52e'; ctx.shadowBlur = 4 * k;
      for (const g of glints) {
        g.age += dt;
        const s = Math.sin(Math.PI * Math.min(1, g.age / g.life)), L = g.L * k * s;
        ctx.globalAlpha = s; ctx.lineWidth = 0.7 * k;
        ctx.beginPath(); ctx.moveTo(g.x - L, g.y); ctx.lineTo(g.x + L, g.y); ctx.moveTo(g.x, g.y - L); ctx.lineTo(g.x, g.y + L); ctx.stroke();
        ctx.fillRect(g.x - 0.9 * k, g.y - 0.9 * k, 1.8 * k, 1.8 * k);
      }
      glints = glints.filter(g => g.age < g.life);
      ctx.shadowBlur = 0; ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
    };
    /* black ground, drawn at half resolution on its own canvas: a dark halo hugging the card plus one continuous
       band under each ribbon, all blurred into one seamless shadow, then faded out toward the bottom */
    let ground = null, gctx = null;
    const drawGround = t => {
      const gw = Math.max(1, Math.round(w / 2)), gh = Math.max(1, Math.round(h / 2)), cw = w * 2 / 3;
      if (!ground) { ground = document.createElement('canvas'); gctx = ground.getContext('2d'); }
      if (ground.width !== gw || ground.height !== gh) { ground.width = gw; ground.height = gh; }
      const g = gctx;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, gw, gh);
      g.setTransform(0.5, 0, 0, 0.5, 0, 0);
      g.lineCap = g.lineJoin = 'round';
      g.strokeStyle = 'rgb(8,6,4)';
      g.filter = `blur(${(0.03 * cw * 0.5).toFixed(1)}px)`;
      g.beginPath();
      for (let i = 0; i <= 72; i++) {
        const th = (i / 72) * Math.PI * 2, [x, y] = rimAt(th, (0.012 + Math.max(0, -Math.sin(th)) * 0.02) * cw);
        i ? g.lineTo(x, y) : g.moveTo(x, y);
      }
      g.closePath();
      g.globalAlpha = 0.72; g.lineWidth = 0.08 * cw; g.stroke();
      for (const r of ribbons) {
        g.beginPath();
        for (let i = 0; i <= 32; i++) {
          const f = frame(r, 0.06 + 0.88 * (i / 32), t), [x, y] = rimAt(f.th, f.crest + f.width * 0.4);
          i ? g.lineTo(x, y) : g.moveTo(x, y);
        }
        g.globalAlpha = 0.85 * r.hot; g.lineWidth = 0.11 * cw; g.stroke();
      }
      g.filter = 'none';
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalCompositeOperation = 'destination-out';
      const fade = g.createLinearGradient(0, gh * 0.5, 0, gh * 0.94);
      fade.addColorStop(0, 'rgba(0,0,0,0)');
      fade.addColorStop(1, 'rgba(0,0,0,.9)');
      g.globalAlpha = 1; g.fillStyle = fade; g.fillRect(0, 0, gw, gh);
      g.globalCompositeOperation = 'source-over';
      ctx.drawImage(ground, 0, 0, w, h);
    };
    const drawUR = (t, dt) => {
      if (!ribbons) ribbons = makeRibbons();
      ctx.clearRect(0, 0, w, h);
      drawGround(t);
      drawEmbers();
      drawAura(t, dt);
    };

    /* crimson (Mew VMAX): solid Gigantamax clouds as one continuous band around the card, after the reference
       screenshot. Each main lobe breathes on its own slow cycle and carries two smaller buds that swell faster, and the
       whole band drifts a little along the rim, so it keeps billowing. Every lobe is lit from the same upper left and
       each one drops a soft shadow onto the lobes drawn before it, so overlapping lobes read as one connected body.
       Thin along the bottom edge. */
    let lobes = null, cBuf = null, cMask = null, cGrain = null, cTex = null, cSize = '';
    // a point on the card's edge at u (0..1 along its perimeter, evenly spaced by length) pushed out by off,
    // and how far down the card it is (0 at the top half, 1 along the bottom edge)
    const periAt = (u, off) => {
      const x0 = w / 6, x1 = w * 5 / 6, y0 = h / 6, y1 = h * 5 / 6, cw = x1 - x0, ch = y1 - y0;
      let s = (((u % 1) + 1) % 1) * 2 * (cw + ch);
      let x, y, nx, ny;
      if (s < cw) { x = x0 + s; y = y0; nx = 0; ny = -1; }
      else if ((s -= cw) < ch) { x = x1; y = y0 + s; nx = 1; ny = 0; }
      else if ((s -= ch) < cw) { x = x1 - s; y = y1; nx = 0; ny = 1; }
      else { s -= cw; x = x0; y = y1 - s; nx = -1; ny = 0; }
      return { x: x + nx * off, y: y + ny * off, down: ny === 1 ? 1 : Math.max(0, Math.min(1, (y - (y0 + ch * 0.55)) / (ch * 0.45))) };
    };
    const makeLobes = () => {
      const cw = w * 2 / 3, list = [], N = 26;
      for (let i = 0; i < N; i++) {
        const u = (i + R(-0.3, 0.3)) / N, down = periAt(u, 0).down;
        if (down > 0.9 && Math.random() < 0.6) continue;           // only a few along the bottom
        const r = R(0.07, 0.11) * cw * (1 - down * 0.4);
        const main = { u, off: R(-0.035, 0.006) * cw, r, ph: R(0, 6.28), f: R(0.7, 1.2), swirl: Math.random() < 0.25 };
        list.push(main);
        list.push({ u: u + R(-0.01, 0.01), off: main.off + r * R(0.25, 0.5), r: r * R(0.5, 0.7), ph: R(0, 6.28), f: R(1.2, 1.9), bud: true });
      }
      return list;
    };
    // The outward fade and its grain, built once per size: full strength at the card's edge and gone a short way out
    // on every side, the fade dithered with fine noise, and the fading part dusted with fine white specks.
    const buildCrimsonLayers = () => {
      const W = Math.ceil(w), H = Math.ceil(h), cw = w * 2 / 3;
      const mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
      cBuf = mk();
      const shared = CRIMSON_LAYERS.get(W + 'x' + H);
      if (shared) { ({ cMask, cGrain, cTex } = shared); cSize = W + 'x' + H; return; }
      cMask = mk(); cGrain = mk();
      const mctx = cMask.getContext('2d'), gctx = cGrain.getContext('2d');
      const m = mctx.createImageData(W, H), gd = gctx.createImageData(W, H);
      const x0 = w / 6, x1 = w * 5 / 6, y0 = h / 6, y1 = h * 5 / 6, d0 = 0, D = 0.1 * cw;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const d = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1));
        const f = Math.min(1, Math.max(0, (d - d0) / D)), i = (y * W + x) * 4, n = Math.random();
        m.data[i + 3] = Math.round(255 * Math.max(0, 1 - f * (0.8 + 0.4 * n)));
        if (f > 0 && n < 0.16 + f * 0.3) {
          gd.data[i] = gd.data[i + 1] = gd.data[i + 2] = 255;
          gd.data[i + 3] = Math.round(255 * f * (0.3 + 0.5 * Math.random()));
        }
      }
      mctx.putImageData(m, 0, 0);
      gctx.putImageData(gd, 0, 0);
      // value noise in four octaves; 40px of slack on each axis lets it drift
      const TW = W + 40, TH = H + 40;
      cTex = document.createElement('canvas'); cTex.width = TW; cTex.height = TH;
      const tctx = cTex.getContext('2d'), td = tctx.createImageData(TW, TH), field = new Float32Array(TW * TH);
      const sm = v => v * v * (3 - 2 * v);
      [[46, 0.48], [22, 0.27], [11, 0.15], [5, 0.1]].forEach(([cell, wgt]) => {
        const gw = Math.ceil(TW / cell) + 2, gh = Math.ceil(TH / cell) + 2, grid = Float32Array.from({ length: gw * gh }, () => Math.random());
        for (let y = 0; y < TH; y++) for (let x = 0; x < TW; x++) {
          const gx = x / cell, gy = y / cell, ix = gx | 0, iy = gy | 0, fx = sm(gx - ix), fy = sm(gy - iy);
          const a = grid[iy * gw + ix], b2 = grid[iy * gw + ix + 1], c = grid[(iy + 1) * gw + ix], d = grid[(iy + 1) * gw + ix + 1];
          field[y * TW + x] += wgt * ((a * (1 - fx) + b2 * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy);
        }
      });
      for (let i = 0; i < field.length; i++) {
        const v = field[i], k = i * 4;
        if (v > 0.5) { td.data[k] = 255; td.data[k + 1] = 196; td.data[k + 2] = 206; td.data[k + 3] = Math.round(255 * Math.min(0.42, (v - 0.5) * 1.3)); }
        else { td.data[k] = 70; td.data[k + 1] = 0; td.data[k + 2] = 22; td.data[k + 3] = Math.round(255 * Math.min(0.38, (0.5 - v) * 1.1)); }
      }
      tctx.putImageData(td, 0, 0);
      cSize = W + 'x' + H;
      CRIMSON_LAYERS.set(cSize, { cMask, cGrain, cTex });
    };
    // One flat crimson silhouette first, then every lobe's shade and light painted only inside it (source-atop), so
    // the lobes melt into one body with soft creases instead of each one reading as its own glossy ball.
    const drawCrimson = t => {
      if (!lobes) lobes = makeLobes();
      if (cSize !== Math.ceil(w) + 'x' + Math.ceil(h)) buildCrimsonLayers();
      const cw = w * 2 / 3, TAU = Math.PI * 2, b = cBuf.getContext('2d');
      b.globalCompositeOperation = 'source-over';
      b.clearRect(0, 0, cBuf.width, cBuf.height);
      const live = lobes.map(l => {
        const r = l.r * (1 + (l.bud ? 0.34 : 0.2) * Math.sin(t * l.f + l.ph));
        const { x, y } = periAt(l.u + 0.012 * Math.sin(t * 0.32 + l.ph), l.off + 0.028 * cw * Math.sin(t * 0.55 + l.ph * 1.7));
        return { x, y, r, l };
      }).sort((a, c) => a.y - c.y);
      b.fillStyle = '#bd173e';
      b.filter = `blur(${Math.max(0.8, cw * 0.006).toFixed(2)}px)`;     // soft edges, as a cloud has no hard outline
      for (const p of live) { b.beginPath(); b.arc(p.x, p.y, p.r, 0, TAU); b.fill(); }
      b.filter = 'none';
      b.globalCompositeOperation = 'source-atop';
      for (const p of live) {
        const sx = p.x + p.r * 0.18, sy = p.y + p.r * 0.5;
        const sh = b.createRadialGradient(sx, sy, 0, sx, sy, p.r * 0.95);
        sh.addColorStop(0, 'rgba(84,0,24,.5)'); sh.addColorStop(1, 'rgba(84,0,24,0)');
        b.fillStyle = sh; b.fillRect(p.x - p.r * 1.2, p.y - p.r, p.r * 2.6, p.r * 2.6);
        const hx = p.x - p.r * 0.3, hy = p.y - p.r * 0.38;
        const hi = b.createRadialGradient(hx, hy, 0, hx, hy, p.r * 0.9);
        hi.addColorStop(0, 'rgba(255,128,150,.6)'); hi.addColorStop(0.55, 'rgba(240,60,90,.24)'); hi.addColorStop(1, 'rgba(240,60,90,0)');
        b.fillStyle = hi; b.fillRect(p.x - p.r * 1.3, p.y - p.r * 1.3, p.r * 2.2, p.r * 2.2);
        if (p.l.swirl) {                                // the Gigantamax curl, turning slowly
          b.strokeStyle = 'rgba(96,0,30,.35)'; b.lineWidth = p.r * 0.07; b.lineCap = 'round';
          b.beginPath(); b.arc(p.x - p.r * 0.05, p.y + p.r * 0.1, p.r * 0.34, t * 0.3 + p.l.ph, t * 0.3 + p.l.ph + 4.2); b.stroke();
        }
      }
      b.drawImage(cTex, -20 + 16 * Math.sin(t * 0.16), -20 + 12 * Math.cos(t * 0.13));   // drifting wisps and pockets
      b.drawImage(cGrain, 0, 0);                         // still source-atop: the white specks land only on cloud
      b.globalCompositeOperation = 'destination-in';
      b.drawImage(cMask, 0, 0);
      b.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, w, h);
      ctx.globalAlpha = 1;
      ctx.drawImage(cBuf, 0, 0, w, h);
    };

    /* sky (One Piece EB04-061 P3, Luffy): auspicious clouds after the reference print, pale sky blue with gold line
       work, packed round the card's edge. The same breathing lobes as the crimson band, but each cloud keeps a crisp
       gold contour: the whole band is painted gold a little larger first and sky blue on top, so only the outer edge
       stays gold; then the upper rim of each front lobe and a slow gold curl inside some of them give the scalloped
       inner lines. Lobes swell and settle on their own cycles, so the clouds keep puffing up. */
    let sLobes = null, sBuf = null;
    const makeSkyLobes = () => {
      const cw = w * 2 / 3, list = [], N = 15;
      for (let i = 0; i < N; i++) {
        const u = (i + R(-0.25, 0.25)) / N, down = periAt(u, 0).down;
        if (down > 0.85) continue;                          // the bottom edge stays clear, over the card's name
        const r = R(0.065, 0.095) * cw * (1 - down * 0.45) * (innerWidth < 700 ? 0.72 : 1);   // phone grids sit closer
        const main = { u, off: R(-0.04, -0.015) * cw, r, ph: R(0, 6.28), f: R(0.5, 0.9), curl: Math.random() < 0.6 };
        list.push(main);
        for (let k = 0, n = 1 + (Math.random() < 0.5); k < n; k++)
          list.push({ u: u + R(-0.03, 0.03), off: main.off + r * R(0.3, 0.55), r: r * R(0.4, 0.55), ph: R(0, 6.28), f: R(0.9, 1.5), bud: true, curl: Math.random() < 0.3 });
      }
      return list;
    };
    const drawSky = t => {
      if (!sLobes) sLobes = makeSkyLobes();
      const W = Math.ceil(w), H = Math.ceil(h);
      if (!sBuf || sBuf.width !== W || sBuf.height !== H) { sBuf = document.createElement('canvas'); sBuf.width = W; sBuf.height = H; }
      const cw = w * 2 / 3, TAU = Math.PI * 2, b = sBuf.getContext('2d'), lw = Math.max(1, cw * 0.009);
      b.globalCompositeOperation = 'source-over';
      b.clearRect(0, 0, W, H);
      const live = sLobes.map(l => {
        const r = l.r * (1 + (l.bud ? 0.3 : 0.16) * Math.sin(t * l.f + l.ph));
        const { x, y } = periAt(l.u + 0.008 * Math.sin(t * 0.27 + l.ph), l.off + 0.01 * cw * Math.sin(t * 0.5 + l.ph * 1.7));
        return { x, y, r, l };
      }).sort((a, c) => (a.l.bud - c.l.bud) || (a.y - c.y));
      const gold = b.createLinearGradient(0, 0, W, H);
      gold.addColorStop(0, '#f3d27a'); gold.addColorStop(.5, '#c9962e'); gold.addColorStop(1, '#e8c060');
      b.fillStyle = gold;                                   // the gold contour: every lobe a line-width larger
      for (const p of live) { b.beginPath(); b.arc(p.x, p.y, p.r + lw, 0, TAU); b.fill(); }
      b.fillStyle = skyCol.fill;
      for (const p of live) { b.beginPath(); b.arc(p.x, p.y, p.r, 0, TAU); b.fill(); }
      b.globalCompositeOperation = 'source-atop';
      for (const p of live) {                               // watercolour: pale in the middle, deeper blue to one side
        const g = b.createRadialGradient(p.x - p.r * .25, p.y - p.r * .3, 0, p.x, p.y, p.r * 1.05);
        g.addColorStop(0, skyCol.c0); g.addColorStop(.6, skyCol.c1); g.addColorStop(1, skyCol.c2);
        b.fillStyle = g; b.beginPath(); b.arc(p.x, p.y, p.r, 0, TAU); b.fill();
      }
      b.strokeStyle = gold; b.lineCap = 'round';
      for (const p of live) {
        if (p.l.bud) {                                      // the bud's upper rim: the scallops inside the cloud
          b.lineWidth = lw * .85;
          b.beginPath(); b.arc(p.x, p.y, p.r, Math.PI * 1.08, Math.PI * 1.92); b.stroke();
        }
        if (p.l.curl) {                                     // a gold curl, wound in from the rim, turning slowly
          const a0 = t * 0.35 + p.l.ph, cx = p.x + p.r * .08, cy = p.y + p.r * .1;
          b.lineWidth = lw * .75; b.beginPath();
          for (let s = 0; s <= 1.001; s += 0.04) {
            const a = a0 + s * 4.6, rr = p.r * (0.5 - s * 0.38);
            s ? b.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : b.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
          }
          b.stroke();
        }
      }
      b.globalCompositeOperation = 'source-over';
      ctx.clearRect(0, 0, w, h);
      ctx.globalAlpha = 1;
      ctx.drawImage(sBuf, 0, 0, w, h);
    };

    /* lightning */
    const zigzag = (x, y, dx, dy, len, jitter) => {
      const steps = Math.round(R(6, 11)), pts = [[x, y]];
      const px = -dy, py = dx;
      for (let i = 1; i <= steps; i++) {
        const along = (len * i) / steps, off = R(-jitter, jitter) * (i === steps ? 0.4 : 1);
        pts.push([x + dx * along + px * off, y + dy * along + py * off]);
      }
      return pts;
    };
    const spawn = () => {
      const cw = w * 2 / 3, p = rimPoint(), hug = Math.random() < 0.42, paths = [];
      if (hug) {
        // run toward the farther corner and stop short of it, so a crawling bolt never leaves the edge
        const tx = -p.ny, ty = p.nx, along = tx > 0 ? w * 5 / 6 - p.x : tx < 0 ? p.x - w / 6 : ty > 0 ? h * 5 / 6 - p.y : p.y - h / 6;
        const span = tx ? cw : h * 2 / 3, s = along >= span - along ? 1 : -1, room = s > 0 ? along : span - along;
        const len = Math.min(R(0.2, 0.46) * cw, room * 0.94);
        paths.push(zigzag(p.x + p.nx * cw * 0.012, p.y + p.ny * cw * 0.012, tx * s, ty * s, len, cw * 0.026));
      } else {
        const a = R(-0.5, 0.5), dx = p.nx * Math.cos(a) - p.ny * Math.sin(a), dy = p.nx * Math.sin(a) + p.ny * Math.cos(a);
        const len = R(0.08, 0.17) * cw, main = zigzag(p.x - p.nx * cw * 0.01, p.y - p.ny * cw * 0.01, dx, dy, len, len * 0.11);
        paths.push(main);
        if (Math.random() < 0.45) {
          const at = main[Math.floor(main.length * R(0.35, 0.7))], b = a + (Math.random() < 0.5 ? 0.7 : -0.7);
          paths.push(zigzag(at[0], at[1], p.nx * Math.cos(b) - p.ny * Math.sin(b), p.nx * Math.sin(b) + p.ny * Math.cos(b), len * 0.5, len * 0.08));
        }
      }
      bolts.push({ paths, life: Math.round(R(2, 5)) });
    };
    const trace = pts => { ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); };
    const drawBolts = () => {
      const k = Math.max(0.8, Math.min(1.9, w / 300)), cw = w * 2 / 3;
      ctx.lineCap = ctx.lineJoin = 'round';
      for (const b of bolts) {                // the smoke catches a little blue around each bolt
        const m = b.paths[0][Math.floor(b.paths[0].length / 2)], r = cw * 0.2;
        const glow = ctx.createRadialGradient(m[0], m[1], 0, m[0], m[1], r);
        glow.addColorStop(0, 'rgba(47,123,255,.26)');
        glow.addColorStop(1, 'rgba(47,123,255,0)');
        ctx.fillStyle = glow;
        ctx.fillRect(m[0] - r, m[1] - r, r * 2, r * 2);
      }
      for (const b of bolts) {
        ctx.globalAlpha = Math.random() < 0.2 ? 0.4 : 1;
        for (const pts of b.paths) {
          ctx.shadowColor = '#2f7bff'; ctx.shadowBlur = 6 * k;
          ctx.strokeStyle = 'rgba(52,128,255,.5)'; ctx.lineWidth = 1.7 * k; trace(pts);
          ctx.shadowBlur = 2 * k;
          ctx.strokeStyle = '#e8f4ff'; ctx.lineWidth = .6 * k; trace(pts);
        }
      }
      ctx.globalAlpha = 1; ctx.shadowBlur = 0;
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      drawPuffs(false);
      if (motes) drawEmbers(); else drawBolts();
      drawPuffs(true);
    };

    const stop = () => { if (raf) cancelAnimationFrame(raf); raf = 0; };
    const loop = t => {
      if (!cvs.isConnected) { stop(); io.disconnect(); return; }
      raf = requestAnimationFrame(loop);
      if (t - last < 1000 / 24) return;
      const dt = Math.min(0.12, (t - last) / 1000);
      last = t;
      if (!fit()) return;
      if (ur) { stepPuffs(dt); stepEmbers(dt); drawUR(t / 1000, dt); return; }
      stepPuffs(dt);
      if (motes) { stepEmbers(dt); draw(); return; }
      if (crimson) { drawCrimson(t / 1000); return; }
      if (sky) { drawSky(t / 1000); return; }
      if (t > nextBurst) {
        for (let i = Math.round(R(1, 3)); i > 0; i--) spawn();
        nextBurst = t + R(1700, 4200);
      } else if (Math.random() < 0.012) spawn();
      draw();
      bolts.forEach(b => b.life--);
      bolts = bolts.filter(b => b.life > 0);
    };
    const io = new IntersectionObserver(([e]) => {
      if (reduce) { if (e.isIntersecting && fit()) { if (ur) { stepEmbers(0); drawUR(0, 0); return; } if (crimson) { drawCrimson(0); return; } if (sky) { drawSky(0); return; } if (motes) stepEmbers(0); else for (let i = 0; i < 2; i++) spawn(); draw(); bolts = []; } return; }
      if (e.isIntersecting) { if (!raf) raf = requestAnimationFrame(loop); } else stop();
    });
    io.observe(box);
  }

  const FOIL_HTML = '<span class="foil-irid" aria-hidden="true"></span><span class="foil-fleck" aria-hidden="true"></span><span class="foil-glare" aria-hidden="true"></span><span class="foil-glint" aria-hidden="true"><svg viewBox="0 0 256 256"><defs><radialGradient id="glintCore" cx="128" cy="128" r="17.92" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="rgb(214,228,255)" stop-opacity=".55"/><stop offset="1" stop-color="rgb(160,190,255)" stop-opacity="0"/></radialGradient><linearGradient id="glintV" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="rgb(200,220,255)" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="rgb(200,220,255)" stop-opacity="0"/></linearGradient><linearGradient id="glintH" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="rgb(200,220,255)" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="rgb(200,220,255)" stop-opacity="0"/></linearGradient></defs><rect width="256" height="256" fill="url(#glintCore)"/><rect x="126.4" y="0" width="3.2" height="256" fill="url(#glintV)"/><rect x="51.2" y="126.6" width="153.6" height="2.8" fill="url(#glintH)"/></svg></span>';

  /* Full-art Mario / Luigi Pikachu: once the detail card has landed, a mushroom is launched out from behind the
     card's top edge, arcs under gravity, bounces down to rest on the floor and then walks side to side at an even
     pace, turning at the screen edges, like the power-up in the old side-scrollers. Red cap for Mario, green for
     Luigi. Drawn here as SVG after reference renders: a near-round glossy cap with big white discs cut by its edge,
     a short wide cream stem, tall eyes with a catchlight. One at a time; it leaves with the card. */
  let shroom = null, shroomN = 0;
  // cap: highlight, body, shade, rim
  const SHROOM_CAP = { red: ['#ff6f63', '#e41e17', '#b10f0b', '#6e0705'], green: ['#5fd46f', '#1e9a35', '#127526', '#0a4416'] };
  const shroomSVG = kind => {
    const n = ++shroomN, [hi, mid, lo, rim] = SHROOM_CAP[kind];
    // the cap: almost a sphere, flattened a touch underneath, its rim curling in over the stem
    const cap = 'M50 5C76 5 95 24 95 48c0 9-4 15-11 17-10 3-22 4-34 4s-24-1-34-4C9 63 5 57 5 48 5 24 24 5 50 5z';
    return `<svg viewBox="0 0 100 100"><defs>
      <radialGradient id="sc${n}" cx="38%" cy="26%" r="78%"><stop offset="0" stop-color="${hi}"/><stop offset=".42" stop-color="${mid}"/><stop offset=".82" stop-color="${lo}"/><stop offset="1" stop-color="${rim}"/></radialGradient>
      <radialGradient id="sd${n}" cx="42%" cy="30%" r="80%"><stop offset="0" stop-color="#ffffff"/><stop offset=".7" stop-color="#f3f1f4"/><stop offset="1" stop-color="#cfc9d2"/></radialGradient>
      <linearGradient id="ss${n}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e0c194"/><stop offset=".38" stop-color="#fff1d6"/><stop offset=".62" stop-color="#fbe6c2"/><stop offset="1" stop-color="#d3b17f"/></linearGradient>
      <linearGradient id="sv${n}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6b4a2a" stop-opacity=".45"/><stop offset=".3" stop-color="#6b4a2a" stop-opacity="0"/><stop offset=".85" stop-color="#6b4a2a" stop-opacity="0"/><stop offset="1" stop-color="#6b4a2a" stop-opacity=".25"/></linearGradient>
      <radialGradient id="sg${n}" cx="50%" cy="50%" r="50%"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
      <clipPath id="sk${n}"><path d="${cap}"/></clipPath></defs>
      <path d="M21 58c-3 13-2 25 3 32 3 4 10 6 26 6s23-2 26-6c5-7 6-19 3-32z" fill="url(#ss${n})"/>
      <path d="M21 58c-3 13-2 25 3 32 3 4 10 6 26 6s23-2 26-6c5-7 6-19 3-32z" fill="url(#sv${n})"/>
      <g fill="#1a1110"><ellipse cx="40" cy="78" rx="3.7" ry="8.4"/><ellipse cx="60" cy="78" rx="3.7" ry="8.4"/></g>
      <g fill="#fff" opacity=".9"><ellipse cx="40.4" cy="74.4" rx="1.4" ry="2.6"/><ellipse cx="60.4" cy="74.4" rx="1.4" ry="2.6"/></g>
      <path d="${cap}" fill="url(#sc${n})"/>
      <g clip-path="url(#sk${n})" fill="url(#sd${n})">
        <ellipse cx="50" cy="23" rx="24" ry="19"/>
        <ellipse cx="3" cy="42" rx="18" ry="23"/>
        <ellipse cx="97" cy="42" rx="18" ry="23"/>
      </g>
      <path d="M16 63c10 3 22 4 34 4s24-1 34-4" fill="none" stroke="${rim}" stroke-opacity=".5" stroke-width="2.4" stroke-linecap="round"/>
      <ellipse cx="33" cy="17" rx="10" ry="5" fill="url(#sg${n})" transform="rotate(-24 33 17)" opacity=".85"/>
    </svg>`;
  };
  function shroomStop() {
    if (!shroom) return;
    clearTimeout(shroom.t); cancelAnimationFrame(shroom.raf); shroom.el?.remove(); shroom = null;
  }
  // card: the detail view's .dcard; delay: wait for the card's zoom (opening) or crossfade (stepping) to finish
  function shroomFor(peek, card, name, delay) {
    shroomStop();
    const m = /^(마리오|루이지) 피카츄.*풀아트/.exec(name || '');
    if (!m || reduce || !card) return;
    const s = shroom = { t: 0, raf: 0, el: null };
    s.t = setTimeout(() => {
      if (shroom !== s || peek.hidden) return;
      const pr = peek.getBoundingClientRect(), cr = card.getBoundingClientRect();
      const size = Math.round(Math.max(44, Math.min(72, cr.width * 0.17)));
      const el = s.el = document.createElement('span');
      el.className = 'shroom'; el.setAttribute('aria-hidden', 'true');
      el.style.width = el.style.height = size + 'px';
      el.innerHTML = `<span class="shroom-shadow"></span><span class="shroom-body">${shroomSVG(m[1] === '루이지' ? 'green' : 'red')}</span>`;
      peek.appendChild(el);
      const body = el.querySelector('.shroom-body'), shadow = el.querySelector('.shroom-shadow');
      const floor = () => peek.scrollTop + peek.clientHeight - Math.max(20, Math.min(56, peek.clientWidth * 0.04)) - size;
      const lo = () => 12 + peek.scrollLeft, hi = () => peek.scrollLeft + peek.clientWidth - 12 - size;
      const g = size * 40, walk = size * 1.9;            // gravity and walking pace, in sizes per second
      // launch: from inside the card's top edge, up about two sizes above it, carried far enough sideways to clear
      // the card before it comes down (behind the card it would vanish)
      const top = cr.top - pr.top + peek.scrollTop;
      let x = cr.left - pr.left + cr.width * .5 - size / 2, y = top + size * .2;
      const rise = size * 2.3, vy0 = -Math.sqrt(2 * g * (rise + size * .2));
      const flight = (-vy0 + Math.sqrt(vy0 * vy0 + 2 * g * size * .2)) / g;     // time to come back to the top edge
      let vx = Math.max(walk * 2, (cr.width * .5 + size * .7) / flight), vy = vy0, dir = 1, phase = 'air', last = 0, bounces = 0;
      const squash = k => { body.style.animation = 'none'; void body.offsetWidth; body.style.animation = `shroomLand ${(.22 + k * .16).toFixed(2)}s cubic-bezier(.3, 1.6, .5, 1)`; body.style.setProperty('--sq', k.toFixed(2)); };
      const put = () => { el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; };
      put();
      const tick = now => {
        s.raf = requestAnimationFrame(tick);
        if (!last) { last = now; return; }
        // real time, so slow machines keep the pace; capped only for a tab coming back from the background
        const dt = Math.min(.25, (now - last) / 1000); last = now;
        const f = floor();
        if (phase === 'air') {
          vy += g * dt; y += vy * dt; x += dir * vx * dt;
          if (x > hi()) { x = hi(); dir = -1; } else if (x < lo()) { x = lo(); dir = 1; }
          if (y >= f && vy > 0) {                         // a bounce: lose about half the speed each time
            y = f; bounces++;
            const hit = Math.min(1, vy / (size * 22));
            vy = -vy * .5; vx = Math.max(walk, vx * .6);
            squash(hit);
            // about three bounces, each roughly a quarter the height of the last, then it walks
            if (Math.abs(vy) < size * 2.6 || bounces > 4) { vy = 0; vx = walk; phase = 'walk'; }
          }
          body.style.rotate = `${(dir * Math.max(-10, Math.min(10, vy / (size * 2.4)))).toFixed(1)}deg`;   // leans into the arc
        } else {                                         // on the floor: walk, turn at the edges
          y = f; x += dir * walk * dt;
          if (x > hi()) { x = hi(); dir = -1; } else if (x < lo()) { x = lo(); dir = 1; }
          body.style.rotate = `${(Math.sin(now / 1000 * 11) * 2.5).toFixed(2)}deg`;   // a little waddle
        }
        // the floor shadow: there only near the floor, smaller and fainter the higher it is
        const hgt = Math.max(0, f - y);
        shadow.style.opacity = Math.max(0, 1 - hgt / (size * 4)).toFixed(2);
        shadow.style.transform = `translateY(${hgt.toFixed(1)}px) scale(${Math.max(.35, 1 - hgt / (size * 7)).toFixed(2)})`;
        put();
      };
      s.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- Futuristic orbs (the 30th CELEBRATION Futuristic Rares: the FUTURISTIC BOX Pikachu ex promos 085/086 M-P and
     the set's 134/135 in Korean and Japanese; the English MEP 107/109 promos and 157/158 of 30th Celebration): eight
     type-energy spheres materialise one at a time, a fifth of a second apart and in random order, each at a random clear spot of
     the background: transparent at first, then slowly solid. They float weightless round the screen, keep inside the
     viewport, glance off each other and off the card (elastic, a little lossy) and never quite stop. One fixed layer
     under the detail's stage, so they pass behind the card and the facts; each sphere slightly soft. Reduced motion:
     none. */
  const ORB_TYPES = ['electric', 'fire', 'water', 'grass', 'fighting', 'ghost', 'steel', 'normal'];
  const ORB_SRC = t => `assets/fx/futuristic/${t}.webp`;
  // set id -> card codes with the effect (Korean/Japanese promos and 30th CELEBRATION, English promos and 30th Celebration)
  const ORB_CARDS = { promo: ['085/M-P', '086/M-P', 'MEP 107', 'MEP 109'], '960': ['134/103', '135/103'], '30th': ['157/128', '158/128'] };
  // a saved card with no set on it falls back to its code alone
  const hasOrbs = (code, set) => set ? (ORB_CARDS[set] || []).includes(code) : Object.values(ORB_CARDS).some(l => l.includes(code));
  const ORB_EVERY = .2, ORB_FADE = 1.4;            // seconds between births; seconds to fade in
  let orbs = null;
  function orbsStop() {
    if (!orbs) return;
    const o = orbs; orbs = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf);
    if (!o.el) return;
    o.el.style.opacity = '0';                      // fade with the detail rather than vanish
    setTimeout(() => o.el.remove(), 400);
  }
  // card: the detail view's .dcard; delay: wait for the card to land (opening) or fade in (stepping)
  function orbsFor(peek, card, code, set, delay) {
    orbsStop();
    if (!hasOrbs(code, set || '') || reduce || !card) return;
    const fig = card.closest('.peek-card') || card;
    const o = orbs = { t: 0, raf: 0, el: null };
    o.t = setTimeout(() => {
      if (orbs !== o || peek.hidden) return;
      const layer = o.el = document.createElement('div');
      layer.className = 'fx-orbs'; layer.setAttribute('aria-hidden', 'true');
      peek.appendChild(layer);
      const cr = fig.getBoundingClientRect();
      // phones: the card nearly fills the width, so the spheres are sized to the gutters beside it
      const gutter = Math.min(cr.left, innerWidth - cr.right), wide = Math.max(52, Math.min(120, cr.width * 0.26));
      const narrow = gutter < wide * 1.3, base = narrow ? Math.max(39, gutter * 1.04) : wide;
      const order = ORB_TYPES.slice().sort(() => Math.random() - .5);
      const list = order.map((t, i) => {
        const size = base * (narrow ? R(.88, 1.08) : R(.82, 1.14)), r = size / 2;
        const el = document.createElement('span');
        el.className = 'fx-orb';
        el.style.width = el.style.height = size.toFixed(1) + 'px';
        el.innerHTML = `<img src="${ORB_SRC(t)}" alt="" decoding="async" draggable="false">`;
        layer.appendChild(el);
        const a = R(0, Math.PI * 2), sp = R(34, 62);
        return { el, r, m: r * r, x: 0, y: 0, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
                 cruise: sp, rot: R(0, 360), spin: R(-24, 24), wob: R(0, 6.28), at: i * ORB_EVERY, live: false, age: 0 };
      });
      // a random spot on the background, clear of the card and of the spheres already there
      const place = (b, W, H, box) => {
        let best = null, bestGap = -Infinity;
        for (let k = 0; k < 40; k++) {
          const x = R(b.r, W - b.r), y = R(b.r, H - b.r);
          const qx = Math.max(box.left, Math.min(x, box.right)), qy = Math.max(box.top, Math.min(y, box.bottom));
          let gap = Math.hypot(x - qx, y - qy) - b.r - 8;
          for (const c of list) if (c.live) gap = Math.min(gap, Math.hypot(x - c.x, y - c.y) - b.r - c.r - 8);
          if (gap > bestGap) { bestGap = gap; best = [x, y]; }
          if (gap > 0) break;
        }
        [b.x, b.y] = best; b.live = true;
      };
      const show = b => {
        const k = Math.min(1, b.age / ORB_FADE), e = k * k * (3 - 2 * k);
        b.el.style.opacity = e.toFixed(3);
        b.el.style.transform = `translate(${(b.x - b.r).toFixed(1)}px, ${(b.y - b.r).toFixed(1)}px) rotate(${b.rot.toFixed(1)}deg) scale(${(.86 + .14 * e).toFixed(3)})`;
      };
      let last = 0, clock = 0, box = cr, boxAt = 0;
      const tick = now => {
        o.raf = requestAnimationFrame(tick);
        if (!last) { last = now; return; }
        // real time, cut into short fixed steps so a slow frame neither slows the drift nor lets a sphere skip through
        // the card; capped only for a tab coming back from the background
        const span = Math.min(.25, (now - last) / 1000); last = now;
        // the card moves (toss, tilt, scrolling on phones): re-read it a few times a second
        if (now - boxAt > 120) { box = fig.getBoundingClientRect(); boxAt = now; }
        const W = layer.clientWidth, H = layer.clientHeight, n = Math.ceil(span / (1 / 120));
        for (const b of list) if (!b.live && clock + span >= b.at) place(b, W, H, box);
        for (let k = 0; k < n; k++) step(span / n, W, H);
        for (const b of list) if (b.live) show(b);
      };
      const step = (dt, W, H) => {
        clock += dt;
        for (const b of list) {
          if (!b.live) continue;
          b.age += dt;
          // weightless drift: any knock bleeds back toward a slow cruise, and the heading wanders a touch
          const sp = Math.hypot(b.vx, b.vy) || 1, want = b.cruise + (sp - b.cruise) * Math.exp(-dt * 1.1);
          const turn = Math.sin(clock * .7 + b.wob) * .18 * dt, c = Math.cos(turn), s = Math.sin(turn);
          const nx = (b.vx * c - b.vy * s) / sp * want, ny = (b.vx * s + b.vy * c) / sp * want;
          b.vx = nx; b.vy = ny;
          b.x += b.vx * dt; b.y += b.vy * dt; b.rot += b.spin * dt;
          // the screen's edges
          if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx) * .9; }
          else if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx) * .9; }
          if (b.y < b.r) { b.y = b.r; b.vy = Math.abs(b.vy) * .9; }
          else if (b.y > H - b.r) { b.y = H - b.r; b.vy = -Math.abs(b.vy) * .9; }
          // the card
          const qx = Math.max(box.left, Math.min(b.x, box.right)), qy = Math.max(box.top, Math.min(b.y, box.bottom));
          let dx = b.x - qx, dy = b.y - qy, d = Math.hypot(dx, dy);
          if (d < b.r) {
            if (d === 0) {                         // inside the card: out by the nearest side that has room for it
              const room = [box.left, W - box.right, box.top, H - box.bottom].map(v => v >= b.r * 2);
              const e = [b.x - box.left, box.right - b.x, b.y - box.top, box.bottom - b.y].map((v, i) => room[i] ? v : Infinity);
              const k = e.indexOf(Math.min(...e));
              dx = [-1, 1, 0, 0][k]; dy = [0, 0, -1, 1][k]; d = 1;
              b.x = [box.left - b.r, box.right + b.r, b.x, b.x][k]; b.y = [b.y, b.y, box.top - b.r, box.bottom + b.r][k];
            } else { b.x = qx + dx / d * b.r; b.y = qy + dy / d * b.r; }
            const ux = dx / d, uy = dy / d, vn = b.vx * ux + b.vy * uy;
            if (vn < 0) { b.vx -= 1.9 * vn * ux; b.vy -= 1.9 * vn * uy; b.spin += vn * .08; }
          }
        }
        // sphere on sphere: an elastic knock weighted by size
        for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length; j++) {
          const a = list[i], b = list[j];
          if (!a.live || !b.live) continue;
          const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = a.r + b.r;
          if (d >= min || d === 0) continue;
          const ux = dx / d, uy = dy / d, over = min - d, ta = b.m / (a.m + b.m), tb = a.m / (a.m + b.m);
          a.x -= ux * over * ta; a.y -= uy * over * ta; b.x += ux * over * tb; b.y += uy * over * tb;
          const rel = (b.vx - a.vx) * ux + (b.vy - a.vy) * uy;
          if (rel >= 0) continue;
          const jmp = -1.9 * rel / (1 / a.m + 1 / b.m);
          a.vx -= jmp / a.m * ux; a.vy -= jmp / a.m * uy; b.vx += jmp / b.m * ux; b.vy += jmp / b.m * uy;
          a.spin -= rel * .05; b.spin += rel * .05;
        }
        for (const b of list) b.spin *= Math.exp(-dt * .4);
      };
      o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- Ancient Mew mural (the 「뮤츠의 역습 EVOLUTION」 theatre gift, No.151): a gold glyph wall is carved into the
     background at half strength, one character at a time. Carving starts at a few random spots and spreads; each glyph
     (a connected run of ink in the art) starts when the spreading front reaches it, a little early or late, and is cut
     from the side the front came from. A glyph first shows as a soft blur, then settles sharp through a fine grain, each
     grain of the stone opening at its own moment. Once carved, tiny flecks of gold glint on the lines and letters. One
     fixed layer under the detail's stage. Reduced motion: the finished wall, still, no glints. */
  const MURAL_CARDS = { promo: ['No.151'] };
  const hasMural = (code, set) => set ? (MURAL_CARDS[set] || []).includes(code) : Object.values(MURAL_CARDS).some(l => l.includes(code));
  // carving spots; seconds for the front to cross what is on screen; seconds one grain takes from blur to sharp
  const MURAL_SEEDS = 6, MURAL_SPREAD = 9, MURAL_CUT = 1.2;
  let mural = null;
  function muralStop() {
    if (!mural) return;
    const o = mural; mural = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.fit) removeEventListener('resize', o.fit);
    if (!o.el) return;
    o.el.style.opacity = '0';
    setTimeout(() => o.el.remove(), 400);
  }
  function muralFor(peek, card, code, set, delay) {
    muralStop();
    if (!hasMural(code, set || '') || !card) return;
    const fig = card.closest('.peek-card') || card;
    const o = mural = { t: 0, raf: 0, el: null, fit: null };
    const small = innerWidth < 900, img = new Image();
    img.decoding = 'async';
    img.src = small ? 'assets/fx/mural/mural-s.webp' : 'assets/fx/mural/mural.webp';
    o.t = setTimeout(() => (img.decode ? img.decode() : Promise.resolve()).catch(() => {}).then(() => {
      if (mural !== o || peek.hidden || !img.naturalWidth) return;
      const layer = o.el = document.createElement('div');
      layer.className = 'fx-mural'; layer.setAttribute('aria-hidden', 'true');
      const wall = document.createElement('canvas'), glint = document.createElement('canvas');
      wall.className = 'fx-mural-wall';
      layer.append(wall, glint);
      peek.appendChild(layer);
      const wx = wall.getContext('2d'), gx = glint.getContext('2d');
      const iw = img.naturalWidth, ih = img.naturalHeight;
      // the facts beside (or under) the card: the wall thins out behind them so the text stays easy to read
      const info = (fig.closest('.peek-stage') || peek).querySelector('.peek-info');
      let box = null;
      const readBox = () => {
        const b = info && info.getBoundingClientRect(), nb = b && b.width ? { l: b.left, t: b.top, r: b.right, b: b.bottom } : null;
        const moved = !box !== !nb || (nb && (Math.abs(nb.l - box.l) > 1 || Math.abs(nb.t - box.t) > 1 || Math.abs(nb.b - box.b) > 1));
        box = nb; return moved;
      };
      readBox();

      // the art at map scale: how much ink each spot holds, then every glyph as one connected run of ink
      const MW = small ? 560 : 820, MH = Math.round(MW * ih / iw), N = MW * MH;
      const mc = document.createElement('canvas'); mc.width = MW; mc.height = MH;
      const mx = mc.getContext('2d', { willReadFrequently: true });
      mx.drawImage(img, 0, 0, MW, MH);
      const px = mx.getImageData(0, 0, MW, MH).data, ink = new Uint8Array(N), solid = new Uint8Array(N), spots = [];
      for (let i = 0; i < N; i++) { ink[i] = px[i * 4 + 3]; if (ink[i] > 170) spots.push(i); }
      // a spot counts as part of a glyph if it or a neighbour is solid ink: closes hairline breaks inside one letter
      for (let i = 0; i < N; i++) if (ink[i] > 110) {
        const x = i % MW; solid[i] = 1;
        if (x > 0) solid[i - 1] = 1; if (x < MW - 1) solid[i + 1] = 1;
        if (i >= MW) solid[i - MW] = 1; if (i < N - MW) solid[i + MW] = 1;
      }
      const lab = new Int32Array(N).fill(-1), queue = new Int32Array(N), glyphs = [];
      for (let i = 0; i < N; i++) if (solid[i] && lab[i] < 0) {
        const g = glyphs.length; let h = 0, tl = 0, x0 = MW, y0 = MH, x1 = 0, y1 = 0;
        queue[tl++] = i; lab[i] = g;
        while (h < tl) {
          const j = queue[h++], x = j % MW, y = (j / MW) | 0;
          if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
          for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
            const xx = x + dx, yy = y + dy;
            if (xx < 0 || yy < 0 || xx >= MW || yy >= MH) continue;
            const k = yy * MW + xx;
            if (solid[k] && lab[k] < 0) { lab[k] = g; queue[tl++] = k; }
          }
        }
        glyphs.push({ x0, y0, x1, y1 });
      }

      let W = 0, H = 0, dpr = 1, s = 1, ox = 0, oy = 0;
      const soft = document.createElement('canvas'), sx = soft.getContext('2d');
      // the art covers the screen (cropped, never stretched)
      const fit = () => {
        W = layer.clientWidth; H = layer.clientHeight; dpr = Math.min(1.5, devicePixelRatio || 1);
        for (const c of [wall, glint, soft]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
        s = Math.max(W / iw, H / ih); ox = (W - iw * s) / 2; oy = (H - ih * s) / 2;
      };
      fit();
      const toScreen = i => [ox + ((i % MW) + Math.random()) / MW * iw * s, oy + (((i / MW) | 0) + Math.random()) / MH * ih * s];

      // the carving spots, spread over the part of the art that is on screen (map units)
      const vl = Math.max(0, -ox / (iw * s) * MW), vr = Math.min(MW, (W - ox) / (iw * s) * MW);
      const vt = Math.max(0, -oy / (ih * s) * MH), vb = Math.min(MH, (H - oy) / (ih * s) * MH);
      const vel = Math.hypot(vr - vl, vb - vt) / MURAL_SPREAD;   // map units a second
      const seeds = [];
      for (let i = 0; i < MURAL_SEEDS; i++) {
        let best = null, bestGap = -1;
        for (let k = 0; k < 24; k++) {
          const p = [vl + (vr - vl) * R(.06, .94), vt + (vb - vt) * R(.08, .92)];
          const gap = seeds.reduce((g, q) => Math.min(g, Math.hypot(p[0] - q.x, p[1] - q.y)), Infinity);
          if (gap > bestGap) { bestGap = gap; best = p; }
        }
        seeds.push({ x: best[0], y: best[1], at: i * .4 + R(0, .25) });
      }
      // each glyph: the moment the front reaches it, the point it is entered from, then a short cut across it
      for (const g of glyphs) {
        let tt = Infinity;
        for (const sd of seeds) {
          const ex = Math.max(g.x0, Math.min(sd.x, g.x1)), ey = Math.max(g.y0, Math.min(sd.y, g.y1));
          const at = sd.at + Math.hypot(ex - sd.x, ey - sd.y) / vel;
          if (at < tt) { tt = at; g.ex = ex; g.ey = ey; }
        }
        g.start = tt + R(-.2, .7);
      }
      // the moment each grain starts to show (a little grain-to-grain scatter is what makes it read as cut stone)
      const T = new Float32Array(N), cutVel = vel * 2.4;
      let end = 0;
      for (let i = 0; i < N; i++) {
        const x = i % MW, y = (i / MW) | 0, grain = Math.random() * .34;
        let at;
        if (lab[i] >= 0) { const g = glyphs[lab[i]]; at = g.start + Math.hypot(x - g.ex, y - g.ey) / cutVel; }
        else {                                       // the faint stone between glyphs follows the front, a beat behind
          at = Infinity;
          for (const sd of seeds) at = Math.min(at, sd.at + Math.hypot(x - sd.x, y - sd.y) / vel);
          at += .5;
        }
        T[i] = at + grain;
        if (x >= vl && x < vr && y >= vt && y < vb && T[i] > end) end = T[i];
      }
      end += MURAL_CUT;

      // two masks at map scale: sharp (late in each grain's cut) and soft (the blur that comes first)
      const mSharp = document.createElement('canvas'), mSoft = document.createElement('canvas');
      mSharp.width = mSoft.width = MW; mSharp.height = mSoft.height = MH;
      const msx = mSharp.getContext('2d'), mfx = mSoft.getContext('2d');
      const dSharp = msx.createImageData(MW, MH), dSoft = mfx.createImageData(MW, MH);
      // a blurred copy of the art: drawn small and scaled back up
      const blur = document.createElement('canvas');
      blur.width = Math.max(1, Math.round(iw / 7)); blur.height = Math.max(1, Math.round(ih / 7));
      blur.getContext('2d').drawImage(img, 0, 0, blur.width, blur.height);
      let shown = -1;
      const drawWall = t => {
        wx.setTransform(dpr, 0, 0, dpr, 0, 0);
        wx.globalCompositeOperation = 'source-over';
        wx.clearRect(0, 0, W, H);
        if (t >= end) wx.drawImage(img, ox, oy, iw * s, ih * s);
        else {
          const A = dSharp.data, B = dSoft.data;
          for (let i = 0, j = 3; i < N; i++, j += 4) {
            const p = (t - T[i]) / MURAL_CUT;
            if (p <= 0) { A[j] = 0; B[j] = 0; }
            else if (p >= 1) { A[j] = 255; B[j] = 0; }
            else { const a = p < .38 ? 0 : (p - .38) / .62; A[j] = a * a * (3 - 2 * a) * 255; B[j] = Math.sin(Math.PI * p) * 175; }
          }
          msx.putImageData(dSharp, 0, 0); mfx.putImageData(dSoft, 0, 0);
          // sharp: the art kept where its grains have settled (mask unsmoothed, so the settling reads as grain)
          wx.imageSmoothingEnabled = false;
          wx.drawImage(mSharp, ox, oy, iw * s, ih * s);
          wx.imageSmoothingEnabled = true;
          wx.globalCompositeOperation = 'source-in';
          wx.drawImage(img, ox, oy, iw * s, ih * s);
          // soft: the blurred art where grains are mid-cut, laid in under the sharp
          sx.setTransform(dpr, 0, 0, dpr, 0, 0);
          sx.globalCompositeOperation = 'source-over';
          sx.clearRect(0, 0, W, H);
          sx.drawImage(mSoft, ox, oy, iw * s, ih * s);
          sx.globalCompositeOperation = 'source-in';
          sx.drawImage(blur, ox, oy, iw * s, ih * s);
          wx.globalCompositeOperation = 'destination-over';
          wx.drawImage(soft, 0, 0, W, H);
        }
        if (box) {                                   // a soft oval veil cut out of the wall behind the facts
          const cx = (box.l + box.r) / 2, cy = (box.t + box.b) / 2, rx = (box.r - box.l) / 2 + 70, ry = (box.b - box.t) / 2 + 60;
          wx.globalCompositeOperation = 'destination-out';
          wx.save(); wx.translate(cx, cy); wx.scale(rx, ry);
          const g = wx.createRadialGradient(0, 0, 0, 0, 0, 1);
          g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(.62, 'rgba(0,0,0,.48)'); g.addColorStop(1, 'rgba(0,0,0,0)');
          wx.fillStyle = g; wx.beginPath(); wx.arc(0, 0, 1, 0, Math.PI * 2); wx.fill();
          wx.restore();
        }
        wx.globalCompositeOperation = 'source-over';
        shown = t;
      };
      const quiet = (x, y) => box && x > box.l - 24 && x < box.r + 24 && y > box.t - 20 && y < box.b + 20;
      let clock = 0;
      o.fit = () => { fit(); readBox(); drawWall(reduce ? Infinity : clock); };
      addEventListener('resize', o.fit);
      if (reduce) { drawWall(Infinity); return; }

      // one soft gold fleck, drawn once and stamped
      const fleck = document.createElement('canvas'); fleck.width = fleck.height = 32;
      { const c = fleck.getContext('2d'), g = c.createRadialGradient(16, 16, 0, 16, 16, 16);
        g.addColorStop(0, 'rgba(255,254,246,1)'); g.addColorStop(.3, 'rgba(255,240,190,1)');
        g.addColorStop(.55, 'rgba(240,186,84,.35)'); g.addColorStop(1, 'rgba(232,176,72,0)');
        c.fillStyle = g; c.fillRect(0, 0, 32, 32); }
      const flecks = [], want = () => Math.round(Math.max(120, Math.min(420, W * H / 3600)));
      const glints = () => {
        gx.setTransform(dpr, 0, 0, dpr, 0, 0);
        gx.clearRect(0, 0, W, H);
        gx.globalCompositeOperation = 'lighter';
        for (const f of flecks) {
          const k = f.age / f.life, e = f.dust ? (1 - k) * (1 - k) : Math.pow(Math.sin(Math.PI * k), 2);
          const tw = f.dust ? 1 : .75 + .25 * Math.sin(f.age * f.flick);
          gx.globalAlpha = Math.max(0, e * tw * f.peak);
          const z = f.size * (f.dust ? 1 : .6 + .4 * e);
          gx.drawImage(fleck, f.x - z, f.y - z, z * 2, z * 2);
          if (f.star && e > .4) {                   // the odd bright one throws a tiny four-point glint
            gx.globalAlpha = (e - .4) / .6 * .8 * f.peak;
            gx.fillStyle = '#fff4d6';
            const L = z * 3;
            gx.fillRect(f.x - L, f.y - .4, L * 2, .8); gx.fillRect(f.x - .4, f.y - L, .8, L * 2);
          }
        }
        gx.globalAlpha = 1;
      };
      let last = 0;
      const tick = now => {
        o.raf = requestAnimationFrame(tick);
        if (!last) { last = now; return; }
        const dt = Math.min(.1, (now - last) / 1000); last = now; clock += dt;
        const t = clock, cutting = t < end;
        // phones scroll the facts under the fixed wall: follow them
        if (readBox() && !cutting) drawWall(Infinity);
        if (cutting) drawWall(t);
        else if (shown !== Infinity) drawWall(Infinity);
        const onScreen = (x, y) => x >= 0 && y >= 0 && x <= W && y <= H && !quiet(x, y);
        // a fine grit lifts off the glyphs being cut
        if (cutting) for (let k = 0; k < 50 && spots.length; k++) {
          const i = spots[(Math.random() * spots.length) | 0], p = (t - T[i]) / MURAL_CUT;
          if (p < .15 || p > .7) continue;
          const [x, y] = toScreen(i);
          if (!onScreen(x, y) || Math.random() > .35) continue;
          const a = R(0, Math.PI * 2);
          flecks.push({ x, y, vx: Math.cos(a) * R(3, 10), vy: Math.sin(a) * R(3, 10) - R(2, 8), size: R(1, 2), life: R(.4, .8), age: 0, peak: R(.5, .85), dust: true });
        }
        // the standing glints: keep a fine scatter alive on carved lines and letters
        let live = 0;
        for (const f of flecks) if (!f.dust) live++;
        for (let k = 0; k < 12 && live < want() && spots.length; k++) {
          const i = spots[(Math.random() * spots.length) | 0];
          if (t < T[i] + MURAL_CUT) continue;
          const [x, y] = toScreen(i);
          if (!onScreen(x, y)) continue;
          flecks.push({ x, y, vx: 0, vy: 0, size: R(1.6, 3.4), life: R(.8, 2.2), age: 0, peak: R(.8, 1), flick: R(14, 30), star: Math.random() < .2, dust: false });
          live++;
        }
        for (let i = flecks.length - 1; i >= 0; i--) {
          const f = flecks[i];
          f.age += dt; f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= .94; f.vy *= .94;
          if (f.age >= f.life) flecks.splice(i, 1);
        }
        glints();
      };
      drawWall(0);
      o.raf = requestAnimationFrame(tick);
    }), delay);
  }

  /* --- Arceus V sunlight (the 「아르세우스 초극의 시공으로」 theatre gift 029/SV-P, and the 267/S-P and SWSH204 Arceus V promos): white daylight pours down from just
     above the top of the screen, toward its right. From that point a bundle of rays falls steeply and fans out toward the
     lower left: a few broad, hazy shafts and many thin bright streaks, near white at the source and thinning to a cream
     haze as they fall. Each ray breathes brighter and dimmer and sways a hair, out of step with the others; a few specks
     of dust drift and catch the light. All CSS (opacity and transform only). One fixed layer under the detail's stage.
     Reduced motion: the light, still. */
  // the Arceus V promos: 029/SV-P (Korean), 267/S-P (Japanese print in the Korean/Japanese dex), SWSH204 (English)
  const SUN_CARDS = { promo: ['029/SV-P', '267/S-P 일본판', 'SWSH204'] };
  const hasSun = (code, set) => set ? (SUN_CARDS[set] || []).includes(code) : Object.values(SUN_CARDS).some(l => l.includes(code));
  let sun = null;
  function sunStop() {
    if (!sun) return;
    const o = sun; sun = null;
    clearTimeout(o.t);
    if (!o.el) return;
    o.el.classList.remove('is-on');
    setTimeout(() => o.el.remove(), 900);
  }
  function sunFor(peek, card, code, set, delay) {
    sunStop();
    if (!hasSun(code, set || '') || !card) return;
    const o = sun = { t: 0, el: null };
    o.t = setTimeout(() => {
      if (sun !== o || peek.hidden) return;
      const layer = o.el = document.createElement('div');
      layer.className = 'fx-sun'; layer.setAttribute('aria-hidden', 'true');
      const W = innerWidth, H = innerHeight, sx = W * (W > H ? .74 : .8), sy = -Math.max(W, H) * .08;
      layer.style.setProperty('--sx', sx.toFixed(0) + 'px'); layer.style.setProperty('--sy', sy.toFixed(0) + 'px');
      // rays: angle off the vertical toward the lower left (deg), width (vmax), strength, blur (px)
      const ray = (a, w, k, b, cls) =>
        `<i class="fx-sun-ray${cls}" style="--a:${a.toFixed(1)}deg;--w:${w.toFixed(2)}vmax;--k:${k.toFixed(2)};--b:${b}px;--p:${R(5, 10).toFixed(1)}s;--d:${R(-10, 0).toFixed(1)}s"></i>`;
      let rays = '';
      for (const [a, w, k] of [[4, 34, .5], [17, 42, .42], [30, 30, .34]]) rays += ray(a + R(-2, 2), w * R(.9, 1.1), k, 26, ' is-haze');
      for (let i = 0; i < 14; i++) {
        const a = -6 + i * 3.4 + R(-1.4, 1.4);
        rays += ray(a, R(1.2, 6.5), R(.6, 1) * (1 - Math.abs(a - 14) / 70), Math.round(R(2, 7)), '');
      }
      // dust in the light: scattered down the fan
      let motes = '';
      for (let i = 0; i < 18; i++) {
        const a = R(-4, 36) * Math.PI / 180, d = Math.max(W, H) * R(.18, .85);
        const x = sx - Math.sin(a) * d, y = sy + Math.cos(a) * d;
        if (x < 0 || x > W || y < 0 || y > H) continue;
        motes += `<b class="fx-sun-mote" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;--z:${R(1.4, 3).toFixed(1)}px;--p:${R(9, 16).toFixed(1)}s;--d:${R(-16, 0).toFixed(1)}s;--dx:${R(-22, 22).toFixed(0)}px;--dy:${R(14, 40).toFixed(0)}px"></b>`;
      }
      layer.innerHTML = `<div class="fx-sun-src" style="left:${sx.toFixed(0)}px;top:${sy.toFixed(0)}px"><i class="fx-sun-glow"></i>${rays}</div>${motes}`;
      peek.appendChild(layer);
      requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add('is-on')));
    }, delay);
  }

  // where a thing rests in the detail, whatever the card's own tilt or landing move and however far the detail is scrolled
  const restBox = (el, peek) => { let x = 0, y = 0; for (let e = el; e && e !== peek; e = e.offsetParent) { x += e.offsetLeft; y += e.offsetTop; } return { l: x, t: y, r: x + el.offsetWidth, b: y + el.offsetHeight }; };

  /* --- Kuma's paw (Jewelry Bonney EB04-001 P1): a warm orange light comes up behind the card, then the pad of Kuma's
     palm slowly surfaces in it, and last, faint inside the pad, the shape of the family: Kuma, Ginny and little Bonney.
     The card would hide them if the paw sat dead centre, so it slides out from behind the card to the open side: to the
     right on a wide screen, below on a phone. The light breathes very slowly. Reduced motion: everything just fades in. */
  const PAW_CARDS = { eb04: ['EB04-001 P1'] };
  const hasPaw = (code, set) => set ? (PAW_CARDS[set] || []).includes(code) : Object.values(PAW_CARDS).some(l => l.includes(code));
  const PAW_RATIO = 840 / 812;                                     // height / width of paw.webp
  let paw = null;
  function pawStop() {
    if (!paw) return;
    const o = paw; paw = null;
    clearTimeout(o.t); if (o.fit) removeEventListener('resize', o.fit);
    if (!o.el) return;
    o.el.classList.add('is-off');
    setTimeout(() => o.el.remove(), 500);
  }
  function pawFor(peek, card, code, set, delay) {
    pawStop();
    if (!hasPaw(code, set || '') || !card) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info');
    const o = paw = { t: 0, el: null, fit: null };
    const imgs = ['light', 'paw', 'family'].map(n => { const im = new Image(); im.src = `assets/fx/paw/${n}.webp?v=4`; im.alt = ''; im.className = `fx-paw-${n}`; return im; });
    o.t = setTimeout(() => Promise.all(imgs.map(im => im.decode().catch(() => {}))).then(() => {
      if (paw !== o || peek.hidden) return;
      const layer = o.el = document.createElement('div');
      layer.className = 'fx-paw'; layer.setAttribute('aria-hidden', 'true');
      const box = document.createElement('div');
      box.className = 'fx-paw-box'; box.append(...imgs); layer.append(box);
      o.fit = () => {
        const c = restBox(fig, peek), f = info && restBox(info, peek), W = peek.clientWidth, H = peek.clientHeight;
        let w, x, y;
        const side = !f || f.l >= c.r;
        layer.classList.toggle('is-side', side);
        if (side) {                                // the facts beside the card
          w = Math.min(H * .97 / PAW_RATIO, (W - c.r) * 1.28);
          x = c.r - w * .24; y = (c.t + c.b) / 2 - w * PAW_RATIO * .52;
        } else {                                               // the facts under it
          w = Math.min(W * .97, 620);
          x = (W - w) / 2; y = c.b - w * PAW_RATIO * .17;
        }
        layer.style.height = `${Math.max(H, peek.scrollHeight)}px`;
        box.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${w.toFixed(1)}px;height:${(w * PAW_RATIO).toFixed(1)}px`;
        // the lamp right behind the card, spilling out past its edges
        for (const [k, v] of [['--cx', (c.l + c.r) / 2], ['--cy', (c.t + c.b) / 2], ['--cw', (c.r - c.l) * 1.02], ['--ch', (c.b - c.t) * .9]]) layer.style.setProperty(k, `${v.toFixed(0)}px`);
        layer.style.setProperty('--x', `${(x + w / 2).toFixed(0)}px`); layer.style.setProperty('--y', `${(y + w * PAW_RATIO * .55).toFixed(0)}px`);
      };
      o.fit(); addEventListener('resize', o.fit);
      peek.appendChild(layer);
      requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add('is-on')));
    }), delay);
  }

  /* --- The memory film (Sanji & Pudding, EB02-035 P1): their last kiss, which Pudding then cuts out of his memory.
     The page behind the card slowly turns into an old print (warm tone, soft edges, grain, the odd scratch), and behind the
     card a strip of 35 mm film starts to run. It goes faster and faster until the frames are one smear, and then, as
     wheels do on film, it seems to slow down: the frames come out of the blur almost standing, and go on drifting by
     for as long as the detail is open. The frames hold no pictures any more, only soft shadows of the two of them, cut
     from registered cards: all of Pudding's, and of Sanji's only those in the white suit (assets/fx/film/frames.webp,
     4 x 3). A projector is heard with the rush and gives way to a music box.
     Everything lies under the card and the text. Reduced motion: the still print, and the strip standing still, and only the music box. */
  const FILM_CARDS = { eb02: ['EB02-035 P1'] };
  const hasFilm = (code, set) => set ? (FILM_CARDS[set] || []).includes(code) : Object.values(FILM_CARDS).some(l => l.includes(code));
  // speeds in frames of film per second: in at `v0`, up to `v1` after `rush` s; then the apparent speed falls from `v2` to `v3`
  const FILM = { v0: 5, v1: 46, rush: 1.15, v2: 2.6, v3: .2, calm: .95, clear: 1.7, cols: 4, rows: 3 };
  let film = null, filmTile = '', filmArt = null;
  function filmStop() {
    if (!film) return;
    const o = film; film = null;
    clearTimeout(o.t); clearInterval(o.iv); cancelAnimationFrame(o.raf); if (o.off) o.off();
    if (o.btn) o.btn.remove();
    sndHush(o, .6);
    o.els.forEach(e => e.classList.add('is-off'));
    setTimeout(() => o.els.forEach(e => e.remove()), 500);
  }
  // a tile of film grain, made once
  function filmGrain() {
    if (filmTile) return filmTile;
    const v = document.createElement('canvas'), n = 200; v.width = v.height = n;
    const x = v.getContext('2d'), im = x.createImageData(n, n);
    for (let i = 0; i < im.data.length; i += 4) { const g = (Math.random() + Math.random() + Math.random()) / 3; im.data[i] = 70; im.data[i + 1] = 46; im.data[i + 2] = 28; im.data[i + 3] = Math.max(0, g - .42) * 230; }
    x.putImageData(im, 0, 0);
    return filmTile = `url(${v.toDataURL()})`;
  }
  // one frame of the strip (three perforations high) with shadow number `i` of the sheet in its window
  function filmCell(w, p, dpr, art, i) {
    const v = document.createElement('canvas'); v.width = Math.round(w * dpr); v.height = Math.round(p * dpr);
    const x = v.getContext('2d'); x.scale(v.width / w, v.height / p);
    const mm = w / 35, rr = (a, b, c, d, r) => { x.beginPath(); if (x.roundRect) x.roundRect(a, b, c, d, r); else x.rect(a, b, c, d); };
    const gloss = x.createLinearGradient(0, 0, w, 0);
    [[0, '#57392a'], [.02, '#3d281f'], [.13, '#33211a'], [.5, '#3d281f'], [.87, '#33211a'], [.975, '#493023'], [1, '#2a1b14']].forEach(s => gloss.addColorStop(...s));
    x.fillStyle = gloss; x.fillRect(0, 0, w, p);
    const pw = 24.4 * mm, ph = p - 1.5 * mm, px = (w - pw) / 2, py = .75 * mm;
    x.globalCompositeOperation = 'destination-out'; rr(px, py, pw, ph, .7 * mm); x.fill();
    x.globalCompositeOperation = 'source-over'; x.save(); rr(px, py, pw, ph, .7 * mm); x.clip();
    const lit = x.createRadialGradient(w / 2, p / 2, pw * .1, w / 2, p / 2, pw * .62);
    lit.addColorStop(0, '#f0d5a8'); lit.addColorStop(.6, '#e2bd8b'); lit.addColorStop(1, '#b98a5c'); x.fillStyle = lit; x.fillRect(px, py, pw, ph);
    if (art) {
      const sw = art.naturalWidth / FILM.cols, sh = art.naturalHeight / FILM.rows;
      x.imageSmoothingQuality = 'high'; x.globalAlpha = .69; x.drawImage(art, i % FILM.cols * sw, Math.floor(i / FILM.cols) * sh, sw, sh, px, py, pw, ph); x.globalAlpha = 1;
    }
    x.restore();
    x.strokeStyle = 'rgb(240 206 158 / .2)'; x.lineWidth = .75; rr(px, py, pw, ph, .7 * mm); x.stroke();
    const hw = 2.8 * mm, hh = 1.98 * mm;
    for (let k = 0; k < 3; k++) for (const hx of [1.35 * mm, w - 1.35 * mm - hw]) {
      const hy = (k + .5) * p / 3 - hh / 2;
      x.globalCompositeOperation = 'destination-out'; rr(hx, hy, hw, hh, .5 * mm); x.fill();
      x.globalCompositeOperation = 'source-over'; rr(hx, hy, hw, hh, .5 * mm); x.stroke();
    }
    return v;
  }
  /* what is heard: a real projector (the first seconds of it, dying away as the film calms down) and, coming up through
     it, a music box: a slow tune of our own, warm and a little worn, on an endless loop. The loop was rendered with a
     strip of itself on both sides (`pre` s), so it runs inside the file and no encoder padding is ever heard. */
  const FILM_SND = { hold: 2, gone: 7.5, box: 1.8, full: 5.4, pre: .2, loop: 61.9354875, loud: .5, soft: .34 };
  // `o.at` is when the strip began; switched on later than that, the speaker only brings the music box
  function filmPlay(o) {
    sndHush(o, .1);
    const take = o.take, ok = () => film === o && take === o.take && soundOn(), past = () => (performance.now() - o.at) / 1000;
    const voice = (buf, at, from, loop) => {
      const src = bellCtx.createBufferSource(), g = bellCtx.createGain();
      src.buffer = buf; src.connect(g); g.connect(bellCtx.destination); g.gain.setValueAtTime(0, bellCtx.currentTime);
      if (loop) { src.loop = true; src.loopStart = FILM_SND.pre; src.loopEnd = FILM_SND.pre + FILM_SND.loop; }
      src.start(at, from); o.snd.push({ src, g }); return g.gain;
    };
    try {
      bellWake();
      const rush = !!o.at && past() < 1;
      if (rush) sndLoad('film/projector').then(buf => {
        const p = past(), t = bellCtx.currentTime, S = FILM_SND;
        if (!ok() || p > S.hold || bellCtx.state !== 'running') return;
        const v = voice(buf, 0, p);
        v.linearRampToValueAtTime(S.loud, t + .12); v.setValueAtTime(S.loud, t + S.hold - p);
        v.setTargetAtTime(0, t + S.hold - p, (S.gone - S.hold) / 3.2);
      }).catch(() => {});
      sndLoad('film/musicbox').then(buf => {
        if (!ok()) return;
        const S = FILM_SND, t = bellCtx.currentTime + (rush ? Math.max(0, S.box - past()) : 0), v = voice(buf, t, S.pre, true);      // the tune begins as the projector starts to fade
        v.setValueAtTime(0, t); v.linearRampToValueAtTime(S.soft, t + (rush ? S.full - S.box : 1.6));
      }).catch(() => {});
    } catch { /* no Web Audio here: the film runs silently */ }
  }
  function filmFor(peek, card, code, set, delay) {
    filmStop();
    if (!hasFilm(code, set || '') || !card) return;
    const o = film = { t: 0, iv: 0, raf: 0, els: [], off: null, btn: null, snd: [], take: 0, at: 0 };
    const make = cls => { const e = document.createElement('div'); e.className = cls; e.setAttribute('aria-hidden', 'true'); peek.append(e); o.els.push(e); return e; };
    if (!filmArt) { filmArt = new Image(); filmArt.src = 'assets/fx/film/frames.webp?v=4'; }
    const ready = filmArt.decode().then(() => filmArt, () => { filmArt = null; return null; });
    const noisy = !!(window.AudioContext || window.webkitAudioContext);
    if (noisy) {
      o.btn = soundButton(peek, '소리', on => on ? filmPlay(o) : sndHush(o, .3));
      if (soundOn()) { try { bellWake(); if (!reduce) sndLoad('film/projector').catch(() => {}); sndLoad('film/musicbox').catch(() => {}); } catch { /* no Web Audio */ } }
      o.off = sndAway();
    }
    o.t = setTimeout(() => ready.then(art => {
      if (film !== o || peek.hidden) return;
      const tone = make('fx-film fx-film-tone'), light = make('fx-film fx-film-light'), both = [tone, light];
      tone.innerHTML = '<div class="fx-film-view"><div class="fx-film-sheet"><i class="fx-film-grain"></i></div></div>';
      light.innerHTML = '<div class="fx-film-view"></div>';
      tone.querySelector('.fx-film-grain').style.backgroundImage = filmGrain();
      // sticky starts below the scroller's own padding, so the view is pulled up over it
      const size = () => { const pt = getComputedStyle(peek).paddingTop; both.forEach(e => { e.style.height = '0'; e.firstElementChild.style.top = `-${pt}`; }); const h = Math.max(peek.clientHeight, peek.scrollHeight); both.forEach(e => e.style.height = `${h}px`); };
      size();
      let run = filmStrip(o, peek, card, art, make, 0), w0 = peek.clientWidth, h0 = peek.clientHeight, rt = 0;
      const onSize = () => { size(); clearTimeout(rt); rt = setTimeout(() => {
        if (film !== o || (peek.clientWidth === w0 && Math.abs(peek.clientHeight - h0) < 120)) return;      // a phone's address bar is not a resize
        w0 = peek.clientWidth; h0 = peek.clientHeight; cancelAnimationFrame(o.raf); run.remove(); o.els = o.els.filter(e => e !== run);
        run = filmStrip(o, peek, card, art, make, 9);
      }, 180); };
      const off = o.off; addEventListener('resize', onSize); o.off = () => { if (off) off(); clearTimeout(rt); removeEventListener('resize', onSize); };
      void tone.offsetWidth; both.forEach(e => e.classList.add('is-on'));
      if (!reduce) o.at = performance.now();
      if (noisy && soundOn()) filmPlay(o);
      if (reduce) return;

      // scratches and dust: something small passes through the gate now and then, for a frame or two
      const dust = tone.querySelector('.fx-film-sheet'), glow = light.firstElementChild, R = Math.random;
      o.iv = setInterval(() => {
        if (document.hidden || R() < .35) return;
        const e = document.createElement('i'), line = R() < .5;
        e.className = line ? 'fx-film-scratch' : 'fx-film-dust';
        e.style.left = `${(R() * 98 + 1).toFixed(1)}%`;
        if (line) e.style.opacity = (.25 + R() * .4).toFixed(2);
        else { e.style.top = `${(R() * 94 + 2).toFixed(1)}%`; e.style.width = `${(2 + R() * 3).toFixed(1)}px`; e.style.height = `${(R() < .3 ? 12 + R() * 16 : 2 + R() * 3).toFixed(1)}px`; e.style.rotate = `${R() * 180 | 0}deg`; }
        (line ? glow : dust).append(e);
        setTimeout(() => e.remove(), line ? 160 + R() * 420 : 90 + R() * 90);
      }, 260);
    }), delay);
  }
  // the running strip; `t0` is the second of the run to start from (past the rush after a resize)
  function filmStrip(o, peek, card, art, make, t0) {
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info');
    const c = restBox(fig, peek), f = info && restBox(info, peek), W = peek.clientWidth, C = c.r - c.l, under = !!f && f.l < c.r;
    const mid = (c.l + c.r) / 2, w = Math.min(C * 1.36, W - 8, (mid - 6) * 2, under || !f ? 1e4 : (f.l - 16 - mid) * 2);
    const dpr = Math.min(devicePixelRatio || 1, 2), p = Math.round(w * 14.25 / 35 * dpr) / dpr;                 // whole pixels, or the joins between frames show
    const H = under ? f.t - 10 : peek.clientHeight;                                                               // on a phone it ends above the facts
    const el = make('fx-film-strip' + (under ? ' is-short' : ''));
    el.style.cssText = `left:${mid - w / 2}px;top:0;width:${w}px;height:${H}px`;
    // where the strip runs under the close button, a round cue mark is punched in it, so the button stays readable
    const shut = peek.querySelector('.peek-close, .cp-close'), b = shut && restBox(shut, peek);
    if (b && b.l < mid + w / 2 + 8) { el.style.setProperty('--cx', `${(b.l + b.r) / 2 - mid + w / 2}px`); el.style.setProperty('--cy', `${(b.t + b.b) / 2}px`); el.classList.add('is-cue'); }
    const rows = Math.ceil(H / p) + 1, P = Math.round(p * dpr), cv = document.createElement('canvas');
    cv.width = Math.round(w * dpr); cv.height = rows * P; cv.style.cssText = `top:${-p}px;width:${w}px;height:${rows * p}px`;
    const x = cv.getContext('2d'); el.append(cv);
    const cells = Array.from({ length: art ? FILM.cols * FILM.rows : 1 }, (_, i) => filmCell(w, p, dpr, art, i));
    // frame k has run s - k frames in from the top; before the strip's head there is nothing
    const draw = (whole, shift, a) => {
      x.globalAlpha = a;
      for (let r = -1; r <= rows; r++) { const k = whole - r; if (k >= 0) x.drawImage(cells[k % cells.length], 0, r * P + shift); }
    };
    const still = s => { x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, cv.width, cv.height); draw(Math.floor(s), 0, 1); };
    let s = reduce || t0 ? rows + 2.4 : 0, t = t0, last = 0, shown = -1;
    if (reduce) { still(s); cv.style.transform = `translateY(${(s % 1 * p).toFixed(2)}px)`; return el; }
    const tick = now => {
      if (film !== o) return;
      o.raf = requestAnimationFrame(tick);
      const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; t += dt;
      let v, smear;
      if (t < FILM.rush) { const q = t / FILM.rush; v = FILM.v0 + (FILM.v1 - FILM.v0) * q ** 2.2; smear = Math.min(1, v / 46); }
      else { const q = t - FILM.rush; v = FILM.v3 + (FILM.v2 - FILM.v3) * Math.exp(-q / FILM.calm); smear = Math.max(0, 1 - q / FILM.clear) ** 2; }
      s += v * dt;
      const whole = Math.floor(s), frac = s - whole;
      if (smear * P < 2) {                                   // clear: the picture only moves, it is redrawn once a frame of film
        if (whole !== shown) { still(s); shown = whole; }
      } else {                                               // shutter blur: the mean of many moments, up to one whole frame of film
        const n = Math.min(26, Math.ceil(smear * P / 5));
        x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, cv.width, cv.height);
        x.globalCompositeOperation = 'lighter';
        for (let i = 0; i < n; i++) draw(whole, Math.round((i / n - .5) * smear * P), 1 / n);
        shown = -1;
      }
      cv.style.transform = `translateY(${(frac * p).toFixed(2)}px)`;
    };
    o.raf = requestAnimationFrame(tick);
    return el;
  }

  /* --- Blizzard (Rosinante & Law, EB04-038 P1): the blue snow night of the art takes over the whole page, and it storms:
     gusts swell and drop, veils of driven snow cross the sky, fine flakes fly behind the card and a few big soft ones
     pass close to the eye. Snow settles on the card's upper edge: flakes are steered to it and each one that lands leaves
     its small heap, while the bank grows into a wind-shaped drift, deeper on the lee side, hanging a little over the
     front. The bank is a relief, lit point by point (bright crest, blue underside, its shadow on the card) and drawn on
     a sheet that leans with the card. Gusts tear powder off the crest; now and then a clump lets go of the edge. Tossing
     the card shakes the snow off, and it starts again. While it lasts the text turns pale (--ink). One wind moves
     everything. Reduced motion: the night, a still snowfall and the finished bank. */
  const SNOW_CARDS = { eb04: ['EB04-038 P1'] };
  const hasSnow = (code, set) => set ? (SNOW_CARDS[set] || []).includes(code) : Object.values(SNOW_CARDS).some(l => l.includes(code));
  let snow = null, snowVeil = null, snowDot = null;
  function snowStop() {
    if (!snow) return;
    const o = snow; snow = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.off) o.off();
    o.peek.classList.remove('is-blizzard');
    if (!o.els.length) return;
    o.peek.classList.add('is-thaw');
    o.els.forEach(e => e.classList.add('is-off'));
    setTimeout(() => { o.els.forEach(e => e.remove()); if (!snow) o.peek.classList.remove('is-thaw'); }, 520);
  }
  const snowLerp = (a, b, k) => a + (b - a) * k, snowStep = k => { k = Math.max(0, Math.min(1, k)); return k * k * (3 - 2 * k); };
  // smooth 1-D noise, 0..1, from its own table
  function snowNoise() {
    const v = Array.from({ length: 64 }, Math.random);
    return x => { const i = Math.floor(x), f = x - i; return snowLerp(v[i & 63], v[(i + 1) & 63], f * f * (3 - 2 * f)); };
  }
  // and in two directions, over 0..1 x 0..1, joining up at the sides
  function snowGrid(nx, ny) {
    const g = Array.from({ length: nx * ny }, Math.random), q = (m, n) => g[(m % nx) + (n % ny) * nx];
    return (u, w) => { const a = u * nx, b = w * ny, i = Math.floor(a), j = Math.floor(b), s = snowStep(a - i), t = snowStep(b - j); return snowLerp(snowLerp(q(i, j), q(i + 1, j), s), snowLerp(q(i, j + 1), q(i + 1, j + 1), s), t); };
  }
  // a veil of driven snow: long soft streaks, seamless from side to side
  function snowVeilTile() {
    if (snowVeil) return snowVeil;
    const W = 512, H = 256, v = document.createElement('canvas'); v.width = W; v.height = H;
    const x = v.getContext('2d'), im = x.createImageData(W, H);
    const a = snowGrid(3, 4), b = snowGrid(6, 12), c = snowGrid(10, 40);
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const u = i / W, w = j / H, n = a(u, w) * .55 + b(u, w) * .3 + c(u, w) * .15, k = (j * W + i) * 4;
      im.data[k] = 214; im.data[k + 1] = 228; im.data[k + 2] = 246; im.data[k + 3] = 255 * snowStep((n - .42) / .38) * Math.sin(Math.PI * w) ** .7;
    }
    x.putImageData(im, 0, 0);
    return snowVeil = v;
  }
  // a flake out of focus
  function snowDotTile() {
    if (snowDot) return snowDot;
    const v = document.createElement('canvas'); v.width = v.height = 64;
    const x = v.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    [[0, 1], [.35, .86], [.62, .42], [.85, .09], [1, 0]].forEach(([p, a]) => g.addColorStop(p, `rgb(240 246 255 / ${a})`));
    x.fillStyle = g; x.fillRect(0, 0, 64, 64);
    return snowDot = v;
  }
  /* The bank on the card's upper edge. Everything is in card pixels, x from the card's left side, y down from its top.
     `grow` 0..1 is how far the drift has come; `hit` adds a flake's heap; `top(x)` is the surface now. */
  function snowBank(fig, card) {
    const W = fig.offsetWidth, HC = card.offsetHeight, r = parseFloat(getComputedStyle(card).borderTopLeftRadius) || W * .046;
    const UP = Math.ceil(W * .15), DN = Math.ceil(W * .17), dpr = Math.min(devicePixelRatio || 1, 2), R = Math.random;
    const cv = document.createElement('canvas'), cw = cv.width = Math.round(W * dpr), ch = cv.height = Math.round((UP + DN) * dpr);
    cv.className = 'fx-snow-bank'; cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = `top:${-UP}px;width:${W}px;height:${UP + DN}px;transform-origin:50% ${UP + HC / 2}px`;
    fig.append(cv);
    const x = cv.getContext('2d'), im = x.createImageData(cw, ch), px = im.data, n = W + 1;
    const n1 = snowNoise(), n2 = snowNoise(), n3 = snowNoise(), n4 = snowNoise(), n5 = snowNoise();
    const edge = new Float32Array(n), full = new Float32Array(n), hang = new Float32Array(n), rough = new Float32Array(n), hit = new Float32Array(n), T = new Float32Array(n), B = new Float32Array(n), drop = new Float32Array(n);
    const round = k => { k = Math.max(0, Math.min(1, k)); return Math.sqrt(1 - (1 - k) ** 2); };
    for (let i = 0; i < n; i++) {
      const u = i / W, c = Math.min(i, W - i);                                    // distance from the nearer side
      edge[i] = c < r ? r - Math.sqrt(Math.max(0, r * r - (r - c) ** 2)) : 0;
      const end = round((c - r * .22) / (W * (u < .5 ? .2 : .15)));                // the wind scours the near end, the far one stays blunt
      full[i] = W * .098 * end * (.56 + .3 * n1(u * 3.1) + .12 * n2(u * 8) + .3 * snowStep(u * 1.15));
      const lobe = n3(u * 11), fine = n4(u * 29);
      hang[i] = W * .036 * round((c - r * .2) / (W * .05)) * (.3 + .95 * lobe ** 1.7 + .22 * fine);
      rough[i] = n5(u * 37);
    }
    // grain, fixed to the snow, and loose grains stuck to the card under it
    const grain = new Float32Array(cw * ch), l1 = snowGrid(Math.round(W / 13), Math.round((UP + DN) / 8)), l2 = snowGrid(Math.round(W / 5), Math.round((UP + DN) / 4));
    for (let k = 0; k < grain.length; k++) grain[k] = R() + R() - 1;
    const lump = new Float32Array(cw * ch);
    for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) lump[j * cw + i] = j & 1 ? lump[(j - 1) * cw + i] : i & 1 ? lump[j * cw + i - 1] : l1(i / cw, j / ch) * .65 + l2(i / cw, j / ch) * .35 - .5;
    const specks = Array.from({ length: Math.round(W * .42) }, () => { const a = R() * W, d = -Math.log(1 - R()) * W * .022; return { x: a, y: d, r: .35 + R() ** 2 * 1.15, a: .35 + R() * .5, at: R() }; });
    const o = {
      cv, W, UP, grow: 0, top: a => T[Math.max(0, Math.min(W, a | 0))], low: a => B[Math.max(0, Math.min(W, a | 0))],
      hit(a, s) { for (let i = Math.max(1, Math.floor(a - s * 3)); i <= Math.min(W - 1, a + s * 3); i++) hit[i] = Math.min(W * .02, hit[i] + s * .42 * Math.exp(-(((i - a) / s) ** 2))); },
      // a clump lets go: the fringe is shorter there for a while
      shed(a, s) { for (let i = Math.max(0, Math.floor(a - s * 2)); i <= Math.min(W, a + s * 2); i++) drop[i] = Math.max(drop[i], Math.exp(-(((i - a) / s) ** 2))); },
      shake() { o.grow = .03; hit.fill(0); drop.fill(0); },
      draw(dt) {
        const k = Math.exp(-dt / 5), q = Math.exp(-dt / 14);
        let pv = hit[0];
        for (let i = 1; i < W; i++) { const c = hit[i], d = (pv + hit[i + 1]) / 2 - c; pv = c; hit[i] = (c + d * Math.min(.5, dt * 2.2)) * k; drop[i] *= q; }
        const G = o.grow, thin = (1 - G) ** 3;
        for (let i = 0; i < n; i++) {
          // at first only scattered patches hold; they join as it deepens
          const h = Math.max(0, full[i] * (G - thin * .16 * rough[i]) + (full[i] > .5 ? hit[i] : 0));
          T[i] = edge[i] - h;
          B[i] = edge[i] + (h > 0 ? hang[i] * Math.min(1, h / (W * .035)) * (1 - .75 * drop[i]) : 0);
        }
        for (let i = 0; i < cw; i++) {
          const a = i / dpr, j0 = Math.min(W - 1, a | 0), f = a - j0, t = snowLerp(T[j0], T[j0 + 1], f), b = snowLerp(B[j0], B[j0 + 1], f), e = snowLerp(edge[j0], edge[j0 + 1], f), th = b - t;
          const slope = (T[Math.min(W, j0 + 12)] - T[Math.max(0, j0 - 12)]) / 24;       // + falls away to the right
          for (let j = 0; j < ch; j++) {
            const y = j / dpr - UP, p = (j * cw + i) * 4, m = j * cw + i;
            if (th < .4 || y < t - 2) { px[p + 3] = 0; continue; }
            const g = grain[m], top = (y - t) * dpr + .5 + g * 1.5, bot = (b - y) * dpr + .5 + g * .7, al = Math.max(0, Math.min(1, top, bot));
            if (al <= 0 || y > b + 1) {
              // its shadow on the card
              const s = y > e && y >= b - 1 ? .46 * Math.min(1, th / 9) * Math.exp(-Math.max(0, y - b) / (2 + th * .13)) : 0;
              px[p] = 8; px[p + 1] = 16; px[p + 2] = 44; px[p + 3] = 255 * s; continue;
            }
            const v = Math.max(0, Math.min(1, (y - t) / th)), deep = Math.min(1, th / (W * .05));
            let l = .97 - .34 * deep * v ** 1.5 - slope * .5 * (1 - v * .6) * deep + lump[m] * .13 * deep + g * .055;
            l -= .3 * deep * snowStep((v - .72) / .28);                              // the underside turns away from the sky
            l += .1 * Math.exp(-(y - t) / 2.2);                                      // the crest catches the light
            l = Math.max(.12, Math.min(1, l));
            px[p] = 96 + 157 * l; px[p + 1] = 128 + 125 * l; px[p + 2] = 184 + 71 * l;
            px[p + 3] = 255 * al;
          }
        }
        x.putImageData(im, 0, 0);
        x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = '#eaf2ff';
        for (const s of specks) {
          if (s.at > G * 1.25) continue;
          const i = s.x | 0, y = B[i] + s.y; if (y < edge[i] + 1 || y > DN - 2) continue;
          x.globalAlpha = s.a; x.beginPath(); x.arc(s.x, UP + y, s.r, 0, 6.3); x.fill();
        }
        x.globalAlpha = 1; x.setTransform(1, 0, 0, 1, 0, 0);
      }
    };
    return o;
  }
  function snowFor(peek, card, code, set, delay) {
    snowStop();
    if (!hasSnow(code, set || '') || !card) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), R = Math.random;
    const o = snow = { peek, t: 0, raf: 0, els: [], off: null };
    o.t = setTimeout(() => {
      if (snow !== o || peek.hidden) return;
      const make = cls => { const e = document.createElement('div'); e.className = `fx-snow ${cls}`; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<div class="fx-snow-view"><canvas></canvas></div>'; peek.append(e); o.els.push(e); return e; };
      const back = make('fx-snow-back'), front = make('fx-snow-front'), cb = back.querySelector('canvas'), cf = front.querySelector('canvas'), b = cb.getContext('2d'), f = cf.getContext('2d');
      let W, H, dpr, C, I, under, bank, far, mid, near, land, w0 = 0;
      const powder = [];                                                              // crest dust, clumps and what a toss throws off
      const flake = (r0, r1, v0, v1) => ({ x: R() * (W + 200) - 100, y: R() * H, r: r0 + R() * (r1 - r0), v: v0 + R() * (v1 - v0), ph: R() * 6.28, a: R() });
      const fit = () => {
        const pt = getComputedStyle(peek).paddingTop; W = peek.clientWidth; H = peek.clientHeight; dpr = Math.min(devicePixelRatio || 1, 1.5);
        for (const e of [back, front]) { e.style.height = '0'; e.firstElementChild.style.top = `-${pt}`; }
        const h = Math.max(H, peek.scrollHeight); for (const e of [back, front]) e.style.height = `${h}px`;
        for (const c of [cb, cf]) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
        C = restBox(fig, peek); I = info && restBox(info, peek); under = !!I && I.l < C.r;
        const A = W * H;
        far = Array.from({ length: Math.min(620, A / 1900 | 0) }, () => flake(.3, .95, .3, .52));
        mid = Array.from({ length: Math.min(230, A / 5400 | 0) }, () => flake(.8, 2.3, .58, 1));
        for (const l of [far, mid]) l.sort((p, q) => p.r - q.r);
        near = Array.from({ length: Math.min(15, 4 + A / 110000 | 0) }, () => flake(4, 11, 1.25, 1.75));
        if (!bank || bank.W !== fig.offsetWidth) { const g = bank ? bank.grow : 0; if (bank) { bank.cv.remove(); o.els = o.els.filter(e => e !== bank.cv); } bank = snowBank(fig, card); bank.grow = g; o.els.push(bank.cv); bank.draw(0); }
        land = Array.from({ length: Math.round(10 + bank.W / 22) }, () => null); w0 = W;
      };
      fit();
      // the wind: long swells with sharper gusts on them, always from the left
      const na = snowNoise(), nb = snowNoise(), gust = t => Math.min(1, snowStep(na(t * .21) * 1.25 - .12) * .75 + nb(t * .9) * .3);
      const wind = g => (210 + 520 * g) * (under ? .62 : 1), fall = g => (150 + 90 * g) * (under ? .8 : 1);
      let veil = 0, t = R() * 40, g = gust(t), last = 0, born = 0, calm = 4 + R() * 4;
      // streaks: a flake is the line it draws while the shutter is open, all of one size in one path
      const streaks = (c, l, dt, shut, alpha) => {
        const wx = wind(g), vy = fall(g), n = 5, m = Math.ceil(l.length / n);
        for (const p of l) {
          const sway = Math.sin(p.y * .007 + t * 1.7 + p.ph) * 60 + Math.sin(p.x * .004 - t * 2.3) * 46;
          p.vx = (wx + sway) * p.v; p.vy = (vy + Math.cos(p.x * .006 + t * 1.3 + p.ph) * 70) * p.v;
          p.x += p.vx * dt; p.y += p.vy * dt;
          if (p.x > W + 60) { p.x = -60 - R() * 80; p.y = R() * H; } if (p.y > H + 20) { p.y = -20; p.x = R() * (W + 200) - 160; } else if (p.y < -40) p.y = H;
        }
        c.lineCap = 'round'; c.strokeStyle = '#eaf2ff';
        for (let k = 0; k < n; k++) {
          const at = l.slice(k * m, (k + 1) * m); if (!at.length) break;
          c.globalAlpha = alpha * (.62 + .38 * k / n); c.lineWidth = 2 * at[at.length >> 1].r; c.beginPath();
          for (const p of at) { c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * shut - .01, p.y - p.vy * shut); }
          c.stroke();
        }
      };
      // text stays readable: the snow thins to a whisper over the facts
      const clear = (c, sy, k) => {
        if (!I) return;
        const x0 = (I.l + I.r) / 2, y0 = (I.t + I.b) / 2 - sy, rx = (I.r - I.l) / 2 + 90, ry = (I.b - I.t) / 2 + 80;
        if (y0 - ry > H || y0 + ry < 0) return;
        c.save(); c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out'; c.translate(x0, y0); c.scale(rx, ry);
        const q = c.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, `rgb(0 0 0 / ${k})`); q.addColorStop(.7, `rgb(0 0 0 / ${k * .9})`); q.addColorStop(1, 'rgb(0 0 0 / 0)');
        c.fillStyle = q; c.fillRect(-1, -1, 2, 2); c.restore();
      };
      const paint = dt => {
        const sy = peek.scrollTop, wx = wind(g), vy = fall(g), shut = .0125, ox = C.l, oy = C.t - sy;
        // behind the card: veils, fine snow, middling snow
        b.setTransform(dpr, 0, 0, dpr, 0, 0); b.clearRect(0, 0, W, H);
        const tile = snowVeilTile(), vw = Math.max(W, 900) * 1.5, vh = H * 1.25; veil += wx * .55 * dt;
        b.save(); b.translate(W / 2, H / 2); b.rotate(.2); b.fillStyle = b.createPattern(tile, 'repeat-x');
        for (const [a, sp, y0, h] of [[.07 + .26 * g, 1, -vh / 2, vh], [.05 + .2 * g * g, 1.9, -vh * .3, vh * .8]]) {
          const kx = vw / tile.width, ky = h / tile.height, x0 = veil * sp % vw;
          b.save(); b.globalAlpha = a; b.translate(x0, y0); b.scale(kx, ky); b.fillRect((-vw - x0) / kx, 0, 2 * vw / kx, tile.height); b.restore();
        }
        b.restore();
        streaks(b, far, dt, shut, .5); streaks(b, mid, dt, shut, .82); clear(b, sy, .74);

        // in front of it: the flakes that land, powder, and the big soft ones
        f.setTransform(dpr, 0, 0, dpr, 0, 0); f.clearRect(0, 0, W, H);
        f.lineCap = 'round'; f.strokeStyle = f.fillStyle = '#f4f8ff';
        for (let i = 0; i < land.length; i++) {
          let p = land[i];
          if (!p) { if (dt && R() < dt * 2.2) { const T = .7 + R() * .7, a = R() * bank.W; p = land[i] = { to: a, left: T, r: .8 + R() * 1.1, ph: R() * 6.28 }; } else continue; }
          p.left -= dt;
          const ty = bank.top(p.to), y = oy + ty - vy * 1.05 * p.left, x = ox + p.to - wx * .8 * p.left + Math.sin(p.left * 5 + p.ph) * 9 * p.left;
          if (p.left <= 0) {
            if (bank.grow > .02 || R() < .6) bank.hit(p.to, 2.6 + p.r * 1.6); land[i] = null;
            if (R() < .5) powder.push({ x: p.to, y: ty - 1, vx: wx * .12 + R() * 30, vy: -18 - R() * 30, r: .5 + R() * .5, life: .35, age: 0, dust: 1 });
            continue;
          }
          f.globalAlpha = Math.min(.95, (1.4 - p.left) * 2.5); f.lineWidth = p.r * 2; f.beginPath(); f.moveTo(x, y); f.lineTo(x - wx * .8 * shut * .8, y - vy * shut * .8); f.stroke();
        }
        // gusts tear powder off the crest
        if (dt && bank.grow > .12) for (let k = Math.min(5, 150 * dt * Math.max(0, g - .42) * 2 * Math.min(1, bank.grow * 2) + R()) | 0; k > 0; k--) {
          const a = bank.W * (.06 + .93 * R() ** .75); powder.push({ x: a, y: bank.top(a) + R() * 1.5, vx: wx * (.3 + R() * .35), vy: -14 - R() * 46, r: .35 + R() * .6, life: .45 + R() * .6, age: 0, dust: 1 });
        }
        // a clump lets go of the fringe now and then
        if (dt && bank.grow > .45 && (calm -= dt) < 0) {
          calm = 5 + R() * 8; const a = bank.W * (.1 + R() * .8), y = bank.low(a); bank.shed(a, 7);
          for (let k = 0; k < 13; k++) powder.push({ x: a + (R() - .5) * 11, y: y - R() * 5, vx: (R() - .4) * 16, vy: R() * 26, r: k < 4 ? 1.5 + R() * 1.5 : .5 + R() * .9, life: .7 + R() * .7, age: 0 });
        }
        for (let i = powder.length - 1; i >= 0; i--) {
          const p = powder[i]; p.age += dt; if (p.age > p.life) { powder.splice(i, 1); continue; }
          if (p.dust) { p.vy += 60 * dt; p.vx += (wx * .7 - p.vx) * dt * 1.5; } else { p.vy += 620 * dt; p.vx += (wx * .22 - p.vx) * dt * 1.6; }
          p.x += p.vx * dt; p.y += p.vy * dt;
          f.globalAlpha = (p.dust ? .75 : .95) * Math.min(1, (1 - p.age / p.life) * 2); f.beginPath(); f.arc(ox + p.x, oy + p.y, p.r, 0, 6.3); f.fill();
        }
        const dot = snowDotTile();
        for (const p of near) {
          p.vx = wx * p.v; p.vy = vy * p.v * 1.1; p.x += p.vx * dt; p.y += (p.vy + Math.sin(t * 1.4 + p.ph) * 60) * dt;
          if (p.x > W + 120) { p.x = -120 - R() * W * .5; p.y = R() * H * 1.1 - H * .25; p.a = R(); } if (p.y > H + 60) { p.y = -60; p.x = R() * W - 120; }
          const len = Math.hypot(p.vx, p.vy) * shut * 1.2;
          f.save(); f.translate(p.x, p.y); f.rotate(Math.atan2(p.vy, p.vx)); f.globalAlpha = .16 + p.a * .26; f.drawImage(dot, -p.r - len, -p.r, p.r * 2 + len, p.r * 2); f.restore();
        }
        clear(f, sy, .8);
      };
      requestAnimationFrame(() => { if (snow === o) { o.els.forEach(e => e.classList.add('is-on')); peek.classList.add('is-blizzard'); } });
      let rt = 0, tossing = 0;
      const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (snow === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { fit(); if (reduce) paint(0); } }, 160); };
      // a toss throws the snow off: the bank breaks up over the edge and starts again from bare card
      const onToss = e => {
        if (reduce || e.target.closest('button, a') || performance.now() - tossing < 900 || bank.grow < .05) return;
        tossing = performance.now();
        const n = Math.round(150 * Math.min(1, bank.grow + .25));
        for (let k = 0; k < n; k++) { const a = R() * bank.W, y = bank.top(a), side = a / bank.W - .5; powder.push({ x: a, y: y + R() * (bank.low(a) - y), vx: side * 320 + (R() - .5) * 190, vy: -70 - R() * 230, r: k % 5 ? .6 + R() * 1.3 : 1.8 + R() * 2.4, life: .8 + R() * .9, age: 0, dust: k % 3 === 0 }); }
        bank.shake(); bank.draw(0); born = performance.now();
      };
      if (reduce) { g = .35; bank.grow = 1; bank.draw(0); land.length = 0; near.length = 0; paint(0); }
      fig.addEventListener('click', onToss); addEventListener('resize', onSize);
      o.off = () => { clearTimeout(rt); fig.removeEventListener('click', onToss); removeEventListener('resize', onSize); };
      if (reduce) return;
      let drawn = 0; born = performance.now();
      const tick = now => {
        if (snow !== o) return;
        o.raf = requestAnimationFrame(tick);
        const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; t += dt; g = gust(t);
        if (now - born > 700) bank.grow += (1 - bank.grow) * dt / 13;                  // quick at first, then ever slower
        paint(dt);
        // the bank is redrawn a few times a second, less once it is full
        const every = bank.grow < .75 ? 90 : 170;
        if (now - drawn > every) { bank.draw(drawn ? (now - drawn) / 1000 : 0); drawn = now; }
      };
      o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- Drum Rockies (Drum Kingdom, OP08-020 P1): the art's ink-wash night takes the page, and in it the drum-shaped mountain
     that became a cherry tree. It opens bare, under white snow; then the pink breaks from the summit and rolls out into the
     crown, and the snow turns pink with it. After that the crown only breathes and the snow comes down slowly, with a few of
     the print's magenta slivers close to the eye. A toss stirs the flakes round the card. Mountain, crown and pines are each
     painted once into a texture; a frame only lays them over one another. Text turns pale (--ink), and whatever is bright
     behind the facts is held down. Reduced motion: the tree in full bloom and a still snowfall. Without WebGL: the night
     and the snow. */
  const DRUM_CARDS = { promo: ['OP08-020 P1'] };
  const DRUM_NOISE = `precision highp float;
    float h1(vec2 p) { vec3 a = fract(vec3(p.xyx) * .1031); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }
    float vn(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h1(i), h1(i + vec2(1, 0)), f.x), mix(h1(i + vec2(0, 1)), h1(i + 1.), f.x), f.y); }
    float fbm(vec2 p) { float s = 0., a = .5; for (int i = 0; i < 6; i++) { s += a * vn(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3; a *= .5; } return s; }`;
  // uPart 0: sky, mountain and snowfields. uPart 1: the crown, colour and cover. uTree: centre x, summit y, half width, foot y
  const DRUM_PAINT = DRUM_NOISE + `
    uniform vec2 uR; uniform float uD, uPart, uLift; uniform vec4 uTree, uCrown;
    float ridge(float x, float s, float f) { float n = 0., a = .5; vec2 p = vec2(x * f, s); for (int i = 0; i < 5; i++) { n += a * (1. - abs(2. * vn(p) - 1.)); p = p * 2.07 + 3.1; a *= .5; } return n; }
    // a snowfield in ink: white paper, strokes running down the slope
    vec3 field(vec2 q, float y0, float k, float s) {
      float d = q.y - y0, side = vn(vec2(q.x * .012, s)) - .5; vec2 r = vec2(q.x + d * side * 2.4, d);
      float st = fbm(vec2(r.x * .13 + fbm(q * .02) * 1.3, r.y * .022 + s)), fine = vn(vec2(r.x * .42, r.y * .05 + s));
      float l = .9 - smoothstep(.46, .64, st) * .62 * (.45 + .55 * fine) - .12 * fbm(q * .03 + s);
      l = mix(l, 1., (1. - smoothstep(0., 7., d)) * .7);
      return mix(vec3(.075, .055, .11), vec3(.86, .82, .91), l * k);
    }
    void main() {
      vec2 q = vec2(gl_FragCoord.x, uR.y * uD - gl_FragCoord.y) / uD; float X = uTree.x, top = uTree.y, w = uTree.z, foot = uTree.w, g = h1(gl_FragCoord.xy) - .5;
      if (uPart > .5) {
        vec2 u = q / w, wp = vec2(fbm(u * 1.3), fbm(u * 1.3 + 5.2)) - .5; float n = fbm(u * 1.5 + wp * 1.9), m = fbm(u * 1.5 + wp * 1.9 + vec2(-.1, -.14)), puff = 1. - abs(2. * fbm(u * 2.6 + wp * 2.6 + 3.) - 1.);
        vec2 e = (q - uCrown.xy) / uCrown.zw; float d = 1. - length(e) + (n - .5) * .95 + (puff - .75) * .22, sum = length((q - vec2(X, top)) / vec2(1.9, 1.) / w), ax = (q.x - X) / (w * 1.75);
        d -= uLift * exp(-ax * ax * ax * ax);                                         // on a wide page it lifts over the mountain, clear of the facts, and hangs low at the sides
        float a = smoothstep(.0, .2, d + g * .075), lit = (n - m) * 3.1, heart = exp(-sum * sum * .55);
        vec3 c = mix(vec3(.25, .09, .31), vec3(.66, .29, .6), smoothstep(.02, .26, d)); c = mix(c, vec3(.93, .7, .86), smoothstep(.16, .56, d + lit * .35));
        c = mix(c, vec3(.7, .33, .64), smoothstep(.53, .66, fbm(u * .95 + wp + 11.)) * .72 * (1. - heart)); c *= 1. + lit * .62;
        c = mix(c, vec3(.995, .93, .97), clamp(heart * .95 + smoothstep(.1, .3, lit) * .2, 0., 1.)); c += g * .07 * (1. - heart * .6);
        gl_FragColor = vec4(clamp(c, 0., 1.), a); return;
      }
      // the sky: near black, a breath of violet, a few stars
      vec3 c = mix(vec3(.032, .024, .05), vec3(.092, .062, .135), smoothstep(0., 1., fbm(q / w * .8 + 2.) * .8 + q.y / uR.y * .45 - .2));
      vec2 sc = floor(q / 26.), sp = (vec2(h1(sc), h1(sc + 91.)) * .8 + .1) * 26.; float sr = h1(sc + 17.);
      c += vec3(.86, .82, .95) * step(.72, sr) * (1. - smoothstep(.35, .35 + sr * .9, length(q - sc * 26. - sp))) * (sr - .5) * 1.5;
      // ranges far off, in haze
      float y1 = foot + w * .16 - ridge(q.x, 3., .85 / w) * w * .74; if (q.y > y1) c = mix(field(q, y1, .42, 3.), vec3(.2, .16, .26), .45);
      // the mountain: a drum, its sides going straight up, spread at the foot. Beds of rock run round it, lit from the left
      float t = clamp((q.y - top) / (foot - top), 0., 1.2), rag = (fbm(vec2(q.y * .05, 4.)) - .5) * w * .1, hw = w * (.9 + .16 * t + 1.25 * pow(t, 5.5)) + rag, x = (q.x - X) / hw, edge = (1. - abs(x)) * hw;
      if (edge > -1. && q.y > top - 2.) {
        float bend = q.y + x * x * w * .11 * (1. - t * .5), run = q.x + sin(q.y * .02) * 30., bed = fbm(vec2(run * .0065, bend * .085)), thin = fbm(vec2(run * .016 + 9., bend * .33)), crag = fbm(vec2(x * 5. + 3., q.y * .012));
        float l = .7 - .38 * smoothstep(-.25, 1., x) - .16 * smoothstep(.7, 1., -x); l *= .62 + .75 * smoothstep(.3, .62, bed); l -= .3 * smoothstep(.5, .68, thin) + .16 * smoothstep(.5, .72, crag);
        l += (1. - smoothstep(0., w * .34, q.y - top + (fbm(vec2(q.x * .05, 1.)) - .5) * w * .5)) * .6 + smoothstep(.62, 1., t) * .16 + g * .05;
        c = mix(c, mix(vec3(.085, .062, .12), vec3(.9, .86, .94), clamp(l, 0., 1.)), smoothstep(-1., 1., edge) * smoothstep(-2., 1., q.y - top - x * x * 5. - (vn(vec2(q.x * .06, 2.)) - .5) * 8.));
      }
      // snow smoke round its foot, then the near fields
      float my = (q.y - foot + w * .06) / (w * .26), mx = (q.x - X) / (w * 4.5), mist = exp(-my * my - mx * mx) * smoothstep(.25, .75, fbm(q / w * vec2(1.1, 2.6))); c = mix(c, vec3(.78, .73, .85), mist * .5);
      float y2 = foot + w * .3 - ridge(q.x, 8., .5 / w) * w * .42, y3 = foot + w * .62 - ridge(q.x, 15., .34 / w) * w * .36;
      if (q.y > y2) c = field(q, y2, .72, 8.); if (q.y > y3) c = field(q, y3, .9, 15.);
      gl_FragColor = vec4(c + g * .02, 1.);
    }`;
  const DRUM_LAY = DRUM_NOISE + `
    uniform sampler2D uScene, uBloom, uPines; uniform vec2 uR; uniform float uD, uTime, uFront, uAmt; uniform vec4 uTree, uInfo;
    void main() {
      vec2 px = gl_FragCoord.xy / uD, q = vec2(px.x, uR.y - px.y), uv = px / uR; float w = uTree.z;
      vec3 c = texture2D(uScene, uv).rgb;
      // the crown drifts outward for ever: two copies, each carried a little way and swapped while the other is clear
      vec2 from = q - vec2(uTree.x, uTree.y - w * .2), dir = from / (length(from) + w), wob = vec2(sin(q.y / w * 2.1 + uTime * .23), cos(q.x / w * 1.8 - uTime * .19)) * w * .022;
      float p0 = fract(uTime / 17.), p1 = fract(p0 + .5), k = abs(2. * p0 - 1.), far = w * .17; vec2 o0 = wob - dir * (p0 - .5) * far, o1 = wob - dir * (p1 - .5) * far;
      vec4 b = mix(texture2D(uBloom, uv + vec2(o0.x, -o0.y) / uR), texture2D(uBloom, uv + vec2(o1.x, -o1.y) / uR), k);
      // the bloom breaks from the summit, white where it is new
      float r = length(from * vec2(1., 1.25)) * (.7 + .6 * (vn(q / w * 2.3) * .65 + vn(q / w * 6.) * .35)), in0 = uFront - r, on = smoothstep(0., w * .5, in0);
      c += vec3(.3, .12, .28) * exp(-max(0., length(from / vec2(2.6, 1.5)) - w * .4) / (w * .8)) * smoothstep(0., w * 2., uFront) * .55;
      c = mix(c, mix(vec3(1., .95, .98), b.rgb, smoothstep(w * .15, w * 1.5, in0)), b.a * on);
      vec4 pn = texture2D(uPines, uv); c = c * (1. - pn.a) + pn.rgb;
      // behind the facts the light is held down, so pale text reads on mountain and crown alike
      vec2 f = max(abs(q - uInfo.xy) - uInfo.zw, 0.); float hush = uAmt * (1. - smoothstep(0., 1., length(f) / 120. + (vn(q / w * 3.) - .5) * .5)), l = dot(c, vec3(.3, .59, .11));
      c = mix(c, c * (.36 / (.36 + l)) * vec3(1.04, .82, 1.12) + vec3(.014, .002, .024), hush);
      c *= mix(vec3(1.), vec3(.98, .68, .95), 4. * hush * (1. - hush) * smoothstep(.2, .7, l));      // the edge of that shade falls on the crown as violet, not grey
      gl_FragColor = vec4(c + (h1(gl_FragCoord.xy) - .5) * .012, 1.);
    }`;
  let drum = null, drumDots = null;
  function drumStop() {
    if (!drum) return;
    const o = drum; drum = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.off) o.off();
    o.peek.classList.remove('is-drum');
    if (!o.els.length) return;
    o.peek.classList.add('is-dawn');
    o.els.forEach(e => e.classList.add('is-off'));
    setTimeout(() => { o.els.forEach(e => e.remove()); if (!drum) o.peek.classList.remove('is-dawn'); const x = o.gl && o.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }, 520);
  }
  // soft flakes: white, then the pinks of the crown; and the print's petals, torn at the edge
  function drumSprites() {
    if (drumDots) return drumDots;
    const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
    const dot = rgb => { const c = cv(48, 48), x = c.getContext('2d'), g = x.createRadialGradient(24, 24, 0, 24, 24, 24); [[0, 1], [.42, .95], [.68, .42], [1, 0]].forEach(([p, a]) => g.addColorStop(p, `rgb(${rgb} / ${a})`)); x.fillStyle = g; x.fillRect(0, 0, 48, 48); return c; };
    const petal = (fill, long, blur) => {
      const c = cv(160, 160), x = c.getContext('2d'), n = 26, a = 62, b = long ? 11 : 33, P = [];
      for (let i = 0; i < n; i++) { const t = i / n * 6.283, k = 1 + (Math.random() - .5) * .2; P.push([80 + Math.cos(t) * a * k, 80 + Math.sin(t) * b * k * (1 - .3 * Math.cos(t)) + Math.cos(t) ** 2 * 7]); }
      if (blur) x.filter = `blur(${blur}px)`;
      x.fillStyle = fill; x.beginPath(); P.forEach((p, i) => { const q = P[(i + 1) % n], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (i) x.quadraticCurveTo(...p, ...m); else x.moveTo(...m); }); x.closePath(); x.fill();
      return c;
    };
    return drumDots = { white: dot('250 246 252'), pink: ['255 224 241', '250 184 220', '240 146 202', '214 112 186'].map(dot), petals: ['#d784c4', '#b95cad', '#eba9d5'].map(c => petal(c)), slivers: [petal('#b660b4', 1, 2), petal('#c873bd', 1, 4)] };
  }
  // the wood along the bottom: ink strokes for boughs, snow lying on them
  function drumPines(W, H, D, under, I) {
    const c = document.createElement('canvas'), x = c.getContext('2d'), R = Math.random; c.width = Math.round(W * D); c.height = Math.round(H * D); x.scale(D, D); x.lineCap = 'round';
    // a fir is a ragged dark mass first; then snow in clots on its boughs, thicker on the lit side, and loose needles at the edge
    const pine = (px, base, h) => {
      const half = h * (.19 + R() * .06), tiers = Math.round(7 + h / 15), L = [], Q = [];
      for (let i = 0; i <= tiers; i++) { const t = i / tiers, y = base - h + t * h, a = half * (.05 + .95 * t ** .9); for (const [S, s] of [[L, -1], [Q, 1]]) { const k = a * (.72 + R() * .5); if (i) S.push([px + s * k, y + h * .022 * R()]); S.push([px + s * k * .58, y - h * .004]); } }
      x.globalAlpha = 1; x.fillStyle = '#0d0a13'; x.beginPath(); x.moveTo(px, base - h * 1.04); Q.forEach(p => x.lineTo(...p)); x.lineTo(px, base + 3); L.reverse().forEach(p => x.lineTo(...p)); x.closePath(); x.fill();
      const n = Math.round(60 + h * 2.1);
      for (let i = 0; i < n; i++) {
        const t = R() ** .72, s = R() * 2 - 1, a = half * t ** .9, at = px + s * a * 1.02, y = base - h + t * h, out = Math.sign(s || 1), len = (1.5 + h * .03) * (.5 + R()), edge = Math.abs(s) > .8;
        const snow = !edge && Math.sin(t * tiers * 6.283 + s * 2) > -.15 && R() < (s < .2 ? .74 : .4);
        x.strokeStyle = snow ? (R() < .55 ? '#d8cfe2' : '#9c91ad') : '#0d0a13'; x.globalAlpha = snow ? .5 + R() * .45 : 1; x.lineWidth = snow ? .7 + h * .011 * R() : .7 + h * .006;
        x.beginPath(); x.moveTo(at, y); x.lineTo(at + out * len, y + len * (.3 + .35 * R())); x.stroke();
      }
    };
    const T = [], mid = I ? (I.l + I.r) / 2 : W / 2, n = Math.round(under ? 15 : 12 + W / 42);
    for (let i = 0; i < n; i++) {                                                  // tall at both ends of the page, low before the mountain
      const a = (i + R() * .9) / n * W, e = Math.min(1, Math.abs(a - mid) / (W * (under ? .5 : .62))), near = R();
      T.push({ x: a, y: H * (under ? .985 : .965) + near * H * .05, h: H * (under ? .06 + .1 * e ** 1.5 : .07 + .2 * e ** 1.6) * (.75 + near * .5) });
    }
    T.sort((a, b) => a.y - b.y).forEach(p => pine(p.x, p.y, p.h));
    return c;
  }
  function drumFor(peek, card, code, set, delay) {
    drumStop();
    if (!card || !(set ? DRUM_CARDS[set] || [] : Object.values(DRUM_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), R = Math.random, S = drumSprites();
    const o = drum = { peek, t: 0, raf: 0, els: [], off: null, gl: null }, lin = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a)));
    o.t = setTimeout(() => {
      if (drum !== o || peek.hidden) return;
      const make = (cls, html) => { const e = document.createElement('div'); e.className = `fx-drum ${cls}`; e.setAttribute('aria-hidden', 'true'); e.innerHTML = `<div class="fx-drum-view">${html}</div>`; peek.append(e); o.els.push(e); return e; };
      const back = make('fx-drum-back', '<canvas></canvas><canvas></canvas>'), front = make('fx-drum-front', '<canvas></canvas>'), [land, cb] = back.querySelectorAll('canvas'), cf = front.querySelector('canvas'), b = cb.getContext('2d'), f = cf.getContext('2d');
      const gl = o.gl = land.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
      let W, H, D, C, I, under, tree, reach, far, mid, near, w0 = 0, gust = 0, gx = 0, gy = 0, paintP, layP, fbo;
      const tex = [];
      if (gl) {
        const sh = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); return q; };
        const prog = src => {
          const p = gl.createProgram(), u = {}; gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }')); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, src)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
          if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('drum:', gl.getProgramInfoLog(p)); return null; }
          for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
          return { p, u };
        };
        paintP = prog(DRUM_PAINT); layP = prog(DRUM_LAY);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        fbo = gl.createFramebuffer();
        for (let i = 0; i < 3; i++) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i] = gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); }
      }
      const ok = !!(gl && paintP && layP); if (!ok) back.classList.add('is-flat');
      const flake = (r0, r1, v) => { const z = R(); return { x: R() * W, y: R() * H, r: r0 + z * (r1 - r0), v: v * (.7 + z * .6), ph: R() * 6.28, sw: .4 + R() * .7, a: R(), c: Math.min(3, R() ** 1.25 * 4 | 0), kx: 0, ky: 0 }; };
      const fit = () => {
        const pt = getComputedStyle(peek).paddingTop; W = peek.clientWidth; H = peek.clientHeight; D = Math.min(devicePixelRatio || 1, 1.5);
        for (const e of o.els) { e.style.height = '0'; e.firstElementChild.style.top = `-${pt}`; }
        const h = Math.max(H, peek.scrollHeight); for (const e of o.els) e.style.height = `${h}px`;
        for (const c of [cb, cf]) { c.width = Math.round(W * D); c.height = Math.round(H * D); }
        C = restBox(fig, peek); I = info && restBox(info, peek); under = !I || I.l < C.r; w0 = W;
        // the mountain stands behind the facts on a wide page, behind the card on a narrow one, the crown over all of it
        const w = under ? W * .27 : Math.min(W * .135, H * .25), X = under ? W / 2 : (I.l + I.r) / 2, crown = under ? [X, H * .22, W * .92, H * .42] : [X - W * .04, -H * .02, W * .66, H * .42];
        tree = [X, H * (under ? .46 : .17), w, H * (under ? .86 : .8)]; reach = Math.hypot(Math.max(X, W - X), H) * 1.45;
        if (ok) {
          land.width = Math.round(W * D); land.height = Math.round(H * D); gl.viewport(0, 0, land.width, land.height); gl.useProgram(paintP.p);
          const u = paintP.u, v = layP.u, HH = land.height / D; gl.uniform2f(u.uR, W, HH); gl.uniform1f(u.uD, D); gl.uniform4f(u.uTree, ...tree); gl.uniform4f(u.uCrown, ...crown); gl.uniform1f(u.uLift, under ? 0 : .3);
          gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
          for (let i = 0; i < 2; i++) {
            gl.activeTexture(gl.TEXTURE0 + i); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, land.width, land.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
            gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex[i], 0); gl.uniform1f(u.uPart, i); gl.drawArrays(gl.TRIANGLES, 0, 3);
          }
          gl.bindFramebuffer(gl.FRAMEBUFFER, null);
          gl.activeTexture(gl.TEXTURE2); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, drumPines(W, H, D, under, I));
          gl.useProgram(layP.p); gl.uniform2f(v.uR, W, HH); gl.uniform1f(v.uD, D); gl.uniform4f(v.uTree, ...tree); gl.uniform1i(v.uScene, 0); gl.uniform1i(v.uBloom, 1); gl.uniform1i(v.uPines, 2); gl.uniform1f(v.uAmt, I ? 1 : 0);
        }
        const A = W * H;
        far = Array.from({ length: Math.min(420, A / 3000 | 0) }, () => flake(.7, 1.5, 26)); mid = Array.from({ length: Math.min(260, A / 4300 | 0) }, () => flake(1.7, 4.4, 44));
        near = Array.from({ length: under ? 9 : 18 }, (_, i) => Object.assign(flake(under ? 6 : 8, under ? 11 : 16, 74), { kind: i % 3 }));
      };
      fit();
      const scene = (t, front) => {
        if (!ok) return;
        const u = layP.u, sy = peek.scrollTop; gl.uniform1f(u.uTime, t); gl.uniform1f(u.uFront, front);
        if (I) gl.uniform4f(u.uInfo, (I.l + I.r) / 2, (I.t + I.b) / 2 - sy, (I.r - I.l) / 2 - (under ? 30 : 0), (I.b - I.t) / 2 - 10);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      // one air for every flake: a slow wandering breeze, and the swirl a toss leaves
      const move = (p, t, dt) => {
        const s = 2 ** -(dt * 1.6), m = p.r * 4 + 10;
        if (gust > .02) { const dx = p.x - gx, dy = p.y - gy, d = Math.hypot(dx, dy) + 40, k = gust * 900 * Math.exp(-d / 300) * dt; p.kx += (dx / d - dy / d * .8) * k; p.ky += (dy / d + dx / d * .8 - .5) * k; }
        p.kx *= s; p.ky *= s;
        p.x += ((Math.sin(t * p.sw + p.ph) * 16 + Math.sin(t * .17 + p.y * .003) * 15 - 5) * (p.v / 40) + p.kx) * dt; p.y += (p.v + p.ky) * dt;
        if (p.y > H + m) { p.y = -m; p.x = R() * W; } else if (p.y < -m * 2) p.y = H + m;
        if (p.x < -m) p.x = W + m; else if (p.x > W + m) p.x = -m;
      };
      // over the facts the snow thins to a whisper
      const calm = (p, sy) => { if (!I) return 1; const dx = Math.max(0, I.l - p.x, p.x - I.r), dy = Math.max(0, I.t - sy - p.y, p.y - I.b + sy); return .3 + .7 * lin(Math.hypot(dx, dy), 0, 90); };
      const paint = (t, dt, age) => {
        const sy = peek.scrollTop; for (const c of [b, f]) { c.setTransform(D, 0, 0, D, 0, 0); c.clearRect(0, 0, W, H); }
        const turn = p => lin(age, 1500 + p.y / H * 900 + p.a * 500, 2500 + p.y / H * 900 + p.a * 500);    // the colour reaches the high flakes first
        const dot = (c, p, al, r = p.r) => { const k = turn(p), q = r * 1.35; if (k < 1) { c.globalAlpha = al * (1 - k); c.drawImage(S.white, p.x - q, p.y - q, q * 2, q * 2); } if (k > 0) { c.globalAlpha = al * k; c.drawImage(S.pink[p.c], p.x - q, p.y - q, q * 2, q * 2); } };
        const leaf = (c, p, img, al, q, rot, flat) => { c.save(); c.globalAlpha = al * turn(p); c.translate(p.x, p.y); c.rotate(rot); c.scale(1, flat); c.drawImage(img, -q, -q, q * 2, q * 2); c.restore(); };
        for (const p of far) { if (dt) move(p, t, dt); dot(b, p, (.4 + .45 * p.a) * calm(p, sy)); }
        for (const p of mid) {
          if (dt) move(p, t, dt); const al = (.6 + .38 * p.a) * calm(p, sy);
          if (p.ph > 5) leaf(b, p, S.petals[p.c % 3], al, p.r * 2.5, p.ph + t * (p.a - .5) * 1.4, .45 + .55 * Math.abs(Math.cos(t * p.sw * .9 + p.ph))); else dot(b, p, al);
        }
        for (const p of near) {
          if (dt) move(p, t, dt); const al = calm(p, sy);
          if (!p.kind) leaf(f, p, S.slivers[p.a > .5 ? 1 : 0], al * (.5 + .35 * p.a), p.r * 2.6, -.75 + Math.sin(t * .35 + p.ph) * .5, .5 + .5 * Math.abs(Math.cos(t * .5 + p.ph)));
          else if (p.kind === 1) dot(f, p, (.34 + .3 * p.a) * al, p.r * .5); else dot(f, p, (.13 + .13 * p.a) * al);
        }
      };
      requestAnimationFrame(() => { if (drum === o) { o.els.forEach(e => e.classList.add('is-on')); peek.classList.add('is-drum'); } });
      const still = () => { scene(4, 1e5); paint(3, 0, 1e5); }, born = performance.now();
      let rt = 0, last = 0, t = R() * 30, n = 0, sy0 = 0;
      const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (drum === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { fit(); if (reduce) still(); } }, 160); };
      const onToss = e => { if (reduce || e.target.closest('button, a')) return; gust = 1; gx = (C.l + C.r) / 2; gy = (C.t + C.b) / 2 - peek.scrollTop; };
      const onScroll = () => { if (reduce) still(); };
      fig.addEventListener('click', onToss); addEventListener('resize', onSize); peek.addEventListener('scroll', onScroll, { passive: true });
      o.off = () => { clearTimeout(rt); fig.removeEventListener('click', onToss); removeEventListener('resize', onSize); peek.removeEventListener('scroll', onScroll); };
      if (reduce) { still(); return; }
      const tick = now => {
        if (drum !== o) return;
        o.raf = requestAnimationFrame(tick);
        const dt = last ? Math.min(.05, (now - last) / 1000) : 0, age = now - born, g = lin(age, 900, 4300), sy = peek.scrollTop; last = now; t += dt; gust *= 2 ** -(dt * 3.2);
        if (g < 1 || sy !== sy0 || !(n++ & 1)) scene(t, g < 1 ? (1 - (1 - g) ** 2.6) * reach * 1.25 : 1e5);      // in full bloom the crown moves so slowly that every other frame will do
        sy0 = sy; paint(t, dt, age);
      };
      o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- Ouryuken (Alphamon: Ouryuken, Digimon BT27-103 P2): the DNA digivolution the card prints, on the page as it is. A black
     streak and a gold one (its back finned, the dragon) wind in and meet behind the card, and where they meet Alphamon's circle
     opens, ring by ring, in green light. It stays: the rings turn against one another, the light breathes and runs round them, and
     squares of data rise. A toss sends a wave of light out through the rings and hurries them for a moment. The letters are painted
     once (2D) and bent round by a shader, which lays the green on as see-through paint, since the page is light. It is held faint
     behind the facts. Reduced motion: the circle lit and still. Without WebGL: a plain drawn one. */
  const OURYU_CARDS = { bt27: ['BT27-103 P2'] };
  // uRing: centre and radius. uCirc: how far it has opened, its light, its size, its turn. uWave: a toss's wave, where and how strong
  const OURYU_LAY = `precision highp float;
    uniform vec2 uR; uniform float uD; uniform sampler2D uRune, uSoft; uniform vec3 uRing; uniform vec4 uCirc, uInfo; uniform vec2 uWave; uniform float uT, uHeat;
    // one band of letters: x the letter, y the light round it
    vec2 strip(float a, float row, float v) { vec2 t = vec2(a, (row + .06 + .88 * clamp(v, 0., 1.)) / 4.); return vec2(texture2D(uRune, t).a * step(0., v) * step(v, 1.), texture2D(uSoft, t).a * smoothstep(-.3, .1, v) * (1. - smoothstep(.9, 1.3, v))); }
    float ln(float r, float at, float w) { return 1. - smoothstep(w, w + 1.1, abs(r - at)); }
    void main() {
      vec2 q = vec2(gl_FragCoord.x, uR.y * uD - gl_FragCoord.y) / uD, p = q - uRing.xy; vec3 ink = vec3(0.); float core = 0., halo = 0.;
      float r = length(p), z = uRing.z * uCirc.z, k = r / z, lit = uCirc.y;
      if (lit > 0. && k < 2.6) {
        float a = atan(p.y, p.x) / 6.28318 + .5, S = uCirc.w;
        // four seals ride on the outer ring, starting at the card's corners
        float th = (fract((a + S) * 4.) - .5) * 1.570796, nr = z * .066; vec2 o = r * vec2(cos(th), sin(th)) - vec2(z * .927, 0.); float nd = length(o), clear = smoothstep(nr, nr + 1.5, nd);
        vec2 m = strip(a + S, 0., (.985 - k) / .115) * clear;
        m += strip(a - S * 1.6, 1., (.79 - k) / .062) * .85 + strip(a + S * 2.5, 2., (.715 - k) / .026) * vec2(.7, .3) + strip(a - S * .7, 2., (1.052 - k) / .028) * vec2(.6, .25);
        float line = (ln(r, z, .9) + ln(r, z * .862, .6)) * clear + ln(r, z * .8, .6) + ln(r, z * .722, .6);
        line += ln(nd, nr, .9) + ln(nd, nr * .74, .4) + (1. - smoothstep(nr * .3, nr * .3 + 1., abs(o.x) + abs(o.y)));
        // an eight-pointed figure inside, turning the other way
        float b = abs(mod(a * 6.28318 - S * 4., .785398) - .392699), e = z * .684 * .382683, st = min(min(abs(r * cos(b) - e), abs(r * cos(.785398 - b) - e)), abs(r * cos(.785398 + b) - e)); line += (1. - smoothstep(.5, 1.6, st)) * step(k, .684) * .7;
        // it opens from the middle out, each ring drawn round from its own start
        float on = smoothstep(0., .05, uCirc.x * 1.75 - k * .65 - fract(a + floor(k * 7.) * .23)), run = .78 + .3 * pow(.5 + .5 * cos(6.28318 * (a - uT * .11)), 5.), wave = exp(-pow((k - uWave.x) / .13, 2.)) * uWave.y;
        float hard = min(m.x + line, 1.2), glow = m.y + exp(-abs(k - 1.) / .022) * .3 + exp(-abs(k - .862) / .02) * .2 + exp(-abs(k - .76) / .035) * .22 + exp(-nd / (nr * .9)) * .4;
        ink = mix(vec3(.0, .6, .315), vec3(.07, .8, .44), clamp((run - .78) * 2.4 + wave, 0., 1.));
        core = clamp(hard * (run + .12 + wave * .4) * on * lit, 0., 1.);
        halo = (glow * (run + wave * .9) * .62 * on + (exp(-abs(k - .88) / .16) * .2 + exp(-k * k * .9) * .1) * smoothstep(0., .8, uCirc.x) * (1. + wave)) * lit;
      }
      halo = min(halo + uHeat * .8 * exp(-r * r / (uRing.z * uRing.z) * 1.7), .8);       // where the two meet
      // faint behind the facts
      vec2 f = max(abs(q - uInfo.xy) - uInfo.zw, 0.); float far = 1. - .84 * (1. - smoothstep(0., 1., length(f) / 70.)); core *= far; halo *= far;
      gl_FragColor = vec4(ink * core + vec3(.2, .9, .52) * halo * (1. - core), core + halo * (1. - core));
    }`;
  let ouryu = null, ouryuRune = null;
  function ouryuStop() {
    if (!ouryu) return;
    const o = ouryu; ouryu = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.off) o.off();
    if (!o.els.length) return;
    o.els.forEach(e => e.classList.add('is-off'));
    setTimeout(() => { o.els.forEach(e => e.remove()); const x = o.gl && o.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }, 520);
  }
  // square-cut letters, made up in the manner of the series' code: bars, hooks and a loose block on a 4 x 5 grid
  function ouryuGlyph(x, k, l, t, u) {
    const r = i => { const v = Math.sin(k * 91.7 + i * 37.3) * 43758.5; return v - Math.floor(v); }, bar = (a, b, w, h) => x.fillRect(l + a * u, t + b * u, w * u, h * u);
    const side = r(0) < .5 ? 0 : 3; bar(side, r(1) < .4 ? 1 : 0, 1, r(1) < .4 ? 4 : 5);
    bar(0, r(2) < .5 ? 0 : 4, 4, 1);
    if (r(3) < .6) bar(side ? 0 : 1.6, 2, 2.4, 1);
    if (r(4) < .55) bar(side ? 0 : 3, r(2) < .5 ? 3.4 : 0, 1, 1.6);
    if (r(5) < .4) bar(side ? 1 : 2, r(2) < .5 ? 4 : 0, 1, 1);
  }
  // the bands unrolled, one to a row: letters, smaller letters between ticks, a measure. And the same, small and blurred, for the light round them
  function ouryuRunes() {
    if (ouryuRune) return ouryuRune;
    const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }, [c, x] = cv(2048, 256), [s, y] = cv(512, 64); x.fillStyle = '#fff';
    for (let i = 0; i < 40; i++) { const l = i * 51.2; if (i % 10 === 9) { x.fillRect(l + 12, 26, 26, 3); x.fillRect(l + 12, 34, 26, 3); } else ouryuGlyph(x, i + 1, l + 9, 13, 7.6); }
    for (let i = 0; i < 64; i++) { const l = i * 32; if (i % 2) ouryuGlyph(x, i + 60, l + 5, 64 + 14, 5.6); else x.fillRect(l + 14, 64 + 8, 3, i % 8 ? 22 : 48); }
    for (let i = 0; i < 256; i++) x.fillRect(i * 8, 128 + 6, 2, i % 16 ? (i % 4 ? 18 : 32) : 52);
    for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) { y.globalAlpha = .1 * Math.exp(-(i * i + j * j) / 5); y.drawImage(c, i * 1.4, j * 1.4, 512, 64); }
    return ouryuRune = [c, s];
  }
  function ouryuFor(peek, card, code, set, delay) {
    ouryuStop();
    if (!card || !(set ? OURYU_CARDS[set] || [] : Object.values(OURYU_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), R = Math.random;
    const o = ouryu = { peek, t: 0, raf: 0, els: [], off: null, gl: null }, lin = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a))), soft = k => k * k * (3 - 2 * k);
    o.t = setTimeout(() => {
      if (ouryu !== o || peek.hidden) return;
      const make = (cls, html) => { const e = document.createElement('div'); e.className = `fx-ouryu ${cls}`; e.setAttribute('aria-hidden', 'true'); e.innerHTML = `<div class="fx-ouryu-view">${html}</div>`; peek.append(e); o.els.push(e); return e; };
      const back = make('fx-ouryu-back', '<canvas></canvas><canvas></canvas>'), front = make('fx-ouryu-front', '<canvas></canvas>'), [land, cb] = back.querySelectorAll('canvas'), cf = front.querySelector('canvas'), b = cb.getContext('2d'), f = cf.getContext('2d');
      const gl = o.gl = land.getContext('webgl', { antialias: false, alpha: true, powerPreference: 'low-power' }), tex = [];
      let W, H, D, C, I, under, ring, bits, near, lp, w0 = 0, kick = 0;
      if (gl) {
        const sh = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); return q; };
        const prog = src => {
          const p = gl.createProgram(), u = {}; gl.attachShader(p, sh(gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }')); const fs = sh(gl.FRAGMENT_SHADER, src); gl.attachShader(p, fs); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p);
          if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.warn('ouryu:', gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(p)); return null; }
          for (let i = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i--;) { const n = gl.getActiveUniform(p, i).name; u[n] = gl.getUniformLocation(p, n); }
          return { p, u };
        };
        lp = prog(OURYU_LAY);
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        for (let i = 0; i < 2; i++) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i] = gl.createTexture()); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, ouryuRunes()[i]); }
      }
      const ok = !!(gl && lp);
      const fit = () => {
        const pt = getComputedStyle(peek).paddingTop; W = peek.clientWidth; H = peek.clientHeight; D = Math.min(devicePixelRatio || 1, 1.5);
        for (const e of o.els) { e.style.height = '0'; e.firstElementChild.style.top = `-${pt}`; }
        const h = Math.max(H, peek.scrollHeight); for (const e of o.els) e.style.height = `${h}px`;
        for (const c of [cb, cf]) { c.width = Math.round(W * D); c.height = Math.round(H * D); }
        C = restBox(fig, peek); I = info && restBox(info, peek); under = !I || I.l < C.r; w0 = W;
        const ch = C.b - C.t; ring = [(C.l + C.r) / 2, (C.t + C.b) / 2, under ? ch * .63 : Math.max(ch * .58, Math.min(H * .455, ch * .74))];
        if (ok) {
          land.width = Math.round(W * D); land.height = Math.round(H * D); gl.viewport(0, 0, land.width, land.height); const HH = land.height / D, u = lp.u;
          gl.useProgram(lp.p); gl.uniform2f(u.uR, W, HH); gl.uniform1f(u.uD, D); gl.uniform1i(u.uRune, 0); gl.uniform1i(u.uSoft, 1);
        }
        const bit = (r0, r1, v) => { const z = R(); return { x: R() * W, y: R() * H, r: r0 + z * z * (r1 - r0), v: v * (.6 + z * .8), a: R(), ph: R() * 6.28, kx: 0, ky: 0 }; };
        bits = Array.from({ length: Math.min(120, W * H / 8600 | 0) }, () => bit(.8, 2.7, 13)); near = Array.from({ length: under ? 5 : 9 }, () => bit(3, 5.5, 24));
      };
      fit();
      const scene = (t, v) => {
        if (!ok) return;
        const u = lp.u, sy = peek.scrollTop; gl.uniform1f(u.uT, t); gl.uniform1f(u.uHeat, v.heat); gl.uniform4f(u.uCirc, ...v.circ); gl.uniform2f(u.uWave, ...v.wave); gl.uniform3f(u.uRing, ring[0], ring[1] - sy, ring[2]);
        if (I) gl.uniform4f(u.uInfo, (I.l + I.r) / 2, (I.t + I.b) / 2 - sy, (I.r - I.l) / 2, (I.b - I.t) / 2 - 10); else gl.uniform4f(u.uInfo, -9e3, -9e3, 0, 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      // one of the two that meet: a ribbon winding in to the middle, thick at the head; the gold one sways and is finned along the back
      const streak = (u, dragon) => {
        const N = 46, [cx, cy, r0] = ring, P = [], reach = Math.max(W * .62, r0 * 1.9), y0 = cy - peek.scrollTop;
        for (let i = 0; i <= N; i++) {
          const k = u - (1 - i / N) * .5; if (k < 0 || k > 1) continue;
          const r = reach * (1 - k) ** .85 + 2, a = (dragon ? -.5 : 2.64) + k * 3.5 + (dragon ? Math.sin(i * .42 + u * 9) * .055 * (1 - k) : 0), e = i / N; P.push([cx + Math.cos(a) * r * 1.06, y0 + Math.sin(a) * r * .92, r0 * (dragon ? .052 : .07) * e ** .7 * (1 - Math.max(0, e - .86) * 7.14) * (1.1 - k * .45), e]);
        }
        if (P.length < 4) return;
        const E = P.map((p, i) => { const q = P[Math.min(i + 1, P.length - 1)], z = P[Math.max(i - 1, 0)], dx = q[0] - z[0], dy = q[1] - z[1], d = Math.hypot(dx, dy) || 1; return [-dy / d, dx / d, dx / d, dy / d]; });
        const edge = s => P.map((p, i) => [p[0] + E[i][0] * p[2] * s, p[1] + E[i][1] * p[2] * s]);
        const h = P[P.length - 1], z = P[0], g = b.createLinearGradient(z[0], z[1], h[0], h[1]), [c0, c1, c2] = dragon ? ['196 136 36', '220 162 56', '244 200 104'] : ['6 7 9', '8 9 12', '18 20 24']; g.addColorStop(0, `rgb(${c0} / 0)`); g.addColorStop(.45, `rgb(${c1} / .85)`); g.addColorStop(1, `rgb(${c2} / 1)`);
        b.fillStyle = g;
        if (dragon) for (let i = 8; i < P.length - 3; i += 3) { const p = P[i], e = E[i], m = p[2] * 2.3; b.globalAlpha = p[3]; b.beginPath(); b.moveTo(p[0] + e[2] * m * .7, p[1] + e[3] * m * .7); b.lineTo(p[0] - e[0] * m - e[2] * m * .9, p[1] - e[1] * m - e[3] * m * .9); b.lineTo(p[0] - e[2] * m * .4, p[1] - e[3] * m * .4); b.fill(); }
        b.globalAlpha = 1; b.beginPath(); edge(1).concat(edge(-1).reverse()).forEach((p, i) => i ? b.lineTo(...p) : b.moveTo(...p)); b.closePath(); b.fill();
        b.lineWidth = dragon ? 1 : 1.5; b.strokeStyle = dragon ? 'rgb(255 248 222 / .8)' : 'rgb(196 214 206 / .8)'; for (let i = 1, q = edge(dragon ? .3 : 1); i < q.length; i++) { b.globalAlpha = P[i][3] ** 2; b.beginPath(); b.moveTo(...q[i - 1]); b.lineTo(...q[i]); b.stroke(); }
      };
      // the circle without WebGL: its rings and letters, drawn flat
      const plain = al => {
        const [cx, cy, z] = ring; b.save(); b.translate(cx, cy - peek.scrollTop); b.globalAlpha = al * .8; b.strokeStyle = b.fillStyle = '#0fa75c';
        for (const [k, w] of [[1, 1.8], [.862, 1.2], [.8, 1.2], [.722, 1.2]]) { b.lineWidth = w; b.beginPath(); b.arc(0, 0, z * k, 0, 6.2832); b.stroke(); }
        const row = (n, k, h, s) => { for (let i = 0; i < n; i++) { b.save(); b.rotate(i / n * 6.2832); ouryuGlyph(b, i + s, -h * .4, -z * k - h / 2, h / 5); b.restore(); } }; row(38, .927, z * .07, 1); row(40, .76, z * .036, 60); b.restore();
        if (!under) { const g = b.createLinearGradient(I.l - 60, 0, I.l, 0); g.addColorStop(0, 'rgb(0 0 0 / 0)'); g.addColorStop(1, 'rgb(0 0 0 / .84)'); b.save(); b.globalCompositeOperation = 'destination-out'; b.fillStyle = g; b.fillRect(I.l - 60, 0, W, H); b.restore(); }      // faint behind the facts
      };
      const calm = (p, sy) => { if (!I) return 1; const dx = Math.max(0, I.l - p.x, p.x - I.r), dy = Math.max(0, I.t - sy - p.y, p.y - I.b + sy); return .25 + .75 * lin(Math.hypot(dx, dy), 0, 80); };
      const MEET = 1420, paint = (t, dt, age) => {
        const sy = peek.scrollTop; for (const c of [b, f]) { c.setTransform(D, 0, 0, D, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, H); }
        if (!ok) plain(lin(age, MEET, MEET + 900));
        const u = lin(age, 180, MEET); if (u > 0 && age < MEET + 320) { const k = u ** 1.35 + lin(age, MEET, MEET + 320) * .5; streak(k, false); streak(k, true); }       // the tails run in after the heads
        // squares of data going up; a toss pushes them outward
        const come = lin(age, MEET + 300, MEET + 1900), draw = (c, p, al) => {
          if (dt) {
            if (kick > .02) { const dx = p.x - ring[0], dy = p.y - ring[1] + sy, d = Math.hypot(dx, dy) + 30, q = kick * 300 * Math.exp(-d / 420) * dt; p.kx += dx / d * q; p.ky += dy / d * q; }
            const s = 2 ** -(dt * 2); p.kx *= s; p.ky *= s; p.x += (Math.sin(t * .4 + p.ph) * 3 + p.kx) * dt; p.y += (p.ky - p.v) * dt;
            if (p.y < -8) { p.y = H + 8; p.x = R() * W; } if (p.x < -8) p.x = W + 8; else if (p.x > W + 8) p.x = -8;
          }
          const r = p.r, g = (.55 + .45 * Math.sin(t * (.5 + p.a) + p.ph)) * al * come * calm(p, sy) * lin(p.y, 0, H * .22); if (g < .01) return;
          c.globalAlpha = g; c.fillStyle = c.strokeStyle = p.a < .3 ? '#0b8f4d' : p.a < .8 ? '#1cb368' : '#45d18c';
          if (r > 2 && p.a > .42) { c.lineWidth = .9; c.strokeRect(p.x - r, p.y - r, r * 2, r * 2); } else c.fillRect(p.x - r * .8, p.y - r * .8, r * 1.6, r * 1.6);
        };
        for (const p of bits) draw(b, p, .85); for (const p of near) draw(f, p, .4);
      };
      requestAnimationFrame(() => { if (ouryu === o) { o.els.forEach(e => e.classList.add('is-on')); } });
      const still = () => { scene(0, { heat: 0, circ: [1, .95, 1, 0], wave: [9, 0] }); paint(3, 0, 1e5); }, born = performance.now();
      let rt = 0, last = 0, t = 0, turn = 0, n = 0, sy0 = 0, hit = -1e9;
      const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (ouryu === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { fit(); if (reduce) still(); } }, 160); };
      const onToss = e => { const now = performance.now(); if (reduce || e.target.closest('button, a') || now - born < MEET + 1500 || now - hit < 1100) return; hit = now; kick = 1; };
      const onScroll = () => { if (reduce) still(); };
      fig.addEventListener('click', onToss); addEventListener('resize', onSize); peek.addEventListener('scroll', onScroll, { passive: true });
      o.off = () => { clearTimeout(rt); fig.removeEventListener('click', onToss); removeEventListener('resize', onSize); peek.removeEventListener('scroll', onScroll); };
      if (reduce) { still(); return; }
      const tick = now => {
        if (ouryu !== o) return;
        o.raf = requestAnimationFrame(tick);
        const dt = last ? Math.min(.05, (now - last) / 1000) : 0, age = now - born, k = now - hit, sy = peek.scrollTop; last = now; t += dt; kick *= 2 ** -(dt * 2.6);
        const open = lin(age, MEET - 40, MEET + 1300), grow = 1 - (1 - lin(age, MEET - 40, MEET + 1000)) ** 3; turn += dt * (.011 + kick * .07 + (age > MEET ? (1 - grow) * .1 : 0));
        if (age < MEET + 1800 || k < 1000 || sy !== sy0 || !(n++ & 1)) scene(t, {                    // at rest it turns so slowly that every other frame will do
          heat: lin(age, 700, MEET) ** 3 * .6 * (1 - soft(lin(age, MEET, MEET + 900))),
          circ: [open, age < MEET - 40 ? 0 : (.9 + .1 * Math.sin(t * 1.15)) * (1 + .35 * (1 - lin(age, MEET + 500, MEET + 1700))), .5 + .5 * grow, turn],
          wave: [.35 + lin(k, 0, 900) * 1.05, k < 900 ? 1 - lin(k, 450, 900) : 0]
        });
        sy0 = sy; paint(t, dt, age);
      };
      o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- Olympus (Jupitermon: Wrath Mode, Digimon BT26-103 P2): the card stands as the god's image does, in the front of his
     temple. Steps come up, fluted columns rise out of them, the beam is set down on top and shakes a little dust loose, and then
     the light falls between the columns. The frieze carries two things out of the art in gold, the bolt of his beard and the ring
     with its hanging drop; they kindle from the card outwards, again now and then, and on a toss, which also brings the light down
     once more. The page stays light: white marble held by cool shade, the light a thin gold. Everything is painted once (2D) when
     the size is known and then only moved. The columns are placed by the card and by the facts, which keep a clear bay of their
     own. Reduced motion: the temple standing, lit and still. */
  const OLYMP_CARDS = { bt26: ['BT26-103 P2'] };
  const OLYMP_BOLT = [[.14, -1], [-.5, .16], [-.06, .16], [-.2, 1], [.5, -.22], [.05, -.22], [.34, -1]];
  let olymp = null;
  function olympStop() {
    if (!olymp) return;
    const o = olymp; olymp = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.off) o.off();
    o.els.forEach(e => e.classList.add('is-off'));
    setTimeout(() => o.els.forEach(e => e.remove()), 520);
  }
  const olympCv = (w, h, d) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * d)); c.height = Math.max(1, Math.round(h * d)); const x = c.getContext('2d'); x.scale(d, d); return [c, x]; };
  // smooth noise that repeats every n cells across
  function olympNoise(n, seed) {
    const g = (i, j) => { const v = Math.sin((((i % n) + n) % n) * 127.1 + j * 311.7 + seed * 74.7) * 43758.5453; return v - Math.floor(v); };
    return (x, y) => { const i = Math.floor(x), j = Math.floor(y), s = k => k * k * (3 - 2 * k), u = s(x - i), v = s(y - j); return (g(i, j) * (1 - u) + g(i + 1, j) * u) * (1 - v) + (g(i, j + 1) * (1 - u) + g(i + 1, j + 1) * u) * v; };
  }
  // the marble's veins, the cloud at the foot and the light: painted small, once, for every opening
  let olympStuff = null;
  function olympGrain() {
    if (olympStuff) return olympStuff;
    const fill = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), m = x.createImageData(w, h); for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < w; i++, k += 4) { const p = f(i, j); m.data[k] = p[0]; m.data[k + 1] = p[1]; m.data[k + 2] = p[2]; m.data[k + 3] = p[3]; } x.putImageData(m, 0, 0); return c; };
    const a = olympNoise(4, 1), b = olympNoise(8, 2), c = olympNoise(16, 3), d = olympNoise(32, 4);
    const vein = fill(256, 256, (i, j) => { const x = i / 64, y = j / 64, w = a(x, y) * .9 + b(x * 2, y * 2) * .4 + c(x * 4, y * 4) * .16, f = (x * .5 + y * .25 + w * .62) % 1, v = Math.max(0, 1 - Math.abs(f - .5) * 26), u = Math.max(0, 1 - Math.abs((f + .37) % 1 - .5) * 9), on = Math.max(0, b(x * 2 + 5, y * 2) * 1.7 - .7); return [112, 114, 126, (96 * v + 30 * u) * on + 12 * d(x * 8, y * 8)]; });
    const cloud = fill(256, 72, (i, j) => { const x = i / 64, y = j / 64, v = a(x, y * 1.6) * .5 + b(x * 2, y * 3) * .28 + c(x * 4, y * 5) * .15 + d(x * 8, y * 9) * .07, e = j / 71, up = Math.min(1, e / .75), body = Math.max(0, Math.min(1, (v - .68 + up * .5) / .26)), l = Math.max(0, Math.min(1, (v - .36) * 2.6)); return [222 + 30 * l, 229 + 24 * l, 241 + 13 * l, 235 * body * body * (3 - 2 * body) * Math.min(1, (1 - e) * 3.4)]; });
    // light: soft across with finer streaks in it, thinning to nothing at the end
    const ray = fill(128, 128, (i, j) => { const u = i / 63.5 - 1, e = j / 127, s = .5 + .5 * c(i / 11, 2.5), g = Math.max(0, 1 - u * u); const m = Math.min(1, g * 2.6); return [240 + 12 * g, 184 + 30 * g, 78 + 56 * g, 255 * m * m * (3 - 2 * m) * s * Math.min(1, e * 9) * Math.pow(1 - e, .7)]; });
    return olympStuff = { vein, cloud, ray };
  }
  // one column, w wide at the foot and h tall, turned towards a light at the upper left: an Attic base, fluted shaft, scrolled capital
  function olympColumn(w, h, d) {
    const [c, x] = olympCv(w * 1.5, h, d), W = c.width, H = c.height, m = x.createImageData(W, H), q = m.data, px = w * d, cl = v => v < 0 ? 0 : v > 1 ? 1 : v;
    const top = .4, foot = h / w - .43;
    for (let j = 0, k = 0; j < H; j++) {
      const Y = (j + .5) / px, up = h / w - Y; let r = 0, ny = 0, gold = 0, flat = 0, flute = 0;
      if (Y < .2) { k += W * 4; continue; }
      if (Y < .345) { const v = (Y - .2) / .145; r = .5 - .05 * v * v; ny = -.35; }
      else if (Y < top) { const v = (Y - .3725) / .0275; r = .425 + .025 * Math.sqrt(Math.max(0, 1 - v * v)); ny = -v; gold = 1; }
      else if (Y < foot) { const v = (Y - top) / (foot - top); r = .412 + .078 * v + .012 * Math.sin(Math.PI * v); flute = 1; r += .03 * Math.max(0, 1 - (foot - Y) / .07) ** 2; }
      else if (up > .345) { const v = (up - .3875) / .0425; r = .515 + .045 * Math.sqrt(Math.max(0, 1 - v * v)); ny = v; }
      else if (up > .285) { const v = (up - .315) / .03; r = .515 + .03 * v * v; ny = -v * .7 - .35; }
      else if (up > .255) { r = .56; gold = 1; }
      else if (up > .125) { const v = (up - .19) / .065; r = .575 + .07 * Math.sqrt(Math.max(0, 1 - v * v)); ny = v; }
      else { r = .675; flat = 1; ny = up > .105 ? .9 : 0; }
      const shadow = 1 - .42 * Math.max(0, 1 - (Y - .3) / .95) ** 1.5, end = Math.min(Y - top, foot - Y);
      for (let i = 0; i < W; i++, k += 4) {
        const X = (i + .5) / px - .75, cov = cl((r - Math.abs(X)) * px + .5); if (!cov) continue;
        const u = Math.max(-1, Math.min(1, X / r)), th = Math.asin(u), cs = Math.sqrt(1 - u * u); let na = flat ? -.25 : th, ao = 1;
        if (flute) {
          const z = th / (Math.PI / 11) + .5, g = (z - Math.floor(z)) * 2 - 1, in0 = .8;
          if (Math.abs(g) < in0) { const v = g / in0, deep = cl((end / .075 - 1 + Math.sqrt(1 - v * v)) * 3) * cl((cs - .08) * 3.2); na = th - v * 1.02 * deep; ao = 1 - .17 * Math.sqrt(1 - v * v) * deep; }
        }
        let l = Math.max(0, Math.cos(na + .72)) * .86 + .14 + ny * .2; l = cl(l * ao * shadow * (flat ? .94 : 1));
        const rim = cl((u - .45) / .55) * .24 * (1 - l);                     // the gold of the card thrown back into the shade
        let R, G, B;
        if (gold) { R = 118 + 137 * l; G = 80 + 142 * l; B = 24 + 116 * l * l; }
        else if (l < .55) { const t = l / .55; R = 138 + 80 * t; G = 142 + 77 * t; B = 158 + 66 * t; }
        else { const t = (l - .55) / .45; R = 218 + 37 * t; G = 219 + 33 * t; B = 224 + 20 * t; }
        q[k] = R + (236 - R) * rim; q[k + 1] = G + (194 - G) * rim; q[k + 2] = B + (120 - B) * rim; q[k + 3] = 255 * cov;
      }
    }
    x.putImageData(m, 0, 0);
    // the capital: a cushion rolled up at both ends, a slab over it
    x.save(); x.scale(w, w); x.translate(.75, 0);
    const grad = (y0, y1, ...s) => { const g = x.createLinearGradient(0, y0, 0, y1); s.forEach((v, i) => g.addColorStop(i / (s.length - 1), v)); return g; }, side = (a, b, ...s) => { const g = x.createLinearGradient(a, 0, b, 0); s.forEach((v, i) => g.addColorStop(i / (s.length - 1), v)); return g; };
    x.fillStyle = side(-.6, .6, '#fffaf0', '#dfe3ec', '#a3acc2'); x.fillRect(-.52, .09, 1.04, .15); x.fillStyle = 'rgb(84 96 128 / .3)'; x.fillRect(-.52, .215, 1.04, .03);
    for (let i = -3; i <= 3; i++) { x.fillStyle = side(i * .115 - .05, i * .115 + .05, '#f6dc94', '#a87428'); x.beginPath(); x.ellipse(i * .115, .262, .036, .04, 0, 0, 6.2832); x.fill(); }
    for (const s of [-1, 1]) {
      x.save(); x.translate(s * .5, .225); x.scale(s, 1);
      const g = x.createRadialGradient(-.05 * s, -.07, .02, 0, 0, .19); g.addColorStop(0, '#fffaf0'); g.addColorStop(.62, s < 0 ? '#e6e9f0' : '#ccd2df'); g.addColorStop(1, s < 0 ? '#b3bbce' : '#97a1ba'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, .185, 0, 6.2832); x.fill();
      for (const [col, lw, off] of [['rgb(78 88 118 / .55)', .034, .008], ['#c99a40', .02, 0]]) { x.strokeStyle = col; x.lineWidth = lw; x.lineCap = 'round'; x.beginPath(); for (let i = 0; i <= 60; i++) { const a = -Math.PI / 2 + i / 60 * Math.PI * 4.2, r = .165 * Math.pow(.86, i / 60 * 12.5); x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r + off, Math.sin(a) * r + off); } x.stroke(); }
      x.fillStyle = '#e9c467'; x.beginPath(); x.arc(0, 0, .032, 0, 6.2832); x.fill(); x.restore();
    }
    x.fillStyle = side(-.7, .7, '#fffdf7', '#eceff5', '#b4bccf'); x.fillRect(-.69, 0, 1.38, .1); x.fillStyle = grad(.08, .1, 'rgb(84 96 128 / .12)', 'rgb(84 96 128 / .5)'); x.fillRect(-.69, .08, 1.38, .02); x.restore();
    x.save(); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = .55; x.fillStyle = x.createPattern(olympGrain().vein, 'repeat'); x.fillRect(0, 0, w * 1.5, h); x.restore();
    return c;
  }
  // the two reliefs: the bolt, and the ring with its drop. `lit`: as they look kindled
  function olympSign(x, ring, s, lit) {
    const shape = () => { x.beginPath(); if (ring) { x.ellipse(0, -s * .42, s * .86, s * .34, 0, 0, 6.2832); x.ellipse(0, -s * .42, s * .66, s * .2, 0, 0, 6.2832, true); x.rect(-s * .035, -s * .12, s * .07, s * .5); x.moveTo(s * .24, s * .58); x.arc(0, s * .58, s * .24, 0, 6.2832); } else OLYMP_BOLT.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0] * s, p[1] * s)); x.closePath(); };
    if (lit) { x.shadowColor = 'rgb(240 150 30 / .9)'; x.shadowBlur = s * 1.1; x.fillStyle = ring ? '#ff9a4a' : '#ffd561'; shape(); x.fill(); x.shadowBlur = s * .35; x.fill(); x.shadowBlur = 0; x.fillStyle = 'rgb(255 250 226 / .75)'; x.save(); x.scale(.6, .78); shape(); x.restore(); if (!ring) x.fill(); return; }
    x.save(); x.translate(s * .07, s * .1); x.fillStyle = 'rgb(70 80 110 / .42)'; shape(); x.fill(); x.restore();
    const g = x.createLinearGradient(-s * .5, -s, s * .5, s); g.addColorStop(0, '#f7e2a0'); g.addColorStop(.45, '#d3a146'); g.addColorStop(1, '#96691f'); x.fillStyle = g; shape(); x.fill();
    x.strokeStyle = 'rgb(255 246 212 / .75)'; x.lineWidth = Math.max(.5, s * .045); x.stroke();
  }
  function olympFor(peek, card, code, set, delay) {
    olympStop();
    if (!card || !(set ? OLYMP_CARDS[set] || [] : Object.values(OLYMP_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), R = Math.random, lin = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a))), soft = k => k * k * (3 - 2 * k), out = k => 1 - (1 - k) ** 4;
    const o = olymp = { peek, t: 0, raf: 0, els: [], off: null };
    o.t = setTimeout(() => {
      if (olymp !== o || peek.hidden) return;
      const make = cls => { const e = document.createElement('div'); e.className = `fx-olymp ${cls}`; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<div class="fx-olymp-view"><canvas></canvas></div>'; peek.append(e); o.els.push(e); return e.querySelector('canvas'); };
      const cb = make('fx-olymp-back'), cf = make('fx-olymp-front'), b = cb.getContext('2d'), f = cf.getContext('2d'), G = olympGrain(), SET = 2260;      // SET: when the beam lands
      let W, H, D, C, I, under, w, eb, eh, ys, st, cols, P, pillar, beam, steps, far, hush, signs, gold, TH, bits, near, rays, T, tx, done, w0 = 0, dust = [];
      const fit = () => {
        const pt = getComputedStyle(peek).paddingTop; W = peek.clientWidth; H = peek.clientHeight; D = Math.min(devicePixelRatio || 1, 1.5); w0 = W; done = false;
        for (const e of o.els) { e.style.height = '0'; e.firstElementChild.style.top = `-${pt}`; }
        const full = Math.max(H, peek.scrollHeight); for (const e of o.els) e.style.height = `${full}px`;
        for (const c of [cb, cf]) { c.width = Math.round(W * D); c.height = Math.round(H * D); }
        C = restBox(fig, peek); I = info && restBox(info, peek); under = !I || I.l < C.r;
        const ch = C.b - C.t, pv = (x, a, h) => { x.save(); x.globalCompositeOperation = 'source-atop'; x.globalAlpha = a; x.fillStyle = x.createPattern(G.vein, 'repeat'); x.fillRect(0, 0, W, h); x.restore(); };
        w = ch * .135; eb = C.t + w * .05; eh = w * 1.3; ys = C.b + w * (under ? .1 : .46); st = w * (under ? .21 : .27); TH = Math.ceil(ys + st * 3 + w * 1.1);
        // the bay round the card, then one wide enough for the facts, then the same again outwards
        const cl = under ? C.l - w * .2 : C.l - w * 1.05, cr = under ? C.r + w * .2 : Math.min(I.l - w * .72, C.r + w * 1.05), S = cr - cl; P = S / Math.max(2, 2 * Math.round(S / w / 2.3)); cols = [cl, cr];
        let e = under ? cr + S : cr + P * Math.ceil((I.r + w * .7 - cr) / P); for (; e < W + w; e += S) cols.push(e); for (e = cl - S; e > -w; e -= S) cols.unshift(e);
        pillar = olympColumn(w, ys - eb, D);
        const band = (x, y, h, ...s) => { const g = x.createLinearGradient(0, y, 0, y + h); s.forEach((v, i) => g.addColorStop(i / (s.length - 1), v)); x.fillStyle = g; x.fillRect(0, y, W, h + .4); };
        // what lies on the columns, from the bottom up: two plain bands, the frieze, dentils, the eaves and their gold edge
        const roof = w * .34; [beam] = olympCv(W, eh + roof, D); let x = beam.getContext('2d'); x.translate(0, roof);
        const y = v => eh - v * w; band(x, y(.15), .15 * w, '#f0f1f3', '#d5d8e0'); band(x, y(.33), .18 * w, '#fbfaf6', '#e2e6ee'); x.fillStyle = 'rgb(90 102 134 / .34)'; x.fillRect(0, y(.15), W, w * .018); x.fillRect(0, eh - w * .02, W, w * .02);
        band(x, y(.37), .04 * w, '#f9e6a8', '#b9842f'); band(x, y(.87), .5 * w, '#d3d6de', '#e9eaee', '#f1f1f2'); x.fillStyle = 'rgb(86 98 130 / .4)'; x.fillRect(0, y(.87), W, w * .035);
        band(x, y(1.01), .14 * w, '#a9b3c9', '#bcc5d6'); for (let i = -1, n = P / Math.round(P / (w * .135)); i * n < W + P; i++) { const l = ((cl % n) + i * n) - n * .31; x.fillStyle = '#fbfaf6'; x.fillRect(l, y(1.0), n * .62, w * .105); x.fillStyle = 'rgb(84 96 128 / .4)'; x.fillRect(l + n * .5, y(1.0), n * .12, w * .105); }
        band(x, y(1.2), .19 * w, '#ffffff', '#f3f3f2', '#d5dae6'); x.fillStyle = 'rgb(84 96 128 / .45)'; x.fillRect(0, y(1.01), W, w * .025); band(x, y(1.26), .06 * w, '#f9e6a8', '#b9842f');
        pv(x, .5, eh);
        const shut = peek.querySelector('.peek-close, .cp-close'), sb = shut && shut.getBoundingClientRect(), pb = peek.getBoundingClientRect(), sx = sb ? sb.left + sb.width / 2 - pb.left : -999, sy0 = sb ? sb.top + sb.height / 2 - pb.top : 0;
        signs = []; for (let k = -Math.ceil(cl / P) - 1; cl + k * P < W + P; k++) { const at = cl + k * P; if (Math.abs(at - sx) < w * .5 && Math.abs(sy0 - (eb - eh + y(.62))) < w * .7) continue; signs.push({ x: at, ring: !(k & 1), d: Math.abs(at - (C.l + C.r) / 2) }); }
        const sz = w * .18, gy = y(.62); for (const s of signs) { x.save(); x.translate(s.x, gy); olympSign(x, s.ring, sz); x.restore(); if (eb - eh < w * .25) continue;
          x.save(); x.translate(s.x, -w * .02); x.scale(w, w); const g = x.createLinearGradient(-.1, -.3, .12, 0); g.addColorStop(0, '#f7e2a0'); g.addColorStop(1, '#a87428'); x.fillStyle = g; for (const r of [-1.05, 1.05, -.55, .55, 0]) { x.save(); x.rotate(r); x.beginPath(); x.ellipse(0, -.15, .038, .13, 0, 0, 6.2832); x.fill(); x.restore(); } x.restore(); }
        gold = [0, 1].map(r => { const [c, q] = olympCv(sz * 6, sz * 6, D); q.translate(sz * 3, sz * 3); olympSign(q, r, sz, 1); return c; });
        // three steps, jointed like laid blocks
        [steps] = olympCv(W, st * 3 + w * 1.1, D); x = steps.getContext('2d');
        for (let i = 0; i < 3; i++) { const t = i * st; band(x, t, st, '#e9eaed', '#d6d9e0', '#bfc4d0'); x.fillStyle = '#ffffff'; x.fillRect(0, t, W, Math.max(1.5, st * .2)); { const y0 = t + Math.max(1.5, st * .2), g = x.createLinearGradient(0, y0, 0, y0 + st * .4); g.addColorStop(0, 'rgb(78 84 108 / .4)'); g.addColorStop(1, 'rgb(78 84 108 / 0)'); x.fillStyle = g; x.fillRect(0, y0, W, st * .4); } x.fillStyle = 'rgb(84 96 128 / .3)'; for (let l = cl + (i & 1 ? P : 0) - Math.ceil(cl / P / 2 + 1) * 2 * P; l < W; l += P * 2) x.fillRect(l, t + st * .2, 1, st * .8); }
        band(x, st * 3, w * 1.1, 'rgb(186 195 213 / .75)', 'rgb(214 221 233 / 0)'); pv(x, .5, st * 3);
        // behind: a little sky, and a second row gone pale with distance
        [far] = olympCv(W, TH, D); x = far.getContext('2d'); const g0 = x.createLinearGradient(0, eb, 0, ys); g0.addColorStop(0, 'rgb(196 212 236 / .5)'); g0.addColorStop(.6, 'rgb(228 234 244 / .34)'); g0.addColorStop(1, 'rgb(252 240 214 / .4)'); x.fillStyle = g0; x.fillRect(0, eb, W, ys - eb);
        x.globalAlpha = .42; const fh = (ys - eb) * .84, fw = w * .74, fy = ys - w * .2; for (let l = cl + S / 2 - Math.ceil(cl / (S / 3) + 2) * S / 3; l < W + w; l += S / 3) if (under || l < I.l - w * .5 || l > I.r + w * .7) x.drawImage(pillar, l - fw * .75, fy - fh, fw * 1.5, fh); x.drawImage(beam, 0, (roof + y(.37)) * D, beam.width, w * .37 * D, 0, fy - fh - w * .26, W, w * .27); x.globalAlpha = 1;
        // where the facts are read the stone is only a breath
        hush = null; if (I) { const m = 30, hw = I.r - I.l, hh = I.b - I.t; let hx; [hush, hx] = olympCv(hw + m * 2, hh + m * 2, 1); hx.fillStyle = 'rgb(0 0 0 / .125)'; for (let i = 0; i < 18; i++) { const k = i / 17 * m * 1.1; hx.beginPath(); hx.roundRect ? hx.roundRect(k, k, hw + m * 2 - k * 2, hh + m * 2 - k * 2, m) : hx.rect(k, k, hw + m * 2 - k * 2, hh + m * 2 - k * 2); hx.fill(); } }
        [T, tx] = olympCv(W, TH, D);
        // the light leans in from the upper left: one broad fall on the card, thinner ones in the other bays
        const cx = (C.l + C.r) / 2, cw = C.r - C.l; rays = [[-.62, .5, .8, .1], [-.4, .16, 1, .02], [-.16, .34, 1, 0], [.2, .22, .9, .08], [.44, .42, .75, .16], [.74, .14, .7, .24]].map(([a0, w0, a, s]) => ({ x: cx + a0 * cw, w: w0 * cw, a, s }));
        for (const c of cols) if (c > cr + 1) rays.push({ x: c - w * 1.2, w: w * 1.1, a: .55, s: .28 }, { x: c + w * .2, w: w * .5, a: .5, s: .3 }); for (const c of cols) if (c < cl - 1) rays.push({ x: c + S * .45, w: w * 1.6, a: .5, s: .3 }, { x: c + S * .66, w: w * .6, a: .5, s: .26 });
        const bit = (r0, r1, v) => { const z = R(); return { x: R() * W, y: R() * Math.min(H, TH), r: r0 + z * z * (r1 - r0), v: v * (.5 + z), a: R(), ph: R() * 6.28 }; };
        bits = Array.from({ length: Math.min(90, W * H / 11000 | 0) }, () => bit(.6, 1.7, 7)); near = Array.from({ length: under ? 4 : 8 }, () => bit(1.4, 2.6, 13));
      };
      fit();
      // the stone, in its place or on its way there
      const build = age => {
        if (done) return; tx.clearRect(0, 0, W, TH);
        const s = out(lin(age, 80, 900)), mid = (C.l + C.r) / 2, hgt = ys - eb;
        tx.save(); tx.beginPath(); tx.rect(0, 0, W, ys + 1); tx.clip();
        for (const c of cols) { const at = 360 + Math.min(700, Math.abs(c - mid) / Math.max(W, 700) * 900), k = out(lin(age, at, at + 1350)); if (k > 0) tx.drawImage(pillar, c - w * .75, eb + (1 - k) * (hgt + 4), w * 1.5, hgt); }
        tx.restore(); tx.globalAlpha = s; tx.drawImage(steps, 0, ys + (1 - s) * st * 2, W, st * 3 + w * 1.1); tx.globalAlpha = 1;
        const e = lin(age, SET - 720, SET), roof = w * .34, drop = (1 - e * e * (3 - 2 * e)) * (eh + roof) * 1.25 - Math.sin(lin(age, SET, SET + 260) * Math.PI) * w * .022; if (e > 0) tx.drawImage(beam, 0, eb - eh - roof - drop, W, eh + roof);
        if (age > SET + 400) done = true;
      };
      const shine = (x, k, al, t) => {
        if (k <= 0 || al <= 0) return; const tan = .3, y0 = eb - w * .1, len = ys + st * 2 - y0, cy = (C.t + C.b) / 2;
        for (const r of rays) { const q = soft(lin(k, r.s, r.s + .7)); if (!q) continue; x.save(); x.globalAlpha = al * r.a * Math.min(1, q * 1.6) * (.86 + .14 * Math.sin(t * .5 + r.x)); x.transform(1, 0, tan, 1, r.x - (cy - y0) * tan, y0); x.drawImage(G.ray, -r.w / 2 + Math.sin(t * .17 + r.s * 20) * w * .06, 0, r.w, len * q * 1.12); x.restore(); }
      };
      const paint = (t, dt, age, k, glint) => {
        const sy = peek.scrollTop; for (const c of [b, f]) { c.setTransform(D, 0, 0, D, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, W, H); c.translate(0, -sy); }
        build(age); const fall = lin(age, SET - 60, SET + 1500), surge = k < 1600 ? Math.sin(Math.PI * lin(k, 0, 1600) ** .7) : 0, lit = fall < 1 ? Math.sin(Math.PI * fall) * .5 : 0;
        b.globalAlpha = soft(lin(age, SET - 700, SET + 300)); b.drawImage(far, 0, 0, W, TH); b.globalAlpha = 1;
        shine(b, fall, .5 + surge * .3, t); b.drawImage(T, 0, 0, W, TH); shine(b, fall, .34 + surge * .3 + lit * .3, t);
        // the light lying on the steps under the card
        if (fall > .5) { const cx = (C.l + C.r) / 2 + w * .6, rw = (C.r - C.l) * .62, g = b.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgb(250 206 110 / ${(.5 + surge * .25) * soft(lin(fall, .5, 1))})`); g.addColorStop(1, 'rgb(250 206 110 / 0)'); b.save(); b.translate(cx, ys + st * .6); b.scale(rw, st * 1.9); b.fillStyle = g; b.fillRect(-1, -1, 2, 2); b.restore(); }
        // the frieze kindles from the card outwards
        const s3 = w * .18 * 3, gy = eb - w * .62, run = (ms, s) => { const v = ms - s.d * 1.15; return v < 0 || v > 1150 ? 0 : Math.sin(Math.PI * (v / 1150) ** .6); };
        if (age > SET) for (const s of signs) { const v = Math.max(run(age - SET - 150, s), run(k, s), run(glint, s) * .7); if (v > .02) { b.globalAlpha = v; b.drawImage(gold[+s.ring], s.x - s3, gy - s3, s3 * 2, s3 * 2); } }
        // cloud about the foot of the steps
        const ch = w * (under ? .9 : 1.3), cy = ys + st * 3 - ch * .34, come = soft(lin(age, 0, 1300)); for (const [v, al, z, up] of [[5, .75, 1.5, .16], [-8, .9, 1, 0]]) { const cw = ch * 5.2 * z; b.globalAlpha = al * come; for (let l = -((t * v + 900) % cw + cw) % cw; l < W; l += cw) b.drawImage(G.cloud, l, cy - ch * up, cw + .6, ch * z); }
        if (hush) { b.globalAlpha = 1; b.globalCompositeOperation = 'destination-out'; b.drawImage(hush, I.l - 30, I.t - 30); b.globalCompositeOperation = 'source-over'; }
        // dust shaken out when the beam is set down, then gold motes sinking through the light
        if (dt) dust = dust.filter(p => (p.l -= dt) > 0); for (const p of dust) { p.vy += 210 * dt; p.x += p.vx * dt; p.y += p.vy * dt; b.globalAlpha = Math.min(1, p.l * 1.6) * .7; b.fillStyle = p.c; b.fillRect(p.x, p.y, p.r, p.r); }
        b.setTransform(D, 0, 0, D, 0, 0); f.setTransform(D, 0, 0, D, 0, 0);
        const come2 = lin(age, SET + 300, SET + 2000), mote = (x, p, al) => { if (dt) { p.y += (p.v * (1 + surge * 2)) * dt; p.x += (p.v * .3 + Math.sin(t * .5 + p.ph) * 4) * dt; if (p.y > Math.min(H, TH - sy) + 4) { p.y = -4; p.x = R() * W; } if (p.x > W + 4) p.x = -4; }
          const near0 = I ? Math.hypot(Math.max(0, I.l - p.x, p.x - I.r), Math.max(0, I.t - sy - p.y, p.y - I.b + sy)) : 99, v = (.5 + .5 * Math.sin(t * (.6 + p.a) + p.ph)) * al * come2 * (.15 + .85 * lin(near0, 0, 70)) * lin(p.y, 0, 60); if (v < .02) return; x.globalAlpha = v; x.fillStyle = p.a < .5 ? '#b27c22' : '#d69f3c'; x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.2832); x.fill(); };
        for (const p of bits) mote(b, p, .8); for (const p of near) mote(f, p, .5);
        // and over the card itself only while it comes down
        const over = Math.max(lit * .5, surge * .34); if (over > .01) { f.save(); f.translate(0, -sy); f.beginPath(); f.rect(C.l - 2, C.t - 2, C.r - C.l + 4, C.b - C.t + 4); f.clip(); shine(f, fall, over, t); f.restore(); }
      };
      requestAnimationFrame(() => { if (olymp === o) o.els.forEach(e => e.classList.add('is-on')); });
      const still = () => paint(3, 0, 1e6, 1e9, 1e9), born = performance.now(); let rt = 0, last = 0, t = 0, hit = -1e9, next = SET + 9000, shook = false;
      const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (olymp === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { fit(); if (reduce) still(); } }, 160); };
      const onToss = e => { const now = performance.now(); if (reduce || e.target.closest('button, a') || now - born < SET + 1500 || now - hit < 1700) return; hit = now; };
      const onScroll = () => { if (reduce) still(); };
      fig.addEventListener('click', onToss); addEventListener('resize', onSize); peek.addEventListener('scroll', onScroll, { passive: true });
      o.off = () => { clearTimeout(rt); fig.removeEventListener('click', onToss); removeEventListener('resize', onSize); peek.removeEventListener('scroll', onScroll); };
      if (reduce) { still(); return; }
      const tick = now => {
        if (olymp !== o) return; o.raf = requestAnimationFrame(tick);
        const dt = last ? Math.min(.05, (now - last) / 1000) : 0, age = now - born; last = now; t += dt;
        if (!shook && age > SET) { shook = true; for (const c of cols) for (let i = 0; i < 12; i++) dust.push({ x: c + (R() - .5) * w * 1.4, y: eb + R() * 3, vx: (R() - .5) * 26, vy: R() * 20, r: .8 + R() * 1.6, l: .5 + R() * .7, c: R() < .5 ? '#9aa4ba' : '#c4cad8' }); }
        if (age > next + 2600) next = age + 8000 + R() * 5000;
        paint(t, dt, age, now - hit, age - next);
      };
      o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- Burst evolution (Digimon burst modes: Rosemon BT26-050 P2 in pink, ShineGreymon BT25-104 P2 in orange): over the facts the words BURST EVOLUTION are written one
     letter at a time, as the series' screen writes them: tall round-cornered letters made of scan lines, green going to teal,
     each line shot out wide and drawn in as its letter comes. On the last letter the card gives off its digisoul: small
     hollow squares crowded into a shape that licks up round the card like a flame, with a soft light of its colour behind. The crowd
     is three sheets of squares rising at their own pace, cut to that shape; loose ones live and die along its edge. It
     stays, wavering, and a light runs down the words now and then. A toss makes it flare. All 2D: the squares are stamped from a
     small sheet, the letters are drawn here as strokes and read off line by line. Where there is room the words take two lines,
     otherwise one (phones: between the card and the facts). Reduced motion: the words written, the digisoul still. */
  const DIGI_CARDS = { bt26: ['BT26-050 P2'], bt25: ['BT25-104 P2'] };
  // each one's digisoul: three shades for the squares, then the light behind and its edge
  const DIGI_SOULS = {
    'BT26-050 P2': ['#e8419f', '#c9227f', '#f27cc0', 'rgb(255 150 208 / .3)', 'rgb(255 92 178 / .7)'],
    'BT25-104 P2': ['#f07f00', '#cb5a00', '#ffa01c', 'rgb(255 186 92 / .34)', 'rgb(255 148 26 / .7)']
  };
  // strokes on a 50 x 100 box, then the wedges filled in where two strokes meet
  const DIGI_LETTERS = {
    B: ['M8 8V92M8 8H27Q41 8 41 28Q41 47 27 48H8M27 48Q43 50 43 70Q43 92 27 92H8'], U: ['M8 5V72Q8 92 25 92Q42 92 42 72V5'], R: ['M8 5V95M8 8H27Q42 8 42 29Q42 50 27 50H8M23 50L42 95'],
    S: ['M42 25V18Q42 8 33 8H17Q8 8 8 19Q8 27 13 34L37 66Q42 73 42 81Q42 92 33 92H17Q8 92 8 83V76'], T: ['M6 20V8H44V20M25 8V95', 'M9 10H41L25 30Z'], E: ['M42 8H8V92H43M8 49H33'],
    V: ['M7 5L25 91L43 5'], O: ['M25 8Q43 30 43 50Q43 70 25 92Q7 70 7 50Q7 30 25 8Z'], L: ['M8 5V92H43'], I: ['M7 8H43M7 92H43M25 8V92', 'M8 10H42L25 31ZM8 90H42L25 69Z'], N: ['M8 95V6L42 94V5']
  };
  let digi = null;
  function digiStop() {
    if (!digi) return;
    const o = digi; digi = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.off) o.off();
    o.els.forEach(e => e.classList.add('is-off'));
    setTimeout(() => o.els.forEach(e => e.remove()), 520);
  }
  // a letter as runs of light: for each of n lines, where it starts and ends (0 to 1 of the letter's height)
  const digiRead = {};
  function digiRuns(ch, n) {
    const key = ch + n; if (digiRead[key]) return digiRead[key];
    const c = document.createElement('canvas'); c.width = 120; c.height = 200; const x = c.getContext('2d', { willReadFrequently: true }); x.translate(10, 0); x.scale(2, 2); x.lineWidth = 14.5; x.lineCap = x.lineJoin = 'round';
    const [s, w] = DIGI_LETTERS[ch]; x.stroke(new Path2D(s)); if (w) x.fill(new Path2D(w));
    const d = x.getImageData(0, 0, 120, 200).data, out = [];
    for (let i = 0; i < n; i++) { const y = Math.min(199, Math.round((i + .5) / n * 200)), L = []; let a = -1; for (let k = 0; k <= 120; k++) { const on = k < 120 && d[(y * 120 + k) * 4 + 3] > 120; if (on && a < 0) a = k; else if (!on && a >= 0) { L.push([(a - 10) / 200, (k - 10) / 200]); a = -1; } } out.push(L); }
    return digiRead[key] = out;
  }
  function digiFor(peek, card, code, set, delay) {
    digiStop();
    if (!card || !(set ? DIGI_CARDS[set] || [] : Object.values(DIGI_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), R = Math.random, lin = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a))), soft = k => k * k * (3 - 2 * k), cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return [c, c.getContext('2d')]; };
    const o = digi = { peek, t: 0, raf: 0, els: [], off: null };
    o.t = setTimeout(() => {
      if (digi !== o || peek.hidden) return;
      const make = cls => { const e = document.createElement('div'); e.className = `fx-digi ${cls}`; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<div class="fx-digi-view"><canvas></canvas></div>'; peek.append(e); o.els.push(e); return e.querySelector('canvas'); };
      const cb = make('fx-digi-back'), cf = make('fx-digi-front'), b = cb.getContext('2d'), f = cf.getContext('2d');
      const STEP = 92, FIRST = 260, MADE = 300, BURST = FIRST + 13 * STEP + MADE - 40;
      let W, H, D, C, I, under, lim, sheet, bits, near, word, wordHi, glow, text, haze, hz, mask, mz, crowd, kz, sheets, shut, w0 = 0, fly = [];
      // the squares, every size in three shades of its colour, each on whole pixels
      const SIZES = [3, 4, 5, 6, 8, 10, 13], SOUL = DIGI_SOULS[code], SHADES = SOUL.slice(0, 3);
      const clear = () => { const x0 = peek.querySelector('.peek-close, .cp-close')?.getBoundingClientRect(), p0 = peek.getBoundingClientRect(); shut = x0 && x0.width ? [x0.left - p0.left + x0.width / 2, x0.top - p0.top + x0.height / 2, 30] : null; };
      const fit = () => {
        const pt = getComputedStyle(peek).paddingTop; W = peek.clientWidth; H = peek.clientHeight; D = Math.min(devicePixelRatio || 1, 1.5); w0 = W;
        for (const e of o.els) { e.style.height = '0'; e.firstElementChild.style.top = `-${pt}`; }
        const full = Math.max(H, peek.scrollHeight); for (const e of o.els) e.style.height = `${full}px`;
        for (const c of [cb, cf]) { c.width = Math.round(W * D); c.height = Math.round(H * D); }
        C = restBox(fig, peek); I = info ? restBox(info, peek) : { l: C.l, r: C.r, t: C.b + 64, b: C.b + 64 }; under = I.l < C.r;
        const ch = C.b - C.t, base = Math.min(104, ch * .17);
        lim = { l: base, r: under ? base : Math.min(base, I.l - C.r - 10), t: base * 1.2, b: under ? Math.min(14, (I.t - C.b) * .24) : base * .66 };
        let x; [sheet, x] = cv(20 * D * SIZES.length, 20 * D * 3); SHADES.forEach((p, j) => SIZES.forEach((s, i) => { const z = Math.max(3, Math.round(s * D)), q = Math.max(1, Math.round((s > 7 ? 1.5 : 1.1) * D)), l = Math.round(i * 20 * D) + 2, t = Math.round(j * 20 * D) + 2; x.fillStyle = p; x.fillRect(l, t, z, z); x.clearRect(l + q, t + q, z - q * 2, z - q * 2); x.globalAlpha = .16; x.fillRect(l + q, t + q, z - q * 2, z - q * 2); x.globalAlpha = 1; }));
        const area = (C.r - C.l + lim.l + lim.r) * (ch + lim.t + lim.b) - (C.r - C.l) * ch;
        bits = Array.from({ length: Math.min(900, area / 210 | 0) }, () => put({}, 1)); near = Array.from({ length: under ? 14 : 26 }, () => ({ a: R(), s: R(), ph: R() * 6.28, v: .5 + R() }));
        // the words: as tall as the room over the facts allows
        const top = under ? C.b : 0, room = I.t - top, iw = I.r - I.l, one = under || room < 84, h = Math.max(16, one ? Math.min(40, room - 24, iw / 9.35) : Math.min(54, (room - 30) / 2.16, iw / 5.65));
        const pitch = Math.max(3, Math.round(h * D / 17)), n = Math.max(7, Math.round(h * D / pitch)), hd = n * pitch, adv = Math.round(hd * .635), thick = Math.max(2, Math.round(pitch * .6)), rows = one ? ['BURST EVOLUTION'] : ['BURST', 'EVOLUTION'], wide = Math.max(...rows.map(s => s.length)) * adv - Math.round(hd * .135), gap = Math.round(hd * .17), tall = rows.length * hd + (rows.length - 1) * gap;
        text = { l: Math.round(I.l * D), t: Math.round((under ? (C.b + I.t) / 2 + 1 : I.t - Math.max(14, Math.min(24, h * .42))) * D - (under ? tall / 2 : tall)), w: wide, h: tall, pitch, n, hd, thick, m: Math.ceil(hd * .5), L: [] };
        if (under) text.l = Math.round((I.l + I.r) / 2 * D - wide / 2);
        rows.forEach((s, j) => { const dx = Math.round((wide - (s.length * adv - hd * .135)) / 2); [...s].forEach((c, i) => { if (c !== ' ') text.L.push({ c, x: dx + i * adv, y: j * (hd + gap), teal: text.L.length > 4, i: text.L.length, runs: digiRuns(c, n) }); }); });
        const all = hi => { const [c, q] = cv(wide + text.m * 2, tall + text.m * 2); q.translate(text.m, text.m); for (const l of text.L) letter(q, l, 1, hi); return c; };
        word = all(0); wordHi = all(1); const [g, gx] = cv(word.width, word.height); gx.shadowOffsetX = 9999; gx.shadowColor = 'rgb(64 214 138 / .9)'; for (const r of [.34, .14]) { gx.shadowBlur = hd * r; gx.drawImage(word, -9999, 0); } glow = g;
        [haze, hz] = cv((C.r - C.l + 320) / 5, (ch + 320) / 5); [mask, mz] = cv(haze.width, haze.height); [crowd, kz] = cv(haze.width * 5 * D, Math.min(haze.height * 5, H + 10) * D);
        // a sheet of squares that repeats both ways, thick in places and thin in others
        const T = Math.round(240 * D); sheets = [0, 1, 2].map(j => { const [c, q] = cv(T, T), m = 22; for (let y = 0; y < m; y++) for (let k = 0; k < m; k++) { const n = .5 + .25 * Math.sin(k / m * 12.57 + j * 2 + Math.sin(y / m * 6.283) * 2) + .25 * Math.sin(y / m * 12.57 + j * 4 + Math.sin(k / m * 6.283) * 2); if (R() > .42 + n * .55) continue; const z = R(), p = z < .2 ? 1 : z < .5 ? 2 : z < .78 ? 3 : z < .95 ? 4 : 5, i = R() < .56 ? 0 : R() < .6 ? 1 : 2, w = Math.round(SIZES[p] * D) + 4, X = Math.round((k + R()) / m * T), Y = Math.round((y + R()) / m * T); for (const a of [0, -T]) for (const e of [0, -T]) if (X + a + w > 0 && Y + e + w > 0) q.drawImage(sheet, Math.round(p * 20 * D), Math.round(i * 20 * D), w, w, X + a, Y + e, w, w); } return kz.createPattern(c, 'repeat'); });
        clear();
      };
      // one letter up to k (0 to 1): its lines come from the top, each shot out wide and drawn in
      const letter = (x, l, k, hi) => {
        const { n, pitch, thick, hd } = text, at = k * (n + 5); for (let i = 0; i < n; i++) {
          const u = (at - i) / 5; if (u <= 0) break; const v = Math.min(1, u), over = (1 - v) ** 2, t = i / n, mid = .25 * hd;
          x.globalAlpha = .35 + .65 * v; x.fillStyle = hi || v < 1 ? (l.teal ? '#35d6c0' : '#4fe08d') : l.teal ? (i % 3 === 1 ? '#23ac9f' : `rgb(${14 - 6 * t} ${146 - 14 * t} ${112 + 26 * t})`) : (i % 3 === 1 ? '#3ebb74' : `rgb(${26 - 10 * t} ${158 - 12 * t} ${84 + 8 * t})`);
          for (const [a, e] of l.runs[i]) { const p = a * hd, q = e * hd, s = over * hd * .55; x.fillRect(Math.round(l.x + p - s * (mid - p < 0 ? .4 : 1)), l.y + i * pitch, Math.max(1, Math.round(q - p + s * 1.4)), thick); }
        }
        x.globalAlpha = 1;
      };
      // how far the digisoul reaches from the card at a spot: tongues that travel upwards
      const reach = (x, y, nx, ny, t) => { const side = nx < 0 ? lim.l : lim.r, up = ny < 0 ? lim.t : lim.b, m = Math.abs(nx) * side + Math.abs(ny) * up, p = ny < -.5 ? x * .034 : y * .024 + x * .006; return m * (.62 + .2 * Math.sin(p + t * 2.3 + nx * 1.7) + .13 * Math.sin(p * 2.3 + t * 3.7 + 1) + .07 * Math.sin(p * 4.9 + t * 5.3)); };
      const put = (p, any) => { const l = C.l - lim.l * 1.3, r = C.r + lim.r * 1.3, t = C.t - lim.t * 1.4, e = C.b + lim.b * 1.2; do { p.x = l + R() * (r - l); p.y = t + R() * (e - t); } while (p.x > C.l + 5 && p.x < C.r - 5 && p.y > C.t + 5 && p.y < C.b - 5); const z = R(); p.s = z < .16 ? 0 : z < .4 ? 1 : z < .64 ? 2 : z < .8 ? 3 : z < .92 ? 4 : z < .985 ? 5 : 6; p.c = R() < .5 ? 0 : R() < .55 ? 1 : 2; p.v = 14 + R() * 34; p.ph = R() * 6.28; p.q = R(); p.life = any ? R() * 2.6 : 0; p.end = 1.4 + R() * 2.2; p.far = R() < .16 ? 1.7 : 1.22; return p; };
      fit();
      const stamp = (x, p, X, Y) => { const z = 20 * D, s = Math.round(SIZES[p.s] * D) + 4; x.drawImage(sheet, Math.round(p.s * z), Math.round(p.c * z), s, s, Math.round(X * D - s / 2), Math.round(Y * D - s / 2), s, s); };
      const paint = (t, dt, age, kick, band) => {
        const sy = peek.scrollTop; for (const c of [b, f]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, c.canvas.width, c.canvas.height); }
        const u = lin(age, BURST, BURST + 1100), power = u <= 0 ? 0 : Math.min(1, u * 5) * (1 + .5 * Math.sin(Math.PI * Math.min(1, u * 1.15)) * (1 - u)) + kick * .42;
        if (power > 0) {
          // the light behind: the same outline, painted tiny and let blur
          const q = 1 / 5, ox = C.l - 160, oy = C.t - 160, P = []; for (const z of [hz, mz]) { z.setTransform(1, 0, 0, 1, 0, 0); z.clearRect(0, 0, haze.width, haze.height); z.setTransform(q, 0, 0, q, -ox * q, -oy * q); }
          const go = (x0, y0, x1, y1, nx, ny, n) => { for (let i = 0; i < n; i++) P.push([x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n, nx, ny]); }, turn = (x, y, a) => { for (let i = 0; i < 5; i++) { const g = a + i / 5 * Math.PI / 2; P.push([x, y, Math.cos(g), Math.sin(g)]); } };
          go(C.l, C.t, C.r, C.t, 0, -1, 22); turn(C.r, C.t, -Math.PI / 2); go(C.r, C.t, C.r, C.b, 1, 0, 30); turn(C.r, C.b, 0); go(C.r, C.b, C.l, C.b, 0, 1, 14); turn(C.l, C.b, Math.PI / 2); go(C.l, C.b, C.l, C.t, -1, 0, 30); turn(C.l, C.t, Math.PI);
          const ring = (z, add) => { z.beginPath(); P.forEach(([x, y, nx, ny], i) => { const d = reach(x, y, nx, ny, t) * power + add; z[i ? 'lineTo' : 'moveTo'](x + nx * d, y + ny * d); }); z.closePath(); z.fill(); };
          hz.shadowColor = SOUL[4]; hz.shadowBlur = 5; hz.fillStyle = SOUL[3]; ring(hz, -4); mz.fillStyle = '#000'; ring(mz, 0);
          b.imageSmoothingEnabled = true; b.imageSmoothingQuality = 'high'; b.globalAlpha = Math.min(1, power) * (.62 + .06 * Math.sin(t * 2.1)); b.drawImage(haze, ox * D, (oy - sy) * D, haze.width * 5 * D, haze.height * 5 * D);
          // the crowd, cut to the outline (only what is on the screen)
          const top = Math.max(0, sy - oy), kw = crowd.width, kh = crowd.height, cx = (C.l + 8 - ox) * D, cw0 = (C.r - C.l - 16) * D, cy = (C.t + 8 - oy - top) * D, cy1 = (C.b - 8 - oy - top) * D;
          if (top < haze.height * 5) {
            kz.globalCompositeOperation = 'source-over'; kz.globalAlpha = 1; kz.clearRect(0, 0, kw, kh);
            sheets.forEach((s, j) => { s.setTransform(new DOMMatrix([1, 0, 0, 1, Math.round((j * 70 + Math.sin(t * (.9 + j * .3) + j * 2) * 5) * D), Math.round((-(t + climb * 1.4) * [17, 29, 44][j] - top) * D)])); kz.fillStyle = s; kz.globalAlpha = .78 + .22 * Math.sin(t * (3.1 + j) + j * 2.1); if (cy > 0) kz.fillRect(0, 0, kw, cy); if (cy1 < kh) kz.fillRect(0, Math.max(0, cy1), kw, kh); const a = Math.max(0, cy), h = Math.min(kh, cy1) - a; if (h > 0) { kz.fillRect(0, a, cx, h); kz.fillRect(cx + cw0, a, kw, h); } });
            kz.globalCompositeOperation = 'destination-in'; kz.globalAlpha = 1; kz.drawImage(mask, 0, -top * D, haze.width * 5 * D, haze.height * 5 * D);
            b.globalAlpha = Math.min(1, power); b.drawImage(crowd, Math.round(ox * D), Math.round((oy + top - sy) * D));
          }
          const beat = Math.floor(t * 9); let was = -1;
          for (const p of bits) {
            if (dt) { p.life += dt; p.y -= p.v * (1 + kick * 2.4) * dt; if (p.life > p.end || (p.x > C.l + 7 && p.x < C.r - 7 && p.y > C.t + 7 && p.y < C.b - 7)) put(p); }
            const X = p.x + Math.sin(p.y * .03 + t * 2.2 + p.ph * .2) * 4.5, dx = X < C.l ? X - C.l : X > C.r ? X - C.r : 0, dy = p.y < C.t ? p.y - C.t : p.y > C.b ? p.y - C.b : 0, d = Math.hypot(dx, dy) || 1, over = reach(X, p.y, dx / d, dy / d, t) * power * p.far - d; if (over <= 0) continue;
            const y = p.y - sy; if (y < -12 || y > H + 12) continue;
            const h = Math.sin((p.ph * 91 + beat + Math.floor(p.q * 9)) * 12.9898) * 43758.5453, fl = h - Math.floor(h), a = Math.min(1, over / 9) * Math.min(1, p.life * 5, (p.end - p.life) * 4) * (fl < .12 ? .25 : fl < .45 ? .7 : 1) * (p.far > 1.5 ? .75 : 1), g = Math.round(a * 8) / 8; if (g <= 0) continue;
            if (g !== was) b.globalAlpha = was = g; stamp(b, p, X, y);
          }
          // a few drift up over the card's own edge
          const cw = C.r - C.l, ch = C.b - C.t; for (const p of near) { const k = ((t * .16 * p.v + p.a) % 1), left = p.s < .5, e = (left ? p.s : 1 - p.s) * 2, X = (left ? C.l + e * e * cw * .16 : C.r - e * e * cw * .16) + Math.sin(t * 1.7 + p.ph) * 4, y = C.b + 4 - k * ch * 1.04 - sy; f.globalAlpha = Math.min(1, power) * Math.sin(Math.PI * k) * .8; stamp(f, { s: 1 + (p.a * 4 | 0), c: p.a * 3 | 0 }, X, y); }
        }
        // thrown off as it breaks out
        if (fly.length) { fly = fly.filter(p => (p.l -= dt) > 0); for (const p of fly) { const s = 2 ** -(dt * 3.4); p.vx *= s; p.vy = p.vy * s - 46 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const c = p.x > I.l - 14 && p.x < I.r && p.y > I.t - 10 && p.y < I.b ? .12 : 1; b.globalAlpha = Math.min(1, p.l * 2.4) * c; stamp(b, p, p.x, p.y - sy); } }
        // the close button is kept clear
        if (shut) { const [x, y, z] = shut, g = b.createRadialGradient(x * D, y * D, z * .5 * D, x * D, y * D, z * D); g.addColorStop(0, 'rgb(0 0 0 / .92)'); g.addColorStop(1, 'rgb(0 0 0 / 0)'); b.globalAlpha = 1; b.globalCompositeOperation = 'destination-out'; b.fillStyle = g; b.fillRect((x - z) * D, (y - z) * D, z * 2 * D, z * 2 * D); b.globalCompositeOperation = 'source-over'; }
        // the words
        const ty = text.t - Math.round(sy * D), m = text.m, run = age - FIRST; if (run > 0 && ty + text.h + m > 0) {
          const end = 13 * STEP + MADE; b.globalAlpha = 1;
          if (run < end) { b.save(); b.translate(text.l, ty); for (const l of text.L) { const k = (run - l.i * STEP) / MADE; if (k <= 0) break; const e = Math.min(1, k), a = Math.round(text.hd * .56), q = Math.round(text.hd * .06), top = l.y ? Math.min(m, 10) : m, fl = e < 1 ? 1 : 1 - lin(k, 1, 2.2) * .4; b.globalAlpha = soft(e) * fl; b.drawImage(glow, l.x + m - q, l.y + m - top, a + q, text.hd + top + (l.y ? m : 8), l.x - q, l.y - top, a + q, text.hd + top + (l.y ? m : 8)); letter(b, l, e, 0); } b.restore(); }
          else { const flash = Math.max(1 - lin(run, end, end + 700), kick * .8); b.globalAlpha = .6 + flash * .4 + .05 * Math.sin(t * 2.4); b.drawImage(glow, text.l - m, ty - m); b.globalAlpha = 1; b.drawImage(word, text.l - m, ty - m); if (flash > .02) { b.globalAlpha = flash * .8; b.drawImage(wordHi, text.l - m, ty - m); }
            if (band >= 0 && band < 1) { const z = text.pitch * 4, y = Math.round((band * (text.h + z * 2) - z) / text.pitch) * text.pitch; for (const [k, a] of [[0, .9], [-1, .55], [1, .55]]) { const sY = y + k * z / 2; if (sY < -m || sY + z / 2 > text.h + m) continue; b.globalAlpha = a; b.drawImage(wordHi, 0, sY + m, wordHi.width, z / 2, text.l - m, ty + sY, wordHi.width, z / 2); } } }
        }
      };
      requestAnimationFrame(() => { if (digi === o) o.els.forEach(e => e.classList.add('is-on')); });
      const still = () => paint(3, 0, 1e6, 0, -1), born = performance.now(); let rt = 0, last = 0, t = 0, kick = 0, climb = 0, hit = -1e9, out = false, sweep = BURST + 4200;
      const burst = n => { const cx = (C.l + C.r) / 2, cy = (C.t + C.b) / 2, cw = (C.r - C.l) / 2, ch = (C.b - C.t) / 2; for (let i = 0; i < n; i++) { const a = R() * 6.283, c = Math.cos(a), s = Math.sin(a), k = Math.min(cw / Math.abs(c || 1e-6), ch / Math.abs(s || 1e-6)), v = 130 + R() * 330; fly.push({ x: cx + c * k, y: cy + s * k, vx: c * v, vy: s * v, l: .5 + R() * .8, s: 1 + (R() * 5 | 0), c: R() * 3 | 0 }); } };
      const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (digi === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { fit(); if (reduce) still(); } }, 160); };
      const onToss = e => { const now = performance.now(); if (reduce || e.target.closest('button, a') || now - born < BURST + 1000 || now - hit < 1200) return; hit = now; kick = 1; burst(under ? 50 : 80); };
      const onScroll = () => { clear(); if (reduce) still(); };
      fig.addEventListener('click', onToss); addEventListener('resize', onSize); peek.addEventListener('scroll', onScroll, { passive: true });
      o.off = () => { clearTimeout(rt); fig.removeEventListener('click', onToss); removeEventListener('resize', onSize); peek.removeEventListener('scroll', onScroll); };
      if (reduce) { still(); return; }
      const tick = now => {
        if (digi !== o) return; o.raf = requestAnimationFrame(tick);
        const dt = last ? Math.min(.05, (now - last) / 1000) : 0, age = now - born; last = now; t += dt; climb += kick * dt * 3; kick = kick < .004 ? 0 : kick * 2 ** -(dt * 2.4);
        if (!out && age > BURST) { out = true; burst(under ? 90 : 150); }
        if (age > sweep + 1500) sweep = age + 5000 + R() * 3500;
        paint(t, dt, age, kick, lin(age, sweep, sweep + 1100) || -1);
      };
      o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- Fly bullet (Beelstarmon, Digimon BT25-085 P2): drawn as the card is, rough black ink and one orange. Shots land round the
     card, three and then two: each a star of fire, ink thrown out from the hole and its edge left glowing. The last, big one goes
     off behind the card and throws brush strokes out from it on every side, stopping short of the facts. The ink stays; the holes
     cool, smoke curls up from them and embers drift. A toss fires once more. The ink is painted once and kept as pictures.
     Reduced motion: the ink as it ends, still. */
  const BELLE_CARDS = { bt25: ['BT25-085 P2'] };
  let belle = null;
  function belleStop() {
    if (!belle) return;
    const o = belle; belle = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.off) o.off();
    o.els.forEach(e => e.classList.add('is-off'));
    setTimeout(() => o.els.forEach(e => e.remove()), 520);
  }
  function belleFor(peek, card, code, set, delay) {
    belleStop();
    if (!card || !(set ? BELLE_CARDS[set] || [] : Object.values(BELLE_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), R = Math.random, TAU = Math.PI * 2, span = (a, b) => a + R() * (b - a), lin = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a))), out = k => 1 - (1 - k) ** 3;
    const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return [c, c.getContext('2d')]; };
    const INK = '#17151a', FIRE = ['#f07a12', '#ffab2e', '#ffe9b0'];
    // when each shot lands (ms): three, a breath, two, a longer breath, the last
    const AT = [320, 490, 660, 1010, 1160], LAST = 1640, DONE = LAST + 900;
    const o = belle = { peek, t: 0, raf: 0, els: [], off: null };
    o.t = setTimeout(() => {
      if (belle !== o || peek.hidden) return;
      const make = cls => { const e = document.createElement('div'); e.className = `fx-belle ${cls}`; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<div class="fx-belle-view"><canvas></canvas></div>'; peek.append(e); o.els.push(e); return e.querySelector('canvas'); };
      const cb = make('fx-belle-back'), cf = make('fx-belle-front'), b = cb.getContext('2d'), f = cf.getContext('2d');
      let W, H, D, C, I, under, holes = [], strokes, pad, smoke, sm, shut, w0 = 0, drops = [], sparks = [], star;
      // a rough closed outline
      const blob = (r, n, rough) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, d = r * (1 + (R() - .5) * rough); return [Math.cos(a) * d, Math.sin(a) * d]; });
      const trace = (x, P) => { x.beginPath(); P.forEach((p, i) => { const q = P[(i + 1) % P.length], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (!i) { const l = P[P.length - 1]; x.moveTo((l[0] + p[0]) / 2, (l[1] + p[1]) / 2); } x.quadraticCurveTo(p[0], p[1], m[0], m[1]); }); x.closePath(); };
      // one hit: the ink it throws (furthest away from the card, along `dir`) and, apart, its heat
      const splat = (r, dir, far) => {
        const s = r * (far + .7), mk = () => { const [c, x] = cv(s * 2 * D, s * 2 * D); x.setTransform(D, 0, 0, D, s * D, s * D); return [c, x]; }, [ink, x] = mk(), [hot, h] = mk(), [rim, e] = mk(), dx = Math.cos(dir), dy = Math.sin(dir);
        x.fillStyle = INK; const edge = blob(r * .66, 17, .6).map(([X, Y]) => { const k = X * dx + Y * dy, u = k > 0 ? k * .55 : k * -.12; return [X + dx * u, Y + dy * u]; }), core = blob(r * .27, 10, .55); trace(x, edge); x.fill();
        for (let i = 0; i < 17; i++) {
          const back = i > 12, a = dir + (back ? Math.PI + span(-1.5, 1.5) : (R() + R() + R() - 1.5) * 1.5), away = .5 + .5 * Math.cos(a - dir), L = r * (back ? span(.85, 1.15) : 1 + (far - .85) * away * R() ** .7), w = r * (R() < .3 ? span(.2, .34) : span(.04, .13)) * (back ? .6 : 1), c = Math.cos(a), g = Math.sin(a), at = (d, e) => [c * d - g * e, g * d + c * e];
          x.beginPath(); x.moveTo(...at(r * .55, -w * 1.7)); x.quadraticCurveTo(...at(r * .85, -w * .35), ...at(L, -w * .16)); x.lineTo(...at(L, w * .16)); x.quadraticCurveTo(...at(r * .85, w * .35), ...at(r * .55, w * 1.7)); x.fill();
          if (R() < .7) { const q = at(L, 0); x.beginPath(); x.ellipse(q[0], q[1], w * span(.5, .85), w * span(.3, .5), a, 0, TAU); x.fill(); }
          if (R() < .6) { const q = at(Math.min(L * span(1.06, 1.22), s * .95), w * span(-1, 1)); x.beginPath(); x.arc(q[0], q[1], w * span(.15, .38), 0, TAU); x.fill(); }
        }
        for (let i = 0; i < 34; i++) { const a = dir + (R() - .5) * (R() < .75 ? 1.7 : 6), d = r * span(.9, far + .3); x.beginPath(); x.arc(Math.cos(a) * d, Math.sin(a) * d, r * span(.012, .05), 0, TAU); x.fill(); }
        // paper showing through the ink, in dry scratches
        x.globalCompositeOperation = 'destination-out'; x.lineCap = 'round'; for (let i = 0; i < 9; i++) { const a = span(0, TAU), d = r * span(.5, .66), e = d + r * span(.1, .34); x.lineWidth = r * span(.012, .035); x.beginPath(); x.moveTo(Math.cos(a) * d, Math.sin(a) * d); x.lineTo(Math.cos(a + .04) * e, Math.sin(a + .04) * e); x.stroke(); }
        x.globalCompositeOperation = 'source-over';
        h.lineJoin = 'round'; trace(h, edge); h.strokeStyle = 'rgb(240 122 18 / .85)'; h.lineWidth = r * .07; h.stroke();
        for (const [w, c] of [[.3, 'rgb(226 84 6 / .55)'], [.17, FIRE[0]], [.085, FIRE[1]], [.03, FIRE[2]]]) { trace(h, core); h.strokeStyle = c; h.lineWidth = r * w; h.stroke(); }
        // what is left when it has cooled: the pit, and a thin line of fire round it, brighter on one side
        trace(e, core); e.fillStyle = '#050406'; e.fill(); const g = e.createLinearGradient(-dx * r * .3, -dy * r * .3, dx * r * .3, dy * r * .3); g.addColorStop(0, '#b24a06'); g.addColorStop(.55, FIRE[0]); g.addColorStop(1, '#ffbf4d'); e.strokeStyle = g; e.lineJoin = 'round'; e.lineWidth = Math.max(1.1, r * .055); e.stroke();
        return { ink, hot, rim, s };
      };
      // a brush stroke along x from a to e: a solid body that breaks up into bristles
      const brush = (x, a, e, w, bow) => {
        const n = Math.max(3, Math.round(w / 1.15)), L = e - a, y = u => bow * u * u; for (let i = 0; i < n; i++) {
          const v = n < 2 ? 0 : i / (n - 1) * 2 - 1, u0 = R() * .06 + v * v * .07, u1 = (R() < .3 ? span(.5, .8) : span(.74, 1)) * (1 - v * v * .22), thin = k => v * w / 2 * (1 - k * .62);
          x.globalAlpha = span(.82, 1); x.beginPath(); x.moveTo(a + L * u0, thin(u0) + y(u0)); const m = (u0 + u1) / 2, g = span(.5, .95); x.lineTo(a + L * m, thin(m) + y(m) - g); x.lineTo(a + L * u1, thin(u1) + y(u1)); x.lineTo(a + L * m, thin(m) + y(m) + g); x.closePath(); x.fill();
        }
        x.globalAlpha = 1;
      };
      const fit = () => {
        const pt = getComputedStyle(peek).paddingTop; W = peek.clientWidth; H = peek.clientHeight; D = Math.min(devicePixelRatio || 1, 1.5); w0 = W;
        for (const e of o.els) { e.style.height = '0'; e.firstElementChild.style.top = `-${pt}`; }
        const full = Math.max(H, peek.scrollHeight); for (const e of o.els) e.style.height = `${full}px`;
        for (const c of [cb, cf]) { c.width = Math.round(W * D); c.height = Math.round(H * D); }
        C = restBox(fig, peek); I = info ? restBox(info, peek) : { l: C.l, r: C.r, t: C.b + 64, b: C.b + 64 }; under = I.l < C.r;
        const cw = C.r - C.l, ch = C.b - C.t, gap = under ? I.t - C.b : I.l - C.r, z = Math.min(1, ch / 586), p0 = peek.getBoundingClientRect(), k = peek.querySelector('.peek-close, .cp-close')?.getBoundingClientRect();
        shut = k && k.width ? [k.left - p0.left + k.width / 2, k.top - p0.top + k.height / 2 + peek.scrollTop] : null;
        // where the shots land: side, how far along it, how far out, how big, how far its ink flies; the last three are for tosses
        const S = under ? [['l', .27, 17, 25, 2.1], ['t', .6, 34, 27, 2], ['r', .5, 17, 23, 2.1], ['l', .74, 20, 27, 2.1], ['b', .3, Math.min(20, gap * .32), 15, 1.6], ['r', .82, 18, 24, 2], ['t', .16, 30, 23, 2], ['l', .5, 16, 20, 2]]
          : [['l', .2, 52 * z, 41 * z, 2.5], ['t', .7, 40 * z, 33 * z, 2.2], ['l', .66, 66 * z, 48 * z, 2.5], ['b', .34, 46 * z, 37 * z, 2.2], ['r', .55, gap * .37, Math.min(19, gap * .24), 1.35], ['t', .17, 46 * z, 34 * z, 2.3], ['b', .8, 40 * z, 30 * z, 2.1], ['l', .43, 92 * z, 34 * z, 2.3]];
        const old = holes; holes = S.map(([side, u, d, r, far], i) => { const x = side === 'l' ? C.l - d : side === 'r' ? C.r + d : C.l + cw * u, y = side === 't' ? C.t - d : side === 'b' ? C.b + d : C.t + ch * u, dir = { l: Math.PI, r: 0, t: -Math.PI / 2, b: Math.PI / 2 }[side]; return { x, y, r, dir, side, ph: i * 1.9, at: old[i]?.at ?? -1, heat: old[i]?.heat ?? 0, spikes: Array.from({ length: 22 }, () => span(.45, 1)), ...splat(r, dir + span(-.35, .35), far) }; });
        // the strokes behind the card, each stopped by whatever it must not cover
        pad = Math.round(Math.min(300, Math.max(120, W * .24))); const [c, x] = cv((cw + pad * 2) * D, (ch + pad * 2) * D); strokes = c; const mx = (C.l + C.r) / 2, my = (C.t + C.b) / 2; x.setTransform(D, 0, 0, D, (pad - C.l) * D, (pad - C.t) * D);
        const room = a => { const c = Math.cos(a), s = Math.sin(a), e = Math.min(cw / 2 / Math.abs(c || 1e-6), ch / 2 / Math.abs(s || 1e-6)); let m = e + pad * .97; for (let d = e; d < m; d += 5) { const X = mx + c * d, Y = my + s * d; if ((X > I.l - 15 && X < I.r + 15 && Y > I.t - 13 && Y < I.b + 20) || (shut && Math.hypot(X - shut[0], Y - shut[1]) < 34)) { m = d; break; } } return [e, m]; };
        const line = (a, w, long, hot) => { const [e, m] = room(a), E = Math.min(m, e + long); if (E - e < 12) return; x.save(); x.translate(mx, my); x.rotate(a); if (hot) { x.fillStyle = FIRE[0]; x.translate(0, w * .42); brush(x, e - 26, e + (E - e) * .86, w * .5, 0); x.fillStyle = FIRE[1]; brush(x, e - 26, e + (E - e) * .6, w * .22, 0); x.translate(0, -w * .42); } x.fillStyle = INK; brush(x, e - 30, E, w, span(-5, 5)); x.restore(); };
        const n = under ? 30 : 36, q0 = R() * TAU, bunch = a => a + .17 * Math.sin(a * 4 + q0) + .08 * Math.sin(a * 7 + q0 * 2); for (let i = 0; i < n; i++) { const a = bunch(i / n * TAU + span(-.06, .06)), big = i % 3 === 0, fat = i % 6 === 0; line(a, (fat ? span(26, 44) : big ? span(13, 22) : span(3, 9)) * (under ? .62 : z), (fat ? span(.5, .85) : big ? span(.55, 1) : span(.3, .85)) * pad, big && i % 2 === 0); }
        for (let i = 0; i < n * 1.6; i++) line(bunch(span(0, TAU)), span(1.5, 3), span(.25, 1) * pad, R() < .12);
        star = Array.from({ length: 34 }, () => span(.5, 1)); [smoke, sm] = cv(W / 3, H / 3);
      };
      fit();
      const dust = Array.from({ length: under ? 18 : 32 }, (_, i) => ({ a: R(), v: span(.6, 1.3), ph: R() * TAU, h: i % 5, s: span(1.8, 3.8), c: R() < .6 ? 0 : 1, f: i % 4 === 0 }));
      // a star of fire with an ink edge: L its points' lengths, k its life from 0 to 1
      const fire = (x, X, Y, r, L, k) => { const s = .55 + .45 * out(Math.min(1, k * 2.4)), thin = 1 - k * k; for (const [m, c] of [[1.1, INK], [1, FIRE[0]], [.72, FIRE[1]], [.42, FIRE[2]]]) { x.fillStyle = c; x.beginPath(); L.forEach((l, i) => { const a = i / L.length * TAU, d = r * s * m * (i % 2 ? .4 * thin : l * (.6 + .4 * thin)); x[i ? 'lineTo' : 'moveTo'](X + Math.cos(a) * d, Y + Math.sin(a) * d); }); x.closePath(); x.fill(); } };
      const paint = (t, dt, age) => {
        const sy = peek.scrollTop; for (const c of [b, f]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.setTransform(D, 0, 0, D, 0, -sy * D); }
        const mx = (C.l + C.r) / 2, my = (C.t + C.b) / 2, cw = C.r - C.l, ch = C.b - C.t, half = Math.hypot(cw, ch) / 2, big = age - LAST;
        // the strokes shoot out from behind the card
        if (big > 0) { const k = out(Math.min(1, big / 300)); b.save(); if (k < 1) { b.beginPath(); b.arc(mx, my, cw * .4 + k * (half + pad), 0, TAU); b.clip(); } b.globalAlpha = 1 - .14 * lin(big, 500, 1600); b.drawImage(strokes, C.l - pad, C.t - pad, strokes.width / D, strokes.height / D); b.restore(); }
        for (const h of holes) { if (h.at < 0 || age < h.at) continue; const k = age - h.at, s = k < 60 ? .55 + .55 * k / 60 : k < 150 ? 1.1 - .1 * (k - 60) / 90 : 1; b.globalAlpha = 1; b.drawImage(h.ink, h.x - h.s * s, h.y - h.s * s, h.s * 2 * s, h.s * 2 * s); b.globalAlpha = .88 + .12 * Math.sin(t * 4.3 + h.ph) * Math.sin(t * 1.7 + h.ph); b.drawImage(h.rim, h.x - h.s * s, h.y - h.s * s, h.s * 2 * s, h.s * 2 * s); if (h.heat < .004) continue; b.globalAlpha = Math.min(1, h.heat * 1.2); b.drawImage(h.hot, h.x - h.s * s, h.y - h.s * s, h.s * 2 * s, h.s * 2 * s); }
        // smoke, small and let blur
        if (dt) {
          const q = 1 / 3; sm.setTransform(1, 0, 0, 1, 0, 0); sm.clearRect(0, 0, smoke.width, smoke.height); sm.setTransform(q, 0, 0, q, 0, -sy * q); sm.fillStyle = '#4b4752';
          for (const h of holes) { const k = h.at < 0 ? 0 : lin(age - h.at, 120, 900) * (.55 + .45 * Math.min(1, h.heat * 1.5)); if (!k) continue; const narrow = h.side === 'r' ? .4 : 1, N = 20, st = h.r * .34 * (under ? .8 : 1); for (let j = 0; j < 2; j++) { const at = i => [h.x + (Math.sin(i * .36 - t * 1.5 + h.ph + j * 2.4) * i * .85 + Math.sin(i * .16 - t * .8 + h.ph * 2) * i * 1.1) * narrow, h.y - i * st, 1.2 + i * .62 * narrow]; let p = at(0); for (let i = 1; i <= N; i++) { const n = at(i); sm.globalAlpha = .36 * k * Math.min(1, i / 3) * (1 - i / (N + 1)) ** 1.15; sm.beginPath(); sm.moveTo(p[0] - p[2], p[1]); sm.lineTo(p[0] + p[2], p[1]); sm.lineTo(n[0] + n[2], n[1]); sm.lineTo(n[0] - n[2], n[1]); sm.closePath(); sm.fill(); p = n; } } }
          b.globalAlpha = 1; b.imageSmoothingQuality = 'high'; b.drawImage(smoke, 0, sy, smoke.width * 3, smoke.height * 3);
        }
        // the fire of each shot, then of the last one, behind the card
        for (const h of holes) { const k = (age - h.at) / 120; if (h.at < 0 || k < 0 || k >= 1) continue; b.globalAlpha = 1; fire(b, h.x, h.y, h.r * 2.2, h.spikes, k); }
        if (big > 0 && big < 190) { b.save(); if (!under) { b.beginPath(); b.rect(0, sy, I.l - 12, H); b.clip(); } else { b.beginPath(); b.rect(0, 0, W, I.t - 10); b.clip(); } b.translate(mx, my); b.scale(cw / ch * 1.12, 1); b.globalAlpha = 1; fire(b, 0, 0, ch * .5 + pad * .62, star, big / 190); b.restore(); }
        // ink in the air
        if (drops.length) { drops = drops.filter(p => (p.l -= dt) > 0); for (const p of drops) { p.vy += 900 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const v = Math.hypot(p.vx, p.vy) || 1, e = Math.min(p.r * 5, v * .016), inI = p.x > I.l - 12 && p.x < I.r && p.y > I.t - 8 && p.y < I.b; b.globalAlpha = Math.min(1, p.l * 5) * (inI ? .1 : 1); b.strokeStyle = INK; b.lineCap = 'round'; b.lineWidth = p.r * 2; b.beginPath(); b.moveTo(p.x, p.y); b.lineTo(p.x - p.vx / v * e, p.y - p.vy / v * e); b.stroke(); } }
        // sparks thrown, and the embers that go on drifting
        if (sparks.length) { sparks = sparks.filter(p => (p.l -= dt) > 0); for (const p of sparks) { const s = 2 ** -(dt * 3); p.vx *= s; p.vy = p.vy * s - 30 * dt; p.x += p.vx * dt; p.y += p.vy * dt; const v = Math.hypot(p.vx, p.vy) || 1, e = Math.max(p.r, v * .03), inI = p.x > I.l - 12 && p.x < I.r && p.y > I.t - 8 && p.y < I.b; b.globalAlpha = Math.min(1, p.l * 3) * (inI ? .1 : 1); b.strokeStyle = FIRE[p.c]; b.lineCap = 'round'; b.lineWidth = p.r; b.beginPath(); b.moveTo(p.x, p.y); b.lineTo(p.x - p.vx / v * e, p.y - p.vy / v * e); b.stroke(); } }
        const on = lin(big, 250, 1600); if (on > 0) for (const p of dust) { const h = holes[p.h], k = (t * .13 * p.v + p.a) % 1, c = p.f ? f : b, sway = h.side === 'r' ? .35 : 1, x0 = p.f ? (h.side === 'l' ? C.l + 4 : h.side === 'r' ? C.r - 4 : h.x) : h.x + Math.sin(p.ph) * h.r * .5; const X = x0 + (Math.sin(t * 1.3 * p.v + p.ph) * 9 + Math.sin(k * 5 + p.ph) * 22 * k) * sway, Y = h.y - k * ch * .5; c.globalAlpha = on * Math.sin(Math.PI * Math.min(1, k * 1.08)) * (.7 + .3 * Math.sin(t * 9 + p.ph * 3)); c.fillStyle = FIRE[p.c]; c.beginPath(); c.ellipse(X, Y, p.s * .55, p.s * .9, p.ph + t, 0, TAU); c.fill(); }
        // the close button is kept clear
        if (shut && shut[1] - sy > -32) { const [x, y] = shut, g = b.createRadialGradient(x, y, 15, x, y, 32); g.addColorStop(0, 'rgb(0 0 0 / .95)'); g.addColorStop(1, 'rgb(0 0 0 / 0)'); b.globalAlpha = 1; b.globalCompositeOperation = 'destination-out'; b.fillStyle = g; b.fillRect(x - 32, y - 32, 64, 64); b.globalCompositeOperation = 'source-over'; }
      };
      requestAnimationFrame(() => { if (belle === o) o.els.forEach(e => e.classList.add('is-on')); });
      const still = () => { holes.forEach((h, i) => { h.at = i < 5 ? 0 : -1; h.heat = .25; }); paint(2, 0, 1e6); }, born = performance.now(); let rt = 0, last = 0, t = 0, age = 0, hit = -1e9, shot = 0, boomed = false, next = 5; const jolts = [];
      // the card is knocked away from the hit, a little
      const jolt = (x, y, ms) => { if (fig.animate) jolts.push(fig.animate([{ translate: '0 0' }, { translate: `${x}px ${y}px`, offset: .25 }, { translate: '0 0' }], { duration: ms, easing: 'cubic-bezier(.2, .7, .3, 1)', composite: 'add' })); };
      const land = (h, knock) => { h.at = age; h.heat = 1; for (let i = 0; i < (under ? 10 : 16); i++) { const a = h.dir + (R() - .5) * 2.8, v = span(120, 430); drops.push({ x: h.x, y: h.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, r: span(.8, 2.6), l: span(.3, .65) }); } for (let i = 0; i < (under ? 7 : 11); i++) { const a = h.dir + (R() - .5) * 3.4, v = span(140, 420); sparks.push({ x: h.x, y: h.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, r: span(1, 2.2), l: span(.3, .8), c: R() * 2 | 0 }); } if (knock) jolt(-Math.cos(h.dir) * 3, -Math.sin(h.dir) * 3, 170); };
      const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (belle === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { fit(); if (reduce) still(); } }, 160); };
      const onToss = e => { const now = performance.now(); if (reduce || e.target.closest('button, a') || age < DONE || now - hit < 700) return; hit = now; land(holes[next], false); next = (next + 1) % holes.length; };
      const onScroll = () => { if (reduce) still(); };
      fig.addEventListener('click', onToss); addEventListener('resize', onSize); peek.addEventListener('scroll', onScroll, { passive: true });
      o.off = () => { clearTimeout(rt); jolts.forEach(a => a.cancel()); fig.removeEventListener('click', onToss); removeEventListener('resize', onSize); peek.removeEventListener('scroll', onScroll); };
      if (reduce) { still(); return; }
      const tick = now => {
        if (belle !== o) return; o.raf = requestAnimationFrame(tick);
        const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; t += dt; age = now - born;
        for (const h of holes) if (h.heat > 0) h.heat = h.heat < .004 ? 0 : h.heat * 2 ** -(dt * 1.25);
        while (shot < AT.length && age > AT[shot]) land(holes[shot++], true);
        if (!boomed && age > LAST) { boomed = true; jolt(0, -5, 260); const cw = (C.r - C.l) / 2, ch = (C.b - C.t) / 2; for (let i = 0; i < (under ? 34 : 60); i++) { const a = R() * TAU, c = Math.cos(a), s = Math.sin(a), k = Math.min(cw / Math.abs(c || 1e-6), ch / Math.abs(s || 1e-6)), v = span(160, 560), p = { x: (C.l + C.r) / 2 + c * k, y: (C.t + C.b) / 2 + s * k, vx: c * v, vy: s * v, l: span(.4, 1.1) }; if (i % 3) sparks.push({ ...p, r: span(1, 2.4), c: R() * 2 | 0 }); else drops.push({ ...p, r: span(1, 3.2), l: span(.35, .7) }); } }
        paint(t, dt || .001, age);
      };
      o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- Fist and barrier (Aegiomon, Digimon BT24-034 P2): light runs in along the line the card draws behind the fists; they meet,
     a ring goes out and sky-blue glass flies everywhere. Those splinters are the pieces of a barrier: in the air they slow, then
     wind back, each to its own place, and lock together behind the card as a plate of cut facets (the pattern printed on the
     card's own ground). Afterwards a light crosses the plate now and then, single facets catch it, and a few long splinters
     float. A toss breaks it and it mends itself. Reduced motion: the barrier standing, still. */
  const AEGIS_CARDS = { bt24: ['BT24-034 P2'] };
  let aegis = null;
  function aegisStop() {
    if (!aegis) return;
    const o = aegis; aegis = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.off) o.off();
    o.els.forEach(e => e.classList.add('is-off'));
    setTimeout(() => o.els.forEach(e => e.remove()), 520);
  }
  function aegisFor(peek, card, code, set, delay) {
    aegisStop();
    if (!card || !(set ? AEGIS_CARDS[set] || [] : Object.values(AEGIS_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), R = Math.random, TAU = Math.PI * 2, span = (a, b) => a + R() * (b - a), lin = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a))), soft = k => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;
    const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return [c, c.getContext('2d')]; };
    const MEET = 1150, OUT = 820, HANG = 260, BACK = 620, SPREAD = 520, MEND = OUT + HANG + SPREAD + BACK, FACE = ['#a5dcf6', '#6cc0ea', '#439fd6'], EDGE = '#2f9bd4';
    const o = aegis = { peek, t: 0, raf: 0, els: [], off: null };
    o.t = setTimeout(() => {
      if (aegis !== o || peek.hidden) return;
      const make = cls => { const e = document.createElement('div'); e.className = `fx-aegis ${cls}`; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<div class="fx-aegis-view"><canvas></canvas></div>'; peek.append(e); o.els.push(e); return e.querySelector('canvas'); };
      const cb = make('fx-aegis-back'), cf = make('fx-aegis-front'), b = cb.getContext('2d'), f = cf.getContext('2d');
      let W, H, D, C, I, S, under, z, bits, plate, glint, pad, floats, shut, w0 = 0, hitAt = MEET, first = true;
      const inFacts = (x, y, m) => x > I.l - m && x < I.r + m && y > I.t - m && y < I.b + m;
      const fit = () => {
        const pt = getComputedStyle(peek).paddingTop; W = peek.clientWidth; H = peek.clientHeight; D = Math.min(devicePixelRatio || 1, 1.5); w0 = W;
        for (const e of o.els) { e.style.height = '0'; e.firstElementChild.style.top = `-${pt}`; }
        const full = Math.max(H, peek.scrollHeight); for (const e of o.els) e.style.height = `${full}px`;
        for (const c of [cb, cf]) { c.width = Math.round(W * D); c.height = Math.round(H * D); }
        C = restBox(fig, peek); I = info ? restBox(info, peek) : { l: C.l, r: C.r, t: C.b + 64, b: C.b + 64 }; under = I.l < C.r;
        const cw = C.r - C.l, ch = C.b - C.t, r = Math.max(26, ch * .083), w = r * Math.sqrt(3) / 2, p0 = peek.getBoundingClientRect(), k = peek.querySelector('.peek-close, .cp-close')?.getBoundingClientRect(); z = ch / 586;
        shut = k && k.width ? [k.left - p0.left + k.width / 2, k.top - p0.top + k.height / 2 + peek.scrollTop] : null;
        S = { x: C.l + cw * .53, y: C.t + ch * .465 };
        // the plate: hexagons cut in three like a cube, and some of those facets cut again
        const mx = (C.l + C.r) / 2, my = (C.t + C.b) / 2, far = under ? Math.min(C.l + 30, 90) : 132 * z; bits = []; pad = Math.ceil(far + r * 2);
        const ny = Math.ceil((ch / 2 + far) / (r * 1.5)) + 1, nx = Math.ceil((cw / 2 + far) / (w * 2)) + 1; for (let j = -ny; j <= ny; j++) for (let i = -nx; i <= nx; i++) {
          const X = mx + (i + (j & 1) / 2) * w * 2, Y = my + j * r * 1.5, dx = Math.max(0, Math.abs(X - mx) - cw / 2), dy = Math.max(0, Math.abs(Y - my) - ch / 2), d = Math.hypot(dx, dy); if (d > far * (.72 + .28 * Math.sin(i * 2.3 + j * 1.7))) continue;
          const v = Array.from({ length: 6 }, (_, q) => { const a = (q / 6 - .25) * TAU; return [X + Math.cos(a) * r, Y + Math.sin(a) * r]; }), c = [X, Y];
          [[v[5], v[0], v[1], c], [v[1], v[2], v[3], c], [v[3], v[4], v[5], c]].forEach((P, face) => {
            if (d > far * .35 && R() < .1 + .34 * (d / far - .35)) return; const cut = R(), parts = cut < .3 ? [[P[0], P[1], P[2]], [P[0], P[2], P[3]]] : cut < .42 ? [[P[0], P[1], P[3]], [P[1], P[2], P[3]]] : [P];
            for (const q of parts) {
              if (q.some(([x, y]) => inFacts(x, y, 9))) continue; const hx = q.reduce((s, p) => s + p[0], 0) / q.length, hy = q.reduce((s, p) => s + p[1], 0) / q.length, a = Math.atan2(hy - S.y, hx - S.x) + span(-.22, .22), fl = span(90, 260) * (under ? .6 : Math.max(.8, z));
              bits.push({ P: q.map(([x, y]) => [x - hx, y - hy]), hx, hy, face, fx: hx + Math.cos(a) * fl, fy: hy + Math.sin(a) * fl, spin: span(-1, 1) * 5, tum: span(2, 7), ph: R() * TAU, wait: (Math.hypot(hx - S.x, hy - S.y) / Math.hypot(cw / 2 + far, ch / 2 + far) * .65 + R() * .35) * SPREAD, fade: (1 - .72 * Math.min(1, d / far)) * span(.72, 1.12), sh: span(0, TAU), rr: r * .62, lit: -1e9 });
            }
          });
        }
        // the standing plate, and the same one lit, kept as pictures
        const draw = hi => { const [c, x] = cv((cw + pad * 2) * D, (ch + pad * 2) * D); for (const q of bits) piece(x, q, q.hx - C.l + pad, q.hy - C.t + pad, 0, 1, hi ? 2 : 0, 1, 0); return c; }; plate = draw(0); glint = draw(1);
        // long splinters: thrown out with the rest, some stay in the air
        const n = under ? 26 : 46; floats = Array.from({ length: n }, (_, i) => { const a = i / n * TAU + span(-.1, .1), c = Math.cos(a), s = Math.sin(a), e = Math.min(cw / 2 / Math.abs(c || 1e-6), ch / 2 / Math.abs(s || 1e-6)), stay0 = i % 3 === 0, d0 = e + (stay0 ? 150 * z : 0), stay = stay0 && !inFacts(mx + c * d0, my + s * d0, 30), d = e + (stay ? span(18, under ? 60 : 150 * z) : span(120, 420)), L = (R() < .3 ? span(30, 58) : span(10, 26)) * (under ? .75 : Math.max(.8, z)); return { x: mx + c * d, y: my + s * d, a, L, w: L * span(.1, .2), stay, ph: R() * TAU, v: span(.5, 1.2), f: stay && R() < .2 }; });
      };
      // one facet at a place, turned by a and tipped to a width of k: 0 standing, 1 in the air, 2 lit
      const piece = (x, q, X, Y, a, k, how, alpha, sy) => {
        const c = Math.cos(a), s = Math.sin(a), e = Math.max(.12, Math.abs(k)); x.setTransform(c * e * D, s * e * D, -s * D, c * D, X * D, (Y - sy) * D);
        x.beginPath(); q.P.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); x.lineJoin = 'round';
        const g = alpha * (how === 1 ? 1 : q.fade); x.globalAlpha = g * (how === 1 ? [.5, .62, .72][q.face] : how === 2 ? .6 : [.3, .46, .58][q.face]); if (how === 1) x.fillStyle = FACE[k < 0 ? 0 : q.face]; else if (how === 2) x.fillStyle = '#e6f8ff'; else { const u = Math.cos(q.sh) * q.rr, v = Math.sin(q.sh) * q.rr, l = x.createLinearGradient(-u, -v, u, v); l.addColorStop(0, '#f1fbff'); l.addColorStop(.42, FACE[q.face]); l.addColorStop(.46, '#dff4fd'); l.addColorStop(.56, FACE[q.face]); l.addColorStop(1, '#2f8fca'); x.fillStyle = l; } x.fill();
        x.globalAlpha = g * .75; x.strokeStyle = '#fff'; x.lineWidth = 2.4; x.stroke(); x.globalAlpha = g * (how === 1 ? .95 : how === 2 ? 1 : .62); x.strokeStyle = how === 2 ? '#1f93d2' : EDGE; x.lineWidth = how === 2 ? 1.5 : 1; x.stroke();
      };
      fit();
      // a long splinter: two faces, one light and one dark
      const sliver = (x, q, X, Y, a, sy, alpha) => { const c = Math.cos(a), s = Math.sin(a); x.setTransform(c * D, s * D, -s * D, c * D, X * D, (Y - sy) * D); const L = q.L, w = q.w; x.globalAlpha = alpha; x.fillStyle = '#bfe8fb'; x.beginPath(); x.moveTo(-L * .4, 0); x.lineTo(L * .1, -w); x.lineTo(L * .6, 0); x.closePath(); x.fill(); x.fillStyle = '#55b3e4'; x.beginPath(); x.moveTo(-L * .4, 0); x.lineTo(L * .1, w); x.lineTo(L * .6, 0); x.closePath(); x.fill(); x.strokeStyle = EDGE; x.lineWidth = .9; x.lineJoin = 'miter'; x.beginPath(); x.moveTo(-L * .4, 0); x.lineTo(L * .1, -w); x.lineTo(L * .6, 0); x.lineTo(L * .1, w); x.closePath(); x.stroke(); };
      // the light that runs in before the fists meet
      const beams = [0, 4, -5, 10, -11, 17, -19].map((y, i) => ({ y: y * Math.max(.7, z), at: 150 + i * 62, L: span(150, 330), w: i ? span(.8, 1.7) : 2.6 }));
      const motes = Array.from({ length: under ? 22 : 40 }, () => ({ a: R() * TAU, d: span(260, 520), at: span(120, 620), L: span(10, 34) }));
      const paint = (t, dt, age, band) => {
        const sy = peek.scrollTop, base = x => x.setTransform(D, 0, 0, D, 0, -sy * D); for (const c of [b, f]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, c.canvas.width, c.canvas.height); base(c); }
        const cw = C.r - C.l, ch = C.b - C.t, u = age - hitAt;
        if (first && age < MEET + 160) {
          b.lineCap = 'round'; for (const m of motes) { const k = lin(age, m.at, MEET - 40); if (k <= 0 || k >= 1) continue; const d = m.d * (1 - k * k * k), e = d + m.L * (.3 + k * 1.6), c = Math.cos(m.a), s = Math.sin(m.a), X = S.x + c * d, Y = S.y + s * d; b.globalAlpha = Math.min(1, k * 4) * (inFacts(X, Y, 8) ? .12 : .85); b.strokeStyle = '#45aee2'; b.lineWidth = 1.5; b.beginPath(); b.moveTo(X, Y); b.lineTo(S.x + c * e, S.y + s * e); b.stroke(); }
          for (const side of [-1, 1]) for (const m of beams) { const k = lin(age, m.at, MEET), e = k * k * k, from = side < 0 ? -60 : W + 60, edge = side < 0 ? C.l : C.r, X = mix(from, S.x, e), tail = X + side * m.L * (.4 + k), out = 1 - lin(age, MEET, MEET + 160); if (k <= 0) continue;
            const seg = (a, c, alpha) => { const l = Math.min(a, c), r = Math.max(a, c); if (r <= l) return; b.globalAlpha = alpha * out; const g = b.createLinearGradient(X, 0, tail, 0); g.addColorStop(0, '#2f9bd4'); g.addColorStop(1, 'rgb(96 190 234 / 0)'); b.strokeStyle = g; b.lineWidth = m.w; b.lineCap = 'butt'; b.beginPath(); b.moveTo(l, S.y + m.y * (1 - e * .8)); b.lineTo(r, S.y + m.y * (1 - e * .8)); b.stroke(); };
            if (side < 0 || under) seg(X, tail, .9); else { seg(Math.min(X, I.l - 12), Math.min(tail, I.l - 12), .9); seg(Math.max(X, I.l - 12), tail, .14); } }
          // across the card itself, a hair of light closing on the fists
          const k = lin(age, MEET - 260, MEET) ** 2, l = 1 - lin(age, MEET, MEET + 160); if (k > 0) for (const side of [-1, 1]) { const e = side < 0 ? C.l : C.r, X = mix(e, S.x, k), g = f.createLinearGradient(e, 0, X, 0); g.addColorStop(0, 'rgb(120 208 246 / 0)'); g.addColorStop(1, '#d9f4ff'); f.globalAlpha = l; f.strokeStyle = g; f.lineWidth = 2.2; f.beginPath(); f.moveTo(e, S.y); f.lineTo(X, S.y); f.stroke(); }
        }
        if (u > 0) {
          const whole = u > MEND + 320;
          // the barrier standing, or its pieces in the air
          if (whole) { b.globalAlpha = 1; b.drawImage(plate, C.l - pad, C.t - pad, plate.width / D, plate.height / D); }
          else for (const q of bits) {
            const a0 = OUT + HANG + q.wait, back = lin(u, a0, a0 + BACK); if (back >= 1) { const l = 1 - lin(u, a0 + BACK, a0 + BACK + 320); piece(b, q, q.hx, q.hy, 0, 1, 0, 1, sy); if (l > 0) piece(b, q, q.hx, q.hy, 0, 1, 2, l * .9, sy); continue; }
            const go = 1 - 2 ** (-8.5 * Math.min(1, u / (OUT + HANG))), e = back < .5 ? 4 * back ** 3 : 1 - (2 - 2 * back) ** 3 / 2, x0 = first ? S.x : q.hx, y0 = first ? S.y : q.hy, drift = Math.sin(t * 1.4 + q.ph) * 4 * (1 - e), X = mix(mix(x0, q.fx, go), q.hx, e), Y = mix(mix(y0, q.fy, go), q.hy, e) + drift, turn = (go * q.spin + u * .00025 * q.spin) * (1 - e), tip = Math.cos((go * q.tum + u * .0005 * q.tum) * (1 - e));
            if (Y - sy < -80 || Y - sy > H + 80) continue; piece(b, q, X, Y, turn, tip, e > .92 ? 0 : 1, (first ? Math.min(1, u / 50) : 1) * (inFacts(X, Y, 16) ? .1 : mix(.9, 1, e)), sy);
          }
          base(b);
          if (whole) {
            for (const q of bits) { const k = (age - q.lit) / 900; if (k >= 0 && k < 1) piece(b, q, q.hx, q.hy, 0, 1, 2, Math.sin(Math.PI * k) * .8, sy); } base(b);
            if (band > 0 && band < 1) { const w = 70 * Math.max(.7, z), X = mix(C.l - pad - ch * .4 - w, C.r + pad + w, band), t0 = C.t - pad, h = ch + pad * 2; for (const [v, a] of [[1, .35], [.62, .4], [.28, .6]]) { b.save(); b.beginPath(); b.moveTo(X + h * .34 - w * v, t0); b.lineTo(X + h * .34 + w * v, t0); b.lineTo(X + w * v, t0 + h); b.lineTo(X - w * v, t0 + h); b.closePath(); b.clip(); b.globalAlpha = a * Math.sin(Math.PI * band); b.drawImage(glint, C.l - pad, C.t - pad, glint.width / D, glint.height / D); b.restore(); } }
          }
          // long splinters
          const go = first ? 1 - 2 ** (-7 * Math.min(1, u / 1300)) : 1, kick = first ? 0 : Math.sin(Math.PI * Math.min(1, u / 1600)) * 34; for (const q of floats) { const left = q.stay ? 1 : first ? 1 - lin(u, 420, 1050) : 0; if (left <= 0) continue; const c = Math.cos(q.a), s = Math.sin(q.a), X = mix(S.x, q.x, go) + Math.sin(t * .5 * q.v + q.ph) * 6 + c * kick, Y = mix(S.y, q.y, go) + Math.sin(t * .7 * q.v + q.ph * 2) * 8 + s * kick; sliver(q.f && u > 1300 ? f : b, q, X, Y, q.a + Math.sin(t * .3 * q.v + q.ph) * .22 * go, sy, left * Math.min(1, u / 60) * (inFacts(X, Y, 14) ? .1 : 1)); } base(b); base(f);
          // the ring going out, and the flash at the fists
          const ring = (x, k, w) => { if (k <= 0 || k >= 1) return; const r = (1 - (1 - k) ** 3) * (Math.hypot(cw, ch) / 2 + 190 * z), cut = inside => { x.beginPath(); if (inside) x.rect(I.l - 14, I.t - 14, I.r - I.l + 28, I.b - I.t + 28); else { x.rect(0, sy, W, H); x.rect(I.l - 14, I.t - 14, I.r - I.l + 28, I.b - I.t + 28); } x.clip('evenodd'); }; for (const inside of [0, 1]) { x.save(); cut(inside); for (const [g, c, a] of [[2.6, '#bfe8fb', .55], [1, '#2f9bd4', 1]]) { x.globalAlpha = a * (1 - k) ** .8 * (inside ? .14 : 1); x.strokeStyle = c; x.lineWidth = w * g * (1 - k * .8); x.beginPath(); x.arc(S.x, S.y, r, 0, TAU); x.stroke(); } x.restore(); } };
          const on = first ? f : b; ring(on, u / 620, 4.5 * Math.max(.7, z)); ring(on, (u - 110) / 700, 2 * Math.max(.7, z));
          if (first && u < 340) { const k = u / 340, l = 1 - k, r = (90 + 150 * (1 - l ** 3)) * Math.max(.6, z); f.globalAlpha = l; for (const [g, c] of [[1, '#62c3ef'], [.6, '#f2fcff']]) { f.fillStyle = c; f.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, d = r * g * (i % 2 ? .07 : i % 4 ? .5 : 1.25) * (i % 2 ? l + .2 : 1); f[i ? 'lineTo' : 'moveTo'](S.x + Math.cos(a) * d, S.y + Math.sin(a) * d * (i % 4 ? 1 : .9)); } f.closePath(); f.fill(); } }
        }
        // the close button is kept clear
        if (shut && shut[1] - sy > -32) { const [x, y] = shut, g = b.createRadialGradient(x, y, 15, x, y, 32); g.addColorStop(0, 'rgb(0 0 0 / .95)'); g.addColorStop(1, 'rgb(0 0 0 / 0)'); b.globalAlpha = 1; b.globalCompositeOperation = 'destination-out'; b.fillStyle = g; b.fillRect(x - 32, y - 32, 64, 64); b.globalCompositeOperation = 'source-over'; }
      };
      requestAnimationFrame(() => { if (aegis === o) o.els.forEach(e => e.classList.add('is-on')); });
      const still = () => paint(2, 0, 1e6, 0), born = performance.now(); let rt = 0, last = 0, t = 0, age = 0, sweep = MEET + MEND + 1400, spark = 0;
      const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (aegis === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { fit(); if (reduce) still(); } }, 160); };
      const onToss = e => { if (reduce || e.target.closest('button, a') || age < hitAt + MEND + 400) return; first = false; hitAt = age; sweep = age + MEND + 1200; };
      const onScroll = () => { if (reduce) still(); };
      fig.addEventListener('click', onToss); addEventListener('resize', onSize); peek.addEventListener('scroll', onScroll, { passive: true });
      o.off = () => { clearTimeout(rt); fig.removeEventListener('click', onToss); removeEventListener('resize', onSize); peek.removeEventListener('scroll', onScroll); };
      if (reduce) { still(); return; }
      const tick = now => {
        if (aegis !== o) return; o.raf = requestAnimationFrame(tick);
        const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; t += dt; age = now - born;
        if (age > sweep + 1500) sweep = age + 4200 + R() * 3600;
        if (age > hitAt + MEND + 900 && age > spark) { spark = age + span(260, 620); bits[R() * bits.length | 0].lit = age; }
        paint(t, dt, age, lin(age, sweep, sweep + 1300));
      };
      o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- Crystals from a prayer (Misono Inori, Digimon BT24-084 P2): a small yellow light comes up between the folded hands and
     breathes once; then, nearest to it first, lavender crystals grow at the card's edge, one after the other, until they stand round the card in overlapping petals (the ones printed behind her, carried on outwards). Sky-blue
     cubes come loose between them and float, turning. Afterwards a light runs slowly up inside a crystal here and there. A toss
     lights the crystals in turn, outwards from the hands. Reduced motion: the crystals grown, still. */
  const INORI_CARDS = { bt24: ['BT24-084 P2'] };
  let inori = null;
  function inoriStop() {
    if (!inori) return;
    const o = inori; inori = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.off) o.off();
    o.els.forEach(e => e.classList.add('is-off'));
    setTimeout(() => o.els.forEach(e => e.remove()), 520);
  }
  function inoriFor(peek, card, code, set, delay) {
    inoriStop();
    if (!card || !(set ? INORI_CARDS[set] || [] : Object.values(INORI_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), R = Math.random, TAU = Math.PI * 2, span = (a, b) => a + R() * (b - a), lin = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a))), soft = k => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;
    const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return [c, c.getContext('2d')]; };
    // a lavender from its darkest (0) to nearly white (1)
    const LAV = [[148, 130, 192], [188, 174, 221], [221, 212, 240], [249, 246, 254]], lav = (k, a = 1) => { const v = Math.min(2.999, Math.max(0, k * 3)), i = v | 0; return `rgb(${LAV[i].map((c, j) => Math.round(mix(c, LAV[i + 1][j], v - i))).join(' ')} / ${a})`; };
    const LIGHT = -2.2, WAVE = 1050, RUN = 2300, GROW = 1150, DONE = WAVE + RUN + GROW + 300;
    const o = inori = { peek, t: 0, raf: 0, els: [], off: null };
    o.t = setTimeout(() => {
      if (inori !== o || peek.hidden) return;
      const make = cls => { const e = document.createElement('div'); e.className = `fx-inori ${cls}`; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<div class="fx-inori-view"><canvas></canvas></div>'; peek.append(e); o.els.push(e); return e.querySelector('canvas'); };
      const cb = make('fx-inori-back'), cf = make('fx-inori-front'), b = cb.getContext('2d'), f = cf.getContext('2d');
      let W, H, D, C, I, S, under, z, stones, plate, glow, pad, cubes, shut, reach, w0 = 0, wave = WAVE, first = true;
      const inFacts = (x, y, m) => x > I.l - m && x < I.r + m && y > I.t - m && y < I.b + m;
      const front = k => reach * (1 - (1 - k) ** 1.7), when = r => 1 - (1 - Math.min(1, r / reach)) ** (1 / 1.7);
      // one crystal, lying along x from its root: two long faces, two at the tip, each as bright as it faces the light
      const cut = (x, s, how) => {
        for (const p of s.faces) {
          x.beginPath(); p.P.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](q[0], q[1])); x.closePath();
          if (!p.g) { const g = p.g = x.createLinearGradient(0, 0, s.L, 0), q = p.h = x.createLinearGradient(0, 0, s.L, 0); g.addColorStop(0, 'rgb(255 255 255 / .75)'); g.addColorStop(.3, lav(p.k + .22, .9)); g.addColorStop(.78, lav(p.k, .94)); g.addColorStop(1, lav(p.k - .08, .9)); q.addColorStop(0, '#ffffff'); q.addColorStop(.55, '#f8f5ff'); q.addColorStop(1, lav(p.k + .45, 1)); }
          x.fillStyle = how ? p.h : p.g; x.fill();
        }
        const [a, c, r, t, e, d] = s.pts; x.lineJoin = 'round'; x.strokeStyle = how ? '#a99bd2' : '#8c7bbf'; x.lineWidth = how ? 1.1 : .95; const was = x.globalAlpha; x.globalAlpha = was * (how ? .75 : .62); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(c[0], c[1]); x.lineTo(t[0], t[1]); x.lineTo(d[0], d[1]); x.lineTo(e[0], e[1]); x.stroke();
        x.globalAlpha = was * .95; x.strokeStyle = '#fff'; x.lineWidth = 1.1; x.beginPath(); x.moveTo(s.L * .12, r[1] * .8); x.lineTo(r[0], r[1]); x.lineTo(t[0], t[1]); x.moveTo(c[0], c[1]); x.lineTo(r[0], r[1]); x.lineTo(d[0], d[1]); x.stroke(); x.globalAlpha = was;
      };
      const put = (x, s, g, ox, oy, how, alpha) => { const c = Math.cos(s.a), n = Math.sin(s.a), u = g, v = .3 + .7 * g; x.setTransform(c * u * D, n * u * D, -n * v * D, c * v * D, (s.x - ox) * D, (s.y - oy) * D); x.globalAlpha = alpha * s.pale; cut(x, s, how); };
      const fit = () => {
        const pt = getComputedStyle(peek).paddingTop; W = peek.clientWidth; H = peek.clientHeight; D = Math.min(devicePixelRatio || 1, 1.5); w0 = W;
        for (const e of o.els) { e.style.height = '0'; e.firstElementChild.style.top = `-${pt}`; }
        const full = Math.max(H, peek.scrollHeight); for (const e of o.els) e.style.height = `${full}px`;
        for (const c of [cb, cf]) { c.width = Math.round(W * D); c.height = Math.round(H * D); }
        C = restBox(fig, peek); I = info ? restBox(info, peek) : { l: C.l, r: C.r, t: C.b + 64, b: C.b + 64 }; under = I.l < C.r;
        const cw = C.r - C.l, ch = C.b - C.t, mx = (C.l + C.r) / 2, my = (C.t + C.b) / 2, p0 = peek.getBoundingClientRect(), k = peek.querySelector('.peek-close, .cp-close')?.getBoundingClientRect(); z = ch / 586;
        shut = k && k.width ? [k.left - p0.left + k.width / 2, k.top - p0.top + k.height / 2 + peek.scrollTop] : null;
        S = { x: C.l + cw * .46, y: C.t + ch * .395 }; pad = Math.ceil((under ? 150 : 250) * Math.max(.6, z)); reach = Math.hypot(cw, ch) * .62 + pad;
        // how far a crystal may go from the card before it meets the facts or the close button
        const room = (a, x, y, w) => { const c = Math.cos(a), s = Math.sin(a); for (let d = 0; d < pad * 1.3; d += 5) for (const e of [-1, 0, 1]) { const X = x + c * d - s * w * e, Y = y + s * d + c * w * e; if (inFacts(X, Y, 11) || (shut && Math.hypot(X - shut[0], Y - shut[1]) < 25)) return d; } return 1e9; };
        stones = []; const q0 = R() * TAU, add = (a, deep, big) => {
          const c = Math.cos(a), s = Math.sin(a), e = Math.min(cw / 2 / Math.abs(c || 1e-6), ch / 2 / Math.abs(s || 1e-6)), x = mx + c * (e - 26 * z), y = my + s * (e - 26 * z), petal = .62 + .38 * Math.abs(Math.sin(a * 2.5 + q0)), w = (deep === 0 ? span(17, 30) : deep === 1 ? span(13, 25) : span(7, 14)) * Math.max(.62, z) * (big ? 1.25 : 1), turn = a + span(-.2, .2);
          const free = room(turn, x, y, w), L = Math.min((deep === 0 ? span(170, 250) : deep === 1 ? span(110, 180) : span(58, 100)) * petal * Math.max(.56, z), free < 1e8 ? free * span(.58, 1) : 1e9); if (L < 40 * z) return;
          const rr = span(-.4, .4) * w, sa = L * span(.64, .8), sb = L * span(.6, .78), rx = Math.min(sa, sb) - L * span(.02, .08), tip = span(-.3, .3) * w, A = [0, -w * .62], B = [sa, -w], Q = [rx, rr], T = [L, tip], E = [0, w * .62], F = [sb, w], M = [0, rr * .7], bright = d => .58 + .4 * Math.cos(turn + d - LIGHT);
          stones.push({ x, y, a: turn, L, w, deep, pale: [.52, .78, .97][deep], pts: [A, B, Q, T, E, F], faces: [{ P: [A, B, Q, M], k: bright(-Math.PI / 2) }, { P: [M, Q, F, E], k: bright(Math.PI / 2) }, { P: [B, T, Q], k: bright(-.9) + .1 }, { P: [Q, T, F], k: bright(.9) - .06 }], at: when(Math.hypot(x - S.x, y - S.y)) * RUN + [160, 60, 300][deep] + R() * 260, lit: -1e9 });
        };
        const n = under ? 20 : 25; for (const deep of [0, 1, 2]) { const m = Math.round(n * [1, 1.15, 1.3][deep]); for (let i = 0; i < m; i++) { const u = (i + deep * .4) / m * TAU + span(-.09, .09); add(u + .12 * Math.sin(u * 5 + q0), deep, i % 5 === 0); } }
        const draw = how => { const [c, x] = cv((cw + pad * 2) * D, (ch + pad * 2) * D); for (const s of stones) { for (const p of s.faces) p.g = 0; put(x, s, 1, C.l - pad, C.t - pad, how, 1); } return c; }; plate = draw(0); glow = draw(1); for (const s of stones) for (const p of s.faces) p.g = 0;
        // the cubes, each with a place to hover
        cubes = []; const many = under ? 11 : 19; for (let i = 0, g = 0; i < many && g < 300; g++) { const a = (i + .5) / many * TAU + span(-.2, .2), c = Math.cos(a), s = Math.sin(a), e = Math.min(cw / 2 / Math.abs(c || 1e-6), ch / 2 / Math.abs(s || 1e-6)), near = i % 5 === 0, d = e + (near ? span(-14, 6) : span(22, under ? 70 : 190 * z)), x = mx + c * d, y = my + s * d; if (inFacts(x, y, 26) || (shut && Math.hypot(x - shut[0], y - shut[1]) < 46)) { if (R() < .12) i++; continue; } cubes.push({ x, y, a, s: (R() < .35 ? span(8, 12.5) : span(3.5, 7)) * Math.max(.7, z), rx: R() * TAU, ry: R() * TAU, vy: span(.2, .5) * (R() < .5 ? -1 : 1), ph: R() * TAU, v: span(.5, 1.1), f: near, at: when(Math.hypot(x - S.x, y - S.y)) * RUN + 420 + R() * 700 }); i++; }
      };
      fit();
      // a cube turned about two axes: the faces that look this way, shaded by the light
      const SIDES = [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]];
      const cube = (x, X, Y, s, ax, ay, alpha) => {
        const ca = Math.cos(ax), sa = Math.sin(ax), cb = Math.cos(ay), sb = Math.sin(ay), spin = ([u, v, w]) => { const a = u * cb + w * sb, c = w * cb - u * sb; return [a, v * ca - c * sa, v * sa + c * ca]; };
        for (const [ax0, dir] of SIDES) { const n = [0, 0, 0]; n[ax0] = dir; const N = spin(n); if (N[2] <= .02) continue; const u = (ax0 + 1) % 3, v = (ax0 + 2) % 3, lit = .5 - N[0] * .28 - N[1] * .42, c = [[94, 182, 222], [150, 216, 243], [226, 247, 254]], k = Math.min(1.999, Math.max(0, lit * 2)), i = k | 0; x.beginPath(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([p, q], j) => { const e = [0, 0, 0]; e[ax0] = dir; e[u] = p; e[v] = q; const P = spin(e); x[j ? 'lineTo' : 'moveTo'](X + P[0] * s, Y + P[1] * s); }); x.closePath(); x.globalAlpha = alpha * .9; x.fillStyle = `rgb(${c[i].map((q, j) => Math.round(mix(q, c[i + 1][j], k - i))).join(' ')})`; x.fill(); x.globalAlpha = alpha * .55; x.strokeStyle = '#4aa9d6'; x.lineWidth = .7; x.lineJoin = 'round'; x.stroke(); }
      };
      const paint = (t, dt, age) => {
        const sy = peek.scrollTop, base = x => x.setTransform(D, 0, 0, D, 0, -sy * D); for (const c of [b, f]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, c.canvas.width, c.canvas.height); base(c); }
        const u = age - wave, k = u / RUN, r = k > 0 && k < 1 ? front(k) : 0, grown = !first || age > DONE;
        // the crystals, growing or grown
        if (grown) { b.globalAlpha = 1; b.drawImage(plate, C.l - pad, C.t - pad, plate.width / D, plate.height / D); }
        else if (u > 0) { for (const s of stones) { const g = lin(u, s.at, s.at + GROW * (s.deep === 0 ? 1 : .8)); if (g <= 0) continue; put(b, s, 1 - (1 - g) ** 3.4, 0, sy, 0, Math.min(1, g * 4)); const l = 1 - lin(g, .3, 1); if (l > 0) put(b, s, 1 - (1 - g) ** 3.4, 0, sy, 1, l * .7 * Math.min(1, g * 4)); } base(b); }
        if (grown) {
          // after a toss the crystals light in turn, outwards
          if (r && !first) for (const [w, a] of [[78, .3], [48, .4], [20, .6]]) { b.save(); b.beginPath(); b.arc(S.x, S.y, r + w, 0, TAU); b.arc(S.x, S.y, Math.max(0, r - w), 0, TAU, true); b.clip('evenodd'); b.globalAlpha = a * Math.sin(Math.PI * Math.min(1, k * 1.05)) ** .6; b.drawImage(glow, C.l - pad, C.t - pad, glow.width / D, glow.height / D); b.restore(); }
          // a light running up inside one crystal or another
          for (const s of stones) { const q = (age - s.lit) / 2600; if (q < 0 || q >= 1) continue; const c = Math.cos(s.a), n = Math.sin(s.a), at = mix(-.1, 1.1, soft(q)); b.setTransform(c * D, n * D, -n * D, c * D, s.x * D, (s.y - sy) * D); const g = b.createLinearGradient((at - .26) * s.L, 0, (at + .16) * s.L, 0); g.addColorStop(0, 'rgb(255 255 255 / 0)'); g.addColorStop(.62, 'rgb(255 255 255 / .95)'); g.addColorStop(1, 'rgb(255 255 255 / 0)'); b.globalAlpha = Math.sin(Math.PI * q); b.fillStyle = g; const [A, B, , T, E, F] = s.pts; b.beginPath(); [A, B, T, F, E].forEach((p, i) => b[i ? 'lineTo' : 'moveTo'](p[0], p[1])); b.closePath(); b.fill(); } base(b);
        }
        // the cubes come loose and hover
        const push = first || !r ? 0 : 1; for (const q of cubes) { const g = first ? lin(age - WAVE, q.at, q.at + 1500) : 1; if (g <= 0) continue; const e = 1 - (1 - g) ** 3, d = push * 16 * Math.exp(-(((r - Math.hypot(q.x - S.x, q.y - S.y)) / 90) ** 2)), c = Math.cos(q.a), s = Math.sin(q.a), back = (1 - e) * 46, X = q.x + c * (d - back) + Math.sin(t * .42 * q.v + q.ph) * 7, Y = q.y + s * (d - back) + Math.sin(t * .6 * q.v + q.ph * 2) * 10; cube(q.f ? f : b, X, Y, q.s * (.4 + .6 * e), .62 + .22 * Math.sin(t * .5 * q.v + q.rx), q.ry + t * q.vy, Math.min(1, g * 2.5)); }
        // the light in the hands: comes up, swells once as the crystals start, then stays as a breath
        const away = first ? 1 : 1 - Math.min(1, lin(u, 0, 120)) * (1 - lin(u, 1300, 2000)), up = soft(lin(age, 120, 950)), swell = Math.exp(-(((age - WAVE) / 260) ** 2)) * (first ? 1 : 0), l = (up * (.34 + .07 * Math.sin(t * 1.25)) + swell * .5) * (1 - .45 * lin(age, WAVE + 500, DONE)) * away; if (l > .01) { const q = (46 + 40 * up + 46 * swell) * Math.max(.6, z), g = f.createRadialGradient(S.x, S.y, 0, S.x, S.y, q); g.addColorStop(0, 'rgb(255 250 224 / 1)'); g.addColorStop(.22, 'rgb(255 232 138 / .82)'); g.addColorStop(.55, 'rgb(250 208 70 / .26)'); g.addColorStop(1, 'rgb(250 208 70 / 0)'); f.globalAlpha = Math.min(1, l); f.fillStyle = g; f.beginPath(); f.arc(S.x, S.y, q, 0, TAU); f.fill(); }
        // the close button is kept clear
        if (shut && shut[1] - sy > -30) { const [x, y] = shut, g = b.createRadialGradient(x, y, 14, x, y, 30); g.addColorStop(0, 'rgb(0 0 0 / .95)'); g.addColorStop(1, 'rgb(0 0 0 / 0)'); b.globalAlpha = 1; b.globalCompositeOperation = 'destination-out'; b.fillStyle = g; b.fillRect(x - 30, y - 30, 60, 60); b.globalCompositeOperation = 'source-over'; }
      };
      requestAnimationFrame(() => { if (inori === o) o.els.forEach(e => e.classList.add('is-on')); });
      const still = () => paint(2, 0, 1e6), born = performance.now(); let rt = 0, last = 0, t = 0, age = 0, next = DONE + 500;
      const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (inori === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { fit(); if (reduce) still(); } }, 160); };
      const onToss = e => { if (reduce || e.target.closest('button, a') || age < DONE || age - wave < RUN) return; first = false; wave = age; };
      const onScroll = () => { if (reduce) still(); };
      fig.addEventListener('click', onToss); addEventListener('resize', onSize); peek.addEventListener('scroll', onScroll, { passive: true });
      o.off = () => { clearTimeout(rt); fig.removeEventListener('click', onToss); removeEventListener('resize', onSize); peek.removeEventListener('scroll', onScroll); };
      if (reduce) { still(); return; }
      const tick = now => {
        if (inori !== o) return; o.raf = requestAnimationFrame(tick);
        const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; t += dt; age = now - born;
        if (age > next && stones.length) { next = age + span(380, 900); stones[R() * stones.length | 0].lit = age; }
        paint(t, dt, age);
      };
      o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- Gears and two circuits (Yuki Dan & Yuki Kanan, Digimon BT24-085 P2): pale grey gears slide in behind the card and mesh (the
     ones printed behind the pair, carried on outwards; the tooth counts are real, so the teeth stay in step); as they start to turn,
     a green light runs up the circuit on the left and a red one up the right, taking the side lines with them, until the two meet
     above the card: a short flash, and the gears jump one notch. Afterwards they turn slowly and a point of light goes along a line
     now and then. A toss spins the gears round and sends both lights again. Reduced motion: gears and circuits, still. */
  const ADAMAS_CARDS = { bt24: ['BT24-085 P2'] };
  let adamas = null;
  function adamasStop() {
    if (!adamas) return;
    const o = adamas; adamas = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.off) o.off();
    o.els.forEach(e => e.classList.add('is-off'));
    setTimeout(() => o.els.forEach(e => e.remove()), 520);
  }
  function adamasFor(peek, card, code, set, delay) {
    adamasStop();
    if (!card || !(set ? ADAMAS_CARDS[set] || [] : Object.values(ADAMAS_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), R = Math.random, TAU = Math.PI * 2, span = (a, b) => a + R() * (b - a), lin = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a))), soft = k => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;
    const START = 950, RUN = 1350, MEET = START + RUN, EASE = 1.35, HUE = { '-1': ['#00915a', '#7fd6ac'], 1: ['#dd1f3d', '#ff9aa6'] }, back = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
    // teeth, which earlier gear it meshes with, and in which direction (degrees); the first hangs on the card's left edge
    const TRAIN = [[24], [12, 0, 100], [30, 1, 60], [14, 2, 14.4], [10, 3, -20], [16, 0, -50], [12, 5, -12], [14, 6, -5]], TRAIN_SMALL = [[24], [12, 0, 100], [22, 1, 60], [14, 2, 15], [12, 3, -10], [16, 0, -50], [12, 5, -12], [14, 6, -5]];
    const o = adamas = { peek, t: 0, raf: 0, els: [], off: null };
    o.t = setTimeout(() => {
      if (adamas !== o || peek.hidden) return;
      const make = cls => { const e = document.createElement('div'); e.className = `fx-adamas ${cls}`; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<div class="fx-adamas-view"><canvas></canvas></div>'; peek.append(e); o.els.push(e); return e.querySelector('canvas'); };
      const cb = make('fx-adamas-back'), cf = make('fx-adamas-front'), b = cb.getContext('2d'), f = cf.getContext('2d');
      let W, H, D, C, I, M, under, z, gears, lines, bolts, shut, w0 = 0, hitAt = START, first = true, turned = 0, pulses = [];
      const inFacts = (x, y, m) => x > I.l - m && x < I.r + m && y > I.t - m && y < I.b + m;
      const ahead = k => k ** EASE, behind = q => q ** (1 / EASE);
      // a gear's outline, its windows cut out: r is where it rolls on its neighbour
      const gearShape = (N, r) => {
        const m = 2 * r / N, out = r + m * .9, root = r - m * 1.15, p = TAU / N, q = new Path2D(); for (let i = 0; i < N; i++) for (const [d, e] of [[root, -.31], [out, -.145], [out, .145], [root, .31]]) q[i || e > -.3 ? 'lineTo' : 'moveTo'](Math.cos((i + e) * p) * d, Math.sin((i + e) * p) * d); q.closePath();
        const hole = (x, y, s) => { q.moveTo(x + s, y); q.arc(x, y, s, 0, TAU); q.closePath(); }; hole(0, 0, root * .13);
        if (N >= 20) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU, g = .17; q.moveTo(Math.cos(a + g) * root * .74, Math.sin(a + g) * root * .74); q.arc(0, 0, root * .74, a + g, a + TAU / 5 - g); q.arc(0, 0, root * .4, a + TAU / 5 - g * 1.5, a + g * 1.5, true); q.closePath(); }
        else for (let i = 0; i < 5; i++) hole(Math.cos(i / 5 * TAU) * root * .52, Math.sin(i / 5 * TAU) * root * .52, root * .12);
        return { q, root, out };
      };
      const line = (pts, side, from, dur, trunk) => { const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); const q = new Path2D(); pts.forEach((p, i) => q[i ? 'lineTo' : 'moveTo'](p[0], p[1])); return { pts, at, q, side, from, dur, trunk, len: at[at.length - 1] }; };
      const spot = (l, s) => { let i = 1; while (i < l.at.length - 1 && l.at[i] < s) i++; const k = lin(s, l.at[i - 1], l.at[i] || 1), [a, c] = [l.pts[i - 1], l.pts[i]]; return [mix(a[0], c[0], k), mix(a[1], c[1], k)]; };
      const fit = () => {
        const pt = getComputedStyle(peek).paddingTop; W = peek.clientWidth; H = peek.clientHeight; D = Math.min(devicePixelRatio || 1, 1.5); w0 = W;
        for (const e of o.els) { e.style.height = '0'; e.firstElementChild.style.top = `-${pt}`; }
        const full = Math.max(H, peek.scrollHeight); for (const e of o.els) e.style.height = `${full}px`;
        for (const c of [cb, cf]) { c.width = Math.round(W * D); c.height = Math.round(H * D); }
        C = restBox(fig, peek); I = info ? restBox(info, peek) : { l: C.l, r: C.r, t: C.b + 64, b: C.b + 64 }; under = I.l < C.r;
        const cw = C.r - C.l, ch = C.b - C.t, mx = (C.l + C.r) / 2, p0 = peek.getBoundingClientRect(), k = peek.querySelector('.peek-close, .cp-close')?.getBoundingClientRect(); z = ch / 586;
        shut = k && k.width ? [k.left - p0.left + k.width / 2, k.top - p0.top + k.height / 2 + peek.scrollTop] : null;
        // the train: each gear set so that a tooth of one faces a gap of the other
        const tooth = 10.8 * z; gears = []; (under ? TRAIN_SMALL : TRAIN).forEach(([N, p, deg], i) => {
          const r = N * tooth / 2, g = { N, r, ...gearShape(N, r), seat: 120 + 95 * (i > 4 ? i - 4 : i) };
          if (p === undefined) Object.assign(g, { x: C.l - 10 * z, y: C.t + ch * .3, a: 0, ratio: 1 });
          else { const q = gears[p], a = deg * Math.PI / 180, d = q.r + r; Object.assign(g, { x: q.x + Math.cos(a) * d, y: q.y + Math.sin(a) * d, ratio: -q.ratio * q.N / N, a: a + Math.PI - Math.PI / N + (a - q.a) * q.N / N }); }
          const dx = g.x - mx, dy = g.y - (C.t + C.b) / 2, n = Math.hypot(dx, dy); g.from = [dx / n * 80, dy / n * 80]; g.side = g.x < mx ? -1 : 1; gears.push(g);
        });
        gears = gears.filter((g, i) => i < 3 || Math.hypot(Math.max(I.l - g.x, 0, g.x - I.r), Math.max(I.t - g.y, 0, g.y - I.b)) > g.out + 4);
        // the circuit: three lines up each side of the card to the point above it where they meet
        const s = Math.max(.62, Math.min(1, z)), off = [12, 21, 30].map(d => d * s), c = 24 * s; M = [mx, C.t - off[1]]; lines = []; bolts = []; const outer = [];
        for (const side of [-1, 1]) off.forEach((d, i) => { const X = side > 0 ? C.r + d : C.l - d, x0 = mx + side * cw * (.17 - .055 * i), l = line([[x0, C.b - 14], [x0, C.b + d - 6 * s], [x0 + side * 6 * s, C.b + d], [X - side * c, C.b + d], [X, C.b + d - c], [X, C.t - d + c], [X - side * c, C.t - d], [mx + side * (8 + Math.abs(d - off[1])), C.t - d], [mx + side * 8, M[1]]], side, 0, RUN, true); lines.push(l); if (i === 2) outer.push(l); });
        // side lines: out on a slant, then straight, sometimes a second bend, to a pad; none crosses another or the facts
        const taken = [], many = under ? 20 : 34; let got = 0;
        for (let n = 0; n < 1600 && got < many; n++) {
          const l = outer[n % 2], i = 3 + 2 * (R() * 3 | 0), p = l.pts[i - 1], q = l.pts[i]; const L = Math.hypot(q[0] - p[0], q[1] - p[1]); if (L < 40) continue;
          const u = span(.06, .94), t = [(q[0] - p[0]) / L, (q[1] - p[1]) / L], o1 = l.side < 0 ? [t[1], -t[0]] : [-t[1], t[0]], P = [mix(p[0], q[0], u), mix(p[1], q[1], u)]; if (Math.hypot(P[0] - M[0], P[1] - M[1]) < 34) continue;
          const pts = [P], go = (dx, dy, d) => { const e = pts[pts.length - 1]; pts.push([e[0] + dx * d, e[1] + dy * d]); }; go(o1[0] + t[0], o1[1] + t[1], span(6, 15) * s); go(o1[0], o1[1], (under ? span(6, 40) : 10 + 190 * R() ** 1.5) * s); if (R() < .55) { const w = R() < .6 ? 1 : -1; go(o1[0] + t[0] * w, o1[1] + t[1] * w, span(7, 18) * s); go(o1[0], o1[1], span(8, under ? 26 : 70) * s); }
          const e = pts[pts.length - 1]; if (!under && (e[0] < 10 || e[0] > W - 10 || e[1] < 10 || e[1] > H - 10 || gears.some(g => Math.hypot(e[0] - g.x, e[1] - g.y) < g.out + 7))) continue;
          const b0 = line(pts, l.side, behind((l.at[i - 1] + u * L) / l.len) * RUN, 0, false), see = []; for (let d = 9; d <= b0.len + 5; d += 7) see.push(spot(b0, d)); if (see.some(([x, y]) => inFacts(x, y, 14) || (shut && Math.hypot(x - shut[0], y - shut[1]) < 36) || taken.some(v => Math.hypot(v[0] - x, v[1] - y) < 13))) continue;
          taken.push(...see); b0.dur = 160 + b0.len * 2.2; lines.unshift(b0); got++;
        }
        pulses = [];
      };
      fit();
      const metal = (x, a) => { if (!x.createConicGradient) return '#dfe3e8'; const g = x.createConicGradient(.7 - a, 0, 0); ['#f7f8fa', '#d2d7dd', '#eceff2', '#c8ced6', '#f3f5f7', '#d3d8df', '#e9ecf0', '#ccd2d9', '#f7f8fa'].forEach((c, i) => g.addColorStop(i / 8, c)); return g; };
      const drawGear = (g, a, age, lit) => {
        const k = lin(age, g.seat, g.seat + 560); if (k <= 0) return; const e = 1 - (1 - k) ** 4, X = g.x + g.from[0] * (1 - e), Y = g.y + g.from[1] * (1 - e), r = g.a + a * g.ratio, x = b;
        const lay = (dx, dy, alpha, fill) => { x.save(); x.translate(X + dx * z, Y + dy * z); x.rotate(r); x.globalAlpha = alpha * Math.min(1, k * 2.5); x.fillStyle = fill; x.fill(g.q, 'evenodd'); x.restore(); };
        lay(4, 7, .09, '#4a5468'); lay(1.4, 2.6, .95, '#939ba8'); lay(-.8, -1, .95, '#fff');
        x.save(); x.translate(X, Y); x.rotate(r); x.globalAlpha = Math.min(1, k * 2.5); x.fillStyle = metal(x, r); x.fill(g.q, 'evenodd'); x.lineJoin = 'round'; x.strokeStyle = '#8c95a3'; x.lineWidth = .8; x.globalAlpha *= .75; x.stroke(g.q);
        // turned grooves, and one inlaid ring that takes its side's colour
        const ring = (d, w, c, al) => { x.globalAlpha = al * Math.min(1, k * 2.5); x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.arc(0, 0, g.root * d, 0, TAU); x.stroke(); }; ring(.94, .8, '#98a1ae', .6); ring(.925, .8, '#fff', .9); ring(.22, 1, '#98a1ae', .7); ring(.235, .8, '#fff', .9); ring(.84, Math.max(1.6, 2.6 * z), '#b4bbc6', .75); ring(.84, Math.max(1.6, 2.6 * z), HUE[g.side][0], .16 + .62 * lit); x.restore();
      };
      const trace = (l, u, age, seen, hot) => {
        const x = b, q = l.trunk ? ahead(lin(u, 0, RUN)) : 1 - (1 - lin(u, l.from, l.from + l.dur)) ** 1.6, [c, pale] = HUE[l.side], w = l.trunk ? 1.7 : 1.35; x.lineJoin = 'round'; x.lineCap = 'round';
        const run = (k, a, col, lw) => { if (k <= 0 || a <= 0) return; x.globalAlpha = a; x.strokeStyle = col; x.lineWidth = lw; if (k < 1) x.setLineDash([l.len * k, l.len * 2]); x.stroke(l.q); x.setLineDash([]); };
        const base = lin(age, 250, 900); run(1, base * .9, '#fff', w + 1.8); run(1, base * .85, '#a9b1bd', w); run(first ? q : 1, .5, c, w); if (u >= 0) { run(q, hot * .16, c, w + 5); run(q, hot, c, w + .3); }
        if (!l.trunk) { const [X, Y] = l.pts[l.pts.length - 1], on = first ? q >= 1 : 1; x.globalAlpha = base; x.fillStyle = '#fff'; x.beginPath(); x.arc(X, Y, 3.4, 0, TAU); x.fill(); x.strokeStyle = on ? c : '#a9b1bd'; x.lineWidth = 1.4; x.globalAlpha = base * (on ? mix(.62, 1, u >= 0 && q >= 1 ? hot : 0) : .85); x.stroke(); if (q >= 1 && u >= 0 && hot > 0) { x.globalAlpha = hot; x.fillStyle = c; x.beginPath(); x.arc(X, Y, 1.7, 0, TAU); x.fill(); } }
        if (u > 0 && q > 0 && q < 1) { const [X, Y] = spot(l, l.len * q), s = l.trunk ? 1 : .7; x.globalAlpha = .3; x.fillStyle = c; x.beginPath(); x.arc(X, Y, 8 * s, 0, TAU); x.fill(); x.globalAlpha = .9; x.fillStyle = pale; x.beginPath(); x.arc(X, Y, 4 * s, 0, TAU); x.fill(); x.globalAlpha = 1; x.fillStyle = '#fff'; x.beginPath(); x.arc(X, Y, 2.1 * s, 0, TAU); x.fill(); }
      };
      const paint = (age) => {
        const sy = peek.scrollTop; for (const c of [b, f]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.setTransform(D, 0, 0, D, 0, -sy * D); }
        const u = age - hitAt, hit = u - RUN, seen = first ? lin(u, 0, RUN) : 1, hot = u < 0 ? 0 : 1 - soft(lin(hit, 250, 1900)), notch = TAU / TRAIN[0][0];
        // the first gear's angle; the others follow by their teeth
        const a = .085 * Math.max(0, age - START) / 1000 + turned + (u > 0 ? (first ? 1.3 : TAU) * soft(lin(u, 0, RUN)) + notch * back(lin(hit, 0, 280)) : 0), lit = Math.max(0, u < 0 ? 0 : hit < 0 ? .35 * lin(u, 0, RUN) : mix(.2, 1, 1 - soft(lin(hit, 0, 1500))), seen >= 1 ? .2 : 0);
        // a point of light going along a line (the side lines run behind the gears, and so do their lights)
        pulses = pulses.filter(p => age - p.at < p.dur); const flow = trunk => { for (const p of pulses) { if (p.l.trunk !== trunk) continue; const k = (age - p.at) / p.dur, l = p.l, tail = Math.min(34, l.len * .4), s = k * (l.len + tail); b.globalAlpha = .95; b.lineCap = 'round'; b.lineWidth = l.trunk ? 2.6 : 2.1; b.strokeStyle = HUE[l.side][0]; b.setLineDash([0, Math.max(0, s - tail), Math.min(tail, s, Math.max(.01, l.len - s + tail)), l.len * 2]); b.stroke(l.q); b.setLineDash([]); if (s < l.len) { const [X, Y] = spot(l, s); b.globalAlpha = 1; b.fillStyle = '#fff'; b.beginPath(); b.arc(X, Y, 1.9, 0, TAU); b.fill(); b.strokeStyle = HUE[l.side][0]; b.lineWidth = 1; b.stroke(); } } };
        for (const l of lines) if (!l.trunk) trace(l, u, age, seen, hot); flow(false); for (const g of gears) drawGear(g, a, age, lit); for (const l of lines) if (l.trunk) trace(l, u, age, seen, hot); flow(true);
        // the joint where the two meet, half and half
        const j = lin(age, 500, 900), jr = 5.2 * Math.max(.75, Math.min(1, z)) * (1 + .5 * Math.exp(-(((hit - 60) / 110) ** 2))); if (j > 0) { const [X, Y] = M; b.globalAlpha = j; b.fillStyle = '#fff'; b.beginPath(); b.arc(X, Y, jr + 2.6, 0, TAU); b.fill(); b.strokeStyle = '#98a1ae'; b.lineWidth = 1; b.stroke(); for (const side of [-1, 1]) { b.fillStyle = first && hit < 0 ? '#c3c9d2' : HUE[side][0]; b.beginPath(); b.arc(X, Y, jr, Math.PI / 2, -Math.PI / 2, side > 0); b.closePath(); b.fill(); } }
        if (u > 0 && hit >= 0 && hit < 620) {
          const [X, Y] = M, k = hit / 620, g = (1 - k) ** 2, s = Math.max(.7, Math.min(1, z)), r = (16 + 30 * (1 - (1 - k) ** 3)) * s, q = f.createRadialGradient(X, Y, 0, X, Y, r); q.addColorStop(0, '#fff'); q.addColorStop(.35, 'rgb(255 255 255 / .8)'); q.addColorStop(1, 'rgb(255 255 255 / 0)'); f.globalAlpha = g; f.fillStyle = q; f.beginPath(); f.arc(X, Y, r, 0, TAU); f.fill();
          for (const side of [-1, 1]) { const L = 120 * s * (1 - (1 - k) ** 3), h = f.createLinearGradient(X, Y, X + side * L, Y); h.addColorStop(0, '#fff'); h.addColorStop(.25, HUE[side][0]); h.addColorStop(1, HUE[side][1] + '00'); f.globalAlpha = g; f.fillStyle = h; f.beginPath(); f.moveTo(X, Y - 3.4 * s * (1 - k)); f.lineTo(X + side * L, Y); f.lineTo(X, Y + 3.4 * s * (1 - k)); f.fill(); }
          f.lineCap = 'round'; for (const v of bolts) { const d = v.v * (1 - (1 - k) ** 2.4) * s, e = d + 9 * (1 - k) * s; f.globalAlpha = (1 - k) ** 1.2; f.strokeStyle = HUE[v.side][0]; f.lineWidth = v.w; f.beginPath(); f.moveTo(X + Math.cos(v.a) * d, Y + Math.sin(v.a) * d + 26 * k * k); f.lineTo(X + Math.cos(v.a) * e, Y + Math.sin(v.a) * e + 26 * k * k); f.stroke(); }
        }
        // towards the facts it all thins out, and the close button is kept clear
        b.globalCompositeOperation = 'destination-out'; b.globalAlpha = 1; if (under) { const g = b.createLinearGradient(0, I.t - 30, 0, I.t - 4); g.addColorStop(0, 'rgb(0 0 0 / 0)'); g.addColorStop(1, '#000'); b.fillStyle = g; b.fillRect(0, I.t - 30, W, H * 3); }
        if (shut && shut[1] - sy > -30) { const [x, y] = shut, g = b.createRadialGradient(x, y, 15, x, y, 32); g.addColorStop(0, 'rgb(0 0 0 / .95)'); g.addColorStop(1, 'rgb(0 0 0 / 0)'); b.fillStyle = g; b.fillRect(x - 32, y - 32, 64, 64); } b.globalCompositeOperation = 'source-over';
      };
      const spark = () => { bolts = Array.from({ length: 16 }, (_, i) => { const side = i % 2 ? 1 : -1, a = span(-1.25, .5); return { side, a: side > 0 ? a : Math.PI - a, v: span(26, 92), w: span(1.1, 2.1) }; }); }; spark();
      requestAnimationFrame(() => { if (adamas === o) o.els.forEach(e => e.classList.add('is-on')); });
      const still = () => { first = false; hitAt = -1e5; paint(MEET); }, born = performance.now(); let rt = 0, age = 0, next = MEET + 2300;
      const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (adamas === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { fit(); spark(); if (reduce) still(); } }, 160); };
      const onToss = e => { if (reduce || e.target.closest('button, a') || age < hitAt + RUN + 400) return; turned += (first ? 1.3 : TAU) + TAU / TRAIN[0][0]; first = false; hitAt = age; pulses = []; next = age + RUN + 2300; spark(); };
      const onScroll = () => { if (reduce) still(); };
      fig.addEventListener('click', onToss); addEventListener('resize', onSize); peek.addEventListener('scroll', onScroll, { passive: true });
      o.off = () => { clearTimeout(rt); fig.removeEventListener('click', onToss); removeEventListener('resize', onSize); peek.removeEventListener('scroll', onScroll); };
      if (reduce) { still(); return; }
      const tick = now => {
        if (adamas !== o) return; o.raf = requestAnimationFrame(tick); age = now - born;
        if (age > next) { next = age + span(420, 950); const l = lines[R() * lines.length | 0]; if (!pulses.some(p => p.l === l)) pulses.push({ l, at: age, dur: l.trunk ? 2600 : 500 + l.len * 7 }); }
        paint(age);
      };
      o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- A butterfly from the hand (Hudiemon, Digimon BT23-101 P2): the small blue butterfly over her hand opens its wings twice and
     leaves the card; it flies once round it, and the way it goes stays behind as a line of gold (the print's other half is drawn in
     gold line only), from which veins grow inwards, until the lines stand behind the card as a great pair of wings. Blue runs
     through them once from the middle and settles. Afterwards the wings breathe faintly, and a few butterflies fly about and come to
     rest on the card's edge; a toss startles them off, and they come back. Reduced motion: the wings, and the butterflies at rest. */
  const HUDIE_CARDS = { bt23: ['BT23-101 P2'] };
  let hudie = null;
  function hudieStop() {
    if (!hudie) return;
    const o = hudie; hudie = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.off) o.off();
    o.els.forEach(e => e.classList.add('is-off'));
    setTimeout(() => o.els.forEach(e => e.remove()), 520);
  }
  function hudieFor(peek, card, code, set, delay) {
    hudieStop();
    if (!card || !(set ? HUDIE_CARDS[set] || [] : Object.values(HUDIE_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), R = Math.random, TAU = Math.PI * 2, span = (a, b) => a + R() * (b - a), lin = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a))), soft = k => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;
    const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return [c, c.getContext('2d')]; };
    const LIFT = 1050, RUN = 3300, HOME = LIFT + RUN, VEIN = 900, DONE = HOME + 500, BLUE = ['#3b95e4', '#74c3f5', '#2a6fce', '#a5dcfa'], pace = k => mix(k, soft(k), .55);
    // one side of a small butterfly (head up, the body on the left edge), 100 units a wing
    const U = 2, [wing, wx] = cv(112 * U, 190 * U); {
      const x = wx; x.setTransform(U, 0, 0, U, 4 * U, 92 * U); x.lineJoin = x.lineCap = 'round';
      const hind = new Path2D('M2 -2 C24 -16 58 -14 72 4 C82 18 74 38 60 48 C54 56 57 70 50 84 C47 89 42 86 42 78 C41 64 34 54 24 48 C12 40 4 22 2 8 Z'), fore = new Path2D('M2 -10 C18 -46 56 -80 92 -86 C101 -87 103 -80 99 -70 C92 -52 88 -38 78 -22 C68 -8 40 2 2 4 Z');
      for (const [q, veins] of [[hind, [[70, 6], [72, 24], [62, 42], [48, 80], [30, 50]]], [fore, [[96, -78], [93, -56], [86, -36], [74, -17], [46, -3]]]]) {
        const g = x.createRadialGradient(4, -2, 4, 4, -2, q === fore ? 128 : 92); g.addColorStop(0, '#eefcff'); g.addColorStop(.28, '#9fe0fb'); g.addColorStop(.62, '#4aa7ee'); g.addColorStop(.86, '#2569cf'); g.addColorStop(1, '#17398f'); x.fillStyle = g; x.fill(q);
        x.save(); x.clip(q); x.strokeStyle = 'rgb(19 49 132 / .5)'; x.lineWidth = 9; x.stroke(q); x.strokeStyle = 'rgb(18 50 130 / .62)'; x.lineWidth = 1.5; for (const [X, Y] of veins) { x.beginPath(); x.moveTo(4, -2); x.quadraticCurveTo(X * .5, Y * .5 - 7, X, Y); x.stroke(); }
        x.fillStyle = 'rgb(235 250 255 / .92)'; for (let i = 0; i < veins.length - 1; i++) { const X = (veins[i][0] + veins[i + 1][0]) / 2 * .93, Y = (veins[i][1] + veins[i + 1][1]) / 2 * .93; x.beginPath(); x.arc(X, Y, 2.5, 0, TAU); x.fill(); } x.strokeStyle = 'rgb(255 255 255 / .5)'; x.lineWidth = 5; x.beginPath(); x.moveTo(10, -8); x.quadraticCurveTo(34, q === fore ? -40 : 4, q === fore ? 66 : 50, q === fore ? -60 : 16); x.stroke(); x.restore();
        x.strokeStyle = '#142f7c'; x.lineWidth = 1.6; x.stroke(q);
      }
    }
    const o = hudie = { peek, t: 0, raf: 0, els: [], off: null };
    o.t = setTimeout(() => {
      if (hudie !== o || peek.hidden) return;
      const make = cls => { const e = document.createElement('div'); e.className = `fx-hudie ${cls}`; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<div class="fx-hudie-view"><canvas></canvas></div>'; peek.append(e); o.els.push(e); return e.querySelector('canvas'); };
      const cb = make('fx-hudie-back'), cf = make('fx-hudie-front'), b = cb.getContext('2d'), f = cf.getContext('2d');
      let W, H, D, C, I, S, mid, under, z, way, strokes, pearls, gold, blue, plate, perches, shut, w0 = 0, flock = [], dust = [], lit = -1e9;
      const size = () => Math.max(.72, Math.min(1.05, z));
      const measure = pts => { const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { pts, at, len: at[at.length - 1] }; };
      const spot = (l, s) => { let a = 1, c = l.at.length - 1; while (a < c) { const m = (a + c) >> 1; if (l.at[m] < s) a = m + 1; else c = m; } const k = lin(s, l.at[a - 1], l.at[a] || 1), p = l.pts[a - 1], q = l.pts[a]; return [mix(p[0], q[0], k), mix(p[1], q[1], k)]; };
      const bez = (...P) => { const r = []; for (let i = 0; i + 3 < P.length; i += 3) for (let j = i ? 1 : 0; j <= 26; j++) { const t = j / 26, u = 1 - t, c = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t]; r.push([0, 1].map(n => c.reduce((s, w, m) => s + w * P[i + m][n], 0))); } return r; };
      const trail = pts => { const q = new Path2D(); pts.forEach((p, i) => q[i ? 'lineTo' : 'moveTo'](p[0], p[1])); return q; };
      const fit = () => {
        const pt = getComputedStyle(peek).paddingTop; W = peek.clientWidth; H = peek.clientHeight; D = Math.min(devicePixelRatio || 1, 1.5); w0 = W;
        for (const e of o.els) { e.style.height = '0'; e.firstElementChild.style.top = `-${pt}`; }
        const full = Math.max(H, peek.scrollHeight); for (const e of o.els) e.style.height = `${full}px`;
        for (const c of [cb, cf]) { c.width = Math.round(W * D); c.height = Math.round(H * D); }
        C = restBox(fig, peek); I = info ? restBox(info, peek) : { l: C.l, r: C.r, t: C.b + 64, b: C.b + 64 }; under = I.l < C.r;
        const cw = C.r - C.l, ch = C.b - C.t, mx = (C.l + C.r) / 2, my = (C.t + C.b) / 2, p0 = peek.getBoundingClientRect(), k = peek.querySelector('.peek-close, .cp-close')?.getBoundingClientRect(); z = ch / 586; mid = [mx, C.t + ch * .46];
        shut = k && k.width ? [k.left - p0.left + k.width / 2, k.top - p0.top + k.height / 2 + peek.scrollTop] : null;
        S = [C.l + cw * .632, C.t + ch * .324];
        // the great wings: the upper pair passes over the facts and the lower one under them, with the notch between at the card's side
        const gap = under ? W - C.r : I.l - C.r, top = Math.max(16, Math.min(C.t - 16, 92 * z)), bot = Math.max(14, Math.min((under ? I.t : full) - C.b - 14, 92 * z)), above = !under && I.t > C.t + ch * .06, below = !under && I.b < C.b - ch * .06;
        const side = s => {
          const E = s > 0 ? C.r : C.l, far = Math.max(8, s > 0 ? W - C.r - 14 : C.l - 14), eT = Math.min(172 * z, s > 0 && !above ? (under ? far : gap - 16) : far), eB = Math.min(138 * z, s > 0 && !below ? (under ? far : gap - 16) : far), nt = Math.min(24 * z, eT * .7), yT = above ? Math.min(C.t + ch * .1, I.t - 40) : C.t + ch * .1, yB = below ? Math.max(C.b - ch * .1, I.b + 40) : C.b - ch * .1, P = (dx, y) => [E + s * dx, y], Q = (dx, y) => [mx + s * cw * dx, y];
          const fore = bez(Q(.13, C.t + 10), Q(.16, C.t - top * .3), Q(.22, C.t - top * .58), Q(.3, C.t - top * .74), Q(.42, C.t - top * .95), P(eT * .55, C.t - top * 1.02), P(eT * .93, C.t - top), P(eT * 1.04, C.t - top * .98), P(eT * 1.02, C.t - top * .72), P(eT * .95, C.t - top * .4), P(eT * .84, yT), P(nt * 1.1, yT + 4), P(nt, C.t + ch * .43), P(nt * .98, C.t + ch * .462), P(nt * .55, C.t + ch * .474), P(-6, C.t + ch * .478));
          const hind = bez(P(-6, C.t + ch * .48), P(nt * .55, C.t + ch * .484), P(nt * .98, C.t + ch * .496), P(nt, C.t + ch * .53), P(nt * 1.05, yB - 6), P(eB * .82, yB - 8), P(eB * .97, C.b - ch * .012), P(eB * 1.06, C.b + bot * .42), P(eB * .5, C.b + bot * .62), P(-cw * .02, C.b + bot * .6), P(-cw * .07, C.b + bot * .66), P(-cw * .075, C.b + bot * 1.04), P(-cw * .13, C.b + bot * .98), P(-cw * .18, C.b + bot * .86), P(-cw * .15, C.b + bot * .5), P(-cw * .24, C.b + bot * .3), Q(.17, C.b + bot * .16), Q(.14, C.b + bot * .02), Q(.12, C.b - 10));
          // small scallops along the outer edges
          const scallop = (pts, a, c, n) => pts.map((p, i) => { const u = (i / (pts.length - 1) - a) / (c - a); if (u <= 0 || u >= 1) return p; const X = mid[0] - p[0], Y = mid[1] - p[1], d = Math.hypot(X, Y), k = 8 * z * Math.min(1, eT / 60) * (1 - Math.abs(Math.sin(u * n * Math.PI))) * Math.min(1, u * 6, (1 - u) * 6); return [p[0] + X / d * k, p[1] + Y / d * k]; });
          return { s, fore: scallop(fore, .47, .78, 5), hind: scallop(hind, .3, .63, 4) };
        };
        const r = side(1), l = side(-1), whole = [r.fore, r.hind, [...l.hind].reverse(), [...l.fore].reverse()]; way = measure(whole.flat()); let sum = 0; strokes = []; pearls = [];
        const when = s => LIFT + RUN * (() => { let a = 0, c = 1; for (let i = 0; i < 18; i++) { const m = (a + c) / 2; if (pace(m) * way.len < s) a = m; else c = m; } return a; })();
        whole.forEach((pts, n) => {
          const m = measure(pts), base = way.at[whole.slice(0, n).reduce((a, p) => a + p.length, 0)], s = n < 2 ? 1 : -1, isFore = n === 0 || n === 3, root = [mx + s * cw * .03, C.t + ch * (isFore ? .42 : .5)]; strokes.push({ q: trail(pts), len: m.len, from: base, edge: true, w: 2 });
          // veins from the edge to the body, each forking once near the edge; a pearl between every two
          const ks = isFore ? [.33, .43, .52, .6, .68, .76, .85] : [.1, .2, .29, .37, .46, .58, .74]; let before = null; for (const k0 of ks) { const kk = n < 2 ? k0 : 1 - k0, p = spot(m, kk * m.len), dx = root[0] - p[0], dy = root[1] - p[1], bend = (isFore ? -1 : 1) * s * .07, cx = p[0] + dx * .45 - dy * bend, cy = p[1] + dy * .45 + dx * bend, v = bez(p, [mix(p[0], cx, .67), mix(p[1], cy, .67)], [mix(root[0], cx, .67), mix(root[1], cy, .67)], root), at = when(base + kk * m.len), vm = measure(v); strokes.push({ q: trail(v), len: vm.len, at, w: 1.15 });
            const fork = spot(vm, Math.min(vm.len * .3, 62 * z)), e2 = spot(m, (kk + (n < 2 ? .03 : -.03)) * m.len), fv = bez(e2, [mix(e2[0], fork[0], .3), mix(e2[1], fork[1], .3)], [mix(e2[0], fork[0], .75), mix(e2[1], fork[1], .75)], fork); strokes.push({ q: trail(fv), len: measure(fv).len, at: at + 120, w: .9 });
            if (before !== null) { const c = spot(m, (before + kk) / 2 * m.len), X = root[0] - c[0], Y = root[1] - c[1], d = Math.hypot(X, Y), a = 13 * Math.max(.7, z); pearls.push({ x: c[0] + X / d * a, y: c[1] + Y / d * a, r: 2.6 * Math.max(.75, z), at: at + 160 }); } before = kk; }
          const inner = []; for (let i = 0; i <= 60; i++) { const u = (isFore ? mix(.4, .94, i / 60) : mix(.12, .62, i / 60)), p = spot(m, (n < 2 ? u : 1 - u) * m.len), X = root[0] - p[0], Y = root[1] - p[1], d = Math.hypot(X, Y), a = 25 * Math.max(.7, z) * Math.min(1, Math.sin(Math.PI * i / 60) * 2.2); inner.push([p[0] + X / d * a, p[1] + Y / d * a]); } strokes.push({ q: trail(inner), len: measure(inner).len, at: when(base + (isFore ? .6 : .4) * m.len), w: .95 });
        });
        // gold and blue, drawn once each for the time after
        const x0 = Math.max(0, C.l - 182 * z), x1 = Math.min(W, C.r + 182 * z), y1 = C.b + bot + 8; plate = [x0, 0, x1 - x0, y1]; let x; [gold, x] = cv((x1 - x0) * D, y1 * D); x.setTransform(D, 0, 0, D, -x0 * D, 0); inGold(x); for (const s of strokes) line(x, s, 1); for (const p of pearls) pearl(x, p, 1);
        [blue, x] = cv((x1 - x0) * D, y1 * D); x.setTransform(D, 0, 0, D, -x0 * D, 0); for (const w of [r, l]) for (const pts of [w.hind, w.fore]) { const q = trail([...pts, [mid[0], mid[1] + (pts === w.hind ? 40 : 0) * z]]); q.closePath(); const far = Math.max(...pts.map(p => Math.hypot(p[0] - mid[0], p[1] - mid[1]))), g = x.createRadialGradient(...mid, ch * .25, ...mid, far); g.addColorStop(0, '#d2f3ff'); g.addColorStop(.42, '#7fd0fb'); g.addColorStop(.76, '#3796ec'); g.addColorStop(1, '#1f5cc9'); x.save(); x.clip(q); x.globalAlpha = .9; x.fillStyle = g; x.fillRect(x0, 0, x1 - x0, y1); x.lineCap = 'round'; for (let i = 0; i < 70; i++) { const e = pts[R() * pts.length | 0], k = span(.45, .8), to = span(.9, 1.02); x.globalAlpha = span(.08, .3); x.strokeStyle = R() < .6 ? '#f2fcff' : '#2f6fd0'; x.lineWidth = span(.6, 3.2); x.beginPath(); x.moveTo(mix(mid[0], e[0], k), mix(mid[1], e[1], k)); x.lineTo(mix(mid[0], e[0], to), mix(mid[1], e[1], to)); x.stroke(); } const rim = trail(pts); x.strokeStyle = '#17489f'; for (const n of [46, 32, 19]) { x.globalAlpha = .14; x.lineWidth = n * Math.max(.5, z); x.stroke(rim); } x.restore(); }
        // where a butterfly may sit: on the card's edge, head outwards
        perches = [[C.r - cw * .07, C.t + 1, -1.2], [C.l + cw * .24, C.t + 1, -1.85], [C.l + 1, C.t + ch * .36, -2.6], [C.l + 1, C.t + ch * .78, 2.75], [C.r - 1, C.t + ch * .62, -.35], [C.l + cw * .66, C.b - 1, 1.2], [C.l + cw * .17, C.b - 1, 1.9]].map(([x, y, a]) => ({ x, y, a, by: null })).filter(p => !shut || Math.hypot(p.x - shut[0], p.y - shut[1]) > 46);
      };
      const inGold = x => { const g = x.createLinearGradient(C.l - 150 * z, C.t - 80, C.r + 150 * z, C.b + 80); ['#8e7129', '#c4a24c', '#a08235', '#d8bd70', '#94772e', '#bf9d48', '#8e7129'].forEach((c, i) => g.addColorStop(i / 6, c)); x.strokeStyle = x.fillStyle = g; x.lineCap = x.lineJoin = 'round'; };
      const line = (x, s, k) => { if (k <= 0) return; x.lineWidth = s.w * Math.max(.8, Math.min(1.15, z)); if (k < 1) x.setLineDash([s.len * k, s.len * 2 + 9]); x.stroke(s.q); x.setLineDash([]); };
      const pearl = (x, p, k) => { if (k <= 0) return; x.lineWidth = 1; x.beginPath(); x.arc(p.x, p.y, p.r * k, 0, TAU); x.stroke(); };
      const fly = (x, y, s, a, open, alpha) => {
        f.save(); f.translate(x, y); f.rotate(a + Math.PI / 2); f.globalAlpha = alpha; const k = s / 100; for (const n of [-1, 1]) { const w = Math.max(.07, open) * (n < 0 ? 1 : .94); f.save(); f.transform(n * w, -(1 - open) * .3, 0, 1, n * 1.6 * k, 0); f.drawImage(wing, -4 * k, -92 * k, 112 * k, 190 * k); f.restore(); }
        f.fillStyle = '#1b2348'; f.beginPath(); f.ellipse(0, -6 * k, 4.6 * k, 13 * k, 0, 0, TAU); f.fill(); f.beginPath(); f.ellipse(0, 20 * k, 3.4 * k, 22 * k, 0, 0, TAU); f.fill(); f.beginPath(); f.arc(0, -22 * k, 4.4 * k, 0, TAU); f.fill(); f.strokeStyle = '#1b2348'; f.lineWidth = Math.max(.6, 1.5 * k); for (const n of [-1, 1]) { f.beginPath(); f.moveTo(n * 1.5 * k, -25 * k); f.quadraticCurveTo(n * 7 * k, -42 * k, n * 17 * k, -52 * k); f.stroke(); } f.restore();
      };
      const shed = (x, y, n, v) => { for (let i = 0; i < n && dust.length < 190; i++) { const a = R() * TAU; dust.push({ x: x + span(-7, 7), y: y + span(-7, 7), vx: Math.cos(a) * v * R(), vy: Math.sin(a) * v * R(), r: span(.7, 2.1), c: R() < .18 ? '#c7a548' : BLUE[R() * 4 | 0], t: 0, d: span(.8, 1.9), ph: R() * TAU }); } };
      const free = () => { const l = perches.filter(p => !p.by); return l[R() * l.length | 0]; };
      const roam = q => { for (let i = 0; i < 30; i++) { const a = R() * TAU, cw = C.r - C.l, ch = C.b - C.t, e = Math.min(cw / 2 / Math.abs(Math.cos(a) || 1e-6), ch / 2 / Math.abs(Math.sin(a) || 1e-6)) + span(26, 90) * Math.max(.6, z), x = (C.l + C.r) / 2 + Math.cos(a) * e, y = (C.t + C.b) / 2 + Math.sin(a) * e; if (x < 18 || x > (under ? W - 18 : I.l - 14 - q.s) || y < 18 || y > (under ? I.t - 22 : C.b + 80) || (shut && Math.hypot(x - shut[0], y - shut[1]) < 52)) continue; q.tx = x; q.ty = y; return; } q.tx = C.l; q.ty = C.t; };
      const join = (x, y, s, seat) => { const q = { x, y, vx: 0, vy: 0, s, a: -Math.PI / 2, ph: R() * TAU, rate: span(6.2, 8), hops: 1 + (R() * 2 | 0), perch: null, sit: 0, grow: 0, w: R() * TAU }; if (seat) { q.perch = seat; seat.by = q; q.x = seat.x; q.y = seat.y; q.a = seat.a; q.sit = 1e9; q.grow = 1; } else roam(q); flock.push(q); return q; };
      const move = (q, dt, t) => {
        q.grow = Math.min(1, q.grow + dt * 2.2); if (q.sit > 0) { q.sit -= dt; const d = ((q.perch.a - q.a + Math.PI * 3) % TAU) - Math.PI; q.a += d * Math.min(1, dt * 5); q.open = .6 + .34 * Math.sin(t * 1.25 + q.w); if (q.sit <= 0) { q.perch.by = null; q.perch = null; q.hops = 1 + (R() * 3 | 0); q.vy -= 60; roam(q); } return; }
        let dx = q.tx - q.x, dy = q.ty - q.y, d = Math.hypot(dx, dy) || 1; if (d < (q.perch ? 7 : 26)) { if (q.perch) { q.x = q.tx; q.y = q.ty; q.vx = q.vy = 0; q.sit = span(4, 9); return; } if (--q.hops <= 0 && (q.perch = free())) { q.perch.by = q; q.tx = q.perch.x; q.ty = q.perch.y; } else roam(q); return; }
        const v = Math.min(q.rush > 0 ? 250 : 118, 26 + d * 1.7) * Math.max(.75, z), n = q.perch ? Math.min(1, d / 90) : 1, side = Math.sin(t * 2.3 + q.w) * 62 * n, gain = Math.min(1, dt * (q.perch && d < 60 ? 7 : 3.2)); q.rush = Math.max(0, (q.rush || 0) - dt); q.vx += (dx / d * v - dy / d * side - q.vx) * gain; q.vy += (dy / d * v + dx / d * side - q.vy) * gain; q.x += q.vx * dt; q.y += q.vy * dt; if (!under) q.x = Math.min(q.x, I.l - 10 - q.s); else q.y = Math.min(q.y, I.t - 8 - q.s); q.x = Math.max(6, q.x);
        const h = Math.atan2(q.vy, q.vx), e = ((h - q.a + Math.PI * 3) % TAU) - Math.PI; q.a += e * Math.min(1, dt * 4.5); q.ph += dt * TAU * q.rate * (q.rush > 0 ? 1.35 : 1) * (Math.sin(t * .9 + q.w) > .72 ? .25 : 1); q.open = .3 + .7 * (.5 + .5 * Math.cos(q.ph)); if (R() < dt * 5) shed(q.x, q.y, 1, 8);
      };
      let lead = null; // the first butterfly on its way round, then one of the flock
      const paint = (t, dt, age) => {
        const sy = peek.scrollTop; for (const c of [b, f]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.setTransform(D, 0, 0, D, 0, -sy * D); }
        const breath = .5 + .5 * Math.sin(t * .95), settled = soft(lin(age, HOME + 1300, HOME + 3000)), squeeze = 1 - settled * .022 * breath, rest = plate, back = (pic, a) => { b.globalAlpha = a; b.save(); b.translate(mid[0], 0); b.scale(squeeze, 1); b.translate(-mid[0], 0); b.drawImage(pic, ...rest); b.restore(); };
        // blue runs out from the middle, then settles; a toss brings it up again for a moment
        const g = lin(age, HOME - 150, HOME + 1150); if (g > 0) { const wake = Math.exp(-(((age - lit - 260) / 420) ** 2)), a = mix(.66, .33 + .07 * breath, settled) + .26 * wake; if (g >= 1) back(blue, a); else { const far = Math.hypot(rest[2], rest[3]) * .6, e = 1 - (1 - g) ** 1.7, q = b.createRadialGradient(...mid, 0, ...mid, far * 1.3); q.addColorStop(Math.max(0, e - .34), '#000'); q.addColorStop(Math.min(1, e + .001), 'rgb(0 0 0 / 0)'); back(blue, a); b.globalCompositeOperation = 'destination-in'; b.globalAlpha = 1; b.fillStyle = q; b.fillRect(0, sy, W, H); b.globalCompositeOperation = 'source-over'; } }
        const done = age > DONE; if (done) back(gold, mix(1, .74, settled)); else if (age > LIFT) { inGold(b); b.globalAlpha = 1; const pen = pace(lin(age, LIFT, HOME)) * way.len; for (const s of strokes) line(b, s, s.edge ? lin(pen, s.from, s.from + s.len) : 1 - (1 - lin(age, s.at, s.at + VEIN)) ** 2.2); for (const p of pearls) pearl(b, p, 1 - (1 - lin(age, p.at, p.at + 420)) ** 3); }
        // dust off the wings
        dust = dust.filter(p => (p.t += dt) < p.d); for (const p of dust) { p.vx *= 1 - dt * 1.6; p.vy += dt * 13; p.x += (p.vx + Math.sin(t * 2 + p.ph) * 5) * dt; p.y += p.vy * dt; const k = p.t / p.d; f.globalAlpha = (1 - k) * (.6 + .4 * Math.sin(t * 9 + p.ph)) * .9; f.fillStyle = p.c; f.beginPath(); f.arc(p.x, p.y, p.r * (1 - k * .4), 0, TAU); f.fill(); }
        // the light over the hand
        const glow = soft(lin(age, 80, 520)) * (1 - soft(lin(age, LIFT, LIFT + 620))); if (glow > 0) { const r = 46 * size(), q = f.createRadialGradient(...S, 0, ...S, r); q.addColorStop(0, 'rgb(232 250 255 / .95)'); q.addColorStop(.3, 'rgb(128 205 250 / .6)'); q.addColorStop(1, 'rgb(80 160 235 / 0)'); f.globalAlpha = glow; f.fillStyle = q; f.beginPath(); f.arc(...S, r, 0, TAU); f.fill(); }
        if (lead) { const k = lin(age, 260, 900); if (k > 0) fly(lead.x, lead.y, lead.s * mix(.35, 1, 1 - (1 - k) ** 3), lead.a, lead.open, Math.min(1, k * 2)); }
        for (const q of flock) fly(q.x, q.y + (q.sit > 0 ? 0 : -q.open * 2.5), q.s * (1 - (1 - q.grow) ** 3), q.a, q.open ?? .7, Math.min(1, q.grow * 2));
        if (under) { b.globalCompositeOperation = 'destination-out'; b.globalAlpha = 1; const q = b.createLinearGradient(0, I.t - 22, 0, I.t - 4); q.addColorStop(0, 'rgb(0 0 0 / 0)'); q.addColorStop(1, '#000'); b.fillStyle = q; b.fillRect(0, I.t - 22, W, H * 3); b.globalCompositeOperation = 'source-over'; }
        if (shut && shut[1] - sy > -30) { const [x, y] = shut, q = b.createRadialGradient(x, y, 15, x, y, 32); q.addColorStop(0, 'rgb(0 0 0 / .95)'); q.addColorStop(1, 'rgb(0 0 0 / 0)'); b.globalCompositeOperation = 'destination-out'; b.globalAlpha = 1; b.fillStyle = q; b.fillRect(x - 32, y - 32, 64, 64); b.globalCompositeOperation = 'source-over'; }
      };
      const guide = (dt, age, t) => {
        if (age < LIFT) { const k = lin(age, 420, LIFT); lead.x = S[0]; lead.y = S[1] - 5 * Math.sin(k * Math.PI); lead.open = .18 + .8 * (.5 - .5 * Math.cos(k * TAU * 2)); return; }
        // it keeps just behind the end of the line it draws, with its own flutter
        const s = pace(lin(age, LIFT, HOME)) * way.len, p = spot(way, s), n = spot(way, Math.min(way.len, s + 12)), g = Math.min(1, dt * mix(5, 17, lin(age, LIFT, LIFT + 700))), ox = lead.x, oy = lead.y; lead.x += (p[0] - lead.x) * g; lead.y += (p[1] + Math.sin(t * 7) * 5 - lead.y) * g; const vx = lead.x - ox, vy = lead.y - oy; if (Math.hypot(vx, vy) > .2) { const e = ((Math.atan2(vy, vx) - lead.a + Math.PI * 3) % TAU) - Math.PI; lead.a += e * Math.min(1, dt * 8); } lead.ph += dt * TAU * 7.4; lead.open = .3 + .7 * (.5 + .5 * Math.cos(lead.ph)); if (R() < dt * 62) shed(lead.x, lead.y, 1 + (R() * 2 | 0), 20);
        if (age >= HOME) { const q = join(lead.x, lead.y, lead.s); Object.assign(q, { a: lead.a, ph: lead.ph, grow: 1, vx: vx / Math.max(dt, .008), vy: vy / Math.max(dt, .008), hops: 1 }); lead = null; }
      };
      fit(); lead = { x: S[0], y: S[1], s: 27 * size(), a: -1.15, open: .2, ph: 0 };
      requestAnimationFrame(() => { if (hudie === o) o.els.forEach(e => e.classList.add('is-on')); });
      const settle = () => { lead = null; flock = []; perches.slice(0, 3).forEach((p, i) => { const q = join(0, 0, [25, 17, 15][i] * size(), p); q.open = [.86, .55, .7][i]; }); }, still = () => paint(0, 0, 1e6), born = performance.now(); let rt = 0, last = 0, t = 0, age = 0, born2 = 0;
      if (reduce) { settle(); }
      const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (hudie === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { const n = flock.map(q => q.s); fit(); if (reduce) { settle(); still(); } else { flock = []; n.forEach(s => join(C.l, C.t, s)); } } }, 160); };
      const onToss = e => { if (reduce || e.target.closest('button, a') || age < DONE) return; lit = age; for (const q of flock) { if (q.perch) { q.perch.by = null; q.perch = null; } shed(q.x, q.y, 9, 60); const a = Math.atan2(q.y - (C.t + C.b) / 2, q.x - (C.l + C.r) / 2); q.sit = 0; q.vx = Math.cos(a) * 190; q.vy = Math.sin(a) * 150 - 90; q.rush = 1.5; q.hops = 2 + (R() * 2 | 0); roam(q); } };
      const onScroll = () => { if (reduce) still(); };
      fig.addEventListener('click', onToss); addEventListener('resize', onSize); peek.addEventListener('scroll', onScroll, { passive: true });
      o.off = () => { clearTimeout(rt); fig.removeEventListener('click', onToss); removeEventListener('resize', onSize); peek.removeEventListener('scroll', onScroll); };
      if (reduce) { still(); return; }
      const tick = now => {
        if (hudie !== o) return; o.raf = requestAnimationFrame(tick); const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; t += dt; age = now - born;
        if (lead) guide(dt, age, t); if (born2 < 3 && age > HOME + 500 + born2 * 420) { const p = pearls[R() * pearls.length | 0]; join(Math.min(p.x, under ? W - 12 : I.l - 24), p.y, [18, 15, 16.5][born2] * size()); shed(p.x, p.y, 6, 26); born2++; }
        for (const q of flock) move(q, dt, t); paint(t, dt, age);
      };
      o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- Feathers and the halo (Mastemon, Digimon BT23-102 P2): light and dark made one, with the things the print holds. White
     feathers come down from the upper left and black ones rise from the lower right, all edged in gold; the two flocks wind once
     round behind the card like the two halves of one sign, draw in, and where they met the gold halo of the print opens behind her
     head, dark on the left and white on the right, joined by the pink zigzag of her helmet, as the feathers scatter. Afterwards the
     halo stays, paler, turning slowly, and a feather of one kind and then the other rocks down. A toss throws up a handful.
     Reduced motion: the halo and a few feathers, still. */
  const MASTI_CARDS = { bt23: ['BT23-102 P2'] };
  let masti = null;
  function mastiStop() {
    if (!masti) return;
    const o = masti; masti = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.off) o.off();
    o.els.forEach(e => e.classList.add('is-off'));
    setTimeout(() => o.els.forEach(e => e.remove()), 520);
  }
  function mastiFor(peek, card, code, set, delay) {
    mastiStop();
    if (!card || !(set ? MASTI_CARDS[set] || [] : Object.values(MASTI_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), R = Math.random, TAU = Math.PI * 2, span = (a, b) => a + R() * (b - a), lin = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a))), soft = k => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;
    const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return [c, c.getContext('2d')]; };
    const WIND = 650, OPEN = 2650, HALO = 1150, DONE = OPEN + 1500;
    // a feather, 100 units long from quill to tip, drawn once a kind: the vane with its splits, the barbs, the down at its foot
    const FW = 132, FH = 250, feather = (dark, bend, wide) => {
      const [c, x] = cv(FW, FH), at = t => [FW / 2 + bend * Math.sin(t * 2.6) * 20 - bend * 8, 232 - 212 * t], side = (u, s) => { const t = .17 + .83 * u, p = at(Math.min(1, t + .09 * (1 - u))), w = wide * Math.sin(Math.PI * Math.min(1, u ** .6)) ** .72 * (s * bend > 0 ? 1.12 : .82); return [p[0] + s * w, p[1]]; };
      const cuts = [[span(.22, .3), span(.4, .62)], [span(.46, .58), span(.3, .55)], [span(.7, .8), span(.25, .45)]], edge = s => { const r = []; for (let i = 0; i <= 44; i++) { const u = i / 44, n = cuts.find((q, j) => Math.abs(q[0] - u) < .012 && (j % 2 ? 1 : -1) === s); r.push(side(u, s)); if (n) { const a = side(u, s), b = at(.17 + .83 * u); r.push([mix(a[0], b[0], n[1]), mix(a[1], b[1], n[1]) + 5]); } } return r; };
      const q = new Path2D(), L = edge(-1), M = edge(1).reverse(); q.moveTo(...at(.16)); for (const p of [...L, at(1), ...M]) q.lineTo(...p); q.closePath(); x.lineJoin = x.lineCap = 'round';
      for (let i = 0; i < 34; i++) { const a = span(0, TAU), p = at(.17), r = span(7, 15); x.globalAlpha = span(.35, .8); x.strokeStyle = dark ? ['#4a4459', '#6b6480', '#2d2938'][i % 3] : ['#c9cbe6', '#e7e8f6', '#a9add2'][i % 3]; x.lineWidth = span(.8, 1.7); x.beginPath(); x.moveTo(...p); x.quadraticCurveTo(p[0] + Math.cos(a) * r * .6 + span(-3, 3), p[1] + Math.sin(a) * r * .6, p[0] + Math.cos(a) * r, p[1] + Math.sin(a) * r); x.stroke(); } x.globalAlpha = 1;
      const g = x.createLinearGradient(FW / 2 - wide, 0, FW / 2 + wide, 40); (dark ? ['#4b4558', '#2a2634', '#1a1720', '#37323f'] : ['#ffffff', '#f4f5fb', '#dde1ee', '#ffffff']).forEach((k, i) => g.addColorStop(i / 3, k)); x.fillStyle = g; x.fill(q);
      x.save(); x.clip(q); for (const s of [-1, 1]) for (let i = 0; i < 64; i++) { const u = i / 63, a = at(.17 + .83 * u), e = side(u, s); x.globalAlpha = span(.16, .5); x.strokeStyle = dark ? (i % 3 ? '#0d0b12' : '#7d7596') : (i % 3 ? '#aab1ca' : '#ffffff'); x.lineWidth = span(.5, 1.3); x.beginPath(); x.moveTo(...a); x.quadraticCurveTo(mix(a[0], e[0], .55), a[1] - 2, e[0], e[1] - 3); x.stroke(); } x.restore();
      x.globalAlpha = 1; x.strokeStyle = dark ? '#b8933c' : '#c19a3f'; x.lineWidth = 1.7; x.stroke(q); x.strokeStyle = dark ? '#d9b860' : '#c9a550'; x.lineWidth = 2.4; x.beginPath(); for (let i = 0; i <= 24; i++) x[i ? 'lineTo' : 'moveTo'](...at(i / 24 * .97)); x.stroke(); x.strokeStyle = dark ? '#f2dc9b' : '#fff3cf'; x.lineWidth = .8; x.stroke();
      const [h, y] = cv(FW + 24, FH + 24); y.shadowColor = dark ? 'rgb(30 24 44 / .55)' : 'rgb(70 78 120 / .6)'; y.shadowBlur = 9; y.shadowOffsetX = 2000; y.drawImage(c, 12 - 2000, 12); return { c, h, dark };
    };
    const KINDS = [0, 1].map(d => [[1, 25], [-1, 21], [.6, 29]].map(([b, w]) => feather(!!d, b, w)));
    const o = masti = { peek, t: 0, raf: 0, els: [], off: null };
    o.t = setTimeout(() => {
      if (masti !== o || peek.hidden) return;
      const make = cls => { const e = document.createElement('div'); e.className = `fx-masti ${cls}`; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<div class="fx-masti-view"><canvas></canvas></div>'; peek.append(e); o.els.push(e); return e.querySelector('canvas'); };
      const cb = make('fx-masti-back'), cf = make('fx-masti-front'), b = cb.getContext('2d'), f = cf.getContext('2d');
      let W, H, D, C, I, under, z, mx, my, ring, disc, band, ticks, shut, w0 = 0, flock = [], loose = [], turn = 0, spin = 0, kick = -1e9;
      const size = () => Math.max(.66, Math.min(1.05, z));
      // how much of a feather may show here: it fades out before the facts
      const clear = (x, y) => { const dx = Math.max(I.l - x, 0, x - I.r), dy = Math.max(I.t - y, 0, y - I.b); return lin(Math.hypot(dx, under ? dy * 1.6 : dy), 30 * size(), 62 * size()); };
      const gold = (x, c) => { const g = x.createLinearGradient(-c, -c, c, c); ['#f7e6ad', '#cfa643', '#f1d98f', '#b58a2c', '#ecd07f', '#c69c3a', '#f7e6ad'].forEach((k, i) => g.addColorStop(i / 6, k)); return g; };
      const halo = () => {
        const r = ring.r, n = Math.ceil(r * 2 * D) + 4, pic = draw => { const [c, x] = cv(n, n); x.setTransform(D, 0, 0, D, n / 2, n / 2); x.lineJoin = 'round'; draw(x); return c; }, G = x => gold(x, r), arc = (x, a, c, d, e) => { x.beginPath(); x.arc(0, 0, r * c, a, d); if (e) { x.arc(0, 0, r * e, d, a, true); x.closePath(); } };
        ring.seam = []; for (let y = -.8, i = 0; y <= .81; y += .05, i++) ring.seam.push([(i % 2 ? 1 : -1) * r * (.013 + .007 * (i * 7 % 3)), y * r]);
        disc = pic(x => {
          for (const s of [-1, 1]) { x.save(); x.beginPath(); x.arc(0, 0, r * .8, 0, TAU); x.clip(); x.beginPath(); x.moveTo(s * r, -r); for (const p of [[0, -r], ...ring.seam, [0, r]]) x.lineTo(...p); x.lineTo(s * r, r); x.closePath(); const g = x.createRadialGradient(0, 0, r * .4, 0, 0, r * .8); (s < 0 ? ['#4a4555', '#393443', '#2a2631'] : ['#ffffff', '#ffffff', '#f4f2fa']).forEach((k, i) => g.addColorStop(i / 2, k)); x.fillStyle = g; x.fill(); x.clip();
            // the print's bars, filled gold in the dark, drawn in gold line in the light
            for (let i = 0; i < 9; i++) { const a = (s < 0 ? Math.PI / 2 : -Math.PI / 2) + (i + .5) / 9 * Math.PI, w = i % 2 ? .016 : .034; x.save(); x.rotate(a); x.beginPath(); x.rect(r * (i % 2 ? .6 : .52), -r * w, r * (i % 2 ? .17 : .25), r * w * 2); x.fillStyle = x.strokeStyle = s < 0 ? '#d5b050' : '#cda645'; x.lineWidth = 1.2; if (s < 0 || i % 2) x.fill(); else x.stroke(); x.restore(); }
            x.strokeStyle = s < 0 ? 'rgb(226 193 104 / .8)' : 'rgb(198 158 62 / .75)'; x.lineWidth = 1; for (const c of [.5, .79]) { x.beginPath(); x.arc(0, 0, r * c, 0, TAU); x.stroke(); } x.restore(); }
        });
        band = pic(x => { const N = 28; for (let i = 0; i < N; i++) { const a = i / N * TAU, long = i % 7 === 0, g = .02 + (i % 2) * .012; arc(x, a + g, long ? .995 : .955, a + TAU / N - g, i % 2 ? .885 : .865); x.fillStyle = G(x); x.globalAlpha = i % 2 ? .78 : 1; x.fill(); x.globalAlpha = .7; x.strokeStyle = '#9c7726'; x.lineWidth = .7; x.stroke(); } x.globalAlpha = 1; x.strokeStyle = '#c09636'; x.lineWidth = 1.1; arc(x, 0, .972, TAU); x.stroke(); });
        ticks = pic(x => { x.strokeStyle = '#b48b30'; x.lineWidth = 1.1; arc(x, 0, .845, TAU); x.stroke(); for (let i = 0; i < 120; i++) { x.save(); x.rotate(i / 120 * TAU); x.globalAlpha = i % 10 ? .6 : 1; x.lineWidth = i % 10 ? .9 : 2; x.beginPath(); x.moveTo(r * .815, 0); x.lineTo(r * (i % 10 ? .835 : .845), 0); x.stroke(); x.restore(); } });
      };
      const fit = () => {
        const pt = getComputedStyle(peek).paddingTop; W = peek.clientWidth; H = peek.clientHeight; D = Math.min(devicePixelRatio || 1, 1.5); w0 = W;
        for (const e of o.els) { e.style.height = '0'; e.firstElementChild.style.top = `-${pt}`; }
        const full = Math.max(H, peek.scrollHeight); for (const e of o.els) e.style.height = `${full}px`;
        for (const c of [cb, cf]) { c.width = Math.round(W * D); c.height = Math.round(H * D); }
        C = restBox(fig, peek); I = info ? restBox(info, peek) : { l: C.l, r: C.r, t: C.b + 64, b: C.b + 64 }; under = I.l < C.r;
        const ch = C.b - C.t, p0 = peek.getBoundingClientRect(), k = peek.querySelector('.peek-close, .cp-close')?.getBoundingClientRect(); z = ch / 586; mx = (C.l + C.r) / 2; my = (C.t + C.b) / 2;
        shut = k && k.width ? [k.left - p0.left + k.width / 2, k.top - p0.top + k.height / 2 + peek.scrollTop] : null;
        // the halo stands behind the head: as wide as the gap to the facts lets it, its top a little way above the card
        const r = Math.min((under ? W - 6 : I.l - 13) - mx, 300 * z); ring = { r, x: mx, y: Math.max(8, C.t - 98 * z) + r }; halo();
      };
      const orbit = (q, k) => { const a = q.a0 + TAU * 1.2 * k, draw = 1 - .34 * soft(lin(k, .72, 1)), rx = Math.min((under ? W - mx : I.l - mx) - 26 * size(), (C.r - C.l) / 2 + 78 * z) * q.far, ry = Math.min((C.b - C.t) / 2 + 70 * z, my - 10) * q.far; return [mx + Math.cos(a) * rx * draw, my + Math.sin(a) * ry * draw]; };
      const gather = () => { const n = under ? 15 : 24; flock = []; for (const d of [0, 1]) for (let i = 0; i < n; i++) { const u = i / n, p = d ? [span(C.r - 40, Math.min(W, C.r + 190)), (under ? I.t : H) + span(20, 160)] : [span(Math.max(-60, C.l - 220), C.l + 130), span(-170, -30)]; flock.push({ kind: KINDS[d][R() * 3 | 0], p, a0: (d ? 0 : Math.PI) - u * 2.5 + span(-.1, .1), far: span(.9, 1.1) * (1 - .1 * u), late: u * 420 + span(0, 160), s: span(70, 116) * size() * (1 - .25 * u), x: p[0], y: p[1], vx: 0, vy: 0, rot: span(0, TAU), roll: R() * TAU, vr: span(1.4, 3), ph: R() * TAU, al: 1, front: false, life: span(3.4, 5.4) }); } };
      const drop = (dark, seeded) => { const left = R() < .62, x = R() < (under ? .42 : .2) ? span(C.l + 20, C.r - 20) : left ? span(Math.max(8, C.l - 170 * z), C.l + 6) : under ? span(C.r - 6, W - 4) : span(C.r, Math.min(W - 60, C.r + 330 * z)), inside = x > C.l + 12 && x < C.r - 12; loose.push({ kind: KINDS[dark][R() * 3 | 0], s: span(58, 94) * size() * (inside ? .78 : 1), x, y: seeded ?? peek.scrollTop - 50, vx: 0, vy: 30, rot: span(-.6, .6) + (R() < .5 ? Math.PI : 0), roll: R() * TAU, vr: span(.5, 1.1), ph: R() * TAU, al: 1, age: 0, life: 60, front: inside, tilt: span(-.5, .5) }); };
      const drift = (q, dt) => { q.age = (q.age || 0) + dt; q.ph += dt * 1.9; const w = Math.cos(q.ph), slow = Math.exp(-dt * 1.7); q.vx = q.vx * slow + w * 62 * (1 - slow); q.vy = q.vy * slow + (30 + 26 * Math.abs(w)) * size() * (1 - slow); q.x += q.vx * dt; q.y += q.vy * dt; q.rot += (-Math.sin(q.ph) * .9 * 1.15) * dt + (q.spin || 0) * dt; if (q.spin) q.spin *= Math.exp(-dt * 1.4); q.roll += q.vr * dt * .7; };
      const show = (q, a) => { const al = a * clear(q.x, q.y); if (al <= .01) return; const x = q.front ? f : b, k = q.s / 212, w = Math.cos(q.roll), sx = (Math.abs(w) * .72 + .28) * (w < 0 ? -1 : 1); x.save(); x.translate(q.x, q.y); x.save(); x.translate(3 * k * 6, 5 * k * 6); x.rotate(q.rot); x.scale(sx * k, k); x.globalAlpha = al * (q.kind.dark ? .3 : .42); x.drawImage(q.kind.h, -FW / 2 - 12, -FH / 2 - 12); x.restore(); x.rotate(q.rot); x.scale(sx * k, k); x.globalAlpha = al; x.drawImage(q.kind.c, -FW / 2, -FH / 2); x.restore(); };
      const paint = (t, dt, age) => {
        const sy = peek.scrollTop; for (const c of [b, f]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.setTransform(D, 0, 0, D, 0, -sy * D); }
        // the halo: both halves run up from below and meet at the top
        const p = 1 - (1 - lin(age, OPEN - 200, OPEN + HALO)) ** 2.6; if (p > 0) {
          const set = soft(lin(age, OPEN + 2200, OPEN + 4600)), wake = Math.exp(-(((age - kick - 350) / 520) ** 2)), a = mix(1, .74, set) + .2 * wake * set, r = ring.r * mix(.9, 1, p), n = band.width / D * (r / ring.r), lay = (c, rot, al) => { b.save(); b.rotate(rot); b.globalAlpha = al; b.drawImage(c, -n / 2, -n / 2, n, n); b.restore(); };
          b.save(); b.translate(ring.x, ring.y); if (p < 1) { b.beginPath(); b.moveTo(0, 0); b.arc(0, 0, ring.r + 4, Math.PI / 2 - Math.PI * p, Math.PI / 2 + Math.PI * p); b.closePath(); b.clip(); }
          lay(disc, 0, a * mix(.82, .62, set)); lay(ticks, -turn * .7, a); lay(band, turn, a);
          // a light passing round the gold
          const g = (age - OPEN) / 5200 % 1 * TAU - 2.2; if (age > OPEN + 300) { b.lineCap = 'butt'; for (const [w, v] of [[.5, .18], [.3, .26], [.14, .4]]) { b.globalAlpha = v * a; b.strokeStyle = '#fffbe6'; b.lineWidth = r * .085; b.beginPath(); b.arc(0, 0, r * .912, g - w / 2, g + w / 2); b.stroke(); } }
          // the seam, pink as the crack in her helmet, lit as the halves meet
          const j = lin(age, OPEN + 620, OPEN + 1100); if (j > 0) { const k = r / ring.r, lit = Math.exp(-(((age - OPEN - 1120) / 300) ** 2)) + .5 * wake; b.lineJoin = 'miter'; b.beginPath(); ring.seam.forEach((q, i) => b[i ? 'lineTo' : 'moveTo'](q[0] * k, q[1] * k)); b.globalAlpha = j * a; b.strokeStyle = '#fff'; b.lineWidth = 4.4; b.stroke(); b.strokeStyle = '#ea8fa8'; b.lineWidth = 2; b.stroke(); if (lit > .02) { b.globalAlpha = Math.min(1, lit); b.strokeStyle = '#ffd7e1'; b.lineWidth = 5; b.stroke(); b.strokeStyle = '#fff'; b.lineWidth = 2; b.stroke(); } }
          b.restore();
        }
        for (const q of flock) show(q, q.al); for (const q of loose) show(q, q.al);
        b.globalCompositeOperation = f.globalCompositeOperation = 'destination-out'; b.globalAlpha = f.globalAlpha = 1; if (shut && shut[1] - sy > -30) for (const c of [b, f]) { const [x, y] = shut, g = c.createRadialGradient(x, y, 15, x, y, 32); g.addColorStop(0, 'rgb(0 0 0 / .95)'); g.addColorStop(1, 'rgb(0 0 0 / 0)'); c.fillStyle = g; c.fillRect(x - 32, y - 32, 64, 64); }
        if (under) { const g = b.createLinearGradient(0, I.t - 22, 0, I.t - 4); g.addColorStop(0, 'rgb(0 0 0 / 0)'); g.addColorStop(1, '#000'); b.fillStyle = g; b.fillRect(0, I.t - 22, W, H * 3); } b.globalCompositeOperation = f.globalCompositeOperation = 'source-over';
      };
      const step = (dt, age) => {
        turn += dt * (.05 + spin); spin *= Math.exp(-dt * 1.5);
        for (const q of flock) {
          if (age < OPEN) { // on the way in, then winding round
            const k = soft(lin(age, q.late, WIND + q.late + 900)), w = lin(age, WIND, OPEN), [X, Y] = orbit(q, w * w * (1.6 - .6 * w)), fx = q.p[0] + Math.sin(age / 520 + q.ph) * 26 + (q.kind.dark ? -1 : 1) * age * .05, fy = q.p[1] + (q.kind.dark ? -1 : 1) * age * .1, x = mix(fx, X, k), y = mix(fy, Y, k), d = Math.max(dt, .004); const vx = (x - q.x) / d, vy = (y - q.y) / d; q.vx = mix(q.vx, vx, .4); q.vy = mix(q.vy, vy, .4); q.x = x; q.y = y;
            const h = Math.atan2(q.vy, q.vx) + Math.PI / 2 + Math.sin(age / 300 + q.ph) * .3, e = ((h - q.rot + Math.PI * 5) % TAU + TAU) % TAU - Math.PI; q.rot += e * Math.min(1, dt * 5); q.roll += q.vr * dt;
          } else { if (!q.out) { q.out = true; q.front = under && R() < .55; const a = Math.atan2(q.y - my, q.x - mx) + span(-.35, .35), v = span(230, 560) * size() * (under ? .8 : 1); q.vx = Math.cos(a) * v + q.vx * .12; q.vy = Math.sin(a) * v + q.vy * .12 - 60; q.spin = span(-3, 3); q.age = 0; } drift(q, dt); q.al = 1 - soft(lin(q.age, q.life - 1.4, q.life)); }
        }
        if (age > OPEN) flock = flock.filter(q => q.age < q.life); for (const q of loose) { drift(q, dt); q.al = Math.min(1, q.age * 1.6) * (1 - soft(lin(q.age, q.life - 1.4, q.life))); } loose = loose.filter(q => q.age < q.life && q.y < (under ? I.t + 40 : Math.max(H + peek.scrollTop, C.b) + 70));
      };
      fit(); gather();
      requestAnimationFrame(() => { if (masti === o) o.els.forEach(e => e.classList.add('is-on')); });
      const still = () => paint(0, 0, 1e6), pose = () => { loose = []; flock = []; const ch = C.b - C.t; [[-.28, .1, 0, .5], [-.17, .42, 1, -.4], [-.3, .74, 0, 2.6], [.1, -.1, 1, 1.2], [.82, 1.08, 0, -1], [.36, 1.1, 1, .7], [1.12, -.06, 0, -.6]].forEach(([u, v, d, rot], i) => loose.push({ kind: KINDS[d][i % 3], s: (66 + i % 3 * 12) * size(), x: C.l + (C.r - C.l) * u, y: C.t + ch * v, rot, roll: .4, al: 1 })); }, born = performance.now(); let rt = 0, last = 0, t = 0, age = 0, next = DONE + 700, dark = 0;
      const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (masti === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { fit(); if (reduce) { pose(); still(); } else if (age < OPEN) gather(); } }, 160); };
      const onToss = e => { if (reduce || e.target.closest('button, a') || age < DONE || age - kick < 900) return; kick = age; spin = 1.5; const n = under ? 12 : 20; for (let i = 0; i < n; i++) { const a = span(0, TAU), v = span(260, 620) * size() * (under ? .9 : 1), c = Math.cos(a), s = Math.sin(a), d = Math.min((C.r - C.l) / 2 / Math.abs(c || 1e-6), (C.b - C.t) / 2 / Math.abs(s || 1e-6)) * .86; loose.push({ kind: KINDS[i % 2][R() * 3 | 0], s: span(58, 104) * size(), x: mx + c * d, y: my + s * d, vx: c * v, vy: s * v - 80, rot: a + Math.PI / 2, roll: R() * TAU, vr: span(1, 2.4), ph: R() * TAU, al: 1, age: .6, life: span(3.6, 6), spin: span(-3, 3), front: under && R() < .5 }); } };
      const onScroll = () => { if (reduce) still(); };
      fig.addEventListener('click', onToss); addEventListener('resize', onSize); peek.addEventListener('scroll', onScroll, { passive: true });
      o.off = () => { clearTimeout(rt); fig.removeEventListener('click', onToss); removeEventListener('resize', onSize); peek.removeEventListener('scroll', onScroll); };
      if (reduce) { pose(); still(); return; }
      const tick = now => {
        if (masti !== o) return; o.raf = requestAnimationFrame(tick); const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; t += dt; age = now - born;
        if (age > OPEN && !o.hit) { o.hit = true; spin = 1.1; }
        if (age > next) { next = age + span(1100, 1900); if (loose.length < 9) drop(dark ^= 1); }
        step(dt, age); paint(t, dt, age);
      };
      o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- What the pink lenses see (Kuremi Kyoko, Digimon BT22-101 P2): the print hides Alphamon in gold line behind the detective.
     Her sunglasses catch the light, lift off the print and go round the card in one piece, a stop at a time. Behind the card a
     great figure comes up out of focus, Alphamon from the waist up, and only through the two lenses are its lines sharp: the
     face, the plates of the shoulders, the fist, the torn cape. Above the card the focus clicks and for a moment all of it is clear; then it goes soft again and stays so,
     the cape moving in a slow wind, while the glasses keep drifting past and show what they pass over. A toss sends them out for a
     quicker look. Reduced motion: the soft figure, and the glasses at rest on the shoulder. */
  const KYOKO_CARDS = { bt22: ['BT22-101 P2'] };
  // Alphamon from the waist up, drawn on a sheet of 1000 x 1000, from the back to the front: S a piece with its outline, which hides
  // what is behind it, L lines, T a tone; the second value is the width of the line or the strength of the tone
  const ALPHAMON = [
    ['S', 1.6, 'M503 112 L504 65 L509 60 L523 47 L531 42 L554 43 L561 51 L563 82 L560 112 Z'],
    ['L', .8, 'M541 42 L523 60 L522 98 M504 66 L522 64 M554 43 L553 56 M510 78 L521 78'],
    ['T', .4, 'M507 59 Q508 52 515 50 L527 49 L528 57 L509 59 Z M531 57 L531 50 L546 50 Q553 53 553 60 L553 88 L549 88 L549 62 Q547 55 541 55 Z'],
    ['S', 1.8, 'M768 140 L880 360 L879 385 L862 424 L820 398 L742 292 L736 255 L750 205 Z'],
    ['L', 1.1, 'M763 178 L872 374 M770 172 L880 362 M872 374 L862 424'],
    ['L', .9, 'M766 204 L740 255 M752 234 L778 272 L766 300 M806 275 L797 296 L812 320 L806 336 M826 340 L846 376'],
    ['S', 1, 'M742 284 L754 292 L753 306 L766 308 L768 324 L781 324 L783 340 L797 340 L799 357 L812 357 L814 373 L827 373 L830 396 L818 396 L744 300 Z'],
    ['S', 1.6, 'M638 130 L629 84 L645 72 L655 61 L687 40 Q697 35 706 38 L718 41 Q724 45 728 51 L740 72 L700 102 L650 124 Z'],
    ['L', .8, 'M638 86 L643 124 M629 84 L638 86 L658 74 M655 89 L660 116 M655 89 L672 78 M661 66 L702 40 M690 76 L728 51'],
    ['T', .4, 'M644 66 L657 61 L672 64 Q679 70 684 88 L720 71 L725 74 L682 95 Q676 76 668 70 L646 72 Z'],
    ['S', 1.5, 'M690 185 L716 196 L728 215 Q738 245 745 290 L748 308 L706 320 L650 268 Z'],
    ['L', .9, 'M696 222 Q714 230 722 252 L733 296 M700 238 Q712 252 714 270 L704 292 M720 198 L700 214 L735 240'],
    ['T', .42, 'M703 219 L718 211 L718 231 Z M721 213 L732 226 L722 233 Z M723 240 L733 236 L734 252 Z'],
    ['S', 1.7, 'M648 333 Q655 325 690 318 L704 326 L716 324 L736 318 L747 338 Q743 365 735 378 Q715 402 700 416 L682 432 L634 407 Q643 370 648 333 Z'],
    ['T', .3, 'M712 329 L738 320 L747 338 L741 345 L732 327 L720 337 Q712 350 714 362 Q706 395 682 430 L672 424 Q695 395 702 370 Q702 348 712 329 Z'],
    ['L', 1, 'M741 345 L732 327 L720 337 Q712 350 714 362 Q706 395 682 430 M712 329 Q702 348 702 370 Q695 395 672 424 M741 345 Q738 365 730 375 Q705 405 690 418'],
    ['L', .8, 'M650 336 L662 334 L702 343 M662 334 Q658 370 646 402 M700 366 Q680 395 664 420'],
    ['T', .5, 'M688 349 L702 353 L701 360 L686 355 Z M684 364 L700 369 L698 376 L681 371 Z'],
    ['S', 1.5, 'M625 266 L633 289 L662 288 L704 331 L716 330 L748 316 L750 302 L746 293 L711 306 L666 265 Z'],
    ['T', .28, 'M625 266 L633 289 L662 288 L704 331 L716 330 L748 316 L750 302 L746 293 L711 306 L666 265 Z'],
    ['L', .8, 'M632 269 L637 283 L663 282 L706 324 L748 309 M641 268 L643 274 L664 273 L709 314 L748 301'],
    ['S', 1.8, 'M592 438 Q590 425 602 415 Q612 402 630 403 Q668 410 684 432 Q694 450 691 462 Q686 474 680 478 Q676 494 655 491 L600 452 Z'],
    ['T', .3, 'M592 438 Q594 425 612 425 Q650 430 672 456 Q682 470 679 482 Q672 494 650 491 Q648 482 655 481 Q662 477 659 464 Q648 448 622 438 Q604 437 606 448 L600 452 Q592 446 592 438 Z'],
    ['L', 1.2, 'M592 438 Q594 425 612 425 Q650 430 672 456 Q682 470 679 482 M606 448 Q604 437 622 438 Q648 448 659 464 Q662 477 655 481'],
    ['L', .9, 'M601 420 Q612 408 628 410 Q662 418 682 442 Q688 455 688 466 M606 424 L615 411 L622 425 L639 415 L648 434 L667 432 L672 450 L685 449 L682 466'],
    ['S', 1.6, 'M600 452 L622 446 L646 466 L650 480 L640 505 Q632 520 615 522 Q598 520 582 505 L570 490 Q574 470 590 458 Z'],
    ['L', .9, 'M570 490 L590 478 L606 484 M582 505 L600 492 L616 500 M598 518 L612 508 L630 511 M580 474 L594 466'],
    ['S', 1.5, 'M595 470 L622 448 L643 466 L650 482 L634 509 L618 499 Z'],
    ['L', .8, 'M602 470 L621 453 L638 468 L644 482 L632 503 L620 494 Z'],
    ['T', .5, 'M606 475 L618 463 L624 468 L612 480 Z M617 485 L627 473 L632 476 L622 489 Z M625 493 L634 481 L639 483 L630 498 Z'],
    ['S', 1.5, 'M424 198 Q428 192 436 192 L460 180 L500 165 L560 175 L583 200 L586 262 L600 268 L598 280 Q580 282 570 300 L561 318 L573 345 L566 394 L532 394 L504 370 L459 388 L458 356 L476 345 L455 330 L450 290 L430 262 L427 240 Z'],
    ['L', 1, 'M460 188 Q478 165 500 162 Q520 165 530 183 L460 188 M530 183 Q546 181 575 197 M530 183 L524 203'],
    ['T', .34, 'M424 200 L436 193 L532 207 L584 198 L584 204 L533 216 L438 204 Z'],
    ['L', 1.2, 'M436 193 L532 207 L584 198 M438 204 L533 216 L584 204'],
    ['L', .85, 'M430 206 Q428 228 434 242 M458 206 L455 216 L451 220 L448 236 M464 207 L463 213 L471 222 L472 238 M479 209 L478 212 L471 215 M447 208 L441 212 L444 220 L446 236'],
    ['L', 1, 'M505 213 L504 217 L493 226 L493 247 L503 254 M518 215 L517 221 L505 231 L504 250 M524 216 L524 229 L511 237 L511 253 L545 268 M536 216 L536 229 L551 246 L552 256 M540 215 L541 222 L553 234 L572 233 L572 206 M553 236 L571 236 L571 250 L562 262 L552 252 Z M500 255 L545 270 L586 262'],
    ['S', 1.2, 'M551 255 L560 268 L549 283 L542 268 Z M572 257 L579 265 L568 284 L562 272 Z'],
    ['T', .45, 'M551 255 L549 283 L542 268 Z M572 257 L568 284 L562 272 Z'],
    ['L', 1, 'M494 320 L560 315 L561 333 L520 345 L490 350 L478 344 M505 320 L500 346 M520 319 L519 344 M538 318 L538 340 M550 317 L552 336'],
    ['S', 1, 'M531 291 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0 Z M526 316 a6 6 0 1 0 12 0 a6 6 0 1 0 -12 0 Z'],
    ['L', 1.3, 'M562 328 Q577 340 572 353 Q560 366 527 369 L533 394 L566 394 M562 337 Q567 346 556 353 Q545 360 530 364 M537 375 L545 388 L560 386'],
    ['S', 1.3, 'M484 271 Q496 260 512 269 Q523 287 512 304 Q500 314 490 306 Z'],
    ['L', .9, 'M484 271 Q495 275 497 286 Q495 295 486 298'],
    ['S', 1.9, 'M438 239 L445 236 L461 235 L494 248 L498 260 L483 270 L484 290 L494 303 L494 333 L478 345 L473 343 L459 318 L453 290 L455 283 L449 265 L440 253 Z'],
    ['L', 1, 'M444 243 L461 243 L486 253 L487 259 L475 267 L474 291 L481 301 L481 330 L474 335 L462 312 L460 288 L455 262 Z'],
    ['T', .32, 'M438 239 L445 236 L461 235 L494 248 L498 260 L483 270 L484 290 L494 303 L494 333 L478 345 L473 343 L459 318 L453 290 L455 283 L449 265 L440 253 Z M444 243 L461 243 L486 253 L487 259 L475 267 L474 291 L481 301 L481 330 L474 335 L462 312 L460 288 L455 262 Z'],
    ['S', 1.4, 'M458 357 L466 354 L505 368 L458 389 Z'],
    ['T', .5, 'M462 377 L467 357 L493 366 Z'],
    ['S', 1.5, 'M378 208 L400 212 L424 203 L427 260 L434 290 L420 300 L400 312 L376 300 L380 270 Z'],
    ['L', .9, 'M402 262 Q420 275 439 257 M408 284 L428 288 M404 296 L424 300'],
    ['T', .32, 'M402 217 L415 220 L414 255 L396 255 L385 292 L379 290 L380 268 L390 234 L401 236 Z'],
    ['L', 1.2, 'M415 220 L414 255 L396 255 L385 292 M402 217 L401 236 L390 234 L380 268 M408 221 L407 242 L392 241 L383 280'],
    ['S', 1.7, 'M380 283 Q362 300 358 330 L355 378 L380 388 L402 400 L436 332 L447 299 L438 298 L428 296 L400 310 Z'],
    ['T', .35, 'M380 284 Q362 298 359 322 L355 376 L362 376 L363 338 Q364 305 384 293 Z M441 299 L446 300 L443 325 L434 340 L429 338 Z'],
    ['L', .9, 'M362 376 L363 338 Q364 305 384 293 M374 314 L394 312 L378 382 M399 313 L381 384 M374 314 L364 376 M410 320 L386 386 M410 320 Q422 330 429 340 L402 396'],
    ['S', 1.8, 'M324 408 Q326 396 334 388 Q346 372 370 377 Q396 386 405 404 Q412 420 401 430 Q404 440 394 446 Q386 450 380 448 L331 427 Z'],
    ['T', .3, 'M331 427 Q322 414 324 406 Q330 392 352 392 Q386 398 400 425 Q404 440 394 446 Q386 450 380 448 L380 440 Q390 436 386 428 Q374 410 350 406 Q336 408 338 419 Z'],
    ['L', 1.2, 'M324 406 Q330 392 352 392 Q386 398 400 425 M338 419 Q336 408 350 406 Q374 410 386 428 Q390 436 380 440'],
    ['L', .9, 'M334 389 Q350 378 372 384 Q394 393 405 412 M334 392 L345 381 L354 392 L368 383 L378 400 L392 395 L398 416 L405 410'],
    ['S', 1.6, 'M338 418 Q350 414 362 422 L379 438 Q382 452 376 466 Q370 482 360 483 Q346 480 338 475 Q330 474 328 466 Q320 464 321 455 Q322 446 330 442 L331 428 Z'],
    ['L', .9, 'M330 442 Q342 436 357 452 Q356 460 350 463 M321 456 Q333 450 345 463 Q343 472 338 475 M345 463 Q356 458 364 470 Q363 478 360 483 M357 450 Q362 440 371 441 L377 454 M364 466 Q370 460 376 463 M344 424 L350 440'],
    ['S', 1.3, 'M556 172 L570 161 L600 166 L586 200 L552 187 Z'],
    ['L', .8, 'M567 166 L594 174 M563 184 L577 190'],
    ['S', 1.2, 'M486 152 L487 136 L499 125 L504 146 Z'],
    ['S', 1.4, 'M560 110 Q576 114 583 130 L595 166 L572 160 Z'],
    ['S', 1.2, 'M534 183 L543 156 L553 178 L552 185 Z'],
    ['L', .8, 'M543 158 L541 184 M521 169 L537 171 M522 174 L536 176'],
    ['S', 2, 'M500 129 L498 114 Q502 106 510 106 L516 97 Q528 90 545 95 L560 101 L561 110 Q575 115 579 128 Q582 140 574 149 L555 167 L545 156 L537 168 L519 170 L511 164 L508 150 L501 142 Z'],
    ['S', 1.5, 'M511 98 L535 57 L540 52 L539 60 L523 95 Z'],
    ['L', .7, 'M517 95 L538 57'],
    ['S', 1.7, 'M538 99 L557 87 L602 60 L606 62 L603 69 L562 102 Q550 104 538 99 Z'],
    ['L', .8, 'M546 99 L603 65'],
    ['S', 1.3, 'M500 129 L498 114 Q502 106 510 106 Q518 108 524 113 L516 122 Z'],
    ['T', .55, 'M501 121 Q499 112 506 108 Q513 107 518 111 Z'],
    ['L', 1.3, 'M516 122 L534 120 L552 118 L561 110 M552 118 L541 129 L533 139 Q520 142 510 141 L501 137'],
    ['T', .6, 'M514 135 L529 131 Q526 139 519 140 Z'],
    ['L', .9, 'M514 135 L529 131 Q526 139 519 140 Z M541 129 Q556 124 563 114 M546 138 Q552 150 562 152 M533 139 Q536 148 545 156 M553 101 L552 118'],
    ['T', .45, 'M562 133 L566 131 L576 141 L571 148 Z M567 121 L575 124 L580 134 L577 137 Z'],
    ['T', .5, 'M511 151 L524 149 L531 156 L524 157 L521 161 L514 160 Z'],
    ['L', .8, 'M511 151 L524 149 L531 156 M514 160 L515 165 M521 161 L522 166'],
    ['S', 2.3, 'M424 199 L414 223 L333 190 Q324 140 325 95 Q327 40 352 38 L378 44 Q394 52 400 58 Q440 84 470 132 L485 152 L462 157 Q440 168 428 192 Z'],
    ['T', .26, 'M414 223 L333 190 Q324 140 325 95 Q327 40 352 38 L385 48 Q370 48 361 59 Q352 75 352 110 Q353 140 357 164 L425 196 Z'],
    ['L', 1.4, 'M392 53 Q374 44 361 59 Q352 75 352 110 Q353 140 357 164 L425 196'],
    ['L', .8, 'M348 41 Q331 50 330 95 Q332 150 339 185 L416 216 M364 43 Q345 48 343 90 Q344 140 350 172 L420 204'],
    ['L', .8, 'M372 60 Q415 80 444 118 M452 136 L460 130 L472 133 L466 142 L456 142 Z M458 144 L463 156 M471 142 L477 153'],
    ['S', 2.3, 'M582 240 L582 215 Q585 195 600 170 Q620 130 680 96 L712 78 Q725 73 745 70 Q765 61 772 78 Q778 100 775 130 L766 185 L757 212 L733 216 L726 205 L704 195 Q692 240 679 263 L588 270 Z'],
    ['T', .26, 'M582 240 L655 227 Q672 185 682 140 Q692 95 716 78 L745 70 L763 65 Q745 75 735 98 Q722 130 704 195 Q692 240 679 263 L588 270 Z'],
    ['L', 1.5, 'M582 240 L655 227 Q672 185 682 140 Q692 95 716 78 M704 195 Q722 130 735 98 Q745 75 763 65'],
    ['L', .8, 'M584 247 L663 235 Q680 190 690 145 Q700 100 725 76 M587 262 L671 254 Q690 215 700 170 Q712 115 738 74 M602 196 Q632 142 686 112'],
    ['L', 1, 'M735 98 Q745 80 756 85 Q762 95 758 130 Q752 170 744 192 L705 196 M742 95 Q745 120 742 150 L735 192 M757 212 L744 192'],
    ['T', .2, 'M735 98 Q745 75 763 65 Q776 70 776 100 Q776 150 766 185 L757 212 L733 216 L722 198 L744 192 Q752 170 758 130 Q762 95 756 85 Q745 80 735 98 Z']];
  let kyoko = null;
  function kyokoStop() {
    if (!kyoko) return;
    const o = kyoko; kyoko = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.off) o.off();
    o.els.forEach(e => e.classList.add('is-off'));
    setTimeout(() => o.els.forEach(e => e.remove()), 520);
  }
  function kyokoFor(peek, card, code, set, delay) {
    kyokoStop();
    if (!card || !(set ? KYOKO_CARDS[set] || [] : Object.values(KYOKO_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), TAU = Math.PI * 2, lin = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a))), soft = k => k * k * (3 - 2 * k), out3 = k => 1 - (1 - k) ** 3, mix = (a, b, k) => a + (b - a) * k, bell = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
    const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return [c, c.getContext('2d')]; };
    // the search, in ms: the glint, the way out, the stops, the meeting; a drawing unit is the card's height from its middle
    const LEAVE = 520, MEET = 4750, CLICK = 5000, HOME = [.157, -.376], LENSES = [[.112, -.366], [.2, -.386]];
    // the stops on the sheet: the far shoulder, the near one, the fist, the cape, the face (in the right lens, so the pair stands to its left)
    const ROUTE = [[LEAVE], [1300, 690, 88], [2200, 385, 112], [3000, 372, 372], [3800, 250, 400], [MEET, 547, 124, -1]];
    const o = kyoko = { peek, t: 0, raf: 0, els: [], off: null };
    o.t = setTimeout(() => {
      if (kyoko !== o || peek.hidden) return;
      const make = cls => { const e = document.createElement('div'); e.className = `fx-kyoko ${cls}`; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<div class="fx-kyoko-view"><canvas></canvas></div>'; peek.append(e); o.els.push(e); return e.querySelector('canvas'); };
      const cb = make('fx-kyoko-back'), cf = make('fx-kyoko-front'), b = cb.getContext('2d'), f = cf.getContext('2d');
      let W, H, D, C, I, under, h, z, mx, my, R, shut, S, ox, oy, RW, RH, body, mask, art, glass, rim, w0 = 0;
      const onCard = p => [mx + h * p[0], my + h * p[1]], sheet = (x, y) => [ox + x * S, oy + y * S];
      // the figure, once in fine lines for the lenses and once in broad ones that can stand the blur
      const figure = () => {
        const n = () => cv(RW * D, RH * D), to = x => { x.setTransform(D * S, 0, 0, D * S, ox * D, oy * D); x.lineJoin = x.lineCap = 'round'; }, paths = ALPHAMON.map(([k, w, d]) => [k, w, new Path2D(d)]), low = Math.max(1, .8 / S);
        body = [[1.2, '#8a6611'], [2.1, '#a67f26']].map(([fat, ink]) => { const [c, x] = n(); to(x); for (const [k, w, p] of paths) { if (k === 'S') { x.globalCompositeOperation = 'destination-out'; x.fill(p); x.globalCompositeOperation = 'source-over'; } x.strokeStyle = x.fillStyle = ink; if (k === 'T') { x.globalAlpha = w; x.fill(p, 'evenodd'); x.globalAlpha = 1; } else { x.lineWidth = w * fat * low; x.stroke(p); } } return c; });
        const [m, y] = n(); to(y); for (const [k, , p] of paths) if (k === 'S') y.fill(p); mask = m; art = [n(), n()];
      };
      // the cape streams off to the left in folds from the shoulder, its hem in rags; a second piece hangs behind the far arm
      const HEM = [[30, 322], [80, 341], [122, 352], [168, 380], [217, 387], [190, 430], [208, 471], [243, 500], [234, 537], [292, 560], [306, 602], [346, 640], [382, 641], [422, 692]], N = HEM.length - 1;
      const capeAt = (u, v, t) => { const i = Math.min(N - 1, Math.floor(u * N)), l = u * N - i, rag = v ** 6 * (.1 + .05 * (i * 7 % 3)) * (1 - Math.abs(2 * l - 1)), k = v - rag, e = [0, 1].map(j => mix(HEM[i][j], HEM[i + 1][j], l)), g = v * v; return [mix(436 + 16 * u, e[0], k) + g * (Math.sin(t * .6 - v * 2.4 + u * 4) * 5 + Math.sin(t * .37 + u * 2) * 4), mix(222 + 198 * u, e[1], k) + Math.sin(v * Math.PI) * 13 * (1 - u) + g * (Math.sin(t * .62 - v * 2.8 + u * 5) * 8 + Math.sin(t * .41 + u * 3) * 4)]; };
      const compose = (which, t) => {
        const [c, x] = art[which], fat = which ? 2 : 1.2, low = fat * Math.max(1, .8 / S), trace = (p, u, a, e, n, bend = 0) => { for (let i = 0; i <= n; i++) { const q = capeAt(Math.min(1, u + bend * (i / n) ** 2), mix(a, e, i / n), t); p[i ? 'lineTo' : 'moveTo'](q[0], q[1]); } };
        x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, c.width, c.height); x.setTransform(D * S, 0, 0, D * S, ox * D, oy * D); x.lineJoin = x.lineCap = 'round'; x.strokeStyle = x.fillStyle = which ? '#a67f26' : '#8a6611';
        const main = new Path2D(), thin = new Path2D(), tone = new Path2D(), hem = new Path2D(), edge = new Path2D(); trace(edge, 0, 0, 1, 16); trace(thin, .016, .2, .985, 12);
        for (let i = 0; i <= N; i++) { if (i) trace(main, i / N, .08, 1, 12); if (i < N) { trace(thin, (i + .62) / N, .3 + .16 * (i % 3), .86, 9, -.18 / N); trace(thin, (i + .3) / N, .5 + .1 * (i * 5 % 4), .88, 7, .1 / N); for (const back of [0, 1]) for (let j = 0; j <= 9; j++) { const n = (back ? 9 - j : j) / 9, v = mix(.2, .94, n), q = capeAt((i + (back ? .42 * n ** 1.3 : 0)) / N, v, t); tone[j || back ? 'lineTo' : 'moveTo'](q[0], q[1]); } tone.closePath(); } }
        for (let i = 0; i <= N * 6; i++) { const q = capeAt(i / N / 6, 1 - .012 * (i * 5 % 4), t); hem[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }
        // the holes in the rags
        for (const [u, v, w] of [[.2, .8, 8], [.34, .86, 7], [.47, .8, 9], [.63, .85, 8]]) { const q = capeAt(u, v, t), e = capeAt(u, v + .05, t), d = [e[0] - q[0], e[1] - q[1]], l = Math.hypot(...d) || 1, k = w / l; hem.moveTo(q[0] - d[0] * k, q[1] - d[1] * k); hem.lineTo(q[0] - d[1] * k * .4, q[1] + d[0] * k * .4); hem.lineTo(q[0] + d[0] * k, q[1] + d[1] * k); hem.lineTo(q[0] + d[1] * k * .3, q[1] - d[0] * k * .3); hem.closePath(); }
        for (let i = 0; i < 8; i++) { const a = i / 7, w = Math.sin(t * .5 + i) * 4; (i % 2 ? thin : main).moveTo(mix(590, 708, a), mix(272, 400, a * a)); (i % 2 ? thin : main).quadraticCurveTo(mix(584, 716, a), 480, mix(556, 742, a) + w, 640); }
        x.globalAlpha = .2; x.fill(tone); x.globalAlpha = 1; x.lineWidth = 1.9 * low; x.stroke(edge); x.lineWidth = 1.5 * low; x.stroke(hem); x.globalAlpha = .9; x.lineWidth = 1.1 * low; x.stroke(main); x.globalAlpha = .6; x.lineWidth = .8 * low; x.stroke(thin); x.globalAlpha = 1;
        // only the upper half of him: the cape is gone by the height of the fists
        x.globalCompositeOperation = 'destination-out'; const g = x.createLinearGradient(0, 430, 0, 575); g.addColorStop(0, 'rgb(0 0 0 / 0)'); g.addColorStop(1, '#000'); x.fillStyle = g; x.fillRect(-1500, 430, 5000, 3000); x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(mask, 0, 0); x.globalCompositeOperation = 'source-over'; x.drawImage(body[which], 0, 0); return c;
      };
      // a lens as on her forehead: white behind it as on the print, pink glass that is deepest at the brow and clear below, a dark
      // frame with its hinge and the stub of the bridge, a glint; both lenses in one piece, joined by the bridge
      const shape = (x, k = 1, dx = 0, more = 0) => { if (!more) x.beginPath(); for (let i = 0; i <= 72; i++) { const a = i / 72 * TAU, c = Math.cos(a), n = Math.sin(a), e = n < 0 ? 2.7 : 2.15, q = (Math.abs(c) ** e + Math.abs(n) ** e) ** (-1 / e) * R * k; x[i ? 'lineTo' : 'moveTo'](dx + c * q, n * q * (n < 0 ? .78 : .9)); } x.closePath(); };
      const GAP = 1.17, lens = () => {
        const pic = fn => { const [c, x] = cv(R * 5.8 * D, R * 2.8 * D); x.setTransform(D, 0, 0, D, c.width / 2, c.height / 2); fn(x); return c; }, both = (x, fn) => { for (const m of [1, -1]) { x.save(); x.translate(-m * GAP * R, 0); fn(m); x.restore(); } }, w = Math.max(2.4, R * .07);
        glass = pic(x => both(x, () => { shape(x); x.fillStyle = 'rgb(255 252 253 / .93)'; x.fill(); x.save(); x.clip(); let g = x.createLinearGradient(0, -R * .8, 0, R * .85); g.addColorStop(0, 'rgb(214 58 116 / .62)'); g.addColorStop(.42, 'rgb(234 104 150 / .3)'); g.addColorStop(1, 'rgb(246 150 184 / .2)'); x.fillStyle = g; x.fillRect(-R * 1.2, -R, R * 2.4, R * 2); g = x.createRadialGradient(0, R * .08, R * .5, 0, 0, R * 1.04); g.addColorStop(0, 'rgb(200 44 104 / 0)'); g.addColorStop(1, 'rgb(200 44 104 / .34)'); x.fillStyle = g; x.fillRect(-R * 1.2, -R, R * 2.4, R * 2); x.restore(); }));
        rim = pic(x => {
          const bridge = () => { x.strokeStyle = '#2b2530'; x.lineCap = 'round'; x.lineWidth = w * 1.35; x.beginPath(); x.moveTo(-R * .3, -R * .34); x.quadraticCurveTo(0, -R * .66, R * .3, -R * .34); x.stroke(); };
          x.save(); x.shadowColor = 'rgb(70 40 62 / .36)'; x.shadowBlur = R * .24 * D; x.shadowOffsetY = R * .15 * D; bridge(); x.fillStyle = '#2b2530'; both(x, () => { shape(x, 1.04); x.fill(); }); x.restore();
          x.globalCompositeOperation = 'destination-out'; both(x, () => { shape(x); x.fill(); }); x.globalCompositeOperation = 'source-over'; bridge(); x.strokeStyle = 'rgb(255 240 246 / .4)'; x.lineWidth = Math.max(.6, w * .22); x.beginPath(); x.moveTo(-R * .2, -R * .45); x.quadraticCurveTo(0, -R * .57, R * .2, -R * .45); x.stroke();
          both(x, m => {
            x.save(); x.scale(m, 1); x.fillStyle = '#2b2530'; x.beginPath(); x.moveTo(-R * .86, -R * .5); x.lineTo(-R * 1.24, -R * .6); x.quadraticCurveTo(-R * 1.3, -R * .46, -R * 1.22, -R * .38); x.lineTo(-R * .95, -R * .2); x.closePath(); x.fill(); x.fillStyle = '#d9b95f'; x.beginPath(); x.arc(-R * 1.1, -R * .47, w * .36, 0, TAU); x.fill(); x.restore();
            x.save(); shape(x); x.clip(); const g = x.createLinearGradient(-R, -R, R * .1, R * .5); g.addColorStop(0, 'rgb(255 255 255 / .62)'); g.addColorStop(1, 'rgb(255 255 255 / .06)'); x.fillStyle = g; for (const [p, q] of [[-.14, .2], [.3, .38]]) { x.beginPath(); x.moveTo(R * (p - 1), R); x.lineTo(R * p, -R); x.lineTo(R * q, -R); x.lineTo(R * (q - 1), R); x.closePath(); x.fill(); } x.restore();
            x.strokeStyle = '#2b2530'; x.lineWidth = w; x.lineJoin = 'round'; shape(x, 1.015); x.stroke(); x.strokeStyle = 'rgb(255 240 246 / .55)'; x.lineWidth = Math.max(.7, w * .22); x.save(); x.beginPath(); x.rect(-R * 1.2, -R * 1.2, R * 1.5, R * 1.1); x.clip(); shape(x, 1.028); x.stroke(); x.restore(); }); });
      };
      const look = (x, y, k, tilt, a, fine) => {
        if (a <= .01 || k <= .01) return; const sw = glass.width / D * k, sh = glass.height / D * k; f.save(); f.globalAlpha = a; f.translate(x, y); f.rotate(tilt); f.drawImage(glass, -sw / 2, -sh / 2, sw, sh);
        f.save(); shape(f, k, -GAP * R * k); shape(f, k, GAP * R * k, 1); f.clip(); f.rotate(-tilt); f.scale(1.04, 1.04); f.translate(-x, -y); f.drawImage(fine, 0, 0, RW, RH); f.restore();
        f.drawImage(rim, -sw / 2, -sh / 2, sw, sh); f.restore();
      };
      const fit = () => {
        const pt = getComputedStyle(peek).paddingTop; W = peek.clientWidth; H = peek.clientHeight; D = Math.min(devicePixelRatio || 1, 1.5); w0 = W;
        for (const e of o.els) { e.style.height = '0'; e.firstElementChild.style.top = `-${pt}`; }
        const full = Math.max(H, peek.scrollHeight); for (const e of o.els) e.style.height = `${full}px`;
        for (const c of [cb, cf]) { c.width = Math.round(W * D); c.height = Math.round(H * D); }
        C = restBox(fig, peek); I = info ? restBox(info, peek) : { l: C.l, r: C.r, t: C.b + 64, b: C.b + 64 }; under = I.l < C.r; h = C.b - C.t; z = h / 586; mx = (C.l + C.r) / 2; my = (C.t + C.b) / 2; R = Math.max(33, Math.min(56, 45 * z));
        const p0 = peek.getBoundingClientRect(), k = peek.querySelector('.peek-close, .cp-close')?.getBoundingClientRect(); shut = k && k.width ? [k.left - p0.left + k.width / 2, k.top - p0.top + k.height / 2 + peek.scrollTop] : null;
        // the face looks over the top edge of the card and the near shoulder stands out on its left; with more room he is larger, but both shoulders
        // have to end before the facts
        S = Math.max(.8 * z, Math.min((C.t - 8) / 100, 1.35 * z)); if (!under) S = Math.min(S, (I.l - 44 - C.l) / 356, (I.l - 50) / 451); ox = C.l - Math.min(C.l - 6, 95 * S) - 325 * S; oy = Math.max(-2 - 37 * S, C.t - 178 * S); RW = Math.min(W, Math.ceil(ox + 890 * S)); RH = Math.ceil(oy + 600 * S);
        figure(); lens();
      };
      // where the glasses may be: never over the facts, nor at the close button on a phone; where there is room beside the card they are all on the screen
      const tie = (x, y) => [Math.max(R * (C.l > 120 ? 2.45 : .7), Math.min(under ? W - R * .7 : I.l - 22 - R * 2.45, x)), Math.max(R * .9, Math.min((under ? I.t - 10 : 1e5) - R * .95, y))], keep = (x, y, off = 0) => { const q = sheet(x, y), p = tie(q[0] + off * GAP * R, q[1]); if (under && shut && p[1] < shut[1] + 30 + R) p[0] = Math.min(p[0], shut[0] - 24 - R * 2.45); return p; }, stop = q => q.length > 1 ? keep(q[1], q[2], q[3]) : onCard(HOME);
      const along = q => { let i = 0; while (i < ROUTE.length - 2 && q > ROUTE[i + 1][0]) i++; const a = ROUTE[i], c = ROUTE[i + 1], k = soft(lin(q, a[0], a[0] + (c[0] - a[0]) * (i === 4 ? 1 : .86))), p = stop(a), e = stop(c), w = Math.sin(k * Math.PI) * h * (i === 4 ? -.06 : i === 2 ? -.04 : 0); return tie(mix(p[0], e[0], k) + w, mix(p[1], e[1], k)); };
      const star = (x, y, r, a) => { if (a <= .01) return; f.save(); f.translate(x, y); f.rotate(.2); f.globalAlpha = a; f.fillStyle = '#fff'; for (const [p, q] of [[1, .07], [.07, .62]]) { f.beginPath(); f.moveTo(-r * p, 0); f.quadraticCurveTo(0, -r * .04, 0, -r * q); f.quadraticCurveTo(0, -r * .04, r * p, 0); f.quadraticCurveTo(0, r * .04, 0, r * q); f.quadraticCurveTo(0, r * .04, -r * p, 0); f.fill(); } f.restore(); };
      const REST = .72, SOFT = 2.9, run = { at: 0, v: 1, first: true }; let drift = null, next = 1e9, was = -1;
      const paint = (t, age) => {
        const sy = peek.scrollTop; for (const c of [b, f]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.setTransform(D, 0, 0, D, 0, -sy * D); }
        const q = reduce ? 1e6 : (age - run.at) * run.v, hit = q - CLICK, [cx, cy] = stop(ROUTE[5]), fine = compose(0, t);
        // on the page: out of focus, sharp at the click, then out of focus again; blurred lines are drawn broader or they would be lost
        const bl = 1 - soft(lin(q, CLICK - 140, CLICK + 120)) * (1 - soft(lin(hit, 1900, 3300))), here = reduce || !run.first ? 1 : soft(lin(q, 900, 3000)), px = Math.round(bl * SOFT * Math.max(.75, z) * 4) / 4;
        if (px !== was) { was = px; cb.style.filter = px ? `blur(${px}px)` : 'none'; } const al = here * mix(.95, REST, bl); if (al > 0) { if (bl > .01) { b.globalAlpha = al * Math.min(1, bl * 1.6); b.drawImage(compose(1, t), 0, 0, RW, RH); } if (bl < .99) { b.globalAlpha = al * (1 - bl); b.drawImage(fine, 0, 0, RW, RH); } }
        if (!reduce && q < CLICK + 1000) {
          // the glint on her glasses, once on each lens
          if (run.first) LENSES.forEach((p, i) => { const k = onCard(p); star(k[0] - 8 * z, k[1] - 3 * z, 26 * z, bell(q, 230 + i * 150, 110)); });
          const join = soft(lin(q, MEET - 160, MEET + 60)), gone = soft(lin(hit, 300, 760));
          if (q >= LEAVE) { const p = along(q), back = along(q - 60), out = out3(lin(q, LEAVE, LEAVE + 760)), k = mix(.42, 1, out) * (1 + .16 * join - .1 * bell(q, CLICK, 90) + .08 * gone); look(p[0], p[1], k, mix(-.24, 0, out) + Math.max(-.16, Math.min(.16, (p[0] - back[0]) * .008)), lin(q, LEAVE, LEAVE + 160) * (1 - gone), fine); }
          // the focus closing on the place where the search ends
          const foc = lin(q, MEET, CLICK); if (foc > 0 && hit < 420) { const k = R * 1.16 * mix(1.45, 1.12, out3(foc)), a = soft(foc) * (1 - lin(hit, 60, 420)); f.save(); f.translate(cx, cy); f.globalAlpha = a * .85; f.strokeStyle = '#d9487f'; f.lineWidth = 1.6; f.lineCap = 'round'; for (const u of [-1, 1]) for (const v of [-1, 1]) { const X = u * k * 2.35, Y = v * k * 1.02, l = R * .34; f.beginPath(); f.moveTo(X - u * l, Y); f.quadraticCurveTo(X, Y, X, Y - v * l); f.stroke(); } f.restore(); }
          for (const u of [-1, 1]) star(cx + u * GAP * R * 1.16 - R * .5, cy - R * .42, 30 * z, bell(hit, 70 + u * 45, 110));
        }
        if (drift) { const k = reduce ? .5 : lin(age, drift.at, drift.at + drift.ms), e = soft(k), m = 1 - e, p = drift.path, x = m * m * p[0][0] + 2 * m * e * p[1][0] + e * e * p[2][0], y = m * m * p[0][1] + 2 * m * e * p[1][1] + e * e * p[2][1], s = keep(x, y); look(s[0], s[1], 1, (e - .5) * .12, reduce ? 1 : Math.min(soft(lin(k, 0, .1)), 1 - soft(lin(k, .9, 1))), fine); }
        b.globalCompositeOperation = f.globalCompositeOperation = 'destination-out'; b.globalAlpha = f.globalAlpha = 1; if (shut && shut[1] - sy > -30) for (const c of [b, f]) { const [x, y] = shut, g = c.createRadialGradient(x, y, 15, x, y, 32); g.addColorStop(0, 'rgb(0 0 0 / .95)'); g.addColorStop(1, 'rgb(0 0 0 / 0)'); c.fillStyle = g; c.fillRect(x - 32, y - 32, 64, 64); }
        { const g = under ? b.createLinearGradient(0, I.t - 30, 0, I.t - 8) : b.createLinearGradient(I.l - 44, 0, I.l - 26, 0); g.addColorStop(0, 'rgb(0 0 0 / 0)'); g.addColorStop(1, '#000'); b.fillStyle = g; if (under) b.fillRect(0, I.t - 30, W, H * 3); else b.fillRect(I.l - 44, sy, W, H); } b.globalCompositeOperation = f.globalCompositeOperation = 'source-over';
      };
      fit();
      requestAnimationFrame(() => { if (kyoko === o) o.els.forEach(e => e.classList.add('is-on')); });
      const WALKS = [[[395, 100], [320, 250], [372, 440]], [[710, 90], [560, 70], [400, 110]], [[260, 420], [330, 330], [520, 300]]], born = performance.now(); let rt = 0, last = 0, t = 0, age = 0, walk = 0;
      const still = () => paint(0, 1e6), onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (kyoko === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { fit(); if (reduce) still(); } }, 160); };
      const END = () => run.at + (CLICK + 3000) / run.v, onToss = e => { if (reduce || e.target.closest('button, a') || age < END()) return; run.first = false; run.v = 1.55; run.at = age + 260 - LEAVE / run.v; drift = null; next = END() + 500; }, onScroll = () => { if (reduce) still(); };
      fig.addEventListener('click', onToss); addEventListener('resize', onSize); peek.addEventListener('scroll', onScroll, { passive: true });
      o.off = () => { clearTimeout(rt); fig.removeEventListener('click', onToss); removeEventListener('resize', onSize); peek.removeEventListener('scroll', onScroll); };
      if (reduce) { drift = { at: 0, ms: 1, path: [[385, 110], [385, 110], [385, 110]] }; still(); return; }
      next = END() + 300;
      const tick = now => {
        if (kyoko !== o) return; o.raf = requestAnimationFrame(tick); const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; t += dt; age = now - born;
        if (age > next) { drift = { at: age, ms: 8200, path: WALKS[walk++ % 3] }; next = age + 8200 + 900; } if (drift && age > drift.at + drift.ms) drift = null;
        paint(t, age);
      };
      o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- Two lights and a cape (Omegamon, Digimon BT22-015 P1): two become one. A thread of flame climbs the left side of the card
     and a thread of ice the right, the one WarGreymon, the other MetalGarurumon; above the card they wind round each other and
     meet in one white flash, and out of it the cape of the knight is thrown open behind the card, its red lining
     towards the viewer as on the print, in deep pleats; the white outside shows only here and there, where the hem curls over. Afterwards it hangs in a slow wind, with an ember rising now and then on
     the left and a grain of ice on the right. A toss lets a gust into it. The cloth is a mesh drawn with WebGL; where there is
     none, the lights play alone. Reduced motion: the cape at rest, still. */
  const OMEGA_CARDS = { bt22: ['BT22-015 P1'] };
  const OMEGA_VERT = `precision highp float;
    attribute vec2 a; uniform float t, o, g, h, sy; uniform vec2 c, res; uniform vec3 room; varying vec3 n; varying vec2 q; varying vec2 px; varying float fold, curl;
    vec2 bez(vec2 a, vec2 b, vec2 c, vec2 d, float k) { float m = 1. - k; return a * m * m * m + 3. * b * m * m * k + 3. * c * m * k * k + d * k * k * k; }
    // the pleats: how near the cloth is, and how far it leans over its neighbour
    vec2 pleat(float u, float v) { float w = u + .040 * sin(u * 9. + 1.) + .014 * sin(u * 23.), x = w * 33. + .9 * sin(v * 2.1 - t * .5) + t * .2, k = .74 + .26 * sin(w * 13. + 2.); x += .5 * sin(x); return vec2(sin(x), -cos(x)) * k; }
    // the cloth before its hem curls: from the shoulders, behind the card, out to the left and down
    vec3 cloth(float u, float v) {
      float k = smoothstep(0., 1., clamp(o * 1.75 - .75 * v, 0., 1.)), w = v * mix(.05, 1., k), s = 1. - u, e = w * w * (3. - 2. * w);
      vec2 A = vec2(mix(-.29, .31, u), -.43 + .03 * sin(3.14 * u)), H = bez(vec2(-.72, .25), vec2(-.55, .70), vec2(.0, .68), vec2(.42, .585), u), p = bez(A, A + vec2(-.03 * s + .02 * u, .25), H + vec2(.25 * s * s - .02, -.20 + .02 * s), H, w), f = pleat(u, w);
      float b = sin(w * 4.4 - t * 1.05 + u * 3.2), b2 = sin(w * 7. - t * 1.5 - u * 4.), d = mix(w, e, .5);
      float z = d * (.062 * f.x + .009 * sin(u * 71. + w * 4. + t * .4)) + e * ((.034 + .05 * g) * b + (.010 + .022 * g) * b2) + (1. - k) * .04 * sin(u * 37. + t * 3.);
      p += vec2(d * .027 * f.y + e * .012 * b, e * (.026 * f.x + .012 * b2)) + g * w * w * vec2(-.055, -.105) * (1. - .5 * u);
      return vec3(p, z);
    }
    // the hem curls over towards the viewer on some of the pleats, and at the corner the wind lifts
    float edge(float u) {
      float tip = smoothstep(.05, .85, pleat(u, 1.).x) * (.35 + .65 * smoothstep(-.5, .7, sin(u * 11. + 1.2 + t * .23)));
      return 1. - .078 * tip - (.068 + .04 * g) * (1. - smoothstep(.0, .19, u)) - .03 * smoothstep(.93, 1., u);
    }
    vec3 at(float u, float v) {
      float from = edge(u);
      if (v <= from) return cloth(u, v);
      vec3 B = cloth(u, from), T = normalize(B - cloth(u, from - .03)); float r = .017, s = (v - from) * 1.02 * smoothstep(0., 1., o), th = s / r, lift = (cloth(u, v).z - B.z) * .35;
      if (th < 3.1416) return B + T * r * sin(th) + vec3(0., 0., r * (1. - cos(th)) + lift);
      return B - T * (s - 3.1416 * r) + vec3(0., 0., 2. * r + .01 + lift);
    }
    vec2 put(vec2 p) { float x = p.x < -.358 ? -.358 + (p.x + .358) * room.x : p.x > .358 ? .358 + (p.x - .358) * room.y : p.x, y = p.y > .5 ? .5 + (p.y - .5) * room.z : p.y; return vec2(x, y); }
    void main() {
      float u = a.x, v = a.y, d = .003; vec3 P = at(u, v), U = at(u + d, v) - at(u - d, v), V = at(u, v + d) - at(u, v - d); n = normalize(cross(U, V)); q = a; fold = pleat(u, v).x; curl = smoothstep(0., .012, v - edge(u));
      px = c + put(P.xy) * h; vec2 s = (px - vec2(0., sy)) / res * 2. - 1.; gl_Position = vec4(s.x, -s.y, -P.z * 1.4, 1.);
    }`;
  const OMEGA_FRAG = `precision highp float;
    varying vec3 n; varying vec2 q; varying vec2 px; varying float fold, curl; uniform float show; uniform vec4 stop; uniform vec3 shut;
    void main() {
      vec3 N = normalize(n); bool white = N.z < .34 * curl; if (N.z < 0.) N = -N;
      float d = dot(N, normalize(vec3(-.56, -.42, .72))), l = smoothstep(-.35, 1., d), deep = smoothstep(.04, .7, q.y), dip = mix(1., smoothstep(-1.15, .35, fold), deep), half1 = max(0., dot(N, normalize(vec3(-.30, -.25, .92)))), gloss = pow(half1, 34.); vec3 col;
      if (white) { col = mix(vec3(.50, .53, .70), vec3(.975, .975, .99), smoothstep(.18, 1.02, l)); col = mix(col, vec3(.56, .58, .74), .75 * pow(1. - N.z, 1.6)); }
      // the lining: wine in the valleys, the red of the print on the slopes, a satin light along the ridges
      else { l *= .38 + .62 * dip; col = l < .5 ? mix(vec3(.15, .012, .035), vec3(.52, .055, .095), l / .5) : mix(vec3(.52, .055, .095), vec3(.83, .165, .19), (l - .5) / .5); col += vec3(.30, .17, .16) * gloss * dip * dip; }
      // the stitched border
      float e = min(min(q.x, 1. - q.x) * .9, 1. - q.y), w = fwidth(e) + .0004, seam = 1. - smoothstep(w * .6, w * 1.6, abs(e - .017)), hem = 1. - smoothstep(0., .0035 + w, e);
      col = mix(col, col * (white ? vec3(.80, .82, .88) : vec3(.70)), seam * .6); col = mix(col, white ? vec3(.60, .63, .76) : vec3(.30, .035, .07), hem * .7);
      float k = show * (stop.x > 0. ? 1. - smoothstep(stop.x, stop.y, px.x) : 1.) * (1. - smoothstep(stop.z, stop.w, px.y)); if (shut.z > 0.) k *= smoothstep(shut.z * .5, shut.z, distance(px, shut.xy));
      gl_FragColor = vec4(col * k, k);
    }`;
  let omega = null;
  function omegaStop() {
    if (!omega) return;
    const o = omega; omega = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.off) o.off();
    o.els.forEach(e => e.classList.add('is-off'));
    setTimeout(() => { o.els.forEach(e => e.remove()); o.gl?.getExtension('WEBGL_lose_context')?.loseContext(); }, 520);
  }
  function omegaFor(peek, card, code, set, delay) {
    omegaStop();
    if (!card || !(set ? OMEGA_CARDS[set] || [] : Object.values(OMEGA_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), R = Math.random, TAU = Math.PI * 2, span = (a, b) => a + R() * (b - a), lin = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a))), soft = k => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k, bell = (x, c, w) => Math.exp(-(((x - c) / w) ** 2));
    const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return [c, c.getContext('2d')]; };
    const CLIMB = 1650, MEET = 2150, OPEN = 2130, SPREAD = 1500;
    const o = omega = { peek, t: 0, raf: 0, els: [], off: null, gl: null };
    o.t = setTimeout(() => {
      if (omega !== o || peek.hidden) return;
      const make = (cls, n) => { const e = document.createElement('div'); e.className = `fx-omega ${cls}`; e.setAttribute('aria-hidden', 'true'); e.innerHTML = `<div class="fx-omega-view">${'<canvas></canvas>'.repeat(n)}</div>`; peek.append(e); o.els.push(e); return [...e.querySelectorAll('canvas')]; };
      const [cg, cb] = make('fx-omega-back', 2), [cf] = make('fx-omega-front', 1), b = cb.getContext('2d'), f = cf.getContext('2d');
      let W, H, D, C, I, under, h, z, mx, my, shut, room, w0 = 0, bits = [], meet, gl = null, U = null, ready = null, count = 0;
      // the cloth: one mesh
      const weave = () => {
        gl = o.gl = cg.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: true }); if (!gl) return;
        gl.getExtension('OES_standard_derivatives'); const p = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, OMEGA_VERT], [gl.FRAGMENT_SHADER, '#extension GL_OES_standard_derivatives : enable\n' + OMEGA_FRAG]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); }
        gl.linkProgram(p);
        const nx = 240, ny = 96, v = new Float32Array((nx + 1) * (ny + 1) * 2), e = new Uint16Array(nx * ny * 6); let i = 0; for (let y = 0; y <= ny; y++) for (let x = 0; x <= nx; x++) { v[i++] = x / nx; v[i++] = y / ny; } i = 0; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const k = y * (nx + 1) + x; e.set([k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1], i); i += 6; } count = e.length;
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, v, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, e, gl.STATIC_DRAW);         gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
        // the driver compiles while the lights climb; it is asked for the result only when the cape is nearly due
        ready = () => { ready = null; if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { gl = null; return; } gl.useProgram(p); U = new Proxy({}, { get: (m, k) => k in m ? m[k] : m[k] = gl.getUniformLocation(p, k) }); const at = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0); };
      };
      const cape = (t, open, gust, age) => {
        if (ready && (open > 0 || age > CLIMB)) ready(); if (!gl || ready) return; gl.viewport(0, 0, cg.width, cg.height); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); if (open <= 0) return;
        gl.uniform1f(U.t, t); gl.uniform1f(U.o, open); gl.uniform1f(U.g, gust); gl.uniform1f(U.h, h); gl.uniform1f(U.sy, peek.scrollTop); gl.uniform2f(U.c, mx, my); gl.uniform2f(U.res, W, H); gl.uniform3f(U.room, ...room); gl.uniform1f(U.show, lin(open, 0, .08));
        if (under) gl.uniform4f(U.stop, 0, 0, I.t - 34, I.t - 12); else gl.uniform4f(U.stop, I.l - 46, I.l - 30, 1e5, 1e5 + 1); gl.uniform3f(U.shut, shut ? shut[0] : 0, shut ? shut[1] : 0, shut ? 32 : 0);
        gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, 0);
      };
      const fit = () => {
        const pt = getComputedStyle(peek).paddingTop; W = peek.clientWidth; H = peek.clientHeight; D = Math.min(devicePixelRatio || 1, 1.5); w0 = W;
        for (const e of o.els) { e.style.height = '0'; e.firstElementChild.style.top = `-${pt}`; }
        const full = Math.max(H, peek.scrollHeight); for (const e of o.els) e.style.height = `${full}px`;
        for (const c of [cg, cb, cf]) { c.width = Math.round(W * D); c.height = Math.round(H * D); }
        C = restBox(fig, peek); I = info ? restBox(info, peek) : { l: C.l, r: C.r, t: C.b + 64, b: C.b + 64 }; under = I.l < C.r; h = C.b - C.t; z = h / 586; mx = (C.l + C.r) / 2; my = (C.t + C.b) / 2;
        const p0 = peek.getBoundingClientRect(), k = peek.querySelector('.peek-close, .cp-close')?.getBoundingClientRect(); shut = k && k.width ? [k.left - p0.left + k.width / 2, k.top - p0.top + k.height / 2 + peek.scrollTop] : null;
        // what stands out past the card is drawn in, or let out a little, to the room there is on each side
        const fill = (px, need, low, top) => Math.max(low, Math.min(top, px / h / need)); room = [fill(C.l - 6, .375, .34, 1.15), under ? fill(W - C.r - 6, .075, .5, 1.2) : fill(I.l - 48 - C.r, .075, .1, 1.2), fill((under ? I.t - 20 : H - 10) - C.b, .185, .3, 1)];
        meet = [mx, Math.max(C.t - 34 * z, C.t * .52)];
      };
      // the two threads: up from below, along the side of the card, then once round each other above it
      const path = (s, k) => {
        const edge = s < 0 ? C.l : C.r, off = Math.min(s < 0 ? C.l - 16 : (under ? W : I.l - 16) - C.r - 12, (s < 0 ? 62 : 34) * z), low = under ? Math.min(I.t - 16, C.b + 40) : H + 30, turn = Math.min(34 * z, C.t * .36), P = [[mx + s * .16 * h, low + 8], [mx + s * .2 * h, low], [edge + s * off * .86, C.b - .13 * h], [edge + s * off, my + .02 * h], [edge + s * off * .74, C.t + .07 * h], [meet[0] + s * turn * 2.6, meet[1] + turn * .5], [meet[0] + s * turn, meet[1]]], K = .8;
        if (k >= K) { const e = (k - K) / (1 - K), a = (s < 0 ? Math.PI : 0) + e * TAU * 1.1, r = turn * (1 - e) ** .8; return [meet[0] + Math.cos(a) * r, meet[1] + Math.sin(a) * r * .72]; }
        const u = k / K * (P.length - 2) , i = Math.min(P.length - 3, Math.floor(u)) , q = u - i, w = [P[i], P[i + 1], P[i + 2], P[Math.min(P.length - 1, i + 3)]], cr = j => .5 * (2 * w[1][j] + (w[2][j] - w[0][j]) * q + (2 * w[0][j] - 5 * w[1][j] + 4 * w[2][j] - w[3][j]) * q * q + (3 * w[1][j] - w[0][j] - 3 * w[2][j] + w[3][j]) * q ** 3), sway = Math.sin(k * 21) * 5 * z * lin(k, .1, .3) * (1 - lin(k, .6, .78)); return [cr(0) + sway, cr(1)];
      };
      const thread = (s, k, t) => {
        const hot = s < 0, a0 = Math.max(0, k - .36), a1 = Math.min(1, k); if (a1 <= a0) return; const n = 44, pts = []; for (let i = 0; i <= n; i++) pts.push(path(s, mix(a0, a1, i / n)));
        for (const [w, col, al] of hot ? [[17, '#ff7a26', .2], [9.5, '#f9852b', .55], [5, '#ffb648', .95], [2, '#fff3cf', 1]] : [[16, '#4aa8f2', .2], [8.5, '#58b4f4', .55], [4.6, '#a5dcfb', .95], [1.9, '#ffffff', 1]]) {
          const l = [], r = []; for (let i = 0; i <= n; i++) { const p = pts[i], q = pts[Math.min(n, i + 1)], v = pts[Math.max(0, i - 1)], dx = q[0] - v[0], dy = q[1] - v[1], m = Math.hypot(dx, dy) || 1, e = i / n, rough = hot ? 1 + .42 * Math.sin(i * 1.9 - t * 17) * (1 - e * .6) : .72 + .62 * ((i * 7 + 3) % 5) / 4, wd = w * z * e ** 1.25 * Math.min(1, (1 - e) * 14 + .25) * (w > 3 ? rough : 1) * .5; l.push([p[0] - dy / m * wd, p[1] + dx / m * wd]); r.push([p[0] + dy / m * wd, p[1] - dx / m * wd]); }
          b.globalAlpha = al; b.fillStyle = col; b.beginPath(); l.forEach((p, i) => b[i ? 'lineTo' : 'moveTo'](...p)); r.reverse().forEach(p => b.lineTo(...p)); b.closePath(); b.fill();
        } b.globalAlpha = 1;
      };
      // an ember, and a grain of ice with its facets
      const EMBER = (() => { const [c, x] = cv(40, 40), g = x.createRadialGradient(20, 20, 0, 20, 20, 19); g.addColorStop(0, '#fff6da'); g.addColorStop(.16, '#ffc860'); g.addColorStop(.34, 'rgb(250 130 40 / .62)'); g.addColorStop(1, 'rgb(250 120 40 / 0)'); x.fillStyle = g; x.fillRect(0, 0, 40, 40); return c; })();
      const ICE = [0, 1, 2].map(v => { const [c, x] = cv(40, 56), P = [[[20, 2], [30, 20], [24, 52], [12, 34]], [[18, 4], [32, 26], [20, 50], [9, 22]], [[22, 3], [29, 30], [17, 53], [13, 18]]][v], m = [20, 25]; P.forEach((p, i) => { const q = P[(i + 1) % 4]; x.fillStyle = ['rgb(196 231 252 / .95)', 'rgb(122 190 238 / .9)', 'rgb(92 160 222 / .85)', 'rgb(242 251 255 / .97)'][i]; x.beginPath(); x.moveTo(...m); x.lineTo(...p); x.lineTo(...q); x.closePath(); x.fill(); }); x.strokeStyle = 'rgb(70 136 200 / .6)'; x.lineWidth = 1.2; x.lineJoin = 'round'; x.beginPath(); P.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](...p)); x.closePath(); x.stroke(); return c; });
      const spark = (hot, x, y, vx, vy, life, s, front = false) => bits.push({ hot, x, y, vx, vy, age: 0, life, s, rot: R() * TAU, vr: span(-1.4, 1.4), ph: R() * TAU, kind: R() * 3 | 0, front });
      const clear = (x, y) => under ? lin(I.t - 12 - y, 0, 30) : lin(I.l - 14 - x, 0, 22);
      const star = (x, y, r, a) => { if (a <= .01) return; f.save(); f.translate(x, y); f.globalAlpha = a; f.fillStyle = '#fff'; for (const [p, q] of [[1, .05], [.05, .7]]) { f.beginPath(); f.moveTo(-r * p, 0); f.quadraticCurveTo(0, 0, 0, -r * q); f.quadraticCurveTo(0, 0, r * p, 0); f.quadraticCurveTo(0, 0, 0, r * q); f.quadraticCurveTo(0, 0, -r * p, 0); f.fill(); } f.restore(); };
      const paint = (t, age, gust) => {
        const sy = peek.scrollTop; cape(t, reduce ? 1 : 1 - (1 - lin(age, OPEN, OPEN + SPREAD)) ** 2.2, gust, age); for (const c of [b, f]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.setTransform(D, 0, 0, D, 0, -sy * D); }
        if (!reduce && age < MEET + 900) {
          const k = age < CLIMB ? .8 * (1 - (1 - age / CLIMB) ** 1.7) : .8 + .2 * lin(age, CLIMB, MEET) ** 1.2 + .4 * lin(age, MEET, MEET + 420); for (const s of [-1, 1]) thread(s, k, t);
          // the flash, and one ring, half of either light
          const a = bell(age, MEET + 70, 190), e = lin(age, MEET, MEET + 820); if (a > .01) { const r = 250 * z, g = f.createRadialGradient(...meet, 0, ...meet, r); g.addColorStop(0, 'rgb(255 255 255 / 1)'); g.addColorStop(.2, 'rgb(255 255 255 / .92)'); g.addColorStop(.5, 'rgb(255 255 255 / .42)'); g.addColorStop(1, 'rgb(255 255 255 / 0)'); f.globalAlpha = a; f.fillStyle = g; f.fillRect(meet[0] - r, meet[1] - r, r * 2, r * 2); }
          star(...meet, 170 * z, bell(age, MEET + 90, 210)); if (e > 0 && e < 1) { const r = 210 * z * (1 - (1 - e) ** 2.4); b.lineCap = 'butt'; b.lineWidth = 2.6 * (1 - e) + .4; for (const [s, col] of [[1, '#f58a34'], [0, '#4fadf0']]) { b.globalAlpha = (1 - e) * .8; b.strokeStyle = col; b.beginPath(); b.arc(meet[0], meet[1], r, s ? Math.PI / 2 : -Math.PI / 2, s ? Math.PI * 1.5 : Math.PI / 2); b.stroke(); } b.globalAlpha = 1; }
        }
        for (const q of bits) { const x = q.front ? f : b, k = q.age / q.life, a = Math.min(1, q.age * 5) * (1 - soft(lin(k, .55, 1))) * clear(q.x, q.y); if (a <= .01) continue; x.globalAlpha = a; if (q.hot) { const s = q.s * (1 - k * .45) * (1 + .16 * Math.sin(q.age * 13 + q.ph)); x.drawImage(EMBER, q.x - s, q.y - s, s * 2, s * 2); } else { x.save(); x.translate(q.x, q.y); x.rotate(q.rot); x.scale(.45 + .55 * Math.abs(Math.cos(q.ph + q.age * 1.5)), 1); x.drawImage(ICE[q.kind], -q.s * .72, -q.s, q.s * 1.44, q.s * 2); x.restore(); } }
        for (const c of [b, f]) { c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out'; if (shut && shut[1] - sy > -30) { const [x, y] = shut, g = c.createRadialGradient(x, y, 15, x, y, 32); g.addColorStop(0, 'rgb(0 0 0 / .95)'); g.addColorStop(1, 'rgb(0 0 0 / 0)'); c.fillStyle = g; c.fillRect(x - 32, y - 32, 64, 64); } c.globalCompositeOperation = 'source-over'; }
      };
      weave(); fit();
      requestAnimationFrame(() => { if (omega === o) o.els.forEach(e => e.classList.add('is-on')); });
      const born = performance.now(); let rt = 0, last = 0, t = 1.4, age = 0, kick = -1e9, shed = 0, next = 0, side = 0;
      const still = () => paint(2.2, 1e6, 0), pose = () => { bits = []; for (const [hot, x, y, s] of [[1, C.l - 40 * z, my + 40 * z, 9], [1, C.l - 84 * z, my - 120 * z, 7], [0, C.r + 24 * z, my - 60 * z, 7], [0, C.r + 14 * z, my + 130 * z, 8]]) { spark(hot, x, y, 0, 0, 10, s * Math.max(.8, z)); bits.at(-1).age = 1; } };
      const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (omega === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { fit(); if (reduce) { pose(); still(); } } }, 160); }, onScroll = () => { if (reduce) still(); };
      const onToss = e => { if (reduce || e.target.closest('button, a') || age < OPEN + SPREAD || age - kick < 1200) return; kick = age; for (let i = 0; i < 14; i++) { const hot = i % 2, s = hot ? -1 : 1; spark(hot, hot ? C.l + span(-10, 30) : C.r + span(-30, 4), span(my, C.b), s * span(20, hot ? 130 : 46) * z, -span(60, 210) * z, span(1.2, 2.4), span(5, 10) * Math.max(.8, z)); } };
      fig.addEventListener('click', onToss); addEventListener('resize', onSize); peek.addEventListener('scroll', onScroll, { passive: true });
      o.off = () => { clearTimeout(rt); fig.removeEventListener('click', onToss); removeEventListener('resize', onSize); peek.removeEventListener('scroll', onScroll); };
      if (reduce) { pose(); still(); return; }
      const tick = now => {
        if (omega !== o) return; o.raf = requestAnimationFrame(tick); const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; age = now - born;
        const puff = (x, up, down) => x < 0 ? 0 : soft(lin(x, 0, up)) * (1 - soft(lin(x, up, up + down))), gust = Math.max(puff(age - OPEN - 250, 520, 2100), puff(age - kick, 380, 2300)), z1 = Math.max(.8, z); t += dt * (1 + 1.3 * gust);
        if (age < MEET && age > shed) { shed = age + 34; const k = age < CLIMB ? .8 * (1 - (1 - age / CLIMB) ** 1.7) : .8 + .2 * lin(age, CLIMB, MEET); for (const s of [-1, 1]) { const p = path(s, k); spark(s < 0, p[0] + span(-4, 4), p[1] + span(-4, 4), span(-22, 22) * z, s < 0 ? -span(10, 60) * z : span(-16, 34) * z, span(.5, 1.1), span(3, s < 0 ? 8 : 6) * z1); } }
        if (age > MEET && !o.met) { o.met = true; for (let i = 0; i < 22; i++) { const a = span(0, TAU), v = span(60, 260) * z, hot = Math.cos(a) < 0; spark(hot, meet[0], meet[1], Math.cos(a) * v, Math.sin(a) * v * .7, span(.6, 1.3), span(4, 8) * z1, i % 3 === 0); } }
        if (age > OPEN + SPREAD + 400 && age > next) { next = age + span(420, 900); side ^= 1; const y = span(my - .1 * h, C.b + 10 * z); if (side) spark(1, span(Math.max(8, C.l - 150 * z), C.l - 6), y, span(-8, 4), -span(16, 34), span(2.6, 4.2), span(5, 9) * z1); else spark(0, C.r + span(4, Math.max(8, Math.min(34 * z, (under ? W : I.l - 20) - C.r - 8))), y, span(-3, 3), -span(9, 20), span(3, 4.6), span(4.5, 7.5) * z1); }
        for (const q of bits) { q.age += dt; const s = Math.exp(-dt * 1.3); q.vx *= s; if (q.age < 1.2) q.vy *= Math.exp(-dt * .9); q.x += (q.vx + Math.sin(q.ph + q.age * 2.3) * 7) * dt; q.y += (q.vy - (q.hot ? 12 : 6)) * dt; q.rot += q.vr * dt; } bits = bits.filter(q => q.age < q.life);
        paint(t, age, gust);
      };
      o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- Gold frames of a memory (Yagami Taichi, Digimon BT21-102 P2): the print is an album page, scenes of the first adventure in
     gold-ruled boxes, and the page goes on past the card. Out of its edges the gold lines run on, close into boxes one after
     another round the card, and in each a picture comes up the way a photograph does. They tell it in order, starting at the top
     left and going down, under the card and up the other side: the two children, Agumon, the digivice, Greymon, Omegamon, and
     Taichi grown up. Afterwards the pictures hang faded, like old prints, and one at a time gets its colours back. A toss turns
     the page: a glint runs over the gold and every box moves on to the next scene. The pictures are cut from registered cards
     (assets/fx/memory/taichi.webp). All of it is behind the card. Reduced motion: the finished page, still. */
  const MEMORY_CARDS = { bt21: ['BT21-102 P2'] };
  // the scenes in the sheet: x, y, width, height, and where the eye should land
  const MEMORY_ART = [[0,0,378,201,0.69,0.4], [380,0,276,243,0.42,0.44], [658,0,278,266,0.42,0.45], [938,0,132,140,0.48,0.5], [0,268,284,244,0.57,0.39], [286,268,278,268,0.35,0.47], [566,268,348,207,0.49,0.35], [0,538,278,276,0.4,0.17], [280,538,278,265,0.38,0.32], [560,538,98,150,0.66,0.42], [660,538,140,262,0.39,0.39], [802,538,116,245,0.48,0.51], [0,816,258,207,0.5,0.72], [260,816,166,230,0.36,0.36], [428,816,270,259,0.39,0.36]];
  // the boxes, in story order: scene, then the corners from the card outwards and back, in a print 800 x 1116 (wide, and narrow for phones)
  const MEMORY_WIDE = [
    [0, 6, 160, -216, 178, -196, -84, 6, -104], [1, 6, 174, -330, 196, -318, 424, 6, 406], [3, -236, 438, -342, 441, -332, 660, -226, 654], [2, 6, 420, -222, 437, -212, 676, 6, 694],
    [4, 6, 708, -292, 690, -270, 930, 6, 920], [5, 6, 934, -184, 946, -170, 1196, 10, 1180], [6, 24, 1104, 24, 1262, 338, 1290, 350, 1104], [7, 364, 1104, 352, 1276, 590, 1258, 602, 1104],
    [8, 616, 1104, 604, 1272, 872, 1246, 882, 1104], [9, 792, 884, 890, 874, 874, 1090, 792, 1090], [10, 792, 612, 878, 620, 890, 860, 792, 870], [11, 792, 326, 892, 316, 878, 606, 792, 598],
    [12, 588, 12, 600, -140, 862, -126, 874, 12], [13, 322, 12, 308, -164, 586, -146, 574, 12], [14, 20, 12, 32, -146, 294, -160, 308, 12]];
  const MEMORY_SLIM = [
    [0, 8, 160, -108, 170, -100, -20, 8, -30], [1, 8, 174, -112, 184, -104, 414, 8, 406], [2, 8, 420, -102, 428, -112, 676, 8, 688],
    [4, 8, 702, -112, 690, -104, 922, 8, 914], [5, 8, 928, -100, 936, -94, 1170, 12, 1160], [6, 24, 1104, 24, 1216, 338, 1232, 350, 1104], [7, 364, 1104, 352, 1230, 590, 1218, 602, 1104],
    [8, 616, 1104, 604, 1226, 890, 1208, 884, 1104], [9, 792, 884, 902, 874, 890, 1090, 792, 1090], [10, 792, 612, 892, 620, 902, 860, 792, 870], [11, 792, 326, 904, 316, 892, 606, 792, 598],
    [13, 322, 12, 308, -150, 586, -138, 574, 12], [14, 20, 12, 32, -134, 294, -148, 308, 12]];
  let memory = null, memoryArt = null;
  function memoryStop() {
    if (!memory) return;
    const o = memory; memory = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.off) o.off();
    o.els.forEach(e => e.classList.add('is-off'));
    setTimeout(() => o.els.forEach(e => e.remove()), 520);
  }
  function memoryFor(peek, card, code, set, delay) {
    memoryStop();
    if (!card || !(set ? MEMORY_CARDS[set] || [] : Object.values(MEMORY_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), lin = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a))), soft = k => k * k * (3 - 2 * k), out = k => 1 - (1 - k) ** 3, mix = (a, b, k) => a + (b - a) * k;
    if (!memoryArt) { memoryArt = new Image(); memoryArt.src = 'assets/fx/memory/taichi.webp?v=1'; }
    // one box after another: the gold line closes it (RULE), the picture comes up (DEVELOP); then each in turn is remembered
    const STEP = 150, RULE = 620, DEVELOP = 900, TURN = 2700, o = memory = { peek, t: 0, raf: 0, els: [], off: null };
    const art = memoryArt.decode ? memoryArt.decode().catch(() => {}) : Promise.resolve(), begin = () => {
      if (memory !== o || peek.hidden || !memoryArt.naturalWidth) return;
      const back = document.createElement('div'); back.className = 'fx-memory fx-memory-back'; back.setAttribute('aria-hidden', 'true'); back.innerHTML = '<div class="fx-memory-view"><canvas></canvas></div>'; peek.append(back); o.els.push(back);
      const cv = back.querySelector('canvas'), b = cv.getContext('2d'), old = document.createElement('canvas');
      let W, H, D, C, I, under, k, mx, my, shut, P = [], w0 = 0, gold;
      // the same pictures as old prints: most of the colour gone, a little ivory over them
      { const w = old.width = memoryArt.naturalWidth, h = old.height = memoryArt.naturalHeight, x = old.getContext('2d'); x.drawImage(memoryArt, 0, 0); x.globalCompositeOperation = 'saturation'; x.globalAlpha = .42; x.fillStyle = '#808080'; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'source-over'; x.globalAlpha = .5; x.fillStyle = '#fff5e2'; x.fillRect(0, 0, w, h); }
      const trace = (x, p) => { x.beginPath(); p.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](q[0], q[1])); x.closePath(); };
      // the first `e` (0..1) of a line through the points
      const run = (x, p, e) => { let all = 0; const L = p.slice(1).map((q, i) => { const d = Math.hypot(q[0] - p[i][0], q[1] - p[i][1]); all += d; return d; }); let left = all * e; x.moveTo(p[0][0], p[0][1]); for (let i = 0; i < L.length && left > 0; i++) { const f = Math.min(1, left / L[i]); x.lineTo(mix(p[i][0], p[i + 1][0], f), mix(p[i][1], p[i + 1][1], f)); left -= L[i]; } };
      const rule = (x, path, w) => { x.lineJoin = 'miter'; x.lineCap = 'butt'; for (const [l, c] of [[w + 1.1, '#8a6518'], [w, gold], [w * .34, 'rgb(255 247 208 / .85)']]) { x.lineWidth = l; x.strokeStyle = c; x.beginPath(); path(x); x.stroke(); } };
      const fit = () => {
        const pt = getComputedStyle(peek).paddingTop; W = peek.clientWidth; H = peek.clientHeight; D = Math.min(devicePixelRatio || 1, 2); w0 = W;
        back.style.height = '0'; back.firstElementChild.style.top = `-${pt}`; back.style.height = `${Math.max(H, peek.scrollHeight)}px`; cv.width = Math.round(W * D); cv.height = Math.round(H * D);
        C = restBox(fig, peek); I = info ? restBox(info, peek) : { l: C.l, r: C.r, t: C.b + 64, b: C.b + 64 }; under = I.l < C.r; k = (C.r - C.l) / 800; mx = (C.l + C.r) / 2; my = (C.t + C.b) / 2;
        const p0 = peek.getBoundingClientRect(), c = peek.querySelector('.peek-close, .cp-close')?.getBoundingClientRect(); shut = c && c.width ? [c.left - p0.left + c.width / 2, c.top - p0.top + c.height / 2 + peek.scrollTop] : null;
        // the page is drawn in to the room there is on each side of the card
        const slim = C.l / k < 210, far = slim ? 114 : 336, roomR = (under ? W - 7 : I.l - 26) - C.r, sl = Math.min(1.12, (C.l - 7) / k / far), sr = Math.min(1.1, roomR / k / 106), st = Math.min(1.15, (C.t - 8) / k / 164), sb = Math.min(1, ((under ? I.t - 16 : H - 10) - C.b) / k / (slim ? 118 : 176));
        const X = x => C.l + k * (x < 0 ? x * sl : x > 800 ? 800 + (x - 800) * sr : x), Y = y => C.t + k * (y < 0 ? y * st : y > 1116 ? 1116 + (y - 1116) * sb : y), was = P;
        gold = b.createLinearGradient(C.l - 200 * k, C.t - 100 * k, C.r + 100 * k, C.b + 160 * k); for (let i = 0; i <= 10; i++) gold.addColorStop(i / 10, ['#b98a2c', '#e9cd7a', '#caa044', '#f3e2a4'][i % 4]);
        P = (slim ? MEMORY_SLIM : MEMORY_WIDE).map(([sc, ...v], i) => {
          const p = [0, 1, 2, 3].map(j => [X(v[j * 2]), Y(v[j * 2 + 1])]), xs = p.map(q => q[0]), ys = p.map(q => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, side = v[0] < 100 && v[2] < 0 ? -1 : v[2] > 800 && v[0] >= 780 ? 1 : 0, down = side ? 0 : cy < my ? -1 : 1, w = Math.max(2, 6.5 * k), keep = was[i] && was.length === (slim ? MEMORY_SLIM : MEMORY_WIDE).length ? was[i] : null;
          // too little room on that side for a picture: no box there
          if ((side < 0 && C.l < 34) || (side > 0 && roomR < 26) || x1 - x0 < 14 || y1 - y0 < 14) return null;
          // the plate: its soft shadow, and the gold round the finished box
          const m = 18, pw = Math.ceil((x1 - x0 + m * 2) * D), ph = Math.ceil((y1 - y0 + m * 2) * D), sh = document.createElement('canvas'), fr = document.createElement('canvas'); sh.width = fr.width = pw; sh.height = fr.height = ph;
          const s = sh.getContext('2d'), g = fr.getContext('2d'); for (const c of [s, g]) c.setTransform(D, 0, 0, D, (m - x0) * D, (m - y0) * D);
          s.shadowColor = 'rgb(84 60 24 / .34)'; s.shadowBlur = 9 * D; s.shadowOffsetY = 3 * D; s.fillStyle = '#f6eedd'; trace(s, p); s.fill(); rule(g, c => { p.forEach((q, j) => c[j ? 'lineTo' : 'moveTo'](...q)); c.closePath(); }, w);
          return { i, p, x0, y0, w: x1 - x0, h: y1 - y0, cx, cy, side, down, line: w, sh, fr, m, sc: keep ? keep.sc : sc, next: keep ? keep.next : -1, mixed: keep ? keep.mixed : 0, warm: keep ? keep.warm : 0, turn: -1, ph: i * 1.7 };
        }).filter(Boolean);
      };
      // a scene laid into a box: filled edge to edge, the face in view, and drifting a little
      const lay = (src, q, sc, t) => {
        const [sx, sy, sw, sh, fx, fy] = MEMORY_ART[sc], z = Math.max(q.w / sw, q.h / sh) * (1.06 + .035 * Math.sin(t * .23 + q.ph)), vw = q.w / z, vh = q.h / z, u = Math.min(sw - vw, Math.max(0, sw * fx - vw / 2 + Math.sin(t * .17 + q.ph) * vw * .02)), v = Math.min(sh - vh, Math.max(0, sh * fy - vh * .46 + Math.cos(t * .19 + q.ph) * vh * .02));
        b.drawImage(src, sx + u, sy + v, vw, vh, q.x0, q.y0, q.w, q.h);
      };
      const paint = (t, age, glint) => {
        const top = peek.scrollTop; b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = 1; b.globalCompositeOperation = 'source-over'; b.clearRect(0, 0, cv.width, cv.height); b.imageSmoothingQuality = 'high';
        for (const q of P) {
          const a = age - q.i * STEP, l = soft(lin(a, 0, RULE)), d = lin(a, RULE * .62, RULE * .62 + DEVELOP), n = out(d); if (l <= 0) continue;
          // it slides the last few pixels out from under the card, and stands a little nearer while it is remembered
          const push = -(1 - n) * 12 * k + q.warm * 3.2 * Math.max(k, .5) + q.lift * 9 * k, dx = q.side * push, dy = q.down * push; b.setTransform(D, 0, 0, D, dx * D, (dy - top) * D);
          if (d > 0) {
            b.globalAlpha = n; b.drawImage(q.sh, q.x0 - q.m, q.y0 - q.m, q.sh.width / D, q.sh.height / D);
            b.save(); trace(b, q.p); b.clip(); b.globalAlpha = soft(lin(d, .12, 1)); const fresh = Math.max(q.warm, (1 - soft(lin(a, 1900, 3600))) * .9);
            lay(old, q, q.sc, t); if (fresh > .01) { b.globalAlpha *= fresh; lay(memoryArt, q, q.sc, t); }
            if (q.next >= 0) { b.globalAlpha = q.mixed; lay(old, q, q.next, t); if (fresh > .01) { b.globalAlpha = q.mixed * fresh; lay(memoryArt, q, q.next, t); } }
            const flash = Math.max((1 - d) * .8 * lin(d, 0, .1), q.next >= 0 ? Math.sin(q.mixed * Math.PI) * .42 : 0); if (flash > .01) { b.globalAlpha = flash; b.fillStyle = '#fffaf0'; b.fillRect(q.x0, q.y0, q.w, q.h); }
            b.restore();
          }
          if (l >= 1) { b.globalAlpha = .82 + .18 * q.warm; b.drawImage(q.fr, q.x0 - q.m, q.y0 - q.m, q.fr.width / D, q.fr.height / D); }
          else { b.globalAlpha = 1; const [A, B, E, F] = q.p, M = [(B[0] + E[0]) / 2, (B[1] + E[1]) / 2]; rule(b, c => { run(c, [A, B, M], l); run(c, [F, E, M], l); }, q.line); for (const r of [[A, B, M], [F, E, M]]) tip(r, l, q.line); }
          // light passing over the gold
          if (glint > 0 && glint < 1 && l >= 1) { const at = mix(C.l - 420 * k, C.r + 420 * k, glint), w = 190 * k, g = b.createLinearGradient(at - w, my - w * .5, at + w, my + w * .5); g.addColorStop(0, 'rgb(255 255 255 / 0)'); g.addColorStop(.5, 'rgb(255 255 255 / .95)'); g.addColorStop(1, 'rgb(255 255 255 / 0)'); b.globalAlpha = 1; b.lineWidth = q.line * .9; b.strokeStyle = g; trace(b, q.p); b.stroke(); }
        }
        if (shut && shut[1] - top > -30) { b.setTransform(D, 0, 0, D, 0, -top * D); b.globalAlpha = 1; b.globalCompositeOperation = 'destination-out'; const [x, y] = shut, g = b.createRadialGradient(x, y, 17, x, y, 34); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgb(0 0 0 / 0)'); b.fillStyle = g; b.fillRect(x - 34, y - 34, 68, 68); b.globalCompositeOperation = 'source-over'; }
      };
      // the bright end of a line that is still being drawn
      const tip = (r, e, w) => { const a = Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1]), c = Math.hypot(r[2][0] - r[1][0], r[2][1] - r[1][1]), at = (a + c) * e, [p, q, f] = at < a ? [r[0], r[1], at / a] : [r[1], r[2], (at - a) / c], x = mix(p[0], q[0], f), y = mix(p[1], q[1], f), s = w * 2.6, g = b.createRadialGradient(x, y, 0, x, y, s); g.addColorStop(0, 'rgb(255 252 232 / 1)'); g.addColorStop(.35, 'rgb(255 226 140 / .7)'); g.addColorStop(1, 'rgb(255 214 110 / 0)'); b.fillStyle = g; b.fillRect(x - s, y - s, s * 2, s * 2); };
      fit(); for (const q of P) q.lift = 0;
      requestAnimationFrame(() => { if (memory === o) back.classList.add('is-on'); });
      const born = performance.now(); let rt = 0, last = 0, t = 0, age = 0, shine = -1e9, next = 0;
      const done = () => P.at(-1).i * STEP + RULE + DEVELOP, still = () => { for (const q of P) q.warm = q.i % 5 === 1 ? 1 : 0; paint(0, 1e6, 0); };
      const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (memory === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { fit(); for (const q of P) q.lift = 0; if (reduce) still(); } }, 160); }, onScroll = () => { if (reduce) still(); };
      // a toss turns the page: in the same order as before, every box goes on to the next scene
      const onToss = e => { if (reduce || e.target.closest('button, a') || age < done() || P.some(q => q.turn >= 0 || q.next >= 0)) return; shine = age; P.forEach((q, i) => { q.turn = age + i * 55; }); };
      fig.addEventListener('click', onToss); addEventListener('resize', onSize); peek.addEventListener('scroll', onScroll, { passive: true });
      o.off = () => { clearTimeout(rt); fig.removeEventListener('click', onToss); removeEventListener('resize', onSize); peek.removeEventListener('scroll', onScroll); };
      if (reduce) { still(); return; }
      const tick = now => {
        if (memory !== o) return; o.raf = requestAnimationFrame(tick); const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; age = now - born; t += dt;
        const calm = age - done() - 1500, who = calm > 0 ? Math.floor(calm / TURN) % P.length : -1;
        if (!next) next = done() + 200; if (age > next) { shine = age; next = age + 11000; }
        P.forEach((q, i) => {
          q.warm += ((i === who ? 1 : 0) - q.warm) * (1 - Math.exp(-dt * (i === who ? 3 : 1.7))); q.lift = 0;
          if (q.turn >= 0 && age >= q.turn) { if (q.next < 0) q.next = (q.sc + 1) % MEMORY_ART.length; q.mixed = soft(lin(age, q.turn, q.turn + 720)); q.lift = Math.sin(q.mixed * Math.PI); if (q.mixed >= 1) { q.sc = q.next; q.next = -1; q.mixed = 0; q.turn = -1; } }
        });
        paint(t, age, lin(age, shine, shine + 1500));
      };
      o.raf = requestAnimationFrame(tick);
    };
    o.t = setTimeout(() => art.then(begin), delay);
  }

  /* --- Names in gold (seven Digimon prints of BT-21 that carry the signature of their artist in gold foil: Beelzemon: Blast Mode
     EX2-074 P2, Titamon BT6-081 P2, GraceNovamon EX5-073 P2, WarGreymon X BT9-016 P2, Zephagamon EX7-036 P3, Agunimon BT18-011 P1,
     Ranamon BT18-023 P1). The signature of the card is written large on the page behind it, stroke after stroke in the order of the
     brush, and one long stroke of it is thrown off with flakes of leaf. The shapes are traced from the prints and filled with smooth gold, without
     the marks of the hairs; flakes of gold leaf come off the tip. Written, it fades back to a tone one can read over, with a gleam
     passing now and then. A toss wipes it off in gold dust and it is written again. Reduced motion: the name, still. */
  // d: the outline, in tenths of a pixel of the 400 x 558 print. lines: the strokes in writing order, x, y and width, in pixels.
  // box: the edges of the ink. hero: the stroke that is thrown off. signs: where a new character starts, and the part of it that
  // belongs to no neighbour. fine: below 1 for thin lines, so that the bevel stays in proportion. seal: the strokes end square,
  // so that they do not uncover the frame around the character
  const BRUSH_NAMES = {
    'EX2-074 P2': { box: [43, 163, 251, 243.5], hero: 32, signs: [[0, 44, 86], [8, 90, 110], [16, 118, 152], [30, 157, 251]],
      d: 'M1716 2073l-7-2-11-1-10 1-9 2-8 3-8 6-6 6-5 7-4 7-4 12-1 8 1 8 2 8 5 9 7 7 7 6 14 5 9 1 7-2 12-9 14-17 8-19 3-12 1-8-2-9-3-8-4-5zM935 1739l-5 3 0 6 17 36 11 12 1 4-1 6-3 8-8 10-3 6-9 45-9 15-12 29-10 15-2 20-4 13-3 6-10 10-8 13-11 12-2 7 0 10 3 8 16 15 6 14 8 13 6 4 9 3 8 7 4 2 4-1 3-4 6-12 3-12-1-7-2-6-4-4-7-5-2-3 1-23 3-6 5-1 5 4 6 11 9 7 4 5 3 6 2 8 2 20-2 6-3 7-7 8-6 6-21 11-3 3-3 6-2 14 9-6 4 0 4 1 2 2 1 4 0 12-2 9-10 10-8 18-2 12 1 18-2 4-10 9-1 4 2 4 11 11 5 3 5 0 6-1 4-2 3-4 5-10 4-2 3 1 3 2 7 10 12 7 4 4 1 7-4 10 2 5 5 2 7-3 4 0 20 10 14 14 7 1 6-2 3-5 2-6 0-9-4-10-12-13-1-3 1-3 3-5 18-13 5 0 10 7 4-1 3-3 24-46-1-4-6-3-3-2-1-3 1-3 3-3 3-1 11 1 4-1 13-13 4-6 1-4-1-29 0-18-3-8-8-5-13-7-14-8-27-7-5 0-5 2-9 13-5 4-6 1-5-2-6-6-9-21-1-6 2-12-2-11 3-2 9-3 8-10 13-10 10-10 12-6 7-2 5 0 18 7 8 2 12-2 4-3 3-3 2-8-1-10-8-24-9-15-8-15-4-4-10-6-4-6 0-8 5-7 6-3 6 1 9 3 9 6 6 8 6 20 3 3 4 2 13 0 19-4 4-3 2-3 1-4-3-16-12-27-7-11-6-11-8-10-11-7-14-13-8-3-20-1-15 1-13 5-4-1-31-23-15-20-19-18-12-5-7-2zM1044 2125l1 5-3 8-16 23-6 13-11 14-9 5-8 9-5 3-15 0-5-1-4-3-3-4-1-5 1-5 2-5 17-18 18-12 6-8 7-14 13-10 5-2 5 1zM1036 1908l3 4 0 6-6 16-6 12-8 26-3 5-4 3-5 2-4-1-5-5-2-8 0-9 5-17 3-5 9-8 6-9 8-9 4-3zM1079 1840l3 4 0 5-1 4-4 4-6 3-21 7-11 10-15 8-23 18-8 10-11 10-16 21-3 6-5 22-3 7-4 4-4 1-3 0-4-2-3-5-1-9 2-26 4-14 4-10 8-14 14-13 7-9 4-3 9-2 4-3 10-13 6-4 20-5 14-8 25-6 7 0zM835 1720l-8-3-19 5-29-1-15 3-8 4-5 6-18 33-30 33-9 15-12 10-8 10-10 8-10 13-14 18-14 11-9 13-11 10-7 18-14 12-3 2-11-4-14 0-6-3-18-13-5-1-3 3-1 6 6 20 8 15 11 10 21 9 8 0 41-11 15-9 10-14 4-3 6-2 7 1 8 7 5 11 0 6-4 23-13 26-4 3-9 5-8 9-4 2-4 0-3-1-7-12-7-4-5 0-17 4-18-4-5 1-3 3-2 7 1 8 14 19 4 9 2 12 0 14-2 22-5 15-3 5-8 8-9 19 1 4 5 5 2 4-4 20-4 5-11 9-11 15-8 8-5 4-12 6-4 4-3 4-4 11-3 5-8 6-17 8-14 16-11 7-1 3 0 4 1 3 2 3 3 1 8-3 1 2 0 5 2 2 22 2 5-2 9-7 18-3 12-4 19-8 17-10 5-5 4-6 3-6 3-10 3-5 21-18 12-5 4-4 2-5 1-19 4-19 3-6 6-3 6 2 13 10 24 25 4 6 2 6-2 6-4 5-12 6-12 8-14 3-5 3-2 5 1 5 3 5 4 4 12 2 20-2 4-3 7-13 6-6 20-8 14-3 14-6 19-1 4 2 3 3 0 4-2 4-4 4-5 2-26 4-8-4-6 2-4 4-3 9-2 3-10 5-11 3-3 2-1 6 2 3 3 0 4-1 12-8 6 1 10-2 5 4 5 14 5 5 11 3 9-5 8 0 5 4-1 8 2 3 10 4 18 2 4-1 11-7 21-4 15-13 11-5 21-5 6-3 4-6 7-16 2-10-1-7-16-23-16-12-15-14-4-6-3-12 0-19-3-5-9-10-3-7-10-66 0-7 4-19-2-20 5-20 0-18 2-11 4-12 12-22 6-6 10-9 5-9 2-8 1-8-1-12-2-8-7-7-16-6-17-10-23-7-7 0-4 2-4 5-8 18-8 12-17 19-9 16-3 3-4 1-6-2-4-6-8-31 1-5 3-5 15-10 9-11 10-9 9-10 5-3 13-6 8-11 10-8 9-10 20-17 14-9 13-7 6-6 3-5 0-7 0-6-3-7-7-9zM741 2178l2 2 0 35-3 5-3 4-3 2-4 0-4-3-5-6-2-8 1-6 7-17 7-5zM791 2173l4 3 3 5 3 13 6 10-1 5-4 10-10 14-14 8-8 0-4-3-1-4 1-5 7-7 2-4-1-4-4-7 1-5 9-23 5-5zM668 2112l5 2 4 6 2 16 3 11 0 4-2 3-7 3-7-1-6-3-3-4-1-7 0-6 2-7 6-14zM634 2071l3 1 3 2 2 9-2 4-2 4-3 2-3 0-3-1-2-2-1-8 3-9 2-2zM725 2051l5 2 3 6 6 30-4 23-3 4-5 2-4-1-4-3-2-5-1-5 3-18-1-15 0-12 3-6zM668 2045l4 2 1 4-3 4-5 0-3-2-1-4 3-3zM753 1956l4 1 3 2 3 8 1 8-3 14 2 25-1 8-2 5-4 4-5 2-4-1-3-3-10-15-15-15-2-7 1-4 4-5 16-10 9-14 2-2zM1681 1656l-4 5-2 7-17 68-11 52-3 1-13 1-22 3-23 8-12 7-13 10-10 13-7 13-4 15 0 6 2 5 4 6 5 5 7 3 8 4 15 2 8-1 10-4 4-4 7-13 5-5 11-7 4-1 2 1-1 6-21 49-14 42-5 24-6 42-5 59-1 42 2 37 3 46 4 28 4 20 5 17 8 16 8 10 5 4 3 1 4 0 4-3 5-6 9-13 7-18-1-16-4-21-14-46-3-22 0-20 4-48 9-53 12-44 3-3 3-1 21 6 9 4 9 7 11 12 10 20 10 28 4 22 4 36 2 39 4 27 4 17 6 18 13 26 10 14 11 13 21 19 31 23 33 20 40 19 30 11 34 11 53 11 57 7 43 2 72 2 63 5 103 11 87 11 30 1 8-1 4-2 1-2-2-2-8-5-71-26-86-36-176-72-85-37-128-62-57-25-29-15-41-23-21-16-9-11-7-13-17-38-14-27-10-15-9-9-15-13-14-8-10-3-9 0-8 1-8 2-2 0 0-5 6-17 20-53 2-4 4 2 35 31 51 40 38 34 32 27 23 18 20 12 7 3 5 0 4-1 5-3 21-31 1-5 0-6-4-10-8-14-25-35-28-33-13-13-15-12-19-13-104-62-1-3 1-4 8-15 32-36 14-23 6-17 1-8-1-7-7-17-7-10-17-15-16-11-13-4-15-1-14 2zM1279 1629l-4 3-1 6 8 31 9 24 4 9 6 6 6 4 10 4 1 3 0 15-5 22-8 14 1 6 5 10-1 5-7 14-7 26-10 13-8 12-4 3-3 1-5 0-4-3-3-6-3-15-3-6-11-10-9-14-15-17-14-12-17-10-23-7-6-1-4 4 0 5 4 23 6 17 32 61 2 10 1 12 0 21-3 20-2 25-6 29 1 6 6 14 2 10-1 64-3 10-10 11-4 7-4 22-3 5-2 3-7 1-3 3-11 22-19 32-11 16-7 7-15 8-3 3 3 0 13-6 4 0 4 2 1 2 0 4-12 12-1 4 0 4 4 6 5 5 9 4 7 2 11-1 29-8 4-3 9-10 11-9 3-6 6-15 13-16 7-21 8-9 4-7 4-13 0-20 4-8 5-4 5-1 17 2 15 0 5 0 4-4 7-14 1-6 0-7-6-21-2-5-3-2-4-1-12 1-5-1-6-4-3-6-2-11 1-10 4-6 6-1 5 3 5 9 3 4 15 7 15 12 4 5 3 5 1 6-2 18 1 13-3 8-5 7-15 10-7 7-18 35-12 15-6 13-7 12-1 8 4 5 3 1 4-1 14-9 17-13 5-2 5-1 12 0 6 3 3 6 0 8-6 11-4 6-12 10-15 15-20 16-6 3-9 2-7-1-10-5-19-14-5-3-4 0-3 2-1 3 1 4 19 19 13 10 12 5 11 1 24-7 77-40 4-1 17 11 9 11 10 8 9 14 21 17 6 3 8-1 30-13 6-4 3-6 5-16 12-14 9-14 3-2 14-8 8-9 31-53 2-5-1-4-4-4-7-1-42 8-19 6-8 3-6 5-12 15-7 2-13 1-23 3-23-1-7-3-5-3-2-5 1-5 6-8 15-7 4-4 2-5 2-12 2-8 5-6 5-3 6-1 14 1 12-5 19 7 34 0 24-3 4-2 4-3 2-4 0-6 0-8-2-5-3-5-5-3-5-2-8-2-2-2-7-19-11-12-3-6-6-22-11-15-1-7 2-6 6-3 25-1 25-7 7-3 8-8 7-11 9-20 1-8-3-7-7-11-25-28-8-3-21 1-6-1-4-3-8-14-6-14-10-15-9-8-7-13-5-5-7-2-13 1-23 0-18 3-4-2-3-4-2-7 3-6 16-11 12-11 6-4 8-2 10 0 15 2 14 3 14-3 4-4 1-10-2-7-3-6-6-4-10-4-23-19-9-4-21-7-5 0-14 4-6 0-5-2-17-18-9-15-10-10-11-17-7-7-9-6-18-6-17-8zM1356 2140l4 4 1 5 0 16-3 7-3 4-6 3-13 4-6 0-4-5 0-6 15-26 4-4 4-2 3-1zM1344 1966l0 3-2 2-4 1-2-2 0-2 2-3 4 0zM1294 1951l4 2 2 4 2 5-1 5-7 14-3 2-3 1-4-2-3-4-2-4 0-5 7-14 4-3zM1334 1899l5 2 3 2 1 4 0 5-2 7-4 6-4 4-4 1-4-3-3-5-2-6 0-7 1-4 3-4 5-2zM1291 1897l2 2 1 4-2 5-4 1-2-2-1-4 3-5zM1500 1920l4 6 0 7-11 23-12 15-13 13-7 15-3 5-5 4-11 5-5 6-1 7 3 18-1 10-1 8-5 6-4 3-6 2-14 1-23-7-34-6-6-3-4-3-4-10-2-14 3-8 6-6 6-2 6 2 5 5 7 13 5 2 6 1 13-3 12-16 16-8 3-5-2-13 1-7 3-5 8-7 3-4 6-25 10-7 4-4 0-4-2-3-3-1-5 2-8 12-10 6-10 12-7 4-7 1-21-4-17 0-12 3-4 0-1-3 1-5 10-13 6-4 15-3 5-3 2-5 3-17 4-6 7-4 22-6 4-3 5-6 5-1 6 2 8 4 25 23 5 2 12 2zM1397 1862l4 4-1 5-5 4-5 0-3-4 0-5 5-4zM1352 1837l3 3 1 5 0 4-2 5-11 9-9 10-4 2-4-2-3-4-2-8 1-9 2-5 5-5 12-4 6-2zM1369 1744l2 5-1 4-15 19-14 7-14 10-3 1-2-1-2-5-1-6 2-5 3-4 16-9 10-12 6-4 7-2z',
      lines: [[[53,192.5,1.5],[55.5,195.5,4],[59,195,5.5],[64,191,8],[70,185.5,10],[76,179.5,12],[81,176,11],[86,174.5,6]], [[56,202.5,2],[60,203.5,5],[61.5,208,6.5],[61,214,7],[59,220,8],[55.5,225,8],[51,229,5],[46,230.5,2]], [[64,201,3],[69,197.5,6],[75,192.5,8],[81,188.5,8],[83,191,8],[80,197,8],[78,204,9],[78,212,9],[80,219,9],[83,225,11],[79,228.3,7],[72,228.3,2]], [[69,191,5],[69,198,5.5],[69.5,206,6],[70,214,7],[70,221,7],[68,226,4]], [[64,203.5,3],[66,210,3.5]], [[63.5,211,3],[66,217,3.5]], [[76.5,214,3],[74,223,3.5]], [[63,226,2],[67.5,227,3.5]], [[93.5,174.5,1.5],[97,177,6],[99,181,8],[100,184,6]], [[96.5,181,6],[94.5,188,5],[92,195,6],[90,201,9],[92,206,4.5],[92.5,208.5,1.5]], [[95,187.5,3],[99,184.5,5],[104,182.5,4.5],[109,182.5,5.5],[113,186,6.5],[115,190,4],[113.5,191.5,1.5]], [[103,189,3],[98.5,194,6],[96,200,6],[98,205,5],[97,210,7],[95.5,215,7],[93,220,5.5],[94,223,3]], [[102,190,4],[106,188,6],[108.5,191,8],[110,196,6],[111.5,198.5,2]], [[101.5,199,4],[105,195.5,7],[109,196.5,5]], [[101,209,6],[106,208,7],[110,210,7],[107.5,215,5.2],[104.5,220,5.6],[102,226,5],[104,229,2]], [[95,221.5,4],[99,223,6.5],[103,227.5,4.5]], [[128,163.5,1.5],[131.5,168,6],[134.5,173,7]], [[130.5,180,3],[134,176.5,5],[138,173.5,7],[142,173.5,6.5],[146,176,5],[147.8,177.5,1.5]], [[116,176.5,1.5],[119,180,6],[122,185,7],[122.5,193,7],[121.5,202,7],[121.5,211,7],[118.5,219,7],[114.5,224.5,6.5],[110.5,224.3,2]], [[125,189,6],[130,184,7],[136,180,6],[141,177,4]], [[132,181,5],[131,190,5],[130,199,5]], [[126.5,194,5],[133,188,5.5],[139,184.5,5],[145,184.8,5.5],[148.5,188,4],[147.3,189.6,1.5]], [[137,180,5],[136,188,5],[134,195,4]], [[126.5,202,5],[133,196,5],[138,191.5,4],[140.5,187.5,4]], [[125.5,208.5,7],[130.5,206.5,6],[132.5,203,4]], [[134,201,5],[138,199.5,8],[142,198,6],[146,193,4],[150,190.5,4],[153.5,192,7],[153,196,8],[148.5,199,4],[143,199.8,2.5]], [[133,205.5,4],[140,208.8,6],[145,206,9],[149,208,10],[152.5,211.5,4.5],[154,212.8,1]], [[133.5,206,6],[133,211,7],[130.5,216,5],[125.5,221.7,2]], [[141.5,210,8],[139,215,7],[136,221,7],[131,226,3.5],[125,229,2.4],[120.5,226.2,1.5]], [[135,220,7],[140,224,11],[145,225,14],[150,221,8],[155.5,217,2]], [[154.5,186.5,5],[160,183.5,7],[166,183,8],[173,187,10],[181,193.5,10],[188,199.5,9.5],[192,202.5,5]], [[171,164.5,3],[172,170,12],[169.5,176,9],[167,183,9],[163,192,7],[160.5,202,6],[160.5,212,5.5],[161.5,221,6.5],[162.5,227,6],[162,229.8,2.5]], [[165,197.5,2],[168.5,197.7,3],[172.5,200.5,5],[175,207,6],[178.5,215,10],[185,222,14.5],[195,227.5,17],[207,231.5,14.5],[220,235,11.5],[233,238.3,7.5],[243,241,4],[249,242.5,1.5]], [[170.5,207.5,5],[168.5,211,10],[166,215,7]]] },
    'BT6-081 P2': { box: [148.4, 127.5, 364.3, 373.3], hero: 1,
      d: 'M2919 3404l-5 3-4 4-2 4-1 4-1 5 0 5 2 5 2 5 4 4 5 3 9 5 5 2 6 1 5-1 5-1 5-3 3-3 3-4 2-4 1-6 0-4-1-5-4-8-3-3-4-3-8-4-5-3-9-1-6 1zM2493 3154l-2 5-1 4 0 5 2 4 2 5 4 3 3 3 5 2 7 0 51-6 18-4 1 1-1 3-13 23-11 20-36 74-1 9 1 7 4 8 6 6 8 3 7 1 7-1 7-4 3-3 4-4 9-18 7-10 11-14 2-1 2 0 3 3 16 16 13 11 10 5 12 4 9 2 9 1 11-1 17-4 18-6 2-1 1 2-2 10 0 12 2 8 4 9 5 8 10 11 8 6 11 6 7 2 7 2 9 0 11-3 17-9 3 0 1 1 6 12 6 7 9 7 17 9 7 2 7-1 7-3 5-5 2-4 1-5 0-6-2-5-3-4-3-3-14-10-3-2-1-3-2-14-3-8-4-6-7-7-5-3-5-1-7 0-5 1-12 5-22 13-4 2-4-1-3-2-4-3-3-4-1-4-1-3 3-12 16-40 6-10 2-5 0-7-2-5-3-5-5-5-5-2-5-1-9 2-16 9-31 20-11 6-13 5-9 2-6 0-10-2-7-3-7-6-19-19-6-5-10-7-2-1 0-3 5-9 20-34 18-28 30-43 3-4 50-42 4-5 4-8-1-9-1-4-2-4-6-5-6-3-7-1-5 1-7 3-72 60-24 20-14 11-10 6-12 5-15 4-9 1-38 4-12 2-7 4zM3288 1278l-5-2-5-1-6 0-4 1-6 2-4 3-3 5-4 5-100 204-71 147-42 89-97 210-33 69-3 2-2 1-43-1-82-1-10 1-90 1-79 2-74 4-79 8-77 10-101 16-69 13-40 8-41 9-58 15-36 11-34 11-34 13-33 14-21 10-16 10-12 8-14 11-10 11-10 12-10 15-5 11-4 11-4 15-1 10 1 10 2 10 3 9 4 8 6 10 7 8 9 10 14 13 14 11 23 17 23 13 29 15 36 16 45 16 52 15 48 13 50 11 56 11 38 6 48 7 3 1 1 5-9 72-26 383 0 13 2 7 3 3 3 4 3 3 5 2 4 2 5 0 4 0 5-2 4-2 4-3 3-4 3-4 2-8 2-31 14-73 9-35 15-44 13-32 11-26 10-23 14-28 10-19 14-22 22-32 21-27 19-23 22-25 10-9 3-3 4-1 8 0 44 2 39 1 3 0 0 2-2 6-17 38-33 66-28 52-27 47-37 59-155 246-59 90-3 4-3 2-30 12-38 14-36 12-34 11-46 13-34 9-61 13-41 7-25 4-64 8-69 5-18 0-49 0-48-3-37-4-32-6-20-6-10-3-10-5-8-4-10-7-9-8-8-8-5-8-5-9-2-7-1-6 1-8 3-9 5-9 5-8 7-10 6-7 11-10 15-11 13-8 22-10 52-24 13-6 5-4 3-4 2-4 1-4 0-5-2-5-2-3-3-4-4-3-3-1-4-1-5 0-5 1-80 32-28 13-12 7-9 6-13 12-16 17-8 10-6 10-8 14-6 18-2 14 0 13 2 12 5 15 4 8 6 9 9 11 9 11 17 14 15 10 15 7 24 10 16 4 24 5 24 4 39 5 33 2 35 2 30 0 25-1 44-3 38-3 39-4 39-6 36-6 37-8 33-8 63-16 48-15 39-13 2 0-1 3-15 22-121 178-196 280-2 5-2 5 0 4 1 5 1 4 3 5 3 3 4 3 4 2 5 1 4 0 4-1 8-4 6-6 141-191 61-85 80-116 103-152 4-3 20-10 29-14 58-32 69-41 37-23 35-23 20-14 19-14 33-27 26-23 24-22 37-37 22-24 16-19 14-17 20-29 20-32 17-33 8-16 9-26 7-21 5-18 3-18 4-22 5-38 1-34-1-19 1-3 2 0 7-1 15 0 50-3 150-11 5-1 5-2 4-3 3-4 2-5 1-5-1-6-2-5-3-4-4-4-4-2-6-1-175 5-26 0-9 1-23 0-3-3-5-11-6-11-6-9-10-13-9-10-11-11-10-8-10-7-10-6-8-4-2-2 0-2 2-4 119-220 40-78 3-4 2-1 6 0 66 3 53 4 76 5 60 6 39 4 88 12 30 5 34 7 26 7 29 7 21 8 26 10 84 35 22 8 7 1 8-2 6-4 5-6 2-4 1-5 0-4-1-5-2-4-2-3-4-4-3-2-82-39-37-17-35-14-40-12-38-9-41-7-40-6-78-10-59-6-50-5-80-6-65-3-5 0-1-2 1-2 16-36 37-82 88-199 176-384 2-9 0-4-1-5-2-4-2-5-4-3zM2830 2526l1 2 1 4 0 17 0 20-3 29-4 26-3 18-5 19-6 19-11 29-18 36-20 33-24 32-16 19-15 17-30 31-41 39-24 21-21 17-30 23-42 28-71 44-57 33-4 1 0-1 62-97 116-184 39-66 29-51 31-58 50-100 1-1 3-1 13 0 63 2 33 0zM2483 2516l0 1-1 2-20 23-22 29-25 37-10 16-14 24-14 28-12 27-2 2 0-5 8-113 7-74 1-5 2-1 2-1zM2740 2472l19-39 2-2 2-1 3 1 9 5 16 11 12 12 8 9 3 5-1 2-3 0-12-1-35 0-20 0-2-1zM2693 2431l0 2-15 33-2 3-2 2-3 1-44-1-9-1-1-1 1-2 14-9 24-13 23-11 12-4 1 0zM2877 2070l-2 6-151 292-2 1-23 3-18 4-23 8-26 12-31 18-17 12-28 21-20 17-4 1-5 1-92-7-46-5-3 0-1-1 0-5 22-209-1-9-2-7-3-3-4-4-7-3-4-1-5 0-5 1-4 2-3 3-3 3-3 5-1 4-27 212-1 4-2 2-40-6-48-7-58-12-32-7-38-9-35-10-39-12-28-10-33-14-18-9-21-12-20-12-18-14-16-14-6-7-6-7-3-6-1-5 0-9 3-11 7-11 7-10 9-9 12-9 11-7 21-11 22-9 22-9 38-13 23-7 57-16 70-16 85-16 99-16 88-12 68-7 78-5 99-3 33 0 10-1 110 0 8 1 22 0 2 0z',
      lines: [[[362,217,4.6],[345,210,5.4],[325,206.5,5.5],[300,204.5,5.6],[275,204,5.6],[250,205,5.6],[225,208.5,5.6],[205,213,5.5],[190,219,5.4],[184.5,226,5.4],[187,232,5.4],[197,238.5,5.2],[212,243.5,5.2],[230,247,5.2],[250,249,5.2],[270,249.8,5],[290,250,5],[311,249,4.2]], [[327.5,130,5],[310,167,6],[293.5,203,6.6],[275,238.5,6],[261,267,5.4],[247,290,5.4],[231,315,5.4],[212,343,5.4],[192,371,4.6]], [[238.4,223.5,4.6],[237.9,227.6,4.7],[235,253.9,5.1],[234.5,258,5.2],[234.2,262.7,5.2],[232.1,292.3,5],[231.8,297,5]], [[231.8,296,4.6],[235,281,4.8],[242.7,263.6,5],[254.6,249,5.2],[268,240.5,5.4],[278.5,241,5.4],[285.5,250,5.4],[284.3,267,5.4],[276.5,282,5.4],[261.5,297,5.4],[244,308.5,5.4],[229,316.2,5.4],[210,322.5,5.4],[191.5,326,5.4],[172.7,326.8,5.2],[157.5,324,5.2],[151,316.5,5.2],[155.6,308,4.8],[168,302,4]], [[251,316.5,4],[259.5,315,4],[266.5,310,4.4],[272.5,305,4.4]], [[268,308.5,4],[260.5,319,5],[254.6,330.5,5]], [[255,330,4],[259.7,325,4.4],[265,329,4.4],[270,329,4.2],[276.8,325,4.2]], [[276.5,325.3,4],[274,332.5,4.4],[277.5,336,4.2],[282.5,333.8,4.2],[283.6,337,4.2],[286,338.7,4]], [[293,342.5,4.8],[293.9,343,4.8]]] },
    'EX5-073 P2': { box: [294.5, 287.7, 379.3, 370.3], hero: 14, seal: true,
      d: 'M3740 3640l-6 4-4 5-4 5-2 7-1 5 0 7 2 6 3 6 4 5 6 4 10 5 6 3 7 1 5 0 6-2 7-3 4-4 5-5 2-5 2-5 1-7 0-5-2-7-3-5-4-5-5-4-10-5-6-3-6-1-5 0-6 1zM2956 2916l-3 3-1 3-2 5-1 6-1 26 0 15-3 88 0 49 1 8 2 130 6 193 2 23 13 107 0 10 1 44 2 7 4 5 5 3 26 8 13 6 11 3 18 4 58 5 92 2 27 0 166-9 154-3 101-7 7-1 4-2 4-3 7-9 2-3 8-5 13-6 9-7 5-6 4-7 5-12 6-23 7-43 2-15 1-17 0-19 1-58 0-34 0-8-2-113-1-26-9-131-8-98-3-20-2-11-3-12-2-6-4-6-5-6-6-4-10-6-9-4-11-4-16-5-42-10-21-5-24-2-107-9-101-11-105-5-27-1-94 4-46 3-52 5-10 2-11 4-21 9-18 7zM3122 3450l1 0 6 1 12 1 51 0 9 2 4 2 2 3 3 6 3 11 7 58 3 52 2 13-1 1-3 1-30 0-10 0-65 0-3 0-1-1 2-19 7-128zM3451 3398l1 4-1 6-2 4-3 3-4 2-6 0-8-1-4-2 0-3 2-3 5-4 8-6 4-2 3-1 3 1zM3499 3237l9-2 5 0 8 2 3 2 4 5 1 3 0 5 0 19-1 3-2 4-2 2-3 2-8 2-6 0-5 0-3-2-3-1-2-2-2-3-2-9 0-15 1-5 1-3 2-3zM3413 3233l3-2 5-1 20 0 7 2 4 2 1 2 2 5 1 4 1 11 0 16-1 10-1 4-2 4-3 3-4 2-5 1-12 0-8-1-8-2-3-2-2-3-2-4-1-6 0-32 2-8 3-3zM3499 3142l8-2 10 1 6 2 2 2 3 4 1 3 0 6 0 18-1 3-2 4-2 2-3 2-6 2-9-1-7-3-3-4-2-6-2-14 0-9 1-3 1-3zM3393 3143l3-2 3-2 9-2 33 0 7 1 4 1 2 2 2 3 1 4 0 11-1 13-3 10-4 3-3 2-5 1-10 0-11-1-6-1-5-2-5-3-5-3-3-4-2-3-2-7-1-5 0-8 0-4zM3545 2964l27 3 16 3 11 4 8 5 5 5 4 10 6 24 3 15 8 63 4 38 8 123 4 128 0 167-1 7-4 6-3 3-7 2-15 1-74 3-17 2-2 0-1-1-1-12-1-71 1-9 3-5 5-4 10-3 57-4 13-2 5-2 4-3 3-4 0-4-1-5-5-7-16-14-8-6-10-4-8-1-40-1-7-1-5-2-3-3-2-4 0-5 0-26 1-11 1-6 2-5 5-3 7-2 35 2 8-1 5-2 7-6 9-13 6-10 6-15 6-19 7-32 4-29 5-47 1-13-1-17-2-20-4-13-2-7-4-7-6-8-4-3-5-5-5-2-7-3-10-2-11-1-6 1-10 4-18 10-5 3-6 2-12 1-41 0-8-1-6-1-7-4-4-3-2-4 1-3 2-3 11-7 31-17 49-24 6-3 4-3 2-5 1-7-3-15-8-27 0-2zM3046 2963l7-3 14-1 112-3 36 0 9 0 91 0 8 1 41 0 9 0 67 1 3 1 0 2-4 5-11 13-12 12-12 11-29 21-17 16-9 9-7 10-4 7-3 7-1 7-1 11 2 61 13 97 8 43 6 28 4 11 3 4 4 4 16 12 2 3 1 4-1 3-3 4-6 7-40 35-29 23-6 8-1 4-1 3 3 10 7 13 6 7 5 5 5 3 5 2 6 1 9 0 78-6 15 0 3 1 3 2 3 6 1 6 0 75 1 27-1 1-3 1-13 1-97 0-12 1-42 0-4-1-1-1-1-14-10-78-1-11 0-44-1-24-1-7-3-5-3-2-3-2-9-1-56 0-55 3-15 3-2-1 0-92 1-2 12 1 99 1 15 0 37 4 5 0 8-1 5-2 4-5 3-5 0-6 0-5-3-6-3-4-7-5-22-7-5-5-2-5 0-5 1-7 8-34 3-14 8-56 0-11 0-117-1-10-2-8-4-8-3-6-10-14-8-7-6-4-6-3-7-2-6 1-6 3-5 5-5 7-6 10-8 23-6 20-6 40-9 75-1 21-3 80-1 22-2 7-3 4-5 3-8 2-23 1-15 2-1 0-1-2 0-186-2-96-1-10-3-10-3-7-5-5-7-3-9-1-13 2-9 3-4 3-4 3-3 3-1 3-2 8 0 16 6 91 4 139-2 111 0 8 0 35-1 8 0 29-1 18-11 146-1 1-1 0-11-2-7-3-3-4-2-4-1-6-3-28-1-20 0-25 9-129 9-180 0-176 0-10 0-29 2-13 2-3z',
      lines: [[[308.8,298,7],[309.3,330,6.6],[308.3,359,7]], [[324.5,297.5,7.5],[324,312,11.4],[322.5,328.6,11]], [[310,330.7,4.8],[331.6,331,5]], [[310,343.2,4.8],[323.5,343.6,6.5],[325.3,359,7]], [[350,299.5,9],[343,303.5,8],[337.5,309,9],[336.5,320,7],[338.5,333,7]], [[342,311.5,5],[357.5,310.5,7],[360,322,9],[356.5,333,8]], [[337,321,5],[363,321,5]], [[338,332,5.5],[359,332,5.5]], [[347.5,309,4.5],[347.5,333,4.5]], [[344,335.5,7],[331.5,345.5,6]], [[331,346,6],[363,344.5,6]], [[349,333,8],[349,359,8]], [[299,291,10],[298.6,325,10],[300,364,9]], [[296,292,9],[330,291.5,9],[366.5,293.5,10],[368,325,10],[369,361,10]], [[298,363,8],[330,363.5,8],[371,361,9]], [[375.4,366.8,6.2],[376.2,367.2,6.2]]] },
    'BT9-016 P2': { box: [65.0, 221.4, 349.1, 324.4], hero: 41, fine: .7,
      d: 'M2816 3014l-2 5 1 5 3 3 6 5 12 8 4 2 6-1 2-1 2-3 2-4-1-5-2-3-18-13-5-2-3 0-2 1zM3082 3027l-3-8-5-7-9-7-12-5-12-4-15-3-41-5-4 0-3 2-4 3-5 4-3 2-2 5-5 19-4 8-4 7-17 16-3 5-2 6-1 2-29 8-50 12-27 5-21 1-19-2-17-5-16-6-6-5-2-2 0-2 3-3 13-15 32-28 4-4 2-5-1-5-5-4-2-1-3 0-5 2-27 19-15 12-11 11-7 7-4 6-2 6 0 7 1 5 2 5 4 5 4 4 11 7 17 8 20 5 20 4 16 0 24-2 17-2 25-5 47-11 53-14 32-10 25-8 25-10 10-5 5-4 5-5 3-5 3-6zM2981 3050l4-16 2-8 1-16 1-3 1-1 4 0 25 5 14 3 15 7 4 3 2 2-1 2-3 2-18 7-48 13-2 1zM2640 2994l-2-5-4-3-3-3-5-2-5 0-5 1-4 2-4 3-5 7-24 54-8 20-2 2-2 0-22-40-6-10-3-2-6-4-5-5-4-3-9-4-6-1-7 1-7 5-41 33-3 4-4 7-1 0-4-1-22-15-2-2 0-6-2-5-2-3-4-3-5-2-4-1-5 1-4 2-5 4-3 6-18 67-1 3-3 1-33 1-14 1-24 5-1-1 0-2 5-7 2-3 1-7-1-4-3-4-3-3-4-1-5-1-41 1-18 0-22-3-38-6-6-1-3 1-3 1-3 3-2 2-1 3 1 6 2 3 2 2 5 3 50 15 0 1-1 2-15 8-21 13-48 32-4 5-2 5-1 5 1 6 3 6 5 4 6 2 6 1 17-4 128-38 26-7 15-3 21-3 20-1 2 1 6 3 4 2 4 0 5-1 6-4 4-6 17-49 2-8 1-1 3 2 24 22 41 33 7 4 7 1 5-1 5-3 4-4 5-8 4-10 12-40 1 0 1 2 8 19 23 40 4 4 4 2 5 1 5-1 5-3 4-5 2-4 0-6 1-3 25-51 22-47 5-13 0-4zM2722 2969l-3-2-5-1-7 1-4 1-4 2-5 7-29 50-30 43-3 6-2 6 1 7 2 5 6 5 5 2 6 1 5-1 4-3 7-7 34-45 28-47 3-8 1-7-1-5-4-6zM2790 2988l1 5 3 4 5 3 5 0 4-2 4-3 17-16 3-1 2 0 2 3 12 16 8 6 5 3 5 1 13-1 18 31 4 4 5 1 4-1 4-3 2-4 0-3-3-8-16-26 0-2 0-2 11-9 5-3 3-1 3 1 3 1 16 10 7 3 4-1 3-2 2-3 1-3-1-3-2-3-16-14-8-5-6-2-4-1-6 0-8 2-9 5-20 13-3 2-3 0-3-3-12-14-6-6-7-4-8-1-4 0-5 2-5 3-5 3-21 20-2 4zM1586 2718l-6-1-7 1-6 3-5 6-46 103-3 9 0 5 1 4 1 3 3 3 3 3 3 2 7 2 7-1 5-3 5-5 4-8 39-88 6-15 1-3 0-4-1-5-3-5-3-3zM2001 2708l-2-3-4-3-4-1-4-1-5 0-4 2-4 2-3 2-7 11-47 83-3 2-6-2-6 0-47 6-19 4-14 3-2 0 0-2 9-21 2-9 3-11 1-3 4-1 29-2 5-1 4-1 3-3 1-3 1-4-1-3-1-4-3-3-4-2-32 0-3-1-1-3 2-20-1-6-3-4-3-4-4-2-4-1-5 0-5 2-3 2-3 4-3 7-4 22 0 2-2 1-41 1-40 3-92 13-9 1-5 3-3 3-1 3-1 3 0 4 2 4 3 3 4 2 3 1 133-12 40-3 2 1 1 1-4 11-8 13-27 36-4 4-3 1-50 7-25 5-82 21-4 2-4 3-2 2-1 3 0 3 1 3 2 3 3 3 2 1 3 1 16-2 75-13 2 0-2 2-19 12-13 9-22 18-13 11-9 9-9 10-6 8-6 10-4 8-2 10-2 10 1 9 1 6 3 7 3 5 7 7 7 5 8 4 9 2 7 1 10-2 7-3 10-6 7-6 16-15 21-24 63-81 25-34 2-2 4 0 25 0 21 1 27 4 50 9 6-1 3-1 2-2 2-3 1-3 0-3-1-3-4-4-5-2-58-19-1-1 3-2 46-11 8-3 2 1 3 3 5 3 36 21 4 1 4 0 3-1 3-2 4-4 2-4 0-5-2-5-2-3-3-2-17-10-1-2-1-2 50-84 2-6 0-4-2-6zM1695 2915l-1 2-31 42-24 27-10 10-5 4-3 1-5-2-1-2-1-3 1-8 4-9 7-8 12-13 22-17 25-18 8-5zM2245 2442l-3-2-3-1-4-1-4 1-20 12-11 9-14 13-18 18-26 28-19 22-3 3-1-1-1-1-2-17 0-22 5-47 0-3-1-3-3-3-3-3-3-1-3-1-4 0-3 1-3 2-3 3-1 4-6 29-3 20-2 20 1 21 1 11 4 11 6 8 3 3 5 4 5 2 5 1 6 0 5 0 5-2 5-2 6-5 7-7 23-30 20-24 4-3 0 1 0 2-10 29 0 3 1 4 1 3 2 2 3 3 3 1 4 1 3 0 6-3 2-3 2-3 13-31 16-54 6-7 1-3 1-3 0-3-2-4zM1437 2498l-4-3-4-2-5 0-5 2-3 2-2 2-18 27-4 4-43 15-31 13-1 0 0-1 8-9 4-8 1-8-2-6-4-7-8-5-8-2-11 0-13 3-9 3-10 5-7 5-12 10-28 28-11 9-2 0-4-5-3-2-4-1-3 0-63 12-22 6-18 6-49 21-2 2-2 4 0 4 2 4 2 2 3 1 6 1 46-17 19-6 30-7 23-4 2 0-3 3-7 0-5 2-53 34-15 9-17 8-21 8-23 8-31 10-14 3-11 2-12 1-10 0-10-1-7-1-4-2-5-5-3-5-2-6-1-5 1-8 2-8 5-10 9-15 7-9 8-9 36-32 35-29 59-45 16-11 10-6 11-7 12-5 11-4 10-2 8-1 7 1 5 2 14 7 4 2 3-1 2-2 2-3-1-2-3-4-11-10-7-5-7-3-8-2-10 0-12 1-13 3-17 6-15 8-18 10-38 27-32 25-20 15-40 35-11 11-12 12-7 10-8 11-6 11-6 16-3 9 0 13 2 11 5 12 5 9 9 9 7 4 11 4 15 2 12 0 17-2 19-4 25-8 39-14 25-10 15-8 16-9 30-19 8-2 18-9 1 0 0 1-3 8-2 6 1 7 1 6 4 6 4 7 7 6 6 4 6 3 5 2 12 1 8-1 12-2 18-6 15-5 19-9 47-25 3-4 2-3 1-4-2-4-2-3-3-2-4-1-4 1-58 28-24 8-18 4-9 1-5 0-3-2-5-3-3-3-1-3 0-3 3-3 6-5 43-28 2-1 7 1 3-1 57-21 48-18 10-4 2 0 0 1-14 27-10 21-7 18-5 16-9 33 1 7 5 6 0 2-60 29-51 28-182 109-23 14-25 18-28 22-33 28-79 73-92 79-5 7-2 5 0 3 0 4 1 5 5 6 3 3 3 2 8 2 8-1 6-4 93-77 75-66 18-16 4-2 7 2 6 0 72-14 47-8 81-10 23-2 14-1 1 1-1 2-22 46-25 57-3 8 0 4 1 5 1 5 3 4 3 3 4 3 4 1 6 1 5-1 6-2 5-4 3-4 27-59 14-26 18-34 4-5 1 0 1 1 2 10 4 8 3 4 5 6 6 5 9 6 20 9-3 2-26 6-4 3-4 4-2 3-1 5 0 4 1 4 3 4 3 2 3 2 4 2 6 0 51-6 22-4 15-3 12-4 15-7 35-21 11-5 4-3 2-3 2-5 1-4-1-4-2-5-2-3-4-3-4-2-44-9-20-2-9 0-11 1-34 8-8-1-4-2-2-1 2-3 58-34 64-34 5-3 3-4 3-5 1-4 0-5-2-5-2-4-4-3-3-2-8-2-4 0-4 2-63 30-70 36-4 0-6-1-1-1 1-5 28-51 14-29 11-27 8-26 9-38 1-5 0-4-2-7-6-8-5-5-7-3-1-2 11-34 9-22 8-19 11-21 15-24 9-15 5-3 23-7 4-3 3-5 1-5-2-5-3-4-6-4 1-10-2-5zM1315 2756l-2 7-6 16-12 27-45 86-2 2-4 1-15 0-23 2-38 5-86 14-57 12-3 0 2-2 12-9 28-19 89-52 73-44 42-24 21-11 23-11 2-1zM1303 2537l-1 2-4 5-17 13-23 12-8 5-2 0 2-3 11-12 6-6 7-6 9-5 6-2 10-3 3 0zM2263 2401l-2-3-2-2-2-1-3 0-17 8-9 3-39 5-3 2-1 1-1 4 2 2 1 2 4 1 31 0 10-1 5-2 7-2 13-9 5-4 1-3zM2834 2389l-4 0-6 2-3 2-4 4-3 6-7 21 0 7 3 7 5 5 3 2 4 2 6 0 4-1 4-2 4-4 4-7 6-19 1-8-1-4-2-4-3-3-3-3zM2617 2406l-2-4-4-3-3-1-11 0-13 0-8 1-8 2-9 3-2 1 0-2 1-7 0-5-2-5-2-3-5-4-5-2-5-1-5 1-6 4-4 5-2 6-8 28-1 2-2 0-6-3-5-2-11 0-15 1-8 3-8 3-7 4-9 6-24 24-4 6-1 3 0 3 2 4 4 4 5 1 5-1 7-6 15-17 9-9 9-5 11-3 6-1 7 0 3 1 3 2 3 3 1 4-1 3-10 10-10 8-7 4-9 4-12 4-10 2-15 0-13-4-14-5-2-1 0-4 5-19 10-18 1-2 4-1 20-5 5-1 3-3 2-2 1-4 0-3-3-5-4-3-3-1-7 1-2-1 1-7-1-4-2-5-3-4-4-2-4-2-4 0-4 1-5 2-4 4-14 26-2 3-27 6-10 4-25 2-12 1-7 2-7 3-6 3-6 4-8 7-9 9-7 9-5 8-4 9-3 11 0 11 0 9 2 8 2 7 3 4 4 4 5 3 5 2 6 1 14 1 17-3 11-4 15-6 26-14 4-5 1-2 0-3-1-2-3-3-2-1-3-1-7 2-24 12-14 5-18 3-11 0-5-2-3-3-1-6-1-7 1-10 2-5 6-12 12-14 6-6 7-4 5-3 9-2 25-3 9-2 7 0 10-2 2 0 1 3-8 40-1 8 1 4 2 4 3 3 4 2 4 1 5-1 4-1 4-4 3 0 22 7 8 2 11 1 13-1 14-3 14-5 13-7 14-10 2-1 1 1 0 6 1 4 3 3 2 3 4 2 4 2 4 0 4-1 3-1 4-3 3-4 1-3 7-42 1-3 2-2 16-11 12-6 9-2 19-1 6-2 3-2 2-4 1-4zM1925 2541l-2-4-4-3-5-2-5 1-8 5-20 15-12 7-9 5-10 2-15 1-13 0-8-3-4-2-3-3-3-6 0-1 1-1 31-8 25-10 11-6 9-5 6-6 4-6 3-6 1-8-2-9-4-9-5-6-6-4-8-4-11-3-13-2-7 0-10 2-9 5-9 6-12 10-8 10-8 12-1 1-1 0-9-9-3-1-4-2-9 0-5 1-8 3-1 0-2 0-1-5-4-4 1-3 19-40 33-68 1-6 1-6-3-5-5-4-6-2-4 0-3 2-3 2-3 4-52 99-16 28-3 4-3 1-28 8-3-1 1-3 28-46 3-5 0-4-1-3-1-3-2-3-4-2-3-1-3-1-4 1-4 2-5 5-45 70-3 5-2 2-3 2-8 2-21 4-21 2-34 1-3 1-2 2-2 4 1 3 1 2 3 1 3 1 39 4 18 0 14-1 2 0 0 1 0 3-21 45-2 8 1 6 3 5 6 4 6 1 4-1 3-1 3-3 3-4 33-73 2-1 31-9 2 0 1 1-11 25-6 17-3 15-7 44 1 7 2 5 5 4 6 2 5-1 4-1 3-3 3-4 2-10 7-30 3-7 20-25 11-13 11-10 13-9 2 0-1 3-19 33-3 6-1 5 1 6 3 5 5 4 6 2 4 0 3-1 6-4 3-4 15-26 2-2 2-1 2 0 1 2 5 11 8 10 8 6 10 5 8 3 15 2 13 0 8-1 14-3 8-3 8-4 9-6 7-6 26-22 2-5zM1867 2495l1 4-2 2-6 4-9 4-25 8-16 4-2 0-1 0 0-2 2-4 9-12 10-10 8-5 8-2 8 1 10 4 4 2zM3491 2821l-1-4-1-3-3-3-3-3-6-2-8 0-229 31-217 24-95 12-110 16-209 32-68 9-41 5-2-1 0-2 5-30 1-13-1-8-2-5-2-7-4-8-6-9-9-10-14-12-8-4-10-5-11-1-6 0-1-1 6-4 63-40 6-6 3-5 1-5 0-5-2-5-3-4-5-3-5-2-5-1-5 1-6 3-82 52-90 55-39 22-36 19-2 0 1-2 15-18 9-13 43-75 13-20 4-2 29-6 44-10 5-3 6-7 17-8 9-6 8-6 12-10 30-33 24-30 9-10 14-14 34-31 35-33 34-35 20-21 24-29 34-45 34-45 2-4 2-4 0-5-1-4-3-4-4-4-3-2-5-1-5 1-5 1-3 3-4 5-47 58-3 3-1 1-2-2-2-5-6-20-2-9-3-25-1-4-2-4-3-3-4-2-4 0-4 1-4 2-2 3-1 3-1 10 1 18 1 11 2 8 4 14 11 29 0 1-1 2-25 29-31 32-46 46-28 26-17 17-13 15-19 26-8 11-23 24-9 9-10 8-9 4-13 6-28 10-14 2-1 0 0-1 3-7 1-6-1-4-2-5-3-4-5-3-5-1-6 1-4 2-4 3-22 31-4 4-28 7-26 7-19 7-69 25-72 22-2 0 0-3 21-50 1-5 0-4-2-5-3-4-4-4-5-2-5-1-5 1-5 2-4 4-6 10-42 89-37 74-33 66-1 8 2 8 3 5 6 4 7 2 7-1 6-3 5-6 25-44 15-28 25-50 13-26 2-3 2-1 7 1 10-2 86-26 77-24 15-4 2 0 0 1-32 55-5 8-68 34-23 13-19 13-18 14-15 13-15 15-14 16-4 7-2 5-1 6-1 7 1 5 3 7 0 1-1 1-302 41-191 28-154 25-173 30-225 37-182 31-96 18-25 3-22-1-10 0-4 2-5 4-2 5-1 6 2 6 6 5 25 8 9 2 10 1 11-1 16-2 73-14 41-8 361-59 166-29 86-13 106-16 196-27 373-48 217-32 228-29 268-40 75-11 80-10 178-20 59-7 52-8 190-32 5-2 5-5 2-5zM2256 2922l-3 3-70 49-4 1-25 4-5 0 0-1 30-17 74-38zM2182 2898l2 6 5 7 0 1-1 1-50 26-42 26-8 4-2 0 1-2 3-4 12-12 19-15 15-12 15-10 16-10 12-6 1-1zM2469 2881l2 6-1 9-6 30-1 11-1 1-1 1-95 11-110 15-2-1 0-1 2-1 56-36 20-13 64-46 14-9 12-6 7-2 5 0 7 1 7 4 6 4 6 7 5 6zM2841 2244l-5-1-6 1-4 2-4 5-68 137-3 7-1 5 1 5 3 6 0 1-6 4-5 5-7 10-3 8 0 7 2 5 4 5 5 3 5 2 3 0 6-1 4-2 6-6 7-12 2-6 0-6-2-5-4-6-1-1 7-5 4-6 68-142 1-5-1-6-3-4zM2922 2216l-4-2-4 0-4 1-3 1-5 5-6 11-61 129-1 7 1 6 3 5 5 3 5 2 5-1 4-1 4-3 4-5 65-138 1-6-1-6-3-5z',
      lines: [[[118.5,246.4,1.2],[115.3,244.8,2],[110,246.3,2.5],[103.3,250.9,2.7],[96.7,256.2,2.8],[92,260.9,2.8],[90,265.5,2.8],[91.5,269,2.8],[95.5,269.8,2.7],[101,268.6,2.5],[108.7,265.6,2.3],[116,261,2.2]], [[104.5,262,2],[111.5,259.4,2.3],[119.3,257.9,2.4]], [[114,262.5,2.4],[121.3,258.7,2.6],[126.5,253.8,2.5],[130.5,252.4,2.4],[131.8,253.8,2.2],[128.5,256.7,2.2],[122,260.5,2.6],[117.5,264,2.8],[119.8,267,2.7],[125.3,265.9,2.4],[132,262.6,2.2]], [[142.6,250.8,3],[138.3,257.5,3],[135.6,263,3],[134,268,2.8]], [[125,259.8,1.8],[130.7,257.5,2.2],[136.5,255.2,2.4],[143.8,253,2.6]], [[167.6,244.5,2.8],[167,245.4,2.8],[163.6,250.9,3],[163,251.8,3],[162.5,252.8,3],[159.7,259.2,3],[159.2,260.2,3]], [[152.6,253.4,1.4],[159.3,253.3,2.2],[168,251,2.4],[173,249.8,2]], [[177.6,236.9,2.8],[172.7,246.7,3.2],[168,255.5,3.3],[166.3,263,3]], [[167.3,259,2.4],[171.5,253.6,2.8],[175.8,250.9,3],[176.6,252.8,3.2],[173.8,258,3.2]], [[176.5,254.5,2.8],[183.3,253,2.8],[187.8,250.8,2.6],[187.4,248.2,2.6],[183.3,247.5,2.6],[179.6,251,2.7],[178.9,255.5,2.8],[181.3,258,2.8],[186.5,257.8,2.8],[191.3,254.4,2.4]], [[210.7,245.6,2.8],[210,251,3.2],[210.4,255.5,3.4],[212.5,256.3,3.4],[216,252.3,3.2],[220.4,247.5,2.8],[223.6,245,2.4]], [[222.6,246.2,2.8],[222.4,246.8,2.8],[221.2,250.6,3],[221,251.2,3],[220.9,251.6,3],[219.9,254,2.8],[219.8,254.4,2.8]], [[219,241.7,1.2],[223,241.4,1.6],[225.6,240.2,1.4]], [[234.8,243.2,1.8],[230.4,243.9,2],[227.3,246.7,2.2],[226.1,249.8,2.2],[227,252.7,2.2],[231,252.7,2],[235.6,250.6,1.8]], [[241.6,239.4,3.4],[241.3,240,3.4],[239.3,243.6,3.2],[239,244.2,3.2],[238.9,244.8,3.2],[238.1,248.2,3],[238,248.8,3]], [[235.8,243,2],[244,241.2,2.2]], [[239.5,248.4,2.4],[243.5,249.5,2.4],[248,248.3,2.4],[251.4,245.2,2.2],[250,242.8,2],[246,243.4,2],[242.4,246.8,2.2]], [[254,239.4,3.6],[253.9,240,3.6],[253,243.4,3.8],[252.9,244,3.8],[252.8,244.5,3.8],[252.5,247.9,3.4],[252.4,248.4,3.4]], [[253.5,243.5,2.6],[257.3,241.3,2.6],[260.6,241,2.4]], [[262.8,236.2,2.6],[263.2,240,2.8],[264.6,244,2.8]], [[272.3,236.8,3.4],[267.9,242.5,3.6],[262.3,249.2,3.8],[255.4,256.2,3.8],[249.6,261.7,3.6],[245.8,266.5,3.4],[241.3,270.8,3.4],[236,273,3.4]], [[283.5,225.8,3],[276.6,240,3.2]], [[275.8,243.2,3.8],[275.2,244.2,3.8]], [[291.5,223,3.2],[285,236.8,3.2]], [[283.2,240.8,3.8],[282.6,242.8,3.8]], [[77.3,311,4.2],[86.7,303,4.4],[95.3,295.3,4.6],[103,289.3,4.6],[114,282.7,4.6],[125.3,276,4.6],[134.8,271.2,4.6]], [[135,271.5,4.6],[132.7,279.3,4.6],[127.6,289.3,4.6],[123.3,297.3,4.6],[119.8,305,4.4]], [[98.5,295.2,3],[108.7,293.2,3.2],[122,291.4,3.6],[130,291.8,4]], [[145.3,285,3.8],[136.7,289.5,4.2],[130.6,293.4,4.6],[134,296.5,4.4],[140,295.5,4.2],[146.4,296.2,3.4]], [[146,296.4,3.2],[139.5,299.3,4.2],[130.8,301,3.4]], [[157.9,273.6,3.8],[153.2,284.2,3.8]], [[162,277,2.6],[174.7,275.6,3],[187,275.2,2.4]], [[182.2,271.6,3.4],[181,278.5,3.8],[176.7,285.3,4.4],[172,291.8,4.2],[167,298.2,4],[162.8,302,3.8],[159.8,300.5,3.6],[160.6,296.6,3.4],[166,291.6,3.6],[174,286.8,3.6],[182.5,283,3.4],[190.5,281.3,2.6]], [[159.3,288,2.4],[171.3,285.6,3.2],[182,285,3.4],[191.5,287,2.2]], [[198.6,272,4],[193.3,281,3.8]], [[192.8,281.6,2.8],[196.6,283.8,2.8]], [[207.4,273.5,3.8],[203.3,282.7,4.2],[199.3,290.7,4.2],[196,297,3.8]], [[206.5,281.3,3],[214.7,278.8,3.2],[224.7,275.5,3.6],[232,274,3.8],[238,272.8,3.6]], [[232.6,270.2,3.4],[227.3,278.5,4],[223.3,285.3,4],[220,289.6,3.6]], [[224,284.5,3.4],[213,290.5,3.8],[206,297,3.8],[208.6,299,3.8],[215.5,295.2,3.8],[228,288.7,3.8],[238,282.7,3.8],[249,275.8,3.8]], [[219.5,298.3,2.8],[231.3,290.5,3.4],[240.8,284.2,3],[245.3,284,3],[248.6,288,3.2],[248,293.5,3.4]], [[66.5,322,3],[71,322.4,3.8],[82,320.4,3.8],[102,317,3.9],[122,313.7,3.9],[142,310.3,4],[165.3,306.8,4.2],[194.7,302.8,4.4],[214.7,300.2,4.4],[234.7,297.4,4.2],[257.3,294.6,4],[292.6,289.4,4],[323.2,285.8,4],[347.5,282.2,3.2]], [[215.4,307.4,2.4],[222,308.8,3.2],[228,308.6,3]], [[227,309.5,3.6],[220.4,312.6,4.2],[212.9,317.2,3.8]], [[213.5,317.4,3.2],[221.6,314.6,4],[231,312,4],[237.5,311.6,3.6]], [[239.8,303,3.4],[239.7,303.5,3.4],[238.9,306.9,3.8],[238.8,307.4,3.8],[238.6,308,3.8],[237.5,311.8,3.4],[237.3,312.4,3.4]], [[241,305,3.2],[241.5,305.4,3.3],[244.3,307.6,3.9],[244.8,308,4],[245.3,308.4,4],[248.5,311.2,3.6],[249,311.6,3.6]], [[250.6,301.8,3.4],[246.4,305.6,4]], [[251,302.5,4.4],[250.9,303,4.5],[250.1,306,4.9],[250,306.5,5],[249.9,307,4.8],[249.5,310.5,3.8],[249.4,311,3.6]], [[252.8,303,3],[253.1,303.6,3.1],[254.9,307.4,3.5],[255.2,308,3.6],[255.4,308.5,3.6],[257,311.5,3.2],[257.2,312,3.2]], [[262.2,300,3.8],[261.9,300.7,3.8],[260,304.8,3.8],[259.7,305.5,3.8],[259.4,306.2,3.8],[257.3,310.7,3.4],[257,311.4,3.4]], [[271.2,298.6,4],[270.9,299.2,4],[268.6,303,4],[268.3,303.6,4],[267.9,304.2,4],[265.2,307.8,3.6],[264.8,308.4,3.6]], [[278.5,301.6,2],[274.4,304.9,2.4],[272.6,307.6,2.6],[275.6,309.7,2.6],[281,310.6,2.6],[289,309.2,2.8],[298.5,306.6,3],[305.6,304.2,2.6],[306.8,302.4,2.4],[304,300.6,2],[298.2,299.6,1.6]], [[280.2,298.8,2.4],[283.5,296.4,2.4],[286.8,299.4,2.6],[291.4,296.9,2.2],[294.6,298.6,1.8]], [[282.4,302,2],[284.2,303.2,2]], [[289,300.4,2],[290.6,303.2,2]], [[297.6,300.6,2.4],[296.8,304,3],[294.5,306.4,3]]] },
    'EX7-036 P3': { box: [208.5, 249.6, 356.0, 374.8], hero: 42, fine: .62,
      d: 'M2754 3551l-1-2-2-2-12 1-20 3-3 2-1 3 2 3 3 2 16-2 15-3 3-2zM2824 3503l-3-2-3 0-17 11-33 23-2 4 0 2 0 1 2 2 3 1 5-3 45-32 3-4 0-2zM2884 3428l-2-2-3-1-6 3-25 15-2 3 0 4 2 2 3 0 15-8 17-11 1-2zM3145 3288l-1-2-2-1-3-1-2 1-69 23-67 26-5 3-1 2 0 2 1 2 2 2 4 0 70-22 69-27 4-3 1-2zM3504 3229l-3-4-5-3-5-2-6-1-5 0-6 2-4 2-4 4-59 60-26 27-13 16-12 16-21 27-33 47-3 7 0 5 2 7 5 4 5 3 81 7 27 4 32 6 3 1-1 3-29 38-22 24-23 25-63 63-4 1-44 0-61 2-2-1 0-3 24-63 18-42 32-75 1-6-1-6-3-4-5-3-5-2-5 0-48 6-27 4-25 7-29 9-2 0-1-1 35-61 20-37 22-47 27-63 1-6-1-6-3-5-4-4-6-3-6 0-6 2-4 3-3 3-3 5-31 65-28 56-60 111-3 8 0 7 3 6 5 5 6 2 7 1 5-2 8-6 4-2 40-15 24-7 18-4 34-3 11 0 1 1 0 2-28 55-11 25-9 23-21 68-2 4-4 2-42 3-31 4-17 3-26 5-2 0-1-2 4-94 1-80-1-6-2-5-4-3-5-3-13-1-5 1-54 22-20 10-15 11-2 0-1-1 11-43 18-63 10-32 17-48 4-13-1-7-1-5-4-5-5-4-6-2-5 0-6 1-5 3-3 2-3 4-5 11-22 59-12 39-10 36-9 42-3 22-4 37 0 5 1 4 2 4 3 3 3 2 3 1 4 1 7-1 5-3 6-7 25-22 8-7 9-6 11-6 17-5 28-8 1 0 1 4-5 59-2 47-2 48 0 7 1 6-1 2-2 1-87 30-59 24-18 8-3 3 1 4 4 2 4-1 73-17 93-21 41-8 30-4 32-3 58-4 51-2 75 0 67 3 39 2 36 4 28 4 73 12 4 0 4-2 3-4 1-5-2-4-4-4-75-28-27-8-26-6-38-4-27-2-2 0-1-1 2-3 35-33 27-26 19-22 19-24 30-44 3-6 1-6-1-5-2-3-4-4-5-2-56-7-77-9-2-1 0-1 26-30 33-35 97-96 5-9 1-8-1-8zM3474 2498l-3-2-5 1-84 22-33 10-49 16-40 16-55 23-53 25-54 28-52 31-90 58-90 58-70 46-28 19-60 43-77 59-60 49-29 25-13 13-3 2-2 0-83-52-57-34-26-15-110-61-31-19-49-32-74-50-3-1-2 0-3 2-1 2 2 3 10 8 3 3 78 114 22 23 99 107 22 24 89 115 0 2-1 3-31 41-7 10-8 15-15 30-9 24-3 12-3 17-2 15 0 8 1 13 2 12 3 15 3 9 5 13 6 12 6 8 10 11 10 10 15 13 12 7 11 5 39 15 4 1 4-1 4-3 3-3 8-31 5-10 3-2 2 1 13 16 9 8 12 8 17 9 0 1-5 2-3 2-2 4 0 3 3 5 20 18 1 3-3 2-41 20-4 3-2 5-9 28-1 3 0 3 2 3 4 3 23 6 3 1-1 4-14 20-1 4 2 4 3 2 3 1 33-2 4 1 2 1 1 2 7 20 2 3 2 2 3 0 3 0 29-13 10-1 3 0 1 4-9 77 0 4 1 3 2 2 3 3 5 2 6-1 5-3 3-5 20-88 2-2 2-1 9 0 3-2 15-17 3-1 2 1 16 21 3 1 4 0 43-22 34-21 4-2 29-3 3-1 47-37 2-2 1-2 0-3-2-2-1 0-3 0-13 7-37 22-36 9-71 41-1 0-2-1-17-22-2-2-3 0-3 0-2 2-17 17-5 3-3 1-3-1-6-6-5-3-4-1-5 0-4 2-4 2-3 3-4 6-2 1-18 3-22 9-1 0-1-1-7-19-1-2-2-2-5-2-20 1-4-1 0-1 1-2 11-16 1-4-2-4-5-3-27-7-2-1-1-2 4-14 2-3 1-2 53-25 4-4 1-4-2-4-17-17-1-2 1-1 24-3 18 1 38-1 3-2 3-2 4-11 5-13 2-2 4-1 21 7 3 0 3-1 3-5 14-29 3-3 3 0 20 8 4 0 3-2 2-1 8-14 1-1 3 0 4 3 23 21 3 1 2 0 3-1 55-38 1-3 0-3-1-3-3-2-4 1-47 32-4 1-3-1-29-31-2-1-3 0-6 2-2 0-7-3-3-2 0-2 44-48 1-3 0-2-1-2-2-3 43-5 3-1 2-2 1-2 0-3-1-3-4-3-75-38-4-3 0-1 3-3 51-35 3-3 0-3-1-2-3-2-2 0-4 2-64 42-4 1-21 5-1-1-1-6 8-116-1-4-2-2-2 0-1 0-2 1-2 4-7 111-1 5-1-1-8-102 0-5-2-4 0-2 4-3 149-105 4-3 1-3 1-1-1-5 1-2 39-28 3-3 2-3 0-2-1-2-3-2-2-1-73-5-8-2-13-10 0-2 5-7 2-3-1-3-3-6 1-2 6-5 9-7 19-14 35-22 24-14 30-15 16-7 27-12 33-12 37-14 35-11 18-6 31-7 26-6 17-2 34-4 29-2 0 1-3 4-98 114-4 1-2 2-68 94-3 2-5 2-4 1-2 3-1 3 1 4 1 3 2 2 4 1 32 2 127 8 120 18 4 1-1 1-2 2-38 22-35 18-29 13-54 23-37 13-85 30-5 3-2 2 0 3 0 1 2 2 2 1 8 2 52 16 13 5 11 6 43 28 8 4 3 0 2-1 1-1 0-2-3-3-24-19-6-5-1-3 0-4 3-3 82-54 6-5 3-3-1-3-3-1-33-6-2-1 1-1 46-21 51-26 49-28 7-3 4-4 1-3 0-3-2-3-3-3-3-1-150-26-14-1-6-4-12-6-3-3-1-2 0-2 5-5 86-62 5-4 1-2-1 0-6 0-133 25-1-1 3-5 127-158 2-3 1-3 0-3-2-3-4-3-4-1-38 1-24 0-29 1-25 3-14 2-42 8-23 5-23 7-22 7-26 10-26 10-23 10-25 13-26 14-2 1-1-1 7-5 18-12 25-15 20-10 42-20 38-14 26-9 23-6 49-13 21-3 54-4 14-2 12-2 12-5 12-6 13-10 9-10 6-7 10-16 25-44 9-15 17-22 8-9 17-18 11-8 25-18 22-14 73-41 4-4 1-4-1-3zM2763 3345l-52 53-3 4 0 4 2 4 19 11 0 3-2 3-2 1-1 0-22-6-3 0-3 1-4 4-13 30-3 4-1 1-3-1-20-6-3 0-2 0-4 4-12 22-3 2-4 0-18-1-17-2-27-7-24-9-12-6-9-6-10-11-9-12 0-3 5-7 2-3 2 0 79 13 3 0 2-1 4-3 2-4-1-35 0-3 2-1 110 10 4 0 3-2 2-3 1-3 0-3-19-27-1-3 0-1 8-1 56-5zM2574 3251l1 4 0 57-4 2-33 10-3 0-1-1 1-2 25-52 7-11 5-6zM2657 3172l1 2 3 100-1 16-3 2-27 6-41 11-3 0-1-2 0-65 1-4 5-7 19-20 3-2 0 3-4 40 1 7 2 3 2 3 4 2 3 2 3 0 4-1 3-1 3-2 4-6 1-7-10-56 0-3 1-3 4-3 22-15zM2801 3007l1-1 26 2 12 2 2 1-3 3-14 8-4 1-4-2-14-12zM2120 2809l4 2 51 38 41 28 32 19 102 56 47 27 114 71 2 2-1 3-20 23-23 27-2 1-2 0-146-130-31-26-140-114-14-12-13-13zM3408 2531l-2 2-24 14-24 16-18 13-17 16-22 26-14 18-6 10-24 43-13 20-12 14-11 9-6 3-7 3-18 5-21 3-42 3-16 2-40 9-39 11-27 9-39 15-37 16-35 18-13 7-30 20-14 10-10 9-26 25-38 39-10 12-15 30-1 3 0 2 4 7-1 2-18 14-18 13-17 11-17 9-12 6-11 4-31 9-22 8-10 5-8 4-10 8-15 14-35 41-2 4 2 3 2 2 1 1 2 0 3-2 6-6 32-34 7-6 3-3 41-11 29-10 24-10 56-29 2-3 2-3-1-2-2-4 1-2 23-17 15-15 2-1 0 1 1 1 1 4 1 2 2 1 6 2 3 2 19 19 1 2 0 1-6 2-8 4-102 60-8 6-88 71-16 14-15 17-48 59-6 8-3 5-25 65-4 9-1 3 1 3 3 2 3 1 3-1 94-27 45-13 42-10 59-12 3 0 56 30 2 1 1 1-7 1-92 6-5 1-3 2-1 3-1 3 0 3 19 26 1 2-2 0-101-10-5 0-4 3-2 5 1 33 0 3-1 1-4 0-70-14-4 0-3 1-2 1-3 3-34 50-2 4-2 13-1 2-1 0-3 0-18-8-17-10-14-11-9-8-7-8-9-13-4-9-4-9-4-19-2-17 0-14 1-8 3-21 9-28 10-24 10-20 18-27 51-69 29-36 22-27 23-26 23-23 19-17 55-46 56-44 57-43 49-34 34-23 44-28 79-50 94-60 48-29 42-23 54-26 65-28 34-13 3-1 0 2-42 51-22 29-9 9-10 7-7 4-10 4-22 6-19 3-45 7-25 5-4 2-1 2 0 2 2 3 3 1 78-11 27-5 11-3 10-4 9-4 7-5 8-6 6-6 6-7 18-24 16-18 39-48 2-6 34-11 49-15z',
      lines: [[[209,278,2],[221,290,5],[233,302,8],[246,315,10]], [[209,278,1],[222,287,1.5],[238,296,1.5],[252.5,305,1.5]], [[347,250.4,1.6],[330,255.5,1.8],[312,263.5,1.7],[295,274,1.6],[278,285,1.5],[262,297,1.6],[252,306,1.8],[242,318.5,2],[237,326,2.4],[234.6,334,2.8],[235.8,341,2.8],[240,345.8,2.8],[245.8,348.6,2.4]], [[347,250.6,1.4],[336,257,1.5],[330,263,1.4],[322.5,273.8,1.4],[310,276,1.3],[297,280,1.3],[285,286.5,1.4],[276,295.5,1.6]], [[331,256,1.4],[326,262,1.4],[320.5,267.6,1.3],[308,270,1]], [[252,314.5,1.2],[258,308.5,1.5],[267,305,1.4],[274,300.5,1.5],[277,297,1.6]], [[257,309.5,1.1],[264,307.4,1.2],[272,303.4,1.2]], [[274.5,298.5,1.6],[278,294,2.4],[288,287.5,3],[300,282.5,3.2],[311,279.7,2.6],[322.5,278.8,1.8]], [[322.5,278.8,1.8],[309,295,2.6]], [[309,294,3],[303,303,4],[324,293.5,6]], [[322,294.5,4],[303,302.5,6]], [[302,302.8,1.8],[303.9,302.9,1.8],[316.1,303.5,2.2],[318,303.6,2.2],[319.8,303.9,2.2],[331.2,305.7,1.8],[333,306,1.8]], [[333,306,1.6],[325,310.5,1.5],[315,315,1.5],[302,319.5,1.2]], [[301,319.5,2.5],[312,318,8],[322,316,3]], [[309,321,3],[316.5,326.2,2]], [[247,335,4],[252.5,327,7],[261,318,8],[272,309,7],[283,303,5]], [[277,299,1.2],[277.6,299.5,1.3],[281.4,303,1.7],[282,303.5,1.8],[282.5,303.2,1.7],[286,300.9,1.3],[286.5,300.6,1.2],[285.4,300.5,1.2],[278.1,299.9,1],[277,299.8,1]], [[247.5,335,1.4],[262,330.8,1.4],[272,328.6,1.4]], [[272,328.6,1.3],[273.1,329.2,1.3],[279.9,332.6,1.5],[281,333.2,1.5],[279.4,333.3,1.5],[269.6,334.1,1.8],[268,334.2,1.8],[268.4,334.7,1.8],[270.6,337.9,1.6],[271,338.4,1.6],[269.5,338.3,1.6],[260.1,337.3,1.8],[258.6,337.2,1.8],[258.6,337.8,1.8],[258.8,341.4,1.8],[258.8,342,1.8],[257.7,341.8,1.8],[251.1,340.6,2],[250,340.4,2],[249.6,341,2],[247,344.9,2.2],[246.6,345.5,2.2],[246.5,345.9,2.2],[246.1,348.2,2],[246,348.6,2]], [[272,328.4,1.2],[278.5,324,1.1]], [[262.2,319,1.2],[262.4,325.4,3]], [[266.4,317,1.2],[267,328.8,1.8]], [[269.2,316,1],[268.4,328.6,1]], [[258,323.5,1],[258,331,1]], [[248.5,343,2],[252,346.8,2.2],[258,349,2.4],[263.4,349.4,2]], [[263.4,349.4,1.8],[263.6,349,1.8],[264.8,346.6,1.5],[265,346.2,1.5],[265.4,346.3,1.5],[267.6,347.1,1.5],[268,347.2,1.5],[268.2,346.7,1.5],[269.8,343.5,1.6],[270,343,1.6],[270.4,343.1,1.6],[272.6,343.9,1.8],[273,344,1.8],[273.2,343.7,1.8],[274.3,341.8,1.6],[274.5,341.5,1.6],[274.9,341.9,1.6],[277.6,344.6,1.3],[278,345,1.3],[278.7,344.5,1.3],[282.8,341.7,1.2],[283.5,341.2,1.2]], [[276.6,335,1.1],[276,335.7,1.1],[272,339.8,1.3],[271.4,340.5,1.3],[271.8,340.7,1.3],[274.6,342.3,1.3],[275,342.5,1.3]], [[285,344.8,1],[288,343,1]], [[258,349.4,1.8],[257.5,349.5,1.8],[254.1,349.9,1.6],[253.6,350,1.6],[254,350.4,1.6],[256.4,352.6,1.6],[256.8,353,1.6],[256.1,353.3,1.6],[251.7,355.5,1.6],[251,355.8,1.6],[250.9,356.2,1.6],[250.1,358.6,1.6],[250,359,1.6],[250.5,359.1,1.6],[253.5,359.9,1.6],[254,360,1.6],[253.7,360.4,1.6],[251.9,362.8,1.6],[251.6,363.2,1.6],[252.1,363.2,1.6],[255.5,363,1.5],[256,363,1.5],[256.1,363.4,1.5],[256.9,365.6,1.5],[257,366,1.5],[257.4,365.8,1.5],[259.6,364.8,1.5],[260,364.6,1.5],[260.8,364.5,1.5],[265.6,364.1,1.5],[266.4,364,1.5],[266.7,363.7,1.5],[268.3,361.9,1.3],[268.6,361.6,1.3],[268.9,361.9,1.3],[270.5,364.2,1.3],[270.8,364.5,1.3],[271.3,364.2,1.3],[274.5,362.5,1.6],[275,362.2,1.6],[275.4,361.9,1.6],[278.2,360.3,1.4],[278.6,360,1.4],[279,359.9,1.4],[281.6,359.5,1.8],[282,359.4,1.8],[282.6,359,1.7],[286.4,356.4,1.1],[287,356,1]], [[272,355.6,1],[275,355.2,1]], [[277,354,1],[282,350.5,1]], [[263.6,364,3.6],[262,373.5,2.6]], [[297,328.6,4.2],[294,337,4.4],[291.6,346,4.2],[290.4,352.4,3.4]], [[290.6,352.6,2.6],[296,348.4,2.2],[302.8,345.8,2.8]], [[303.8,346,3],[303.4,355,3.6],[303,364,3.6]], [[300,334,1.1],[300.8,333.7,1.1],[306.2,331.9,1.5],[307,331.6,1.5],[307.8,331.3,1.5],[313.2,329.3,1.2],[314,329,1.2]], [[321.6,322.6,3.6],[316,334.5,4],[309.4,346.4,3.6]], [[309.6,346.6,2.4],[318,343.8,2.2],[326.4,342.8,2.6]], [[326.6,343,2.8],[322,353,3.4],[318.6,362.5,3]], [[348.4,324.4,5],[339,334,4.6],[331.6,343,3.4]], [[331.8,343.4,2.6],[340,344.2,2.4],[348,345.4,2.8]], [[348,345.6,2.8],[342,353.4,3.2],[332.4,363,2.8]], [[284.8,371.6,1],[295,368.4,2.6],[308,365.2,3.8],[325,364,4.2],[342,364.6,4.2],[355,367.6,2]]] },
    'BT18-011 P1': { box: [17.2, 149.9, 158.4, 304.8], hero: 12,
      d: 'M791 1499l-5 1-3 2-2 3 0 4 9 95 4 81 1 17 3 26 0 10-2 5-3 4-10 12-12 13-10 8-31 19-5 4-1 3 1 4 5 5 5 3 5 1 4 0 40-12 15-4 3 0 3 0 2 2 1 3 1 6-1 8-8 22-11 27-19 30-3 7 0 4 0 6 5 17 0 5-1 6-4 7-24 26-8 8-5 4-6 2-20 0-108-4-138-2-11 1-14 5-7 4-1 1-1 3 0 2 3 3 3 4 4 2 7 3 28 8 19 4 81 9 13 3 30 9 55 17 7 4 57 44 8 7 11 11 13 17 9 11 0 2 0 1-4 3-36 9-36 7-16 3-2-1-1-9-2-6-3-6-6-5-5-4-9-3-9-1-9 0-18 2-19 4-35 8-36 9-58 18-50 17-52 20-50 21-47 22-40 20-52 29-4 3-1 4 1 4 3 3 4 1 4-1 175-73 60-23 44-15 55-16 42-11 36-7 23-3 8-1 0 1 0 1-9 7-4 6-2 7 1 5 3 7 6 5 7 2 9 0 30-5 46-10 38-9 38-11 2 0 6 3 4 0 20-3 4-1 3-2 3-5 4-6 4-3 27-8 27-8 17-4 10 0 3 0 2 2 2 4 0 3-2 3-9 9-4 5-2 4 0 5 2 5 5 4 4 2 7-1 3-2 12-9 7-6 5-7 3-6 0-9-3-12-5-10-7-7-6-4-6-3-5 0-10 0-19 4-40 11-3 0-1-1 0-2 14-31 12-26 4-9 6-6 19-14 3 0 37 8 37 11 23 8 59 22 25 10-2 1-19 2-16 4-19 6-21 9-12 7-12 7-10 9-13 13-21 24-13 18-16 26-7 8-6 7-8 7-14 9-6 3-3 0-6-3-5-2-10 1-4 1-4 3-4 3-4 7-2 1-1-1 1-3 20-27 5-10 5-8 1-5-1-4-4-5-4-2-7-1-5 3-68 53-4 2-1-1 1-2 10-27 1-6 0-5-2-4-2-4-4-4-4-2-4-2-6 0-5 1-6 3-13 14-3 2-1-1-1-4-1-3-2-3-4-2-3-2-4 0-4 0-3 2-10 7-39 34-23 18-20 15-223 155-97 70-28 18-21 10-10 4-6 2-7 0-7-2-4-2-3-4-2-4-1-4 2-10 5-14 9-17 19-31 12-16 36-41 2-3-1-3-3-1-3 0-4 2-35 33-12 11-11 13-15 20-10 17-8 14-6 14-1 8 0 11 1 7 3 6 3 6 4 5 5 4 10 6 5 2 6 1 8 1 7-1 15-3 13-5 16-8 19-10 25-16 81-57 89-60 76-52 52-36 30-23 1 0-1 2-10 19-1 5 0 4 2 6 4 6 5 3 6 2 4 0 4-1 6-3 35-35 2-2 0 2-2 6 0 4 0 4 2 4 2 4 4 4 5 2 4 1 7 0 6-4 29-25 5-4 1 1 4 5 4 3 8 4 11 2 17-3 2 1 0 1-16 24-11 15-6 8-8 8-8 7-33 26-3 4-1 4 1 5 4 3 5 2 5-1 37-15 13-6 15-11 16-15 1 0 1 0 8 209 1 75 0 9 0 70 1 9 0 87 2 61 5 111 2 12 1 5 3 3 3 4 4 3 5 1 5 1 8-2 7-4 5-6 2-8 5-85 2-71 0-79 0-7-1-34-2-100-3-96-9-176 1-7 1 0 3 2 25 22 11 12 9 12 14 23 11 21 5 13 9 28 3 5 4 4 7 3 7 0 6-3 5-6 3-6 3-27 1-10-1-9-1-8-3-9-4-9-5-11-8-12-8-12-9-11-16-15-7-6-8-5-15-8-43-20-1-1-1-3-1-3 1-2 5-1 30 2 43 5 16 1 12 0 24-4 6-1 2 1 1 2 6 12 3 6 3 4 4 3 5 3 8 3 8 2 7 0 9 0 6-1 5-2 6-4 5-5 6-7 3-6 3-7 1-2 3 0 8 2 81 26 26 9 27 13 53 27 185 100 72 37 6 2 5-1 4-5 1-5-2-4-3-4-41-31-26-18-36-22-37-21-132-71-25-13-22-11-36-14-34-11-46-12-18-4-42-5-6-2-9 0-3 1-2 1-4 4-2 5 1 6 2 3 4 3 17 5 3 3 1 3-2 4-4 3-4 2-5 0-7-2-4-2-3-3-6-13-4-6-7-7-8-3-7-2-8 0-26 2-10 0-47-7-2 0 1-2 9-8 11-10 7-10 22-33 16-19 16-17 10-8 17-10 15-7 17-6 19-5 20-2 19-2 57-2 8-1 7-4 7 2 14 7 12 9 11 11 7 9 4 9 2 8 1 35 1 9 3 6 5 4 5 3 6 2 7-1 7-3 5-5 4-6 1-5 1-31 0-8-1-13-4-14-7-16-8-12-13-15-12-11-13-11-16-9-13-7-18-7-16-5-20-4-46-7-23-4-37-10-64-18-79-19-3-2-1-2 1-3 13-30 2-10-2-11-2-6-6-6-12-11-2-3-1-2 1-5 7-11 4-10 4-26 0-6-2-7-4-14-5-9-4-4-13-10-5-5-3-7-3-18-2-7-6-8-16-16-2-4-1-4 0-7 16-40 2-10 3-30-1-17-7-46-2-7-5-13-15-29-7-12-32-42-6-5-4-1zM676 2022l3-1 96 15 8 2 1 2 1 1-3 6-13 14-5 3-4 0-6-2-30-17-40-19z',
      lines: [[[42,200,4],[55,201,5],[70,203,9],[86,206,12]], [[79,149,3],[82.5,158,9],[83.5,168,10],[82.5,176,7],[83,186,18],[84,196,19],[83,206,15],[81,219,6]], [[72,181,4],[82,177,5]], [[89,202.6,3.4],[98.7,205,3.4],[109.3,208.4,4.4],[118.7,210.6,5.4],[124.6,213.6,5],[128,218,4.6],[128.3,223.4,4.4]], [[119,213,3.4],[108.5,213.2,4.4],[101.5,215.8,4.8],[96.6,220.6,4.8],[92.6,226.2,4.6],[86.5,230,4]], [[18,232.6,1.6],[28.6,227.6,2.6],[40.8,222.6,2.8],[53,218.7,3],[63.5,216.6,3.4],[66,218.2,3.6],[63,220.8,3.4],[69.6,219.8,3.2],[78.4,217.6,3],[87.4,214.8,2.8],[92.8,213.8,3],[94.4,216.4,3],[92.4,218.6,2.6]], [[29.2,240.6,1],[23.6,246.6,1.8],[20,253.4,2.4],[22.4,256.8,2.8],[28.6,254.8,3],[40.8,246.4,3.3],[53,238,3.5],[64.6,229.8,3.4],[72,223.4,3]], [[72,223.4,3],[71.3,224.7,3.1],[67.1,232.7,3.7],[66.4,234,3.8],[67.6,232.7,3.8],[75.3,224.7,4],[76.5,223.4,4],[76.1,224.6,4],[73.4,231.8,3.8],[73,233,3.8],[74.5,231.8,3.7],[83.9,223.8,2.7],[85.4,222.6,2.6]], [[84.6,223.8,2.8],[79.4,230.6,4],[85,230,4.4],[91.5,230.4,3.6],[98,231.2,3.4],[103,231,3],[105,234,3],[108.3,234.4,2.8],[110,232,2.4],[107.6,229.8,2]], [[85.6,232,4.6],[80.5,238.8,3.8],[74.6,242.6,2]], [[88,234.4,3],[94.6,239,5],[98.6,245,5.4],[99.4,250,3.6]], [[86,228.6,4.6],[86.2,240,5.4],[87,260,5.6],[87.4,285,5.8],[87.4,302.6,4.4]], [[107,230,2.4],[115,231.8,3.4],[125,235.2,3.6],[138,242,3.6],[149.6,248.4,3.4],[157.4,253.2,2]]] },
    'BT18-023 P1': { box: [227.9, 190.3, 378.9, 313.1], hero: 4,
      d: 'M2925 2666l-4 6-2 5 0 4 1 4 1 4 6 7 62 60 9 8 6 3 7 0 5-2 6-4 3-4 2-5 0-6-1-5-4-6-17-17-44-42-13-12-6-2-6-1-6 2zM3133 2580l-3 3-2 4-1 4 0 4 1 4 1 3 5 7 59 59 6 2 6 1 7-2 5-4 4-4 1-3 1-5 0-4-1-4-2-4-9-10-48-47-7-6-5-2-7-1-6 2zM3209 2527l-3 2-3 4-1 4-1 4 1 8 6 9 57 74 5 6 6 4 6 1 7-1 5-3 6-6 2-7 0-4-1-4-2-4-3-4-63-82-5-3-6-2-7 1zM3408 2332l-3-5-5-4-6-3-6 0-61 7-17 3-22 5-62 18-32 11-34 12-19 7-34 15-52 24 0-1 71-72 42-45 3-5 2-6 0-7-1-6-4-6-7-6-7-3-8 0-84 25-25 8-26 10-29 13-24 13-53 31-3 2-3 3-1 4-1 4 1 4 2 4 3 4 3 2 5 1 4 0 14-6 40-18 37-16 34-12 22-7 1 1-107 106-126 123-5 7-3 7 0 6 2 7 2 3 3 4 7 5 5 1 5 0 3-1 4-1 5-3 9-7 57-36 56-35 83-46 59-31 31-13 29-12 32-11 47-16 34-10 33-9 57-11 12-3 4-2 3-3 2-3 2-3 2-4 0-5 0-3zM3700 1910l-4-4-5-2-7-1-5 1-103 27-45 13-40 13-41 16-41 17-118 49-49 19-88 33-47 20-58 28-51 27-72 39-63 37-4 1-1-1 1-2 24-52 22-54 42-111 1-6-2-8-3-5-4-5-7-3-6-2-6 0-7 3-4 2-3 4-5 8-41 100-25 56-31 59-45 83-41 29-43 29-90 56-44 29-64 47-48 39 0-2 3-8 82-264 2-7 0-7-3-7-4-5-5-5-7-3-8 0-6 2-5 3-6 6-4 9-87 259-100 235-2 9 1 8 3 8 6 6 4 3 5 2 9 1 5-1 6-2 4-2 4-4 3-4 5-10 54-81 23-32 12-15 15-16 22-21 21-18 39-32 59-44 30-20 92-59 3-2 1 0 0 2-44 92-20 41-58 110-24 48-16 33-19 42-3 3-42 28-35 25-35 28-34 28-41 37-48 47-2 3-1 4 1 4 1 4 4 3 4 2 5-1 4-2 102-79 67-49 23-15 1 0 0 3-57 136-42 104-1 7 1 6 2 7 5 5 5 4 6 2 6 1 7-1 5-2 4-3 5-5 3-5 73-169 59-141 4-4 21-12 42-21 31-13 23-8 19-6 16-3 14 0 6 1 4 1 2 1 2 3 2 4 1 4 0 7-2 10-4 14-4 10-10 21-17 28-17 27-21 29-101 129-3 5-2 6-1 6 1 6 1 5 4 6 4 3 5 3 6 2 9 0 7-3 15-10 111-66 117-70 47-26 63-32 59-27 64-29 112-49 64-28 118-48 103-39 2-1 2 1 2 3 53 117 3 6 6 5 7 4 7 1 8-2 6-4 5-7 2-7-1-9-10-23-44-92-3-7 1-2 3-1 48-17 3 0 1 3 62 163 4 8 3 4 4 4 4 2 5 2 4 0 4 0 6-2 4-3 5-5 3-6 1-7-1-7-65-167-1-4 2-2 107-37 33-12 7-5 3-4 1-4 1-4 1-4-1-4-1-4-4-7-5-5-8-3-8 0-7 2-135 44-3 1-2 0-1-3-74-189-4-5-4-4-4-3-7-1-5 0-5 2-4 3-3 2-3 5-1 5-1 4 1 5 3 11 68 178 1 3-1 2-54 19-3 0-1-1-3-5-59-124-5-6-6-3-8-1-6 2-6 4-4 6-2 8 1 6 56 124 1 4-1 1-97 37-75 30-176 75-89 39-56 26-74 34-44 23-61 34-75 45-1 1 0-3 28-38 22-34 14-24 8-18 4-11 5-14 4-13 2-11 1-12-1-11-1-8-3-11-4-7-5-7-6-7-6-4-7-4-7-2-10-2-17 0-15 2-17 3-16 4-19 6-33 13-35 16-2 0-1-1 20-40 71-131 68-134 44-90 3-3 29-20 27-18 43-27 45-27 39-22 46-26 39-21 39-19 20-10 35-14 88-32 40-15 152-65 62-25 59-22 117-42 6-4 2-3 2-4 1-4 0-3-1-4z',
      lines: [[[249.2,225.4,4.8],[248.2,228.6,4.9],[241.6,248.8,5.3],[240.6,252,5.4],[239.4,254.8,5.4],[231.8,272.6,5.4],[230.6,275.4,5.4]], [[230.8,275.2,5],[240.6,260.4,6],[254,249,6],[269.3,239,5.8],[287.2,226.8,5.4],[310.4,214,5],[329.3,206.6,5],[350,198,4.8],[368.6,192,3.4]], [[292.4,201.8,4.8],[286,217.5,5.2],[276.7,236,6],[267.2,255.5,5.6],[257.7,273.6,5.4],[249.3,293.4,5.4],[242,310.6,5]], [[229.5,299,2.4],[239.8,290.2,3.6],[251.4,281.8,4],[263,275.2,4],[272.5,271.9,4],[277.6,272.6,4.6],[278.4,277.8,4.8],[273.6,287.4,5],[260.6,304.4,5]], [[260.6,304.4,4.8],[273,296.6,5.6],[291.4,286,5.4],[318.8,273.6,5.2],[345,262.9,5.2],[376.6,252,4.6]], [[291.2,237.8,3],[302,232.6,4],[315,228.8,4.6]], [[315,229,4.6],[308.3,235.4,5.4],[296.7,246.8,5.4],[284.4,258.2,4.4]], [[284.6,258,4.2],[297.7,249.4,5],[313.5,241.2,4.8],[329.3,235.8,4.6],[339,234,4]], [[293.8,268,3.8],[300.8,274.8,3.8]], [[314.6,259.4,3.8],[320.4,265.2,3.8]], [[322,254.2,3.8],[328.3,262.4,3.8]], [[343.4,245.8,4],[357.2,275.6,4.4]], [[352,236,4.2],[367.8,277,4.6]]] }
  };
  const BRUSH_CARDS = { bt21: Object.keys(BRUSH_NAMES) };
  let brush = null;
  function brushStop() {
    if (!brush) return;
    const o = brush; brush = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.off) o.off();
    o.els.forEach(e => e.classList.add('is-off'));
    setTimeout(() => o.els.forEach(e => e.remove()), 520);
  }
  function brushFor(peek, card, code, set, delay) {
    brushStop();
    if (!card || !(set ? BRUSH_CARDS[set] || [] : Object.values(BRUSH_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), R = Math.random, TAU = Math.PI * 2, N = BRUSH_NAMES[code], [bx0, by0, bx1, by1] = N.box, BW = bx1 - bx0, BH = by1 - by0, F = BW / 208, span = (a, b) => a + R() * (b - a), lin = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a))), soft = k => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;
    const X0 = Math.floor(bx0 - 2), Y0 = Math.floor(by0 - 3), SW = Math.ceil(BW + 4), SH = Math.ceil(BH + 6), START = 120, o = brush = { peek, t: 0, raf: 0, els: [], off: null };
    o.t = setTimeout(() => {
      if (brush !== o || peek.hidden) return;
      const make = cls => { const e = document.createElement('div'); e.className = `fx-brush ${cls}`; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<div class="fx-brush-view"><canvas></canvas></div>'; peek.append(e); o.els.push(e); return e.querySelector('canvas'); };
      const cb = make('fx-brush-back'), b = cb.getContext('2d'), shape = new Path2D(); shape.addPath(new Path2D(N.d), new DOMMatrix([.1, 0, 0, .1, 0, 0]));
      const sheet = () => { const c = document.createElement('canvas'); return [c, c.getContext('2d')]; }, [foil, fx] = sheet(), [wet, wx] = sheet(), [mix2, mx] = sheet(), [veil, vx] = sheet();
      // the strokes as close points with their direction, and when each is written
      const S = N.lines.map(l => {
        const p = []; for (let i = 0; i < l.length - 1; i++) { const a = l[Math.max(0, i - 1)], c = l[i], d = l[i + 1], e = l[Math.min(l.length - 1, i + 2)], n = Math.max(2, Math.ceil(Math.hypot(d[0] - c[0], d[1] - c[1]) / .6)); for (let j = 0; j < n; j++) { const t = j / n; p.push([0, 1, 2].map(k => k === 2 ? mix(c[2], d[2], t) : .5 * (2 * c[k] + (d[k] - a[k]) * t + (2 * a[k] - 5 * c[k] + 4 * d[k] - e[k]) * t * t + (3 * c[k] - a[k] - 3 * d[k] + e[k]) * t ** 3))); } } p.push([...l.at(-1)]);
        p.forEach((q, i) => { const a = p[Math.max(0, i - 1)], c = p[Math.min(p.length - 1, i + 1)], m = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; q[3] = -(c[1] - a[1]) / m; q[4] = (c[0] - a[0]) / m; }); return { p, n: p.length, len: p.length * .6 };
      });
      // a long name is written faster than a short one
      const ALL = S.reduce((a, s) => a + s.len, 0), PACE = N.signs ? 0 : ALL / Math.min(3700, 2300 + S.length * 34); let END = 0;
      S.forEach((s, i) => {
        if (N.signs) { const big = i >= 30, k = N.signs.findIndex(g => g[0] === i); if (k > 0) END += k === 3 ? 240 : 110; s.at = END; s.ms = i === N.hero ? 950 : big ? 70 + s.len / .2 : 26 + s.len / .38; END += s.ms + (big ? 90 : 8); }
        else { s.at = END; s.ms = i === N.hero ? Math.max(520, s.len / PACE * 1.15) : 24 + s.len / PACE; END += s.ms + (S.length > 30 ? 8 : 60); }
        s.hairs = Array.from({ length: 13 }, (_, j) => ({ u: (j + .5) / 13 * 2 - 1, lag: (Math.abs(j - 6) * .5 + R() * 3.5) * Math.min(1.6, Math.max(...s.p.map(q => q[2])) / 7), at: 0 }));
      });
      const SIGNS = N.signs || [[0, X0, X0 + SW]];
      let W, H, D, C, I, under, u, ox, oy, rest, peak = 1, w0 = 0, flakes = [];
      const at = (x, y) => [ox + x * u, oy + y * u];
      // the whole name as smooth gold leaf: the body and the light on its edges
      const E = F * (N.fine || 1), gild = () => {
        for (const c of [foil, wet, mix2]) { c.width = Math.ceil(SW * u * D); c.height = Math.ceil(SH * u * D); } const k = u * D;
        fx.setTransform(k, 0, 0, k, -X0 * k, -Y0 * k); const g = fx.createLinearGradient(bx0 + BW * .024, by0 + BH * .06, bx0 + BW * .88, by0 + BH * 1.22); [[0, '#a87820'], [.14, '#d6ab45'], [.27, '#f0d583'], [.4, '#cf9f39'], [.55, '#e6c468'], [.66, '#f5e19a'], [.8, '#cc9a35'], [1, '#93661a']].forEach(s => g.addColorStop(...s)); fx.fillStyle = g; fx.fill(shape);
        fx.save(); fx.clip(shape); fx.lineCap = 'round'; fx.lineJoin = 'round';
        for (const [d, c, w] of [[.34 * E, 'rgb(255 248 214 / .8)', .55 * E], [-.34 * E, 'rgb(92 58 8 / .6)', .6 * E]]) { fx.save(); fx.translate(d, d); fx.strokeStyle = c; fx.lineWidth = w; fx.stroke(shape); fx.restore(); }
        fx.restore();
      };
      const fit = () => {
        const pt = getComputedStyle(peek).paddingTop; W = peek.clientWidth; H = peek.clientHeight; D = Math.min(devicePixelRatio || 1, 2); w0 = W;
        for (const e of o.els) { e.style.height = '0'; e.firstElementChild.style.top = `-${pt}`; } const full = Math.max(H, peek.scrollHeight); for (const e of o.els) e.style.height = `${full}px`; cb.width = Math.round(W * D); cb.height = Math.round(H * D);
        C = restBox(fig, peek); I = info ? restBox(info, peek) : { l: C.l, r: C.r, t: C.b + 64, b: C.b + 64 }; under = I.l < C.r;
        // as large as the free part of the page allows: beside the card at the foot of the page, or under it; on a phone across the width
        const sq = BH / BW > .6, beside = Math.min((W - 12 - C.r + Math.min(64, (C.r - C.l) * .15)) / BW, H * (sq ? .56 : .5) / BH), below = Math.min((W - 24) / BW, (H - 14 - C.b) / BH);
        if (under) { u = Math.min((W - 10) / BW, 2.7 / F, 250 / BH); ox = (W - BW * u) / 2 - bx0 * u; oy = C.b + 4 - by0 * u; rest = .3; }
        else if (below > beside * .95) { u = below; ox = (W - BW * u) / 2 - bx0 * u; oy = (C.b + H - BH * u) / 2 - by0 * u; rest = .5; }
        else { u = beside; ox = Math.min(W - 10 - bx1 * u, sq ? C.r + 16 - bx0 * u : 1e9); // the compact names start right beside the card
          oy = H - 12 - by1 * u; rest = .36; } peak = H < 520 ? .55 : 1; if (H < 520) rest = .24; gild();
        // behind the words of the page the gold is thinner, so that they stay readable: their boxes, drawn small and stretched soft
        veil.width = Math.ceil(W / 12); veil.height = Math.ceil(full / 12); vx.scale(1 / 12, 1 / 12); vx.fillStyle = '#000'; const p0 = peek.getBoundingClientRect();
        if (info) for (const e of info.querySelectorAll('*')) { if (!e.matches('button, svg') && ![...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) continue; const q = document.createRange(); q.selectNodeContents(e); const z = e.matches('button, svg') ? e.getBoundingClientRect() : q.getBoundingClientRect(); if (z.width) vx.fillRect(z.left - p0.left - 8, z.top - p0.top + peek.scrollTop - 5, z.width + 16, z.height + 10); }
      };
      const reset = () => { wx.setTransform(1, 0, 0, 1, 0, 0); wx.clearRect(0, 0, wet.width, wet.height); for (const s of S) { s.done = false; for (const h of s.hairs) h.at = 0; } o.upto = 0; o.fill = SIGNS.map(() => 0); };
      // the brush moves on: each of its hairs uncovers the gold a little behind or ahead of the next
      const write = ms => {
        const k = u * D; wx.setTransform(k, 0, 0, k, -X0 * k, -Y0 * k); wx.lineCap = 'round'; wx.strokeStyle = '#000'; wx.globalAlpha = 1; let head = null;
        S.forEach((s, i) => {
          if (s.done || ms < s.at) return; const t = lin(ms, s.at, s.at + s.ms), e = i === N.hero ? (t < .62 ? .56 * soft(t / .62) ** .85 : .56 + .44 * (1 - (1 - (t - .62) / .38) ** 2.2)) : t * .45 + soft(t) * .55, to = e * (s.n + 10);
          // the hairs cover the stroke and no more, so that nothing of a stroke that crosses it shows before its turn
          const big = N.signs ? 1 : 0, tip = N.signs || N.seal ? 0 : .46;
          for (const h of s.hairs) {
            const z = Math.min(s.n - 1, Math.floor(t >= 1 ? s.n : to - h.lag)); if (z <= h.at) continue; wx.beginPath(); let w = 0; const round = Math.sqrt(1 - h.u * h.u) * tip;
            for (let j = h.at; j <= z; j++) {
              const q = s.p[j], d = h.u * (big ? q[2] * .6 + .8 : q[2] * .46), x = q[0] + q[3] * d, y = q[1] + q[4] * d; w = Math.max(w, q[2]);
              if (j === h.at) { if (j === 0) { wx.moveTo(x - q[4] * q[2] * round, y + q[3] * q[2] * round); wx.lineTo(x, y); } else wx.moveTo(x, y); } else wx.lineTo(x, y);
              if (j === s.n - 1) wx.lineTo(x + q[4] * q[2] * round, y - q[3] * q[2] * round);
            }
            wx.lineWidth = big ? (w * 1.2 + 1.6) / 13 * 1.9 : w / 13 * 1.9; wx.stroke(); h.at = z;
          }
          const q = s.p[Math.min(s.n - 1, Math.floor(e * (s.n - 1)))]; if (t < 1) head = [q[0], q[1], q[2], i]; else s.done = true;
        });
        // what the hairs missed of a finished character comes up by itself
        SIGNS.forEach(([a, x0, x1], g) => { const z = (SIGNS[g + 1] || [S.length])[0] - 1; if (S[z].done && o.fill[g] < 26) { o.fill[g]++; wx.globalAlpha = .16; wx.fillRect(x0, Y0, x1 - x0, SH); if (g === SIGNS.length - 1) wx.fillRect(X0, Y0, SW, SH); } }); wx.globalAlpha = 1; return head;
      };
      const diamond = (x, q, a) => { x.save(); x.translate(q.x, q.y); x.rotate(q.rot); x.scale(1, .25 + .75 * Math.abs(Math.cos(q.ph + q.age * 5))); x.globalAlpha = a; x.fillStyle = q.c; x.beginPath(); x.moveTo(-q.s, -q.s * .3); x.lineTo(q.s * .2, -q.s * .8); x.lineTo(q.s, q.s * .2); x.lineTo(-q.s * .3, q.s * .7); x.closePath(); x.fill(); x.restore(); };
      const flake = (x, y, vx, vy, s, life) => flakes.push({ x, y, vx, vy, s, life, age: 0, rot: R() * TAU, vr: span(-3, 3), ph: R() * TAU, c: ['#b98729', '#e3bf5e', '#f4df9a', '#9a6d1c'][R() * 4 | 0] });
      const band = (x, e, x0, x1, y, r, a) => { const c = mix(x0 - r, x1 + r, e), g = x.createLinearGradient(c - r, y - r * .5, c + r, y + r * .5); g.addColorStop(0, 'rgb(255 252 236 / 0)'); g.addColorStop(.5, `rgb(255 252 236 / ${a})`); g.addColorStop(1, 'rgb(255 252 236 / 0)'); return g; };
      let trail = [];
      const paint = (a, gleam, head, done, now) => {
        const top = peek.scrollTop, k = u * D; b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = 1; b.clearRect(0, 0, cb.width, cb.height); b.setTransform(D, 0, 0, D, 0, -top * D);
        if (a > .003) {
          let src = foil; if (!done || gleam > 0) {
            mx.setTransform(1, 0, 0, 1, 0, 0); mx.globalCompositeOperation = 'source-over'; mx.globalAlpha = 1; mx.clearRect(0, 0, mix2.width, mix2.height); if (done) mx.drawImage(foil, 0, 0); else { mx.drawImage(wet, 0, 0); mx.globalCompositeOperation = 'source-in'; mx.drawImage(foil, 0, 0); } mx.globalCompositeOperation = 'source-atop'; mx.setTransform(k, 0, 0, k, -X0 * k, -Y0 * k);
            if (gleam > 0 && gleam < 1) { mx.fillStyle = band(mx, gleam, X0, X0 + SW, (by0 + by1) / 2, 26 * F, .85); mx.fillRect(X0, Y0, SW, SH); }
            // fresh gold is wet, and dries behind the brush
            if (head) trail.push([...head, now]); trail = trail.filter(q => now - q[4] < 420); for (const q of trail) { const e = 1 - (now - q[4]) / 420, r = q[2] * 1.1 + 4 * F, g = mx.createRadialGradient(q[0], q[1], 0, q[0], q[1], r); g.addColorStop(0, `rgb(255 250 224 / ${(.2 * e).toFixed(3)})`); g.addColorStop(1, 'rgb(255 250 224 / 0)'); mx.fillStyle = g; mx.fillRect(q[0] - r, q[1] - r, r * 2, r * 2); } src = mix2;
          }
          b.globalAlpha = a; b.drawImage(src, ox + X0 * u, oy + Y0 * u, SW * u, SH * u); b.globalCompositeOperation = 'destination-out'; b.globalAlpha = .62; b.imageSmoothingQuality = 'high'; b.drawImage(veil, 0, 0, veil.width * 12, veil.height * 12); b.globalCompositeOperation = 'source-over';
        }
        for (const q of flakes) { const e = q.age / q.life; diamond(b, q, Math.min(1, q.age * 9) * (1 - soft(lin(e, .5, 1))) * .95); } b.globalAlpha = 1;
      };
      fit(); reset(); requestAnimationFrame(() => { if (brush === o) o.els.forEach(e => e.classList.add('is-on')); });
      const still = () => paint(rest, 0, null, true, 0); let rt = 0, last = 0, age = 0, from = START, speed = 1, wiped = 0, over = 0, shine = 0;
      const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (brush === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { fit(); reset(); if (reduce) still(); } }, 160); }, onScroll = () => { if (reduce) still(); };
      const onToss = e => {
        if (reduce || e.target.closest('button, a') || !over || wiped) return; wiped = age;
        for (let i = 0; i < 150; i++) { const s = S[R() * S.length | 0], q = s.p[R() * s.n | 0], [x, y] = at(q[0] + span(-1, 1) * q[2] * .4, q[1] + span(-1, 1) * q[2] * .4); flake(x, y, span(8, 70), span(-46, 14), span(1.1, 3), span(.6, 1.5)); }
      };
      fig.addEventListener('click', onToss); addEventListener('resize', onSize); peek.addEventListener('scroll', onScroll, { passive: true });
      o.off = () => { clearTimeout(rt); fig.removeEventListener('click', onToss); removeEventListener('resize', onSize); peek.removeEventListener('scroll', onScroll); };
      if (reduce) { still(); return; }
      const tick = now => {
        if (brush !== o) return; o.raf = requestAnimationFrame(tick); const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; age += dt * 1000;
        let a = over ? mix(peak, rest, soft(lin(age, over + 500, over + 2300))) : peak;
        if (wiped) { a *= 1 - soft(lin(age, wiped, wiped + 480)); if (age > wiped + 620) { wiped = over = shine = 0; from = age; speed = 1.3; reset(); a = 0; } }
        const ms = (age - from) * speed, head = over ? null : write(ms); if (!over && ms > END + 460) { over = age; shine = age + 150; } if (shine && age > shine + 1700) shine = age + 8200;
        if (head) { const [x, y] = at(head[0], head[1]), n = head[3] === N.hero ? .55 : .3; if (R() < n) flake(x + span(-1, 1) * head[2] * u * .4, y + span(-1, 1) * head[2] * u * .3, span(-16, 26), span(-14, 20), span(1, 2.4), span(.6, 1.3)); }
        // the last stroke is thrown off the page
        if (!o.upto && !over && S[N.hero].done) { o.upto = 1; const p = S[N.hero].p, z = p.at(-1), y0 = p.at(-8) || p[0], m = Math.hypot(z[0] - y0[0], z[1] - y0[1]) || 1, dx = (z[0] - y0[0]) / m, dy = (z[1] - y0[1]) / m, [x, y] = at(z[0], z[1]); for (let i = 0; i < 16; i++) { const v = span(30, 210), c = span(-40, 40); flake(x - dx * R() * 12 + span(-3, 3), y - dy * R() * 12 + span(-3, 3), dx * v - dy * c, dy * v + dx * c, span(1, 2.8), span(.4, 1)); } }
        for (const q of flakes) { q.age += dt; const z = Math.exp(-dt * 2.2); q.vx *= z; q.vy = q.vy * z + 26 * dt; q.x += (q.vx + Math.sin(q.ph + q.age * 3) * 6) * dt; q.y += q.vy * dt; q.rot += q.vr * dt; } flakes = flakes.filter(q => q.age < q.life);
        paint(a, shine && age > shine ? lin(age, shine, shine + 1700) : 0, head, !!over, now);
      };
      o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- Digimoji in gold (Digimon BT20-102 P2, Omegamon X Antibody). The blade on the print carries seven Digimoji in gold, "all
     delete" in katakana, o-ru de-ri-to, upside down because of the way the blade is held. They come up softly beside the card from top
     to bottom, upright and without the blade, with a little light at the edge of what is still hidden; then they fade to a quieter
     tone, and a light passes down them now and then. A toss lets them go the same way, and they come up again. Reduced motion: the
     letters, still. */
  const RUNE_CARDS = { bt20: ['BT20-102 P2'] };
  // each letter: its height and its strokes, in a box 10 units wide. The long mark points down, as it does in
  // vertical writing
  const RUNE_LETTERS = (() => {
    const bar = [6.4, [[5, 0], [5, 6.3]], [[2.9, 4.1], [5, 6.3], [7.1, 4.1]]];
    return [
      [10, [[4.1, 0], [4.1, 9.6], [.3, 9.6], [.3, 4], [8.1, 4], [8.1, 9.6], [6, 9.6], [6, 6.8], [9.8, 6.8]]],
      bar,
      [10, [[4.8, .5], [2.6, .5], [2.6, 7], [5.6, 9.8], [8.3, 7.2], [8.3, 4], [6.2, 4], [6.2, 7.2], [8.9, 9.8]], [[4.8, .5], [4.8, 7], [1.2, 9.8]]],
      [11.6, [[2.4, 0], [3.7, 1.3]], [[7.6, 0], [6.3, 1.3]], [[.4, 2.4], [2.5, 7.4], [5, 2.8], [7.5, 7.4], [9.6, 2.4]], [[2.3, 11.6], [5, 7], [7.7, 11.6]]],
      [10, [[1.3, .4], [4.4, .4], [1.9, 4.2], [4.4, 4.2], [1.9, 8]], [[1.3, .4], [1.3, 9.6], [4.4, 9.6]], [[5.7, .4], [8.8, .4], [6.3, 4.2], [8.8, 4.2], [6.3, 8]], [[5.7, .4], [5.7, 9.6], [8.8, 9.6]]],
      bar,
      [10, [[.2, 1.9], [9.8, 1.9], [9.8, 7], [3.2, 7], [3.2, 3.6], [7.5, 3.6], [7.5, 8.9], [1.3, 8.9]], [[5.3, 0], [5.3, 10]]]
    ];
  })();
  let rune = null;
  function runeStop() {
    if (!rune) return;
    const o = rune; rune = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.off) o.off();
    o.els.forEach(e => e.classList.add('is-off'));
    setTimeout(() => o.els.forEach(e => e.remove()), 520);
  }
  function runeFor(peek, card, code, set, delay) {
    runeStop();
    if (!card || !(set ? RUNE_CARDS[set] || [] : Object.values(RUNE_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), lin = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a))), soft = k => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;
    const GAP = 2.7, PEN = .84, PAD = 1, START = 80, RISE = 4200, FALL = 1300, SOFT = 19, o = rune = { peek, t: 0, raf: 0, els: [], off: null };
    let TH = 0; const S = []; for (const [h, ...lines] of RUNE_LETTERS) { for (const l of lines) S.push(l.map(([x, y]) => [x, y + TH])); TH += h + GAP; } TH -= GAP;
    o.t = setTimeout(() => {
      if (rune !== o || peek.hidden) return;
      const el = document.createElement('div'); el.className = 'fx-rune fx-rune-back'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<div class="fx-rune-view"><canvas></canvas></div>'; peek.append(el); o.els.push(el);
      const cb = el.querySelector('canvas'), b = cb.getContext('2d'), sheet = () => { const c = document.createElement('canvas'); return [c, c.getContext('2d')]; }, [gold, gx] = sheet(), [work, wx] = sheet(), [veil, vx] = sheet();
      const X0 = -PAD, Y0 = -PAD, SW = 10 + PAD * 2, SH = TH + PAD * 2; let W, H, D, u, ox, oy, rest, peak = 1, w0 = 0;
      const unit = x => { const k = u * D; x.setTransform(k, 0, 0, k, -X0 * k, -Y0 * k); }, clean = x => { x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, x.canvas.width, x.canvas.height); };
      const all = (x, w, c) => { x.beginPath(); for (const p of S) p.forEach((q, i) => i ? x.lineTo(...q) : x.moveTo(...q)); x.lineWidth = w; x.strokeStyle = c; x.stroke(); };
      // smooth gold with a thin light along its upper edge
      const gild = () => {
        for (const c of [gold, work]) { c.width = Math.ceil(SW * u * D); c.height = Math.ceil(SH * u * D); } clean(gx); unit(gx); gx.lineJoin = 'miter'; gx.miterLimit = 3; gx.lineCap = 'square';
        const g = gx.createLinearGradient(0, 0, 10, TH * .5); [[0, '#c8932f'], [.16, '#ecd07c'], [.3, '#d3a23a'], [.46, '#f4e1a0'], [.62, '#cb9733'], [.8, '#e9c86e'], [1, '#b98228']].forEach(s => g.addColorStop(...s)); all(gx, PEN, g);
        gx.globalCompositeOperation = 'source-atop'; gx.save(); gx.translate(-PEN * .07, -PEN * .07); all(gx, PEN * .62, 'rgb(255 244 204 / .26)'); gx.restore(); gx.globalCompositeOperation = 'source-over';
      };
      const fit = () => {
        const pt = getComputedStyle(peek).paddingTop; W = peek.clientWidth; H = peek.clientHeight; D = Math.min(devicePixelRatio || 1, 2); w0 = W;
        el.style.height = '0'; el.firstElementChild.style.top = `-${pt}`; const full = Math.max(H, peek.scrollHeight); el.style.height = `${full}px`; cb.width = Math.round(W * D); cb.height = Math.round(H * D);
        const C = restBox(fig, peek), I = info ? restBox(info, peek) : { l: C.l }, m = Math.max(14, H * .045); let cx;
        // one column over the height of the page in the free margin left of the card; on a phone down the right side under the card,
        // and where there is no margin on either side, behind the facts
        if (I.l < C.r) { u = Math.max(3, Math.min((H - C.b - 26) / TH, 5.4)); cx = W - 16 - u * 5; oy = C.b + 14; rest = .42; }
        else if (C.l > 96) { u = Math.min((H - m * 2) / TH, (C.l - 34) / 10); cx = C.l - Math.min(C.l / 2, u * 5 + 52); oy = (H - TH * u) / 2; rest = .5; }
        else { u = Math.min(H * .74 / TH, 9); cx = W - 92 - u * 5; oy = (H - TH * u) / 2; rest = .34; }
        ox = cx - u * 5; gild();
        // behind the words of the page the gold is thinner, so that they stay readable
        veil.width = Math.ceil(W / 12); veil.height = Math.ceil(full / 12); vx.scale(1 / 12, 1 / 12); vx.fillStyle = '#000'; const p0 = peek.getBoundingClientRect();
        if (info) for (const e of info.querySelectorAll('*')) { if (!e.matches('button, svg') && ![...e.childNodes].some(n => n.nodeType === 3 && n.data.trim())) continue; const q = document.createRange(); q.selectNodeContents(e); const z = e.matches('button, svg') ? e.getBoundingClientRect() : q.getBoundingClientRect(); if (z.width) vx.fillRect(z.left - p0.left - 8, z.top - p0.top + peek.scrollTop - 5, z.width + 16, z.height + 10); }
      };
      const band = (y, r, c, a) => { const g = wx.createLinearGradient(0, y - r, 0, y + r); g.addColorStop(0, `rgb(${c} / 0)`); g.addColorStop(.5, `rgb(${c} / ${a})`); g.addColorStop(1, `rgb(${c} / 0)`); return g; };
      // a veil with a long soft edge: y is the middle of the edge, what lies on the far side of it is hidden
      const edge = (y, rise) => { const g = wx.createLinearGradient(0, y - SOFT / 2, 0, y + SOFT / 2); for (let i = 0; i <= 8; i++) { const k = i / 8; g.addColorStop(k, `rgb(0 0 0 / ${(rise ? soft(k) : 1 - soft(k)).toFixed(3)})`); } return g; };
      const away = k => mix(-SOFT / 2 - 1, TH + SOFT / 2 + 1, k);
      // rise and fall: how far the letters have come up or gone, 0 to 1. read: the light that passes down them
      const paint = (a, rise, read, fall) => {
        const top = peek.scrollTop; b.setTransform(1, 0, 0, 1, 0, 0); b.globalAlpha = 1; b.clearRect(0, 0, cb.width, cb.height); b.setTransform(D, 0, 0, D, 0, -top * D); let src = gold;
        if (rise < 1 || read > 0 || fall > 0) {
          src = work; clean(wx); wx.drawImage(gold, 0, 0); unit(wx); wx.globalCompositeOperation = 'source-atop'; const light = (y, r, k) => { wx.fillStyle = band(y, r, '255 253 238', k); wx.fillRect(X0, Y0, SW, SH); };
          if (rise < 1) light(away(rise) - SOFT * .18, SOFT * .55, .6); if (read > 0 && read < 1) light(mix(-12, TH + 12, read), 9, .62);
          wx.globalCompositeOperation = 'destination-out'; if (rise < 1) { wx.fillStyle = edge(away(rise), true); wx.fillRect(X0, Y0, SW, SH); } if (fall > 0) { wx.fillStyle = edge(away(fall), false); wx.fillRect(X0, Y0, SW, SH); }
        }
        if (a > .003) { b.globalAlpha = a; b.drawImage(src, ox + X0 * u, oy + Y0 * u, SW * u, SH * u); b.globalCompositeOperation = 'destination-out'; b.globalAlpha = .62; b.imageSmoothingQuality = 'high'; b.drawImage(veil, 0, 0, veil.width * 12, veil.height * 12); b.globalCompositeOperation = 'source-over'; b.globalAlpha = 1; }
      };
      fit(); requestAnimationFrame(() => { if (rune === o) el.classList.add('is-on'); });
      const still = () => paint(rest, 1, 0, 0); let rt = 0, last = 0, age = 0, from = START, over = 0, read = 0, gone = 0;
      const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (rune === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { peak = peek.clientHeight < 520 ? .8 : 1; fit(); if (reduce) still(); } }, 160); }, onScroll = () => { if (reduce) still(); };
      const onToss = e => { if (reduce || e.target.closest('button, a') || !over || gone) return; gone = age; read = 0; };
      fig.addEventListener('click', onToss); addEventListener('resize', onSize); peek.addEventListener('scroll', onScroll, { passive: true });
      o.off = () => { clearTimeout(rt); fig.removeEventListener('click', onToss); removeEventListener('resize', onSize); peek.removeEventListener('scroll', onScroll); };
      if (reduce) { still(); return; }
      const tick = now => {
        if (rune !== o) return; o.raf = requestAnimationFrame(tick); const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; age += dt * 1000;
        let a = over ? mix(peak, rest, soft(lin(age, over + 1300, over + 3300))) : peak;
        if (gone && age > gone + FALL + 200) { gone = over = read = 0; from = age; a = peak; }
        if (!over && age > from + RISE) { over = age; read = age + 5200; } if (read && age > read + 2200) read = age + 8600;
        paint(a, over ? 1 : lin(age, from, from + RISE), read && age > read ? soft(lin(age, read, read + 2200)) : 0, gone ? soft(lin(age, gone, gone + FALL)) : 0);
      };
      peak = H < 520 ? .8 : 1; o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- Golden feathers from the sky (Digimon BT20-060 P2, Alphamon: Ouryuken ACE). The print is full of the feathers of the wings on
     the roof: long, narrow, bent like a blade, pale gold. They come down over the page the way a feather does: rocking from side to
     side on the air, quick through the middle of a swing and almost still at its ends, turning over now and then so that the darker
     underside shows. Small soft ones fall far behind, a few large ones near the eye, one or two in front of the card; all of them
     lean with the same breeze. The first come in on a breath of wind, after that the sky lets go of one at a time. A toss blows the
     feathers about it away and shakes some loose. Reduced motion: a few feathers, still. */
  const PLUME_CARDS = { bt20: ['BT20-060 P2'] };
  let plume = null;
  function plumeStop() {
    if (!plume) return;
    const o = plume; plume = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.off) o.off();
    o.els.forEach(e => e.classList.add('is-off'));
    setTimeout(() => o.els.forEach(e => e.remove()), 520);
  }
  function plumeFor(peek, card, code, set, delay) {
    plumeStop();
    if (!card || !(set ? PLUME_CARDS[set] || [] : Object.values(PLUME_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), R = Math.random, TAU = Math.PI * 2, span = (a, b) => a + R() * (b - a), lin = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a))), soft = k => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;
    const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return [c, c.getContext('2d')]; };
    // a feather from quill to tip, 340 px of a 130 x 380 sheet: upper side and underside of the same shape, its shadow, and a soft copy
    // of it for the ones that are out of focus
    const FW = 130, FH = 380, LEN = 340, blur = (c, n) => { // halved n times and brought back the same way, so that it stays smooth
      let s = c; for (let i = 1; i <= n; i++) { const [d, x] = cv(FW / 2 ** i, FH / 2 ** i); x.drawImage(s, 0, 0, d.width, d.height); s = d; }
      for (let i = n - 1; i >= 0; i--) { const [d, x] = cv(FW / 2 ** i, FH / 2 ** i); x.imageSmoothingQuality = 'high'; x.drawImage(s, 0, 0, d.width, d.height); s = d; } return s;
    };
    const feather = (bend, wide) => {
      const at = t => [FW / 2 + bend * (4 * t * (1 - t) - .55), 360 - LEN * t], nrm = t => { const a = at(Math.max(0, t - .01)), b = at(Math.min(1, t + .01)), m = Math.hypot(b[0] - a[0], b[1] - a[1]); return [-(b[1] - a[1]) / m, (b[0] - a[0]) / m]; };
      const side = (u, s) => { const t = .13 + .87 * u, p = at(t), n = nrm(t), w = wide * Math.sin(Math.PI * u ** .74) ** .86 * (s * bend > 0 ? 1.14 : .84); return [p[0] + n[0] * s * w, p[1] + n[1] * s * w]; };
      // the vane is whole but for two places where the barbs have parted
      const cuts = Array.from({ length: 2 }, (_, i) => [Math.round((.26 + i * .34 + span(0, .12)) * 60), i % 2 ? 1 : -1, span(.14, .3)]), rim = s => { const r = []; for (let i = 0; i <= 60; i++) { r.push(side(i / 60, s)); const q = cuts.find(c => c[0] === i && c[1] === s); if (q) { const a = side(i / 60, s), b = at(.13 + .87 * Math.max(0, i / 60 - .03)); r.push([mix(a[0], b[0], q[2]), mix(a[1], b[1], q[2]) + 3]); } } return r; };
      const vane = new Path2D(), L = rim(-1), M = rim(1).reverse(); vane.moveTo(...at(.13)); for (const p of [...L, at(1), ...M]) vane.lineTo(...p); vane.closePath(); const barbs = Array.from({ length: 84 }, (_, i) => [i / 83, R(), R()]), down = Array.from({ length: 20 }, () => [span(.1, .17), span(-1, 1), span(6, 14), span(-4, 4)]);
      const draw = under => {
        const [c, x] = cv(FW, FH); x.lineJoin = x.lineCap = 'round';
        for (const [t, s, l, k] of down) { const p = at(t); x.globalAlpha = .55; x.strokeStyle = under ? '#d3a550' : '#f3d88f'; x.lineWidth = 1; x.beginPath(); x.moveTo(...p); x.quadraticCurveTo(p[0] + s * l * .7, p[1] - 1, p[0] + s * l, p[1] - l * .5 + k); x.stroke(); } x.globalAlpha = 1;
        // lemon gold at the foot, deeper towards the tip, as printed
        const g = x.createLinearGradient(0, 20, 0, 330); (under ? ['#d79b34', '#e0ad48', '#e6bb5a', '#dfb252'] : ['#eab044', '#f3c862', '#f8de8c', '#f9e79f']).forEach((k, i) => g.addColorStop(i / 3, k)); x.fillStyle = g; x.fill(vane);
        x.save(); x.clip(vane); const mid = Array.from({ length: 41 }, (_, i) => at(.1 + .9 * i / 40)), rimS = bend > 0 ? 1 : -1;
        // the narrow half of the vane turns a little away from the light
        x.globalAlpha = under ? .2 : .26; x.fillStyle = under ? '#b87c22' : '#dda03a'; x.beginPath(); for (const p of mid) x.lineTo(...p); for (let i = 40; i >= 0; i--) { const p = side(i / 40, -rimS); x.lineTo(p[0] - rimS * 5, p[1]); } x.closePath(); x.fill();
        // barbs: so fine that they only show as a sheen
        for (const s of [-1, 1]) for (const [u, v, q] of barbs) { const a = at(.12 + .85 * u), e = side(Math.min(1, u + .075), s); x.globalAlpha = .05 + .13 * v; x.strokeStyle = q < .5 ? (under ? '#a9701c' : '#cf9130') : (under ? '#f3d38a' : '#fffdf0'); x.lineWidth = .8 + q * 1.6; x.beginPath(); x.moveTo(...a); x.quadraticCurveTo(mix(a[0], e[0], .6), mix(a[1], e[1], .35), ...e); x.stroke(); }
        // light along the outer edge
        x.strokeStyle = under ? '#f1cf80' : '#fffbe2'; for (const [w, a] of [[11, .16], [6, .22], [3, .34]]) { x.globalAlpha = under ? a * .6 : a; x.lineWidth = w; x.beginPath(); for (let i = 3; i <= 57; i++) { const p = side(i / 60, rimS); x.lineTo(p[0] - rimS * 3, p[1]); } x.stroke(); }
        x.restore(); x.globalAlpha = .62; x.strokeStyle = under ? '#b27b25' : '#d0983a'; x.lineWidth = 1.3; x.stroke(vane); x.globalAlpha = 1;
        // the quill runs out bare at the foot and thins to nothing at the tip
        for (const [k, w, d] of [[under ? '#b27a26' : '#d39a3c', 3, 0], [under ? '#eccb84' : '#fff6d4', 1.5, -.4]]) { x.strokeStyle = k; for (let i = 0; i < 40; i++) { const a = at(i / 40 * .97), b = at((i + 1) / 40 * .97); x.lineWidth = w * (1 - i / 44); x.beginPath(); x.moveTo(a[0] + d, a[1]); x.lineTo(b[0] + d, b[1]); x.stroke(); } } return c;
      };
      const top = draw(false), low = draw(true), [h, y] = cv(FW, FH); y.fillStyle = '#54491f'; y.fill(vane); return { s: [top, low], d: [blur(top, 2), blur(low, 2)], h: blur(h, 3) };
    };
    const KINDS = [[30, 28], [-28, 26], [38, 30], [-20, 31], [25, 24]].map(q => feather(...q)), o = plume = { peek, t: 0, raf: 0, els: [], off: null };
    o.t = setTimeout(() => {
      if (plume !== o || peek.hidden) return;
      const make = cls => { const e = document.createElement('div'); e.className = `fx-plume ${cls}`; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<div class="fx-plume-view"><canvas></canvas></div>'; peek.append(e); o.els.push(e); return e.querySelector('canvas'); };
      const cb = make('fx-plume-back'), cf = make('fx-plume-front'), b = cb.getContext('2d'), f = cf.getContext('2d'); let W, H, D, C, I, under, z, shut, words = [], w0 = 0, all = [];
      const fit = () => {
        const pt = getComputedStyle(peek).paddingTop; W = peek.clientWidth; H = peek.clientHeight; D = Math.min(devicePixelRatio || 1, 2); w0 = W;
        for (const e of o.els) { e.style.height = '0'; e.firstElementChild.style.top = `-${pt}`; } const full = Math.max(H, peek.scrollHeight); for (const e of o.els) e.style.height = `${full}px`; for (const c of [cb, cf]) { c.width = Math.round(W * D); c.height = Math.round(H * D); }
        C = restBox(fig, peek); I = info ? restBox(info, peek) : { l: C.l, r: C.r, t: C.b + 64, b: C.b + 64 }; under = I.l < C.r; z = Math.max(.62, Math.min(1.12, (C.b - C.t) / 586)); const p0 = peek.getBoundingClientRect(), k = peek.querySelector('.peek-close, .cp-close')?.getBoundingClientRect(); shut = k && k.width ? [k.left - p0.left + k.width / 2, k.top - p0.top + k.height / 2 + peek.scrollTop] : null;
        words = []; if (info) for (const e of info.querySelectorAll('*')) { const own = [...e.childNodes].filter(n => n.nodeType === 3 && n.data.trim()); if (!own.length && !e.matches('button')) continue; const g = document.createRange(); if (own.length) { g.setStartBefore(own[0]); g.setEndAfter(own[own.length - 1]); } const q = (own.length ? g : e).getBoundingClientRect(); if (q.width) words.push([q.left - p0.left, q.top - p0.top + peek.scrollTop, q.right - p0.left, q.bottom - p0.top + peek.scrollTop]); }
      };
      // how near a place is to the words of the page: 0 on them, 1 well away
      const off = (x, y) => { let m = 1e9; for (const [l, t, r, d] of words) m = Math.min(m, Math.hypot(Math.max(l - x, 0, x - r), Math.max(t - y, 0, y - d))); return soft(lin(m, 4, 64 * z)); };
      // depth: 0 far behind, 1 the plane of the card, 2 near the eye. front: falls before the card
      const add = (depth, x, y, front) => {
        const far = depth === 0, near = depth === 2, s = (far ? span(46, 66) : near ? span(160, 196) : span(88, 128)) * z;
        const q = { kind: KINDS[R() * KINDS.length | 0], depth, front, s, x, y, vx: 0, vy: 0, ph: R() * TAU, w: span(1.25, 1.7) * (near ? .8 : 1), amp: (far ? span(16, 28) : near ? span(46, 64) : span(34, 58)) * z, fall: (far ? span(32, 44) : near ? span(88, 110) : span(58, 80)) * Math.max(.86, z), rot: span(0, TAU), yaw: span(.04, .16) * (R() < .5 ? -1 : 1), roll: span(-.5, .5), turn: 0, next: span(2, 7), age: 0, al: 1, pitch: R() * TAU };
        all.push(q); return q;
      };
      const lane = front => front ? span(C.l + 10, C.r - 20) : under ? span(0, W) : R() < .5 ? span(-20, C.l + 20) : span(C.r - 10, W + 10);
      const show = (q, a) => {
        const near = q.depth === 2, k0 = off(q.x, q.y), al = a * q.al * (q.front ? k0 : mix(near ? .12 : .2, 1, k0)) * (q.depth === 0 ? .62 : near ? .8 : 1); if (al < .01) return;
        const x = q.front ? f : b, k = q.s / LEN, c = Math.cos(q.roll), low = c < 0 ? 1 : 0, sx = (Math.abs(c) * .62 + .38) * (low ? -1 : 1), sy = 1 - .16 * (1 + Math.sin(q.pitch)), pic = q.depth === 1 ? q.kind.s : q.kind.d, set = (dx, dy) => { x.translate(q.x + dx, q.y + dy); x.rotate(q.ang); x.scale(sx * k, sy * k); };
        if (q.depth) { x.save(); set(near ? 16 : q.front ? 5 : 8, near ? 26 : q.front ? 8 : 13); x.globalAlpha = al * (q.front ? .34 : near ? .1 : .17); x.drawImage(q.kind.h, -FW / 2, -FH / 2); x.restore(); }
        x.save(); set(0, 0); x.globalAlpha = al; x.drawImage(pic[low], -FW / 2, -FH / 2);
        // it catches the light for a moment as its upper side comes round to the sky
        const g = low ? 0 : Math.max(0, Math.cos(q.roll - .35)) ** 14 * .12; if (g > .01) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = al * g; x.drawImage(pic[0], -FW / 2, -FH / 2); } x.restore();
      };
      const paint = a => {
        const sy = peek.scrollTop; for (const c of [b, f]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.setTransform(D, 0, 0, D, 0, -sy * D); c.imageSmoothingQuality = 'high'; }
        for (const q of all) show(q, a);
        if (shut && shut[1] - sy > -30) for (const c of [b, f]) { const [x, y] = shut, g = c.createRadialGradient(x, y, 14, x, y, 32); g.addColorStop(0, 'rgb(0 0 0 / .85)'); g.addColorStop(1, 'rgb(0 0 0 / 0)'); c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out'; c.fillStyle = g; c.fillRect(x - 32, y - 32, 64, 64); c.globalCompositeOperation = 'source-over'; }
      };
      const step = (dt, t, rush) => {
        const air = 9 * Math.sin(t * .31) + 6 * Math.sin(t * .83 + 1.3) + 26 * rush; // the breeze they share
        for (const q of all) {
          q.age += dt; q.ph += q.w * dt; const s = Math.sin(q.ph), c = Math.cos(q.ph), drag = Math.exp(-dt * 1.5); q.vx *= drag; q.vy *= drag;
          // a swing: sideways by the cosine, down fast in the middle and a little up at either end
          q.x += (q.amp * q.w * c + air * (q.depth ? 1 : .5) + q.vx) * dt; q.y += (q.fall * (.42 + 1.16 * c * c - .16 * Math.abs(s) ** 6) * (1 + 2.4 * rush) + q.vy) * dt;
          q.rot += (q.yaw + q.vx * .004) * dt; q.ang = q.rot + s * .42 + q.vx * .0016; q.pitch += dt * .9;
          if (q.age > q.next) { q.next = q.age + span(4, 10); q.turn += Math.PI * (R() < .75 ? 1 : 2) * (R() < .5 ? -1 : 1); } const d = q.turn * Math.min(1, dt * 1.5); q.turn -= d; q.roll += d + c * .34 * q.w * dt;
        }
        const end = Math.max(H + peek.scrollTop, under ? 0 : C.b) + 130 * z; all = all.filter(q => q.y < end && q.x > -260 && q.x < W + 260);
      };
      fit(); requestAnimationFrame(() => { if (plume === o) o.els.forEach(e => e.classList.add('is-on')); });
      const pose = () => { all = []; const w = C.r - C.l, h = C.b - C.t; [[-.26, .05, 1, .5, .2], [-.3, .55, 1, 2.2, .5], [-.16, .92, 1, -.8, 2.6], [1.1, -.07, 1, 1.1, .3], [.3, -.1, 0, .4, .2], [1.62, 1.02, 1, -1.2, .4], [.9, 1.12, 0, 2, .1]].forEach(([u, v, d, r, l], i) => { const q = add(d, C.l + w * u, C.t + h * v, false); Object.assign(q, { kind: KINDS[i % 5], ang: r, roll: l, pitch: 0 }); }); }, still = () => paint(1);
      let rt = 0, last = 0, t = R() * 20, age = 0, next = 0, sent = 0, kick = -9; const MANY = under ? 13 : 18, deal = [1, 0, 1, 2, 1, 0, 1, 1, 0, 1, 1, 0, 2, 1];
      const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (plume === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { fit(); if (reduce) { pose(); still(); } } }, 160); }, onScroll = () => { if (reduce) still(); };
      const onToss = e => {
        if (reduce || e.target.closest('button, a') || age - kick < 1.2) return; kick = age; const mx = (C.l + C.r) / 2, my = (C.t + C.b) / 2;
        for (const q of all) { const dx = q.x - mx, dy = q.y - my, m = Math.hypot(dx, dy) || 1, p = (q.depth ? 1 : .5) * Math.max(0, 1 - m / (760 * z)) * 420 * z; q.vx += dx / m * p; q.vy += dy / m * p - p * .45; q.next = q.age + span(0, .5); }
        for (let i = 0, n = under ? 6 : 9; i < n; i++) { const u = (i + .5) / n, s = R() < .5 ? -1 : 1, q = add(1, mix(C.l, C.r, u), C.t + span(0, .5) * (C.b - C.t), i % 3 === 0); q.s *= .86; q.vx = (u - .5) * span(420, 700) * z + s * 40; q.vy = -span(230, 420) * z; q.next = span(0, .6); q.grow = true; q.al = 0; }
      };
      fig.addEventListener('click', onToss); addEventListener('resize', onSize); peek.addEventListener('scroll', onScroll, { passive: true });
      o.off = () => { clearTimeout(rt); fig.removeEventListener('click', onToss); removeEventListener('resize', onSize); peek.removeEventListener('scroll', onScroll); };
      if (reduce) { pose(); still(); return; }
      const tick = now => {
        if (plume !== o) return; o.raf = requestAnimationFrame(tick); const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; age += dt; t += dt; const rush = 1 - soft(lin(age, .8, 5.4));
        if (age > next && all.length < MANY) { const d = deal[sent % deal.length], front = d === 1 && (under ? sent % 2 === 0 : sent % 7 === 4); sent++; next = age + (sent < MANY * .75 ? span(.12, .3) : span(.5, 1.3)); add(d, d === 0 ? span(0, W) : lane(front), peek.scrollTop - (d === 2 ? 130 : 80) * z, front); }
        for (const q of all) if (q.grow) q.al = Math.min(1, q.al + dt * 5);
        step(dt, t, rush); paint(1);
      };
      o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- Ribbons of data (Digimon BT19-101 P2, ZeedMillenniummon). On the print the monster is bound by hoops of green text, two rows
     of tall letters with a gold edge: light where a hoop passes in front, dark green and reading backwards where one sees its inside
     behind him. Here the same hoops bind the card; they are nothing but their letters, green with a thin gold outline. Three of them
     (two on a phone) come round from behind it and close; then they clear the card: the steep one slips away behind it, the other two
     draw off, one up and one down, and settle level above and below the card, where they keep turning slowly with a soft light
     passing over them. A toss breaks them into their letters, which drift off and are gone, and then it all begins again. Reduced
     motion: the two hoops in their places, still. */
  const ZEED_CARDS = { bt19: ['BT19-101 P2'] };
  // letters 10 units high: width, then strokes of a 2.2 pen
  const ZEED_GLYPHS = {
    h: [5.2, [1.1, 0, 1.1, 10], [1.1, 4.1, 4.1, 4.1, 4.1, 10]], t: [4.4, [1.7, 0, 1.7, 8.9, 4.4, 8.9], [0, 3.7, 4.4, 3.7]], p: [5.2, [1.1, 10, 1.1, 1.1, 4.1, 1.1, 4.1, 6.5, 1.1, 6.5]], s: [5.2, [5.2, 1.1, 1.1, 1.1, 1.1, 5, 4.1, 5, 4.1, 8.9, 0, 8.9]],
    ':': [2.2, [1.1, 1.9, 1.1, 4.1], [1.1, 6.7, 1.1, 8.9]], '/': [4.6, [.9, 10, 3.7, 0]], '.': [2.2, [1.1, 7.8, 1.1, 10]], D: [5.2, [0, 1.1, 3.2, 1.1, 4.1, 2.2, 4.1, 7.8, 3.2, 8.9, 0, 8.9], [1.1, 0, 1.1, 10]], I: [2.2, [1.1, 0, 1.1, 10]],
    G: [5.2, [4.1, 3.2, 4.1, 1.1, 1.1, 1.1, 1.1, 8.9, 4.1, 8.9, 4.1, 5.2, 2.7, 5.2]], M: [8.2, [1.1, 10, 1.1, 1.1, 7.1, 1.1, 7.1, 10], [4.1, 1.1, 4.1, 10]], O: [5.2, [0, 1.1, 4.1, 1.1, 4.1, 8.9, 1.1, 8.9, 1.1, 1.1]], N: [5.2, [1.1, 10, 1.1, 1.1, 4.1, 1.1, 4.1, 10]],
    E: [5, [5, 1.1, 1.1, 1.1, 1.1, 8.9, 5, 8.9], [1.1, 5, 4.5, 5]], T: [5, [0, 1.1, 5, 1.1], [2.5, 1.1, 2.5, 10]],
  };
  let zeed = null;
  function zeedStop() {
    if (!zeed) return;
    const o = zeed; zeed = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.off) o.off();
    o.els.forEach(e => e.classList.add('is-off'));
    setTimeout(() => o.els.forEach(e => e.remove()), 520);
  }
  function zeedFor(peek, card, code, set, delay) {
    zeedStop();
    if (!card || !(set ? ZEED_CARDS[set] || [] : Object.values(ZEED_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), R = Math.random, TAU = Math.PI * 2, span = (a, b) => a + R() * (b - a), lin = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a))), soft = k => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;
    const WIND = 2300, STEP = 420, HOLD = 450, TIDY = 1900, UNDO = 620, AGAIN = 1500, o = zeed = { peek, t: 0, raf: 0, els: [], off: null };
    // one length of the ribbon, in units: two rows with the same words, the lower one half a length on
    const TEXT = 'https://DIGIMON.NET/', GAP = 1.5, BAND = 24.4, letters = []; let TILE = 0; for (const c of TEXT) { letters.push([c, TILE, ZEED_GLYPHS[c][0]]); TILE += ZEED_GLYPHS[c][0] + GAP; }
    const CELLS = letters.flatMap(([c, x, w]) => [[c, x, .9, w], [c, (x + TILE * .47) % TILE, 13.5, w]]);
    // its colour from the far inside of a hoop (0) to the place where the light falls (1)
    const ramp = (stops, k) => { let i = 0; while (i < stops.length - 2 && k > stops[i + 1][0]) i++; const [a, p] = stops[i], [b, q] = stops[i + 1], m = lin(k, a, b); return p.map((v, j) => Math.round(mix(v, q[j], m))); };
    const INK = [[0, [36, 104, 72]], [.22, [58, 138, 84]], [.42, [104, 184, 104]], [.6, [150, 210, 112]], [.78, [200, 229, 128]], [.92, [238, 243, 172]], [1, [255, 253, 226]]], GOLD = [[0, [128, 94, 30]], [.4, [194, 138, 34]], [.75, [212, 158, 50]], [1, [222, 174, 74]]], LEVELS = 18;
    o.t = setTimeout(() => {
      if (zeed !== o || peek.hidden) return;
      const make = cls => { const e = document.createElement('div'); e.className = `fx-zeed ${cls}`; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<div class="fx-zeed-view"><canvas></canvas></div>'; peek.append(e); o.els.push(e); return e.querySelector('canvas'); };
      const cb = make('fx-zeed-back'), cf = make('fx-zeed-front'), b = cb.getContext('2d'), f = cf.getContext('2d'); let W, H, D, C, I, under, z, mx, my, bw, k, su, shut, w0 = 0, rings = [], strips = [], types = [], bits = [];
      const strip = (v, bare) => {
        const c = document.createElement('canvas'), x = c.getContext('2d'), ink = ramp(INK, v), gold = ramp(GOLD, v); c.width = Math.ceil((TILE * 1.2) * su); c.height = Math.ceil(BAND * su); x.scale(su, c.height / BAND);
        x.lineJoin = 'miter'; x.lineCap = 'butt'; const g = x.createLinearGradient(0, 0, 0, BAND); g.addColorStop(0, `rgb(${ink.map(q => Math.min(255, q + 14))})`); g.addColorStop(1, `rgb(${ink.map(q => Math.round(q * .93))})`); 
        // the gold edge first, the green upon it
        for (const [w, s] of bare ? [[1.75, g]] : [[3, `rgb(${gold})`], [1.6, g]]) { x.lineWidth = w; x.strokeStyle = s; for (const [ch, X, Y] of CELLS) for (const d of [-TILE, 0, TILE]) { if (X + d > TILE * 1.2 || X + d < -9) continue; for (const l of ZEED_GLYPHS[ch].slice(1)) { x.beginPath(); for (let i = 0; i < l.length; i += 2) x.lineTo(X + d + l[i], Y + l[i + 1]); x.stroke(); } } }
        if (bare) return c; c.ink = `rgb(${ink.map((q, i) => Math.round(mix(q, gold[i], .3)))})`;
        return c;
      };
      const fit = () => {
        const pt = getComputedStyle(peek).paddingTop; W = peek.clientWidth; H = peek.clientHeight; D = Math.min(devicePixelRatio || 1, 2); w0 = W;
        for (const e of o.els) { e.style.height = '0'; e.firstElementChild.style.top = `-${pt}`; } const full = Math.max(H, peek.scrollHeight); for (const e of o.els) e.style.height = `${full}px`; for (const c of [cb, cf]) { c.width = Math.round(W * D); c.height = Math.round(H * D); }
        C = restBox(fig, peek); I = info ? restBox(info, peek) : { l: W, t: C.b + 70 }; under = I.l < C.r; z = (C.b - C.t) / 586; mx = (C.l + C.r) / 2; my = (C.t + C.b) / 2; const p0 = peek.getBoundingClientRect(), q = peek.querySelector('.peek-close, .cp-close')?.getBoundingClientRect(); shut = q && q.width ? [q.left - p0.left + q.width / 2, q.top - p0.top + q.height / 2 + peek.scrollTop] : null;
        bw = under ? Math.max(16, 25 * z) : Math.max(19, 31 * z); k = bw / BAND; su = k * D * 1.15; strips = Array.from({ length: LEVELS }, (_, i) => strip(i / (LEVELS - 1))); types = [.1, .2, .3, .42, .55].map(v => strip(v, true));
        // a hoop must turn round outside the card, or it would seem to run through it: two close at its sides, one above and below it (not on a phone: there the two, and thinner, leave more of the print to see)
        const hw = (C.r - C.l) / 2, hh = (C.b - C.t) / 2, X = Math.min(hw + 60 * z, (under ? W - 5 : I.l - 20) - mx - bw * .25, mx - 5), Y = hh + Math.max(bw * .75, Math.min(46 * z, C.t - 12, under ? I.t - C.b - 14 : 1e9));
        const hoop = (deg, tilt, r, dir, at) => { const n = Math.max(3, Math.round(TAU * r / (TILE * k))); return { deg, tilt, r, dir, at, n, parts: Math.ceil(TAU * r / (under ? 9 : 5 + 3 * z)), flow: R() * TILE }; };
        rings = [hoop(-13, .3, X / Math.cos(.227), 1, 0), hoop(21, -.25, X / Math.cos(.367), -1, 1), ...(under ? [] : [hoop(-63, .2, Y / Math.sin(1.1), 1, 2)])].sort((p, q) => p.r - q.r);
        // where they come to rest: level, the one clear above the card (seen from below), the other clear under it (seen from above)
        const low = under ? I.t - C.b : 1e9, wide = Math.min(X, under && shut ? shut[0] - 20 - mx : 1e9), lie = room => Math.max(.035, Math.min(.1, (room - 12 - bw) / (2 * wide))), up = lie(C.t), dn = lie(low), off = 7 + bw / 2;
        for (const q of rings) q.to = q.at === 1 ? { cy: C.t - off - wide * up, m: -up, r: wide } : q.at === 0 ? { cy: C.b + off + wide * dn, m: dn, r: wide } : null;
      };
      // where a hoop stands now: u along its long axis, v out towards the eye, n across the ribbon
      const stand = (q, t) => {
        const h = q.to ? q.tidy || 0 : 0, j = mix(1, .28, h), a = (mix(q.deg, 0, h) + 2.2 * j * Math.sin(t * .23 + q.at * 2.1)) * Math.PI / 180, m = mix(q.tilt, h ? q.to.m : 0, h) + .045 * (1 - h) * Math.sin(t * .31 + q.at * 1.7), c = Math.sqrt(1 - m * m), s = Math.sin(a), e = Math.cos(a);
        q.u = [e, s, 0]; q.v = [-s * m, e * m, c]; q.w = [-s * c, e * c, -m]; q.cy = h ? mix(my, q.to.cy, h) : my; q.R = h ? mix(q.r, q.to.r, soft(lin(h, .7, 1))) : q.r;
      };
      const spot = (q, th) => { const s = Math.sin(th), c = Math.cos(th), Z = q.R * c * q.v[2], p = 1 / (1 - Z / (q.R * 7)); return [mx + q.R * (s * q.u[0] + c * q.v[0]) * p, q.cy + q.R * (s * q.u[1] + c * q.v[1]) * p, c, p]; };
      let bare = false, lamp = [0, 0]; // bare: the card is in the air and shows what is behind it
      let calm = 0; const level = (x, y, c) => { const d = ((x - lamp[0]) ** 2 + ((y - lamp[1]) * (1 - calm)) ** 2) / (150 * z) ** 2; return c > 0 ? mix(.34, mix(.6, .46, calm), c ** .7) + mix(.42, .2, calm) * Math.exp(-d) : mix(.36, .04, (-c) ** .6); };
      // the part of a hoop from turn a to turn e, both 0 to 1 counted from behind the card in its own direction; soft at loose ends
      const ribbon = (x, q, front, a, e) => {
        const loose = e - a < .9999, tiles = q.n * TILE, sc = D;
        for (let i = 0; i < q.parts; i++) {
          const g = (i + .5) / q.parts; if (g < a || g > e) continue; const th = Math.PI + q.dir * g * TAU, c = Math.cos(th); if ((c > 0) !== front) continue;
          const [X, Y, , p] = spot(q, th); if (!front && !bare && X > C.l + bw && X < C.r - bw && Y > C.t + bw && Y < C.b - bw) continue; // the card hides it
          const s = Math.sin(th), d = TAU / q.parts * q.R * p, tx = (c * q.u[0] - s * q.v[0]) * d, ty = (c * q.u[1] - s * q.v[1]) * d, nx = q.w[0] * bw * p, ny = q.w[1] * bw * p, u = tiles / q.parts, at = (((th / TAU * tiles - q.flow - u / 2) % TILE) + TILE) % TILE;
          const img = strips[Math.round(Math.min(1, level(X, Y, c)) * (LEVELS - 1))], iw = u * su, ih = img.height, ex = Math.min(.4, 1.1 / Math.max(1, Math.hypot(tx, ty)));
          const thick = Math.abs(tx * ny - ty * nx) / (Math.hypot(nx, ny) || 1);
          x.globalAlpha = loose ? Math.min(1, (e - g) * 14, a > 0 ? (g - a) * 14 : 1) : 1; if (thick < 2.6) { const hold = x.globalAlpha; x.globalAlpha = hold * .62 * (1 - lin(thick, .9, 2.6)); x.setTransform(sc, 0, 0, sc, 0, -peek.scrollTop * sc); x.strokeStyle = img.ink; x.lineWidth = thick + 1.1; x.beginPath(); x.moveTo(X - nx / 2, Y - ny / 2); x.lineTo(X + nx / 2, Y + ny / 2); x.stroke(); x.globalAlpha = hold; if (thick < .9) continue; }
          x.setTransform(tx / iw * sc, ty / iw * sc, nx / ih * sc, ny / ih * sc, X * sc, (Y - peek.scrollTop) * sc); x.drawImage(img, at * su, 0, iw * (1 + ex), ih, -iw / 2, -ih / 2, iw * (1 + ex), ih);
        }
        x.globalAlpha = 1;
      };
      const shade = (q, a, e) => { // what the ribbon in front throws on the card
        f.beginPath(); let on = false; for (let i = 0; i <= q.parts; i++) { const g = i / q.parts, th = Math.PI + q.dir * g * TAU; if (g < a || g > e || Math.cos(th) <= 0) { on = false; continue; } const [X, Y] = spot(q, th); f[on ? 'lineTo' : 'moveTo'](X + 5 * z, Y + 13 * z); on = true; }
        for (const [w, v] of [[1.2, .05], [.9, .06], [.6, .06]]) { f.lineWidth = bw * w; f.strokeStyle = `rgb(22 14 40 / ${v})`; f.stroke(); }
      };
      const paint = (t, a, e, sh) => {
        const top = peek.scrollTop; for (const c of [b, f]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.imageSmoothingQuality = 'medium'; }
        calm = Math.max(...rings.map(q => q.to ? q.tidy || 0 : 0)); lamp = [mx + (C.r - C.l) * (-.17 + mix(.34, .6, calm) * Math.sin(t * mix(.19, .42, calm))), my + (C.b - C.t) * (.02 + .2 * Math.sin(t * .27 + .6))]; for (const q of rings) stand(q, t);
        const run = i => [a(i), e(i)]; for (const q of [...rings].reverse()) { const [s, n] = run(q.at); if (n > s) ribbon(b, q, false, s, n); }
        for (const q of rings) { const [s, n] = run(q.at); if (n <= s) continue; f.save(); f.setTransform(D, 0, 0, D, 0, -top * D); f.beginPath(); f.roundRect ? f.roundRect(C.l, C.t, C.r - C.l, C.b - C.t, 18 * z) : f.rect(C.l, C.t, C.r - C.l, C.b - C.t); f.clip(); f.globalAlpha = sh; shade(q, s, n); f.restore(); ribbon(f, q, true, s, n); }
        for (const q of bits) { if (q.age < 0) continue; const x = q.z > 0 && q.x > C.l - 8 && q.x < C.r + 8 && q.y > C.t - 60 && q.y < C.b + 20 ? f : b, v = q.age / q.life, g = soft(Math.min(1, q.age * 4)), m = su, r = q.rot, sx = mix(q.sx, 1, g), sy = mix(q.sy, 1, g), w = q.w * m, h = 10.2 * m, s = k / m * q.p * D * mix(1, 1.3, g); x.globalAlpha = (1 - soft(lin(v, .35, 1))) * (1 - .86 * (under ? lin(q.y, I.t - 34, I.t) : lin(q.x, I.l - 34, I.l))); const c = Math.cos(r), n = Math.sin(r); x.setTransform(c * sx * s, n * sx * s, -n * sy * s, c * sy * s, q.x * D, (q.y - top) * D); x.drawImage(types[q.lv], q.cx * m, q.cy * m, w, h, -w / 2, -h / 2, w, h); }
        if (shut && shut[1] - top > -30) for (const c of [b, f]) { const [x, y] = [shut[0], shut[1]]; c.setTransform(D, 0, 0, D, 0, -top * D); const g = c.createRadialGradient(x, y, 14, x, y, 30); g.addColorStop(0, 'rgb(0 0 0 / .9)'); g.addColorStop(1, 'rgb(0 0 0 / 0)'); c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out'; c.fillStyle = g; c.fillRect(x - 30, y - 30, 60, 60); c.globalCompositeOperation = 'source-over'; }
      };
      // the letters of every hoop, let go in the order in which it comes undone
      const breakUp = () => {
        const list = []; for (const q of rings) if (q.to) for (let n = 0; n < q.n; n++) for (const [, X, Y, w] of CELLS) list.push([q, n * TILE + X + w / 2, X, Y, w]); const keep = (under ? 190 : 330) / list.length; bits = [];
        for (const [q, U, X, Y, w] of list) {
          if (R() > keep) continue; const th = (U + q.flow) / (q.n * TILE) * TAU, [x, y, c, p] = spot(q, th), s = Math.sin(th), off = (Y + 5 - BAND / 2) * k * p, tx = c * q.u[0] - s * q.v[0], ty = c * q.u[1] - s * q.v[1], g = ((((th - Math.PI) * q.dir / TAU) % 1) + 1) % 1;
          const o1 = [(s * q.u[0] + c * q.v[0]), (s * q.u[1] + c * q.v[1])], v = span(30, 170) * z, v2 = span(50, 190) * z * q.dir, len = Math.hypot(tx, ty), back = tx * q.w[1] - ty * q.w[0] < 0;
          bits.push({ x: x + q.w[0] * off, y: y + q.w[1] * off, z: c, p, vx: o1[0] * v + tx * v2 + span(-26, 26) * z, vy: o1[1] * v + ty * v2 + span(-60, 14) * z, rot: Math.atan2(ty, tx), sx: Math.max(.12, len), sy: (back ? -1 : 1) * Math.hypot(q.w[0], q.w[1]), vr: span(-1.5, 1.5), lv: Math.round(Math.min(1, level(x, y, c)) * 4), cx: X, cy: Y - .1, w, age: -g * UNDO / 1000, life: span(.8, 1.7) });
        }
      };
      fit(); requestAnimationFrame(() => { if (zeed === o) o.els.forEach(e => e.classList.add('is-on')); });
      const still = () => { for (const q of rings) q.tidy = 1; paint(0, i => i === 2 ? 1 : 0, () => 1, 0); }; let rt = 0, last = 0, t = 0, age = 0, from = 0, undone = 0;
      const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (zeed === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { bits = []; fit(); if (reduce) still(); } }, 160); }, onScroll = () => { if (reduce) still(); };
      const part = () => from + WIND + STEP * (under ? 1 : 2) + HOLD, done = () => age > part() + TIDY + 120, onToss = e => { if (reduce || e.target.closest('button, a') || undone || !done()) return; undone = age; bare = true; breakUp(); };
      fig.addEventListener('click', onToss); addEventListener('resize', onSize); peek.addEventListener('scroll', onScroll, { passive: true });
      o.off = () => { clearTimeout(rt); fig.removeEventListener('click', onToss); removeEventListener('resize', onSize); peek.removeEventListener('scroll', onScroll); };
      if (reduce) { still(); return; }
      const tick = now => {
        if (zeed !== o) return; o.raf = requestAnimationFrame(tick); const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; t += dt; age += dt * 1000;
        if (undone && age > undone + AGAIN) { undone = 0; bare = false; from = age; }
        const come = i => { const p = lin(age, from + i * STEP, from + i * STEP + WIND); return p < .5 ? 2 * p * p : 1 - 2 * (1 - p) ** 2; }, go = undone ? lin(age, undone, undone + UNDO) : 0;
        const open = age - part(); if (!undone) for (const q of rings) { const v = lin(open, q.at * 120, q.at * 120 + TIDY); q.tidy = v < .5 ? 4 * v ** 3 : 1 - (2 - 2 * v) ** 3 / 2; }
        for (const q of rings) q.flow += q.dir * dt * (13 + 60 * (1 - come(q.at))) * (undone ? 0 : 1);
        for (const q of bits) { q.age += dt; if (q.age < 0) continue; const d = Math.exp(-dt * 1.5); q.vx *= d; q.vy = q.vy * d - 8 * z * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.rot += q.vr * dt; } bits = bits.filter(q => q.age < q.life);
        paint(t, i => undone ? (i === 2 ? 1 : go) : i === 2 ? soft(lin(open, 0, 1250)) : 0, i => undone ? 1 : come(i), undone ? 0 : 1 - lin(open, TIDY * .6, TIDY)); // no shadow while the card is in the air
      };
      o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- The swirling sphere (Digimon BT18-101 P2, Lucemon: Satan Mode). The print is gold and black ink, and the one great thing in
     colour is the sphere in his claw: black, wound all over with violet brush strokes that run into several whirls, a thin gold line
     along its edge. Here it comes up slowly from behind the card, large; the strokes swell out of the whirls until they cover it, and
     then go on winding inwards without hurry while the sphere floats. It stays flat ink, no gloss, and the page stays light round it.
     A toss tightens the whirls: the strokes rush in, the sphere draws together, and it all lets go again. Reduced motion: the
     sphere, still. */
  const GEHEN_CARDS = { bt18: ['BT18-101 P2'] };
  const GEHEN_VERT = 'attribute vec2 a; varying vec2 v; void main() { v = a; gl_Position = vec4(a, 0., 1.); }';
  const GEHEN_FRAG = `#extension GL_OES_standard_derivatives : enable
    precision highp float; varying vec2 v; uniform float pad, size, turn, ink, wind, alpha; uniform vec2 sway; uniform vec3 eye[4];
    float h(vec3 p) { p = fract(p * .3183099 + vec3(.1, .2, .3)); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
      return mix(mix(mix(h(i), h(i + vec3(1, 0, 0)), f.x), mix(h(i + vec3(0, 1, 0)), h(i + vec3(1, 1, 0)), f.x), f.y), mix(mix(h(i + vec3(0, 0, 1)), h(i + vec3(1, 0, 1)), f.x), mix(h(i + vec3(0, 1, 1)), h(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
    void main() {
      vec2 p = v * pad / size; float r = length(p), px = fwidth(r) + 1e-5;
      // the shadow it throws on the page, violet-grey and soft
      vec2 q = (p - vec2(.03, -.09)) / vec2(1., .99); float sh = .3 * pow(1. - smoothstep(.8, 1.24, length(q)), 1.6);
      float body = 1. - smoothstep(1. - px, 1. + px, r); r = min(r, .99999); vec2 d = length(p) > .99999 ? normalize(p) * .99999 : p;
      vec3 n = vec3(d, sqrt(max(0., 1. - dot(d, d)))), m = n;
      m.xz = mat2(cos(sway.x), -sin(sway.x), sin(sway.x), cos(sway.x)) * m.xz; m.yz = mat2(cos(sway.y), -sin(sway.y), sin(sway.y), cos(sway.y)) * m.yz;
      // whirls: every eye gives the stroke one turn round it, and the distance to the nearest eye winds it in; where two whirls meet,
      // their strokes run together in points, as they do in the print
      vec2 z = m.xy / (1.02 + m.z); float ph = turn, near = 9., sm = 0.;
      for (int i = 0; i < 4; i++) { vec2 e = eye[i].xy, c = z - e; float e2 = dot(e, e), l = distance(m, vec3(2. * e, 1. - e2) / (1. + e2)); near = min(near, l); sm += exp(-l * 22.); ph += eye[i].z * atan(c.y, c.x); }
      float far = -log(sm) / 22.; ph += (42. + 20. * wind) * pow(max(far, .0005), .84) + (n3(m * 2.1 + 3.) - .5) * 2.2 + (n3(m * 7.) - .5) * .7;
      float s = cos(ph), w = fwidth(s) + 1e-4;
      // the brush: strokes swell and thin out, are thinner on the side away from the light, and here and there the hairs part
      float lit = dot(n, normalize(vec3(.35, .55, .75))), thr = .02 + (n3(m * 3.4 + 11.) - .5) * 1.15 + .5 * smoothstep(.45, -.25, lit) + .3 * smoothstep(.86, 1., r);
      thr = mix(1.25, thr, smoothstep(0., 1., ink * 2.2 - near * 1.5)); float st = smoothstep(-w, w, s - thr);
      float part = smoothstep(.6, .66, n3(m * 5.3 + 23.)), u = sin(ph - .35), uw = fwidth(u) + 1e-4; st *= 1. - part * step(0., s) * (1. - smoothstep(.07, .07 + uw * 1.5, abs(u)));
      st *= 1. - smoothstep(1.1, 2.2, w);
      vec3 violet = mix(vec3(.285, .235, .53), vec3(.40, .335, .68), smoothstep(.2, .95, lit)), c = mix(vec3(.043, .033, .066), violet, st);
      // the gold line of the edge, drawn thicker towards the light and broken where the brush ran dry
      float ang = atan(p.y, p.x), gw = (.0035 + .0075 * smoothstep(-.5, 1., cos(ang - .75))) * smoothstep(.2, .34, n3(vec3(cos(ang), sin(ang), .4) * 2.6)), gd = abs(length(p) - .985) - gw;
      c = mix(c, vec3(.80, .69, .36), (1. - smoothstep(-px, px, gd)) * smoothstep(.0, .5, ink) * step(.001, gw));
      float a = body + sh * (1. - body); gl_FragColor = vec4(mix(vec3(.17, .13, .27) * sh, c, body), a) * alpha;
    }`;
  let gehen = null;
  function gehenStop() {
    if (!gehen) return;
    const o = gehen; gehen = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.off) o.off();
    o.els.forEach(e => e.classList.add('is-off'));
    setTimeout(() => { o.els.forEach(e => e.remove()); o.gl?.getExtension('WEBGL_lose_context')?.loseContext(); }, 520);
  }
  function gehenFor(peek, card, code, set, delay) {
    gehenStop();
    if (!card || !(set ? GEHEN_CARDS[set] || [] : Object.values(GEHEN_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), lin = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a))), soft = k => k * k * (3 - 2 * k), mix = (a, b, k) => a + (b - a) * k;
    const RISE = 2600, SWELL = 3400, IN = 950, OUT = 1900, PAD = 1.3, o = gehen = { peek, t: 0, raf: 0, els: [], off: null, gl: null };
    o.t = setTimeout(() => {
      if (gehen !== o || peek.hidden) return;
      const el = document.createElement('div'); el.className = 'fx-gehen'; el.setAttribute('aria-hidden', 'true'); const cv = document.createElement('canvas'); el.append(cv); cv.style.inset = 'auto';
      const gl = o.gl = cv.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' }); if (!gl || !gl.getExtension('OES_standard_derivatives')) return;
      const pr = gl.createProgram(); for (const [k, s] of [[gl.VERTEX_SHADER, GEHEN_VERT], [gl.FRAGMENT_SHADER, GEHEN_FRAG]]) { const x = gl.createShader(k); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(pr, x); } gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return;
      gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const at = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
      const U = {}; for (const k of ['pad', 'size', 'turn', 'ink', 'wind', 'alpha', 'sway', 'eye']) U[k] = gl.getUniformLocation(pr, k); gl.uniform1f(U.pad, PAD);
      peek.append(el); o.els.push(el); let W, H, z, rad, w0 = 0;
      const fit = () => {
        W = peek.clientWidth; H = peek.clientHeight; w0 = W; el.style.height = '0'; const full = Math.max(H, peek.scrollHeight); el.style.height = `${full}px`;
        const C = restBox(fig, peek), I = info ? restBox(info, peek) : { l: W, t: full }, under = I.l < C.r; z = (C.b - C.t) / 586; let x, y;
        // it may never lie under the facts: beside them it keeps to the left and low, on a phone it looks out at the sides and the foot of the card
        if (under) { rad = Math.min(292 * z, W * .56); x = (C.l + C.r) / 2; y = I.t - 16 - rad; }
        else { rad = Math.min(285 * z, (I.l - 28) / 2); x = Math.min(Math.max(rad + 8, C.l - rad * .22), I.l - 20 - rad); y = Math.min(C.b - rad * .35, full - rad - 12); }
        const D = Math.min(devicePixelRatio || 1, 1.5), s = rad * PAD * 2; cv.style.cssText += `;left:${x - s / 2}px;top:${y - s / 2}px;width:${s}px;height:${s}px`; cv.width = cv.height = Math.round(s * D); gl.viewport(0, 0, cv.width, cv.height);
        // the eyes of the whirls sit where one can see them: out at the left and the foot, the others behind the card;
        // with more of the sphere in sight, one great whirl takes the middle
        gl.uniform3fv(U.eye, under ? [-.1, -.52, 1, .56, -.06, -1, -.5, .2, 1, .16, .3, -1] : C.l > rad * 1.1 ? [-.2, .16, 1, .1, -.5, -1, .62, .34, 1, -.72, -.36, -1] : [-.37, .05, 1, .03, -.47, -1, .3, .2, 1, -.18, .56, -1]);
      };
      const draw = (q) => { gl.uniform1f(U.size, q.size); gl.uniform1f(U.turn, q.turn); gl.uniform1f(U.ink, q.ink); gl.uniform1f(U.wind, q.wind); gl.uniform1f(U.alpha, q.alpha); gl.uniform2f(U.sway, q.sx, q.sy); cv.style.transform = `translate3d(0,${q.y.toFixed(2)}px,0)`; gl.drawArrays(gl.TRIANGLES, 0, 3); };
      fit(); requestAnimationFrame(() => { if (gehen === o) el.classList.add('is-on'); });
      const still = () => draw({ size: 1, turn: 1.4, ink: 2, wind: 0, alpha: 1, sx: 0, sy: 0, y: 0 }); let rt = 0, last = 0, t = 0, age = 0, turn = 0, kick = -1e9;
      const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (gehen === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { fit(); if (reduce) still(); } }, 160); }, onToss = e => { if (reduce || e.target.closest('button, a') || age < RISE || age - kick < IN + OUT) return; kick = age; };
      fig.addEventListener('click', onToss); addEventListener('resize', onSize); o.off = () => { clearTimeout(rt); fig.removeEventListener('click', onToss); removeEventListener('resize', onSize); };
      if (reduce) { still(); return; }
      const tick = now => {
        if (gehen !== o) return; o.raf = requestAnimationFrame(tick); const dt = last ? Math.min(.05, (now - last) / 1000) : 0; last = now; t += dt; age += dt * 1000;
        const since = age - kick, pull = since < IN ? soft(lin(since, 0, IN)) : 1 - soft(lin(since, IN, IN + OUT)), up = 1 - (1 - lin(age, 0, RISE)) ** 3, rise = 1 - up;
        turn += dt * (.62 + 1.5 * rise + 6.5 * pull); // the strokes run inwards
        draw({ size: mix(.84, 1, up) * (1 - .12 * pull), turn, ink: 2 * soft(lin(age, 250, 250 + SWELL)), wind: pull, alpha: soft(lin(age, 0, 900)), sx: .16 * Math.sin(t * .23), sy: .1 * Math.sin(t * .31 + 1), y: rise * 110 * z + up * 5 * Math.sin(t * .8) });
      };
      o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- The halo (Digimon BT18-102 P2, Susanoomon ACE). Behind the helmet of the print stands a heavy ring with eight blades, scored
     from the rim to the hole, every blade folded along a ridge. The same halo is built behind the head of the card, with the
     measures taken from the print, but all of gold: where the print is black there is only a deeper gold, so that the folds still
     read, and its left half is the mirror of its right. The ring closes from below, then the blades slide out of it one after
     another from left to right like the ribs of a fan. That is all it does; afterwards it stands still. Reduced motion: the
     halo, finished. */
  const SUSA_CARDS = { bt18: ['BT18-102 P2'] };
  let susa = null;
  function susaStop() {
    if (!susa) return;
    const o = susa; susa = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.off) o.off();
    o.els.forEach(e => e.classList.add('is-off'));
    setTimeout(() => o.els.forEach(e => e.remove()), 520);
  }
  function susaFor(peek, card, code, set, delay) {
    susaStop();
    if (!card || !(set ? SUSA_CARDS[set] || [] : Object.values(SUSA_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), TAU = Math.PI * 2, lin = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a))), mix = (a, b, k) => a + (b - a) * k;
    const RING = 1150, FIRST = 820, NEXT = 150, OUT = 720, REACH = 2.5, o = susa = { peek, t: 0, raf: 0, els: [], off: null };
    // angles in degrees from the top, clockwise; lengths in radii of the hole. The blades stand every 45 degrees, the slanted ones a little lower, as printed
    const BLADES = [-137, -89, -49, 0, 49, 89, 137, 180], INK = '#ab7c22', at = (d, r) => [Math.sin(d * Math.PI / 180) * r, -Math.cos(d * Math.PI / 180) * r];
    o.t = setTimeout(() => {
      if (susa !== o || peek.hidden) return;
      const el = document.createElement('div'); el.className = 'fx-susa'; el.setAttribute('aria-hidden', 'true'); const cv = document.createElement('canvas'), x = cv.getContext('2d'); el.append(cv); cv.style.inset = 'auto'; peek.append(el); o.els.push(el);
      let W, H, D, u, w0 = 0, gold, pale, deep, dark, dusk;
      const fit = () => {
        W = peek.clientWidth; H = peek.clientHeight; w0 = W; D = Math.min(devicePixelRatio || 1, 2); el.style.height = '0'; el.style.height = `${Math.max(H, peek.scrollHeight)}px`;
        const C = restBox(fig, peek), I = info ? restBox(info, peek) : { l: W, t: C.b }, under = I.l < C.r, cx = (C.l + C.r) / 2;
        // the side blades end before the facts; the ring stands whole above the top edge of the card, and where there is little room the top blade runs out of the picture as it does in print
        u = Math.min((under ? W - 3 - cx : I.l - 14 - cx) / REACH, (cx - 3) / REACH, (C.b - C.t) * .215); const whole = (C.t - 6) / 2.19; if (whole > u * .85) u = Math.min(u, whole); const cy = Math.max(C.t + u * .3, u * 1.56 + 12), s = u * (REACH + .2) * 2;
        cv.style.cssText += `;left:${cx - s / 2}px;top:${cy - s / 2}px;width:${s}px;height:${s}px`; cv.width = cv.height = Math.round(s * D);
        // gold, brightest over the head and the same to both sides
        const foil = (c, m, e) => { const g = x.createLinearGradient(-2.4, 0, 2.4, 0); [[0, e], [.27, m], [.5, c], [.73, m], [1, e]].forEach(([k, q]) => g.addColorStop(k, q)); return g; };
        gold = foil('#efcd58', '#e8bf48', '#dfb03e'); pale = foil('#fbeca6', '#f8e291', '#f3d67c'); deep = foil('#d9a93a', '#d19e34', '#c8932f'); dark = foil('#d3a136', '#cc9931', '#c5902d'); dusk = foil('#e2b94e', '#dcb046', '#d5a640');
      };
      const poly = (pts, fill, w) => { x.beginPath(); pts.forEach(p => x.lineTo(...p)); x.closePath(); if (fill) { x.fillStyle = fill; x.fill(); } if (w) { x.lineWidth = w; x.strokeStyle = INK; x.stroke(); } };
      // an ink or light stroke that tapers at both ends, or only at its far one
      const dash = (a, b, w, c, both) => { const dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1, nx = -dy / m * w / 2, ny = dx / m * w / 2, k = both ? .45 : .0; x.fillStyle = c; x.beginPath(); x.moveTo(...(both ? a : [a[0] + nx, a[1] + ny])); x.lineTo(a[0] + dx * k + nx, a[1] + dy * k + ny); x.lineTo(...b); x.lineTo(a[0] + dx * k - nx, a[1] + dy * k - ny); if (!both) x.lineTo(a[0] - nx, a[1] - ny); x.closePath(); x.fill(); };
      // one blade: s is the side its gold faces, away from the top; out is how far it has slid, 0 to 1
      const blade = (d, out) => {
        const s = d > 0 ? 1 : -1, P = (r, e) => at(d + s * e, r), tall = d === 0 || d === 180 ? 2.42 : Math.abs(d) === 89 ? 2.46 : 2.37, lift = at(d, (out - 1) * 1.15); x.save(); x.translate(...lift);
        if (d === 0 || d === 180) { for (const m of [1, -1]) { x.save(); x.scale(m, 1); const p = (r, e) => at(d + (d ? -e : e), r), tip = p(tall, 0), low = p(1.5, 11.5);
          poly([tip, p(1.2, 0), p(1.2, 9), low], gold, .034); poly([tip, p(1.2, 0), p(1.2, 3.4), p(1.66, 4.4)], pale); poly([tip, p(1.86, 5.2), p(1.5, 8), p(1.2, 6.6), p(1.2, 9), low], dusk); poly([tip, p(1.2, 0), p(1.2, 9), low], null, .034); dash(p(1.54, 9.6), p(1.95, 4.6), .028, INK); dash(p(1.5, 6), p(1.82, 3.4), .016, INK); const c = p(1.95, 1.7), q = at(d, .16); dash([c[0] - q[0], c[1] - q[1]], [c[0] + q[0], c[1] + q[1]], .03, 'rgb(255 255 250 / .9)', true); x.restore(); }
          dash(at(d, tall), at(d, 1.2), .03, INK); x.restore(); return; }
        const tip = P(tall, 0), ridge = P(1.66, -1), low = P(1.5, 12.5), foot = P(1.3, 7), back = P(tall - .19, -4.6), heel = P(1.5, -11.5), root = P(1.2, -8);
        // the dark side with its edge, then the gold one
        poly([tip, back, heel, root, foot, ridge], dark, .04); poly([tip, P(tall - .16, -2.6), P(1.72, -5.4), ridge], dusk); poly([tip, ridge, foot, low], gold, .034); poly([tip, P(1.98, 2.9), P(1.6, 5.2), P(1.64, .6)], pale);
        x.save(); x.globalAlpha = .85; poly([foot, low, P(1.66, 8.8), P(1.46, 6.6)], deep); x.restore(); poly([tip, ridge, foot, low], null, .034);
        dash(tip, ridge, .035, INK); dash(P(1.5, -11.2), P(1.98, -6.2), .05, INK); dash(P(1.56, 10.6), P(1.95, 5.4), .028, INK); dash(P(1.5, 4.6), P(1.82, 2.6), .016, INK);
        // where the light tears the ink, always slanting the same way
        for (const [r, e, l, w] of [[2.16, -3.1, .3, .035], [1.9, -6.2, .26, .022], [1.92, 1.6, .34, .03], [1.74, 4.4, .2, .016]]) { const c = P(r, e), q = at(d, l / 2); dash([c[0] - q[0], c[1] - q[1]], [c[0] + q[0], c[1] + q[1]], w, 'rgb(255 255 250 / .88)', true); }
        x.restore();
      };
      const ring = k => { // k: closed from the foot up to the top
        x.save(); if (k < 1) { x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, 3, Math.PI / 2 - Math.PI * k, Math.PI / 2 + Math.PI * k); x.closePath(); x.clip(); }
        const hole = () => { x.moveTo(1, 0); x.arc(0, 0, 1, 0, TAU, true); };
        // the dark edge behind the face: straight from corner to corner, with a light facet along it
        const rim = []; for (let i = 0; i < 24; i++) rim.push(at(i * 15 + 7.5, i % 3 === 1 ? 1.5 : 1.545)); x.beginPath(); rim.forEach(p => x.lineTo(...p)); x.closePath(); hole(); x.fillStyle = dark; x.fill('evenodd'); x.lineWidth = .042; x.strokeStyle = INK; x.beginPath(); rim.forEach(p => x.lineTo(...p)); x.closePath(); x.stroke();
        for (let i = 0; i < 24; i++) if (i % 3 !== 2) poly([at(i * 15 + 9.5, 1.5), at(i * 15 + 20.5, 1.5), at(i * 15 + 19, 1.457), at(i * 15 + 11, 1.457)], dusk);
        // the face
        x.beginPath(); x.arc(0, 0, 1.385, 0, TAU); hole(); x.fillStyle = gold; x.fill('evenodd');
        const wedge = (a, b, r0, r1, c) => { x.beginPath(); x.arc(0, 0, r1, (a - 90) * Math.PI / 180, (b - 90) * Math.PI / 180); x.arc(0, 0, r0, (b - 90) * Math.PI / 180, (a - 90) * Math.PI / 180, true); x.closePath(); x.fillStyle = c; x.fill(); };
        const both = f => { for (const m of [1, -1]) { x.save(); x.scale(m, 1); f(); x.restore(); } }; // the right half, and the same mirrored
        both(() => { for (let i = 0; i < 4; i++) { const a = i * 45 + 22.5; wedge(a - 6.5, a - 1, 1.02, 1.375, pale); wedge(a + 3.6, a + 6, 1.02, 1.375, pale); wedge(a - 13, a - 10.6, 1.02, 1.375, deep); wedge(a + 8.6, a + 12, 1.02, 1.375, deep); } });
        x.lineWidth = .03; x.strokeStyle = INK; x.beginPath(); x.arc(0, 0, 1.385, 0, TAU); x.stroke(); x.lineWidth = .014; x.beginPath(); x.arc(0, 0, 1.045, 0, TAU); x.stroke();
        // scored in groups, long strokes from the rim and short ones from the hole
        both(() => { for (let i = 0; i < 4; i++) { const a = i * 45 + 22.5, j = (i * 7 % 5 - 2) * .5; for (const [e, r0, r1, w] of [[-15.5, 1.385, 1.04, .026], [-13.4, 1.385, 1.1, .014], [-10.4, 1.385, 1.03, .03], [-9.1, 1.385, 1.17, .012], [-7.6, 1.385, 1.06, .02], [-.6, 1.385, 1.14, .013], [.9, 1.385, 1.03, .03], [2.2, 1.385, 1.08, .015], [6.4, 1.385, 1.05, .024], [7.6, 1.385, 1.2, .012], [11.6, 1.385, 1.03, .03], [13.2, 1.385, 1.12, .015], [-4.4, 1.03, 1.17, .015], [4.4, 1.03, 1.14, .013], [9.6, 1.03, 1.2, .016], [-12, 1.03, 1.15, .012]]) dash(at(a + e + j, r0), at(a + e + j, r1), w, INK); } });
        // the blocks that carry the blades
        for (const d of BLADES) { const s = d > 0 ? 1 : -1, P = (r, e) => at(d + s * e, r); if (d === 0 || d === 180) { both(() => { const b = [P(1.0, 0), P(1.63, 0), P(1.42, 9), P(1.36, 13), P(1.0, 10.5)]; poly(b, gold, .03); poly([P(1.03, 0), P(1.62, 0), P(1.42, 5), P(1.03, 4)], pale); poly([P(1.03, 9.6), P(1.33, 12), P(1.37, 9), P(1.03, 7)], deep); poly(b, null, .03); dash(P(1.38, 8.2), P(1.12, 7.4), .016, INK); dash(P(1.4, 5), P(1.2, 4.4), .012, INK); }); dash(at(d, 1.62), at(d, 1.06), .026, INK); continue; } const b = [P(1.0, 10.5), P(1.36, 13.5), P(1.4, 7), P(1.63, -1), P(1.44, -9.5), P(1.0, -9)]; poly(b, gold, .03); poly([P(1.03, -1.5), P(1.6, -1), P(1.43, -8.4), P(1.03, -7.8)], pale); poly([P(1.03, 9.4), P(1.32, 12), P(1.36, 7.4), P(1.03, 5.4)], deep); poly(b, null, .03); dash(P(1.62, -1), P(1.06, -1.4), .026, INK); for (const [e, r, w] of [[8.2, 1.12, .016], [4, 1.2, .012], [-5.2, 1.22, .014]]) dash(P(1.38, e), P(r, e), w, INK); dash(P(1.1, -4.4), P(1.42, -3.2), .03, 'rgb(255 255 250 / .85)', true); }
        x.lineWidth = .046; x.strokeStyle = INK; x.beginPath(); x.arc(0, 0, 1, 0, TAU); x.stroke();
        // light caught on the rim of the hole and across the face
        both(() => { for (const [d, r0, r1, w] of [[2, 1.0, 1.15, .022], [24.6, 1.24, 1.46, .02], [27, 1.14, 1.48, .034], [68, 1.1, 1.43, .032], [112, 1.12, 1.42, .03]]) dash(at(d, r0), at(d, r1), w, 'rgb(255 255 250 / .9)', true); }); dash(at(0, .99), at(0, 1.27), .05, 'rgb(255 255 250 / .9)', true);
        x.restore();
      };
      const ease = k => 1 - (1 - k) ** 3, spring = k => { const q = k - 1; return 1 + 1.9 * q * q * q + .9 * q * q; }; // a little past its place and back
      const draw = age => {
        x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); const k = ease(lin(age, 0, RING)), s = u * D * mix(.93, 1, k); x.setTransform(s, 0, 0, s, cv.width / 2, cv.height / 2); x.lineJoin = 'miter'; x.miterLimit = 4; x.lineCap = 'butt';
        // the blades come out from under the ring, so nothing of them shows in the hole
        x.save(); x.beginPath(); x.rect(-3, -3, 6, 6); x.moveTo(1.2, 0); x.arc(0, 0, 1.2, 0, TAU, true); x.clip('evenodd'); BLADES.forEach((d, i) => { const v = lin(age, FIRST + i * NEXT, FIRST + i * NEXT + OUT); if (v > 0) { x.save(); x.rotate((1 - ease(v)) * -.2); blade(d, spring(v)); x.restore(); } }); x.restore(); ring(k);
      };
      const END = FIRST + BLADES.length * NEXT + OUT; fit(); requestAnimationFrame(() => { if (susa === o) el.classList.add('is-on'); }); let rt = 0, last = 0, age = reduce ? END : 0;
      const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (susa === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { fit(); draw(age); } }, 160); }; addEventListener('resize', onSize); o.off = () => { clearTimeout(rt); removeEventListener('resize', onSize); };
      const tick = now => { if (susa !== o) return; age += last ? Math.min(50, now - last) : 0; last = now; draw(age); if (age < END) o.raf = requestAnimationFrame(tick); };
      if (reduce) draw(END); else o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- The eight wings (Digimon EX2-073 P3, Gallantmon: Crimson Mode). The print has two inks, gold for what is lit and crimson for
     the ground and every line, and the four pairs of wings here keep to them. Their build is an angel's: an arm that rises in an
     arch, long feathers hanging from it that are broad, soft at the end and bend outwards, and over their quills row upon
     row of shorter ones, down to the small down on the arm. They open behind the card, the upper pairs first, every fan led by
     its front feather with the others following; the two sides are mirror images. Once open they stand still, and from where they
     meet comes a soft crimson light that breathes slowly. No feather lies under the facts. Reduced motion: the wings open, the
     light still. */
  const GALLANT_CARDS = { bt18: ['EX2-073 P3'] };
  // one side. The shoulder (x from the middle, y from the top edge) and the length in card heights; angles in degrees from the top, outwards, of
  // the leading and the trailing feather; which feather is the longest, and how much shorter the first and the last one are
  const GALLANT_WINGS = [{ x: .1, y: .12, a: 2, b: 42, len: .48, top: .25, lead: .12, tail: .42 }, { x: .23, y: .15, a: 43, b: 84, len: .64, top: .14, lead: .08, tail: .64 },
    { x: .25, y: .4, a: 92, b: 160, len: .46, top: .8, lead: .5, tail: .14 }, { x: .17, y: .72, a: 116, b: 172, len: .62, top: .5, lead: .5, tail: .2 }];
  let gallant = null;
  function gallantStop() {
    if (!gallant) return;
    const o = gallant; gallant = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.off) o.off();
    o.els.forEach(e => e.classList.add('is-off'));
    setTimeout(() => o.els.forEach(e => e.remove()), 520);
  }
  function gallantFor(peek, card, code, set, delay) {
    gallantStop();
    if (!card || !(set ? GALLANT_CARDS[set] || [] : Object.values(GALLANT_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), lin = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a))), mix = (a, b, k) => a + (b - a) * k, RAD = Math.PI / 180;
    const GOLD = '#e2c046', RED = '#d60730', OPEN = 1500, NEXT = 210, o = gallant = { peek, t: 0, raf: 0, els: [], off: null };
    // out past its place by a little, and back
    const settle = k => { const q = k - 1; return 1 + 1.7 * q * q * q + .7 * q * q; }, ease = k => 1 - (1 - k) ** 3;
    o.t = setTimeout(() => {
      if (gallant !== o || peek.hidden) return;
      const el = document.createElement('div'); el.className = 'fx-gallant'; el.setAttribute('aria-hidden', 'true'); const light = document.createElement('i'), cv = document.createElement('canvas'), x = cv.getContext('2d'); el.append(light, cv); cv.style.inset = 'auto'; peek.append(el); o.els.push(el);
      let W, H, D, h, ox, oy, bx, by, bw, bh, shut, w0 = 0, wings;
      // the rows of one wing, the long feathers first; t runs from the leading edge to the trailing one
      const ROWS = [{ n: 11, r: 1, w: .128, bend: .17 }, { n: 11, r: .68, w: .108, bend: .14 }, { n: 11, r: .43, w: .09, bend: .1 }, { n: 12, r: .24, w: .07, bend: .05 }], tall = (g, t) => 1 - (t < g.top ? g.lead * ((g.top - t) / g.top) ** 1.5 : g.tail * ((t - g.top) / (1 - g.top)) ** 1.7);
      // a point of the arm, s from the shoulder to the wrist, with x along the leading feather and y towards the trailing one
      const arm = s => [.56 * s + .03 * s * (1 - s), -.36 * s * (1 - s) - .012 * s], place = (a, L, s) => { const [p, q] = arm(s), c = Math.sin(a), d = -Math.cos(a); return [(p * c - q * d) * L, (p * d + q * c) * L]; };
      const long = (g, t) => tall(g, t) - .51 * (1 - t) ** 1.15;
      const fit = () => {
        W = peek.clientWidth; H = peek.clientHeight; w0 = W; D = Math.min(devicePixelRatio || 1, 2); el.style.height = '0'; const full = Math.max(H, peek.scrollHeight); el.style.height = `${full}px`;
        const C = restBox(fig, peek), I = info ? restBox(info, peek) : { l: W, t: full, r: W, b: full }, under = I.l < C.r, p0 = peek.getBoundingClientRect(), k = peek.querySelector('.peek-close, .cp-close')?.getBoundingClientRect(); shut = k && k.width ? [k.left - p0.left + k.width / 2, k.top - p0.top + k.height / 2 + peek.scrollTop] : null;
        h = C.b - C.t; ox = (C.l + C.r) / 2; oy = C.t + h * .42;
        // a wing is drawn as long as the print has it, and shorter only where it would leave the picture above or below, or reach the facts
        const free = (px, py) => py > 5 && (under ? py < I.t - 10 : py < Math.max(H, C.b + 60) - 5 && !(px > I.l - 16 && py > I.t - 16 && py < I.b + 16));
        wings = GALLANT_WINGS.map(g => { let L = g.len * h; for (; L > h * .14; L *= .985) { let ok = true; for (let i = 0; i <= 9 && ok; i++) { const t = i / 9, a = mix(g.a, g.b, t) * RAD, n = L * long(g, t), [p, q] = place(g.a * RAD, L, 1 - t); for (const v of [.7, 1]) { const u = a + .17 * v * .8, X = ox + g.x * h + p + Math.sin(u) * n * v, Y = C.t + g.y * h + q - Math.cos(u) * n * v; ok = ok && free(X, Y); } } if (ok) break; } return { ...g, L, X: g.x * h, Y: C.t + g.y * h }; });
        const R = Math.max(...wings.map(g => g.X + g.L)) * 1.04; bx = Math.max(0, ox - R); by = Math.max(0, Math.min(...wings.map(g => g.Y - g.L * 1.06))); bw = Math.min(W, ox + R) - bx; bh = Math.min(full, Math.max(...wings.map(g => g.Y + g.L * 1.06))) - by;
        cv.style.cssText += `;left:${bx}px;top:${by}px;width:${bw}px;height:${bh}px`; cv.width = Math.round(bw * D); cv.height = Math.round(bh * D); light.style.cssText = `left:${ox - h}px;top:${oy - h}px;width:${h * 2}px;height:${h * 2}px`;
      };
      // a feather along +x from 0 to l: narrow at the quill, widening all the way and round at the end; it bends by b towards the trailing edge
      const feather = (l, w, b) => { const B = s => b * l * s * s; x.beginPath(); x.moveTo(0, -w * .2); x.bezierCurveTo(l * .28, -w * .52 + B(.18), l * .66, -w * .62 + B(.6), l * .86, -w * .36 + B(.84)); x.bezierCurveTo(l * .95, -w * .22 + B(.94), l * 1.0, -w * .02 + B(1), l * 1.0, w * .1 + B(1)); x.bezierCurveTo(l * .985, w * .24 + B(1), l * .93, w * .36 + B(.94), l * .84, w * .45 + B(.84)); x.bezierCurveTo(l * .64, w * .62 + B(.62), l * .3, w * .52 + B(.26), 0, w * .22); x.closePath(); };
      const wing = (g, k) => { // k: how far it is open, per wing 0 to 1
        if (k <= 0) return; const L = g.L, grow = mix(.35, 1, ease(lin(k, 0, .72))), fold = g.a + (g.b - g.a) * .12, ang = t => mix(fold - 9 * (1 - t), mix(g.a, g.b, t), settle(lin(k, .06 + t * .26, .74 + t * .26))), lead = ang(0) * RAD, line = Math.max(.7, h * .0017);
        x.strokeStyle = RED; x.lineJoin = 'round'; x.lineCap = 'round';
        const hair = (l, b, s, e, y0, y1, k) => { const B = v => b * l * v * v, m = (s + e) / 2; x.beginPath(); x.moveTo(l * s, B(s) + y0); x.quadraticCurveTo(l * m, B(m) * .98 + (y0 + y1) / 2, l * e, B(e) + y1); x.globalAlpha = k; x.lineWidth = line * .75; x.stroke(); x.globalAlpha = 1; };
        // in every row each feather lies over the one in front of it, so the leading edge shows them as slim strips
        for (const [ri, row] of ROWS.entries()) for (let i = 0; i < row.n; i++) {
          const t = ri ? Math.min(1, (i + (ri % 2 ? .5 : 0)) / (row.n - 1)) : i / (row.n - 1), a = ang(t) * RAD - Math.PI / 2, [p, q] = place(lead, L * grow, 1 - t), l = L * (ri ? mix(.3, long(g, t), .75) : long(g, t)) * row.r * (1 - .03 * ((i * 7 + ri * 3) % 3)) * grow, w = L * row.w * mix(1, .9, t);
          x.save(); x.translate(p, q); x.rotate(a); feather(l, w, row.bend); x.fillStyle = GOLD; x.fill(); x.lineWidth = line; x.stroke();
          if (ri < 3) { const b = row.bend; hair(l, b, ri ? .55 : .4, .9, w * .04, w * .06, .8); if (!ri) { hair(l, b, .7, .8, w * .05, w * .3, .55); hair(l, b, .56, .66, w * .05, w * .32, .55); } else if (ri === 1 && i % 2) hair(l, b, .72, .83, w * .05, w * .28, .55); }
          x.restore();
        }
        // the arm: an arch of plain gold with a little down along it
        x.save(); x.rotate(lead - Math.PI / 2); const S = L * grow, top = [], low = []; for (let i = 0; i <= 12; i++) { const s = i / 12, [p, q] = arm(s), e = .042 * Math.sqrt(Math.max(0, 1 - s * s * .94)); top.push([p * S, (q - e * .7) * S]); low.unshift([p * S, (q + e) * S]); }
        const run = pts => { for (let i = 1; i < pts.length - 1; i++) x.quadraticCurveTo(...pts[i], (pts[i][0] + pts[i + 1][0]) / 2, (pts[i][1] + pts[i + 1][1]) / 2); x.lineTo(...pts.at(-1)); };
        x.beginPath(); x.moveTo(...top[0]); run(top); x.quadraticCurveTo(S * .585, -S * .008, ...low[0]); run(low); x.closePath(); x.fillStyle = GOLD; x.fill(); x.lineWidth = line; x.stroke();
        for (let i = 0; i < 11; i++) { const [p, q] = arm(.14 + i * .078), e = S * .014, X = p * S, Y = (q + (i % 2 ? .012 : -.008)) * S; x.beginPath(); x.moveTo(X - e, Y - e * .5); x.quadraticCurveTo(X + e * .9, Y - e * .3, X + e * .5, Y + e * .9); x.lineWidth = line * .8; x.stroke(); }
        x.restore();
      };
      const draw = age => {
        x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, cv.width, cv.height);
        // the third pair hangs over the fourth, the second over the first
        for (const m of [1, -1]) [0, 1, 3, 2].forEach(i => { const g = wings[i]; x.setTransform(D * m, 0, 0, D, (ox - bx + m * g.X) * D, (g.Y - by) * D); wing(g, lin(age, i * NEXT, i * NEXT + OPEN)); });
        // the crimson light on the gold nearest to it
        x.setTransform(D, 0, 0, D, -bx * D, -by * D); x.globalCompositeOperation = 'source-atop'; const g = x.createRadialGradient(ox, oy, h * .2, ox, oy, h * .74); g.addColorStop(0, 'rgb(198 0 36 / .2)'); g.addColorStop(.5, 'rgb(198 0 36 / .06)'); g.addColorStop(1, 'rgb(198 0 36 / 0)'); x.fillStyle = g; x.fillRect(bx, by, bw, bh);
        if (shut) { const [sx, sy] = shut, s = x.createRadialGradient(sx, sy, 15, sx, sy, 34); s.addColorStop(0, 'rgb(0 0 0 / .9)'); s.addColorStop(1, 'rgb(0 0 0 / 0)'); x.globalCompositeOperation = 'destination-out'; x.fillStyle = s; x.fillRect(sx - 34, sy - 34, 68, 68); }
      };
      const END = NEXT * 3 + OPEN; fit(); requestAnimationFrame(() => { if (gallant === o) el.classList.add('is-on'); }); let rt = 0, last = 0, age = reduce ? END : 0;
      const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (gallant === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { fit(); draw(age); } }, 160); }; addEventListener('resize', onSize); o.off = () => { clearTimeout(rt); removeEventListener('resize', onSize); };
      const tick = now => { if (gallant !== o) return; age += last ? Math.min(50, now - last) : 0; last = now; draw(age); if (age < END) o.raf = requestAnimationFrame(tick); };
      if (reduce) draw(age); else o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- The first meeting (Digimon BT17-102 P3, Greymon). Behind the card the close of the 1999 film is told again in soft warm
     silhouettes, all of them drawn here (no frame of the film is used): Greymon, lying in the grass, sets its claws down and
     lowers its head; the child steps up, lifts both hands to its snout, and the eye closes. Some four seconds of film run
     over twelve here, once, and the last picture stays. The place is measured from the facts and the window so that the two
     of them meet clear of the card; the greys of the facts turn a warm brown meanwhile (card-fx.css). Reduced motion: the
     last picture. */
  const BOND_CARDS = { bt17: ['BT17-102 P3'] };
  /* the drawing, on a field of 1600 x 900 with the ground at 760. Every track is [seconds, numbers...]: the numbers glide from key to key */
  const BOND = {
    // the head is one piece: where the eye is, and the turn in degrees
    head: [[0, 838, 120, 1.6], [.7, 838, 120, 1.6], [3.1, 780, 95, .8], [6, 928, 195, 0], [8.8, 942, 200, -.8], [10.5, 980, 185, -5.6]],
    // how far the eye is open
    eye: [[0, 1], [9.5, 1], [10.6, .34], [11.5, 0]],
    // the back, the neck up into the head, the throat, the belly
    body: [[0, -30, 14, 100, 100, 160, 160, 205, 222, 265, 217, 330, 232, 372, 215, 400, 190, 410, 115, 460, 40, 530, -5, 720, 60, 900, 350, 850, 455, 700, 470, 600, 495, 530, 497, 440, 485, 390, 495, 310, 535],
      [.7, -30, 14, 100, 100, 160, 160, 205, 222, 265, 217, 330, 232, 372, 215, 400, 190, 410, 115, 460, 40, 530, -5, 720, 60, 900, 350, 850, 455, 700, 470, 600, 495, 530, 497, 440, 485, 390, 495, 310, 535],
      [3.1, -30, 20, 100, 105, 160, 175, 210, 248, 285, 250, 335, 262, 370, 238, 372, 190, 380, 110, 415, 40, 470, -5, 660, 40, 850, 330, 790, 430, 690, 420, 640, 430, 570, 485, 470, 505, 400, 520, 300, 545],
      [6, -30, 2, 130, 92, 240, 165, 265, 215, 340, 250, 420, 300, 470, 290, 490, 235, 498, 185, 540, 130, 610, 95, 800, 130, 960, 420, 945, 532, 800, 520, 690, 508, 560, 510, 490, 520, 440, 560, 310, 572],
      [8.8, -30, 0, 136, 92, 244, 164, 273, 215, 352, 249, 426, 299, 478, 289, 500, 236, 510, 186, 555, 132, 625, 97, 808, 130, 972, 416, 960, 530, 816, 518, 704, 509, 568, 512, 492, 520, 436, 560, 310, 573],
      [10.5, -30, -26, 160, 90, 262, 155, 305, 215, 400, 245, 450, 292, 510, 285, 540, 240, 560, 190, 620, 140, 690, 105, 850, 130, 1010, 400, 1020, 512, 880, 508, 760, 512, 600, 518, 500, 518, 420, 560, 310, 578]],
    // the fore legs, shoulder to claw: the curled fist opens and is laid down
    near: [[0, 200, 450, 175, 585, 330, 596, 468, 624, 415, 700], [.7, 200, 450, 175, 585, 330, 596, 468, 624, 415, 700], [1.9, 215, 450, 190, 600, 350, 640, 500, 688, 555, 728], [3.1, 230, 450, 212, 618, 385, 668, 560, 704, 700, 736], [6, 290, 450, 262, 618, 425, 678, 600, 710, 722, 738], [10.5, 310, 450, 272, 610, 432, 678, 602, 706, 722, 738]],
    far: [[0, 300, 450, 340, 560, 425, 580, 490, 612, 520, 672], [.7, 300, 450, 340, 560, 425, 580, 490, 612, 520, 672], [3.1, 300, 520, 335, 558, 470, 545, 600, 568, 655, 620], [6, 440, 520, 472, 598, 620, 632, 780, 690, 915, 742], [10.5, 455, 520, 480, 594, 625, 630, 782, 690, 915, 742]],
    /* the child: head x y turn / neck, hip, hem / front leg, back leg (knee, ankle, toe) / arm (shoulder, elbow, hand) */
    child: [[0, 1240, 525, 0, 1238, 562, 1239, 625, 1243, 684, 1243, 715, 1243, 745, 1214, 762, 1251, 715, 1255, 745, 1236, 762, 1240, 576, 1244, 625, 1242, 668],
      [6, 1240, 525, 0, 1238, 562, 1239, 625, 1243, 684, 1243, 715, 1243, 745, 1214, 762, 1251, 715, 1255, 745, 1236, 762, 1240, 576, 1244, 625, 1242, 668],
      [7.1, 1212, 520, 0, 1215, 562, 1221, 628, 1224, 676, 1206, 710, 1205, 740, 1174, 758, 1235, 710, 1238, 740, 1211, 758, 1215, 578, 1206, 625, 1180, 648],
      [8.1, 1190, 517, 0, 1195, 560, 1205, 620, 1206, 676, 1186, 710, 1184, 740, 1152, 758, 1229, 706, 1242, 737, 1213, 758, 1190, 575, 1165, 582, 1117, 549],
      [8.8, 1186, 516, 1, 1192, 558, 1202, 617, 1204, 674, 1183, 709, 1181, 739, 1149, 758, 1228, 705, 1241, 737, 1212, 758, 1186, 572, 1160, 574, 1108, 535],
      [10, 1184, 512, 5, 1182, 548, 1191, 606, 1193, 669, 1176, 704, 1176, 737, 1143, 758, 1218, 702, 1232, 736, 1206, 758, 1170, 545, 1145, 515, 1110, 478],
      [11, 1182, 506, 9, 1174, 538, 1185, 600, 1186, 665, 1172, 700, 1172, 735, 1139, 758, 1212, 700, 1226, 735, 1202, 758, 1161, 531, 1133, 497, 1110, 457]],
    // seen from the eye: the helmet, the two long horns over it, the jaw, the stripes on the cheek
    helmet: [-303, -110, -228, -127, -163, -133, -171, -200, -164, -290, -134, -372, -108, -290, -96, -200, -63, -97, -42, -97, 7, -147, -15, -95, 18, -87, 57, -60, 87, -15, 97, 30, 132, 60, 172, 85, 207, 97, 237, 55, 255, 0, 262, -54, 277, -15, 283, 30, 272, 95, 252, 140, 258, 175, 257, 262, 237, 264, 192, 250, 132, 242, 82, 215, 32, 190, -3, 155, -23, 127, -68, 123, -123, 110, -125, 67, -168, 50, -213, 20, -233, -30, -258, -85],
    horns: [[-163, -120, -171, -200, -164, -290, -134, -372, -108, -290, -96, -200, -63, -92, -110, -82], [207, 100, 237, 55, 255, 0, 262, -58, 277, -15, 283, 30, 272, 95, 252, 142, 232, 118]],
    jaw: [-240, -40, -123, 60, -23, 120, 72, 200, 172, 250, 217, 266, 216, 299, 178, 301, 132, 340, 72, 351, 17, 338, -60, 318, -150, 290, -250, 200],
    cheek: [[-34, 136, -130, 276, 34], [30, 168, -62, 296, 36], [74, 206, -6, 316, 30]],
    // seen from the middle of the child's head: the face in profile, the hair over it
    face: [-24, -34, -29, -14, -37, 3, -28, 9, -27, 20, -15, 34, 8, 37, 26, 22, 26, -20, 2, -36],
    hair: [-35, -26, -40, -56, -28, -60, -31, -86, -10, -75, 10, -88, 15, -71, 34, -73, 34, -57, 53, -51, 51, -35, 68, -24, 65, -6, 86, 20, 63, 20, 60, 34, 43, 25, 30, 33, 24, 8, 10, -13, -12, -22],
    // the stripes of the back: at which point of the body, how far on, where to, how wide
    stripes: [[0, .75, -40, 210, 46], [1, .5, -50, 190, 44], [2, .5, -38, 130, 30], [3, .6, -50, 110, 34], [4, .6, -10, 96, 28], [5, .5, 46, 128, 28], [7, .3, 60, 110, 28], [8, .4, 82, 96, 30], [9, .5, 84, 112, 32]],
  };
  let bond = null;
  function bondStop() {
    if (!bond) return;
    const o = bond; bond = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.off) o.off();
    o.els.forEach(e => e.classList.add('is-off'));
    setTimeout(() => o.els.forEach(e => e.remove()), 520);
  }
  function bondFor(peek, card, code, set, delay) {
    bondStop();
    if (!card || !(set ? BOND_CARDS[set] || [] : Object.values(BOND_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), o = bond = { peek, t: 0, raf: 0, els: [], off: null }, END = 11500, RAD = Math.PI / 180;
    const SKIN = '#f4b585', SHADE = '#eba674', STRIPE = '#dd9a6c', HELMET = '#da966c', HORN = '#c98460', CLAW = '#d89f79', KID = '#b8714f', HAIR = '#a45f43', FACE = '#d08d68';
    // between two keys along a curve that never swings past either of them
    const glide = (keys, t) => {
      if (t <= keys[0][0]) return keys[0].slice(1); if (t >= keys.at(-1)[0]) return keys.at(-1).slice(1);
      let i = 0; while (t > keys[i + 1][0]) i++;
      const a = keys[i], b = keys[i + 1], z = keys[i - 1], y = keys[i + 2], d = b[0] - a[0], u = (t - a[0]) / d, u2 = u * u, u3 = u2 * u, bend = (p, q) => p * q > 0 ? 2 * p * q / (p + q) : 0;
      return a.slice(1).map((p, j) => { const q = b[j + 1], m = (q - p) / d, m0 = z ? bend((p - z[j + 1]) / (a[0] - z[0]), m) : 0, m1 = y ? bend(m, (y[j + 1] - q) / (y[0] - b[0])) : 0; return (2 * u3 - 3 * u2 + 1) * p + (u3 - 2 * u2 + u) * d * m0 + (3 * u2 - 2 * u3) * q + (u3 - u2) * d * m1; });
    };
    o.t = setTimeout(() => {
      if (bond !== o || peek.hidden) return;
      const el = document.createElement('div'), view = document.createElement('div'), back = document.createElement('canvas'), cv = document.createElement('canvas'), x = cv.getContext('2d'), ev = document.createElement('canvas'), y = ev.getContext('2d');
      el.className = 'fx-bond'; el.setAttribute('aria-hidden', 'true'); view.className = 'fx-bond-view'; view.append(back, cv, ev); el.append(view); peek.append(el); o.els.push(el);
      let W, H, s, ox, oy, m, w0 = 0; const R = .7, R2 = Math.min(devicePixelRatio || 1, 2); // the picture is soft anyway: fewer pixels than the screen has. m: how far it reaches past the window, so that the blur leaves no pale rim
      const fit = () => {
        W = peek.clientWidth; H = peek.clientHeight; w0 = W; el.style.height = '0'; el.style.height = `${Math.max(H, peek.scrollHeight)}px`;
        // a sticky box keeps off the window's padding: up by that much, so that the picture fills the window
        view.style.top = ''; view.style.top = `${-parseFloat(getComputedStyle(peek).paddingTop) || 0}px`;
        const C = restBox(fig, peek), I = info ? restBox(info, peek) : { l: W }, under = I.l < C.r;
        // the child stands at the right edge (clear of the ruler there), the ground low; with the facts under the card the eye looks out right below it
        s = Math.min(H / 900, W / 780); ox = W - Math.min(80, W * .04) - 1330 * s; const g = under ? Math.min(H * .97, C.b + 12 + 655 * s) : H * .845; oy = g - 760 * s;
        m = Math.ceil(s * 5.5 * 3); cv.width = Math.round((W + m * 2) * R); cv.height = Math.round((H + m * 2) * R); Object.assign(cv.style, { inset: `${-m}px auto auto ${-m}px`, width: `${W + m * 2}px`, height: `${H + m * 2}px` }); ev.width = ev.height = Math.ceil(220 * s * R2); Object.assign(ev.style, { inset: '0 auto auto 0', width: `${220 * s}px`, height: `${220 * s}px`, filter: `blur(${(s * 5.5).toFixed(2)}px)` }); cv.style.filter = `blur(${(s * 5.5).toFixed(2)}px)`; sky(g);
      };
      // the haze and the meadow: washes of colour, drawn once
      const sky = g => {
        const b = back.getContext('2d'); back.width = Math.round(W / 2); back.height = Math.round(H / 2); b.setTransform(.5, 0, 0, .5, 0, 0);
        const wash = (px, py, r, c, a) => { b.save(); b.translate(px, py); b.scale(1.5, 1); const q = b.createRadialGradient(0, 0, 0, 0, 0, r); q.addColorStop(0, `rgb(${c} / ${a})`); q.addColorStop(.5, `rgb(${c} / ${a * .55})`); q.addColorStop(1, `rgb(${c} / 0)`); b.fillStyle = q; b.fillRect(-r, -r, r * 2, r * 2); b.restore(); };
        b.fillStyle = 'rgb(255 243 230 / .72)'; b.fillRect(0, 0, W, H); const u = 900 * s;
        wash(W * .9, g - u * .86, u * .5, '250 222 160', .6); wash(W * .99, g - u * .46, u * .44, '250 200 190', .6); wash(W * .56, g - u * .16, u * .42, '252 208 196', .55); wash(W * .2, g - u * .9, u * .5, '248 218 160', .5);
        const m = b.createLinearGradient(0, g - 26 * s, 0, Math.max(H, g + 60 * s)); m.addColorStop(0, 'rgb(246 216 140 / 0)'); m.addColorStop(.3, 'rgb(245 214 138 / .62)'); m.addColorStop(1, 'rgb(238 204 128 / .8)'); b.fillStyle = m; b.fillRect(0, g - 26 * s, W, H);
        wash(W * .86, g + 90 * s, u * .24, '248 186 120', .5); wash(W * .3, g + 110 * s, u * .26, '226 208 120', .5);
      };
      // a closed line through the points, rounded or with its corners kept
      const shape = (p, c, soft = true) => {
        const n = p.length / 2, at = i => [p[(i % n) * 2], p[(i % n) * 2 + 1]]; x.beginPath();
        if (soft) { for (let i = 0; i <= n; i++) { const [a, b] = at(i), [c1, d] = at(i + 1); i ? x.quadraticCurveTo(a, b, (a + c1) / 2, (b + d) / 2) : x.moveTo((a + c1) / 2, (b + d) / 2); } } else for (let i = 0; i < n; i++) x.lineTo(...at(i));
        x.closePath(); x.fillStyle = c; x.fill();
      };
      // a limb: through the joints, with its width at each of them
      const limb = (p, w, c) => {
        const n = p.length / 2, at = i => { i = Math.min(n - 1, Math.max(0, i)); return [p[i * 2], p[i * 2 + 1], w[i]]; }; x.fillStyle = c;
        for (let i = 0; i < n - 1; i++) for (let k = 0; k < 14; k++) { const u = k / 14, [a, b, d, e] = [at(i - 1), at(i), at(i + 1), at(i + 2)], q = j => .5 * (2 * b[j] + (d[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * d[j] - e[j]) * u * u + (3 * b[j] - a[j] - 3 * d[j] + e[j]) * u ** 3); x.beginPath(); x.arc(q(0), q(1), Math.max(1, (b[2] + (d[2] - b[2]) * u) / 2), 0, 7); x.fill(); }
      };
      // a stripe: broad where it starts, bent, running out to a point
      const stripe = (a, b, c, d, w, col) => { const l = Math.hypot(c, d) || 1, nx = -d / l * w / 2, ny = c / l * w / 2, mx = a + c * .5 + nx * .9, my = b + d * .5 + ny * .9; x.beginPath(); x.moveTo(a - nx, b - ny); x.quadraticCurveTo(mx - nx * .9, my - ny * .9, a + c, b + d); x.quadraticCurveTo(mx + nx * .9, my + ny * .9, a + nx, b + ny); x.closePath(); x.fillStyle = col; x.fill(); };
      const claws = (px, py, n, c) => { for (let i = 0; i < n; i++) { x.beginPath(); x.ellipse(px - i * 46, py - i * 3 - 8, 19, 11, .5, 0, 7); x.fillStyle = c; x.fill(); } };
      // the two lids, between wide open and the one line of the shut eye: back corner, front corner, the bend of the upper and of the lower edge
      const lids = open => [[-40, -54], [4, -2], [42, 60], [10, 16], [2, 0], [30, -130], [2, 0], [30, 140]].map(([p, q]) => p + (q - p) * open);
      // the open eye, on a small sheet of its own: all its parts, drawn stronger than they look: the blur, the same as the body's, brings them to the browns of the shut one. Its field is 109 x 73
      const EYE = { socket: [11, 14, 24, 6, 38, -1, 46, 0, 57, 8, 67, 17, 75, 26, 85, 37, 89, 46, 88, 58, 86, 66, 74, 70, 60, 73, 44, 73.5, 29, 70, 17, 59, 7, 48, 3, 36, 4, 23], lid: [12, 15, 24, 8, 34, 2.5, 41, .5, 44.5, 3, 38, 7.5, 30, 13.5, 26, 21, 23, 22, 18, 18.5],
        under: [9, 20.5, 13.5, 23, 16.5, 30, 17, 39, 19, 48, 24, 57, 32, 64, 43, 68.5, 56, 70, 56, 72, 42, 71.5, 29, 68, 19, 59, 14, 49, 10.5, 47.5, 7, 40, 5.5, 32, 6.5, 25], corner: [78, 56, 82, 63, 76, 67, 68, 68, 70, 64.5, 75, 62], shine: [56, 15, 60.5, 15, 66, 21, 72.5, 29.5, 69.5, 36, 61, 39, 54, 37, 50.5, 30, 52, 21], glint: [41, 51, 45, 51.5, 49.5, 57.5, 45, 59.5, 40, 56.5] };
      const eye = (ex, ey, turn, open) => {
        const E = 110, z = s * R2; y.setTransform(1, 0, 0, 1, 0, 0); y.clearRect(0, 0, ev.width, ev.height); if (!open) return;
        ev.style.transform = `translate(${ox + (ex - E) * s}px, ${oy + (ey - E) * s}px)`; y.setTransform(z, 0, 0, z, E * z, E * z); y.rotate(turn * RAD); y.save();
        const e = lids(open), LINE = '#a05c3c', DARK = '#8c492d', IRIS = '#c67c54', FLESH = '#f2b48c', PALE = '#fbcfa9'; y.rotate(.12); y.beginPath(); y.moveTo(e[0], e[1]); y.quadraticCurveTo(e[4], e[5], e[2], e[3]); y.quadraticCurveTo(e[6], e[7], e[0], e[1]); y.clip(); y.rotate(-.12);
        y.globalAlpha = Math.min(1, open * 3); y.translate(1, 2); y.scale(1.17, 1.17); y.translate(-50, -36); y.lineCap = y.lineJoin = 'round';
        const blob = (p, c) => { const n = p.length / 2, at = i => [p[(i % n) * 2], p[(i % n) * 2 + 1]]; y.beginPath(); for (let i = 0; i <= n; i++) { const [a, b] = at(i), [c1, d] = at(i + 1); i ? y.quadraticCurveTo(a, b, (a + c1) / 2, (b + d) / 2) : y.moveTo((a + c1) / 2, (b + d) / 2); } y.closePath(); y.fillStyle = c; y.fill(); }, ball = (a, b, c, d, col) => { y.beginPath(); y.ellipse(a, b, c, d, 0, 0, 7); y.fillStyle = col; y.fill(); };
        blob(EYE.socket, LINE); blob(EYE.lid, FLESH); blob(EYE.under, FLESH); y.beginPath(); y.moveTo(11.5, 34); y.quadraticCurveTo(12, 41, 13.5, 47); y.lineWidth = 1.8; y.strokeStyle = LINE; y.stroke(); blob(EYE.corner, FLESH); ball(83.2, 46.5, 1.7, 4.2, FLESH); ball(84, 55, 1.6, 2.2, FLESH);
        // the eyeball under the straight edge of the bone
        y.save(); y.beginPath(); y.moveTo(0, -20); y.lineTo(46, 1); y.lineTo(57, 11); y.lineTo(73, 27.5); y.lineTo(86, 39); y.lineTo(86, 90); y.lineTo(0, 90); y.clip();
        ball(50.5, 38.7, 28.8, 29.6, PALE); ball(50, 38, 22.6, 22.8, LINE); ball(50, 37.6, 19.6, 19.8, IRIS); ball(53, 40, 13.4, 13.2, DARK); blob(EYE.shine, PALE); blob(EYE.glint, FLESH); y.restore();
        y.beginPath(); y.moveTo(45, .5); y.lineTo(57, 10); y.lineTo(73, 26.5); y.lineTo(87, 40); y.lineWidth = 4; y.strokeStyle = DARK; y.stroke(); y.restore();
      };
      const draw = t => {
        x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.clearRect(0, 0, cv.width, cv.height); x.setTransform(s * R, 0, 0, s * R, (ox + m) * R, (oy + m) * R);
        const B = glide(BOND.body, t), near = glide(BOND.near, t), far = glide(BOND.far, t), [ex, ey, turn] = glide(BOND.head, t), [open] = glide(BOND.eye, t); eye(ex, ey, turn, open); const k = glide(BOND.child, t), kid = i => [k[i], k[i + 1]];
        // Greymon, from the far side to the near one
        limb(far, [120, 96, 92, 84, 34], SHADE); claws(far[8] - 4, far[9] + 6, 3, CLAW);
        const body = [...B, 215, 600, 120, 628, -260, 650, -1400, 700, -1400, -760]; shape(body, SKIN);
        x.save(); x.clip(); for (const [i, f, dx, dy, w] of BOND.stripes) { const a = B[i * 2], b = B[i * 2 + 1]; stripe(a + (B[i * 2 + 2] - a) * f - dx * .12, b + (B[i * 2 + 3] - b) * f - dy * .12, dx * 1.12, dy * 1.12, w, STRIPE); } for (const [a, b] of [[-190, -90], [-330, -165], [-480, -240]]) stripe(a, b, -60, 230, 50, STRIPE); x.restore();
        shape([-1400, 560, -300, 560, 20, 560, 130, 606, 60, 650, -100, 640, -260, 700, -1400, 760], SHADE); shape([-320, 768, -300, 690, -120, 650, 30, 640, 140, 656, 205, 704, 252, 752, 240, 768], SHADE); claws(232, 748, 3, CLAW);
        limb(near, [190, 138, 116, 92, 36], SKIN); claws(near[8] + 6, near[9] + 8, 3, CLAW);
        x.save(); x.translate(ex, ey); x.rotate(turn * RAD); shape(BOND.jaw, SKIN); for (const [a, b, c, d, w] of BOND.cheek) stripe(a, b, c - a, d - b, w, STRIPE);
        shape(BOND.helmet, HELMET); shape(BOND.horns[0], HORN); shape(BOND.horns[1], HORN);
        // the bone of the brow, squared off, cutting the eye aslant; and the lash line, which comes down with the lid
        shape([-24, -50, 0, -58, 36, -36, 62, 4, 60, 28, 47, 11, 27, -9, 8, -28, -8, -37], '#cb855d', false);
        if (open < 1) { const e = lids(open); x.save(); x.rotate(.12); x.beginPath(); x.moveTo(e[0], e[1]); x.quadraticCurveTo(e[4], e[5], e[2], e[3]); x.lineCap = 'round'; x.lineWidth = 9; x.globalAlpha = Math.min(1, (1 - open) * 3); x.strokeStyle = '#a9664a'; x.stroke(); x.restore(); }
        x.restore();
        // the child: the arm and leg of the far side, the body, the head, the near arm
        const [hx, hy, nod] = k, neck = kid(3), hip = kid(5), hem = kid(7), arm = k.slice(21), up = Math.min(1, Math.max(0, (1238 - arm[4]) / 120));
        if (up > 0) limb([arm[0] + 8, arm[1], arm[2] + 14 * up, arm[3] + 9 * up, arm[4] + 24 * up, arm[5] + 12 * up], [15, 13, 20], HAIR);
        for (const [i, d] of [[15, 8], [9, -9]]) { limb([hem[0] + d, hem[1] - 8, ...kid(i), ...kid(i + 2)], [20, 15, 18], FACE); limb([...kid(i + 2), ...kid(i + 4)], [23, 17], HAIR); }
        // shirt and shorts, each with its own straight hem
        const cloth = (p, q, a, b, c) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l, ny = (q[0] - p[0]) / l; shape([p[0] + nx * a, p[1] + ny * a, q[0] + nx * b, q[1] + ny * b, q[0] - nx * b, q[1] - ny * b, p[0] - nx * a, p[1] - ny * a], c, false); };
        cloth(hip, hem, 22, 27, HAIR); limb([neck[0] - 1, neck[1] + 12, neck[0] + 1, neck[1] + 16], [34, 36], KID); cloth([neck[0], neck[1] + 12], hip, 18, 24, KID);
        x.save(); x.translate(hx, hy); x.rotate(nod * RAD); shape(BOND.face, FACE); shape(BOND.hair, HAIR, false); x.restore();
        limb(arm, [19, 14, 25], FACE); limb([arm[0], arm[1], arm[0] + (arm[2] - arm[0]) * .45, arm[1] + (arm[3] - arm[1]) * .45], [23, 22], '#c07a57');
        // light from the open side of the meadow on both of them
        x.globalCompositeOperation = 'source-atop'; const l = x.createLinearGradient(-100, 0, 1330, 0); l.addColorStop(0, 'rgb(255 206 140 / .34)'); l.addColorStop(.45, 'rgb(255 214 170 / .12)'); l.addColorStop(1, 'rgb(255 190 170 / .16)'); x.fillStyle = l; x.fillRect(-1600, -900, 4000, 2400); x.globalCompositeOperation = 'source-over';
        // the grass in front of their feet
        x.lineCap = 'round'; for (let i = 0; i < 330; i++) { const n = k => { const q = Math.sin(i * k) * 43758.5; return q - Math.floor(q); }, f = n(91.7), v = n(37.3), gx = -1100 + i * 8 + v * 22, len = 12 + f * f * 44, lean = 2 + v * 20; x.lineWidth = 4 + v * 5; x.strokeStyle = v > .4 ? 'rgb(248 224 160 / .75)' : 'rgb(234 200 128 / .6)'; x.beginPath(); x.moveTo(gx, 786); x.quadraticCurveTo(gx + lean * .3, 786 - len * .6, gx + lean, 786 - len); x.stroke(); }
      };
      fit(); let rt = 0, last = 0, age = reduce ? END : 0; draw(age / 1000); requestAnimationFrame(() => { if (bond === o) el.classList.add('is-on'); });
      const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (bond === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { fit(); draw(age / 1000); } }, 160); }; addEventListener('resize', onSize); o.off = () => { clearTimeout(rt); removeEventListener('resize', onSize); };
      const tick = now => { if (bond !== o) return; age += last ? Math.min(50, now - last) : 0; last = now; draw(age / 1000); if (age < END) o.raf = requestAnimationFrame(tick); };
      if (!reduce) o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- Jogress (Digimon BT16-025 P1, Paildramon), after its evolution scene in the 2000 series, without the devices. A green and a
     blue beam rise and meet above the place of the card; the light runs out flat in red, and a ring of Digimoji closes out of it,
     comes down round the card and leaves the card standing where it has passed. Then the name, in the two letterings of the scene
     (a Latin slab, drawn here, and katakana), flies out from behind the card, trailing light, and stays there as a wall of words:
     white, each with a faint glow that goes from sky blue to green. The rows drift slowly, one to the left and the next to the right,
     and back. No word lies under the facts. Reduced motion: the card and the words, still. */
  const JOGRESS_CARDS = { bt16: ['BT16-025 P1'] };
  // the slab letters of PAILDORAMON, 100 high: width, then the outline (holes by the even-odd rule)
  const JOGRESS_SLAB = {
    P: [86, 'M0 0H52C97 0 97 60 52 60H38V86H50V100H0V86H11V14H0ZM38 14V46H47C63 46 63 14 47 14Z'],
    A: [104, 'M38 0H67L94 86H104V100H57V86H66L62 73H36L32 86H41V100H0V86H10ZM40 59H58L49 27Z'],
    I: [50, 'M0 0H50V14H39V86H50V100H0V86H11V14H0Z'],
    L: [80, 'M0 0H50V14H38V86H64V62H80V100H0V86H11V14H0Z'],
    D: [94, 'M0 0H46C110 0 110 100 46 100H0V86H11V14H0ZM38 14V86H45C76 86 76 14 45 14Z'],
    O: [98, 'M49 -1C115 -1 115 101 49 101C-17 101 -17 -1 49 -1ZM49 13C19 13 19 87 49 87C79 87 79 13 49 13Z'],
    R: [100, 'M0 0H54C98 0 100 48 70 55L83 86H100V100H64L45 59H38V86H48V100H0V86H11V14H0ZM38 14V46H48C64 46 64 14 48 14Z'],
    M: [126, 'M0 0H39L63 56L87 0H126V14H115V86H126V100H79V86H88V34L67 84H57L31 30V86H42V100H0V86H11V14H0Z'],
    N: [110, 'M0 0H37L79 60V14H67V0H110V14H99V100H77L30 33V86H42V100H0V86H11V14H0Z']
  };
  // more Digimoji for the ring, besides RUNE_LETTERS: strokes in a box 10 units wide
  const JOGRESS_CODE = [
    [12, [[.8, .6], [9.2, .6], [9.2, 11.4], [.8, 11.4], [.8, .6]], [[3.4, 3.4], [6.6, 3.4], [6.6, 8.6], [3.4, 8.6], [3.4, 3.4]]],
    [12, [[1, 0], [9, 12]], [[9, 0], [1, 12]], [[5, 1.5], [5, 10.5]]],
    [11, [[.8, 11], [.8, .6], [9.2, .6], [9.2, 6.4], [3.6, 6.4], [3.6, 11]]],
    [12, [[5, 0], [5, 12]], [[1, 2.4], [9, 2.4], [9, 8.4], [1, 8.4], [1, 2.4]]],
    [11, [[9, .6], [1, .6], [1, 5.4], [9, 5.4], [9, 10.4], [1, 10.4]]]
  ];
  let jogress = null;
  function jogressStop() {
    if (!jogress) return;
    const o = jogress; jogress = null;                            // the card is put in anew for every print, so what was hidden goes with it
    clearTimeout(o.t); clearTimeout(o.safe); cancelAnimationFrame(o.raf); if (o.off) o.off();
    o.els.forEach(e => e.classList.add('is-off'));
    setTimeout(() => o.els.forEach(e => e.remove()), 520);
  }
  function jogressFor(peek, card, code, set, delay) {
    jogressStop();
    if (!card || !(set ? JOGRESS_CARDS[set] || [] : Object.values(JOGRESS_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), TAU = Math.PI * 2, lin = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a))), soft = k => k * k * (3 - 2 * k), out = k => 1 - (1 - k) ** 3, mix = (a, b, k) => a + (b - a) * k, cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return [c, c.getContext('2d')]; }, hash = i => { const q = Math.sin(i * 91.7 + 4.1) * 43758.5; return q - Math.floor(q); };
    // when (ms): the beams meet, the ring is closed, it has come down, it is gone, the words start; REST: the moment shown with reduced motion
    const MEET = 460, RING = 1180, DOWN = 2480, GONE = 2900, WORDS = 2380, REST = WORDS + 6500, o = jogress = { peek, t: 0, safe: 0, raf: 0, els: [], off: null };
    // the card waits unseen for the ring; k: how much of it stands, from the top
    const rest = [...fig.children].filter(e => e !== card), show = k => { if (o.shown) return; if (k >= 1) { o.shown = true; card.style.clipPath = ''; rest.forEach(e => { e.style.opacity = ''; }); } else card.style.clipPath = k <= 0 ? 'inset(0 0 100% 0)' : `inset(-60px -90px ${((1 - k) * 100).toFixed(2)}% -90px)`; };
    if (!reduce) { show(0); rest.forEach(e => { e.style.transition = 'opacity .6s ease'; e.style.opacity = 0; }); o.safe = setTimeout(() => show(1), delay + GONE + 2500); }
    o.t = setTimeout(() => {
      if (jogress !== o || peek.hidden) return;
      const make = cls => { const e = document.createElement('div'); e.className = `fx-jogress ${cls}`; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<div class="fx-jogress-view"><canvas></canvas></div>'; peek.append(e); o.els.push(e); return e.querySelector('canvas'); };
      const cb = make('fx-jogress-back'), cf = make('fx-jogress-front'), b = cb.getContext('2d'), f = cf.getContext('2d');
      let W, H, D, C, I, under, h, w, cx, cy, top, R, w0 = 0, words, atlas, cell, veil, shut, flecks;
      const GLYPHS = [...RUNE_LETTERS.filter((_, i) => i !== 5), ...JOGRESS_CODE], KANA = '"Hiragino Kaku Gothic StdN", "Hiragino Sans", "Noto Sans JP", "Noto Sans CJK JP", "Yu Gothic", Meiryo, sans-serif';
      // one word, s high (device pixels): the white letters with their glow, and the glow alone for the light it trails
      const word = (kana, s) => {
        const m = Math.ceil(s * .6), slab = [...'PAILDORAMON'].map(c => JOGRESS_SLAB[c]); let wide; const p = cv(1, 1)[1]; p.font = `900 ${s * 1.06}px ${KANA}`; wide = kana ? p.measureText('パイルドラモン').width : slab.reduce((a, l) => a + l[0] + 5, -5) * s / 100;
        const write = (x, c) => { x.fillStyle = x.strokeStyle = c; if (kana) { x.font = p.font; x.textBaseline = 'alphabetic'; x.lineJoin = 'round'; x.lineWidth = s * .055; x.fillText('パイルドラモン', m, m + s * .93); x.strokeText('パイルドラモン', m, m + s * .93); } else { x.save(); x.translate(m, m); x.scale(s / 100, s / 100); for (const [a, d] of slab) { x.fill(new Path2D(d), 'evenodd'); x.translate(a + 5, 0); } x.restore(); } };
        const [g, gx] = cv(wide + m * 2, s + m * 2), far = g.width * 2; gx.shadowColor = '#000'; gx.shadowOffsetX = far; gx.translate(-far, 0);
        for (const [r, a, n] of [[.42, .26, 1], [.17, .4, 1], [.06, .62, 1]]) { gx.globalAlpha = a; gx.shadowBlur = s * r; for (let i = 0; i < n; i++) write(gx, '#000'); }
        gx.setTransform(1, 0, 0, 1, 0, 0); gx.shadowColor = 'transparent'; gx.globalAlpha = 1; gx.globalCompositeOperation = 'source-in'; const q = gx.createLinearGradient(m, 0, m + wide, s); q.addColorStop(0, '#1fa9f2'); q.addColorStop(.42, '#2bb9e0'); q.addColorStop(.62, '#2ec69a'); q.addColorStop(1, '#2fbf5c'); gx.fillStyle = q; gx.fillRect(0, 0, g.width, g.height);
        const [c, x] = cv(g.width, g.height); x.drawImage(g, 0, 0); write(x, '#ffffff'); return { c, g, wide: wide / D, m: m / D, s: s / D };
      };
      const fit = () => {
        const pt = getComputedStyle(peek).paddingTop; W = peek.clientWidth; H = peek.clientHeight; w0 = W; D = Math.min(devicePixelRatio || 1, 2);
        for (const e of o.els) { e.style.height = '0'; e.firstElementChild.style.top = `-${pt}`; } const full = Math.max(H, peek.scrollHeight); for (const e of o.els) e.style.height = `${full}px`;
        for (const c of [cb, cf]) { c.width = Math.round(W * D); c.height = Math.round(H * D); }
        C = restBox(fig, peek); I = info ? restBox(info, peek) : { l: W, r: W, t: full, b: full }; under = I.l < C.r; w = C.r - C.l; h = C.b - C.t; cx = (C.l + C.r) / 2; cy = (C.t + C.b) / 2; top = C.t - Math.min(h * .05, C.t * .34); R = Math.min(w * .62, W / 2 - 6, under ? W : (I.l + C.r) / 2 - cx);
        // the Digimoji of the ring, in red with a pale heart
        cell = Math.round(h * .15 * D); const s = cell * .8 / 12; let x; [atlas, x] = cv(cell * GLYPHS.length, cell); x.lineJoin = x.lineCap = 'round';
        GLYPHS.forEach(([t, ...lines], i) => { x.save(); x.beginPath(); x.rect(i * cell, 0, cell, cell); x.clip(); x.translate(i * cell + cell * .5 - 5 * s, cell * .1); x.scale(s, s * 12 / t); const go = (lw, c) => { x.lineWidth = lw; x.strokeStyle = c; for (const l of lines) { x.beginPath(); l.forEach(p => x.lineTo(...p)); x.stroke(); } }; go(2.6, 'rgb(255 92 70 / .16)'); go(1.9, 'rgb(250 78 58 / .28)'); go(1.15, '#ea4432'); go(.4, '#ffd3c8'); x.restore(); });
        flecks = Array.from({ length: 70 }, (_, i) => { const a = -Math.PI * (.08 + .84 * hash(i)), v = h * (.18 + .5 * hash(i + 200)); return { vx: Math.cos(a) * v * .75, vy: Math.sin(a) * v, s: 1.2 + hash(i + 400) * 2, r: hash(i + 600) * TAU, c: ['#f0604c', '#5c9df2', '#6cc03e', '#f79a8a'][i % 4], l: .7 + hash(i + 800) * .9 }; });
        // the wall of words: rows over the whole window. Beside the facts a row ends behind the card; none goes under them
        const cache = {}, span = under ? Math.min(H, I.t) : H, pitch = span / Math.round(span / (under ? Math.max(56, H * .086) : Math.max(92, H * .142))), SIZE = [.4, .56, .29, .48, .34, .6, .27, .45], rows = Math.round(span / pitch); words = [];
        for (let i = 0; i < rows; i++) {
          const y = (i + .5) * pitch, half = pitch * .5 + 6; 
          const beside = !under && y + half > I.t && y - half < I.b, end = beside ? C.l + w * (.2 + .26 * hash(i + 31)) : W + 40; let x = beside ? end : -pitch * (.4 + 3.2 * hash(i + 11));
          for (let j = 0; j < 12; j++) {
            const kana = (i + j) % 2 === 1, z = Math.round(pitch * SIZE[(i * 3 + j * 5) % 8] * D), key = `${kana}${z}`, sp = cache[key] ||= word(kana, z), l = beside ? x - sp.wide : x;
            if (beside ? x < 0 : x > end) break;
            const X = l + sp.wide / 2, over = Math.max(0, Math.min(W, l + sp.wide, C.r) - Math.max(0, l, C.l)) * Math.max(0, Math.min(y + sp.s / 2, C.b) - Math.max(y - sp.s / 2, C.t)), seen = (Math.min(W, l + sp.wide) - Math.max(0, l)) * sp.s - over, hidden = seen < sp.s * (under ? 14 : 34) || (l > C.l - 12 && l + sp.wide < C.r + 24 && over > 0), side = Math.max(-1, Math.min(1, (X - cx) / (w * 1.4)));
            if (!hidden) words.push({ sp, x: X, y: y + (hash(i * 7 + j) - .5) * pitch * .16, r: -side * .055 * (y < cy ? 1 : -1), at: WORDS + hash(i * 13 + j * 5 + 2) * 950, sway: (i % 2 ? 1 : -1) * Math.min(pitch * .55, w * .17), pace: TAU / (19 + 5 * hash(i + 51)) });
            x = beside ? l - pitch * 1.05 : l + sp.wide + pitch * 1.05;
          }
        }
        // where the facts and the close button are: the words fade out before them
        const [v, q] = cv(W / 8, H / 8); veil = null; if (info) { q.fillStyle = '#000'; q.fillRect((I.l - 6) / 8, (I.t - 4) / 8, (I.r - I.l + 12) / 8, (I.b - I.t + 10) / 8); veil = v; }
        const k = peek.querySelector('.peek-close, .cp-close')?.getBoundingClientRect(), p0 = peek.getBoundingClientRect(); shut = k && k.width ? [k.left - p0.left + k.width / 2, k.top - p0.top + k.height / 2 + peek.scrollTop] : null;
      };
      // a beam from a to b: a soft wide light of its colour with a paler heart
      const beam = (x, ax, ay, bx, by, c, heart, a) => { if (Math.hypot(bx - ax, by - ay) < 1 || a <= 0) return; x.lineCap = 'round'; x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); const u = h * .012; for (const [lw, k] of [[10, .025], [8.6, .03], [7.3, .035], [6.1, .045], [5, .06], [4, .08], [3.1, .12], [2.3, .22], [1.5, .95]]) { x.globalAlpha = a * k; x.lineWidth = u * lw; x.strokeStyle = c; x.stroke(); } x.globalAlpha = a; x.lineWidth = u * .5; x.strokeStyle = heart; x.stroke(); x.globalAlpha = 1; };
      const glow = (x, px, py, rx, ry, stops, a) => { if (a <= 0) return; x.save(); x.translate(px, py); x.scale(rx, ry); const g = x.createRadialGradient(0, 0, 0, 0, 0, 1); for (const [p, c] of stops) g.addColorStop(p, c); x.globalAlpha = a; x.fillStyle = g; x.fillRect(-1, -1, 2, 2); x.restore(); };
      const HOT = [[0, 'rgb(255 255 255 / 1)'], [.22, 'rgb(255 236 226 / .95)'], [.45, 'rgb(255 122 98 / .6)'], [1, 'rgb(255 92 70 / 0)']], RED = [[0, 'rgb(255 84 62 / .5)'], [.5, 'rgb(255 96 74 / .2)'], [1, 'rgb(255 96 74 / 0)']];
      // the ring at a height y, g: how far it is grown. Its far half goes behind the card, its near half in front
      const ring = (y, g, age, a) => {
        const r = R * mix(.16, 1, g), e = (y - cy) * .1 * g, sy = peek.scrollTop, tall = h * .15 * mix(.34, 1, g);
        for (const [n, hgt, spin, off, al] of [[46, 1, .5, 0, 1], [64, .5, -.34, 5, .85]]) {
          const wd = TAU * r / n * 1.12; for (let i = 0; i < n; i++) {
            const t = i / n * TAU + age / 1000 * spin * 2.2, s = Math.sin(t), c = Math.cos(t), x = c > 0 ? f : b, p = 1 + .1 * c, sx = Math.max(.1, Math.abs(c)), hh = tall * hgt * p * (hgt === 1 ? .72 + .5 * hash(i + off) : .9), ww = wd * sx * p, k = (i * 7 + off) % GLYPHS.length;
            x.globalAlpha = a * al * (c > 0 ? 1 : .42); x.drawImage(atlas, k * cell + cell * .16, 0, cell * .68, cell, cx + r * s * (1 + .03 * c) - ww / 2, y + e * c - hh / 2 - sy, ww, hh);
          }
        }
        b.globalAlpha = f.globalAlpha = 1;
      };
      const paint = age => {
        const sy = peek.scrollTop; for (const c of age < GONE + 200 ? [b, f] : [b]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, c.canvas.width, c.canvas.height); c.setTransform(D, 0, 0, D, 0, 0); }
        if (age < GONE) {
          const d = Math.min(h * .56, W / 2 - 14, under ? W : I.l - cx - 18), ly = Math.min(top + h * .62, H - 20), grow = soft(lin(age, 0, MEET)), pull = soft(lin(age, 820, RING + 160)), a = lin(age, 0, 120) * (1 - lin(age, RING, RING + 180)), y0 = top - sy;
          for (const [m, c, heart] of [[-1, '#57bd1f', '#d8f7b4'], [1, '#5873f2', '#d5deff']]) beam(f, cx + m * d * (1 - pull), mix(ly - sy, y0, pull), cx + m * d * (1 - grow), mix(ly - sy, y0, grow), c, heart, a);
          // where they meet: a white flash, and the light runs out flat in red, its near edge sinking as it passes
          const m = age - MEET; if (m > 0) {
            const k = out(lin(m, 0, 520)), fade = 1 - lin(m, 300, 640), rx = k * Math.max(W, h) * .95;
            if (fade > 0) for (const [x, p, q] of [[b, Math.PI, TAU], [f, 0, Math.PI]]) for (const [lw, c, al] of [[h * .09, '#ff6a52', .03], [h * .076, '#ff6a52', .04], [h * .063, '#ff6a52', .05], [h * .051, '#ff6250', .07], [h * .04, '#ff5a42', .1], [h * .03, '#ff5a42', .16], [h * .016, '#f24a35', .85], [h * .005, '#fff1ea', 1]]) { x.globalAlpha = al * fade * (x === b ? .55 : 1); x.strokeStyle = c; x.lineWidth = lw * (x === b ? .5 : .5 + k * .8); x.beginPath(); x.ellipse(cx, y0, rx, rx * .07, 0, p, q); x.stroke(); }
            const s = lin(m, 0, 90) * (1 - lin(m, 160, 820)); glow(f, cx, y0, h * .34, h * .13, HOT, s);
            f.globalAlpha = 1; for (const p of flecks) { const t = m / 1000, l = 1 - t / p.l; if (l <= 0) continue; const q = (1 - Math.exp(-t * 3)) / 1.6, X = cx + p.vx * q, Y = y0 + p.vy * q + 90 * t * t; f.save(); f.globalAlpha = Math.min(1, l * 2) * .9; f.translate(X, Y); f.rotate(p.r + t * 4); f.fillStyle = p.c; f.fillRect(-p.s, -p.s * .4, p.s * 2, p.s * .8); f.restore(); }
          }
          // the ring, and the card where it has passed
          const g = out(lin(age, MEET + 170, RING)), fall = lin(age, RING - 60, DOWN), y = mix(top, C.b + h * (under ? -.03 : .03), fall < .5 ? 2 * fall * fall : 1 - 2 * (1 - fall) ** 2), gone = lin(age, DOWN, GONE), k = (y - C.t) / h; if (fall < 1) show(Math.min(.999, k)); else show(1);
          if (g > 0) {
            const al = 1 - soft(gone), Y = y - sy; glow(b, cx, Y, R * 1.25 * g, h * .17, RED, al);
            if (k > 0 && al > 0) { // its light on the card just above it
              const t0 = Math.max(C.t, y - h * .26) - sy, t1 = Math.min(C.b, y) - sy, q = f.createLinearGradient(0, y - h * .26 - sy, 0, Y); q.addColorStop(0, 'rgb(255 92 70 / 0)'); q.addColorStop(1, 'rgb(255 92 70 / .42)'); f.globalAlpha = al; f.fillStyle = q; if (t1 > t0) f.fillRect(C.l, t0, w, t1 - t0);
              if (y < C.b) glow(f, cx, Y, w * .62, h * .035, HOT, al * .95); f.globalAlpha = 1;
            }
            ring(y + gone * h * (under ? 0 : .05), g * (1 - .12 * gone), age, al * lin(age, MEET + 170, MEET + 420));
          }
        } else if (fig.contains(card) && card.style.clipPath) show(1);
        // the words, out from behind the middle of the card
        if (age > WORDS) {
          b.imageSmoothingQuality = 'high';
          for (const v of words) {
            const t = age - v.at; if (t <= 0) continue; const { c, g, m, s, wide } = v.sp, fast = Math.exp(-t / 230), dx = v.sway * Math.sin(t / 1000 * v.pace), z = 1 - .72 * fast - .03 * Math.exp(-t / 1900), W2 = wide + m * 2, H2 = s + m * 2;
            const put = (img, k, a) => { b.save(); b.globalAlpha = a; b.translate(cx + (v.x + dx - cx) * k, cy + (v.y - cy) * k - sy); b.rotate(v.r); b.scale(k, k); b.drawImage(img, -W2 / 2, -H2 / 2, W2, H2); b.restore(); }, tail = Math.exp(-t / 420);
            if (tail > .04) for (let i = 9; i > 0; i--) put(g, z * (1 - i * .052 * tail), .2 * tail * (1 - i / 11) * lin(t, 0, 120));
            put(c, z, lin(t, 0, 200));
          }
          b.globalCompositeOperation = 'destination-out'; b.globalAlpha = 1; if (veil) b.drawImage(veil, 0, -sy, W, H); b.globalCompositeOperation = 'source-over';
        }
        // the close button is kept clear, in front and behind
        if (shut) for (const x of age < GONE ? [b, f] : [b]) { const [px, py] = [shut[0], shut[1] - sy], q = x.createRadialGradient(px, py, 14, px, py, 34); q.addColorStop(0, 'rgb(0 0 0 / 1)'); q.addColorStop(1, 'rgb(0 0 0 / 0)'); x.globalAlpha = 1; x.globalCompositeOperation = 'destination-out'; x.fillStyle = q; x.fillRect(px - 34, py - 34, 68, 68); x.globalCompositeOperation = 'source-over'; }
      };
      fit(); requestAnimationFrame(() => { if (jogress === o) o.els.forEach(e => e.classList.add('is-on')); });
      let rt = 0, last = 0, age = reduce ? REST : 0;
      const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (jogress === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { fit(); paint(age); } }, 160); }, onScroll = () => { if (reduce) paint(age); };
      addEventListener('resize', onSize); peek.addEventListener('scroll', onScroll, { passive: true }); o.off = () => { clearTimeout(rt); removeEventListener('resize', onSize); peek.removeEventListener('scroll', onScroll); };
      if (reduce) { paint(age); return; }
      const tick = now => { if (jogress !== o) return; age += last ? Math.min(50, now - last) : 0; last = now; paint(age); o.raf = requestAnimationFrame(tick); };
      o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- Binary (Digimon BT15-102 P2, Apocalymon, BT5-086 P5, Omegamon, BT1-115 P2, Veedramon, and BT5-111 P1, Omegamon X: prints on the same kind of grid). The grid printed behind the creature goes on past the card, line for line, faint;
     on it runs of ones and zeros are written outwards from the card, in the two inks of the card (black and dark green; blue and
     orange; two sky blues), every digit in its place on the grid: one, two or three to a cell. Read on, they are the letters of its name in ASCII. A digit wavers now and then, and a
     run that has stood for a while is wiped and another is written elsewhere. Nothing is written under the card or the facts.
     The face is Quantico (SIL Open Font License, assets/fonts). Reduced motion: the grid and the digits, still. */
  const BITS_CARDS = { bt15: ['BT15-102 P2'], bt12: ['BT5-086 P5'], bt11: ['BT1-115 P2'], bt05: ['BT5-111 P1'] };
  const bitsOf = name => [...name].map(c => c.charCodeAt(0).toString(2).padStart(8, '0')).join('');
  const BITS_LOOK = {
    'BT15-102 P2': { x: 26.4 / 400, y: 18.2 / 558, step: 33.17 / 400, ink: ['#0b1110', '#0e4a30'], line: '14 74 56', text: bitsOf('APOCALYMON') },
    'BT5-086 P5': { x: 30.5 / 400, y: 23.8 / 558, step: 33.17 / 400, ink: ['#1450c8', '#e0660a'], line: '44 78 132', text: bitsOf('OMEGAMON') },
    'BT1-115 P2': { x: 24.4 / 400, y: 13.4 / 558, step: 32.67 / 400, ink: ['#0c97e6', '#37b1f0'], line: '30 104 168', text: bitsOf('VEEDRAMON') },
    'BT5-111 P1': { x: 31.5 / 400, y: 28.5 / 559, step: 42 / 400, ink: ['#1f4fb8', '#e87408'], line: '58 78 112', text: bitsOf('OMEGAMON X') }
  };
  // the printed grid, measured on the 400 x 558 print: where the first line runs, and the distance to the next
  let bits = null, bitsFace = null;
  // its face, loaded when a card first needs it; a slow line does not hold the digits back
  const bitsFont = () => { bitsFace ||= (() => { const f = new FontFace('CardrawBits', 'url(assets/fonts/quantico-700.woff2) format("woff2")'); document.fonts.add(f); return f.load().catch(() => {}); })(); return Promise.race([bitsFace, new Promise(r => setTimeout(r, 1200))]); };
  function bitsStop() {
    if (!bits) return;
    const o = bits; bits = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.off) o.off();
    o.els.forEach(e => e.classList.add('is-off'));
    setTimeout(() => o.els.forEach(e => e.remove()), 520);
  }
  function bitsFor(peek, card, code, set, delay) {
    bitsStop();
    if (!card || !(set ? BITS_CARDS[set] || [] : Object.values(BITS_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), o = bits = { peek, t: 0, raf: 0, els: [], off: null }, R = Math.random, lin = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a))), out = k => 1 - (1 - k) ** 3;
    const ready = bitsFont();
    o.t = setTimeout(() => ready.then(() => {
      if (bits !== o || peek.hidden) return;
      const el = document.createElement('div'); el.className = 'fx-bits'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<div class="fx-bits-view"><canvas></canvas><canvas></canvas></div>'; peek.append(el); o.els.push(el);
      const [cg, cd] = el.querySelectorAll('canvas'), g = cg.getContext('2d'), x = cd.getContext('2d'), GRID = 1300, { x: GX, y: GY, step: GS, ink: INK, line: LINE, text: TEXT } = BITS_LOOK[code];
      // the three sizes: digits to a cell, height of the type in cells, how strong
      const KIND = [{ per: 1, em: 1.02, a: .94 }, { per: 2, em: .66, a: .9 }, { per: 3, em: .44, a: .74 }];
      let W, H, full, D, C, I, under, s, gx, gy, cols, rows, free, taken, runs, want, sheet, cell, w0 = 0, read = 0;
      const X = c => gx + c * s, Y = r => gy + r * s, far = (px, py) => Math.hypot(Math.max(C.l - px, 0, px - C.r), Math.max(C.t - py, 0, py - C.b));
      const fit = () => {
        const pt = parseFloat(getComputedStyle(peek).paddingTop) || 0; W = peek.clientWidth; H = peek.clientHeight; w0 = W; D = Math.min(devicePixelRatio || 1, 2);
        el.style.height = '0'; el.firstElementChild.style.top = `${-pt}px`; full = Math.max(H, peek.scrollHeight); el.style.height = `${full}px`; for (const c of [cg, cd]) { c.width = Math.round(W * D); c.height = Math.round(H * D); }
        C = restBox(fig, peek); I = info ? restBox(info, peek) : { l: W, r: W, t: full, b: full }; under = I.l < C.r; const w = C.r - C.l, h = C.b - C.t; s = w * GS;
        // counted from the first line in the window, so that the lines meet those of the card
        const ox = C.l + w * GX, oy = C.t + h * GY; gx = ox - Math.ceil(ox / s) * s; gy = oy - Math.ceil(oy / s) * s; cols = Math.ceil((W - gx) / s); rows = Math.ceil((H - gy) / s);
        const p0 = peek.getBoundingClientRect(), k = peek.querySelector('.peek-close, .cp-close')?.getBoundingClientRect(), shut = k && k.width ? { l: k.left - p0.left, r: k.right - p0.left, t: k.top - p0.top + peek.scrollTop, b: k.bottom - p0.top + peek.scrollTop } : null;
        const hits = (b, m, c, r) => b && X(c + 1) > b.l - m && X(c) < b.r + m && Y(r + 1) > b.t - m && Y(r) < b.b + m;
        free = Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => X(c) > -2 && X(c + 1) < W + 2 - (under ? 0 : 60) && Y(r) > -2 && !hits(C, -1, c, r) && !hits(I, under ? 6 : 16, c, r) && !hits(shut, 4, c, r) && (under ? Y(r + 1) < I.t : Y(r + 1) < H + 2)));
        taken = free.map(l => l.map(() => false)); want = Math.round(free.flat().filter(Boolean).length * .2);
        // the digits, every size in both inks
        cell = Math.ceil(s * 1.2 * D); [sheet] = (() => { const c = document.createElement('canvas'); c.width = cell * 4; c.height = cell * 3; const q = c.getContext('2d'); q.textAlign = 'center'; q.textBaseline = 'alphabetic'; KIND.forEach((n, i) => { q.font = `700 ${s * n.em * D}px CardrawBits, "Share Tech Mono", ui-monospace, Consolas, monospace`; const m = q.measureText('0'), up = m.actualBoundingBoxAscent, dn = m.actualBoundingBoxDescent; INK.forEach((c, j) => { q.fillStyle = c; for (const b of [0, 1]) q.fillText(b, (j * 2 + b + .5) * cell, (i + .5) * cell + (up - dn) / 2); }); }); return [c]; })();
        runs = []; let have = 0; for (let i = 0; i < 400 && have < want; i++) { const n = add(0); if (n) have += n; }
      };
      // a new run where there is room for it; at: when it starts. Gives back how many cells it takes
      const add = at => {
        const r = R() * rows | 0, c = R() * cols | 0, down = under && Y(r + 1) > C.t && Y(r) < C.b, z = R(), kind = down ? (z < .6 ? 0 : 1) : z < .24 ? 0 : z < .7 ? 1 : 2, most = down ? 4 + R() * 5 | 0 : [3 + R() * 4, 3 + R() * 5, 2 + R() * 4][kind] | 0, ok = (a, b) => free[b]?.[a] && !taken[b][a]; let n = 0;
        while (n < most && (down ? ok(c, r + n) : ok(c + n, r))) n++; if (n < 2) return 0;
        // a space is kept before and after it, and no run of the large size stands right under another
        const cellsOf = []; for (let i = 0; i < n; i++) cellsOf.push(down ? [c, r + i] : [c + i, r]); const ends = down ? [[c, r - 1], [c, r + n]] : [[c - 1, r], [c + n, r]]; if (ends.some(([a, b]) => taken[b]?.[a])) return 0;
        if (!down && cellsOf.filter(([a, b]) => taken[b - 1]?.[a] || taken[b + 1]?.[a]).length > n * .34) return 0;
        for (const [a, b] of cellsOf) taken[b][a] = true;
        const per = down ? 1 : KIND[kind].per, len = n * per, left = !down && X(c + n / 2) < C.l, up = down ? false : left, d = far(X(c + (left ? n : 0)), Y(r + .5)), ink = R() < .5 ? 0 : 1, list = [];
        for (let i = 0; i < len; i++) { const b = +TEXT[(read + i) % TEXT.length], px = down ? X(c + .5) : X(c + (i + .5) / per), py = down ? Y(r + i + .5) : Y(r + .5); list.push({ b, x: px, y: py, k: up ? len - 1 - i : i, w: -1 }); } read += len;
        runs.push({ kind, ink, list, len, cells: cellsOf, at: at || 620 + Math.min(1500, d * 1.7) + R() * 500, step: [78, 48, 32][kind], end: 0, a: KIND[kind].a * (1 - .2 * Math.min(1, d / 620)) }); runs.at(-1).end = runs.at(-1).at + len * runs.at(-1).step + 9000 + R() * 15000; return n;
      };
      // the lines, running out from the card; they thin away with the distance and behind the facts
      const grid = k => {
        g.setTransform(D, 0, 0, D, 0, 0); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H); g.translate(0, -peek.scrollTop); g.fillStyle = `rgb(${LINE} / .2)`; const t = 1 / D, hair = Math.max(1, Math.round(D)) / D, snap = v => Math.round(v * D) * t, cx = (C.l + C.r) / 2, cy = (C.t + C.b) / 2, Rx = Math.max(cx, W - cx), end = Math.max(H, peek.scrollTop + H);
        const deep = Math.ceil((end - gy) / s); for (let c = 0; c <= cols; c++) g.fillRect(snap(X(c)), 0, hair, end); for (let r = 0; r <= deep; r++) g.fillRect(0, snap(Y(r)), W, hair);
        g.globalCompositeOperation = 'destination-in'; const reach = Math.hypot(Rx, Math.max(cy, H - cy)) * 1.05, q = g.createRadialGradient(cx, cy, 0, cx, cy, reach), e = .2 + k * .8; q.addColorStop(0, '#000'); if (k < 1) { q.addColorStop(Math.max(0, e - .2), `rgb(0 0 0 / ${1 - .55 * (e - .2)})`); q.addColorStop(Math.min(1, e), 'rgb(0 0 0 / 0)'); } else q.addColorStop(1, 'rgb(0 0 0 / .45)'); g.fillStyle = q; g.fillRect(0, 0, W, end);
        if (info) { g.globalCompositeOperation = 'destination-out'; const m = 26, b = { l: I.l - 10, r: I.r + 10, t: I.t - 8, b: I.b + 10 }; for (let i = 0; i < 8; i++) { g.fillStyle = 'rgb(0 0 0 / .16)'; const p = m * (1 - i / 4); g.beginPath(); g.roundRect ? g.roundRect(b.l - p, b.t - p, b.r - b.l + p * 2, b.b - b.t + p * 2, Math.max(0, 16 + p)) : g.rect(b.l - p, b.t - p, b.r - b.l + p * 2, b.b - b.t + p * 2); g.fill(); } }
        g.globalCompositeOperation = 'source-over';
      };
      const digit = (n, d, b, a) => { x.globalAlpha = a; x.drawImage(sheet, (n.ink * 2 + b) * cell, n.kind * cell, cell, cell, Math.round(d.x * D - cell / 2), Math.round((d.y - peek.scrollTop) * D - cell / 2), cell, cell); };
      const paint = age => {
        x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.clearRect(0, 0, cd.width, cd.height);
        for (const n of runs) for (const d of n.list) {
          const t = age - n.at - d.k * n.step; if (t <= 0) continue; const gone = age - n.end - d.k * n.step * .6; if (gone > 180) continue;
          // coming in, it tries the other value twice; later it wavers once in a while
          let b = d.b, a = n.a * Math.min(1, .35 + t / 190); if (t < 210) b = (t / 70 | 0) % 2 ? d.b : 1 - d.b; else if (d.w > 0) { const v = age - d.w; if (v < 330) { b = (v / 66 | 0) % 2 ? d.b : 1 - d.b; a *= .72; } else d.w = -1; }
          if (gone > 0) a *= 1 - gone / 180; digit(n, d, b, a);
        }
      };
      fit(); requestAnimationFrame(() => { if (bits === o) el.classList.add('is-on'); });
      let rt = 0, last = 0, age = reduce ? 6000 : 0, drawn = -1, waver = 0, sy = peek.scrollTop; const lines = () => { const k = reduce ? 1 : out(lin(age, 0, GRID)); if (k !== drawn || sy !== peek.scrollTop) { grid(k); drawn = k; sy = peek.scrollTop; } };
      const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (bits === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { fit(); for (const n of runs) { n.end += age; n.at = Math.min(n.at, age - 4000); } drawn = -1; lines(); paint(age); } }, 160); }, onScroll = () => { lines(); paint(age); };
      addEventListener('resize', onSize); peek.addEventListener('scroll', onScroll, { passive: true }); o.off = () => { clearTimeout(rt); removeEventListener('resize', onSize); peek.removeEventListener('scroll', onScroll); };
      lines(); if (reduce) { paint(age); return; }
      const tick = now => {
        if (bits !== o) return; o.raf = requestAnimationFrame(tick); if (now - last < 1000 / 41) return; age += last ? Math.min(60, now - last) : 0; last = now; lines();
        if (age > waver) { waver = age + 260 + R() * 420; const n = runs[R() * runs.length | 0], d = n && n.list[R() * n.len | 0]; if (d && age > n.at + n.len * n.step + 400 && age < n.end) d.w = age; }
        for (const n of runs) if (age > n.end + n.len * n.step * .6 + 200) { for (const [a, b] of n.cells) taken[b][a] = false; n.dead = true; } if (runs.some(n => n.dead)) { const miss = runs.filter(n => n.dead).length; runs = runs.filter(n => !n.dead); for (let i = 0, k = 0; i < 160 && k < miss; i++) if (add(age + 200 + R() * 900)) k++; }
        paint(age);
      };
      o.raf = requestAnimationFrame(tick);
    }), delay);
  }

  /* --- Seal (Digimon BT6-111 P2, Alphamon, the black print in gold line). The black of the card takes the page: it comes in from
     the edges of the window as fine strands that scurry inwards in short rushes, frayed and uneven, and closes not on a circle but
     on the card. The facts turn white as it passes them. On the dark a seal is then engraved behind the card: two pens draw the rings,
     the Digimoji of the band appear behind them, the two squares and the star inside are drawn line by line. It ends up turning very
     slowly, the band one way and the star the other, in the gold and copper of the print. It fades out before the facts.
     Reduced motion: the dark and the finished seal, still. */
  const SEAL_CARDS = { bt10: ['BT6-111 P2'] };
  const SEAL_FRAG = `precision highp float;
    uniform vec2 uR, uC, uS; uniform float uD, uL, uT;
    float h(vec3 p) { p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
    float n(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);
      return mix(mix(mix(h(i), h(i + vec3(1, 0, 0)), f.x), mix(h(i + vec3(0, 1, 0)), h(i + vec3(1, 1, 0)), f.x), f.y),
                 mix(mix(h(i + vec3(0, 0, 1)), h(i + vec3(1, 0, 1)), f.x), mix(h(i + vec3(0, 1, 1)), h(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
    void main() {
      vec2 p = vec2(gl_FragCoord.x, uR.y * uD - gl_FragCoord.y) / uD, q = p - uC;
      // where between the card (0) and the edge of the window (1): the steps in between go from the one shape to the other
      vec2 o = abs(q) - uS; float card = length(max(o, 0.)) + min(max(o.x, o.y), 0.) * .4;
      vec4 e = vec4(p, uR - p); float m = 46., edge = -m * log(exp(-e.x / m) + exp(-e.y / m) + exp(-e.z / m) + exp(-e.w / m));
      float s = card / (max(card, 0.) + max(edge, 0.) + 1.);
      // strands: long in the way the dark runs, fine across it; they bend a little on their way
      float big = n(vec3(q / 210., uT * .5)), bend = n(vec3(q / 90., uT * .7)) - .5;
      vec2 d = normalize(q / uS + vec2(1e-4)); float turn = bend * 52. / max(length(q), 90.), c = cos(turn), z = sin(turn); d = mat2(c, -z, z, c) * d;
      float run = s * 2.1 + uL * 1.7, a = n(vec3(d * 7., run)), b = n(vec3(d * 21., run * 1.2 + 7.)), g = n(vec3(d * 52., run * 1.5 + 3.)), w = n(vec3(d * 96., run * 1.8 + 1.));
      float strand = a * .42 + b * .3 + g * .18 + w * .1;
      float v = s - uL + (strand - .5) * .86 + (big - .5) * .3;
      float near = exp(-v * v / .02), dark = smoothstep(-.1, .13, v + (w - .5) * .16 * near + (g - .5) * .12 * near);
      // loose fibres running ahead of it
      dark = max(dark, smoothstep(.6, .86, g * .55 + w * .5) * smoothstep(-.34, -.04, v) * .62);
      gl_FragColor = vec4(vec3(.041, .038, .046) * dark, dark);
    }`;
  let seal = null;
  function sealStop() {
    if (!seal) return;
    const o = seal; seal = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.off) o.off();
    o.peek.classList.remove('is-seal', 'is-seal-rim'); if (!o.el) return;
    o.peek.classList.add('is-unseal'); o.el.classList.add('is-off');
    setTimeout(() => { o.el.remove(); if (!seal) o.peek.classList.remove('is-unseal'); const x = o.gl && o.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }, 520);
  }
  // one Digimoji as strokes on a path, its middle at x, y, turned by a, as high as u * 10
  const sealGlyph = (path, i, x, y, a, u) => {
    const set = [...RUNE_LETTERS.filter((_, k) => k !== 1 && k !== 5), ...JOGRESS_CODE], [gh, ...lines] = set[i % set.length], c = Math.cos(a) * u, s = Math.sin(a) * u;
    for (const l of lines) l.forEach(([px, py], k) => { const gx = px - 5, gy = py - gh / 2; path[k ? 'lineTo' : 'moveTo'](x + gx * c - gy * s, y + gx * s + gy * c); });
  };
  function sealFor(peek, card, code, set, delay) {
    sealStop();
    if (!card || !(set ? SEAL_CARDS[set] || [] : Object.values(SEAL_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), o = seal = { peek, t: 0, raf: 0, el: null, off: null, gl: null };
    const lin = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a))), out = k => 1 - (1 - k) ** 3, soft = k => k * k * (3 - 2 * k), TAU = Math.PI * 2;
    // the rushes of the dark: from, to (ms), how far each gets. Between them it all but stops
    const RUSH = [[0, 330, .46], [300, 620, .34], [640, 930, .32], [900, 1180, .3], [1230, 1760, .62]], FULL = 1800, DRAW = 1500, DONE = DRAW + 2700;
    const front = t => RUSH.reduce((l, [a, b, d]) => l - d * out(lin(t, a, b)), 1.5) - Math.min(t, FULL) * .00004;
    o.t = setTimeout(() => {
      if (seal !== o || peek.hidden) return;
      const el = o.el = document.createElement('div'); el.className = 'fx-seal'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<div class="fx-seal-view"><canvas></canvas><canvas></canvas></div>'; peek.append(el);
      const [cd, cs] = el.querySelectorAll('canvas'), x = cs.getContext('2d'), gl = o.gl = reduce ? null : cd.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'low-power' }), U = {};
      if (gl) {
        const sh = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); return q; }, pr = gl.createProgram();
        gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, SEAL_FRAG)); gl.linkProgram(pr);
        if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn('seal:', gl.getProgramInfoLog(pr)); sealStop(); return; }
        const at = gl.getAttribLocation(pr, 'a'); gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
        for (const n of ['uR', 'uC', 'uS', 'uD', 'uL', 'uT']) U[n] = gl.getUniformLocation(pr, n);
      } else el.classList.add('is-flat');
      const small = document.createElement('canvas'), sx = small.getContext('2d'), veil = document.createElement('canvas'), vx = veil.getContext('2d');
      let W, H, D, C, I, under, cx, cy, R, w0, flip, pen, band, marks, web, nodes, ink;
      const LETTERS = 56, pol = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
      const fit = () => {
        const pt = parseFloat(getComputedStyle(peek).paddingTop) || 0; W = peek.clientWidth; H = peek.clientHeight; w0 = W; D = Math.min(devicePixelRatio || 1, 2);
        el.style.height = '0'; el.firstElementChild.style.top = `${-pt}px`; el.style.height = `${Math.max(H, peek.scrollHeight)}px`;
        C = restBox(fig, peek); I = info ? restBox(info, peek) : { l: W, r: W, t: 1e4, b: 1e4 }; under = I.l < C.r; cx = (C.l + C.r) / 2; cy = (C.t + C.b) / 2; const ch = C.b - C.t, G = Math.min(D, 1) * .75;
        R = under ? Math.min(ch * .64, cy - 8) : Math.min(ch * .7, Math.max(ch * .6, Math.min(cy, H - cy) - 10));
        cs.width = Math.round(W * D); cs.height = Math.round(H * D); small.width = Math.ceil(W / 5); small.height = Math.ceil(H / 5);
        if (gl) { cd.width = Math.round(W * G); cd.height = Math.round(H * G); gl.viewport(0, 0, cd.width, cd.height); gl.uniform2f(U.uR, W, H); gl.uniform2f(U.uS, (C.r - C.l) / 2 - 6, ch / 2 - 6); gl.uniform1f(U.uD, G); }
        // how far in the dark is when the facts turn: past the words, which stand in the left part of their column
        const wx = I.l + (I.r - I.l) * .3, far = Math.max(1, wx - C.r); flip = under ? .5 : far / (far + Math.min(H / 2, W - wx));
        // parts of the seal, about its middle: the band of letters, the measure on its rim, the star
        band = Array.from({ length: LETTERS }, (_, i) => { const a = i / LETTERS * TAU - Math.PI / 2, p = new Path2D(), [px, py] = pol(R * .9, a); if (i % 7) sealGlyph(p, i * 3 + (i * i >> 2) % 7, px, py, a + Math.PI / 2, R * .0062); else { const q = R * .016; for (const [k, l] of [pol(R * .9, a)]) { p.moveTo(...pol(R * .9 + q * 1.5, a)); p.lineTo(k - Math.sin(a) * q, l + Math.cos(a) * q); p.lineTo(...pol(R * .9 - q * 1.5, a)); p.lineTo(k + Math.sin(a) * q, l - Math.cos(a) * q); p.closePath(); } } return { p, a: (i + .5) / LETTERS }; });
        marks = Array.from({ length: 180 }, (_, i) => { const a = i / 180 * TAU - Math.PI / 2; return [pol(R * .806, a), pol(R * (i % 15 ? i % 5 ? .794 : .784 : .766), a), i / 180]; });
        const v = Array.from({ length: 8 }, (_, i) => pol(R * .7, (i + .5) / 8 * TAU)), node = R * .052, cut = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), k = node / l; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, b[0] - (b[0] - a[0]) * k, b[1] - (b[1] - a[1]) * k]; };
        web = [...v.map((p, i) => [...cut(p, v[(i + 2) % 8]), 1]), ...v.map((p, i) => [...cut(p, v[(i + 3) % 8]), .6])];
        nodes = v.map(([a, b], i) => { const p = new Path2D(); p.arc(a, b, node, 0, TAU); const g = new Path2D(); sealGlyph(g, i * 3 + 2, a, b, Math.atan2(b, a) + Math.PI / 2, R * .0052); return [p, g]; });
        // the gold of the print: pale, gold, copper, gold, laid over the window and not turning with the lines
        ink = t => { const s = Math.sin(t / 7000) * R * .35, g = x.createLinearGradient(cx - R * .8 + s, cy - R, cx + R * .8 + s, cy + R); [[0, '#d8c14a'], [.2, '#efe2a0'], [.4, '#d6ab2c'], [.62, '#c97a42'], [.8, '#d9ae34'], [1, '#e9d98c']].forEach(k => g.addColorStop(...k)); return g; };
        // what stays clear: the facts and the close button
        veil.width = Math.ceil(W / 4); veil.height = Math.ceil(Math.max(H, peek.scrollHeight) / 4); vx.setTransform(.25, 0, 0, .25, 0, 0);
        const clear = (b, m, r) => { for (let i = 0; i < 14; i++) { const p = m * (1 - i / 13); vx.fillStyle = `rgb(0 0 0 / ${.1 + i * .022})`; vx.beginPath(); vx.roundRect ? vx.roundRect(b.l - p, b.t - p, b.r - b.l + p * 2, b.b - b.t + p * 2, r + p) : vx.rect(b.l - p, b.t - p, b.r - b.l + p * 2, b.b - b.t + p * 2); vx.fill(); } };
        if (info) clear(under ? { l: -80, r: W + 80, t: I.t, b: I.b + 400 } : { l: I.l - 8, r: W + 200, t: -200, b: H + 400 }, under ? 34 : 64, 10);
        const p0 = peek.getBoundingClientRect(), k = peek.querySelector('.peek-close, .cp-close')?.getBoundingClientRect(); if (k?.width) clear({ l: k.left - p0.left + 8, r: k.right - p0.left - 8, t: k.top - p0.top + peek.scrollTop + 8, b: k.bottom - p0.top + peek.scrollTop - 8 }, 24, 14);
      };
      // the seal at t (ms since its first line)
      const draw = t => {
        const turn = reduce ? 0 : t / 150000 * TAU, back = reduce ? 0 : -t / 210000 * TAU, sweep = (a, b) => soft(lin(t, a, b)), tips = [];
        x.setTransform(D, 0, 0, D, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, W, H); if (t <= 0) return;
        x.translate(cx, cy - peek.scrollTop); x.strokeStyle = x.fillStyle = '#fff'; x.lineCap = 'round'; x.lineJoin = 'round'; x.save(); x.rotate(turn);
        // two pens from the top and the bottom, each drawing half a ring
        const ring = (r, wide, k, way, a) => { if (k <= 0) return; x.lineWidth = wide; x.globalAlpha = a; for (const from of [-Math.PI / 2, Math.PI / 2]) { const to = from + way * Math.PI * k; x.beginPath(); x.arc(0, 0, r, from, to, way < 0); x.stroke(); if (k < 1) tips.push([r, to + turn]); } };
        const K = sweep(0, 1500), K2 = sweep(160, 1640); ring(R, 1.9, K, 1, 1); ring(R * .978, .9, K, 1, .7); ring(R * .822, .9, K2, -1, .7); ring(R * .806, 1.5, K2, -1, .95);
        x.lineWidth = Math.max(1.15, R * .0046); for (const b of band) { const k = lin(K * 1.1 - (b.a % .5) * 2, 0, .1); if (k > 0) { x.globalAlpha = .95 * k; x.stroke(b.p); } }
        x.lineWidth = .9; x.globalAlpha = .62; x.beginPath(); for (const [a, b, u] of marks) if (1 - (u % .5) * 2 <= K2) { x.moveTo(...a); x.lineTo(...b); } x.stroke(); x.restore();
        x.save(); x.rotate(back); web.forEach(([a, b, c, d, s], i) => { const k = sweep(700 + (i % 8) * 70 + (s < 1 ? 260 : 0), 1500 + (i % 8) * 70 + (s < 1 ? 260 : 0)); if (k <= 0) return; x.lineWidth = s < 1 ? .9 : 1.3; x.globalAlpha = s < 1 ? .5 : .85; x.beginPath(); x.moveTo(a, b); x.lineTo(a + (c - a) * k, b + (d - b) * k); x.stroke(); });
        nodes.forEach(([p, g], i) => { const k = sweep(1500 + i * 60, 1900 + i * 60); if (k <= 0) return; x.globalAlpha = k; x.lineWidth = 1.3; x.stroke(p); x.globalAlpha = k * .95; x.lineWidth = Math.max(1, R * .0036); x.stroke(g); }); x.restore();
        const rim = sweep(1300, 2100); if (rim > 0) { x.globalAlpha = .55 * rim; x.lineWidth = .9; x.beginPath(); x.arc(0, 0, R * .6, 0, TAU); x.stroke(); }
        // the ink, then a soft light of the same lines, and a faint warmth on the dark round the card
        x.setTransform(D, 0, 0, D, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-in'; x.translate(0, -peek.scrollTop); x.fillStyle = ink(t); x.fillRect(0, 0, W, H + peek.scrollTop); x.setTransform(1, 0, 0, 1, 0, 0);
        sx.clearRect(0, 0, small.width, small.height); sx.imageSmoothingQuality = 'high'; sx.drawImage(cs, 0, 0, small.width, small.height); x.globalCompositeOperation = 'lighter'; x.globalAlpha = .5; x.imageSmoothingQuality = 'high'; x.drawImage(small, 0, 0, cs.width, cs.height);
        x.setTransform(D, 0, 0, D, 0, 0); x.translate(cx, cy - peek.scrollTop); x.globalAlpha = 1; for (const [r, a] of tips) { const [px, py] = pol(r, a), g = x.createRadialGradient(px, py, 0, px, py, 15); g.addColorStop(0, 'rgb(255 240 190 / .85)'); g.addColorStop(.2, 'rgb(240 200 100 / .35)'); g.addColorStop(1, 'rgb(220 160 60 / 0)'); x.fillStyle = g; x.fillRect(px - 15, py - 15, 30, 30); }
        // nothing of it over the facts; only the warmth goes on there, so that it has no edge
        x.setTransform(D, 0, 0, D, 0, 0); x.globalCompositeOperation = 'destination-out'; x.drawImage(veil, 0, -peek.scrollTop, veil.width * 4, veil.height * 4);
        x.translate(cx, cy - peek.scrollTop); x.globalCompositeOperation = 'destination-over'; const warm = x.createRadialGradient(0, 0, R * .3, 0, 0, R * 1.35), wa = .17 * sweep(200, 2200); warm.addColorStop(0, `rgb(196 142 48 / ${wa})`); warm.addColorStop(.6, `rgb(170 112 44 / ${wa * .55})`); warm.addColorStop(1, 'rgb(150 90 40 / 0)'); x.fillStyle = warm; x.fillRect(-R * 1.4, -R * 1.4, R * 2.8, R * 2.8); x.globalCompositeOperation = 'source-over';
      };
      fit();
      let rt = 0, last = 0, age = reduce ? 1e5 : 0, shut = false; const turn = () => { peek.classList.add('is-seal', 'is-seal-rim'); };
      const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (seal === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { fit(); draw(age - DRAW); } }, 160); }, onScroll = () => draw(age - DRAW);
      addEventListener('resize', onSize); peek.addEventListener('scroll', onScroll, { passive: true }); o.off = () => { clearTimeout(rt); removeEventListener('resize', onSize); peek.removeEventListener('scroll', onScroll); };
      if (!gl) { requestAnimationFrame(() => { if (seal === o) { el.classList.add('is-full'); turn(); } }); if (reduce) { draw(DONE * 2); return; } shut = true; }
      const tick = now => {
        if (seal !== o) return; o.raf = requestAnimationFrame(tick); if (age > DONE && now - last < 1000 / 41) return; age += last ? Math.min(50, now - last) : 0; last = now;
        if (!shut) {
          const l = front(age); gl.uniform2f(U.uC, cx, cy - peek.scrollTop); gl.uniform1f(U.uL, l); gl.uniform1f(U.uT, age / 1000); gl.drawArrays(gl.TRIANGLES, 0, 3);
          if (l < .98) peek.classList.add('is-seal-rim'); if (l < flip) turn(); if (age > FULL + 60) { shut = true; el.classList.add('is-full'); }
        }
        if (age > DRAW) draw(age - DRAW);
      };
      o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- Stream of light (Digimon BT9-111 P1, Alphamon: Ouryuken). One stream of golden light, a soft body of fine threads and
     drifting motes that cools to rose behind: it rises beside the card, goes round behind it, comes out on the left, crosses before
     its lower part and, still turning the same way and ever closer, runs up the hilt into the sword of the print. The light then
     spreads over the blade from its jewel. What is left: a thin rose breath round the card and a few motes, rising. On a phone it
     comes in from the side, above the facts. Reduced motion: only the trace, still. */
  const RYU_CARDS = { bt09: ['BT9-111 P1'] };
  // the way it goes, in card widths from the middle of the card; the third number is how near (above 0: before the card). One turn
  // in one direction, closing in; its last part lies along the sword: pommel, hand, jewel
  const RYU_END = [[-.3, .57, .9], [-.08, .545, 1], [.045, .42, 1], [.03, .27, 1], [-.06, .1, .9], [-.16, -.07, .8], [-.232, -.24, .7], [-.285, -.405, .6]];
  const RYU_PATH = {
    wide: [[.12, 1.3, .5], [.36, 1.02, .4], [.53, .68, .25], [.6, .26, .0], [.47, -.16, -.6], [.14, -.38, -1], [-.24, -.38, -1], [-.55, -.2, -.5], [-.68, .08, .0], [-.57, .38, .55], ...RYU_END],
    phone: [[1.2, .5, .4], [.86, .34, .25], [.62, .08, .0], [.42, -.2, -.6], [.12, -.38, -1], [-.22, -.38, -1], [-.5, -.2, -.5], [-.6, .08, .0], [-.52, .38, .55], ...RYU_END]
  };
  const RYU_LONG = 2.7, RYU_NOISE = `precision highp float;
    float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
    float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }`;
  // the stream, unrolled: a along it from its front (card widths), b across it, z how near. Threads that lie together at the front
  // and loosen behind, in a soft body of light. uF: 1 draws what is before the card, 0 what is behind, with a soft change between
  const RYU_BODY = RYU_NOISE + `
    varying vec3 q; uniform float uT, uF;
    void main() {
      float a = q.x, b = q.y, t = clamp(a / ${RYU_LONG.toFixed(1)}, 0., 1.), loose = .3 + .7 * smoothstep(0., 1.5, a), sum = 0.;
      for (int i = 0; i < 7; i++) {
        float k = float(i), y = sin(a * (1.7 + k * .43) - uT * (.9 + k * .17) + k * 2.4) * (.2 + k * .085) * loose + (h(vec2(k, 7.)) - .5) * .5 * loose, th = .05 + .05 * h(vec2(k, 2.)) + .07 * t;
        float d = (b - y) / th; sum += exp(-d * d) * (.35 + .65 * smoothstep(.25, .75, n(vec2(a * 2.6 - uT * 1.9 + k * 9., k)))) * (.5 + .5 * h(vec2(k, 5.)));
      }
      float mist = n(vec2(a * 3. - uT * 1.5, b * 1.4 + a * .6)), core = exp(-b * b * (3.6 - 1.6 * t)), haze = exp(-b * b * 1.05) * (.7 + .5 * mist);
      float nose = smoothstep(0., .34, a), tail = 1. - smoothstep(.3, 1., t), dens = core * (.8 + .3 * mist) * (1. - t * .4);
      vec3 pale = vec3(1., .975, .86), gold = vec3(1., .8, .36), amber = vec3(.99, .6, .28), rose = vec3(.93, .36, .45);
      float al = clamp(dens * .92 + sum * .6, 0., 1.), glow = haze * .52;
      vec3 col = mix(amber, gold, clamp(dens * 1.3, 0., 1.)); col = mix(col, pale, clamp(sum * .62 + dens * dens * .5, 0., 1.)); col = mix(col, mix(rose, amber, clamp(sum, 0., 1.) * .6), smoothstep(.25, 1., t) * .7); col = mix(col, pale, uF * .5 * clamp(dens * dens + sum * .4, 0., 1.) * (1. - t * .5));
      vec3 g = mix(vec3(1., .66, .34), rose, clamp(.25 + abs(b) * .3 + t * .5, 0., 1.));
      float f = smoothstep(-.05, .3, q.z), v = nose * tail * mix(1. - f, f, uF); al *= v; glow *= v * (1. - al); gl_FragColor = vec4(col * al + g * glow, al + glow);
    }`;
  // what it leaves: thin rose breath that rises round the card
  const RYU_TRACE = RYU_NOISE + `
    varying vec2 q; uniform vec2 uC, uS; uniform vec4 uI; uniform float uT, uA, uW;
    void main() {
      vec2 p = q - uC, o = abs(p) - uS; float d = length(max(o, 0.)) + min(max(o.x, o.y), 0.), w = uW;
      vec2 m = p / w; float a = n(vec2(m.x * 5. + n(m * 3. + uT * .1) * 1.6, m.y * 2.4 + uT * .42)), b = n(vec2(m.x * 11. - a * 2., m.y * 5. + uT * .7)), up = smoothstep(.7, -.9, m.y);
      d += (n(m * 4.5 + vec2(0., uT * .16)) - .5) * w * .1; float reach = w * (.035 + .15 * a * a * (.7 + .7 * up)), v = exp(-max(d, 0.) / reach * 1.4) * smoothstep(.3, .8, a * .66 + b * .34 + .06);
      vec2 f = max(abs(q - uI.xy) - uI.zw, 0.); v *= smoothstep(0., w * .16, length(f));
      vec3 col = mix(vec3(.98, .6, .26), vec3(.9, .26, .42), clamp(d / reach * .8 + .15, 0., 1.)); v *= .46 * uA; gl_FragColor = vec4(col * v, v);
    }`;
  let ryu = null;
  function ryuStop() {
    if (!ryu) return;
    const o = ryu; ryu = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.off) o.off();
    o.els.forEach(e => e.classList.add('is-off'));
    setTimeout(() => { o.els.forEach(e => e.remove()); const x = o.gl && o.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }, 520);
  }
  function ryuFor(peek, card, code, set, delay) {
    ryuStop();
    if (!card || !(set ? RYU_CARDS[set] || [] : Object.values(RYU_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), o = ryu = { peek, t: 0, raf: 0, els: [], off: null, gl: null }, R = (a, b) => a + Math.random() * (b - a);
    const lin = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a))), soft = k => k * k * (3 - 2 * k);
    // the whole flight, the stream running into the sword included; it gathers speed all the way, without a stop. FLY: its front is there
    const GONE = 4600, RUSH = .12; let FLY = 0;
    o.t = setTimeout(() => {
      if (ryu !== o || peek.hidden) return;
      const layer = more => { const e = document.createElement('div'); e.className = `fx-ryu${more}`; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<div class="fx-ryu-view"><canvas></canvas></div>'; peek.append(e); o.els.push(e); return e; };
      const back = layer(''), fore = layer(' fx-ryu-front'), [cb, cf] = [back, fore].map(e => e.querySelector('canvas')), xb = cb.getContext('2d'), xf = cf.getContext('2d');
      const art = document.createElement('canvas'), glow = document.createElement('canvas'); glow.className = 'fx-ryu-blade'; glow.setAttribute('aria-hidden', 'true'); card.append(glow); o.els.push(glow);
      const cg = document.createElement('canvas'), gl = o.gl = cg.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, preserveDrawingBuffer: true, powerPreference: 'low-power' }); if (!gl) { ryuStop(); return; }
      const make = (vert, frag, names) => { const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, vert], [gl.FRAGMENT_SHADER, frag]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); gl.attachShader(pr, q); } gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn('ryu:', gl.getProgramInfoLog(pr)); return null; } const U = { pr }; for (const n of names) U[n] = gl.getUniformLocation(pr, n); return U; };
      const body = make('attribute vec2 p; attribute vec3 a; uniform vec2 uR; varying vec3 q; void main() { q = a; gl_Position = vec4(p.x / uR.x * 2. - 1., 1. - p.y / uR.y * 2., 0., 1.); }', RYU_BODY, ['uR', 'uT', 'uF']), trace = make('attribute vec2 p; uniform vec2 uR; varying vec2 q; void main() { q = vec2(p.x + 1., 1. - p.y) * .5 * uR; gl_Position = vec4(p, 0., 1.); }', RYU_TRACE, ['uR', 'uC', 'uS', 'uI', 'uT', 'uA', 'uW']);
      if (!body || !trace) { ryuStop(); return; }
      const bufP = gl.createBuffer(), bufF = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, bufF); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const SEG = 200, mesh = new Float32Array((SEG + 1) * 10);
      // one mote of light, drawn once
      const dot = document.createElement('canvas'); dot.width = dot.height = 64; { const g = dot.getContext('2d'), q = g.createRadialGradient(32, 32, 0, 32, 32, 32); [[0, 'rgb(255 250 228)'], [.16, 'rgb(255 236 178 / .95)'], [.3, 'rgb(255 168 84 / .5)'], [.6, 'rgb(240 104 104 / .14)'], [1, 'rgb(240 104 104 / 0)']].forEach(s => q.addColorStop(...s)); g.fillStyle = q; g.fillRect(0, 0, 64, 64); }
      const dust = Array.from({ length: 64 }, () => ({ u: .12 + Math.random() ** 1.3 * (RYU_LONG - .3), b: (Math.random() + Math.random() - 1) * 1.5, r: R(1.2, 3.3), p: R(0, 6.28), f: R(1.6, 4) }));
      let W, H, D, G, C, I, under, cx, cy, cw, w0, way = [], long = 0, sparks = [], calm;
      const fit = () => {
        const pt = parseFloat(getComputedStyle(peek).paddingTop) || 0; W = peek.clientWidth; H = peek.clientHeight; w0 = W; D = Math.min(devicePixelRatio || 1, 2); G = Math.min(D, 1.5);
        for (const e of [back, fore]) { e.style.height = '0'; e.firstElementChild.style.top = `${-pt}px`; } const full = Math.max(H, peek.scrollHeight); for (const e of [back, fore]) e.style.height = `${full}px`; for (const c of [cb, cf]) { c.width = Math.round(W * D); c.height = Math.round(H * D); } cg.width = Math.round(W * G); cg.height = Math.round(H * G);
        C = restBox(fig, peek); I = info ? restBox(info, peek) : { l: W * 2, r: W * 2, t: full * 2, b: full * 2 }; under = I.l < C.r; cw = C.r - C.l; cx = (C.l + C.r) / 2; cy = (C.t + C.b) / 2;
        // the way as a fine even line, smoothed until it bends without a corner: [x, y, near, length so far]
        const P = RYU_PATH[under ? 'phone' : 'wide'], raw = []; for (let i = 0; i < P.length - 1; i++) { const a = P[i - 1] || P[i], b = P[i], c = P[i + 1], d = P[i + 2] || P[i + 1]; for (let j = i ? 1 : 0; j <= 24; j++) { const t = j / 24; raw.push([0, 1, 2].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3))); } }
        const run = l => { let s = 0; return l.map((p, i) => [p[0], p[1], p[2], s += i ? Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0]); };
        way = run(raw); long = way.at(-1)[3]; let even = Array.from({ length: 321 }, (_, i) => at(i / 320 * long)); for (let n = 0; n < 60; n++) even = even.map((p, i) => i && i < 320 ? p.map((v, k) => (even[i - 1][k] + v * 2 + even[i + 1][k]) / 4) : p); way = run(even); long = way.at(-1)[3];
        { const a = RUSH, q = long / (long + RYU_LONG); FLY = GONE * (Math.sqrt((1 - a) ** 2 + 4 * a * q) - (1 - a)) / (2 * a); }
        const k = peek.querySelector('.peek-close, .cp-close')?.getBoundingClientRect(), p0 = peek.getBoundingClientRect(); calm = k?.width ? [k.left - p0.left - 8, k.right - p0.left + 8, k.bottom - p0.top + peek.scrollTop + 8] : [1e5, 1e5, 0];
        // the light on the blade: its two long edges and the fold between them, as the print has them (400 x 558)
        const s = Math.min(2, D * cw / 400); art.width = glow.width = 400 * s; art.height = glow.height = 558 * s; const g = art.getContext('2d'); g.scale(s, s); g.lineJoin = g.lineCap = 'round';
        const q = g.createRadialGradient(86, 117, 8, 86, 117, 215); q.addColorStop(0, 'rgb(255 244 200 / .85)'); q.addColorStop(.35, 'rgb(255 196 92 / .5)'); q.addColorStop(1, 'rgb(255 120 90 / 0)'); g.save(); g.filter = 'blur(5px)'; g.fillStyle = q; g.fill(new Path2D('M0 0H166L180 52L207 65V150L197 228L160 215L118 206L97 262L82 317L0 277Z')); g.restore();
        for (const [w, c] of [[11, 'rgb(255 96 120 / .28)'], [5, 'rgb(255 190 120 / .55)'], [1.8, 'rgb(255 252 236 / .95)']]) { g.lineWidth = w; g.strokeStyle = c; g.stroke(new Path2D('M166 0C167 28 172 46 207 65V150L197 228L161 215M97 262L82 317L0 277')); g.globalAlpha = .6; g.stroke(new Path2D('M16 160L109 183L142 70L106 58')); g.globalAlpha = 1; }
        // not over the two cost marks
        g.globalCompositeOperation = 'destination-out'; for (const [a, b, m] of [[49, 47, 31], [47, 122, 27], [36, 26, 22], [34, 104, 20]]) { const h = g.createRadialGradient(a, b, m * .82, a, b, m * 1.15); h.addColorStop(0, '#000'); h.addColorStop(1, 'rgb(0 0 0 / 0)'); g.fillStyle = h; g.fillRect(a - 40, b - 40, 80, 80); } g.globalCompositeOperation = 'source-over';
      };
      const at = s => { s = Math.min(long, Math.max(0, s)); let a = 0, b = way.length - 1; while (b - a > 1) { const m = a + b >> 1; way[m][3] <= s ? a = m : b = m; } const p = way[a], q = way[b], k = (s - p[3]) / (q[3] - p[3] || 1); return [0, 1, 2].map(i => p[i] + (q[i] - p[i]) * k); };
      // a point of the moving body: it sways across the way, most in the middle of its length and less where the room is narrow
      const spine = (s, u, t) => { const p = at(s), a = at(s - .03), b = at(s + .03), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l, near = 1 - lin(Math.abs(p[2]), 0, .5), w = Math.sin(u * 3.1 - t * 1.7) * .022 * lin(u, 0, 1) * (1 - near * .6) * soft(lin(long - s, 0, .9)); return { x: p[0] + nx * w, y: p[1] + ny * w, z: p[2], nx, ny }; };
      const size = z => .94 + .16 * z, half = (s, u, z) => cw * .082 * size(z) * (.34 + .66 * soft(lin(u, 0, 1))) * (.3 + .7 * soft(lin(long - s, 0, .85)));
      const stream = age => {
        const t = age / 1000, k = age / GONE; if (k >= 1) return; const head = (k * (1 - RUSH) + k * k * RUSH) * (long + RYU_LONG), sy = peek.scrollTop, m = 2.4;
        for (let i = 0; i <= SEG; i++) { const u = i / SEG * RYU_LONG, s = head - u, p = spine(s, u, t), w = s > long || s < 0 ? 0 : half(s, u, p.z) * m, X = cx + p.x * cw, Y = cy + p.y * cw - sy; mesh.set([X + p.nx * w, Y + p.ny * w, u, m, p.z, X - p.nx * w, Y - p.ny * w, u, -m, p.z], i * 10); }
        gl.viewport(0, 0, cg.width, cg.height); gl.useProgram(body.pr); gl.bindBuffer(gl.ARRAY_BUFFER, bufP); gl.bufferData(gl.ARRAY_BUFFER, mesh, gl.DYNAMIC_DRAW); const lp = gl.getAttribLocation(body.pr, 'p'), la = gl.getAttribLocation(body.pr, 'a'); gl.enableVertexAttribArray(lp); gl.enableVertexAttribArray(la); gl.vertexAttribPointer(lp, 2, gl.FLOAT, false, 20, 0); gl.vertexAttribPointer(la, 3, gl.FLOAT, false, 20, 8); gl.uniform2f(body.uR, W, H); gl.uniform1f(body.uT, t);
        for (const [x, f] of [[xb, 0], [xf, 1]]) { gl.uniform1f(body.uF, f); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.drawArrays(gl.TRIANGLE_STRIP, 0, (SEG + 1) * 2); x.drawImage(cg, 0, 0, W, H); }
        if (la !== 0) gl.disableVertexAttribArray(la); if (lp !== 0) gl.disableVertexAttribArray(lp);
        // the motes that go with it, each twinkling in its own time
        for (const e of dust) { const s = head - e.u; if (s <= 0 || s >= long) continue; const p = spine(s, e.u, t), w = half(s, e.u, p.z) * (e.b + Math.sin(t * .9 + e.p) * .22), r = e.r * size(p.z) * 3.4 * (under ? .85 : 1), x = p.z < .1 ? xb : xf; x.globalAlpha = (.35 + .65 * Math.sin(t * e.f + e.p) ** 2) * (1 - e.u / RYU_LONG) ** .6 * lin(long - s, 0, .2); x.drawImage(dot, cx + p.x * cw + p.nx * w - r, cy + p.y * cw + p.ny * w - sy - r, r * 2, r * 2); } xb.globalAlpha = xf.globalAlpha = 1;
        // a few stay behind where it has passed
        if (Math.random() < .3) { const u = R(.5, 2.2), s = head - u; if (s > 0 && s < long - .5) { const p = spine(s, u, t); spark((cx + p.x * cw) + R(-.05, .05) * cw, cy + p.y * cw, age, p.z < .1 ? 0 : 1); } }
      };
      // the light runs over the blade from its jewel, then goes
      const blade = age => { const t = (age - FLY + 60) / 2900, g = glow.getContext('2d'); if (t <= 0 || t >= 1) { if (glow.on) { g.clearRect(0, 0, glow.width, glow.height); glow.on = false; } return; } const s = glow.width / 400, r = (40 + 420 * (1 - (1 - lin(t, 0, .5)) ** 2)) * s; glow.on = true; g.globalCompositeOperation = 'copy'; g.globalAlpha = soft(lin(t, 0, .22)) * (1 - soft(lin(t, .42, 1))); g.drawImage(art, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-in'; const q = g.createRadialGradient(86 * s, 117 * s, r * .45, 86 * s, 117 * s, r); q.addColorStop(0, '#000'); q.addColorStop(1, 'rgb(0 0 0 / 0)'); g.fillStyle = q; g.fillRect(0, 0, glow.width, glow.height); };
      // what stays in the air: small soft motes
      const spark = (x, y, born, front) => sparks.push({ x, y, born, front, life: R(2600, 5200), v: R(10, 26), r: R(3.6, 9) * (under ? .85 : 1), p: R(0, 6.28), s: R(5, 15) });
      const embers = age => {
        const sy = peek.scrollTop;
        for (const e of sparks) {
          const t = age - e.born, k = t / e.life; if (k < 0 || k >= 1) { e.dead = k >= 1; continue; } const y = e.y - e.v * t / 1000, x = e.x + Math.sin(t / 900 + e.p) * e.s; let a = Math.min(1, k * 7) * (1 - k) ** .7;
          // never over the facts or the close button
          a *= under ? lin(I.t - 6 - y, 0, 30) : 1 - lin(x, I.l - 34, I.l - 8) * (x < I.r + 60 ? 1 : 0); if (x > calm[0] && x < calm[1] && y < calm[2]) a = 0; if (a <= .01) continue;
          const c = e.front ? xf : xb; c.globalAlpha = a * (.6 + .4 * Math.sin(t / 420 + e.p)); c.drawImage(dot, x - e.r, y - sy - e.r, e.r * 2, e.r * 2); c.globalAlpha = 1;
        }
        sparks = sparks.filter(e => !e.dead);
      };
      const breath = (age, a) => {
        if (a <= 0) return; const g = .5; gl.viewport(0, 0, Math.round(W * g), Math.round(H * g)); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(trace.pr); gl.bindBuffer(gl.ARRAY_BUFFER, bufF); const l = gl.getAttribLocation(trace.pr, 'p'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0);
        gl.uniform2f(trace.uR, W, H); gl.uniform2f(trace.uC, cx, cy - peek.scrollTop); gl.uniform2f(trace.uS, cw / 2 - 3, (C.b - C.t) / 2 - 3); gl.uniform4f(trace.uI, (I.l + I.r) / 2, (I.t + I.b) / 2 - peek.scrollTop, (I.r - I.l) / 2 + (under ? 400 : 12), (I.b - I.t) / 2 + (under ? 8 : 24)); gl.uniform1f(trace.uT, age / 1000); gl.uniform1f(trace.uA, a); gl.uniform1f(trace.uW, cw); gl.drawArrays(gl.TRIANGLES, 0, 3);
        const w = Math.round(W * g), h = Math.round(H * g); xb.drawImage(cg, 0, cg.height - h, w, h, 0, 0, W, H);
      };
      // a new spark near the card: from its sides and its lower edge, some before it
      const near = age => { const z = Math.random(), side = z < .42 ? C.l - R(4, .2 * cw) : z < .8 ? C.r + R(4, under ? .16 * cw : Math.min(.2 * cw, I.l - C.r - 30)) : R(C.l, C.r); spark(side, z < .8 ? R(C.t + cw * .2, C.b + 20) : C.b + R(0, 16), age, 0); };
      let rt = 0, last = 0, age = reduce ? GONE + 4000 : 0, next = 0;
      const paint = () => { for (const x of [xb, xf]) { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W * D + 2, H * D + 2); x.setTransform(D, 0, 0, D, 0, 0); } breath(age, reduce ? 1 : soft(lin(age, FLY + 200, GONE + 1700))); stream(age); embers(age); blade(age); };
      fit(); requestAnimationFrame(() => { if (ryu === o) o.els.forEach(e => e.classList.add('is-on')); });
      const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (ryu === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { fit(); paint(); } }, 160); };
      addEventListener('resize', onSize); peek.addEventListener('scroll', paint, { passive: true }); o.off = () => { clearTimeout(rt); removeEventListener('resize', onSize); peek.removeEventListener('scroll', paint); };
      if (reduce) { for (let i = 0; i < 16; i++) { near(age - R(500, 2200)); } paint(); return; }
      const tick = now => {
        if (ryu !== o) return; o.raf = requestAnimationFrame(tick); if (age > GONE + 200 && now - last < 1000 / 41) return; age += last ? Math.min(50, now - last) : 0; last = now;
        if (age > FLY && age > next) { next = age + R(170, 420); near(age); } paint();
      };
      o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- Crest of Miracles (Digimon BT8-038 P1, Magnamon) and Crest of Destiny (BT8-039 P1, Rapidmon). The crest on the lid of the golden digimental, straightened from the slanted
     plate to its front view and turned so that its tallest shard points north. It rises from behind the card and floats above it,
     flat and white; its white light spreads and turns to gold in the halo. It is as large as the room above the card allows, for the
     card itself is never moved. Rapidmon has the mark of the other golden digimental in its place: it lies half turned away on a ball,
     so it was unrolled from the ball to its front view (it is the same turned half round). The long four-armed flashes of the print twinkle where they are printed on Magnamon, with
     smaller ones on the armour and on the page round the card.
     The gold flakes of Rapidmon's print come loose from the card and blow away past its left side, turning and glinting; never over
     the facts. Reduced motion: crest, halo, flashes and flakes, still. */
  const MIRA_CARDS = { bt08: { 'BT8-038 P1': 'miracle', 'BT8-039 P1': 'destiny' } };
  // the crests, 200 wide about x 0, their lowest point at y 0. Miracles: the stair, the upper and the lower shard, the two side
  // shards; Destiny: one band that rolls up at both ends (groove: the gap inside each roll, kept gold in the white light)
  const MIRA_CREST = {
    miracle: { tall: 175.1, parts: [
      [[-33.5, -55.6], [-65.0, -84.1], [-34.6, -114.2], [0.0, -95.4], [34.6, -114.2], [65.0, -84.1], [33.5, -55.6], [43.6, -80.2], [31.9, -92.6], [0.0, -69.5], [-31.9, -92.6], [-43.6, -80.2]],
      [[-20.7, -125.9], [0.0, -175.1], [20.7, -125.9], [0.0, -111.9]],
      [[-16.2, -34.8], [0.0, -55.5], [16.2, -34.8], [0.0, 0.0]],
      [[-100.0, -41.6], [-72.3, -72.1], [-54.9, -57.0]],
      [[100.0, -41.6], [72.3, -72.1], [54.9, -57.0]]
    ].map(P => `M${P.map(p => p.join(' ')).join('L')}Z`) },
    destiny: { tall: 138.8, groove: 'M29.3 -46.6C30.2 -47.3 32.1 -49.3 34.7 -50.7C37.3 -52.1 41.5 -54.2 44.9 -54.8C48.3 -55.3 52.2 -55.1 55.1 -54.1C58.0 -53.1 60.4 -50.8 62.2 -48.7C64.1 -46.5 65.5 -43.6 66.3 -41.2C67.1 -38.7 67.3 -36.2 67.0 -34.0C66.7 -31.9 65.6 -30.1 64.3 -28.2C62.9 -26.4 59.8 -24.0 58.8 -23.1C60.8 -24.2 67.6 -27.2 70.7 -29.6C73.9 -32.0 75.9 -34.5 77.6 -37.4C79.3 -40.4 80.5 -44.0 81.0 -47.3C81.4 -50.6 81.1 -54.0 80.3 -57.2C79.5 -60.3 78.2 -63.5 76.2 -66.0C74.1 -68.5 71.2 -70.5 68.0 -72.1C64.9 -73.7 59.0 -75.0 57.1 -75.5ZM-29.3 -92.2C-30.2 -91.5 -32.1 -89.5 -34.7 -88.1C-37.3 -86.7 -41.5 -84.6 -44.9 -84.0C-48.3 -83.5 -52.2 -83.7 -55.1 -84.7C-58.0 -85.7 -60.4 -88.0 -62.2 -90.1C-64.1 -92.3 -65.5 -95.2 -66.3 -97.6C-67.1 -100.1 -67.3 -102.6 -67.0 -104.8C-66.7 -106.9 -65.6 -108.7 -64.3 -110.6C-62.9 -112.4 -59.8 -114.8 -58.8 -115.7C-60.8 -114.6 -67.6 -111.6 -70.7 -109.2C-73.9 -106.8 -75.9 -104.3 -77.6 -101.4C-79.3 -98.4 -80.5 -94.8 -81.0 -91.5C-81.4 -88.2 -81.1 -84.8 -80.3 -81.6C-79.5 -78.5 -78.2 -75.3 -76.2 -72.8C-74.1 -70.3 -71.2 -68.3 -68.0 -66.7C-64.9 -65.1 -59.0 -63.8 -57.1 -63.3Z', parts: ['M0.0 -84.4C3.7 -86.5 8.6 -88.6 12.9 -90.5C17.3 -92.3 22.0 -94.3 26.2 -95.6C30.4 -96.9 34.1 -97.7 38.1 -98.3C42.1 -98.9 45.8 -99.5 50.3 -99.3C54.9 -99.1 60.6 -98.8 65.3 -97.3C70.0 -95.8 74.6 -93.4 78.6 -90.5C82.5 -87.6 86.1 -83.9 89.1 -79.9C92.1 -76.0 94.8 -71.3 96.6 -66.7C98.4 -62.0 99.7 -57.0 100.0 -52.0C100.3 -47.1 99.8 -41.6 98.6 -36.7C97.4 -31.9 95.5 -27.3 92.9 -23.1C90.2 -18.9 86.8 -14.9 83.0 -11.6C79.1 -8.2 74.5 -5.0 69.7 -3.1C64.9 -1.1 59.0 -0.1 54.1 0.0C49.1 0.1 44.2 -0.9 40.1 -2.7C36.1 -4.5 32.3 -7.7 29.6 -10.9C26.9 -14.1 24.9 -18.4 23.8 -22.1C22.7 -25.9 22.6 -29.8 23.1 -33.3C23.6 -36.8 24.9 -40.3 26.9 -43.2C28.8 -46.1 31.7 -48.8 34.7 -50.7C37.7 -52.6 41.5 -54.2 44.9 -54.8C48.3 -55.3 52.2 -55.1 55.1 -54.1C58.0 -53.1 60.4 -50.8 62.2 -48.6C64.1 -46.5 65.5 -43.6 66.3 -41.2C67.1 -38.7 67.3 -36.2 67.0 -34.0C66.7 -31.9 65.6 -30.0 64.3 -28.2C62.9 -26.4 60.7 -24.8 58.8 -23.1C62.8 -25.3 67.6 -27.2 70.7 -29.6C73.9 -32.0 75.9 -34.5 77.6 -37.4C79.3 -40.4 80.5 -44.0 81.0 -47.3C81.4 -50.6 81.1 -54.0 80.3 -57.1C79.5 -60.3 78.2 -63.5 76.2 -66.0C74.1 -68.5 71.2 -70.5 68.0 -72.1C64.9 -73.7 61.0 -74.8 57.1 -75.5C53.3 -76.2 49.1 -76.5 44.9 -76.2C40.6 -75.9 35.8 -75.1 31.6 -73.8C27.4 -72.5 23.4 -70.5 19.7 -68.4C16.0 -66.2 12.8 -63.2 9.5 -60.9C6.2 -58.6 3.7 -56.5 0.0 -54.4C-3.7 -52.3 -8.6 -50.2 -12.9 -48.3C-17.3 -46.4 -22.0 -44.5 -26.2 -43.2C-30.4 -41.9 -34.1 -41.1 -38.1 -40.5C-42.1 -39.9 -45.8 -39.3 -50.3 -39.5C-54.9 -39.6 -60.6 -40.0 -65.3 -41.5C-70.0 -43.0 -74.6 -45.4 -78.6 -48.3C-82.5 -51.2 -86.1 -54.9 -89.1 -58.8C-92.1 -62.8 -94.8 -67.5 -96.6 -72.1C-98.4 -76.8 -99.7 -81.7 -100.0 -86.7C-100.3 -91.7 -99.8 -97.2 -98.6 -102.0C-97.4 -106.9 -95.5 -111.5 -92.9 -115.6C-90.2 -119.8 -86.8 -123.9 -83.0 -127.2C-79.1 -130.6 -74.5 -133.8 -69.7 -135.7C-64.9 -137.6 -59.0 -138.7 -54.1 -138.8C-49.1 -138.8 -44.2 -137.9 -40.1 -136.1C-36.1 -134.2 -32.3 -131.1 -29.6 -127.9C-26.9 -124.7 -24.9 -120.4 -23.8 -116.7C-22.7 -112.9 -22.6 -109.0 -23.1 -105.4C-23.6 -101.9 -24.9 -98.5 -26.9 -95.6C-28.8 -92.7 -31.7 -90.0 -34.7 -88.1C-37.7 -86.2 -41.5 -84.6 -44.9 -84.0C-48.3 -83.4 -52.2 -83.7 -55.1 -84.7C-58.0 -85.7 -60.4 -88.0 -62.2 -90.1C-64.1 -92.3 -65.5 -95.2 -66.3 -97.6C-67.1 -100.1 -67.3 -102.6 -67.0 -104.8C-66.7 -106.9 -65.6 -108.7 -64.3 -110.5C-62.9 -112.4 -60.7 -113.9 -58.8 -115.6C-62.8 -113.5 -67.6 -111.6 -70.7 -109.2C-73.9 -106.8 -75.9 -104.3 -77.6 -101.4C-79.3 -98.4 -80.5 -94.8 -81.0 -91.5C-81.4 -88.2 -81.1 -84.8 -80.3 -81.6C-79.5 -78.5 -78.2 -75.3 -76.2 -72.8C-74.1 -70.3 -71.2 -68.3 -68.0 -66.7C-64.9 -65.1 -61.0 -63.9 -57.1 -63.3C-53.3 -62.6 -49.1 -62.3 -44.9 -62.6C-40.6 -62.9 -35.8 -63.7 -31.6 -65.0C-27.4 -66.3 -23.4 -68.3 -19.7 -70.4C-16.0 -72.6 -12.8 -75.6 -9.5 -77.9C-6.2 -80.2 -3.7 -82.3 0.0 -84.4Z'] }
  };
  // the flashes on the print (400 x 558): middle, length of an arm; the first four are the printed ones
  const MIRA_GLINTS = [[100, 82, 92], [295, 70, 92], [92, 278, 90], [332, 280, 92], [217, 34, 46], [173, 48, 38], [236, 138, 50], [196, 104, 34], [103, 152, 42], [158, 226, 44], [262, 196, 48], [246, 286, 42]];
  let mira = null;
  function miraStop() {
    if (!mira) return;
    const o = mira; mira = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.off) o.off();
    o.els.forEach(e => e.classList.add('is-off')); setTimeout(() => o.els.forEach(e => e.remove()), 520);
  }
  // a flash of the print: four long thin arms set crosswise, a white heart, gold round it. page: deeper gold, to be seen on the light page
  function miraFlash(page) {
    const c = document.createElement('canvas'); c.width = c.height = 320; const g = c.getContext('2d'); g.translate(160, 160);
    const glow = (r, ...s) => { const q = g.createRadialGradient(0, 0, 0, 0, 0, r); s.forEach(([a, b]) => q.addColorStop(a, b)); g.fillStyle = q; g.fillRect(-160, -160, 320, 320); };
    glow(96, [0, page ? 'rgb(255 196 56 / .8)' : 'rgb(255 208 84 / .85)'], [.3, page ? 'rgb(255 196 56 / .34)' : 'rgb(255 204 80 / .4)'], [1, 'rgb(255 190 50 / 0)']);
    [[-45, 156], [45, 128], [135, 156], [225, 132]].forEach(([a, len]) => {
      g.save(); g.rotate(a * Math.PI / 180);
      for (const [w, l, hue, op] of [[17, 1, page ? '246 172 24' : '255 190 50', .5], [9, .95, page ? '250 186 40' : '255 220 120', .95], [4.2, .84, '255 253 238', 1]]) { const q = g.createLinearGradient(0, 0, len * l, 0); q.addColorStop(0, `rgb(${hue} / ${op})`); q.addColorStop(.45, `rgb(${hue} / ${op * .62})`); q.addColorStop(1, `rgb(${hue} / 0)`); g.fillStyle = q; g.beginPath(); g.moveTo(0, -w); g.quadraticCurveTo(len * .16, -w * .3, len * l, 0); g.quadraticCurveTo(len * .16, w * .3, 0, w); g.fill(); }
      g.restore();
    });
    glow(26, [0, 'rgb(255 255 250)'], [.35, 'rgb(255 250 226 / .9)'], [1, 'rgb(255 226 140 / 0)']); return c;
  }
  function miraFor(peek, card, code, set, delay) {
    miraStop();
    const kind = card && (set ? MIRA_CARDS[set] || {} : Object.assign({}, ...Object.values(MIRA_CARDS)))[code]; if (!kind) return;
    const crest = MIRA_CREST[kind], TALL = crest.tall, dusty = kind === 'destiny';
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), o = mira = { peek, t: 0, raf: 0, els: [], off: null }, R = (a, b) => a + Math.random() * (b - a);
    const lin = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a))), soft = k => k * k * (3 - 2 * k), out = k => 1 - (1 - k) ** 4;
    // the pieces start one after another (ms), each takes RISE
    const LATE = [0, 130, 130, 260, 260], RISE = 1900, DONE = 2600;
    o.t = setTimeout(() => {
      if (mira !== o || peek.hidden) return;
      const back = document.createElement('div'); back.className = 'fx-mira'; back.setAttribute('aria-hidden', 'true'); back.innerHTML = '<div class="fx-mira-view"><canvas></canvas></div>'; peek.append(back); o.els.push(back);
      const fore = dusty ? back.cloneNode(true) : null; if (fore) { fore.classList.add('fx-mira-front'); peek.append(fore); o.els.push(fore); }
      const cf = fore?.querySelector('canvas'), xf = cf?.getContext('2d');
      const top = document.createElement('canvas'); top.className = 'fx-mira-print'; top.setAttribute('aria-hidden', 'true'); card.append(top); o.els.push(top);
      const cb = back.querySelector('canvas'), xb = cb.getContext('2d'), xt = top.getContext('2d'), onPage = miraFlash(true), onPrint = miraFlash(false), halo = document.createElement('canvas');
      { halo.width = halo.height = 512; const g = halo.getContext('2d'), q = g.createRadialGradient(256, 256, 0, 256, 256, 256); [[0, 'rgb(255 226 132 / .95)'], [.22, 'rgb(255 214 96 / .82)'], [.45, 'rgb(255 206 84 / .46)'], [.72, 'rgb(255 210 104 / .13)'], [1, 'rgb(255 210 120 / 0)']].forEach(s => q.addColorStop(...s)); g.fillStyle = q; g.fillRect(0, 0, 512, 512); }
      const shapes = crest.parts.map(d => new Path2D(d)), groove = crest.groove && new Path2D(crest.groove);
      let W, H, D, C, I, under, cw, w0, size, mx, my, T, aura = null, stars = [], calm;
      const fit = () => {
        const pt = parseFloat(getComputedStyle(peek).paddingTop) || 0; W = peek.clientWidth; H = peek.clientHeight; w0 = W; D = Math.min(devicePixelRatio || 1, 2);
        const both = fore ? [back, fore] : [back]; both.forEach(e => { e.style.height = '0'; e.firstElementChild.style.top = `${-pt}px`; }); const full = Math.max(H, peek.scrollHeight); both.forEach(e => { e.style.height = `${full}px`; }); for (const c of cf ? [cb, cf] : [cb]) { c.width = Math.round(W * D); c.height = Math.round(H * D); }
        C = restBox(fig, peek); I = info ? restBox(info, peek) : { l: C.r + 40, r: W - 40, t: C.t, b: C.b }; under = I.l < C.r; cw = C.r - C.l;
        { const gap = Math.max(6, Math.min(cw * .045, C.t * .09)); size = Math.min(cw * .42, (C.t - gap - Math.max(8, C.t * .1)) / TALL * 200); mx = (C.l + C.r) / 2; my = C.t - gap; }
        // the light of the pieces: gold outside, and over it the white that streams out of them, wide and faint, then close and strong
        aura = document.createElement('canvas'); { const q = D, z = size / 200 * q; aura.width = Math.ceil(360 * z); aura.height = Math.ceil((TALL + 160) * z); const g = aura.getContext('2d'); g.translate(180 * z, (TALL + 80) * z); g.scale(z, z); g.lineJoin = 'round';
          for (const [b, w, c] of [[20, 26, 'rgb(255 190 50 / .75)'], [9, 13, 'rgb(255 184 40 / .85)'], [12, 8, 'rgb(255 255 250 / .6)'], ...(groove ? [[4, 2, 'rgb(255 255 252 / .7)'], [1.6, .6, '#fff']] : [[5, 5, 'rgb(255 255 252 / .8)'], [1.8, 1.6, '#fff']])]) { g.filter = `blur(${b * z}px)`; g.fillStyle = g.strokeStyle = c; g.lineWidth = w; const all = new Path2D(); shapes.forEach(p => all.addPath(p)); g.fill(all); g.stroke(all); } }
        T = Math.min(2, D * cw / 400); top.width = 400 * T; top.height = 558 * T;
        const b = peek.querySelector('.peek-close, .cp-close')?.getBoundingClientRect(), p0 = peek.getBoundingClientRect(); calm = b?.width ? [b.left - p0.left - 24, b.right - p0.left + 24, b.bottom - p0.top + peek.scrollTop + 24] : [1e5, 1e5, 0];
      };
      const put = (g, art, x, y, arm, a, turn) => { const s = arm * 2 * 160 / 156; g.save(); g.globalAlpha = a; g.translate(x, y); g.rotate(turn); g.drawImage(art, -s / 2, -s / 2, s, s); g.restore(); };
      // one flash in time: quick to come, slower to go, then dark for a while
      const pulse = (t, e) => { const k = ((t + e.at) % e.every) / e.last; return k >= 1 ? 0 : k < .32 ? soft(k / .32) : (1 - soft((k - .32) / .68)); };
      const glints = dusty ? [] : MIRA_GLINTS.map(([x, y, arm], i) => ({ x, y, arm, big: i < 4, every: i < 4 ? 3600 + i * 310 : R(3400, 6200), last: i < 4 ? 1700 : R(800, 1200), at: i < 4 ? [2900, 900, 2000, 0][i] : R(0, 5000) }));
      const place = e => { for (let n = 0; n < 24; n++) { const s = Math.floor(R(0, 4)), gap = R(10, under ? 22 : 70), x = s === 0 ? C.l - gap : s === 1 ? C.r + Math.min(gap, under ? 22 : 46) : R(C.l, C.r), y = s === 2 ? C.t - gap * .7 : s === 3 ? C.b + gap * (under ? .5 : .7) : R(C.t, C.b); if ((y < C.t && Math.abs(x - mx) < size * .62) || x < 12 || x > W - 12 || y < 14 || (x > calm[0] && x < calm[1] && y < calm[2]) || (!under && x > I.l - 14) || (under && y > I.t - 8) || stars.some(q => q !== e && q.x && Math.hypot(q.x - x, q.y - y) < 54)) continue; e.x = x; e.y = y; return; } };
      // the flakes: thin broken pieces of leaf and fine dust. They leave the picture or the card's edge, are carried off to the left
      // and a little up on an uneven wind, and show now their bright face, now their deep one
      const GOLD = [['#fff6bf', '#ffd23a', '#d99a0c'], ['#fff1a8', '#f9c21f', '#c98608'], ['#fffbe0', '#ffe070', '#e2a81c']]; let flakes = [], owed = 0;
      const flake = (born, first) => {
        const fine = Math.random() < .5, near = Math.random(), front = Math.random() < .4, side = Math.random(), k = cw / 420, e = { born, front, fine, life: R(4200, 8200), r: (fine ? R(.9, 1.9) : R(3, 7.6) * (.7 + near * .5)) * Math.max(.78, k), v: (.55 + near * .75) * k, tone: GOLD[Math.floor(R(0, 3))], a: R(0, 6.28), spin: R(-1.3, 1.3), tip: R(0, 6.28), flip: R(1.4, 4.2), p: R(0, 6.28), q: R(.5, 1.1) };
        if (front) { e.x = R(C.l + cw * .04, C.r - cw * .06); e.y = R(C.t + cw * .04, C.t + cw * .76); }            // off the picture, above its text
        else if (side < .5) { e.x = C.l + R(-4, cw * .1); e.y = R(C.t + cw * .02, C.b - cw * .06); }
        else if (side < .68) { e.x = R(C.l, C.r); e.y = C.t + R(0, 10); } else if (side < .82) { e.x = R(C.l, C.l + cw * .7); e.y = C.b - R(0, 10); } else { e.x = C.r - 4; e.y = R(C.t + cw * .1, C.b); e.back = true; }
        if (!fine) { const n = Math.random() < .55 ? 3 : 4; e.pts = Array.from({ length: n }, (_, i) => { const t = i / n * 6.283 + R(-.4, .4), l = R(.55, 1.2); return [Math.cos(t) * l, Math.sin(t) * l * .8]; }); }
        if (first) e.born -= R(0, e.life * .9); flakes.push(e);
      };
      const dust = age => {
        const sy = peek.scrollTop, u = size / 200;
        xf.setTransform(D, 0, 0, D, 0, 0); xf.clearRect(0, 0, W, H);
        for (const e of flakes) {
          const t = (age - e.born) / 1000, k = t * 1000 / e.life; if (k < 0) continue; if (k >= 1) { e.gone = true; continue; }
          // it loosens slowly, then the wind has it; the wind is the same for all, each sways in its own way
          const w = e.v * (t - .9 * (1 - Math.exp(-t / .9))), b = age / 1000, air = w + e.v * .34 / .6 * (Math.cos((b - t) * .6) - Math.cos(b * .6)) * Math.min(1, t), dir = e.back ? -.34 : 1;
          const x = e.x - air * 46 * dir + Math.sin(t * e.q + e.p) * 9 - Math.sin(e.p) * 9, y = e.y - air * 13 + Math.sin(air * .7 + e.p * .4) * 15 - Math.sin(e.p * .4) * 15 + t * t * .35;
          let a = Math.min(1, k * 6) * Math.min(1, (1 - k) * 2.6); a *= under ? lin(I.t - 10 - y, 0, 26) : 1 - lin(x, I.l - 46, I.l - 18); if (x > calm[0] && x < calm[1] && y < calm[2]) a = 0; if (y < C.t) a *= lin(Math.hypot((x - mx) / size, (y - my + TALL * u / 2) / size), .5, .72); if (a < .02 || x < -12) continue;
          const g = e.front ? xf : xb, f = Math.cos(e.tip + t * e.flip), lit = Math.max(0, f) ** 6, Y = y - sy; g.globalAlpha = a * (e.fine ? .62 + .38 * Math.abs(f) : 1);
          if (lit > .25) { const s = e.r * (e.fine ? 5.5 : 4); g.globalAlpha = a * lit * (e.fine ? .9 : .85); g.drawImage(mote, x - s, Y - s, s * 2, s * 2); g.globalAlpha = a; }
          g.fillStyle = e.tone[f > .72 ? 0 : f > -.15 ? 1 : 2];
          if (e.fine) { g.beginPath(); g.arc(x, Y, e.r, 0, 6.284); g.fill(); continue; }
          g.save(); g.translate(x, Y); g.rotate(e.a + e.spin * t); g.scale(e.r * (.18 + .82 * Math.abs(f)), e.r); g.beginPath(); e.pts.forEach(p => g.lineTo(...p)); g.closePath(); g.fill(); g.restore();
        }
        flakes = flakes.filter(e => !e.gone); xb.globalAlpha = xf.globalAlpha = 1;
      };
      const mote = document.createElement('canvas'); mote.width = mote.height = 48; { const g = mote.getContext('2d'), q = g.createRadialGradient(24, 24, 0, 24, 24, 24); [[0, 'rgb(255 246 190 / .95)'], [.3, 'rgb(255 208 70 / .5)'], [1, 'rgb(255 200 60 / 0)']].forEach(s => q.addColorStop(...s)); g.fillStyle = q; g.fillRect(0, 0, 48, 48); }
      const paint = age => {
        const sy = peek.scrollTop, t = age / 1000, u = size / 200; xb.setTransform(D, 0, 0, D, 0, 0); xb.clearRect(0, 0, W, H);
        // the crest comes up from behind the card, then hangs there and breathes
        const up = soft(lin(age, 300, 2100)), float = reduce ? 0 : Math.sin(t * .9) * size * .011 * lin(age, 1500, DONE + 1500), y = my - sy + float, breath = reduce ? .6 : .5 + .5 * Math.sin(t * 1.25), mid = y - TALL * .5 * u;
        const hs = size * (2.5 + .16 * breath) * (.7 + .3 * up); xb.globalAlpha = up * (.82 + .18 * breath); xb.drawImage(halo, mx - hs / 2, mid + (1 - up) * size * .3 - hs / 2, hs, hs);
        const glowing = soft(lin(age, 700, 2400)); xb.globalAlpha = glowing * (.72 + .28 * breath); xb.drawImage(aura, mx - 180 * u, y - (TALL + 80) * u, 360 * u, (TALL + 160) * u);
        xb.fillStyle = '#fff'; shapes.forEach((p, i) => { const k = lin(age, LATE[i], LATE[i] + RISE); if (k <= 0) return; xb.save(); xb.globalAlpha = soft(lin(k, 0, .4)); xb.translate(mx, y + (1 - out(k)) * size * .8); xb.scale(u, u); xb.fill(p); xb.restore(); });
        if (groove) { xb.save(); xb.translate(mx, y); xb.scale(u, u); xb.lineJoin = 'round'; for (const [gx, gy] of [[66, -36], [-66, 36 - TALL]]) { const q = xb.createRadialGradient(gx, gy, 0, gx, gy, 33); q.addColorStop(0, 'rgb(255 200 78)'); q.addColorStop(.5, 'rgb(255 202 84 / .95)'); q.addColorStop(1, 'rgb(255 208 100 / 0)'); xb.fillStyle = xb.strokeStyle = q; for (const [w, a] of [[6, .3], [3.4, .5], [1.2, 1]]) { xb.globalAlpha = glowing * a; xb.lineWidth = w; xb.stroke(groove); } xb.fill(groove); } xb.restore(); } xb.globalAlpha = 1;
        for (const e of stars) { const n = Math.floor((age + e.at) / e.every); if (n !== e.n) { e.n = n; place(e); } const a = reduce ? .8 * (e.still ? 1 : 0) : pulse(age, e); if (a > .01 && e.x) put(xb, onPage, e.x, e.y - sy, e.arm * (.55 + .45 * a), a, (a - 1) * .16); }
        if (dusty) { dust(age); return; }
        xt.setTransform(T, 0, 0, T, 0, 0); xt.clearRect(0, 0, 400, 558); for (const e of glints) { const a = reduce ? (e.big ? .5 : 0) : pulse(age, e) * lin(age, 0, 500); if (a > .01) put(xt, onPrint, e.x, e.y, e.arm * (.6 + .4 * a), a * (e.big ? .95 : .9), 0); }
      };
      fit(); if (dusty && reduce) for (let i = 0; i < (under ? 70 : 140); i++) flake(DONE + 2000, true);
      if (!dusty) stars = Array.from({ length: under ? 8 : 14 }, (_, i) => ({ n: -1, arm: (i % 3 ? R(20, 32) : R(40, 58)) * (under ? .8 : 1), every: R(2600, 4800), last: R(900, 1500), at: R(0, 4800), still: i % 2 }));
      requestAnimationFrame(() => { if (mira === o) o.els.forEach(e => e.classList.add('is-on')); });
      let rt = 0, last = 0, age = reduce ? DONE + 2000 : 0;
      const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (mira === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { fit(); stars.forEach(e => { e.n = -1; }); paint(age); } }, 160); }, onScroll = () => paint(age);
      addEventListener('resize', onSize); peek.addEventListener('scroll', onScroll, { passive: true }); o.off = () => { clearTimeout(rt); removeEventListener('resize', onSize); peek.removeEventListener('scroll', onScroll); };
      paint(age); if (reduce) return;
      const tick = now => { if (mira !== o) return; o.raf = requestAnimationFrame(tick); if (age > DONE && now - last < 1000 / 41) return; age += last ? Math.min(50, now - last) : 0; last = now;
        // more come loose at first, then a steady few
        if (dusty) { owed += Math.min(50, now - (o.was || now)) / 1000 * (under ? 20 : 40) * (age < 900 ? 2.4 : 1); o.was = now; while (owed >= 1) { owed--; flake(age); } }
        paint(age); };
      o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- Crest of Courage and Friendship (Digimon BT1-084 P2, Omegamon: WarGreymon and MetalGarurumon in one). Behind the card, larger
     than it and a little higher, stands the crest of the two: the left half of the sun of Courage against the right half of the mark
     of Friendship. Its lines are cut slowly, from the heart outwards, a small light at the point of each cut, and then glow and dim
     like breath. The colours are the print's own (not its black) and run the way they run on the print: blue, purple, crimson, orange.
     Behind it a sun comes up: white light spreads from the middle of the crest in soft shafts of uneven length that drift very slowly,
     and behind the white a wider pale grey, which is what lets the white be seen on the light page. A thin white edge keeps the lines clear. The card is never moved: it covers about a third of the crest's extent.
     Where the horn passes under the facts it is faint. Reduced motion: the finished crest, still. */
  const OMNI_CARDS = { bt06: ['BT1-084 P2'] };
  // the crest, about its middle (0, 0): [cut (1: ends at the middle line), group (the order of the cuts), weight, closed, path]. A path
  // is 'r' + radius + from + to (an arc, degrees, clockwise) or runs of points; a run of more than two points is a smooth curve.
  // Both halves have one weight, and the outer ring is one line with the horn of Friendship, so that no seam shows
  const OMNI_CREST = [
    [0, 0, 15, 0, [['r', 35, 79, 270]]], [0, 1, 15, 0, [['r', 72, 90, 270]]],
    [0, 3, 13, 1, [[[-130, -32], [-235, -1]], [[-235, -1], [-130, 28]]]],
    [0, 3, 12, 1, [[[-79, -113], [-102, -91]], [[-102, -91], [-133, -147]]]],
    [0, 3, 12, 1, [[[-91, 105], [-114, 82]], [[-114, 82], [-145, 132]]]],
    [1, 4, 13, 0, [[[4, -130], [-30, -130]], [[-30, -130], [8, -262]]]], [1, 4, 13, 0, [[[4, 124], [-30, 124]], [[-30, 124], [8, 256]]]],
    [0, 1, 14, 1, [[[39, 59], [18, 51], [7.5, 37], [7, 25], [17, 0], [29, -29], [31.5, -44], [26, -61]], [[26, -61], [49, -48], [64, -29], [70, -4], [67.5, 18], [56, 41], [39, 59]]]],
    [0, 2, 15, 1, [['r', 98, 14, 341], [[92.7, -31.9], [122, -27], [163, -26], [194, -32], [211, -39]], [[211, -39], [200, -21], [180, 0], [164, 10], [138, 19.5], [95.1, 23.7]]]]
  ];
  let omni = null;
  function omniStop() {
    if (!omni) return;
    const o = omni; omni = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.off) o.off();
    o.els.forEach(e => e.classList.add('is-off')); setTimeout(() => o.els.forEach(e => e.remove()), 520);
  }
  // a path of the crest as places along it, with the length up to each
  function omniTrace(runs) {
    const P = [];
    for (const r of runs) {
      if (r[0] === 'r') { const n = 60; for (let i = 0; i <= n; i++) { const a = (r[2] + (r[3] - r[2]) * i / n) * Math.PI / 180; P.push([Math.cos(a) * r[1], Math.sin(a) * r[1]]); } continue; }
      const at = i => r[Math.min(r.length - 1, Math.max(0, i))], n = r.length > 2 ? 12 : 1;
      for (let j = 0; j < r.length - 1; j++) for (let i = P.length && j === 0 ? (Math.hypot(P.at(-1)[0] - r[0][0], P.at(-1)[1] - r[0][1]) < .5 ? 1 : 0) : (j ? 1 : 0); i <= n; i++) {
        const t = i / n, [a, b, c, d] = [at(j - 1), at(j), at(j + 1), at(j + 2)];
        P.push(n === 1 ? (i ? c : b) : [0, 1].map(m => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t ** 3)));
      }
    }
    const len = [0]; for (let i = 1; i < P.length; i++) len.push(len[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    return { P, len };
  }
  function omniFor(peek, card, code, set, delay) {
    omniStop();
    if (!card || !(set ? OMNI_CARDS[set] || [] : Object.values(OMNI_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), o = omni = { peek, t: 0, raf: 0, els: [], off: null };
    const lin = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a))), soft = k => k * k * (3 - 2 * k);
    // when each group of lines begins to be cut, and how long it takes (ms)
    const FROM = [500, 900, 1500, 2300, 2900], CUT = [1500, 1900, 2600, 1700, 1700], DONE = 5200;
    const parts = OMNI_CREST.map(([cut, group, w, closed, runs]) => { const t = omniTrace(runs); return { cut, group, w, closed, ...t, all: t.len.at(-1) }; });
    o.t = setTimeout(() => {
      if (omni !== o || peek.hidden) return;
      const back = document.createElement('div'); back.className = 'fx-omni'; back.setAttribute('aria-hidden', 'true'); back.innerHTML = '<div class="fx-omni-view"><canvas></canvas></div>'; peek.append(back); o.els.push(back);
      const cb = back.querySelector('canvas'), xb = cb.getContext('2d'), spark = document.createElement('canvas');
      { spark.width = spark.height = 96; const g = spark.getContext('2d'), q = g.createRadialGradient(48, 48, 0, 48, 48, 48); [[0, '#fff'], [.16, 'rgb(255 255 255 / .95)'], [.42, 'rgb(255 244 246 / .42)'], [1, 'rgb(255 240 246 / 0)']].forEach(s => q.addColorStop(...s)); g.fillStyle = q; g.fillRect(0, 0, 96, 96); }
      let W, H, D, C, I, under, w0, z, mx, my, hue, glows, veil, rims, shafts, sun, dusk;
      const trace = (g, e, k) => { g.beginPath(); e.P.forEach(p => g.lineTo(...p)); if (e.closed) g.closePath(); g.lineWidth = e.w; g.setLineDash(k < 1 ? [e.all * k, e.all * 2] : []); g.stroke(); };
      const line = (g, e, k) => { if (!e.cut) { trace(g, e, k); return; } g.save(); g.beginPath(); g.rect(-400, -400, 400, 800); g.clip(); trace(g, e, k); g.restore(); };
      const fit = () => {
        const pt = parseFloat(getComputedStyle(peek).paddingTop) || 0; W = w0 = peek.clientWidth; H = peek.clientHeight; D = Math.min(devicePixelRatio || 1, 2);
        back.style.height = '0'; back.firstElementChild.style.top = `${-pt}px`; back.style.height = `${Math.max(H, peek.scrollHeight)}px`; cb.width = Math.round(W * D); cb.height = Math.round(H * D);
        C = restBox(fig, peek); I = info ? restBox(info, peek) : { l: C.r + 80, r: W, t: C.t + 80, b: C.b }; under = I.l < C.r; const cw = C.r - C.l, ch = C.b - C.t;
        // as large as keeps the sun's long ray and the top of its rings in the window (on a phone the ray runs out of it), its middle in the upper part of the card
        mx = (C.l + C.r) / 2; z = cw / 420 * 1.85; z = under ? cw / 420 * 1.42 : Math.max(cw / 420 * 1.45, Math.min(z, (mx - 6) / 258, (C.t + ch * .13 - 8) / 112)); my = Math.max(C.t + ch * (under ? .1 : .07), 112 * z + 8);
        // blue at the upper left, orange at the lower right, as on the print
        hue = g => { const q = g.createLinearGradient(-205, -150, 190, 120); [[0, '#2a4a9c'], [.2, '#2a3d8d'], [.36, '#4b3587'], [.52, '#973369'], [.68, '#c02044'], [.84, '#dd4c45'], [1, '#e8763f']].forEach(s => q.addColorStop(...s)); return q; };
        // the lights of each group of lines, all in the shape of the lines: its own colours close by, then white, then pale grey
        const q = Math.min(1, z * D * .5), sheet = draw => FROM.map((_, n) => { const c = document.createElement('canvas'); c.width = c.height = Math.ceil(800 * q); const g = c.getContext('2d'); g.setTransform(q, 0, 0, q, 400 * q, 400 * q); g.miterLimit = 10; draw(g, parts.filter(e => e.group === n)); return c; });
        const bare = sheet((g, es) => { g.strokeStyle = hue(g); es.forEach(e => line(g, e, 1)); });
        glows = bare.map(b => { const c = document.createElement('canvas'); c.width = c.height = b.width; const g = c.getContext('2d'); for (const [r, a] of [[7, .34], [2.6, .6]]) { g.filter = `blur(${r * q}px)`; g.globalAlpha = a; g.drawImage(b, 0, 0); } return c; });
        const halo = (hue, layers) => sheet((g, es) => { g.lineJoin = 'round'; g.strokeStyle = hue; for (const [grow, r, a] of layers) { g.filter = `blur(${r * q}px)`; g.globalAlpha = a; es.forEach(e => trace(g, { ...e, w: e.w + grow }, 1)); } });
        rims = halo('#fff', [[20, 7, .85]]);
        // two sets of shafts from the middle: each long, narrow and lost at its end; the set is the same every time
        shafts = [[19, 3.1], [13, 7.7]].map(([count, seed]) => { const c = document.createElement('canvas'), s = q * .8; c.width = c.height = Math.ceil(960 * s); const g = c.getContext('2d'); g.setTransform(s, 0, 0, s, 480 * s, 480 * s); g.filter = `blur(${5 * s}px)`;
          const any = n => { const v = Math.sin(n * 127.1 + seed * 311.7) * 43758.5; return v - Math.floor(v); };
          for (let i = 0; i < count; i++) { const a = (i + .75 * any(i)) / count * 6.283, w = .035 + .085 * any(i + 50), l = 270 + 180 * any(i + 90), f = g.createRadialGradient(0, 0, 0, 0, 0, l); [[0, .9], [.3, .85], [.6, .46], [.82, .14], [1, 0]].forEach(([p, o]) => f.addColorStop(p, `rgb(255 255 255 / ${o * (.6 + .4 * any(i + 20))})`)); g.fillStyle = f; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - w) * 470, Math.sin(a - w) * 470); g.lineTo(Math.cos(a + w) * 470, Math.sin(a + w) * 470); g.closePath(); g.fill(); } return c; });
        const round = s => { const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), f = g.createRadialGradient(256, 256, 0, 256, 256, 256); s.forEach(([a, b]) => f.addColorStop(a, `rgb(${b})`)); g.fillStyle = f; g.fillRect(0, 0, 512, 512); return c; };
        sun = round([[0, '255 255 255 / 1'], [.26, '255 255 255 / .94'], [.44, '255 255 255 / .66'], [.62, '255 255 255 / .34'], [.8, '255 255 255 / .11'], [1, '255 255 255 / 0']]);
        dusk = round([[0, '126 132 148 / .5'], [.4, '126 132 148 / .48'], [.58, '130 136 152 / .34'], [.76, '138 144 159 / .16'], [.9, '146 152 166 / .05'], [1, '150 156 170 / 0']]);
        veil = document.createElement('canvas'); { const q = 4, full = Math.max(H, peek.scrollHeight), g = veil.getContext('2d'); veil.width = Math.ceil(W / q); veil.height = Math.ceil(full / q); g.filter = `blur(${11 / q}px)`; const [l, t] = under ? [-40, I.t - 4] : [I.l + 2, I.t - 2]; g.fillRect(l / q, t / q, (W + 80) / q, (full - t + 80) / q); veil.full = full; }
      };
      const paint = age => {
        const sy = peek.scrollTop, t = age / 1000, breath = reduce ? .7 : .5 + .5 * Math.sin(t * 1.15 - 1.2), g = xb; g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H);
        g.save(); g.translate(mx, my - sy); g.scale(z, z);
        FROM.forEach((at, n) => { const k = soft(lin(age, at + CUT[n] * .35, at + CUT[n] + 900)); if (k <= 0) return; g.globalAlpha = k * (.6 + .4 * breath); g.drawImage(glows[n], -400, -400, 800, 800); });
        g.miterLimit = 10; const tips = [];
        g.strokeStyle = hue(g); g.globalAlpha = 1;
        for (const e of parts) {
          const k = soft(lin(age, FROM[e.group], FROM[e.group] + CUT[e.group])); if (k <= 0) continue; line(g, e, k); if (k >= 1) continue;
          const d = e.all * k, i = Math.max(1, e.len.findIndex(v => v >= d)), s = (d - e.len[i - 1]) / (e.len[i] - e.len[i - 1] || 1), x = e.P[i - 1][0] + (e.P[i][0] - e.P[i - 1][0]) * s, y = e.P[i - 1][1] + (e.P[i][1] - e.P[i - 1][1]) * s; if (!e.cut || x < 1) tips.push([x, y, e.w, Math.min(1, k * 8, (1 - k) * 8)]);
        }
        for (const [x, y, w, a] of tips) { const r = w * .6 + 11; g.globalAlpha = a; g.drawImage(spark, x - r, y - r, r * 2, r * 2); }
        g.restore();
        // faint under the facts, then the halos behind it all
        g.globalCompositeOperation = 'destination-out'; g.globalAlpha = .8; g.drawImage(veil, 0, -sy, W, veil.full); g.globalCompositeOperation = 'destination-over';
        g.save(); g.translate(mx, my - sy); g.scale(z, z);
        FROM.forEach((at, n) => { const k = soft(lin(age, at + CUT[n] * .2, at + CUT[n] + 500)); if (k > 0) { g.globalAlpha = k; g.drawImage(rims[n], -400, -400, 800, 800); } });
        // the light grows out of the middle
        const rise = 1 - (1 - lin(age, 150, 4200)) ** 2.4, shine = soft(lin(age, 150, 2200)), disc = (art, r, a) => { g.globalAlpha = a; g.drawImage(art, -r, -r, r * 2, r * 2); }, grown = .3 + .7 * rise;
        disc(sun, 330 * grown * (1 + .02 * breath), shine * (.86 + .14 * breath));
        shafts.forEach((art, i) => { const sway = reduce ? .6 : .5 + .5 * Math.sin(t * (.5 + .13 * i) + i * 2.4); g.save(); g.rotate((reduce ? 0 : t) * (i ? -.011 : .014)); disc(art, 480 * grown, shine * (.5 + .34 * sway)); g.restore(); });
        disc(dusk, 520 * grown, shine); g.restore();
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
      };
      fit(); requestAnimationFrame(() => { if (omni === o) o.els.forEach(e => e.classList.add('is-on')); });
      let rt = 0, last = 0, age = reduce ? DONE + 1000 : 0;
      const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (omni === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { fit(); paint(age); } }, 160); }, onScroll = () => paint(age);
      addEventListener('resize', onSize); peek.addEventListener('scroll', onScroll, { passive: true }); o.off = () => { clearTimeout(rt); removeEventListener('resize', onSize); peek.removeEventListener('scroll', onScroll); };
      paint(age); if (reduce) return;
      const tick = now => { if (omni !== o) return; o.raf = requestAnimationFrame(tick); if (age > DONE && now - last < 1000 / 41) return; age += last ? Math.min(50, now - last) : 0; last = now; paint(age); };
      o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- Crumbling data (Digimon BT5-112 P1, Omegamon Zwart DEFEAT). The flat dark squares the print scatters round the creature go
     on past the card: they come loose along its edge, turn slowly and float up and away. Then each is eaten from one corner, cell
     by cell, and the cells drift off and go out, some with a last crimson glow. The edge of a square that faces the card catches
     its red light, less the further it is. Fine crimson grains fly between them. None is seen behind the facts. Reduced motion: one still. */
  const CRUMB_CARDS = { bt05: ['BT5-112 P1'] };
  let crumb = null;
  function crumbStop() {
    if (!crumb) return;
    const o = crumb; crumb = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.off) o.off();
    o.els.forEach(e => e.classList.add('is-off'));
    setTimeout(() => o.els.forEach(e => e.remove()), 520);
  }
  function crumbFor(peek, card, code, set, delay) {
    crumbStop();
    if (!card || !(set ? CRUMB_CARDS[set] || [] : Object.values(CRUMB_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), o = crumb = { peek, t: 0, raf: 0, els: [], off: null };
    const R = Math.random, lin = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a))), soft = k => k * k * (3 - 2 * k), INK = [[74, 64, 67], [60, 51, 55], [84, 71, 73], [46, 38, 43]], RED = [196, 34, 74];
    const mix = (a, b, k) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k)).join(' ')})`;
    o.t = setTimeout(() => {
      if (crumb !== o || peek.hidden) return;
      // most squares fly behind the card; a few small ones leave from on top of its border
      const [back, front] = ['fx-crumb', 'fx-crumb fx-crumb-front'].map(c => { const e = document.createElement('div'); e.className = c; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<div class="fx-crumb-view"><canvas></canvas></div>'; peek.append(e); o.els.push(e); return e; });
      const cv = [back, front].map(e => e.querySelector('canvas')), gs = cv.map(c => c.getContext('2d'));
      let W, H, D, C, I, under, w0, u, veil, all = [], grains = [];
      const fit = () => {
        const pt = parseFloat(getComputedStyle(peek).paddingTop) || 0; W = w0 = peek.clientWidth; H = peek.clientHeight; D = Math.min(devicePixelRatio || 1, 2);
        for (const e of o.els) { e.style.height = '0'; e.firstElementChild.style.top = `${-pt}px`; } const full = Math.max(H, peek.scrollHeight); for (const e of o.els) e.style.height = `${full}px`;
        for (const c of cv) { c.width = Math.round(W * D); c.height = Math.round(H * D); }
        C = restBox(fig, peek); I = info ? restBox(info, peek) : { l: C.r + 80, r: W, t: C.t + 80, b: C.b }; under = I.l < C.r; u = (C.r - C.l) / 420;
        veil = document.createElement('canvas'); const q = 4, g = veil.getContext('2d'), p0 = peek.getBoundingClientRect(), k = peek.querySelector('.peek-close, .cp-close')?.getBoundingClientRect(); veil.width = Math.ceil(W / q); veil.height = Math.ceil(full / q); veil.full = full;
        g.filter = `blur(${12 / q}px)`; g.fillRect((I.l - 22) / q, (I.t - 18) / q, (I.r - I.l + 44) / q, (I.b - I.t + 36) / q); if (k && k.width) g.fillRect((k.left - p0.left) / q, (k.top - p0.top + peek.scrollTop) / q, k.width / q, k.height / q);
      };
      // a place on the card's edge and the way out of it
      const edge = () => {
        const z = R(), w = C.r - C.l, h = C.b - C.t;
        if (z < (under ? .3 : .42)) return [C.l, C.t + h * (.04 + .94 * R()), -1, 0];
        if (z < (under ? .6 : .72)) return [C.r, C.t + h * (.04 + .94 * R()), 1, 0];
        if (z < (under ? .92 : .93)) return [C.l + w * (.03 + .94 * R()), C.t, 0, -1];
        const left = !under || R() < .5; return [left ? C.l + w * .1 * R() : C.r - w * .1 * R(), C.b, left ? -.8 : .8, .5];
      };
      // a square as the print has them: many small, some middling, now and then a large one
      const loose = (e, born) => {
        const z = R(), big = all.filter(a => a !== e && a.s > 34 * u).length; let s = z < .56 ? 6 + 8 * R() : z < .9 ? 14 + 14 * R() : 36 + 20 * R(); if (s > 34 && big > (under ? 1 : 3)) s = 10 + 12 * R(); if (under) s *= 1.15; s *= u;
        const on = s < 13 * u && R() < .4, [x, y, nx, ny] = edge(), sideways = nx && !ny, n = s > 34 * u ? 5 : s > 18 * u ? 4 : s > 11 * u ? 3 : 2, corner = R() * 6.283, reach = (sideways ? nx > 0 && !under ? 22 + 62 * R() : 50 + 230 * R() : 40 + 80 * R()) * u;
        Object.assign(e, { born, s, n, on, life: 7600 + 5200 * R() + s * 34, x: x + nx * (on ? -s * .1 : -s * .85), y: y + ny * (on ? -s * .1 : -s * .85), dx: nx * reach + (sideways ? 0 : (R() - .5) * 190 * u), dy: ny * reach, up: (90 + 190 * R()) * u, a: R() * 6.283, spin: (R() < .5 ? -1 : 1) * (.5 + 1.5 * R()), tip: R() * 6.283, sway: (6 + 14 * R()) * u, f: R() * 6.283, ink: INK[R() * 4 | 0], eat: .5 + .12 * R(), cells: [] });
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const cx = (i + .5) / n - .5, cy = (j + .5) / n - .5, far = .5 - (cx * Math.cos(corner) + cy * Math.sin(corner)) / 1.42; e.cells.push({ cx, cy, at: .62 * far + .16 * R(), vx: cx * 1.5 + (R() - .5) * 1.5, vy: -.5 - 1.5 * R(), r: (R() - .5) * 4, red: R() < .42 ? 1 : .2 }); }
        return e;
      };
      const grain = (e, born) => { const [x, y, nx, ny] = edge(); return Object.assign(e, { born, life: 3200 + 3600 * R(), x: x - nx * 4, y: y - ny * 4, dx: nx * (30 + 210 * R() * (nx > 0 && !under ? .3 : 1)) * u + (ny ? (R() - .5) * 220 * u : 0), dy: ny * 60 * u, up: (60 + 170 * R()) * u, s: (1.5 + 2.1 * R()) * Math.max(.9, u), a: R() * 6.283, f: R() * 6.283, o: .5 + .45 * R() }); };
      const square = (g, x, y, a, s, t) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(1, t); g.fillRect(-s / 2, -s / 2, s, s); g.restore(); };
      const one = (g, e, age) => {
        const k = (age - e.born) / e.life; if (k <= 0 || k >= 1) return;
        const out = 1 - (1 - k) ** 2.2, x = e.x + e.dx * out + Math.sin(k * 5 + e.f) * e.sway * Math.min(1, k * 4), y = e.y + e.dy * out - e.up * (k * .55 + k * k * .6), a = e.a + e.spin * (k * 1.6 + .25 * out), t = .8 + .2 * Math.cos(k * 5.5 + e.tip), s = e.s * (e.on ? soft(lin(k, 0, .07)) : 1), body = soft(lin(k, 0, e.on ? .07 : .02)) * .93;
        const px = Math.max(C.l - x, 0, x - C.r), py = Math.max(C.t - y, 0, y - C.b), near = 1 - Math.min(1, Math.hypot(px, py) / (250 * u)), eaten = lin(k, e.eat, 1), c = s / e.n, ca = Math.cos(a), sa = Math.sin(a), still = [];
        // the cells that have come off, behind what is left of the square
        for (const q of e.cells) {
          const m = (eaten - q.at) / .24; if (m <= 0) { still.push(q); continue; } if (m >= 1) continue;
          const lx = q.cx * s, ly = q.cy * s * t, go = 1 - (1 - m) ** 2, far = (9 + e.s * .5) * go; g.globalAlpha = body * (1 - soft(lin(m, .45, 1))); g.fillStyle = mix(e.ink, RED, q.red * soft(lin(m, .12, .7)));
          square(g, x + lx * ca - ly * sa + q.vx * far, y + lx * sa + ly * ca + q.vy * far, a + q.r * go, c * (1 - .45 * m), t);
        }
        if (!still.length) return;
        g.save(); g.translate(x, y); g.rotate(a); g.scale(1, t); g.globalAlpha = body; g.fillStyle = mix(e.ink, RED, 0); g.beginPath();
        if (still.length === e.cells.length) g.rect(-s / 2, -s / 2, s, s); else for (const q of still) g.rect(q.cx * s - c / 2 - .15, q.cy * s - c / 2 - .15, c + .3, c + .3); g.fill();
        // the side that faces the card is lit by it; each cell that is left keeps its part of that side
        const tx = (C.l + C.r) / 2 - x, ty = (C.t + C.b) / 2 - y, tl = Math.hypot(tx, ty) || 1, w = Math.max(.9, Math.min(1.7, s * .07)); g.fillStyle = `rgb(${RED.join(' ')})`;
        for (const [ex, ey] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const l = ((ex * ca - ey * sa) * tx + (ex * sa + ey * ca) * ty) / tl, v = near * Math.max(0, l) ** 1.6; if (v < .04) continue; g.globalAlpha = body * v * .95; g.beginPath();
          for (const q of still) { const ed = ex ? q.cx * ex : q.cy * ey; if (ed < .5 - .6 / e.n) continue; const X = q.cx * s, Y = q.cy * s; if (ex) g.rect(ex > 0 ? X + c / 2 - w : X - c / 2, Y - c / 2, w, c); else g.rect(X - c / 2, ey > 0 ? Y + c / 2 - w : Y - c / 2, c, w); } g.fill();
        }
        g.restore();
      };
      const paint = age => {
        const sy = peek.scrollTop;
        gs.forEach((g, i) => {
          g.setTransform(D, 0, 0, D, 0, 0); g.globalAlpha = 1; g.clearRect(0, 0, W, H); g.translate(0, -sy);
          if (!i) { g.fillStyle = `rgb(${RED.join(' ')})`; for (const e of grains) { const k = (age - e.born) / e.life; if (k <= 0 || k >= 1) continue; const out = 1 - (1 - k) ** 2; g.globalAlpha = e.o * soft(lin(k, 0, .08)) * (1 - soft(lin(k, .5, 1))); square(g, e.x + e.dx * out + Math.sin(k * 7 + e.f) * 6 * u, e.y + e.dy * out - e.up * k, e.a + k * 3, e.s, 1); } }
          for (const e of all) if (e.on === !!i) one(g, e, age);
          g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out'; g.drawImage(veil, 0, 0, W, veil.full); g.globalCompositeOperation = 'source-over';
        });
      };
      fit(); const many = under ? 34 : 54, few = under ? 26 : 44;
      // the first ones come loose one after another; under reduced motion every one is somewhere on its way
      for (let i = 0; i < many; i++) { const e = {}; all.push(e); loose(e, 60 + 5600 * (i / many) ** 1.25 + 260 * R()); if (reduce) e.born = -e.life * (.08 + .8 * R()); }
      for (let i = 0; i < few; i++) { const e = grain({}, 300 + 5200 * R()); if (reduce) e.born = -e.life * (.1 + .6 * R()); grains.push(e); }
      all.sort((a, b) => a.s - b.s);
      requestAnimationFrame(() => { if (crumb === o) o.els.forEach(e => e.classList.add('is-on')); });
      let rt = 0, last = 0, age = 0;
      const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (crumb === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { fit(); for (const e of all) loose(e, age - e.life * .9 * R()); for (const e of grains) grain(e, age - e.life * R()); paint(age); } }, 160); }, onScroll = () => paint(age);
      addEventListener('resize', onSize); peek.addEventListener('scroll', onScroll, { passive: true }); o.off = () => { clearTimeout(rt); removeEventListener('resize', onSize); peek.removeEventListener('scroll', onScroll); };
      paint(age); if (reduce) return;
      const tick = now => {
        if (crumb !== o) return; o.raf = requestAnimationFrame(tick); age += last ? Math.min(50, now - last) : 0; last = now;
        for (const e of all) if (age > e.born + e.life) loose(e, age + 500 * R()); for (const e of grains) if (age > e.born + e.life) grain(e, age + 700 * R()); paint(age);
      };
      o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- The paladin's dial (Digimon EX13-076 P2, Imperialdramon: Paladin Mode). The round plate printed behind the helmet goes on
     past the card, ring after ring about the same middle: fine gold lines, the innermost broken off in a step as on the print, a band of the plate's
     own grey-green with its white triangles, two rings of Digimoji, and the ticks of a clock. The rings are drawn from the inside
     out and the letters come up one after another; then the rings turn very slowly against each other under a light that stands
     still, and a quiet brightness goes round the letters like a hand. None of it behind the facts. Reduced motion: the dial, still. */
  const DIAL_CARDS = { ex13: ['EX13-076 P2'] };
  // the four letters that can be read whole on the print (two beside the plate, one under them, one on the blade), about their middles;
  // the first number: how much of the common size
  const DIAL_LETTERS = [
    [1, [[-16.2, -8], [-5.2, -8], [-5.2, 8], [-16.2, 8], [-16.2, -8]], [[-5.2, 0], [5.2, 0]], [[5.2, -8], [16.2, -8], [16.2, 8], [5.2, 8], [5.2, -8]]],
    [.94, [[-3, -12], [-16, -12], [-16, .5], [6, .5]], [[6, -13], [6, 12.5], [16, 12.5], [16, .5]]],
    [.9, [[12.5, -16], [-12.5, -16], [-12.5, 6.6], [11.5, 6.6]], [[10.5, -5.4], [-.3, -5.4], [-.3, 16]]],
    [.66, [[-15, -26], [15, -26], [15, -15], [20.5, -15], [20.5, 7], [-20.5, 7], [-20.5, -15], [-15, -15], [-15, -26]], [[-10.5, 7], [-10.5, 26], [-17, 26]], [[10.5, 7], [10.5, 26], [17, 26]]]
  ];
  let dial = null;
  function dialStop() {
    if (!dial) return;
    const o = dial; dial = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.off) o.off();
    o.els.forEach(e => e.classList.add('is-off'));
    setTimeout(() => o.els.forEach(e => e.remove()), 520);
  }
  function dialFor(peek, card, code, set, delay) {
    dialStop();
    if (!card || !(set ? DIAL_CARDS[set] || [] : Object.values(DIAL_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), o = dial = { peek, t: 0, raf: 0, els: [], off: null };
    const lin = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a))), soft = k => k * k * (3 - 2 * k), TAU = Math.PI * 2, DONE = 5600;
    o.t = setTimeout(() => {
      if (dial !== o || peek.hidden) return;
      const el = document.createElement('div'); el.className = 'fx-dial'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<div class="fx-dial-view"><canvas></canvas></div>'; peek.append(el); o.els.push(el);
      const cv = el.querySelector('canvas'), g = cv.getContext('2d');
      let W, H, D, C, I, w0, z, mx, my, veil, glow;
      const fit = () => {
        const pt = parseFloat(getComputedStyle(peek).paddingTop) || 0; W = w0 = peek.clientWidth; H = peek.clientHeight; D = Math.min(devicePixelRatio || 1, 2);
        el.style.height = '0'; el.firstElementChild.style.top = `${-pt}px`; const full = Math.max(H, peek.scrollHeight); el.style.height = `${full}px`; cv.width = Math.round(W * D); cv.height = Math.round(H * D);
        // one unit is one of the 400 the print is wide; the middle is the middle of the printed plate
        C = restBox(fig, peek); I = info ? restBox(info, peek) : { l: C.r + 80, r: W, t: C.t + 80, b: C.b }; z = (C.r - C.l) / 400; mx = C.l + 198.3 * z; my = C.t + 86.7 * z;
        veil = document.createElement('canvas'); const q = 4, v = veil.getContext('2d'), p0 = peek.getBoundingClientRect(), k = peek.querySelector('.peek-close, .cp-close')?.getBoundingClientRect(); veil.width = Math.ceil(W / q); veil.height = Math.ceil(full / q); veil.full = full;
        v.filter = `blur(${15 / q}px)`; if (I.l < C.r) v.fillRect(-20, (I.t - 10) / q, W / q + 40, full / q); else v.fillRect((I.l - 16) / q, (I.t - 22) / q, W / q, (I.b - I.t + 44) / q); if (k && k.width) { v.filter = `blur(${7 / q}px)`; v.beginPath(); v.arc((k.left + k.width / 2 - p0.left) / q, (k.top + k.height / 2 - p0.top + peek.scrollTop) / q, 19 / q, 0, TAU); v.fill(); }
        // a warm white under the gold, so that the fine lines stay clear of the page
        glow = document.createElement('canvas'); glow.width = glow.height = 512; const w = glow.getContext('2d'), f = w.createRadialGradient(256, 256, 0, 256, 256, 256); [[0, .95], [.5, .9], [.72, .62], [.88, .2], [1, 0]].forEach(([a, b]) => f.addColorStop(a, `rgb(255 253 243 / ${b})`)); w.fillStyle = f; w.fillRect(0, 0, 512, 512);
      };
      const at = (r, a) => [Math.cos(a) * r, Math.sin(a) * r], spin = (w, t) => w * (reduce ? 0 : t) * TAU / 360;
      // an arc of a ring that breaks off in a step outwards at its end, as the arc on the plate does; k: how much of it is drawn
      const broken = (r, a, b, k, w, step) => { if (k <= 0) return; const e = a + (b - a) * Math.min(1, k / .94); g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, a, e); if (k > .94) { const s = (k - .94) / .06, [x, y] = at(r, b), [x2, y2] = at(r + step, b + step * .55 / r); g.lineTo(x + (x2 - x) * s, y + (y2 - y) * s); } g.stroke(); };
      const letter = (i, r, a, size, w) => { const [s, ...lines] = DIAL_LETTERS[i]; g.save(); g.rotate(a + TAU / 4); g.translate(0, -r); g.scale(size / 32 * s, size / 32 * s); g.lineWidth = w / (size / 32 * s); g.beginPath(); for (const l of lines) l.forEach(([x, y], n) => n ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); g.restore(); };
      const paint = age => {
        const sy = peek.scrollTop, t = age / 1000, q = (a, d) => soft(lin(age, a, a + d)); g.setTransform(D, 0, 0, D, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, W, H);
        g.save(); g.translate(mx, my - sy); g.scale(z, z); g.lineJoin = 'miter'; g.lineCap = 'butt'; g.strokeStyle = g.fillStyle = '#b8923a';
        const turn = (w, draw) => { g.save(); g.rotate(spin(w, t)); draw(spin(w, t)); g.restore(); }, hand = -TAU / 4 + (reduce ? .5 : t * TAU / 26), circle = (r, from, k, w) => { if (k <= 0) return; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r, from, from + TAU * k); g.stroke(); };
        // the letters of one ring, lit from the top round; the hand passes over them
        const letters = (r, n, size, w, from, gap) => turn(r < 200 ? .9 : -.55, now => { for (let i = 0; i < n; i++) { const a = -TAU / 4 + (i + .5) / n * TAU, k = lin(age, from + i * gap, from + i * gap + 620); if (k <= 0) continue; const d = Math.abs(((a + now - hand) % TAU + TAU * 1.5) % TAU - TAU / 2), pass = Math.exp(-((d / .42) ** 2)); g.globalAlpha = soft(Math.min(1, k * 1.6)) * (.66 + .34 * Math.max(pass * q(DONE - 800, 1500), 1 - soft(k))); letter(i * 3 % 4, r, a, size, w); } g.globalAlpha = 1; });
        circle(104, -2.6, q(200, 1100), .9); letters(125, 14, 21, 1.9, 700, 85);
        turn(-.7, () => { const k = q(350, 1500); broken(147, -2.75, 1.1, k, 2.6, 8); broken(147, 1.45, 3.2, k, 2.6, 8); });
        circle(161, -TAU / 4, q(1000, 1700), 1.3); circle(198, TAU / 4, q(1200, 1700), 1.3);
        letters(227, 16, 34, 2.8, 2000, 105);
        circle(257, -TAU / 4, q(2500, 2000), 3);
        turn(-.3, () => { const k = q(3000, 1900); if (k <= 0) return; for (const [every, a, b, w] of [[1, 275, 280.5, .9], [12, 272, 284.5, 1.9]]) { g.lineWidth = w; g.beginPath(); for (let i = 0; i < 144 * k; i++) if (i % 12 ? every === 1 : every === 12) { const c = -TAU / 4 + i / 144 * TAU; g.moveTo(...at(a, c)); g.lineTo(...at(b, c)); } g.stroke(); } });
        circle(294, Math.PI, q(3300, 1900), .9);
        turn(.25, () => { g.lineWidth = 1.5; for (let i = 0; i < 12; i++) { const k = q(3900 + i * 70, 600), a = (i + .5) / 12 * TAU; if (k <= 0) continue; g.globalAlpha = k; g.beginPath(); g.moveTo(...at(312, a)); g.lineTo(...at(301, a - .021)); g.lineTo(...at(301, a + .021)); g.closePath(); g.stroke(); } g.globalAlpha = 1; });
        // the gold is one foil under one light, whatever turns beneath it
        const f = g.createConicGradient(-2.5 + (reduce ? 0 : .22 * Math.sin(t * .21)), 0, 0); [[0, '#dcbc62'], [.07, '#b48c34'], [.2, '#8c6a22'], [.32, '#b99543'], [.43, '#d9ba66'], [.52, '#a27c2b'], [.68, '#85641f'], [.8, '#b28c38'], [.9, '#97742a'], [1, '#dcbc62']].forEach(s => f.addColorStop(...s)); g.globalCompositeOperation = 'source-atop'; g.fillStyle = f; g.fillRect(-330, -330, 660, 660); g.globalCompositeOperation = 'source-over';
        // the band of the plate, and in white its triangles and the hook that stands at its top
        const b = q(1100, 1900);
        if (b > 0) {
          const p = g.createLinearGradient(-130, -150, 140, 150); [[0, '#7d7f5c'], [.35, '#575c4a'], [.65, '#62664f'], [1, '#86854a']].forEach(s => p.addColorStop(...s)); g.strokeStyle = p; g.globalAlpha = .9; g.lineWidth = 33; g.beginPath(); g.arc(0, 0, 179.5, -TAU / 4 - TAU / 2 * b, -TAU / 4 + TAU / 2 * b); g.stroke(); g.strokeStyle = '#fbfaef'; g.lineWidth = 2.1;
          turn(-.8, now => { for (let i = 0; i < 24; i++) { const a = -TAU / 4 + i / 24 * TAU, d = Math.abs(((a + now + TAU / 4) % TAU + TAU * 1.5) % TAU - TAU / 2), k = soft(lin(b, d / Math.PI, d / Math.PI + .14)); if (k <= 0) continue; g.save(); g.rotate(a + TAU / 4); g.translate(0, -179.5); g.globalAlpha = k * .95; g.beginPath(); if (i % 6) { g.moveTo(0, -8.5); g.lineTo(7.6, 6); g.lineTo(-7.6, 6); g.closePath(); } else { g.moveTo(-3.5, -10); g.lineTo(5, 7.5); g.lineTo(-6, 7.5); } g.stroke(); g.restore(); } });
        }
        g.globalCompositeOperation = 'destination-over'; g.globalAlpha = q(150, 2600); const r = 345 * (.45 + .55 * (1 - (1 - lin(age, 150, 4200)) ** 2.4)); g.drawImage(glow, -r, -r, r * 2, r * 2); g.restore();
        g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out'; g.drawImage(veil, 0, -sy, W, veil.full); g.globalCompositeOperation = 'source-over';
      };
      fit(); requestAnimationFrame(() => { if (dial === o) el.classList.add('is-on'); });
      let rt = 0, last = 0, age = reduce ? DONE + 2000 : 0;
      const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (dial === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { fit(); paint(age); } }, 160); }, onScroll = () => paint(age);
      addEventListener('resize', onSize); peek.addEventListener('scroll', onScroll, { passive: true }); o.off = () => { clearTimeout(rt); removeEventListener('resize', onSize); peek.removeEventListener('scroll', onScroll); };
      paint(age); if (reduce) return;
      const tick = now => { if (dial !== o) return; o.raf = requestAnimationFrame(tick); age += last ? Math.min(50, now - last) : 0; last = now; paint(age); };
      o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- Art Nouveau frame (the nine SP cards of EB-03): the card's own ornament, drawn out across the page as if by pen. An
     oval behind the card in the card's order of lines with a band of the card's pattern (Hancock's paired scrolls, Uta's
     zigzag, Vivi's lattice) between them; corner pieces with whiplash vines and petalled medallions (the one at the top right frames the
     close button, like the card's attribute badge); and the card's charms (hearts, blossoms, orange slices), set on the oval
     about where the card has them. The lines grow, charms and medallions open, then only the band goes on creeping round.
     Colours, pattern and charm of each card are in NOUV.
     The oval is sized to the gap between the card and the facts, so no line ever runs behind the text.
     Reduced motion: the finished drawing fades in and stays still. */
  const NV = { violet: '#4d43a6', pink: '#f4a6c3', blush: '#fbdcea', white: '#ffffff', crimson: '#b5263f', aqua: '#7fccd3', teal: '#1b9fbd', rose: '#f28fb1', lilac: '#dcd6f2' };
  let nouv = null;
  function nouvStop() {
    if (!nouv) return;
    const o = nouv; nouv = null;
    clearTimeout(o.t); clearTimeout(o.rt); cancelAnimationFrame(o.raf); if (o.off) o.off();
    if (!o.el) return;
    o.el.classList.add('is-off');
    setTimeout(() => o.el.remove(), 500);
  }
  // a whiplash curve: sets off along `ang` and winds up tighter and tighter; `turn` is how far it winds, in radians
  const nvCurl = (x, y, ang, len, turn, w, tight = 2.1) => {
    const n = Math.max(24, Math.round(len / 2)), pts = [[x, y, w]];
    for (let i = 1; i <= n; i++) {
      const s = i / n, a = ang + turn * Math.pow(s, tight);
      x += Math.cos(a) * len / n; y += Math.sin(a) * len / n;
      pts.push([x, y, w * (.3 + .7 * Math.pow(1 - s, .8)) * (s < .12 ? .55 + s / .12 * .45 : 1)]);
    }
    return pts;
  };
  // a curve through a polyline of width-carrying points, filled as one shape (no beads where segments overlap)
  const nvRibbon = (c, pts, grow = 0) => {
    const L = [], Rr = [];
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const h = pts[i][2] / 2 + grow, nx = -(b[1] - a[1]) / l * h, ny = (b[0] - a[0]) / l * h;
      L.push([pts[i][0] + nx, pts[i][1] + ny]); Rr.push([pts[i][0] - nx, pts[i][1] - ny]);
    }
    c.beginPath(); L.concat(Rr.reverse()).forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath(); c.fill();
    for (const p of [pts[0], pts[pts.length - 1]]) { c.beginPath(); c.arc(p[0], p[1], p[2] / 2 + grow, 0, 7); c.fill(); }
  };
  const nvBez = (p0, p1, p2, p3, w0, w1, n = 40) => Array.from({ length: n + 1 }, (_, i) => {
    const t = i / n, u = 1 - t, f = k => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k];
    return [f(0), f(1), w0 + (w1 - w0) * t + Math.sin(t * Math.PI) * Math.max(w0, w1) * .35];
  });
  // a small still drawing on its own canvas, so it can open by transform alone; `draw` works in px with 0,0 in the middle
  const nvPiece = (cls, size, dpr, draw) => {
    const c = document.createElement('canvas'), x = c.getContext('2d');
    c.className = cls; c.width = c.height = Math.round(size * dpr); c.style.width = c.style.height = `${size}px`;
    x.scale(dpr, dpr); x.translate(size / 2, size / 2); draw(x);
    return c;
  };
  // the card's heart, in a box of about -1..1: a swelling outline, a scroll winding into each lobe, a smaller heart inside
  const nvHeart = (c, r, fill, inner) => {
    const side = m => [...nvBez([0, -.46], [m * .2, -1.02], [m * 1.08, -1.02], [m * .98, -.2], .05, .12), ...nvBez([m * .98, -.2], [m * .9, .34], [m * .3, .6], [0, .98], .12, .05).slice(1)].map(p => p.map(v => v * r));
    const l = side(-1), rr = side(1);
    c.beginPath(); rr.concat(l.slice().reverse()).forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath();
    c.lineJoin = 'round'; c.lineWidth = r * .24; c.strokeStyle = inner ? 'transparent' : NV.blush; c.stroke();
    c.fillStyle = fill; c.fill();
    c.fillStyle = NV.violet; nvRibbon(c, l); nvRibbon(c, rr);
    if (r < 7) return;
    for (const m of [-1, 1]) {
      // up from the point along the side, over the lobe and round into the eye
      const p = [...nvBez([0, .8], [m * .12, .5], [m * .74, .36], [m * .74, -.16], .03, .07, 34)];
      const e = [m * .43, -.3], a0 = m > 0 ? Math.atan2(.14, .31) : Math.PI - Math.atan2(.14, .31);
      for (let i = 1; i <= 60; i++) { const s = i / 60, a = a0 - m * s * 8.6, q = .34 - .2 * Math.min(1, s * 1.5); p.push([e[0] + Math.cos(a) * q, e[1] + Math.sin(a) * q, .075 - .03 * s]); }
      nvRibbon(c, p.map(q => q.map(v => v * r)));
    }
    if (!inner) { c.save(); c.translate(0, r * .2); nvHeart(c, r * .36, fill, true); c.restore(); }
  };
  // the petalled medallion of the card's corner badges: pointed petals round a ring; the middle stays open for `core`
  const nvMedal = (c, r, P, core) => {
    const N = 12, d = Math.PI / N;
    const petal = () => {           // a round-shouldered petal coming to a small point, pointing along x
      const a = [Math.cos(d) * r * .74, Math.sin(d) * r * .74];
      c.beginPath(); c.moveTo(a[0], -a[1]);
      c.bezierCurveTo(r * .86, -r * .27, r * .97, -r * .17, r * 1.04, 0); c.bezierCurveTo(r * .97, r * .17, r * .86, r * .27, a[0], a[1]);
      c.closePath();
    };
    const each = (half, go) => { for (let i = 0; i < N; i++) { c.save(); c.rotate((i + half) * 2 * d - Math.PI / 2); go(); c.restore(); } };
    c.lineJoin = 'round';
    each(0, () => { petal(); c.lineWidth = r * .15; c.strokeStyle = P.rim; c.stroke(); });
    each(0, () => { petal(); c.lineWidth = r * .075; c.strokeStyle = P.main; c.stroke(); });
    each(0, () => { petal(); c.fillStyle = P.petal; c.fill(); });
    each(0, () => { c.beginPath(); c.ellipse(r * .86, 0, r * .07, r * .035, 0, 0, 7); c.fillStyle = P.seed; c.fill(); });
    // a dark seed where two petals meet, its back hollowed like a little wing
    each(.5, () => { c.beginPath(); c.moveTo(r * .98, 0); c.quadraticCurveTo(r * .86, r * .05, r * .76, r * .15); c.quadraticCurveTo(r * .82, 0, r * .76, -r * .15); c.quadraticCurveTo(r * .86, -r * .05, r * .98, 0); c.fillStyle = P.main; c.fill(); });
    c.beginPath(); c.arc(0, 0, r * .72, 0, 7); c.fillStyle = '#f3f9fc'; c.fill();
    for (const [q, w, col] of [[.755, .03, P.rim], [.72, .05, P.main]]) { c.beginPath(); c.arc(0, 0, r * q, 0, 7); c.lineWidth = r * w; c.strokeStyle = col; c.stroke(); }
    if (core) core(c, r * .64);
  };
  // the card's gem: a hexagon cut in six
  const nvGem = (c, r, G) => {
    const P = k => [0, 1, 2, 3, 4, 5].map(i => [Math.cos(i * Math.PI / 3 - Math.PI / 2) * r * k, Math.sin(i * Math.PI / 3 - Math.PI / 2) * r * k]);
    const O = P(.94), I = P(.3);
    for (let i = 0; i < 6; i++) { const j = (i + 1) % 6; c.beginPath(); c.moveTo(...O[i]); c.lineTo(...O[j]); c.lineTo(...I[j]); c.lineTo(...I[i]); c.closePath(); c.fillStyle = G.tone[i]; c.fill(); c.lineWidth = r * .05; c.strokeStyle = G.line; c.stroke(); }
    c.beginPath(); I.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.closePath(); c.fillStyle = G.mid; c.fill(); c.stroke();
  };
  // one pair of scrolls from the oval's band, two little snakes curled side by side like the card's: a coiled head with a
  // light eye, a body swinging out behind, a fin on its back. `s` is the band's width; it sits on 0,0 with x along the band
  const nvScroll = (c, s) => {
    const arc = (x, y, r0, r1, a0, a1, w0, w1, n = 30) => Array.from({ length: n + 1 }, (_, i) => { const q = i / n, a = a0 + (a1 - a0) * q, r = r0 + (r1 - r0) * q; return [x + Math.cos(a) * r, y + Math.sin(a) * r, w0 + (w1 - w0) * q]; });
    for (const [g, col] of [[s * .05, NV.pink], [0, NV.violet]]) {
      c.fillStyle = col;
      for (const m of [-1, 1]) {
        const y = m * s * .235, x = m * s * .05;
        nvRibbon(c, arc(x, y, s * .04, s * .2, -m * 2.2, m * 2.5, s * .15, s * .15), g);                              // the coil
        nvRibbon(c, nvBez([x - s * .15, y + m * s * .11], [x - s * .3, y + m * s * .06], [x - s * .32, y - m * s * .1], [x - s * .5, y - m * s * .04], s * .13, s * .03, 18), g);   // the tail
        c.beginPath(); c.ellipse(x + s * .3, y + m * s * .06, s * .095 + g, s * .052 + g, m * .9, 0, 7); c.fill();      // the fin
      }
    }
  };
  /* --- each SP card's own look --- the frame is one drawing; the colours, the pattern in the oval's band and the charms on
     it come from the card. A charm draws in px with 0,0 in the middle, about `r` in reach; v: 0 the big one, 1 its small
     companion, 2 a tiny one (badge, open corner) */
  const nvLeaf = (c, r, ang, dist, len, fill, vein) => {
    c.save(); c.rotate(ang); c.translate(dist * r, 0); const l = len * r;
    c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(l * .2, -l * .42, l * .7, -l * .4, l, 0); c.bezierCurveTo(l * .7, l * .4, l * .2, l * .42, 0, 0); c.closePath();
    c.lineWidth = r * .09; c.strokeStyle = '#fff4ee'; c.stroke(); c.fillStyle = fill; c.fill();
    c.lineWidth = r * .03; c.strokeStyle = vein; c.beginPath(); c.moveTo(0, 0); c.lineTo(l * .9, 0);
    for (const q of [.25, .45, .65]) for (const m of [-1, 1]) { c.moveTo(l * q, 0); c.lineTo(l * (q + .17), m * l * .2); }
    c.stroke(); c.restore();
  };
  // the same shape n times round the middle, pointing along x
  const nvRound = (c, n, go, half = 0) => { for (let i = 0; i < n; i++) { c.save(); c.rotate((i + half) * 2 * Math.PI / n - Math.PI / 2); go(i); c.restore(); } };
  const nvDisc = (c, x, y, r, col) => { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = col; c.fill(); };
  const nvStar = (c, r) => {
    c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .44 : r * .84; c.lineTo(Math.cos(a) * q, Math.sin(a) * q); } c.closePath();
    c.lineJoin = 'round';
    for (const [w, col] of [[.5, '#fff1ea'], [.34, '#d9893f'], [.16, '#f6d774']]) { c.lineWidth = r * w; c.strokeStyle = col; c.stroke(); }
    c.fillStyle = '#f6d774'; c.fill();
  };
  // Uta: the smiling cloud under its rainbow, and the star
  const nvCloud = (c, r, v) => {
    if (v) return nvStar(c, r);
    const ink = '#4a5f5b';
    c.save(); c.translate(-r * .12, -r * .2);
    for (const [q, col] of [[.86, ink], [.81, '#eaa255'], [.63, '#f5dd8c'], [.45, '#a9c3c6'], [.27, '#fbe9e4']]) { c.beginPath(); c.arc(0, 0, r * q, Math.PI, 0); c.closePath(); c.fillStyle = col; c.fill(); }
    c.restore();
    const puffs = [[-.62, .12, .34], [-.3, -.16, .38], [.16, -.2, .4], [.58, .04, .36], [.5, .42, .32], [.08, .5, .36], [-.4, .46, .34]];
    for (const [g, col] of [[.1, '#fff1ea'], [.045, ink], [0, '#fffdfb']]) for (const [x, y, q] of puffs) nvDisc(c, x * r, y * r, (q + g) * r, col);
    c.fillRect(-r * .4, -r * .1, r * .8, r * .5);
    c.strokeStyle = ink; c.lineWidth = r * .045; c.lineCap = 'round';
    for (const x of [-.26, .24]) nvDisc(c, x * r, r * .04, r * .05, ink);
    c.beginPath(); c.arc(0, -r * .08, r * .42, .75, Math.PI - .75); c.stroke();
  };
  // Tashigi: cherry blossom, five notched petals with fine stamens
  const nvBlossom = (c, r, v) => {
    const [a, b] = [['#a883d6', '#7a4ab4'], ['#e88cc0', '#d65fa6'], ['#f2cf74', '#e3b24c']][v], pale = '#fbe6ea';
    const petal = () => { c.beginPath(); c.moveTo(r * .06, 0); c.bezierCurveTo(r * .2, -r * .42, r * .62, -r * .6, r * .95, -r * .2); c.lineTo(r * .84, 0); c.lineTo(r * .95, r * .2); c.bezierCurveTo(r * .62, r * .6, r * .2, r * .42, r * .06, 0); c.closePath(); };
    const g = c.createRadialGradient(0, 0, r * .1, 0, 0, r); g.addColorStop(0, b); g.addColorStop(1, a);
    c.lineJoin = 'round'; c.strokeStyle = pale;
    c.lineWidth = r * .17; nvRound(c, 5, () => { petal(); c.stroke(); });
    c.lineWidth = r * .035; c.fillStyle = g; nvRound(c, 5, () => { petal(); c.fill(); c.stroke(); });
    if (r < 11) return nvDisc(c, 0, 0, r * .16, '#fff3ee');
    c.lineWidth = r * .022;
    nvRound(c, 5, () => { for (const [t, l] of [[-.34, .46], [0, .6], [.34, .46]]) { const x = Math.cos(t) * r * l, y = Math.sin(t) * r * l; c.beginPath(); c.moveTo(x * .35, y * .35); c.lineTo(x, y); c.stroke(); nvDisc(c, x, y, r * .036, pale); } });
    nvDisc(c, 0, 0, r * .11, pale);
  };
  // Vivi: the tile flower of Alabasta, eight pointed petals over a ring of small ones
  const nvTile = (c, r) => {
    const aqua = '#4fb6cf', rose = '#ee7f97';
    const petal = () => { c.beginPath(); c.moveTo(r * .3, 0); c.lineTo(r * .48, -r * .27); c.quadraticCurveTo(r * .78, -r * .36, r * .98, 0); c.quadraticCurveTo(r * .78, r * .36, r * .48, r * .27); c.closePath(); };
    c.lineJoin = 'round';
    for (const [w, col] of [[.2, '#fdeef0'], [.1, aqua]]) nvRound(c, 8, () => { petal(); c.lineWidth = r * w; c.strokeStyle = col; c.stroke(); });
    nvRound(c, 8, () => {
      petal(); c.fillStyle = '#fffafa'; c.fill();
      c.beginPath(); c.moveTo(r * .92, 0); c.quadraticCurveTo(r * .78, -r * .26, r * .6, -r * .23); c.lineTo(r * .7, 0); c.lineTo(r * .6, r * .23); c.quadraticCurveTo(r * .78, r * .26, r * .92, 0); c.fillStyle = rose; c.fill();
    });
    nvDisc(c, 0, 0, r * .47, '#fffafa'); c.lineWidth = r * .04; c.strokeStyle = aqua; c.stroke();
    nvRound(c, 8, () => { c.beginPath(); c.ellipse(r * .31, 0, r * .13, r * .075, 0, 0, 7); c.fillStyle = aqua; c.fill(); }, .5);
    nvDisc(c, 0, 0, r * .15, '#f7d896'); c.strokeStyle = rose; c.stroke();
  };
  // Reiju: a butterfly in gold line over violet
  const nvFly = (c, r) => {
    const gold = '#f2c467', wing = [[.05, -.04], [.16, -.5, .62, -.98, .98, -.84], [1.06, -.5, .74, -.08, .05, .02]], tail = [[.05, .02], [.5, -.02, .86, .16, .74, .5], [.64, .86, .3, .72, .05, .12]];
    const path = w => { c.beginPath(); for (const s of w) { const q = s.map(n => n * r); s.length < 3 ? c.moveTo(...q) : c.bezierCurveTo(...q); } c.closePath(); };
    const both = go => { for (const m of [-1, 1]) { c.save(); c.scale(m, 1); go(); c.restore(); } };
    c.lineJoin = c.lineCap = 'round';
    for (const [w, col] of [[.2, '#fbdfe9'], [.1, gold]]) both(() => { for (const p of [tail, wing]) { path(p); c.lineWidth = r * w; c.strokeStyle = col; c.stroke(); } });
    both(() => {
      for (const p of [tail, wing]) { path(p); c.fillStyle = p === wing ? '#7d3aa6' : '#9a3fae'; c.fill(); }
      c.strokeStyle = c.fillStyle = gold; c.lineWidth = r * .035;
      for (const [x, y, u, v] of [[.84, -.78, .4, -.5], [.9, -.52, .5, -.34], [.72, -.26, .4, -.2], [.66, .2, .36, .04], [.64, .5, .36, .26], [.36, .62, .2, .34]]) { c.beginPath(); c.moveTo(r * .06, 0); c.quadraticCurveTo(u * r, v * r, x * r, y * r); c.stroke(); }
      for (const [x, y, q] of [[.84, -.66, .075], [.82, -.42, .06], [.62, -.66, .055], [.66, .36, .065], [.48, .6, .055]]) { c.beginPath(); c.ellipse(x * r, y * r, q * r, q * r * .72, Math.atan2(y, x), 0, 7); c.fill(); }
      c.lineWidth = r * .03; c.beginPath(); c.moveTo(r * .02, -r * .2); c.quadraticCurveTo(r * .06, -r * .56, r * .24, -r * .66); c.stroke(); nvDisc(c, r * .24, -r * .66, r * .035, gold);
    });
    c.beginPath(); c.ellipse(0, r * .06, r * .06, r * .3, 0, 0, 7); c.fillStyle = gold; c.fill();
  };
  // Koala: a round bubble, a window of light at its upper left
  const nvBubble = (c, r, v) => {
    const one = (x, y, q) => {
      c.save(); c.translate(x * r, y * r); q *= r;
      for (const [k, col] of [[1, '#f6c7d4'], [.95, '#c4ecf8'], [.72, '#49c0e2']]) nvDisc(c, 0, 0, q * k, col);
      const g = c.createLinearGradient(0, -q * .7, 0, q * .7); g.addColorStop(0, 'rgb(20 120 170 / .28)'); g.addColorStop(1, 'rgb(150 236 250 / .5)'); nvDisc(c, 0, 0, q * .72, g);
      nvDisc(c, -q * .36, -q * .38, q * .27, 'rgb(240 252 255 / .86)');
      c.restore();
    };
    if (v === 2) return one(0, 0, .92);
    one(0, 0, .86); if (!v) { one(.78, .7, .3); one(-.86, -.72, .16); }
  };
  // Perona: a full white rose drawn in pink line
  const nvRose = (c, r) => {
    const ring = (n, q, w, half, a, b) => nvRound(c, n, () => {
      const g = c.createLinearGradient(r * q * .3, 0, r * (q + w), 0); g.addColorStop(0, b); g.addColorStop(1, a);
      c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(r * q * .5, -r * w * 1.5, r * (q + w * .7), -r * w * 1.45, r * (q + w), -r * w * .25); c.quadraticCurveTo(r * (q + w * 1.06), 0, r * (q + w * .94), r * w * .3); c.bezierCurveTo(r * (q + w * .6), r * w * 1.5, r * q * .5, r * w * 1.4, 0, 0); c.closePath();
      c.fillStyle = g; c.fill(); c.lineWidth = Math.max(.6, r * .028); c.strokeStyle = '#eeb6c6'; c.stroke();
    }, half);
    nvDisc(c, 0, 0, r * .9, '#f7cfdc');
    ring(6, .56, .42, 0, '#ffffff', '#e9dfe8'); ring(5, .36, .36, .5, '#fffdfd', '#eadbe4'); ring(4, .18, .3, .2, '#ffffff', '#ecd5de');
    nvDisc(c, 0, 0, r * .26, '#fbeef2');
    c.strokeStyle = '#e58fab'; c.lineCap = 'round'; c.lineWidth = Math.max(.6, r * .032);
    c.beginPath(); for (let i = 0; i <= 60; i++) { const s = i / 60, a = s * 12, q = r * (.03 + .24 * s); c.lineTo(Math.cos(a) * q, Math.sin(a) * q * .9); } c.stroke();
  };
  // Nami: a slice of orange with its leaf
  const nvOrange = (c, r, v) => {
    if (!v) nvLeaf(c, r, .62, .62, .78, '#2f8f6a', '#bfe3c4');
    const q = r * .92, n = v === 2 ? 8 : 12, g = c.createRadialGradient(0, 0, q * .1, 0, 0, q * .84); g.addColorStop(0, '#f9b545'); g.addColorStop(1, '#f2992a');
    for (const [k, col] of [[1.06, '#fff4e6'], [1, '#ea9136'], [.89, '#fffaf0']]) nvDisc(c, 0, 0, q * k, col);
    nvRound(c, n, () => {
      const h = Math.PI / n * .84, x = Math.cos(h) * q * .76, y = Math.sin(h) * q * .76;
      c.beginPath(); c.moveTo(q * .1, 0); c.lineTo(x, -y); c.quadraticCurveTo(q * .86, 0, x, y); c.closePath(); c.fillStyle = g; c.fill();
      if (r > 18) { c.strokeStyle = 'rgb(255 222 140 / .75)'; c.lineWidth = q * .018; c.beginPath(); for (const [a, b, d] of [[.34, .5, -.03], [.5, .68, .05], [.56, .72, -.07]]) { c.moveTo(q * a, q * d * .7); c.lineTo(q * b, q * d); } c.stroke(); }
    });
  };
  // Robin: hibiscus, five ruffled petals, a pale star in the throat and a long stamen
  const nvHibiscus = (c, r, v) => {
    const [a, b] = v === 1 ? ['#f7a3c0', '#ee6f9f'] : ['#fbb28c', '#f2825f'], pale = '#fff6ea';
    if (!v) { nvLeaf(c, r, 2.5, .5, .92, '#3fa35a', '#c9ecb4'); nvLeaf(c, r, -2.7, .55, .88, '#56b765', '#d5f0bd'); }
    const petal = () => { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(r * .2, -r * .5, r * .55, -r * .66, r * .82, -r * .44); c.quadraticCurveTo(r * .88, -r * .3, r * .97, -r * .22); c.quadraticCurveTo(r * .92, -r * .06, r, r * .06); c.quadraticCurveTo(r * .9, r * .18, r * .9, r * .32); c.bezierCurveTo(r * .68, r * .62, r * .26, r * .44, 0, 0); c.closePath(); };
    const g = c.createRadialGradient(0, 0, r * .12, 0, 0, r); g.addColorStop(0, b); g.addColorStop(.55, a); g.addColorStop(1, a);
    c.lineJoin = c.lineCap = 'round'; c.strokeStyle = '#fff3ea';
    c.lineWidth = r * .13; nvRound(c, 5, () => { petal(); c.stroke(); });
    c.lineWidth = r * .028; c.fillStyle = g; nvRound(c, 5, () => { petal(); c.fill(); c.stroke(); });
    c.fillStyle = pale; nvRound(c, 5, () => { for (const [t, l] of [[-.3, .42], [0, .6], [.3, .42]]) { c.save(); c.rotate(t); c.beginPath(); c.moveTo(0, -r * .045); c.lineTo(r * l, 0); c.lineTo(0, r * .045); c.fill(); c.restore(); } });
    if (r < 11) return;
    c.save(); c.rotate(-1.1); c.strokeStyle = pale; c.lineWidth = r * .06; c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(r * .3, -r * .06, r * .62, r * .04); c.stroke();
    for (const [x, y] of [[.48, -.07], [.52, .09], [.6, -.06], [.64, .11], [.7, .02]]) nvDisc(c, x * r, y * r, r * .042, '#f6cf5a');
    c.restore();
  };

  // the band's patterns: one repeat, `p` long and centred on 0,0 with x along the band; `s` is the band's width
  const nvWave = (p, amp, ph, w) => Array.from({ length: 33 }, (_, i) => { const x = i / 32 * 1.08 - .54; return [x * p, Math.sin(x * Math.PI * 2 + ph) * amp, w]; });
  const nvZig = (line, edge) => (c, s, p) => {
    const y = s * .25; c.lineJoin = 'miter'; c.lineCap = 'butt';
    for (const [w, col] of [[.2, edge], [.115, line]]) { c.lineWidth = s * w; c.strokeStyle = col; c.beginPath(); c.moveTo(-p * .55, -y * .8); c.lineTo(-p * .5, -y); c.lineTo(0, y); c.lineTo(p * .5, -y); c.lineTo(p * .55, -y * .8); c.stroke(); }
    c.fillStyle = line; for (const [x, m] of [[0, -1], [-p / 2, 1], [p / 2, 1]]) { c.beginPath(); c.moveTo(x - p * .14, m * s * .43); c.lineTo(x + p * .14, m * s * .43); c.lineTo(x, m * s * .2); c.fill(); }
  };
  const nvMesh = (line, gem) => (c, s, p) => {
    const at = [[0, -.21 * s], [0, .21 * s], [-p / 2, 0], [p / 2, 0]], dia = (x, y, q, col) => { c.beginPath(); c.moveTo(x - q, y); c.lineTo(x, y - q); c.lineTo(x + q, y); c.lineTo(x, y + q); c.fillStyle = col; c.fill(); };
    c.lineWidth = s * .06; c.strokeStyle = line;
    for (const [x, y] of at) { c.beginPath(); c.arc(x, y, s * .19, 0, 7); c.stroke(); }
    for (const [x, y] of at) dia(x, y, s * .085, gem);
    for (const x of [-p / 2, p / 2]) for (const y of [-.36, .36]) dia(x, y * s, s * .07, line);
  };
  const nvCross = (line, seed) => (c, s, p) => {
    const leaf = (x0, y0, x1, y1) => { const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, nx = -(y1 - y0) * .3, ny = (x1 - x0) * .3; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx + nx, my + ny, x1, y1); c.quadraticCurveTo(mx - nx, my - ny, x0, y0); c.fill(); };
    c.fillStyle = line; for (const a of [-1, 1]) for (const b of [-1, 1]) leaf(a * p * .05, b * s * .04, a * p * .48, b * s * .42);
    for (const x of [-p / 2, p / 2]) nvDisc(c, x, 0, s * .07, seed);
    for (const y of [-.33, .33]) nvDisc(c, 0, y * s, s * .055, seed);
  };
  const nvSprig = (line, seed) => (c, s, p) => {
    c.fillStyle = line; nvRibbon(c, nvWave(p, s * .2, 0, s * .06));
    for (const m of [-1, 1]) {
      const x = m * p * .25, y = m * s * .2;            // a curl turning back into each bend, a leaf on the other side
      nvRibbon(c, nvCurl(x - p * .14, y * .72, m * -.5, s * .95, m * -6.6, s * .075, 1.3));
      c.beginPath(); c.ellipse(x + p * .1, y + m * s * .12, s * .13, s * .05, m * .7, 0, 7); c.fill();
    }
    for (const m of [-1, 1]) nvDisc(c, m * p * .25 - p * .02, -m * s * .28, s * .055, seed);
  };
  const nvTwist = (body, edge, shade) => (c, s, p) => {       // a flat ribbon turning over on itself, a bead where it crosses
    for (const [g, col] of [[s * .045, edge], [0, body]]) { c.fillStyle = col; for (const h of [0, Math.PI]) nvRibbon(c, nvWave(p, s * .27, h, 0).map(q => [q[0], q[1], s * .07 + Math.abs(q[1]) * .55]), g); }
    c.fillStyle = shade; for (const h of [0, Math.PI]) nvRibbon(c, nvWave(p, s * .27, h, s * .035));
    for (const x of [0, -p / 2, p / 2]) for (const [q, col] of [[.15, edge], [.11, body], [.045, shade]]) nvDisc(c, x, 0, s * q, col);
  };
  const nvBraid = (line, thin) => (c, s, p) => {
    for (const [amp, w, col] of [[.16, .035, thin], [.36, .035, thin], [.27, .085, line]]) { c.fillStyle = col; for (const h of [0, Math.PI]) nvRibbon(c, nvWave(p, s * amp, h, s * w)); }
    for (const x of [-p / 4, p / 4]) { c.beginPath(); c.ellipse(x, 0, s * .085, s * .05, 0, 0, 7); c.fill(); }
  };
  // a gem's six faces, its edges and its table from one hue
  const nvCut = (h, s, l) => ({ tone: [8, 0, -7, -3, 11, 20].map(d => `hsl(${h} ${s}% ${l + d}%)`), line: `hsl(${h} ${s}% ${l - 14}%)`, mid: `hsl(${h} ${s}% ${Math.min(86, l + 27)}%)` });
  const NV_SUN = { white: '#fffdf6', vine: '#f08f9d', petal: '#f7e67c', rim: '#f3b0ae', disc: '#f9ec9c', fill: 'rgb(248 226 100 / .56)', tint: ['rgb(250 222 96 / .48)', 'rgb(252 234 150 / .42)', 'rgb(248 206 84 / .48)'], gem: nvCut(56, 58, 52) };
  /* main, white, thin: the frame's lines, and `edge` their light rim · vine · petal, seed, rim: the badges · disc: behind a
     badge's charm · fill: the corners · tint: three stops across the oval · band: ground of the pattern · unit: the pattern,
     `rep` its repeat in band widths · side: the pair of charms sits at the upper left (1) or right (-1), the third opposite */
  const NOUV = { eb03: {
    'EB03-026 P2': { main: NV.violet, edge: NV.blush, white: NV.white, thin: NV.crimson, vine: NV.pink, petal: '#e9f4f8', seed: NV.aqua, rim: NV.pink, disc: NV.aqua,
      fill: 'rgb(132 206 214 / .34)', tint: ['rgb(104 196 214 / .5)', 'rgb(128 206 208 / .42)', 'rgb(122 190 224 / .5)'], band: 'rgb(255 255 255 / .34)',
      gem: { tone: ['#2fb0c6', '#1b95b4', '#1580a3', '#1a8fae', '#37b3c6', '#5cc6d2'], line: '#0f6f92', mid: '#7bd3db' },
      unit: nvScroll, rep: 1.2, charm: (c, r, v, open) => nvHeart(c, r, v === 1 || open ? NV.lilac : NV.rose), side: 1 },
    'EB03-003 P2': { main: '#efcf5e', edge: '#e8798f', white: '#fffaf4', thin: '#c4304f', vine: '#fff0d8', petal: '#f1718d', seed: '#ffe9b8', rim: '#e8798f', disc: '#f58aa0',
      fill: 'rgb(240 96 128 / .62)', tint: ['rgb(255 150 160 / .5)', 'rgb(255 186 180 / .42)', 'rgb(250 140 160 / .5)'], band: 'rgb(238 84 112 / .62)',
      gem: nvCut(343, 68, 46), unit: nvZig('#fdeeb0', '#d94a68'), rep: .8, charm: nvCloud, side: 1 },
    'EB03-018 P2': { main: '#7c3fa6', edge: '#f5d9d6', white: '#fffdf8', thin: '#d8b04e', vine: '#fbe6cf', petal: '#25ab8b', seed: '#f6dfae', rim: '#f0cfc8', disc: '#25ab8b',
      fill: 'rgb(22 160 130 / .64)', tint: ['rgb(60 188 156 / .46)', 'rgb(120 210 180 / .38)', 'rgb(50 176 150 / .46)'], band: 'rgb(253 243 214 / .78)',
      gem: nvCut(160, 62, 38), unit: nvMesh('#8a4fb4', '#25a888'), rep: .62, charm: nvBlossom, side: -1 },
    'EB03-024 P2': { main: '#2a9cc6', edge: '#f8d3d6', white: '#ffffff', thin: '#eeb26a', vine: '#f5a9b6', petal: '#b7dcea', seed: '#ffffff', rim: '#f2b3bf', disc: '#8fcfe2',
      fill: 'rgb(140 200 222 / .5)', tint: ['rgb(96 196 220 / .46)', 'rgb(150 216 230 / .4)', 'rgb(110 190 220 / .46)'], band: 'rgb(98 190 216 / .6)',
      gem: nvCut(193, 72, 42), unit: nvCross('#ffe3bd', '#fff4e2'), rep: .86, charm: nvTile, side: 1 },
    'EB03-031 P2': { main: '#cc2ea2', edge: '#f8cfe0', white: '#fffafc', thin: '#efb25f', vine: '#fbd9dc', petal: '#8f49b6', seed: '#f6c9dc', rim: '#f3b9d3', disc: '#d9b3e6',
      fill: 'rgb(134 64 172 / .66)', tint: ['rgb(160 104 206 / .46)', 'rgb(196 150 222 / .38)', 'rgb(140 90 200 / .46)'], band: 'rgb(98 52 156 / .7)',
      gem: nvCut(292, 38, 44), unit: nvSprig('#f6cf86', '#f7b6cf'), rep: 1.7, charm: nvFly, side: -1 },
    'EB03-042 P2': { main: '#42bede', edge: '#f6c9d3', white: '#ffffff', thin: '#f0a3b6', vine: '#f8cdd2', petal: '#211f33', seed: '#8bdcf0', rim: '#f2b7c5', disc: '#2c2c48',
      fill: 'rgb(26 24 42 / .82)', tint: ['rgb(60 92 128 / .42)', 'rgb(104 164 190 / .34)', 'rgb(50 74 118 / .42)'], band: 'rgb(24 24 42 / .8)',
      gem: nvCut(232, 30, 28), unit: nvTwist('#6fcde6', '#f6ccd6', '#e9fafe'), rep: 1.5, charm: nvBubble, side: 1 },
    'EB03-045 P2': { main: '#e03a92', edge: '#f9cbdf', white: '#fffafc', thin: '#f187b4', vine: '#fbcdd9', petal: '#26202f', seed: '#f59cc4', rim: '#f5a9ca', disc: '#c93a80',
      fill: 'rgb(30 22 36 / .82)', tint: ['rgb(176 72 124 / .4)', 'rgb(226 146 184 / .34)', 'rgb(120 56 108 / .42)'], band: 'rgb(72 18 50 / .8)',
      gem: nvCut(232, 30, 28), unit: nvBraid('#f596bf', '#c95a8e'), rep: 1.25, charm: nvRose, side: -1 },
    'EB03-053 P2': { ...NV_SUN, main: '#1f9c7b', edge: '#f9d2c8', thin: '#ec8f30', seed: '#f3a24a', band: 'rgb(240 146 48 / .74)', unit: nvZig('#fff0a8', '#e47f22'), rep: .7, charm: nvOrange, side: -1 },
    'EB03-055 P2': { ...NV_SUN, main: '#3d62b4', edge: '#f9d0c8', thin: '#ee9a48', seed: '#8fb4e6', band: 'rgb(44 168 168 / .66)', unit: nvTwist('#fbd45a', '#f29a4e', '#fff6cf'), rep: 1.5, charm: nvHibiscus, side: 1 },
  } };
  const nouvLook = (code, set) => set ? (NOUV[set] || {})[code] : Object.values(NOUV).map(m => m[code]).find(Boolean);
  function nouvFor(peek, card, code, set, delay) {
    nouvStop();
    const P = nouvLook(code, set || '');
    if (!P || !card) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), shut = peek.querySelector('.peek-close, .cp-close');
    const o = nouv = { t: 0, rt: 0, raf: 0, el: null, off: null };
    const build = still => {
      const layer = document.createElement('div');
      layer.className = 'fx-nouv' + (still ? ' is-still' : ''); layer.setAttribute('aria-hidden', 'true');
      const c = restBox(fig, peek), f = info && restBox(info, peek), W = peek.clientWidth, VH = peek.clientHeight, H = Math.max(VH, peek.scrollHeight);
      const dpr = Math.min(devicePixelRatio || 1, 2), under = !!f && f.l < c.r, u = under ? .64 : Math.min(1.15, Math.max(.85, (c.b - c.t) / 587));
      layer.style.height = `${H}px`;
      const sheet = cls => { const v = document.createElement('canvas'); v.className = cls; v.width = Math.round(W * dpr); v.height = Math.round(H * dpr); layer.append(v); const x = v.getContext('2d'); x.scale(dpr, dpr); x.lineCap = x.lineJoin = 'round'; return x; };
      const wash = sheet('fx-nouv-wash'), low = sheet('fx-nouv-line'), top = sheet('fx-nouv-line'), band = sheet('fx-nouv-line');

      // the oval: as wide as the gap beside the card allows, as tall as it takes to clear the card's corners
      const cx = (c.l + c.r) / 2, cy = (c.t + c.b) / 2, hw = (c.r - c.l) / 2, hh = (c.b - c.t) / 2;
      const gap = under ? W / 2 - hw - 5 : Math.min((f ? f.l : W) - c.r - 16, c.l - 8, hw * .5);
      const rx = hw + Math.max(24, gap), ry = under ? Math.min(f.t - 12 - cy, cy - 12) : Math.max(hh + 46 * u, Math.min(hh / Math.sqrt(1 - (hw / rx) ** 2) * 1.01, cy - 34, rx * 1.55));
      const oval = d => { const n = 360, a0 = -2.24; return Array.from({ length: n + 1 }, (_, i) => { const a = a0 + i / n * Math.PI * 2; return [cx + Math.cos(a) * (rx - d), cy + Math.sin(a) * (ry - d), 0]; }); };
      const lines = [];            // { pts, w, col, edge, e: edge width, at, for } with at / for in ms
      const line = (pts, w, col, edge, e, at, dur) => { let l = 0; const len = pts.map((p, i) => l += i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0); lines.push({ pts: pts.map(p => [p[0], p[1], p[2] || w]), len, w, col, edge, e, at, dur, i: 0, flat: !pts[0][2] }); };
      line(oval(2 * u), 3.2 * u, P.main, P.edge, 1.5 * u, 0, 2100);
      line(oval(7.5 * u), 2.2 * u, P.white, 0, 0, 140, 2100);
      line(oval(12 * u), 1.5 * u, P.thin, P.edge, 1.1 * u, 260, 2100);
      line(oval(33 * u), 1.5 * u, P.thin, P.edge, 1.1 * u, 360, 2100);
      line(oval(37.5 * u), 2.4 * u, P.white, 0, 0, 460, 2100);
      line(oval(42 * u), 2.6 * u, P.main, P.edge, 1.3 * u, 560, 2100);

      // the corners: a right angle and a hollow long side, vines inside, the outer line running on along the edge
      const m = under ? 9 : 20, S = under ? 92 : Math.min(205, Math.max(160, VH * .23)), k = under ? .62 : 1;
      const sb = shut && restBox(shut, peek), mx = sb ? W - (sb.l + sb.r) / 2 : m + 42, my = sb ? (sb.t + sb.b) / 2 : m + 34, medR = under ? 24 : 34;
      const spand = [], pieces = [];
      const corner = (sx, sy, at, run, medal, core) => {
        const X = v => sx > 0 ? v : W - v, Y = v => sy > 0 ? v : H - v, lx = S * 1.32, ly = S, map = pts => pts.map(p => [X(p[0]), Y(p[1]), p[2]]);
        const seg = (a, b, n = 60) => Array.from({ length: n + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, 0]);
        const hyp = d => Array.from({ length: 81 }, (_, i) => { const t = i / 80, v = 1 - t, A = [m + lx - d * 3.2, m + d], B = [m + d, m + ly - d * 2.6], q = [m + lx * .36 + d * .2, m + ly * .36 + d * .2]; return [v * v * A[0] + 2 * v * t * q[0] + t * t * B[0], v * v * A[1] + 2 * v * t * q[1] + t * t * B[1], 0]; });
        for (const [d, w, col, edge, e, dt] of [[0, 2.8 * k, P.main, P.edge, 1.4 * k, 0], [5.5 * k, 1.7 * k, P.white, 0, 0, 160]]) {
          line(map(seg([m + d, m + d], [m + lx - d * 3.2, m + d])), w, col, edge, e, at + dt, 900);
          line(map(seg([m + d, m + d], [m + d, m + ly - d * 2.6])), w, col, edge, e, at + dt, 900);
          line(map(hyp(d)), w, col, edge, e, at + dt + 520, 1100);
        }
        // the rim line runs on along the top or bottom edge and thins away
        if (run) line(map(seg([m + lx, m], [m + lx + run, m], 90).map((p, i) => [p[0], p[1], 2.6 * k * (1 - i / 90) + .15])), 0, P.main, P.edge, .9 * k, at + 780, 1500);
        spand.push(() => { wash.beginPath(); map([[m, m], [m + lx, m], ...hyp(0), [m, m + ly]]).forEach((p, i) => i ? wash.lineTo(p[0], p[1]) : wash.moveTo(p[0], p[1])); wash.closePath(); });
        // vines: one along each leg, throwing off curls; every curl is shrunk until it lies clear of the lines, the badge and
        // the curls before it, so nothing crosses
        const hy = hyp(0), edgeAtX = x => { for (let i = 1; i < hy.length; i++) if (hy[i][0] <= x) { const a = hy[i - 1], b = hy[i], q = (x - a[0]) / ((b[0] - a[0]) || 1); return a[1] + (b[1] - a[1]) * q; } return m + ly; };
        const badge = medal ? [mx, my, medR * 1.16] : [m, m, 4], taken = [], pad = 5.5 * k;
        const clear = (pts, from) => pts.every(([x, y], i) => x > m + pad + 5 * k && y > m + pad + 5 * k && y < edgeAtX(x) - pad - 4 * k && x < m + lx &&
          (i < from || (Math.hypot(x - badge[0], y - badge[1]) > badge[2] + 3 * k && taken.every(q => Math.hypot(q[0] - x, q[1] - y) > pad))));
        const ball = (p, when) => pieces.push({ dot: map([p])[0], r: 2 * k, at: when });
        // both vines spring from one root: the badge's inner side, or the middle of an open corner
        const dg = Math.hypot(lx, ly), root = medal ? [badge[0] + ly / dg * medR * 1.02, badge[1] + lx / dg * medR * 1.02] : [m + lx * .25, m + ly * .31];
        const vine = flip => {
          const F = p => flip ? [p[1], p[0], p[2]] : p, L = flip ? ly : lx;
          const wide = flip ? y => { let x = m; while (x < m + lx && edgeAtX(x) > y) x += 1; return x; } : edgeAtX;
          const R0 = flip ? [root[1], root[0]] : root, along0 = R0[0], along1 = m + L * .8, stem = [];
          for (let i = 0; i <= 70; i++) { const q = i / 70, v = along0 + (along1 - along0) * q, h = wide(v) - m; const b = Math.min(1, q / .34), z = b * b * (3 - 2 * b); stem.push([v, R0[1] * (1 - z) + (m + 5 * k + h * (.46 + .15 * Math.sin(q * Math.PI * 2.6 + .5))) * z, (3.2 - 1.9 * q) * k]); }
          // on a phone the badge covers the long side: the stem starts where it comes back inside the corner
          let i0 = 0; while (i0 < 60 && stem.slice(i0, i0 + 12).some(p => { const q = F(p); return q[1] > edgeAtX(q[0]) - 3.5 * k; })) i0++;
          line(map(stem.slice(i0).map(F)), 0, P.vine, 0, 0, at + 620, 1150);
          const own = stem.map(F); let side = medal ? 1 : -1;
          (medal ? [.24, .42, .6, .78, 1] : [.08, .26, .44, .6, .78, 1]).forEach((q, j) => {
            const i = Math.round(q * 70), p = stem[i], b = stem[Math.max(0, i - 2)], e = stem[Math.min(70, i + 2)], ang = Math.atan2(e[1] - b[1], e[0] - b[0]);
            let best = null;
            for (const d of [side, -side]) for (let len = (wide(p[0]) - m) * 1.9; len > 15 * k; len *= .9) {
              const pts = nvCurl(p[0], p[1], ang + d * (q === 1 ? 0 : .35), len, d * 8.2, (2.6 - q) * k, 1.45).map(F), from = Math.ceil(pts.length * .2);
              if (clear(pts, from) && pts.slice(from).every(z => own.every(w => Math.hypot(w[0] - z[0], w[1] - z[1]) > 3.6 * k))) { if (!best || len > best.len * 1.25) best = { pts, len, d }; break; }
            }
            if (!best) return;
            side = -best.d; taken.push(...best.pts.slice(Math.ceil(best.pts.length * .2)));
            line(map(best.pts), 0, P.vine, 0, 0, at + 780 + j * 130, 800);
            ball(best.pts[best.pts.length - 1], at + 1540 + j * 130);
          });
          taken.push(...own);
        };
        vine(false); vine(true);
        // in an open corner a small charm sits where the two vines part
        if (!medal) pieces.push({ el: nvPiece('fx-nouv-heart', 42 * k, dpr, x => P.charm(x, 15 * k, 2, true)), x: X(root[0]), y: Y(root[1]), at: at + 900, rot: -sx * sy * 52 * (sy < 0 ? 1 : -1), size: 42 * k });
        if (medal) pieces.push({ el: nvPiece('fx-nouv-medal', medR * 2.5, dpr, x => nvMedal(x, medR, P, core)), x: X(mx), y: Y(my), at: at + 260, size: medR * 2.5 });
      };
      const charmCore = (x, r) => { nvDisc(x, 0, 0, r, P.disc); x.translate(0, r * .04); P.charm(x, r * .62, 2); };
      const gemCore = (x, r) => { nvDisc(x, 0, 0, r, P.edge); nvGem(x, r, P.gem); };
      const run = under ? 0 : W * .09;
      corner(1, 1, 500, run, true, charmCore); corner(-1, 1, 620, run, !!sb, null);
      if (!under) { corner(1, -1, 740, run, true, gemCore); corner(-1, -1, 860, run, false, null); }

      // the charms sit on the oval about where the card has them: a pair at one shoulder, one at the opposite foot
      const hr = under ? 25 : 50 * u, sd = P.side, on = a => [cx + sd * Math.cos(a) * (rx - 21 * u), cy + Math.sin(a) * (ry - 21 * u)];
      const charm = (x, y, r, rot, v, at) => pieces.push({ el: nvPiece('fx-nouv-heart', r * 3.2, dpr, c => P.charm(c, r, v)), x, y, at, rot, size: r * 3.2 });
      const h1 = on(under ? -2.0 : -2.22), h2 = on(under ? 1.14 : 1.06);
      charm(h1[0], h1[1], hr, sd * -14, 0, 1500); charm(h1[0] - sd * hr * 1.02, h1[1] + hr * .86, hr * .56, sd * -24, 1, 1700); charm(h2[0], h2[1], hr * .86, sd * 12, 0, 1850);
      for (const p of pieces) if (p.el) { p.el.style.cssText += `;left:${(p.x - p.size / 2).toFixed(1)}px;top:${(p.y - p.size / 2).toFixed(1)}px;--r:${p.rot || 0}deg;--at:${p.at}ms`; layer.append(p.el); }

      // colour behind the lines: the card's own, thin as a glaze
      const g = wash.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
      P.tint.forEach((col, i) => g.addColorStop(i / 2, col));
      wash.fillStyle = g; wash.beginPath(); wash.ellipse(cx, cy, rx - 2 * u, ry - 2 * u, 0, 0, 7); wash.fill();
      wash.fillStyle = P.band; wash.beginPath(); wash.ellipse(cx, cy, rx - 12 * u, ry - 12 * u, 0, 0, 7); wash.ellipse(cx, cy, rx - 33 * u, ry - 33 * u, 0, 0, 7); wash.fill('evenodd');
      wash.fillStyle = P.fill; for (const s of spand) { s(); wash.fill(); }

      // the band's pattern: evenly spaced by length along the oval, drawn from one small picture
      const mid = oval(22.5 * u), cum = [0]; for (let i = 1; i < mid.length; i++) cum.push(cum[i - 1] + Math.hypot(mid[i][0] - mid[i - 1][0], mid[i][1] - mid[i - 1][1]));
      const total = cum[cum.length - 1], ss = 19 * u, count = Math.round(total / (ss * P.rep)), step = total / count, uw = Math.max(ss * 1.6, step * 1.25);
      const unit = nvPiece('', uw, Math.max(2, dpr), x => P.unit(x, ss, step));
      const spot = d => { d = (d % total + total) % total; let a = 0, b = cum.length - 1; while (b - a > 1) { const q = a + b >> 1; cum[q] <= d ? a = q : b = q; } const f = (d - cum[a]) / (cum[b] - cum[a]); return [mid[a][0] + (mid[b][0] - mid[a][0]) * f, mid[a][1] + (mid[b][1] - mid[a][1]) * f, Math.atan2(mid[b][1] - mid[a][1], mid[b][0] - mid[a][0])]; };
      const bx = [cx - rx - 4, cy - ry - 4, rx * 2 + 8, ry * 2 + 8];
      const scrolls = (ms, shift) => {
        band.clearRect(...bx);
        for (let i = 0; i < count; i++) {
          const q = Math.min(1, Math.max(0, (ms - 420 - i / count * 2000) / 520)); if (!q) continue;
          const [x, y, a] = spot(i * step + shift), z = 1 - Math.pow(1 - q, 3);
          // hidden behind the card: skip
          if (x > c.l + uw && x < c.r - uw && y > c.t + uw && y < c.b - uw) continue;
          band.save(); band.globalAlpha = z; band.translate(x, y); band.rotate(a); band.scale(.5 + .5 * z, .5 + .5 * z); band.drawImage(unit, -uw / 2, -uw / 2, uw, uw); band.restore();
        }
      };
      const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      const ink = (l, i0, i1) => {
        const part = l.pts.slice(Math.max(0, i0 - 1), i1 + 1); if (part.length < 2) return;
        for (const [x, col, gr] of [[low, l.edge, l.e], [top, l.col, 0]]) {
          if (!col) continue;
          if (l.flat) { x.strokeStyle = col; x.lineWidth = l.w + gr * 2; x.beginPath(); part.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); }
          else { x.fillStyle = col; nvRibbon(x, part, gr); }
        }
      };
      const dots = pieces.filter(p => p.dot), END = 4200;
      // the finished drawing once more in whole strokes: no seams where one frame's ink met the next
      const finish = () => { for (const x of [low, top]) x.clearRect(0, 0, W, H); for (const l of lines) ink(l, 1, l.pts.length - 1); for (const d of dots) d.done = false; draw(1e6); };
      const draw = ms => {
        for (const l of lines) {
          if (ms < l.at || l.i >= l.pts.length - 1) continue;
          const want = ease(Math.min(1, (ms - l.at) / l.dur)) * l.len[l.len.length - 1]; let n = l.i; while (n < l.pts.length - 1 && l.len[n + 1] <= want + .01) n++;
          if (n > l.i) { ink(l, l.i, n); l.i = n; }
        }
        for (const d of dots) if (!d.done && ms >= d.at) { d.done = true; top.fillStyle = P.vine; top.beginPath(); top.arc(d.dot[0], d.dot[1], d.r, 0, 7); top.fill(); }
      };
      return { layer, draw, finish, scrolls, END, pace: 5 * u };
    };
    const show = still => {
      if (o.el) o.el.remove();
      cancelAnimationFrame(o.raf);
      const b = build(still); o.el = b.layer; peek.appendChild(b.layer);
      if (still) { b.draw(1e6); b.finish(); b.scrolls(1e6, 0); }
      requestAnimationFrame(() => requestAnimationFrame(() => b.layer.classList.add('is-on')));
      if (reduce) return;
      // once drawn, the scrolls creep on round the oval, redrawn thirty times a second
      const t0 = performance.now() - (still ? b.END : 0); let last = 0;
      const tick = now => {
        if (nouv !== o) return;
        o.raf = requestAnimationFrame(tick);
        const ms = now - t0;
        if (ms < b.END) b.draw(ms); else if (!b.full) { b.full = true; b.draw(1e6); b.finish(); }
        if (ms < b.END || now - last > 32) { last = now; b.scrolls(ms, ms / 1000 * b.pace); }
      };
      o.raf = requestAnimationFrame(tick);
    };
    o.t = setTimeout(() => {
      if (nouv !== o || peek.hidden) return;
      show(reduce);
      const fit = () => { clearTimeout(o.rt); o.rt = setTimeout(() => { if (nouv === o) show(true); }, 160); };
      let w = peek.clientWidth, h = peek.clientHeight;      // a phone's address bar sliding away is not a resize
      const on = () => { const W = peek.clientWidth, H = peek.clientHeight; if (W === w && Math.abs(H - h) < 120) return; w = W; h = H; fit(); };
      addEventListener('resize', on); o.off = () => removeEventListener('resize', on);
    }, delay);
  }

  /* --- Poncho Pikachu shapes: the shapes from the card's own background pop into the detail view's background. The
     plump yellow stars of 207/208 XY-P (the Mega Charizard X and Y ponchos) and the pale yellow rings of 230/231 XY-P
     (the Rayquaza and shiny Rayquaza ponchos). One at a time, every fraction of a second, a star
     appears at a random clear spot (not over the card or the facts) and at a random angle: it pops up a touch past full
     size with a quick white glint, holds and turns a few degrees, then shrinks away. It keeps going while the detail is
     open. One fixed layer under the detail's stage. Reduced motion: a few still stars.
     Nami EB05-055 P3 scatters the hearts of her card the same way, but they move like slime (heartMoves). */
  // set id -> card code -> which shape it scatters
  const STAR_CARDS = { promo: { '207/XY-P 일본판': 'star', '208/XY-P 일본판': 'star', '230/XY-P 일본판': 'ring', '231/XY-P 일본판': 'ring' }, eb05: { 'EB05-055 P3': 'heart' } };
  const starKind = (code, set) => set ? (STAR_CARDS[set] || {})[code] : Object.values(STAR_CARDS).map(m => m[code]).find(Boolean);
  // a five-point star with round joins (the stroke in the same yellow plumps its points like the card's)
  const STAR_SVG = '<svg viewBox="-12 -12 24 24"><path d="M0.0 -10.4 2.9 -4.0 9.9 -3.2 4.7 1.5 6.1 8.4 0.0 4.9 -6.1 8.4 -4.7 1.5 -9.9 -3.2 -2.9 -4.0Z"/></svg>';
  // the hearts printed on EB05-055 P3: [look, how often, smallest and largest size in px]. Most wear a thin pink outline,
  // the magenta ones are always tiny, `soft` is the big blurred one at the back, `cost` the yellow one under the cost
  const HEARTS = [['sky', 3, 30, 74], ['navy', 2.4, 20, 46], ['teal', 2, 18, 38], ['rose', 2, 28, 66], ['coral', 3, 24, 58], ['peach', 2, 24, 54],
    ['magenta', 3.4, 11, 19], ['line', 2, 24, 56], ['cost', 1.5, 30, 62], ['soft', 1.6, 90, 160]];
  const HEART_FILL = { sky: ['#b9aede', '#a3c9e6'], navy: ['#6f78ad', '#5b86ad'], teal: ['#86a6cf', '#5fb0c4'], rose: ['#e3bfc6', '#d8cdbf'],
    coral: ['#ff9a72', '#f2608f'], peach: ['#ffb07c', '#f58a98'], cost: ['#f7ee62', '#efdf3c'], soft: ['#ffa793', '#f5819a'] };
  const HEART_D = 'M0 10.4C-1.2 8.3-10.7 2.7-10.7-4.1C-10.7-7.9-8-10-5.2-10C-2.8-10-.8-8.6 0-6.2C.8-8.6 2.8-10 5.2-10C8-10 10.7-7.9 10.7-4.1C10.7 2.7 1.2 8.3 0 10.4Z';
  const HEART_DEFS = `<svg class="fx-heart-defs" width="0" height="0">${Object.entries(HEART_FILL).map(([k, [a, b]]) =>
    `<linearGradient id="fxh-${k}" x1=".3" y1="0" x2=".6" y2="1"><stop offset=".1" stop-color="${a}"/><stop offset=".9" stop-color="${b}"/></linearGradient>`).join('')}</svg>`;
  const heartSVG = look => `<svg viewBox="-12 -12 24 24"><path d="${HEART_D}"${look === 'line' || look === 'magenta' ? '' : ` fill="url(#fxh-${look})"`}/></svg>`;
  /* slime: the heart lands flat, springs up tall with a little hop on the spot, lands, and goes on wobbling less and less.
     Wide and tall trade off so its volume stays the same, it stands on its tip, and the top sways a beat behind. Big hearts
     wobble slower. To leave, it ducks, stretches and is gone. Returns keyframes and their length in ms */
  const heartMoves = (size, tilt, hold) => {
    const T = 230 + 15 * Math.sqrt(size), IN = T * 5, OUT = 300, all = IN + hold + OUT, f = [];
    const A = R(.38, .48), hop = size * R(.14, .24), sway = R(5, 9) * (Math.random() < .5 ? -1 : 1);
    const put = (ms, s, q, y, k) => f.push({ offset: Math.min(1, ms / all), transform: `translateY(${y.toFixed(2)}px) scale(${(s * (1 + q)).toFixed(4)}, ${(s / (1 + q)).toFixed(4)}) skewX(${k.toFixed(2)}deg) rotate(${tilt}deg)` });
    for (let i = 0; i <= 60; i++) {
      const u = i / 12, fade = Math.exp(-.72 * u) * (1 - (u / 5) ** 4);             // u: wobbles since it appeared
      const air = u > .28 && u < 1 ? (u - .28) / .72 : 0, air2 = u > 1.18 && u < 1.86 ? (u - 1.18) / .68 : 0;
      put(u * T, 1 - Math.exp(-7 * u) * (1 - (u / 5) ** 4), A * fade * Math.cos(2 * Math.PI * u), -hop * 4 * (air * (1 - air) + .28 * air2 * (1 - air2)), sway * fade * Math.sin(2 * Math.PI * (u * .5 - .12)) * Math.min(1, u * 3));
    }
    for (let i = 0; i <= 12; i++) {
      const v = i / 12, duck = Math.sin(Math.PI * Math.min(1, v / .5)), go = Math.max(0, (v - .42) / .58);
      put(IN + hold + v * OUT, 1 - go ** 1.7, .24 * duck * (1 - go) - .3 * Math.sin(Math.PI * Math.min(1, go * .9)), -size * .12 * go, 0);
    }
    return [f, all];
  };
  let stars = null;
  function starsStop() {
    if (!stars) return;
    const o = stars; stars = null;
    clearTimeout(o.t);
    if (!o.el) return;
    o.el.style.opacity = '0';
    setTimeout(() => o.el.remove(), 500);
  }
  function starsFor(peek, card, code, set, delay) {
    starsStop();
    const kind = starKind(code, set || '');
    if (!kind || !card) return;
    const fig = card.closest('.peek-card') || card;
    const o = stars = { t: 0, el: null };
    o.t = setTimeout(() => {
      if (stars !== o || peek.hidden) return;
      const layer = o.el = document.createElement('div');
      layer.className = 'fx-stars'; layer.setAttribute('aria-hidden', 'true');
      peek.appendChild(layer);
      // a phone scrolls the detail and the layer goes with it: it is as tall as the detail, and spots are looked for on screen
      if (peek.scrollHeight > peek.clientHeight) { layer.style.bottom = 'auto'; layer.style.height = `${peek.scrollHeight}px`; }
      const info = (fig.closest('.peek-stage') || peek).querySelector('.peek-info');
      const live = [];
      // a random spot clear of the card, the facts and the stars already out
      const spot = size => {
        const W = layer.clientWidth, H = peek.clientHeight, pad = 10, top = layer.getBoundingClientRect().top;
        // (hearts also keep off the close button and the dex's index rail)
        const keep = [fig, info, ...(kind === 'heart' ? [peek.querySelector('.peek-close, .cp-close'), document.getElementById('ticks')] : [])].filter(Boolean).map(e => e.getBoundingClientRect()).filter(r => r.width);
        let best = null, bestGap = -Infinity;
        for (let k = 0; k < 30; k++) {
          const x = R(size, W - size), y = R(size, H - size);
          let gap = Infinity;
          for (const r of keep) {
            const dx = Math.max(r.left - pad - x, 0, x - r.right - pad), dy = Math.max(r.top - pad - y, 0, y - r.bottom - pad);
            gap = Math.min(gap, Math.hypot(dx, dy) - size / 2);
          }
          for (const s of live) gap = Math.min(gap, Math.hypot(x - s.x, y - top - s.y) - (size + s.size) / 2 - 12);
          if (gap > bestGap) { bestGap = gap; best = [x, y - top]; }
          if (gap > 24) break;
        }
        return bestGap > 0 ? best : null;
      };
      const small = innerWidth < 700;
      if (kind === 'heart') layer.innerHTML = HEART_DEFS;
      const heart = still => {
        let roll = Math.random() * HEARTS.reduce((n, h) => n + h[1], 0), h = HEARTS[0];
        for (const x of HEARTS) if ((roll -= x[1]) < 0) { h = x; break; }
        const look = h[0], soft = look === 'soft';
        if (soft && live.filter(s => s.soft).length > (small ? 0 : 1)) return;
        const size = R(h[2], h[3]) * (small ? .66 : 1), at = spot(size);
        if (!at) return;
        const el = document.createElement('span'), tilt = R(-16, 16).toFixed(1);
        el.className = `fx-heart is-${look}`;
        el.style.cssText = `left:${at[0].toFixed(0)}px;top:${at[1].toFixed(0)}px;--s:${size.toFixed(1)}px`;
        el.innerHTML = heartSVG(look);
        layer.appendChild(el);
        const rec = { x: at[0], y: at[1], size: soft ? size * .45 : size, soft };     // others may sit on a soft one, as on the card
        live.push(rec);
        if (still) { el.style.transform = `rotate(${tilt}deg)`; return; }
        const [frames, ms] = heartMoves(size, tilt, R(700, 1900));
        el.animate(frames, { duration: ms, fill: 'both' }).onfinish = () => { el.remove(); live.splice(live.indexOf(rec), 1); };
      };
      const make = (still) => {
        if (kind === 'heart') { heart(still); return; }
        const size = kind === 'ring' ? (small ? R(18, 40) : R(22, 58)) : (small ? R(13, 26) : R(15, 34)), at = spot(size);
        if (!at) return;
        const el = document.createElement('span');
        el.className = 'fx-star' + (kind === 'ring' ? ' is-ring' : '') + (still ? ' is-still' : '');
        el.style.cssText = `left:${at[0].toFixed(0)}px;top:${at[1].toFixed(0)}px;--s:${size.toFixed(1)}px;--r:${R(0, 72).toFixed(0)}deg;--turn:${R(-14, 14).toFixed(0)}deg;--life:${R(1.5, 2.3).toFixed(2)}s`;
        el.innerHTML = (kind === 'ring' ? '<b></b>' : STAR_SVG) + '<i></i>';
        layer.appendChild(el);
        const rec = { x: at[0], y: at[1], size };
        live.push(rec);
        if (still) return;
        el.addEventListener('animationend', e => {
          if (e.target !== el) return;
          el.remove(); live.splice(live.indexOf(rec), 1);
        });
      };
      if (reduce) { for (let i = 0; i < (kind === 'heart' ? 14 : 9); i++) make(true); return; }
      const next = () => {
        if (stars !== o) return;
        if (!document.hidden && live.length < (kind === 'heart' ? (small ? 10 : 18) : small ? 7 : 12)) make(false);
        o.t = setTimeout(next, kind === 'heart' ? R(130, 340) : R(170, 420));
      };
      next();
    }, delay);
  }

  /* --- Pokémon stamp box (226/227 S-P, the 「뒤돌아보는 미인·달에 기러기」 set): the detail's background turns to soft
     washi paper and a red rubber postmark is struck beside the card: one hand-drawn ring, the Pokémon's face in the
     middle (Cramorant, Pikachu), and the card's code and English name running round the bottom of the ring; the ink is
     grainy. The mark sits behind the card's left edge, a little above the middle. One fixed layer under the detail's
     stage. Reduced motion: the paper and the postmark, still. */
  const STAMP_CARDS = { promo: {
    '226/S-P 일본판': { face: 'cramorant', label: '226/S-P · CRAMORANT' },
    '227/S-P 일본판': { face: 'pikachu', label: '227/S-P · PIKACHU' }
  } };
  const stampOf = (code, set) => set ? (STAMP_CARDS[set] || {})[code] : Object.values(STAMP_CARDS).map(m => m[code]).find(Boolean);
  // the faces, in a 200 box round (100,100): what carries ink (fill) and what is cut out of it (cut)
  const STAMP_FACES = {
    pikachu: {
      dy: 8,   // sits a touch lower than the bird, so the ears clear the ring
      fill: `<ellipse cx="100" cy="98" rx="45" ry="36"/>
        <path d="M74 74Q60 50 60 24Q76 40 90 64Z"/><path d="M126 74Q140 50 140 24Q124 40 110 64Z"/>`,
      cut: `<path d="M59 38 70 37M141 38 130 37" stroke-width="3.2"/>
        <circle cx="82" cy="90" r="9"/><circle cx="118" cy="90" r="9"/>
        <circle cx="68" cy="110" r="9"/><circle cx="132" cy="110" r="9"/>
        <circle cx="100" cy="100" r="2"/>
        <path d="M91 107Q95.5 113 100 107Q104.5 113 109 107" stroke-width="2.6" fill="none"/>`,
      back: `<circle cx="82" cy="90" r="6.2"/><circle cx="118" cy="90" r="6.2"/>`,
      dots: `<circle cx="84" cy="88" r="2.1"/><circle cx="120" cy="88" r="2.1"/>`
    },
    cramorant: {
      fill: `<circle cx="100" cy="92" r="40"/>
        <path d="M86 58 76 28 95 50 100 22 105 50 124 28 114 58Z"/>
        <path d="M100 90C114 96 116 132 100 156C84 132 86 96 100 90Z"/>`,
      cut: `<circle cx="80" cy="82" r="11"/><circle cx="120" cy="82" r="11"/>
        <path d="M100 90C114 96 116 132 100 156C84 132 86 96 100 90Z" stroke-width="3.4" fill="none"/>
        <path d="M100 98V150" stroke-width="1.8"/>`,
      back: `<circle cx="81" cy="85" r="3.8"/><circle cx="119" cy="85" r="3.8"/>`,
      dots: ''
    }
  };
  const stampSVG = (face, label, uid) => {
    const f = STAMP_FACES[face];
    return `<svg viewBox="0 0 200 200" aria-hidden="true">
      <defs>
        <filter id="ink-${uid}" x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="2" seed="${(Math.random() * 99) | 0}" result="warp"/>
          <feDisplacementMap in="SourceGraphic" in2="warp" scale="3.2" result="rough"/>
          <feTurbulence type="fractalNoise" baseFrequency="1.1" numOctaves="2" seed="${(Math.random() * 99) | 0}" result="grain"/>
          <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.5 1.32" result="specks"/>
          <feComposite in="rough" in2="specks" operator="in"/>
        </filter>
        <mask id="cut-${uid}"><g fill="#fff" stroke="#fff">${f.fill}</g><g fill="#000" stroke="#000">${f.cut}</g><g fill="#fff">${f.back}</g><g fill="#000">${f.dots}</g></mask>
        <path id="arc-${uid}" d="M24 96A76 76 0 0 0 176 96"/>
      </defs>
      <g filter="url(#ink-${uid})" fill="currentColor">
        <path d="M121.7 181.1A84 84 0 1 1 142 172.7" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linecap="round"/>
        <g transform="translate(100 ${96 + (f.dy || 0)}) scale(.9) translate(-100 -100)"><rect width="200" height="200" mask="url(#cut-${uid})"/></g>
        <text font-size="12.5" font-weight="700" letter-spacing="1.6" text-anchor="middle"><textPath href="#arc-${uid}" startOffset="50%">${label}</textPath></text>
      </g>
    </svg>`;
  };
  let stamp = null;
  function stampStop() {
    if (!stamp) return;
    const o = stamp; stamp = null;
    clearTimeout(o.t);
    if (!o.el) return;
    o.el.style.opacity = '0';
    setTimeout(() => o.el.remove(), 500);
  }
  function stampFor(peek, card, code, set, delay) {
    stampStop();
    const cfg = stampOf(code, set || '');
    if (!cfg || !card) return;
    const fig = card.closest('.peek-card') || card;
    const o = stamp = { t: 0, el: null };
    o.t = setTimeout(() => {
      if (stamp !== o || peek.hidden) return;
      const layer = o.el = document.createElement('div');
      layer.className = 'fx-stamp' + (reduce ? ' is-still' : '');
      layer.setAttribute('aria-hidden', 'true');
      const W = innerWidth, H = innerHeight, small = W < 700;
      // the postmark sits behind the card's left side, a little above its middle, its right edge just tucked under the card
      const size = small ? 168 : 282, uid = (Math.random() * 1e6) | 0, f = fig.getBoundingClientRect();
      // on a phone the card fills the width, so the mark peeks out round the card's top-left corner instead
      const x = small ? Math.max(size * .46, f.left - size * .1) : Math.max(size * .42, f.left - size * .36);
      const y = small ? Math.max(size * .5 - 8, f.top - size * .08) : Math.min(Math.max(size * .5, f.top + f.height * .3), H - size * .5);
      layer.innerHTML = '<i class="fx-washi"></i>' +
        `<div class="fx-postmark" style="left:${x.toFixed(0)}px;top:${y.toFixed(0)}px;--s:${size}px;--r:${R(-14, 8).toFixed(1)}deg">${stampSVG(cfg.face, cfg.label, uid)}</div>`;
      peek.appendChild(layer);
      requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add('is-on')));
    }, delay);
  }

  /* --- Munch 「절규」 (286-290 SM-P, the Munch exhibition 2018 promos): the detail's background is painted in, one loaded
     oil stroke at a time, into the card's own picture: the banded orange and red sky, the blue fjord coiling under it,
     the dark hills on the left and the bridge with its railing running down to the bottom left. Each stroke is laid like
     impasto: a soft shadow under it, a run of bristles in slightly different paint that splay out and close up at the
     ends, a lit ridge on the side facing the light and a dark one on the other, so the paint stands up off the page.
     Once it is all down, the picture keeps rippling slowly, strip by strip, as the painting does. Painted at reduced
     strength with a soft clearing behind the facts. Reduced motion: the whole picture at once, still. */
  const MUNCH_CARDS = { promo: ['286/SM-P 일본판', '287/SM-P 일본판', '288/SM-P 일본판', '289/SM-P 일본판', '290/SM-P 일본판'] };
  const hasMunch = (code, set) => set ? (MUNCH_CARDS[set] || []).includes(code) : Object.values(MUNCH_CARDS).some(l => l.includes(code));
  const MUNCH = {   // paints picked off the cards
    sky: [[246, 200, 84], [240, 150, 52], [226, 94, 44], [200, 58, 42], [236, 124, 48], [248, 182, 72], [230, 104, 46], [244, 208, 116]],
    fjord: [[36, 60, 136], [30, 88, 142], [58, 114, 160], [82, 74, 140], [44, 70, 122], [72, 132, 152]],
    land: [[50, 72, 58], [70, 96, 62], [36, 50, 70], [90, 82, 50]],
    bridge: [[160, 104, 58], [198, 134, 72], [136, 84, 46], [178, 120, 64]],
    rail: [[92, 56, 34], [68, 42, 30]]
  };
  let munch = null;
  function munchStop() {
    if (!munch) return;
    const o = munch; munch = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf);
    if (!o.el) return;
    o.el.style.opacity = '0';
    setTimeout(() => o.el.remove(), 500);
  }
  function munchFor(peek, card, code, set, delay) {
    munchStop();
    if (!hasMunch(code, set || '') || !card) return;
    const fig = card.closest('.peek-card') || card;
    const o = munch = { t: 0, raf: 0, el: null };
    o.t = setTimeout(() => {
      if (munch !== o || peek.hidden) return;
      const W = innerWidth, H = innerHeight, small = W < 700, s = small ? .72 : 1;
      const k = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.25), M = 12;   // M: spare paint each side for the ripple
      const layer = o.el = document.createElement('div');
      layer.className = 'fx-munch'; layer.setAttribute('aria-hidden', 'true');
      const view = document.createElement('canvas');
      view.width = Math.round(W * k); view.height = Math.round(H * k);
      layer.appendChild(view); peek.appendChild(layer);
      const paint = document.createElement('canvas');
      paint.width = Math.round((W + M * 2) * k); paint.height = view.height;
      const px = paint.getContext('2d'), vx = view.getContext('2d');
      px.setTransform(k, 0, 0, k, M * k, 0); px.lineCap = 'butt'; px.lineJoin = 'round';   // butt: a stroke laid in stretches must not overlap itself at the joins
      const info = (fig.closest('.peek-stage') || peek).querySelector('.peek-info');
      const seed = R(0, 6.28), pick = l => l[(Math.random() * l.length) | 0];

      // the picture as a field: which part a spot is in, and which way the paint runs there
      const deck = Math.atan2(.52 * H, W);
      const field = (x, y) => {
        const u = x / W, v = y / H, rail = .62 + .52 * u;
        const hz = .46 + .05 * Math.sin(u * 5.2 + seed) + .03 * Math.sin(u * 13 + seed * 2);
        if (v > rail + .016) return ['bridge', deck];
        if (v > rail - .016) return ['rail', deck];
        if (v > hz) {
          if (u < .3 + .08 * Math.sin(v * 9 + seed)) return ['land', 1.1 * Math.sin(u * 9 + v * 7 + seed)];
          return ['fjord', .95 * Math.sin(3.1 * u + 4.6 * v + seed) + .55 * Math.cos(6.2 * v - 2.4 * u)];
        }
        return ['sky', Math.atan(.45 * Math.cos(7.54 * u + 5 * v + seed) * H / W)];   // bands y = v + .06·sin(7.54u + 5v)
      };
      const band = (list, b) => list[((Math.floor(b) % list.length) + list.length) % list.length];
      const inkAt = (kind, x, y) => {
        const u = x / W, v = y / H;
        if (kind === 'sky') return band(MUNCH.sky, (v + .06 * Math.sin(7.54 * u + 5 * v + seed) + .015 * Math.sin(u * 31)) * 16);
        if (kind === 'fjord') return band(MUNCH.fjord, (u * 2.2 + v * 5 + .3 * Math.sin(u * 8 + v * 6 + seed)) * 3);
        return pick(MUNCH[kind]);
      };
      const make = (x, y, under) => {
        const [kind, a0] = field(x, y), base = inkAt(kind, x, y), straight = kind === 'rail' || kind === 'bridge';
        const w = (under ? 2.2 : 1) * s * (kind === 'rail' ? R(7, 10) : kind === 'sky' ? R(13, 22) : R(11, 19));
        const L = (under ? 1.3 : 1) * s * (kind === 'rail' ? R(160, 280) : kind === 'sky' || kind === 'bridge' ? R(80, 190) : R(45, 110));
        const step = 5 * s, n = Math.max(4, Math.round(L / step)), pts = [], wob = R(0, 6);
        let cx = x - Math.cos(a0) * L / 2, cy = y - Math.sin(a0) * L / 2;
        for (let i = 0; i <= n; i++) {          // walk the field, so a stroke bends with the picture
          const a = (straight ? a0 : field(cx, cy)[1]) + .07 * Math.sin(i * .6 + wob);
          pts.push([cx, cy, a]);
          cx += Math.cos(a) * step; cy += Math.sin(a) * step;
        }
        const B = under ? 6 : small ? 7 : 10, br = [];
        for (let j = 0; j < B; j++) {           // bristles: mostly the stroke's paint, now and then a streak of a neighbour
          const c = Math.random() < .22 ? pick(MUNCH[kind === 'rail' ? 'bridge' : kind]) : base, f = R(.84, 1.12);
          br.push({ off: (j / (B - 1) - .5) * w, c: `rgb(${c.map(v => Math.min(255, v * f) | 0)})`, end: R(.72, 1), lw: w / B * R(1.5, 2.3) });
        }
        return { pts, br, w, i: 0, under };
      };

      // laying one stretch of a stroke; the bristles splay out after the start and close up again at the end
      const LX = -.7, LY = -.7;                  // light from the top left
      const seg = (st, i0, i1) => {
        const P = st.pts, n = P.length - 1;
        const at = (i, off) => {
          const p = P[i], t = i / n, f = Math.min(1, t * 6, (1 - t) * 4) ** .6 * .9 + .1;
          return [p[0] - Math.sin(p[2]) * off * f, p[1] + Math.cos(p[2]) * off * f];
        };
        const line = (off, dx, dy, to) => {
          px.beginPath();
          for (let i = i0; i <= to; i++) { const q = at(i, off); i === i0 ? px.moveTo(q[0] + dx, q[1] + dy) : px.lineTo(q[0] + dx, q[1] + dy); }
          px.stroke();
        };
        px.strokeStyle = 'rgba(70,30,20,.2)'; px.lineWidth = st.w * .9;
        line(0, 1.5 * s, 2 * s, i1);
        for (const b of st.br) {
          const e = Math.floor(b.end * n);
          if (i0 >= e) continue;
          px.strokeStyle = b.c; px.lineWidth = b.lw;
          line(b.off, 0, 0, Math.min(i1, e));
        }
        if (st.under) return;
        const p = P[i0], side = (-Math.sin(p[2]) * LX + Math.cos(p[2]) * LY) > 0 ? 1 : -1;
        px.lineWidth = .9 * s;
        px.strokeStyle = 'rgba(255,246,225,.55)'; line(side * st.w * .42, 0, 0, i1);
        px.strokeStyle = 'rgba(60,24,16,.3)'; line(-side * st.w * .46, 0, 0, i1);
        px.lineWidth = .7 * s;
        px.strokeStyle = 'rgba(255,240,215,.22)'; line(side * st.w * .12, 0, 0, i1);
      };

      // the order of work: a broad underpainting first, then the strokes top down (loosely), the railing last
      const cw = small ? 30 : 40, ch = small ? 22 : 30, under = [], top = [], rails = [];
      for (let y = -10; y < H + 20; y += ch * 1.5) for (let x = -M; x < W + M; x += cw * 1.7) under.push([make(x + R(-10, 10) * s, y + R(-8, 8) * s, true), y / H + R(0, .3)]);
      for (let y = 0; y < H + 10; y += ch) for (let x = -M; x < W + M; x += cw) top.push([make(x + R(-.5, .5) * cw, y + R(-.5, .5) * ch, false), y / H + R(0, .4)]);
      for (let x = -M; x < W * .76; x += W * .13) rails.push(make(x + R(0, 40), (.62 + .52 * x / W) * H, false));
      const order = l => l.sort((a, b) => a[1] - b[1]).map(e => e[0]);
      const queue = [...order(under), ...order(top), ...rails];

      const show = now => {
        const t = now / 1000, amp = (reduce ? 0 : 2.2) * s, sh = Math.max(1, Math.round(4 * k));
        vx.setTransform(1, 0, 0, 1, 0, 0);
        vx.globalCompositeOperation = 'source-over';
        vx.clearRect(0, 0, view.width, view.height);
        for (let y = 0; y < view.height; y += sh) {        // the ripple: each thin strip slides a little, in a slow wave
          const yy = y / k, dx = amp * (Math.sin(yy * .013 + t * .8) + .5 * Math.sin(yy * .037 - t * 1.25));
          vx.drawImage(paint, Math.round((M + dx) * k), y, view.width, sh, 0, y, view.width, sh);
        }
        const b = info && info.getBoundingClientRect();
        if (b && b.width) {                                // a soft clearing behind the facts
          const cx = (b.left + b.right) / 2, cy = (b.top + b.bottom) / 2;
          vx.setTransform(k, 0, 0, k, 0, 0);
          vx.globalCompositeOperation = 'destination-out';
          vx.translate(cx, cy); vx.scale(b.width / 2 + 70, b.height / 2 + 60);
          const g = vx.createRadialGradient(0, 0, 0, 0, 0, 1);
          g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(.62, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)');
          vx.fillStyle = g; vx.beginPath(); vx.arc(0, 0, 1, 0, Math.PI * 2); vx.fill();
          vx.globalCompositeOperation = 'source-over';
        }
      };
      if (reduce) { for (const st of queue) seg(st, 0, st.pts.length - 1); show(0); return; }

      const live = [], rate = queue.length / ((small ? 4.8 : 6.2) * 60);
      let qi = 0, acc = 0, last = 0;
      const tick = now => {
        if (munch !== o) return;
        o.raf = requestAnimationFrame(tick);
        if (document.hidden) return;
        if (qi < queue.length || live.length) {
          acc += rate;
          while (acc >= 1 && qi < queue.length) { live.push(queue[qi++]); acc -= 1; }
          if (!live.length && qi < queue.length) live.push(queue[qi++]);
          for (let m = live.length - 1; m >= 0; m--) {
            const st = live[m], n = st.pts.length - 1, i1 = Math.min(n, st.i + 3);
            seg(st, st.i, i1); st.i = i1;
            if (i1 >= n) live.splice(m, 1);
          }
        } else if (now - last < 33) return;   // once painted, the ripple only needs about 30 frames a second
        last = now; show(now);
      };
      o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- Quotes (OP18-031 P2, the Nico Robin manga-panel parallel): her lines are carved into the detail's background one
     letter at a time, at random spots and sizes clear of the card and the facts, each in Korean, Japanese or English
     at random (5 : 2.5 : 2.5) (Japanese now and then set vertically, as in the manga). Lines come thick and fast. Each letter flashes the card's teal as the chisel
     bites, then settles into soft ink pressed into the page; a finished line holds, then fades, and another starts.
     Up to seven lines at a time (four on a phone). One fixed layer under the detail's stage. Reduced motion: a few whole lines, still. */
  const ROBIN = [
    { ko: '살고 싶어!! 나도 너희들과 함께 바다로 데려가 줘!!', ja: '生きたいっ!!!! 私も一緒に海へ連れてって!!', en: 'I want to live!! Take me out to sea with you!!' },
    { ko: '역사는 반복되지만, 사람은 과거로 돌아갈 수 없어.', ja: '歴史は繰り返すけれど、人は過去には戻れない', en: 'History may always repeat itself, but humans cannot go back into the past.' },
    { ko: '인간으로서 부끄러워.', ja: '人として恥ずかしいわ', en: "It's embarrassing as a human being." },
    { ko: '데레시시시시... 데레시시시시...!', ja: 'デレシシシシ… デレシシシシ…！', en: 'Dereshishishishi... Dereshishishishi...!' },
    { ko: '살아온 거... 칭찬해 줬음해!', ja: '生き抜いてきたこと… 褒めてほしい!', en: 'I want you to praise me... for surviving all this time!' }
  ];
  const WHITEBEARD = [
    { ko: "무엇이 두렵겠나!!! 난 '흰 수염'이다!", ja: "何が怖ェんだ!!! おれは『白ひげ』だ！", en: "What is there to fear?! I am 'Whitebeard'!!" },
    { ko: "나의 사랑하는 아들은, 무사하겠지·········!", ja: "愛する息子は、無事なんだろうな·········！", en: "My beloved son... is safe, isn't he......?!" },
    { ko: "더 날뛰고 싶다면 이 바다에서 내 이름을 업고 원껏 날뛰어 봐라·········! 내 아들이 돼라!", ja: "もっと暴れてェならこの海でおれの名を背負って好きに暴れてみろ·········！おれの息子になれ！", en: "If you still want to run wild, then carry my name on your back and go crazy on these seas......! Become my son!" },
    { ko: "못난 아들을, ──그래도 사랑하겠다···.", ja: "バカな息子を、──それでも愛そう···。", en: "Even a foolish son... I will still love him..." },
    { ko: "난 시대의 잔당이다·········! 새로운 시대에 내가 올라탈 배는 없다···!", ja: "おれは時代の残党だ·········！新時代におれの乗る船はねェ···！", en: "I am a remnant of a bygone era......! There is no ship for me to board in the new age...!" },
    { ko: "참으로... 기나긴 여행이었어...", ja: "実に… 長い旅だった…", en: "It truly was... a long journey..." },
    { ko: "내가 아버지라서 행복했나······?", ja: "おれが父親で幸せだったか······？", en: "Were you happy... having me as a father......?" },
    { ko: "'원피스'는 실재한다!!!", ja: "『ひとつなぎの大秘宝（ワンピース）』は実在する！！！", en: "The 'One Piece' does exist!!!" },
    { ko: "너희들에게선 전부를 얻었다. 감사한다. 잘 있거라, 아들들아····!", ja: "お前達からは全部もらった。感謝する。さらばだ、息子達····！", en: "I received everything from you all. Thank you. Farewell, my sons....!" },
    { ko: "···어렸을 때부터··· 원했던 게 있지. 가족.", ja: "···ガキの頃から··· 欲しかったものがある。家族。", en: "...Ever since I was a kid... there was one thing I wanted. A family." }
  ];
  const SHANKS = [
    { ko: "어이 산적, 일단 총을 뽑았으면 목숨을 걸어라. 이건 위협용 도구가 아니란 얘기다···.", ja: "おい山賊、ピストルを抜いたからには命を懸けろよ。これは威しの道具じゃねェって言ってんだ···。", en: "Hey bandit, once you draw a pistol, put your life on the line. I'm telling you, these aren't tools for making threats..." },
    { ko: "어떤 이유가 있더라도···!!! 내 친구를 괴롭히는 녀석은 용서 않는다!!", ja: "どんな理由があろうと···！！！おれは友達を傷つける奴は許さない！！", en: "No matter what the reason may be...!! I won't forgive anyone who hurts my friends!!" },
    { ko: "괜찮아. 팔 하나쯤이야···. 무사해서 다행이다.", ja: "安いもんだ。腕の一本くらい···。無事でよかった。", en: "It's nothing. Just an arm... I'm just glad you're safe." },
    { ko: "이 모자를 네게 맡기마. 나의 소중한 모자다.", ja: "この帽子をお前に預ける。おれの大切な帽子だ。", en: "I'm leaving this hat with you. It's my prized possession." },
    { ko: "이거 말이오. ···새로운 시대에 선사하고 왔지···.", ja: "これか。···新しい時代に懸けてきた···。", en: "This? ...I bet it on the new era..." },
    { ko: "이 전쟁을 끝내러 왔다.", ja: "この戦争を終わらせに来た。", en: "I've come to put an end to this war." },
    { ko: "젊은 해병. 네가 목숨을 걸고 만들어낸 '용기 있는 몇 초'는··· 좋든 나쁘든, 방금 세계의 운명을 크게 바꾸었다!!", ja: "若い海兵。お前が命を懸けて生み出した『勇気ある数秒』は··· 良くも悪くも、今世界の運命を大きく変えた！！", en: "Young Marine. The 'few seconds of courage' you created by risking your life... for better or for worse, just drastically changed the fate of the world!!" },
    { ko: "이봐, 베크. 슬슬 뺏으러 가볼까. '원피스'.", ja: "おいベック。そろそろ奪りに行こうか。『ひとつなぎの大秘宝（ワンピース）』。", en: "Hey, Beck. Isn't it about time we went to claim it? The 'One Piece'." },
    { ko: "그렇게 무섭나? '신시대'가!!!", ja: "そんなに怖ェか？『新時代』が！！！", en: "Does it frighten you that much?! The 'New Era'?!" },
    { ko: "이 녀석은 내 딸이다. 우리들의 소중한 가족이다. 그걸 빼앗을 셈이라면, 죽을 각오로 와라!!!", ja: "こいつはおれの娘だ。おれ達の大切な家族だ。それを奪うってんなら、死ぬ気で来い！！！", en: "She is my daughter. She's our precious family. If you intend to take her away, come at us prepared to die!!!" }
  ];
  const BIGMOM = [
    { ko: "내 꿈은......!! 온 세계의 온갖 인종이 '가족'이 되어 같은 눈높이에서 식탁에 둘러앉는 것...!!", ja: "あたしの夢は……!! 世界中のあらゆる人種が『家族』になって、同じ目線で食卓を囲む事…!!", en: "My dream is......!! For every single race in the entire world to become 'family' and sit around the dining table at the exact same eye level...!!" },
    { ko: "달콤한 과자를 갖고 와!!! 그러면 약속해줄게!! '평화'와!!! '꿈의 나라'를!!!", ja: "甘いお菓子を持って来い!!! そしたら約束してやるよ!! 『平和』と!!! 『夢の国』を!!!", en: "Bring me sweet treats!!! And then I'll promise you!! 'Peace' and!!! 'A land of dreams'!!!" },
    { ko: "어디 뺏어봐라!!! '사황'의 자리를!!!", ja: "奪ってみろ!!! 『四皇』の座を!!!", en: "Try and take it from me!!! The seat of the 'Four Emperors'!!!" },
    { ko: "덤벼라!!! 이것들아!!! 쓰러뜨릴 수 있겠냐!!?? 나는 '빅 맘'이라고!!!!!", ja: "かかって来い!!! 小僧共!!! 倒せるもんなら倒してみろ!!?? あたしゃ『ビッグ・マム』だよ!!!!!", en: "Come at me!!! You brats!!! Do you really think you can take me down!!?? I am 'Big Mom'!!!!!" },
    { ko: "맘~마 맘마~!", ja: "マ〜ママママ〜！", en: "Ma~mamamama~!" }
  ];
  const KAIDO = [
    { ko: "무슨 왕이 된다고···············? 애송아······!!!", ja: "何の王になるって···············？ 小僧······！！！", en: "King of what did you say...............? You brat......!!!" },
    { ko: "본격적으로 해적질에 나선다!! 우리는 드디어!! '원피스'를 차지하러 간다!!!", ja: "本格的に海賊をやるぞ！！ おれ達は遂に！！ 『ひとつなぎの大秘宝（ワンピース）』を奪りに行く！！！", en: "It's time we got serious about being pirates!! At long last, we're going to claim the 'One Piece'!!!" },
    { ko: "'코즈키'는 끝났다. '와노쿠니'를 토대로 '신 오니가시마'는 해적들의 '요새'가 된다······!!! 시작하자. '폭력의 세계'를!!!", ja: "『光月』は終わった。『ワノ国』を土台に『新鬼ヶ島』は海賊達の『要塞』になる······！！！ 始めようぜ。『暴力の世』を！！！", en: "The 'Kozuki' are finished. Built upon 'Wano Country', 'New Onigashima' will become a 'fortress' for pirates......!!! Let us begin... the 'World of Violence'!!!" },
    { ko: "우정이란 겉치레!! 모두가 너를 두려워하지!!! 사람은 힘으로 지배해라!! 너는 귀신의 아이다!!! 인간과 친해질 수 없어!!! 그게 네 운명이다. 야마토!!!", ja: "友情など上辺だけ！！ 誰もが貴様を恐れている！！！ 人は力で支配しろ！！ 貴様は鬼の子だ！！！ 人間と仲良くなどできねェ！！！ それが貴様の運命だ、ヤマト！！！", en: "Friendship is nothing but a facade!! Everyone fears you!!! Rule people through sheer force!! You are the child of an oni!!! You can never get along with humans!!! That is your destiny, Yamato!!!" },
    { ko: "밀짚모자···!! 살아 있었나···!! 고맙구나. 아까는 웬 멍청이 때문에 미안했다···!! 그걸로 이긴 셈 치고 싶지 않았다.", ja: "麦わら···！！ 生きてたか···！！ ありがてェ。さっきはどこの馬鹿のせいか悪かったな···！！ あれで勝ったつもりにはなりたくねェ。", en: "Straw Hat...!! You're alive...!! Thank goodness. Sorry about whatever idiot interfered earlier...!! I had no intention of claiming victory like that." },
    { ko: "패기만이!!! 모든 것을 능가한다!!!", ja: "覇気だけが！！！ 全てを凌駕する！！！", en: "Haki alone!!! Transcends everything!!!" },
    { ko: "'귀족'으로 태어난 게 다인!! 평화에 찌든 권력자들을 전장으로 끌어내려라!!! 그것이 '평등'과 '자유'다!!! '전쟁'만이 인간의 가치를 정한다!!!", ja: "『貴族』に生まれただけの！！ 平和ボケした権力者共を戦場に引きずり下ろせ！！！ それが『平等』と『自由』だ！！！ 『戦争』だけが人間の価値を決める！！！", en: "Drag those peace-drunk people in power, whose only merit is being born 'nobles', down onto the battlefield!!! That is true 'equality' and 'freedom'!!! 'War' alone determines a human's worth!!!" }
  ];
  const AKAINU = [
    { ko: "'악'은 그 가능성부터 뿌리를 뽑아야 해!!", ja: "『悪』はその可能性から根絶やしにせにゃならん！！", en: "'Evil' must be eradicated down to its very possibility!!" },
    { ko: "우리 해병은 등에 세계의 정의를 짊어지고 해적과 싸우는 거다. 그 등을 적에게 보이고 도망치는 녀석은 해병이 아니다. 그런 녀석은 단순한 쓰레기다.", ja: "わしら海兵は背中に世界の正義を背負って海賊と戦うもんじゃ。その背中を敵に見せて逃げる奴は海兵じゃねェ。そんな奴はただのゴミじゃ。", en: "We Marines fight pirates carrying the justice of the world upon our backs. Anyone who shows that back to the enemy and flees is no Marine. Such a person is nothing more than trash." },
    { ko: "자연계라고 해서 방심한 거 아닌가? 넌 단지 '불', 난 그 '불'마저 삼켜버리는 '마그마'다!!", ja: "自然系（ロギア）じゃとて油断したんじゃないか？ お前はただの『火』、わしはその『火』すら焼き尽くす『マグマ』じゃ！！", en: "Did you let your guard down just because you're a Logia? You are merely 'fire', whereas I am 'magma' that consumes even that 'fire'!!" },
    { ko: "해적이라는 '악'을 용납치 마라!!", ja: "海賊という『悪』を許すな！！", en: "Do not tolerate the 'evil' known as pirates!!" },
    { ko: "미안하군...! 형제여...!", ja: "すまんのう…！ 兄弟…！", en: "Forgive me...! My brother...!" }
  ];
  const KIZARU = [
    { ko: "속도는··· '중량', 빛의 속도로 차인 적은 있나.", ja: "速度は···『重さ』、光の速度で蹴られたことはあるかい。", en: "Speed is... 'weight'. Have you ever been kicked at the speed of light?" },
    { ko: "무섭구만~", ja: "怖いね〜", en: "Scary~" },
    { ko: "좀 더 짙은 선글라스를 끼고 올 걸 그랬어.", ja: "もっと濃いサングラスをかけてくるべきだったな。", en: "I should have worn darker sunglasses today." },
    { ko: "상처라면 있지···. 깊은 상처가··· ──이제 좀 쉬게 해줘···.", ja: "傷ならあるさ···。深い傷が··· ──もう休ませてくれ···。", en: "If you mean wounds, I have them... Deep ones... ──Just let me rest already..." },
    { ko: "의심할 여유가 있거든!! 네놈 눈깔로 직접 보러 와라, 망할 애새끼야!!!", ja: "疑う暇があるなら！！ てめェの目で直接見に来い、クソガキが！！！", en: "If you've got time to doubt me!! Come see it with your own damn eyes, you little brat!!!" },
    { ko: "잘 가십시오! 제파 선생님!", ja: "さらばです！ ゼファー先生！", en: "Farewell! Sensei Zephyr!" }
  ];
  const KUZAN = [
    { ko: "···어라라?", ja: "···あらら？", en: "...Arara?" },
    { ko: "내 해병으로서의 모토는 '한껏 해이해진 정의'다.", ja: "おれの海兵としてのモットーは『ダラけきった正義』だ。", en: "My motto as a Marine is 'Lazy Justice'." },
    { ko: "철저한 정의는··· 때로 사람을 광기로 몰아세우지. ···널 이 섬에서 구해주기로 했다···. 사우로가 지킨 '씨앗'은 과연 무엇으로 자라날까···.", ja: "徹底的な正義は··· 時として人を狂気に走らせる。···お前をこの島から逃がしてやることにした···。サウロが守った『種』は一体何に育つのか···。", en: "Thorough justice... can sometimes drive a man to madness. ...I've decided to let you escape from this island... What will the 'seed' Saul protected grow up to become, I wonder..." },
    { ko: "가프 씨. 당신의 그런 점을 무척 좋아하니까 나도 지금 하고 싶은 대로 하는 거야!!", ja: "ガープさん。あんたのそういう所が大好きなもんで、おれも今好きなようにやってるんですよ！！", en: "Garp-san. Because I love that exact side of you so much, I'm doing whatever I want right now too!!" },
    { ko: "성가신 적을 키우고 말았네요.", ja: "厄介な敵を育てちまったもんですね。", en: "Looks like we've raised quite a troublesome enemy." },
    { ko: "울지 마라! 자신의 신념을 관철한 사나이의 최후다. 훌륭한 인생을 살다 간 거야. 멋지지 않나?", ja: "泣くな！ 自分の信念を貫き通した男の最期だ。立派な人生を生きて逝ったんだ。カッコいいじゃねェか？", en: "Don't cry! This is the end of a man who stayed true to his convictions. He lived a magnificent life. Isn't that cool?" }
  ];
  const ENEL = [
    { ko: "내가 신이다.", ja: "おれが神だ。", en: "I am God." },
    { ko: "절대로 이길 수 없다고 전 인류가 포기한 '천재(天災)', 그 자체가 바로 나다.", ja: "決して勝てぬと全人類が諦めた『天災』、そのものがおれだ。", en: "I am the very 'natural disaster' itself, which all of humanity has given up on ever defeating." },
    { ko: "──사람은··· '신'을 두려워하는 게 아니다···. '공포'가 바로 '신'인 거야.", ja: "──人は···『神』を恐れるのではない···。『恐怖』こそが『神』なのだ。", en: "──People... do not fear 'God'... 'Fear' itself is 'God'." },
    { ko: "해적왕? 그건 어느 나라의 왕이지...?", ja: "海賊王？ それはどこの国の王だ…？", en: "King of the Pirates? Which country is that the king of...?" },
    { ko: "자아, 가자. '맥심'. 밤하늘에 눈이 부시도록 떠있는 저 신의 세계로···. '페어리 바스'로!!!!", ja: "さあ、行こう。『マクシム』。夜空に眩く浮かぶあの神の世界へ···。『限りない大地（フェアリーヴァース）』へ！！！！", en: "Come now, let us go, 'Maxim'. To that dazzling world of God floating in the night sky... To 'Fairy Vearth'!!!!" }
  ];
  // Edward Newgate (OP17-005 P2), Shanks (OP17-022 P2), Big Mom (OP17-112 P2), Kaido (OP17-062 P2), Akainu (OP16-065 P2),
  const MIHAWK = [
    { ko: "「부드러움」이 없는 검에 강함이 있을 리 없지.", ja: "『柔らかさ』のない剣に強さなどあるものか。", en: "There can be no true strength in a sword that lacks 'gentleness'." },
    { ko: "난 토끼를 사냥하는 데 전력을 쏟아붓는 멍청한 짐승과는 다르다.", ja: "おれは兎を狩るのに全力を出す愚かな獣とは違う。", en: "I am not like those foolish beasts who go all out just to hunt a rabbit." },
    { ko: "안타깝게도 이것보다 작은 검은 갖고 있지 않아서 말이야.", ja: "生憎これより小さい刃物を持ち合わせていなくてな。", en: "Unfortunately, I don't happen to carry any blade smaller than this." },
    { ko: "기억해 두마. 오랜만에 만난 강한 상대··· 그리고 검사로서 예의를 갖추어 세계 최강의 이 흑도로 끝장을 내주마.", ja: "覚えておこう。久しぶりに出会った強者··· そして剣士としての礼儀をもって、世界最強のこの黒刀で沈めてやろう。", en: "I will remember you. A strong opponent I haven't encountered in a long time... And out of courtesy as a swordsman, I shall finish you with this, the world's strongest black blade." },
    { ko: "이 최강의 자리에서 널 기다려 주마!! 사납게 날뛰는 자신의 정신을 가다듬어 이 검을 뛰어넘어 봐라!!! 이 나를 밟고 올라서 봐라!! 롤로노아!!!", ja: "この最強の座で待っていてやる！！ 猛る己の心を整え、この剣を超えてみろ！！！ このおれを超えてみよ！！ ロロノア！！！", en: "I will wait for you at this pinnacle of the strongest!! Temper that wildly raging spirit of yours, and surpass this sword!!! Surpass me!! Roronoa!!!" }
  ];
  const SABO = [
    { ko: "에이스, 루피···!!! 우리는 꼭 바다로 나가자!! 이 나라를 뛰쳐나가, 자유로워지자!!!", ja: "エース、ルフィ···！！！ おれ達は必ず海へ出よう！！ この国を飛び出して、自由になろう！！！", en: "Ace, Luffy...!!! Let's definitely set out to sea!! Let's break out of this country and become free!!!" },
    { ko: "난··· 귀족으로 태어난 게 부끄러워!!!", ja: "おれは··· 貴族に生まれて恥ずかしい！！！", en: "I'm... ashamed of being born a noble!!!" },
    { ko: "장남 둘에 동생 하나. 이상하지만 이 인연은 우리의 보물이지. 루피 녀석은 아직 한참 약하고 울보지만, 우리의 동생이야. 잘 부탁한다.", ja: "長男二人に弟一人。奇妙だがこの絆はおれ達の宝だ。ルフィの奴はまだ全然弱くて泣き虫だけど、おれ達の弟だ。よろしく頼む。", en: "Two eldest brothers and one little brother. It's strange, but this bond is our treasure. Luffy is still way too weak and a crybaby, but he's our little brother. Please take care of him." },
    { ko: "──··· 그 녀석의 의지는 우리가 이어갈 거야!!!", ja: "──··· あいつの意志はおれ達が継いでいくんだ！！！", en: "──... We are the ones who will carry on his will!!!" },
    { ko: "에이스! 잘 받을게. 네 기술···!!! ‘불주먹’!!!", ja: "エース！ もらうぞ。お前の技···！！！ 『火拳』！！！", en: "Ace! I'll gladly inherit it. Your signature move...!!! 'Fire Fist'!!!" },
    { ko: "‘혁명군’으로서 이 길은 내주지 않아!! ······아니, 말이 틀렸군······!! 형으로서다···!!", ja: "『革命軍』としてこの道は通さねェ！！ ······いや、言い間違えた······！！ 兄としてだ···！！", en: "As a member of the 'Revolutionary Army', I won't let you pass!! ......No, I misspoke......!! As his big brother...!!" },
    { ko: "고맙다! 루피! 살아있어 줘서 기뻐!!!", ja: "ありがとう！ ルフィ！ 生きててくれて嬉しい！！！", en: "Thank you, Luffy! I'm so glad you're alive!!!" }
  ];
  const ACE = [
    { ko: "못난 동생을 둬서... 형은 늘 걱정이다. 너희도 이 녀석 때문에 고생이 많겠지만 잘 부탁한다.", ja: "出来の悪い弟を持つと… 兄貴は心配なんだ。お前らもこいつにゃ手がかかるだろうが、よろしく頼む。", en: "Having a hopeless little brother... always keeps a big brother worried. I know he's a handful for you guys too, so please take good care of him." },
    { ko: "··· '힘' 에 굴복하면 사내로 태어난 의미가 없지! 난 결코 인생에 '후회' 는 남기지 않는다···!!! ···알았나, 머저리.", ja: "···『力』に屈したら男に生まれた意味がねェだろう！ おれは決して人生に『くい』は残さない···！！！ ···わかったか、バカ。", en: "...If you yield to 'power', there's no point in being born a man! I will never leave any 'regrets' in my life...!!! ...Got it, you idiot?" },
    { ko: "···난 흰 수염을 왕으로 만든다.", ja: "···おれは白ひげを王にする。", en: "...I'm going to make Whitebeard the King." },
    { ko: "잘 들어, 루피. 우리는 꼭 후회 없이 사는 거다!!! 언젠가 반드시 바다로 나가서!! 뜻대로 살자!! 누구보다도 자유롭게!!!", ja: "いいかルフィ。おれ達は必ずくいのねェように生きるんだ！！！ いつか必ず海へ出て！！ 思い通りに生きよう！！ 誰よりも自由に！！！", en: "Listen well, Luffy. We're definitely going to live without a single regret!!! Someday, we'll set out to sea for sure!! Let's live just the way we want!! Freer than anyone else!!!" },
    { ko: "취소해라···!! 방금 그 말······!! '흰 수염' 은 시대를 만든 대해적이다!!! 이 시대의 이름이!! '흰 수염' 이다!!!", ja: "取り消せよ···！！ 今の言葉······！！ 『白ひげ』は時代を作った大海賊だ！！！ この時代の名が！！ 『白ひげ』だ！！！", en: "Take that back...!! What you just said......!! 'Whitebeard' is a great pirate who created an era!!! The name of this era!! Is 'Whitebeard'!!!" },
    { ko: "악마의 피를 이어받은 나를······!! 사랑해줘서 ······고마워!!!", ja: "鬼の血を引くこのおれを······！！ 愛してくれて ······ありがとう！！！", en: "For loving someone like me, who carries the blood of a demon......!! Thank you...!!!" },
    { ko: "너희들 그거 알아? 술잔을 나누면 '형제'가 될 수 있어. 해적이 될 때, 같은 배의 동료로 못 될 지도 모르지만, 우리 셋은 '형제'란 끈으로 이어져!! 어디서 뭘 하든 이 끈은 끊어지지 않아!! 오늘부터 우리는 형제다!!", ja: "お前ら知ってるか？ 盃を交わすと『兄弟』になれるんだ。海賊になる時、同じ船の仲間になれねェかもしれねェけど、おれ達三人は『兄弟』の絆で結ばれる！！ どこで何をやろうとこの絆は切れねェ！！ 今日からおれ達は兄弟だ！！", en: "Do you guys know? When you exchange sake cups, you can become 'brothers'. When we become pirates, we might not end up crewmates on the same ship, but the three of us will be tied together by the bond of 'brotherhood'!! No matter where we are or what we do, this bond will never break!! From today on, we are brothers!!" }
  ];
  const LUFFY = [
    { ko: "해적왕이···!! 될 테다!!", ja: "海賊王に···！！ おれはなる！！", en: "I'm going to become...!! King of the Pirates!!" },
    { ko: "나는「고무고무」 열매를 먹은 고무인간이다!!", ja: "おれは『ゴムゴムの実』を食ったゴム人間だ！！", en: "I'm a rubber man who ate the 'Gum-Gum Fruit'!!" },
    { ko: "네놈은 대체 동료를 뭘로 보고 있는 거냐!!!", ja: "てめェは一体仲間を何だと思ってんだ！！！", en: "What the hell do you think crewmates even are, you bastard!!!" },
    { ko: "나미!!! 넌 내 동료다!!!", ja: "ナミ！！！ お前は俺の仲間だ！！！", en: "Nami!!! You are my crewmate!!!" },
    { ko: "봐라. 꺾이지 않아. 이게 도대체 어디의 누구의 해적기인지는 모르지만··· 이건 생명을 맹세한. . . . . . 깃발이니까 농담으로 세울 수 있는 게 아니라고!! 너 같은 녀석이 헤실거리며 꺾어도 되는 깃발이 아냐!!!!", ja: "ほらな、折れない。どこの誰の海賊旗かは知らねェけど··· これは命を誓う······旗だから冗談で立ってる訳じゃねェんだぞ！！ お前なんかがヘラヘラ笑ってへし折っていい旗じゃねェんだ！！！！", en: "See? It doesn't break. I don't know whose pirate flag this is... but this is a flag you swear your life upon...... so it's not raised as some kind of joke!! It's not a flag that someone like you gets to snap in half with a stupid grin on your face!!!!" },
    { ko: "좋아! 이제부턴 무슨 일이 일어나도 왼팔의 이게 동료의 표시다.", ja: "よし！ これから何が起こっても左腕のこれが仲間の印だ。", en: "Alright! From now on, no matter what happens, this mark on our left arms is the symbol of our camaraderie." },
    { ko: "로빈, 아직 네 입에선 듣지 못했어. '살고 싶다'고!!! 말해!!!!", ja: "ロビン、まだお前の口から聞いてねェ。『生きたい』って！！！ 言え！！！！", en: "Robin, I haven't heard it from your own mouth yet. Say you want to live!!! Say it!!!!" },
    { ko: "동료가 있어!!!! 조로오!! 나미!!! 우솝!! 상디이!! 쵸파!! 로빈!! 프랑키!! 브룩!!! 나한테는··· 동료가 있어!!", ja: "仲間がいるよ！！！！ ゾロォ！！ ナミ！！！ ウソップ！！ サンジィ！！ チョッパー！！ ロビン！！ フランキー！！ ブルック！！！ おれには··· 仲間がいる！！", en: "I still have my crewmates!!!! Zoro!! Nami!!! Usopp!! Sanji!! Chopper!! Robin!! Franky!! Brook!!! I still... have my crew!!" },
    { ko: "느려.", ja: "遅い。", en: "Too slow." },
    { ko: "상디, ──네가 없으면···!! 난 해적왕이 될 수 없어!!!!", ja: "サンジ、──お前がいねェと···！！ おれは海賊王になれねェ！！！！", en: "Sanji, ──without you...!! I can't become King of the Pirates!!!!" }
  ];
  const SHIRAHOSHI = [
    { ko: "당신도 저의 목숨을 빼앗으러 오셨군요!!! 하지만 전혀 두렵지 않아요!!! 저는 넵튠의 딸이니까요!!! 두려움 따위.....!!", ja: "あなた様もわたくしの命を奪いに来られたのですね！！！ でもちっとも怖くありませんわ！！！ わたくしはネプチューンの娘ですから！！！ 恐怖など………！！", en: "You have come to take my life as well, haven't you!!! Yet I am not afraid at all!!! For I am Neptune's daughter!!! Fear means nothing to me.....!!" },
    { ko: "다시 돌아왔을 때는 울보라는 별명 고칠 수 있도록 노력할 테니 또 데리고 산책을 가주세요.", ja: "また戻ってこられました時には、泣き虫というあだ名を直せるよう努力いたしますので、またお散歩に連れて行ってくださいませ。", en: "When you return again, I will try my very best to get rid of my 'crybaby' nickname, so please take me out for a walk once more." },
    { ko: "제 타입이 아니에요.", ja: "タイプではありませんので。", en: "You're just not my type." },
    { ko: "어머님께서 슬퍼하십니다......!! 어머님과 나눈... 마지막 약속이니까요.........!! 범인님께서 어떠한 곳의 어떠한 분일지라도 결코 증오해서는 아니 된다고.........!!", ja: "お母様が悲しまれます……！！ お母様と交わした… 最後の約束ですから………！！ 犯人様がどこのどなたであっても、決して憎んではならぬと………！！", en: "Mother will be saddened......!! Because it was... the final promise I made with Mother.........!! That no matter where the culprit is from or who they may be, I must never hate them.........!!" }
  ];
  const KOBY = [
    { ko: "난! 해군 장교가 될 사람이야!!", ja: "おれは！ 海軍将校になる男だ！！", en: "I'm! Going to become a Marine officer!!" },
    { ko: "루피 씨!! 우리, 꼭 그곳에서 다시 만나죠!!! 다시 만날 때 전 당신을 체포하겠습니다!! 더욱 더 강해져서!! 전 언젠가!! 해군의··· 대···!!! '대장' 자리에 오르고 말 겁니다!!!", ja: "ルフィさん！！ おれ達、必ずそこでまた会いましょう！！！ 次会う時はおれがあなたを捕まえます！！ もっともっと強くなって！！ おれはいつか！！ 海軍の··· 大···！！！ 『大将』になってみせます！！！", en: "Luffy-san!! Let's definitely meet again out there!!! Next time we meet, I will be the one to arrest you!! I'll get stronger and stronger!! Someday, I'm going to become... a Marine... Ad...!!! An 'Admiral'!!!" },
    { ko: "그마아아안~~~~!!!! 이제 멈추자구요!!! 앞으로 쓰러져 갈 병사들은·········!!! 완전히!!! 바보 천치 아니겠습니까?!!", ja: "やめろォォォォ~~~~！！！！ もうやめましょうよ！！！ これから倒れていく兵士達は·········！！！ まるで！！！ バカじゃないですか？！！", en: "Stooooop~~~~!!!! Let's stop this right now!!! The soldiers who are going to keep falling from here on out.........!!! Aren't they just!!! Complete fools?!!" },
    { ko: "전 남들보다 싸움에 재능이 없으니까 10배로는 안돼요!! 남들의 100배, 200배!! 더욱 훈련하지 않으면!! 누군가를 지키는 해병이 될 수 없어요!!", ja: "おれは人より戦いの才能がないから10倍じゃダメなんです！！ 人の100倍、200倍！！ もっと訓練しなきゃ！！ 誰かを守る海兵になれないんです！！", en: "Since I have less talent for fighting than anyone else, ten times harder isn't enough!! One hundred, two hundred times harder than everyone else!! If I don't train even more than that!! I'll never become a Marine who can protect people!!" },
    { ko: "루피 씨... 저는...... 당신의 꿈을 저지해야만 해요!!!", ja: "ルフィさん… おれは…… あなたの夢を阻止しなきゃならないんです！！！", en: "Luffy-san... I...... have to put a stop to your dream!!!" },
    { ko: "어니스티.... 임팩트!!!", ja: "実直拳骨（オネスティ・インパクト）！！！", en: "Honesty.... Impact!!!" }
  ];
  const UTA = [
    { ko: "나왔다, 억지부리기!", ja: "出た、負け惜しみ！", en: "There it is, being a sore loser!" },
    { ko: "알고 있어, 알고 있어 모두들. 내가 모두가 행복해질 수 있는 신시대를 만들어 줄게.", ja: "分かってる、分かってるよみんな。私がみんなが幸せになれる新時代を作ってあげる。", en: "I know, I know, everyone. I'll create a New Era where everyone can be happy." },
    { ko: "나한텐 용기가 부족했던 거야... 이걸 쓸 용기가... 하지만 이제 망설이지 않아!!", ja: "私には勇気が足りなかったんだ… これを使う勇気が… でももう迷わない！！", en: "I just didn't have enough courage... the courage to use this... But I won't hesitate anymore!!" },
    { ko: "...샹크스 때문이야... 난 샹크스를... 친아버지처럼 여기고 있었다고!!!", ja: "…シャンクスのせいだよ… 私はシャンクスを… 本当のお父さんみたいに思ってたのに！！！", en: "...It's all because of Shanks... Even though I thought of Shanks... just like my real father!!!" },
    { ko: "샹크스... 언젠간 말했었지? 내 노래엔 모두를 행복하게 만들 힘이 있다고... 난... 빨간 머리 해적단의 음악가, 우타야...!", ja: "シャンクス… いつか言ってくれたよね？ 私の歌にはみんなを幸せにする力があるって… 私は… 赤髪海賊団の音楽家、ウタだよ…！", en: "Shanks... You told me once, didn't you? That my singing has the power to make everyone happy... I am... Uta, the musician of the Red Hair Pirates...!" },
    { ko: "내게도 소중한 모자... 언젠가 분명 이 모자에 어울리는 사내가 되어줘", ja: "私にとっても大切な帽子… いつかきっとこの帽子に似合う男になってね。", en: "It's a hat that's precious to me too... Someday, make sure you become a man worthy of this hat." }
  ];
  const CHOPPER = [
    { ko: "···닥터, 나 의사가 되고 싶어···!!! 의사가 되는 거··· 가르쳐 줘···!!! 순록도··· 될 수 있을까?", ja: "···ドクター、おれ医者になりてェ···！！！ 医者になるの··· 教えてくれ···！！！ トナカイでも··· なれるかな？", en: "...Doctor, I want to become a doctor...!!! Teach me... how to become a doctor...!!! Can a reindeer... become one too?" },
    { ko: "의사가··· 되는 법을···가르쳐 줘요···!!! 내가 '만병통치약'이 될 거야!!! 뭐든지 고칠 수 있는 의사가 될 거야!!! 왜냐면··· 왜냐면 이 세상에··· 고칠 수 없는 병은 없으니까!!!!", ja: "医者に··· なる方法を··· 教えてくれェ···！！！ おれが『万能薬』になるんだ！！！ 何でも治せる医者になるんだ！！！ だって··· だってこの世に··· 治せない病気はないんだから！！！！", en: "Teach me... how to become a doctor...!!! I'm going to become the 'panacea'!!! I'll become a doctor who can cure anything!!! Because... because there's no disease in this world... that can't be cured!!!!" },
    { ko: "내 이름은 '토니토니 쵸파'!!! 세상에서 제일 위대한 의사가 지어준 이름이다!!!!", ja: "おれの名前は『トニートニー・チョッパー』！！！ 世界で一番偉大な医者がつけてくれた名前だ！！！！", en: "My name is 'Tony Tony Chopper'!!! It's the name given to me by the greatest doctor in the world!!!!" },
    { ko: "해골 깃발을 내건 사내에게 불가능은 없다고 ···다시 한 번만 말해줘, 닥터!!!", ja: "ドクロの旗を掲げた男に不可能はねェって ···もう一度だけ言ってくれ、ドクター！！！", en: "Tell me just one more time, Doctor... that nothing is impossible for a man who raises the skull and crossbones!!!" }
  ];
  const SANJI = [
    { ko: "요리사란 먹고 싶어 하는 녀석들에게 음식을 만들어 준다!!! 그러면 그만 아니겠어!!!", ja: "コックってのは腹減った奴に飯を食わしてやるもんだ！！！ それだけでいいじゃねェか！！！", en: "A cook's job is to feed anyone who's hungry!!! Isn't that all there is to it?!" },
    { ko: "···오너 제프!!! ···오랫동안! 빌어먹게 신세 많이 졌습니다! 이 은혜는 평생···! 잊지 않겠습니다!!", ja: "···オーナーゼフ！！！ ···長い間！ くそお世話になりました！！ このご恩は一生···！ 忘れません！！", en: "...Owner Zeff!!! ...For all this time! Thank you so damn much for everything!! I will never forget this debt... for the rest of my life!!" },
    { ko: "또 만나자! 이 빌어먹을 놈들아!", ja: "また会おうぜ！ くそ野郎共！", en: "Let's meet again! You damn bastards!" },
    { ko: "난 올블루를 찾기 위해···", ja: "おれはオールブルーを見つける為に···", en: "In order to find the All Blue..." },
    { ko: "레이디는 부드럽게 다뤄야 된다고.", ja: "レディは優しく扱うもんだぜ。", en: "A lady should always be treated gently." },
    { ko: "여자의··· 눈물이 떨어지는 소리가 났다.", ja: "女の··· 涙の落ちる音がした。", en: "I heard the sound... of a woman's tears falling." }
  ];
  const USOPP = [
    { ko: "난 이 마을에 군림하는 대해적단을 이끄는 우솝!!! 사람들은 날 칭송하며 말하기를 캡틴 우솝이라 부르지!! 이 마을을 습격할 생각이라면 관두는 게 좋을 거다. 이 몸의 8,000명의 부하들이 가만있지 않을 테니깐!!", ja: "おれはこの村に君臨する大海賊団を率いるウソップ！！！ 人はおれを称えてキャプテン・ウソップと呼ぶ！！ この村を襲うつもりならやめた方がいい。このおれの8,000人の部下達が黙っちゃいねェからな！！", en: "I am Usopp, leader of the great pirate crew that reigns over this village!!! People praise me and call me Captain Usopp!! If you're thinking of attacking this village, you'd better forget it. Because my 8,000 followers won't stand for it!!" },
    { ko: "난 긍지 높은 사나이다!! 그 높은 긍지 때문에 사람들은 날 「긍지의 우솝」이라 부를 정도로 말이다!!", ja: "おれは誇り高き男だ！！ その高い誇りゆえに人はおれを『誇りのウソップ』と呼ぶほどにな！！", en: "I am a man of great pride!! So much so that people call me 'Usopp the Proud'!!" },
    { ko: "나··· 나··· 난 용감한 바다의 전사가 되기 위해!!", ja: "お··· お··· おれは勇敢なる海の戦士になる為に！！", en: "I... I... In order for me to become a brave warrior of the sea!!" },
    { ko: "내 이름은, '저격왕'!!!!", ja: "おれの名は、『そげキング』！！！！", en: "My name is 'Sogeking'!!!!" },
    { ko: "··제발, 너희들과 함께 있게 해 줘!!! 한 번만 더!! 날 동료로 받아들여 줘!!!", ja: "··頼む、お前達と一緒にいさせてくれ！！！ もう一度だけ！！ おれを仲間に入れてくれ！！！", en: "..Please, let me stay with you guys!!! Just one more time!! Take me back as your crewmate!!!" }
  ];
  const NIKA = [
    { ko: "내가 하고 싶던 거 전부 할 수 있어···!! 좀 더 싸울 수 있겠네. 심장 소리도 재밌고!! 이게 내 최고 지점이야·········!! 이거다···!!! '기어 5'!!!", ja: "おれのやりたかった事全部できる···！！ もう少し戦えそうだ。心臓の音も面白ェし！！ これがおれの最高地点だ·········！！ これだ···！！！ 『ギア5（フィフス）』！！！", en: "I can do everything I've ever wanted to do...!! Looks like I can keep fighting a little longer. Even my heartbeat sounds hilarious!! This is my peak.........!! This is it...!!! 'Gear Fifth'!!!" },
    { ko: "친구가······!!! 배불리!!! 밥을 먹을 수 있는~~!!! 세계!!!", ja: "友達が······！！！ 腹いっぱい！！！ 飯を食える〜〜！！！ 世界！！！", en: "A world... where my friends...!!! Can eat... as much food as they want~~!!!" },
    { ko: "나는 몽키 D. 루피. 너희를 뛰어넘어······ '해적왕'이 될 남자다!!!", ja: "おれはモンキー・D・ルフィ。お前らを超えて······ 『海賊王』になる男だ！！！", en: "I am Monkey D. Luffy. The man who will surpass you guys... and become 'King of the Pirates'!!!" },
    { ko: "키자루!! 우리는 2년 전보다 100배는 강하다구.", ja: "黄猿！！ おれ達は2年前より100倍強ェんだぞ。", en: "Kizaru!! We're a hundred times stronger than we were two years ago, you know." },
    { ko: "'패왕색'도······ 휘감을 수 있는 거지······?!", ja: "『覇王色』も······ 纏えるんだな······？！", en: "You can coat things... in 'Color of the Supreme King' too, right......?!" }
  ];
  const ZORO = [
    { ko: "넌 악마의 자식이냐… 아무렴 어떠냐… 여기서 죽을 바에야 어디 한 번 돼 보자 이거야…. 해적이!!!", ja: "お前悪魔の子か… どうでもいいや… ここで死ぬくらいならいっそのことなってやろうじゃねェか…. 海賊に！！！", en: "Are you the devil's son or something... Whatever... If the alternative is dying right here, then I might as well become one.... A pirate!!!" },
    { ko: "등짝의 상처는 검사의 수치다.", ja: "背中の傷は剣士の恥だ。", en: "Scars on the back are a swordsman's shame." },
    { ko: "난 이제!! 두 번 다시 패배하지 않을 테다!!!! 저 자를 이기고 대검호가 되는 그날까지 절대로 두 번 다시 난 지지 않을 거라고!!!! 불만 있나? 해적왕!", ja: "おれはもう！！ 二度と敗けねェから！！！！ あいつに勝って大剣豪になる日まで、絶対にもうおれは敗けねェ！！！！ 文句あるか？ 海賊王！", en: "I will never!! Lose again!!!! Until the day I defeat him and become the greatest swordsman, I will never be defeated again!!!! Any objections? King of the Pirates!" },
    { ko: "마음에 들었어!!! 이걸로 하지!!! 그럼 이렇게 하지 내 '운'과…… 이 녀석의 '저주'…. 어느 쪽이 더 센 지 시험해 보자고….", ja: "気に入った！！！ これにする！！！ じゃあこうしよう、おれの『運』と…… こいつの『呪い』…. どっちが強ェか試してみようぜ….", en: "I like it!!! I'll take this one!!! Then let's do this—my 'luck' versus...... this thing's 'curse'.... Let's test which one is stronger...." },
    { ko: "…아무 일도!!! 없었다…!!!!", ja: "…なにも！！！ なかっ…た…！！！！", en: "...Nothing... happened at all...!!!!" },
    { ko: "되어주겠다 이거야. 지옥의 왕이!!!", ja: "なってやろうじゃねェか。地獄の王に！！！", en: "Then I'll become it. The King of Hell!!!" },
    { ko: "미안하지만 우리 선장은 바쁜 몸이거든… 네깟 놈의 상대는 나 정도면 충분하다 이 말이야.", ja: "悪いがおれ達の船長は忙しい身でな… てめェ程度の相手はおれで十分だって言ってんだ。", en: "Sorry, but our captain is a busy man... I'm saying someone like me is more than enough to handle the likes of you." }
  ];
  const LAW = [
    { ko: "'D'는 반드시 또 폭풍우를 부른다···", ja: "『D』は必ずまた嵐を呼ぶ···", en: "'D' will surely bring forth a storm once again..." },
    { ko: "내가 죽을 때까지 벌이는 모든 게 코라 씨가 남긴 흔적이야!", ja: "おれが死ぬまでにやる事全てが、コラさんの残した足跡だ！", en: "Everything I do until the day I die is nothing more than the footprints Cora-san left behind!" },
    { ko: "너희의 시대는 끝이다!!!", ja: "お前達の時代は終わりだ！！！", en: "Your era is over!!!" },
    { ko: "'사황' 한 명을···!!! 끌어내릴 '묘책'이 있다.", ja: "『四皇』一人を···！！！ 引きずり降ろす『策』がある。", en: "I have a 'plan'...!!! To take down one of the 'Four Emperors'." },
    { ko: "안달하지 마라, '원피스'는 달아나지 않아··· 차지해야 할 자리는··· 반드시 빼앗는다!!!", ja: "焦るな、『ひとつなぎの大秘宝（ワンピース）』は逃げねェ··· 奪うべき座は··· 必ず奪う！！！", en: "Don't be impatient, the 'One Piece' isn't going anywhere... The throne that must be claimed... we will take it without fail!!!" }
  ];
  const KID = [
    { ko: "균형이 무너진 지금, 어떤 일이 벌어질지 모르지!! 시작되는 거라구!!! 아무도 본 적 없는 '새로운 시대'가!!!", ja: "均衡が崩れた今、何が起こるか分からねェぞ！！ 始まるんだ！！！ 誰も見たことのねェ『新しい時代』が！！！", en: "Now that the balance has crumbled, there's no telling what's going to happen!! It's beginning!!! A 'New Era' that no one has ever seen before!!!" },
    { ko: "'낙원'? 따뜻한 가정을 말하냐···? 죽느냐 사느냐!!! 그런 각오도 없는 놈들이 이 바다에 오지 말란 말이다!!!", ja: "『楽園』？ 温かい家庭のことか···？ 生きるか死ぬか！！！ そんな覚悟もねェ奴らがこの海に来るんじゃねェってんだ！！！", en: "'Paradise'? Are you talking about some cozy home...? Live or die!!! Guys who don't even have that kind of resolve have no business coming out onto this sea!!!" },
    { ko: "너희들의 시대는 끝났다!", ja: "お前達の時代は終わった！", en: "Your era is over!" },
    { ko: "깨끗이 단념할 줄 모르는 '황제'구만···!!! 도와주마, 너의 지옥행을!!!", ja: "往生際の悪い『皇帝』だ···！！！ 手伝ってやるよ、てめェの地獄行きを！！！", en: "You're an 'Emperor' who just doesn't know when to give up...!!! Let me give you a hand with your trip to hell!!!" },
    { ko: "상대가 누구든 간에 알 바냐!! 10초 만에 전멸시켜주지!!!", ja: "相手が誰だろうと知ったことか！！ 10秒で全滅させてやる！！！", en: "What do I care who the opponent is!! I'll wipe them all out in ten seconds!!!" }
  ];
  const NAMI = [
    { ko: "난 해적 전문 도둑!! 나미라고 해. 나랑 손잡지 않을래?", ja: "あたしは海賊専門の泥棒！！ ナミって言うの。あたしと手を組まない？", en: "I'm a thief who specializes in robbing pirates!! The name's Nami. Wanna team up with me?" },
    { ko: "루피···. 도와줘···.", ja: "ルフィ···。助けて···。", en: "Luffy... Help me..." },
    { ko: "난 세계지도를 그리기 위해서!!", ja: "あたしは世界地図を描く為に！！", en: "In order for me to draw a map of the world!!" },
    { ko: "네가 '사황'의 뭔지는 몰라도!! 루피는 '해적왕'이 될 남자야!!!!", ja: "あんたが『四皇』の何だか知らないけど！！ ルフィは『海賊王』になる男よ！！！！", en: "I don't care what part of the 'Four Emperors' you are!! Luffy is the man who will become 'King of the Pirates'!!!!" },
    { ko: "루피는······ '해적왕'이······ 될 거예요···. 반드시·········.", ja: "ルフィは······ 『海賊王』に······ なるわ···。必ず·········。", en: "Luffy... is going to become... 'King of the Pirates'... Without fail........." },
    { ko: "이 싸움··· 절대로··· 질 수 없어!! 보물을 위해서···", ja: "この戦い··· 絶対に··· 負けられない！！ 宝の為に···", en: "This fight... I absolutely... cannot lose!! For the sake of our treasure..." }
  ];
  // Luffy at Enies Lobby, the moment of Gear Second
  const GEAR2 = [
    { ko: "빼앗긴 동료를, 되찾아왔을 뿐이야!!!!", ja: "奪われた仲間を、取り戻しに来ただけだ！！！！", en: "We just came to take back the crewmate you stole from us!!!!" },
    { ko: "...고무고무 제트 게틀링건!!!", ja: "…ゴムゴムの ジェット銃乱打（ガトリング）！！！", en: "...Gum-Gum Jet Gatling!!!" },
    { ko: "나에겐 강함따위 없어도 함께 있길 바라는 동료가 있기 때문에, 내가 누구보다 강해지지 못하면 녀석들을 모두 잃게 돼.", ja: "おれには強くなくても一緒にいてほしい仲間がいるから、おれが誰よりも強くならなきゃそいつらをみんな失っちまう。", en: "Because I have crewmates who aren't strong yet whom I still want by my side, if I don't become stronger than anyone else, I'll lose every single one of them." },
    { ko: "누구도 잃어버리지 않기 위해서. 누구도 멀리 가지 못하게 하기 위해서.", ja: "誰も失わないように。誰も遠くへ行かないように。", en: "So that I never lose anyone. So that no one ever goes far away from me." },
    { ko: "너는 이제, 나를 따라오지 못해. 내 기술은 모두 한단계씩 진화한다, 기어 세컨드.", ja: "お前はもう、おれについて来れねェ。おれの技はみんな一段階進化する、ギア2（セカンド）。", en: "You won't be able to keep up with me anymore. All of my techniques evolve one step further—Gear Second." },
    { ko: "나는 여기서 너희들과 만나서 다행이야. 덕분에 난 동료들을 잃지 않고 나갈수 있어. 나는 아직 동료를 지킬 수 있어.", ja: "おれはここでお前らに会えてよかった。おかげでおれは仲間を失わずに済む。おれはまだ仲間を守れる。", en: "I'm glad I ran into you guys here. Thanks to you, I'll be able to keep going without losing my crew. I can still protect my friends." }
  ];
  // Kizaru (OP16-073 P2), Kuzan (OP16-063 P2), Enel (OP15-118 P2), Mihawk (OP14-119 P2), Sabo (OP13-120 P2), Ace
  // (OP13-119 P2) and Luffy (OP13-118 P2) carve the same way, each in their own flash instead of Robin's teal: blood red
  // for Whitebeard, Shanks's hair red, Big Mom's candy pink, Kaido's dragon violet, Akainu's magma red, Kizaru's light
  // gold, Kuzan's ice blue, Enel's bright sky blue, Mihawk's blade green, Sabo's navy, Ace's fire orange, Luffy's vest red,
  // the pinks of Shirahoshi's hair (EB05-014 P2) and Koby's (EB04-044 P2), and scarlet for Uta (EB03-061 P2)
  // and Gear Second Luffy (EB02-061 P2), and the pink of Chopper's hat (EB01-006 P2),
  // and a clear sky blue for Sanji (OP06-119 P3). The Best vol.1 reprints (prb01) of Shanks, Chopper, Ace and Sabo speak
  // the same lines in the same flash as their first cards; Sogeking (OP03-122_r1) there speaks Usopp's, in yellow-green, Zoro (OP06-118_r1) his own in green, Law (OP05-069_r1) in sky blue, Kid (OP05-074_r2) in violet, Nami (OP01-016 P7) in orange,
  // and Gear Fifth Luffy (OP05-119_r2) his own, each letter cut in plain white (`white`)
  const QUOTE_CARDS = {
    eb01: { 'EB01-006 P2': { lines: CHOPPER, flash: '#f0568f' } },
    eb02: { 'EB02-061 P2': { lines: GEAR2, flash: '#ee4035' } },
    eb03: { 'EB03-061 P2': { lines: UTA, flash: '#ee4035' } },
    eb04: { 'EB04-044 P2': { lines: KOBY, flash: '#ee5f93' } },
    eb05: { 'EB05-014 P2': { lines: SHIRAHOSHI, flash: '#f2689c' } },
    prb01: { 'OP01-120_r2': { lines: SHANKS, flash: '#d8262e' }, 'EB01-006_r1': { lines: CHOPPER, flash: '#f0568f' }, 'OP02-013_r1': { lines: ACE, flash: '#ee7a1a' }, 'OP04-083_r1': { lines: SABO, flash: '#24408e' },
      'OP03-122_r1': { lines: USOPP, flash: '#7ab51d' }, 'OP06-118_r1': { lines: ZORO, flash: '#1f8f3f' }, 'OP05-069_r1': { lines: LAW, flash: '#35b4ec' },
      'OP05-074_r2': { lines: KID, flash: '#8a3fd1' }, 'OP01-016 P7': { lines: NAMI, flash: '#f0811a' }, 'OP05-119_r2': { lines: NIKA, flash: '#fff', white: true } },
    prb02: { 'OP06-119 P3': { lines: SANJI, flash: '#2f9fe8' } },
    op18: { 'OP18-031 P2': { lines: ROBIN, flash: '#22a88c' } },
    op13: { 'OP13-120 P2': { lines: SABO, flash: '#24408e' }, 'OP13-119 P2': { lines: ACE, flash: '#ee7a1a' }, 'OP13-118 P2': { lines: LUFFY, flash: '#d8262e' }, 'OP13-118 P3': { lines: LUFFY, flash: '#c61c28', fire: true },
      'OP13-119 P3': { lines: ACE, flash: '#de6510', fire: true }, 'OP13-120 P3': { lines: SABO, flash: '#24408e', fire: true } },
    op14: { 'OP14-119 P2': { lines: MIHAWK, flash: '#1f9a4a' } },
    op15: { 'OP15-118 P2': { lines: ENEL, flash: '#3db8ee' } },
    op16: { 'OP16-065 P2': { lines: AKAINU, flash: '#d0301c' }, 'OP16-073 P2': { lines: KIZARU, flash: '#d9a514' }, 'OP16-063 P2': { lines: KUZAN, flash: '#2f86d8' } },
    op17: { 'OP17-005 P2': { lines: WHITEBEARD, flash: '#c81e2c' }, 'OP17-022 P2': { lines: SHANKS, flash: '#d8262e' }, 'OP17-112 P2': { lines: BIGMOM, flash: '#ec4f9a' }, 'OP17-062 P2': { lines: KAIDO, flash: '#8a3fd1' } },
  };
  const quotesOf = (code, set) => set ? (QUOTE_CARDS[set] || {})[code] : Object.values(QUOTE_CARDS).map(m => m[code]).find(Boolean);
  /* --- Burning quotes (a QUOTE_CARDS entry with `fire`: Luffy, Ace and Sabo, OP13-118/119/120 P3, the flame-framed prints; `flash` is the
     colour the line ends in). The line is not
     tinted but burnt, pixel by pixel: a fire front runs along it with a ragged, noise-eaten edge, and every pixel of ink
     goes through the same life after the front reaches it: white-hot, orange, then straight to grey ash. The ash goes on
     smouldering: a few embers breathe in it, and a thin glowing line creeps through, eating it away. Then the card's colour, cut in
     hot and cooling to the final ink with a soft inner shadow, as if pressed in. Low flames (a small heat field, fed only
     by the pixels now burning) lick up from the letters; embers, ash flakes and a thread of smoke lift off them. */
  const BURN = { ash: 430, eat: 800, red: 2050, end: 2650, ragged: 300 };   // ms after the front reaches a pixel
  const burnRamps = {};
  const burnRamp = hex => burnRamps[hex] || (burnRamps[hex] = (() => {
    const ink = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)), warm = ink.map(v => Math.min(255, v * 1.15));
    const K = [[0, 255, 240, 190, 0], [60, 255, 226, 140, 255], [170, 255, 150, 40, 255], [300, 226, 84, 30, 255], [BURN.ash, 82, 78, 77, 255],
      [1000, 94, 90, 89, 252], [BURN.red - 60, 122, 117, 115, 230], [BURN.red + 60, 255, 96, 44, 255], [BURN.red + 280, ...warm, 255], [BURN.end, ...ink, 255]];
    const lut = new Uint8Array((BURN.end / 10 + 1) * 4);
    for (let i = 0, k = 0; i <= BURN.end / 10; i++) {
      while (k < K.length - 2 && i * 10 > K[k + 1][0]) k++;
      const a = K[k], b = K[k + 1], f = Math.min(1, (i * 10 - a[0]) / (b[0] - a[0]));
      for (let c = 0; c < 4; c++) lut[i * 4 + c] = a[c + 1] + (b[c + 1] - a[c + 1]) * f;
    }
    return lut;
  })());
  // flame colours by heat: clear, dark red, orange, pale yellow at the root
  const flameRamp = (() => {
    const K = [[0, 190, 40, 14, 0], [.16, 206, 44, 14, 22], [.36, 232, 78, 18, 135], [.62, 250, 138, 32, 205], [.85, 255, 196, 84, 222], [1, 255, 232, 160, 215]];
    const lut = new Uint8Array(256 * 4);
    for (let i = 0, k = 0; i < 256; i++) {
      while (k < K.length - 2 && i / 255 > K[k + 1][0]) k++;
      const a = K[k], b = K[k + 1], f = (i / 255 - a[0]) / (b[0] - a[0]);
      for (let c = 0; c < 4; c++) lut[i * 4 + c] = a[c + 1] + (b[c + 1] - a[c + 1]) * f;
    }
    return lut;
  })();
  let burnTex = null;                                        // 256 x 256 tiling noise, 0..1, built the first time it is needed
  function burnNoise() {
    if (burnTex) return burnTex;
    const N = 256, t = new Float32Array(N * N);
    for (const [cells, amp] of [[16, .55], [32, .3], [64, .15]]) {
      const g = Float32Array.from({ length: cells * cells }, Math.random), s = N / cells, sm = v => v * v * (3 - 2 * v);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const gx = x / s, gy = y / s, x0 = gx | 0, y0 = gy | 0, fx = sm(gx - x0), fy = sm(gy - y0), x1 = (x0 + 1) % cells, y1 = (y0 + 1) % cells;
        const a = g[y0 * cells + x0], b = g[y0 * cells + x1], c = g[y1 * cells + x0], d = g[y1 * cells + x1];
        t[y * N + x] += amp * (a + (b - a) * fx + (c + (d - c) * fx - a - (b - a) * fx) * fy);
      }
    }
    let lo = 1, hi = 0;
    for (const v of t) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
    for (let i = 0; i < t.length; i++) t[i] = (t[i] - lo) / (hi - lo);
    return (burnTex = t);
  }
  // one line, ready to burn: its ink pixels with the moment the front reaches each, and the heat field over it
  function burnLine(el, size, step, hex) {
    const dpr = Math.min(devicePixelRatio || 1, 2), st = getComputedStyle(el), v = el.classList.contains('is-v');
    const box = el.getBoundingClientRect(), pl = size * .7, pt = size * 1.7, pb = size * .45;
    const W = Math.ceil((box.width + pl * 2) * dpr), H = Math.ceil((box.height + pt + pb) * dpr);
    const cvs = document.createElement('canvas');
    cvs.width = W; cvs.height = H;
    cvs.style.cssText = `left:${-pl}px;top:${-pt}px;width:${W / dpr}px;height:${H / dpr}px`;
    const ink = document.createElement('canvas'); ink.width = W; ink.height = H;
    const c = ink.getContext('2d', { willReadFrequently: true });
    c.scale(dpr, dpr); c.font = `${st.fontWeight} ${size}px ${st.fontFamily}`; c.fillStyle = '#000';
    const m = c.measureText('가A'), asc = m.fontBoundingBoxAscent || size * .88, desc = m.fontBoundingBoxDescent || size * .24;
    const glyphs = [...el.querySelectorAll('span')].map(s => {
      const r = s.getBoundingClientRect(), ch = s.textContent, g = { x: r.left - box.left + pl, y: r.top - box.top + pt, w: r.width, h: r.height, at: parseFloat(s.style.getPropertyValue('--d')) };
      if (!v) { c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText(ch, g.x, g.y + g.h * asc / (asc + desc)); return g; }
      // upright Japanese: long marks, dots and brackets turn with the line; commas and small kana sit up and to the right
      c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.translate(g.x + g.w / 2, g.y + g.h / 2);
      if (/[ー─―—…‥·〜～「」『』（）()]/.test(ch)) c.rotate(Math.PI / 2);
      else if (/[、。]/.test(ch)) c.translate(size * .58, -size * .58);
      else if (/[ぁぃぅぇぉっゃゅょァィゥェォッャュョ]/.test(ch)) c.translate(size * .1, -size * .1);
      c.fillText(ch, 0, 0); c.restore();
      return g;
    });
    const src = c.getImageData(0, 0, W, H).data, took = new Uint8Array(W * H), tex = burnNoise();
    const coarse = 60 / (size * dpr), fine = 120 / (size * dpr), ox = Math.random() * 256, oy = Math.random() * 256;
    const tx = (x, y, k) => tex[((y * k + oy) & 255) * 256 + ((x * k + ox) & 255)];
    for (const g of glyphs) {
      const e = size * .16, x0 = Math.max(0, (g.x - e) * dpr | 0), x1 = Math.min(W, (g.x + g.w + e) * dpr | 0), y0 = Math.max(0, (g.y - e) * dpr | 0), y1 = Math.min(H, (g.y + g.h + e) * dpr | 0);
      const idx = [], t0 = [], n2 = [], sh = [], off = Math.max(1, size * dpr * .05), sp = Math.max(1, off * .7);
      const ink = (x, y) => { const X = Math.round(x), Y = Math.round(y); return X < 0 || Y < 0 || X >= W || Y >= H ? 0 : src[(Y * W + X) * 4 + 3]; };
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const i = y * W + x;
        if (src[i * 4 + 3] < 8 || took[i]) continue;
        took[i] = 1; idx.push(i);
        t0.push((v ? (y - y0) / (y1 - y0) : (x - x0) / (x1 - x0)) * step + tx(x, y, coarse) * BURN.ragged);
        n2.push(tx(x + 91, y + 37, fine));
        let c9 = 0;                                            // how much of the ink just above is missing: the shade under the upper edge
        for (let v9 = -1; v9 < 2; v9++) for (let u9 = -1; u9 < 2; u9++) c9 += ink(x - off * .35 + u9 * sp, y - off + v9 * sp);
        sh.push(1 - c9 / 2295);
      }
      g.idx = Int32Array.from(idx); g.t0 = Float32Array.from(t0); g.n2 = Float32Array.from(n2); g.sh = Float32Array.from(sh); g.done = !idx.length;
    }
    const cell = Math.max(1.5, size / 15), fw = Math.ceil(W / dpr / cell), fh = Math.ceil(H / dpr / cell) + 2;
    const flame = document.createElement('canvas'); flame.width = fw; flame.height = fh;
    const text = document.createElement('canvas'); text.width = W; text.height = H;
    const img = c.createImageData(W, H), fctx = flame.getContext('2d');
    el.appendChild(cvs);
    return { el, cvs, ramp: burnRamp(hex), ctx: cvs.getContext('2d'), text, tctx: text.getContext('2d'), img, src, glyphs, W, H, dpr, size, pl, pt, cell, fw, fh,
      heat: new Float32Array(fw * fh), next: new Float32Array(fw * fh), flame, fctx, fimg: fctx.createImageData(fw, fh), t: performance.now(), hot: true };
  }
  function burnStep(b, now, sparks, room) {
    const T = now - b.t, px = b.img.data, { W, dpr, cell, fw, fh, src, ramp } = b, k = cell * dpr;
    let alive = false;
    const X = b.el.offsetLeft - b.pl, Y = b.el.offsetTop - b.pt;
    for (const g of b.glyphs) {
      if (g.done) continue;
      alive = true;
      const age0 = T - g.at;
      if (age0 < 0) continue;
      if (age0 > BURN.end + BURN.ragged + 140) g.done = true;
      const n = g.idx.length, flick = now * .012;
      for (let j = 0; j < n; j++) {
        const a = age0 - g.t0[j];
        if (a < 0) continue;
        const i = g.idx[j], p = i * 4, q = (Math.min(BURN.end, a) / 10 | 0) * 4, f = g.n2[j];
        let R0 = ramp[q], G0 = ramp[q + 1], B0 = ramp[q + 2], A0 = ramp[q + 3] / 255;
        if (a > 260 && a < BURN.red + 40) {
          const eat = (a - BURN.eat) / (BURN.red - BURN.eat) * .74, pulse = .62 + .38 * Math.sin(flick * .7 + f * 46);
          let e = 0;
          if (a > BURN.eat && f < eat) A0 *= .1;                // already eaten
          else if (a > BURN.eat && f < eat + .13) e = Math.sqrt(1 - (f - eat) / .13) * (.78 + .22 * pulse);   // the glowing line
          else if (f > .57) e = Math.min(1, (f - .57) * 7) * pulse * Math.min(1, (a - 260) / 160) * Math.max(0, 1 - (a - 700) / 1100);   // embers left in the ash
          if (e > 0) { const c = e * e; R0 += (222 + 33 * c - R0) * e; G0 += (52 + 108 * c - G0) * e; B0 += (14 + 46 * c - B0) * e; A0 += (1 - A0) * e * .8; }
        } else if (a > BURN.red + 40) {                        // cut in: the inner shadow comes up as the red cools
          const d = 1 - .38 * g.sh[j] * Math.min(1, (a - BURN.red - 40) / 450);
          R0 *= d; G0 *= d * d; B0 *= d;
        }
        px[p] = R0; px[p + 1] = G0; px[p + 2] = B0; px[p + 3] = src[p + 3] * A0;
      }
      // feed the flames and throw embers and ash from the pixels burning now
      const burning = age0 < BURN.ash + BURN.ragged + 100;
      if (burning) for (let s = Math.min(34, n >> 3); s > 0; s--) {
        const j = Math.random() * n | 0, a = age0 - g.t0[j];
        if (a < 0 || a > BURN.ash) continue;
        const i = g.idx[j], h = .92 - .5 * a / BURN.ash, c = ((i / W | 0) / k | 0) * fw + ((i % W) / k | 0);
        if (b.heat[c] < h) b.heat[c] = h;
      }
      if (n && sparks.length < room) {
        const j = Math.random() * n | 0, a = age0 - g.t0[j], i = g.idx[j], x = X + (i % W) / dpr, y = Y + (i / W | 0) / dpr;
        if (a > 40 && a < BURN.red - 150 && Math.random() < (a < 500 ? .1 : .035)) sparks.push({ x, y, vx: R(-14, 14), vy: R(-130, -45), l: 0, life: R(.8, 2.3), r: R(.6, 1.5), ph: R(0, 6.3), sw: R(16, 46) });
        else if (a > BURN.ash && a < BURN.red && Math.random() < .07) sparks.push({ ash: true, x, y, vx: R(-12, 18), vy: R(-58, -16), l: 0, life: R(1.1, 2.6), r: R(.9, Math.max(1.6, b.size * .07)), ph: R(0, 6.3), sw: R(10, 30), rot: R(0, 6.3), vr: R(-3, 3) });
        else if (a > 350 && a < BURN.red - 300 && Math.random() < .03) sparks.push({ smoke: true, x, y: y - b.size * .2, vx: R(-5, 8), vy: R(-34, -20), l: 0, life: R(1.4, 2.4), r: b.size * R(.16, .26), ph: R(0, 6.3), sw: R(5, 12) });
      }
    }
    if (!alive && !b.hot) return false;
    // heat climbs the field, two cells a step, bent by slow drifting noise and eaten by a second noise that scrolls up with
    // it: that carves the body of the fire into separate pointed tongues instead of a ball of grain
    const tex = burnNoise(), fk = 2.9;
    let top = 0;
    for (let pass = 0; pass < 2; pass++) {
      const H0 = b.heat, H1 = b.next, rise = b.rise = (b.rise || Math.random() * 256) + fk * .52;
      top = 0;
      for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
        const o = y * fw + x;
        if (y >= fh - 2) { H1[o] = 0; continue; }
        const n = tex[((y * fk * .55 + rise) & 255) * 256 + ((x * fk) & 255)], w = tex[((y * fk * .3 + rise * .5 + 90) & 255) * 256 + ((x * fk * .4 + 60) & 255)];
        const sx = Math.max(0, Math.min(fw - 1.01, x + (w - .5) * 2.4)), l = sx | 0, f = sx - l, d = o - x + fw;
        const up = d + fw, at = o - x;
        const h = (H0[d + l] * (1 - f) + H0[d + l + 1] * f) * .5 + (H0[d + Math.max(0, l - 1)] + H0[d + Math.min(fw - 1, l + 2)]) * .05 + (H0[at + l] + H0[at + l + 1]) * .1 + (H0[up + l] + H0[up + l + 1]) * .1 - .012 - n * n * .15;
        H1[o] = h > 0 ? h : 0;
        if (h > top) top = h;
      }
      b.heat = H1; b.next = H0;
    }
    b.hot = top > .02;
    const H1 = b.heat;
    const fp = b.fimg.data;
    for (let i = 0; i < H1.length; i++) {
      const q = Math.min(255, H1[i] * 265 | 0) * 4, p = i * 4;
      fp[p] = flameRamp[q]; fp[p + 1] = flameRamp[q + 1]; fp[p + 2] = flameRamp[q + 2]; fp[p + 3] = flameRamp[q + 3];
    }
    b.fctx.putImageData(b.fimg, 0, 0);
    b.tctx.putImageData(b.img, 0, 0);
    const x = b.ctx;
    x.clearRect(0, 0, W, b.H);
    x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
    if (b.hot) x.drawImage(b.flame, 0, 0, fw * k, fh * k);     // flames behind the letters ...
    x.drawImage(b.text, 0, 0);
    if (b.hot) { x.globalAlpha = .3; x.drawImage(b.flame, 0, 0, fw * k, fh * k); x.globalAlpha = 1; }   // ... and licking over them
    if (!alive && !b.hot) b.el.classList.add('is-set');
    return true;
  }
  function burnLoop(o, layer, small) {
    const cvs = document.createElement('canvas'), x = cvs.getContext('2d'), sparks = [], room = small ? 110 : 280;
    const puff = document.createElement('canvas'), pc = puff.getContext('2d'), pg = pc && (puff.width = puff.height = 32, pc.createRadialGradient(16, 16, 0, 16, 16, 16));
    pg.addColorStop(0, 'rgb(96 88 86)'); pg.addColorStop(1, 'rgb(96 88 86 / 0)'); pc.fillStyle = pg; pc.fillRect(0, 0, 32, 32);
    cvs.className = 'fx-embers';
    layer.appendChild(cvs);
    o.burns = [];
    let last = performance.now(), W = 0, H = 0, clean = true;
    const tick = now => {
      if (quotes !== o && !layer.isConnected) return;
      o.raf = requestAnimationFrame(tick);
      const dt = (now - last) / 1000;
      if (dt < 1 / 34) return;                                 // about 30 steps a second: fire reads well there
      last = now;
      o.burns = o.burns.filter(b => b.el.isConnected && burnStep(b, now, sparks, room));
      if (!sparks.length && clean) return;
      const D = Math.min(devicePixelRatio || 1, 2);
      if (W !== innerWidth || H !== innerHeight) { W = innerWidth; H = innerHeight; cvs.width = W * D; cvs.height = H * D; }
      x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, W, H); x.lineCap = 'round';
      const d = Math.min(dt, .08);
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i]; s.l += d;
        const f = s.l / s.life;
        if (f >= 1) { sparks[i] = sparks[sparks.length - 1]; sparks.pop(); continue; }
        const px = s.x, py = s.y;
        s.x += (s.vx + Math.sin(s.l * 3.2 + s.ph) * s.sw) * d; s.y += s.vy * d; s.vy *= 1 - .35 * d;
        if (s.smoke) {
          const r = s.r * (1 + f * 2.6);
          x.globalAlpha = .13 * Math.min(1, f * 5) * (1 - f);
          x.drawImage(puff, s.x - r, s.y - r * 1.5, r * 2, r * 3);
        } else if (s.ash) {
          s.rot += s.vr * d;
          x.save(); x.translate(s.x, s.y); x.rotate(s.rot); x.scale(1, .35 + .65 * Math.abs(Math.sin(s.l * 2.4 + s.ph)));
          x.globalAlpha = .62 * (1 - f * f); x.fillStyle = f < .25 ? '#3a3433' : '#645e5b';
          x.beginPath(); x.moveTo(-s.r, -s.r * .3); x.lineTo(s.r * .2, -s.r); x.lineTo(s.r, s.r * .2); x.lineTo(-s.r * .3, s.r * .8); x.closePath(); x.fill(); x.restore();
        } else {
          x.globalAlpha = f > .6 ? (1 - f) / .4 : 1;
          x.strokeStyle = f < .25 ? '#ffae3d' : f < .6 ? '#f2621c' : '#b5301a';
          x.lineWidth = s.r * 2 * (1 - f * .5);
          x.beginPath(); x.moveTo(px, py); x.lineTo(s.x + .1, s.y - .5); x.stroke();
        }
      }
      x.globalAlpha = 1; clean = !sparks.length;
    };
    o.raf = requestAnimationFrame(tick);
  }
  let quotes = null;
  function quotesStop() {
    if (!quotes) return;
    const o = quotes; quotes = null;
    clearTimeout(o.t); clearTimeout(o.n);
    if (!o.el) return;
    o.el.style.opacity = '0';
    setTimeout(() => { o.el.remove(); cancelAnimationFrame(o.raf); }, 500);
  }
  function quotesFor(peek, card, code, set, delay) {
    quotesStop();
    const q = quotesOf(code, set || ''), lines = q && q.lines;
    if (!lines || !card) return;
    const fig = card.closest('.peek-card') || card;
    const o = quotes = { t: 0, n: 0, raf: 0, el: null, live: [], burns: [] };
    o.t = setTimeout(() => {
      if (quotes !== o || peek.hidden) return;
      const layer = o.el = document.createElement('div');
      layer.className = 'fx-quotes' + (q.fire ? ' is-fire' : '') + (q.white ? ' is-white' : '') + (reduce ? ' is-still' : '');
      layer.style.setProperty('--flash', q.flash);
      layer.setAttribute('aria-hidden', 'true');
      peek.appendChild(layer);
      const info = (fig.closest('.peek-stage') || peek).querySelector('.peek-info');
      const small = innerWidth < 700, fire = !!q.fire, ink = q.flash, most = small ? (fire ? 3 : 4) : fire ? 6 : 7, LANGS = ['ko', 'ja', 'en'], LANG_W = { ko: 5, ja: 2.5, en: 2.5 };
      const hits = (a, b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
      if (fire && !reduce) burnLoop(o, layer, small);
      // a phone has only the strips above and below the card: lines run the full width there, and sit closer. The layer scrolls with the
      // detail there, so spots found on screen are stored relative to it
      const gap = small ? 5 : 18, edge = small ? 8 : 14, figTop = () => fig.getBoundingClientRect().top;
      const write = () => {
        const W = innerWidth, H = innerHeight;
        const busy = new Set(o.live.map(q => q.key));        // a line never shows twice at once in the same language
        // the language first, weighted Korean 5 : Japanese 2.5 : English 2.5 (among languages with a line still free),
        // then one of its free lines
        const open = LANGS.filter(lang => lines.some((_, i) => !busy.has(i + lang)));
        if (!open.length) return;
        let roll = Math.random() * open.reduce((n, lang) => n + LANG_W[lang], 0), lang = open[open.length - 1];
        for (const l of open) if ((roll -= LANG_W[l]) < 0) { lang = l; break; }
        // a line that found no room is retried in the same language (a few times), so the long Korean lines are not
        // quietly traded for shorter ones and the mix on screen keeps to the weights
        if (o.retry && open.includes(o.retry.lang) && o.retry.n < 4) lang = o.retry.lang; else o.retry = null;
        const free = lines.map((_, i) => i).filter(i => !busy.has(i + lang));
        const i = free[(Math.random() * free.length) | 0], text = lines[i][lang];
        const el = document.createElement('p');
        el.className = 'fx-quote' + (lang === 'ja' && !small && Math.random() < .5 ? ' is-v' : '');
        el.lang = lang;
        const step = (lang === 'en' ? 32 : lang === 'ja' ? 75 : 58) * (fire ? 1.15 : 1);   // ms per letter
        const chars = Array.from(text);
        chars.forEach((ch, n) => {
          if (ch === ' ') { el.appendChild(document.createTextNode(' ')); return; }
          const s = document.createElement('span');
          s.textContent = ch; s.style.setProperty('--d', `${n * step}ms`);
          el.appendChild(s);
        });
        el.style.visibility = 'hidden';
        layer.appendChild(el);
        // a spot clear of the card, the facts and the lines already up; shrink the line if nothing fits
        const keep = [fig, info, peek.querySelector('.peek-close, .cp-close'), document.getElementById('ticks')].filter(Boolean)   // ticks: the dex's index rail on the right edge
          .map(e => e.getBoundingClientRect()).filter(r => r.width)
          .map(r => ({ l: r.left - gap, t: r.top - gap, r: r.right + gap, b: r.bottom + gap }))
          .concat(o.live.map(q => ({ ...q.box, t: q.box.t + figTop() - q.at, b: q.box.b + figTop() - q.at })));
        let size = small ? R(13, 24) : R(16, 40), box = null;
        for (const floor = small ? 12 : 15; size >= floor && !box; size *= .82) {   // never smaller than reads
          el.style.fontSize = `${size.toFixed(1)}px`;
          if (el.classList.contains('is-v')) el.style.maxHeight = `${Math.min(H * .62, size * 15)}px`;
          else el.style.maxWidth = `${small ? W - 64 : Math.min(W * .42, size * (lang === 'en' ? 22 : 15))}px`;
          const w = el.offsetWidth, h = el.offsetHeight;
          for (let k = 0; k < 40; k++) {
            const x = R(14, Math.max(15, W - w - 14)), y = R(edge, Math.max(edge + 1, H - h - edge));
            const b = { l: x - 10, t: y - (small ? 3 : fire ? size * .9 : 10), r: x + w + 10, b: y + h + (small ? 3 : 10) };
            if (x + w > W - 8 || y + h > H - 6 || y - layer.getBoundingClientRect().top + h > layer.clientHeight) continue;
            if (!keep.some(r => hits(b, r))) { box = b; el.style.left = `${x.toFixed(0)}px`; el.style.top = `${(y - layer.getBoundingClientRect().top).toFixed(0)}px`; break; }
          }
        }
        if (!box) { el.remove(); o.retry = { lang, n: o.retry ? o.retry.n + 1 : 1 }; return; }
        o.retry = null;
        el.style.visibility = '';
        const q = { key: i + lang, box, el, at: figTop() };
        o.live.push(q);
        if (reduce) return;
        if (fire) {                                              // once its letters' font is in, so the burnt shapes are the right ones
          const st = getComputedStyle(el), px = parseFloat(st.fontSize);
          Promise.race([document.fonts.load(`${st.fontWeight} ${px}px ${st.fontFamily}`, text), new Promise(r => setTimeout(r, 700))]).catch(() => {}).then(() => {
            if (quotes === o && el.isConnected) o.burns.push(burnLine(el, px, step, ink));
          });
        } else requestAnimationFrame(() => el.classList.add('is-on'));
        const done = chars.length * step + (fire ? BURN.end + 500 : 700);                  // carved, then held, then let go
        setTimeout(() => {
          if (quotes !== o) return;
          el.classList.add('is-off');
          setTimeout(() => { el.remove(); o.live = o.live.filter(x => x !== q); }, 1300);
        }, done + R(2400, 3400));
      };
      if (reduce) { for (let k = 0; k < most; k++) write(); return; }
      const next = () => {
        if (quotes !== o) return;
        if (!document.hidden && o.live.length < most) write();
        o.n = setTimeout(next, fire ? R(700, 1300) : R(450, 950));
      };
      next();
    }, delay);
  }

  /* --- Gunko (OP18-065 P2): her magic circle turns slowly behind the card at half strength, and round it crackles
     Conqueror's Haki lightning as in the anime: bolts with a near-black core inside a dark red glow, flickering on and
     off. Short bolts snap outward from the circle's rim or crawl along it, a few at a time; every so often a big burst
     throws long bolts out across the screen and the circle flares. The circle and bolts follow the card (a phone
     scrolls it). One fixed layer under the detail's stage; bolts aimed into the facts are re-aimed. Reduced motion:
     the circle, still; no lightning. */
  const GUNKO_CARDS = { op18: ['OP18-065 P2'] };
  const hasGunko = (code, set) => set ? (GUNKO_CARDS[set] || []).includes(code) : Object.values(GUNKO_CARDS).some(l => l.includes(code));
  let gunko = null;
  function gunkoStop() {
    if (!gunko) return;
    const o = gunko; gunko = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); o.off && o.off();
    if (!o.el) return;
    o.el.style.opacity = '0';
    setTimeout(() => o.el.remove(), 500);
  }
  // a jagged bolt from (x0,y0) to (x1,y1): midpoint displacement, each pass half as rough
  const boltPts = (x0, y0, x1, y1, rough) => {
    let pts = [[x0, y0], [x1, y1]], d = rough;
    for (let it = 0; it < 5; it++, d *= .5) {
      const next = [pts[0]];
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay] = pts[i - 1], [bx, by] = pts[i], l = Math.hypot(bx - ax, by - ay) || 1, o = (Math.random() - .5) * 2 * d;
        next.push([(ax + bx) / 2 - (by - ay) / l * o, (ay + by) / 2 + (bx - ax) / l * o], pts[i]);
      }
      pts = next;
    }
    return pts;
  };
  function gunkoFor(peek, card, code, set, delay) {
    gunkoStop();
    if (!hasGunko(code, set || '') || !card) return;
    const fig = card.closest('.peek-card') || card;
    const o = gunko = { t: 0, raf: 0, el: null };
    o.t = setTimeout(() => {
      if (gunko !== o || peek.hidden) return;
      const small = innerWidth < 700, f0 = fig.getBoundingClientRect();
      const D = Math.round(Math.max(f0.height * 1.32, f0.width * 1.5)), Rr = D / 2;
      const layer = o.el = document.createElement('div');
      layer.className = 'fx-gunko' + (reduce ? ' is-still' : '');
      layer.setAttribute('aria-hidden', 'true');
      layer.innerHTML = `<div class="fx-gunko-ring" style="--d:${D}px"><i><img src="assets/fx/gunko/circle${small ? '-s' : ''}.webp" alt="" decoding="async"></i></div><canvas></canvas>`;
      peek.appendChild(layer);
      const ring = layer.firstElementChild, cvs = layer.querySelector('canvas'), ctx = cvs.getContext('2d');
      const info = (fig.closest('.peek-stage') || peek).querySelector('.peek-info');
      let W = 0, H = 0, dpr = 1;
      const fit = () => {
        W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2);
        cvs.width = Math.round(W * dpr); cvs.height = Math.round(H * dpr);
      };
      fit();
      let cx = 0, cy = 0;
      const place = () => {
        const r = fig.getBoundingClientRect();
        cx = r.left + r.width / 2; cy = r.top + r.height / 2;
        ring.style.transform = `translate(${cx.toFixed(1)}px, ${cy.toFixed(1)}px)`;
        // the circle thins out behind the facts, so its lettering never fights the text
        const b = info && info.getBoundingClientRect();
        let m = '';
        if (b && b.width && b.left < cx + D / 2 && b.right > cx - D / 2 && b.top < cy + D / 2 && b.bottom > cy - D / 2) {
          const x = b.left + b.width / 2 - (cx - D / 2), y = b.top + b.height / 2 - (cy - D / 2);
          m = `radial-gradient(ellipse ${(b.width / 2 + 70) | 0}px ${(b.height / 2 + 60) | 0}px at ${x | 0}px ${y | 0}px, rgba(0,0,0,.18) 0, rgba(0,0,0,.18) 62%, #000 100%)`;
        }
        if (m !== o.mask) { o.mask = m; ring.style.maskImage = ring.style.webkitMaskImage = m; }
      };
      place();
      requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add('is-on')));
      if (reduce) return;
      addEventListener('resize', fit);
      o.off = () => removeEventListener('resize', fit);

      const s = small ? .75 : 1, bolts = [];
      const inFacts = (x, y) => {
        const b = info && info.getBoundingClientRect();
        return b && b.width && x > b.left - 20 && x < b.right + 20 && y > b.top - 20 && y < b.bottom + 20;
      };
      // one bolt, kept relative to the circle's centre so it rides along with the card
      const strike = big => {
        let pts;
        for (let k = 0; k < 6; k++) {
          const th = R(0, Math.PI * 2);
          if (!big && Math.random() < .32) {        // crawling along the rim
            const r0 = Rr * R(.93, 1.04), th1 = th + (Math.random() < .5 ? -1 : 1) * R(.35, .7);
            pts = boltPts(Math.cos(th) * r0, Math.sin(th) * r0, Math.cos(th1) * r0 * R(.97, 1.05), Math.sin(th1) * r0 * R(.97, 1.05), Rr * .07);
          } else {                                    // snapping outward from the rim
            const r0 = Rr * R(.9, 1), r1 = Rr * (big ? R(1.5, 2.1) : R(1.2, 1.6)), th1 = th + R(-.22, .22);
            pts = boltPts(Math.cos(th) * r0, Math.sin(th) * r0, Math.cos(th1) * r1, Math.sin(th1) * r1, (r1 - r0) * .3);
          }
          const [ex, ey] = pts[pts.length - 1];
          if (!inFacts(cx + ex, cy + ey) && !inFacts(cx + pts[pts.length >> 1][0], cy + pts[pts.length >> 1][1])) break;
          pts = null;
        }
        if (!pts) return;
        // forks: a few short side bolts off the main one
        const forks = [];
        for (let n = 0, m = (Math.random() * 3) | 0; n < m; n++) {
          const at = pts[(pts.length * R(.25, .7)) | 0], end = pts[pts.length - 1];
          const ang = Math.atan2(end[1] - at[1], end[0] - at[0]) + (Math.random() < .5 ? -1 : 1) * R(.35, .8);
          const len = Math.hypot(end[0] - at[0], end[1] - at[1]) * R(.3, .55);
          forks.push(boltPts(at[0], at[1], at[0] + Math.cos(ang) * len, at[1] + Math.sin(ang) * len, len * .18));
        }
        bolts.push({ pts, forks, born: performance.now(), life: R(260, 460) * (big ? 1.4 : 1), w: R(.8, 1.25) * s * (big ? 1.35 : 1) });
      };
      const flare = () => { ring.classList.add('is-hit'); setTimeout(() => ring.classList.remove('is-hit'), 240); };
      let nextAt = performance.now() + 650, flash = 0;
      const burst = now => { const n = small ? 5 : 8; for (let i = 0; i < n; i++) strike(true); flash = now; flare(); };
      setTimeout(() => gunko === o && burst(performance.now()), 700);   // it opens with a crack

      // a bolt tapers: full width at its root, a third of it at the tip
      const line = pts => {
        const w = ctx.lineWidth, n = pts.length, C = 5;
        for (let c = 0; c < C; c++) {
          const a = Math.floor(c * (n - 1) / C), z = Math.floor((c + 1) * (n - 1) / C);
          ctx.lineWidth = w * (1 - c * .14);
          ctx.beginPath(); ctx.moveTo(pts[a][0], pts[a][1]);
          for (let i = a + 1; i <= z; i++) ctx.lineTo(pts[i][0], pts[i][1]);
          ctx.stroke();
        }
        ctx.lineWidth = w;
      };
      const tick = now => {
        if (gunko !== o) return;
        o.raf = requestAnimationFrame(tick);
        if (document.hidden) return;
        place();
        if (now >= nextAt) {
          if (Math.random() < .13) burst(now);
          else { for (let i = 0, n = 1 + ((Math.random() * 2.4) | 0); i < n; i++) strike(false); if (Math.random() < .3) flare(); }
          nextAt = now + R(240, 820);
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        // a burst reddens the air round the circle for a moment
        const fa = 1 - (now - flash) / 420;
        if (flash && fa > 0) {
          const g = ctx.createRadialGradient(cx, cy, Rr * .6, cx, cy, Rr * 2.2);
          g.addColorStop(0, `rgba(150,10,22,${(.16 * fa).toFixed(3)})`); g.addColorStop(1, 'rgba(150,10,22,0)');
          ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
        }
        ctx.translate(cx, cy);
        ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        for (let i = bolts.length - 1; i >= 0; i--) {
          const b = bolts[i], t = (now - b.born) / b.life;
          if (t >= 1) { bolts.splice(i, 1); continue; }
          // flicker: on, a dip, on again, then gone
          const a = (t < .14 ? 1 : t < .24 ? .3 : t < .5 ? 1 : 1 - (t - .5) / .5) * R(.85, 1);
          // the glow: dark red, blurred
          ctx.shadowColor = `rgba(200,16,32,${a.toFixed(3)})`; ctx.shadowBlur = 16 * s;
          ctx.strokeStyle = `rgba(150,10,24,${(a * .75).toFixed(3)})`; ctx.lineWidth = 6.5 * b.w;
          line(b.pts); ctx.lineWidth = 4 * b.w; b.forks.forEach(line);
          ctx.shadowBlur = 0;
          // the core: near black, with a hot red edge
          ctx.strokeStyle = `rgba(22,2,6,${a.toFixed(3)})`; ctx.lineWidth = 2.6 * b.w;
          line(b.pts); ctx.lineWidth = 1.5 * b.w; b.forks.forEach(line);
          ctx.strokeStyle = `rgba(255,96,96,${(a * .55).toFixed(3)})`; ctx.lineWidth = .7 * b.w;
          line(b.pts);
        }
      };
      o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- Luffy's clouds (EB04-061 P3) in the detail view: the auspicious clouds at the foot of the card's art carry on
     past its edges and stream out across the page, after the reference print: scalloped heads of pale sky blue
     outlined in gold, each trailing a long tapering tail with gold flow lines inside that ends in a curl. They
     unfurl outward when the detail opens, then breathe and sway. The heads tuck in behind the card's lower edges,
     where its own clouds are, so the two read as one bank. One fixed canvas under the detail's stage, following the
     card; the clouds thin out behind the facts. Reduced motion: drawn once, unfurled. */
  const SKY_CARDS = { op17: { 'EB04-061 P3': 'sky', 'OP17-118 P2': 'ink' } };   // which clouds: CLOUD_COL
  let skyP = null;
  function skyStop() {
    if (!skyP) return;
    const o = skyP; skyP = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); o.off && o.off();
    if (!o.el) return;
    o.el.style.opacity = '0';
    setTimeout(() => o.el.remove(), 500);
  }
  function skyFor(peek, card, code, set, delay) {
    skyStop();
    const col = CLOUD_COL[(SKY_CARDS[set || ''] || {})[code]];
    if (!col || !card) return;
    const fig = card.closest('.peek-card') || card;
    const o = skyP = { t: 0, raf: 0, el: null };
    o.t = setTimeout(() => {
      if (skyP !== o || peek.hidden) return;
      const small = innerWidth < 700;
      const layer = o.el = document.createElement('div');
      layer.className = 'fx-skyc';
      layer.setAttribute('aria-hidden', 'true');
      layer.innerHTML = '<canvas></canvas>';
      peek.appendChild(layer);
      const cvs = layer.firstChild, ctx = cvs.getContext('2d');
      const info = (fig.closest('.peek-stage') || peek).querySelector('.peek-info');
      let W = 0, H = 0, dpr = 1;
      const fit = () => { W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 2); cvs.width = Math.round(W * dpr); cvs.height = Math.round(H * dpr); };
      fit();
      addEventListener('resize', fit);
      o.off = () => removeEventListener('resize', fit);
      requestAnimationFrame(() => layer.classList.add('is-on'));

      // the banks, in card widths from the card's lower corners: side, height on the card (0 top, 1 bottom),
      // head size, tail length, how the tail bends
      const banks = [];
      const bank = (side, y, size, len, bend, k) => {
        const lobes = [];
        for (let i = 0, n = 3 + ((Math.random() * 2) | 0); i < n; i++)
          lobes.push({ dx: R(-0.55, 0.65), dy: R(-0.45, 0.35), r: R(0.42, 0.72), ph: R(0, 6.28), f: R(0.5, 1.1), curl: Math.random() < 0.35 });
        lobes.sort((a, b) => a.dy - b.dy);
        banks.push({ side, y, size, len, bend, ph: R(0, 6.28), delay: k * 0.18, lobes, lines: [R(-0.5, -0.3), R(-0.05, 0.1), R(0.3, 0.5)] });
      };
      // left: long tails out across the open page; right (on a wide screen the facts sit there): shorter, sinking
      // below them
      [[0.7, 0.16], [0.9, 0.18]].forEach(([y, s], i) => {
        bank(-1, y + R(-0.02, 0.02), s, 0, 0, i);
        bank(1, y + R(-0.02, 0.02), s, 0, 0, i + 0.5);
      });
      bank(-1, 0.06, 0.1, 0, 0, 2);       // a wisp off each upper corner
      bank(1, 0.05, 0.09, 0, 0, 2.4);

      const TAU = Math.PI * 2, t0 = performance.now();
      const ease = x => 1 - Math.pow(1 - x, 3);
      const back = x => 1 + 2.2 * Math.pow(x - 1, 3) + 1.2 * Math.pow(x - 1, 2);
      // a bank's shape at time t: its lobes, and the tail's centre line with its half-width at each point
      const shape = (b, r, t) => {
        const cw = r.width, g = reduce ? 1 : ease(Math.min(1, Math.max(0, (t - b.delay - 0.15) / 1.7)));
        const hx = (b.side < 0 ? r.left : r.right) + b.side * cw * 0.03, hy = r.top + r.height * b.y, s = b.size * cw;
        const pop = reduce ? 1 : back(Math.min(1, Math.max(0, (t - b.delay) / 0.9)));
        const lobes = b.lobes.map(l => ({ x: hx + l.dx * s * b.side, y: hy + l.dy * s + Math.sin(t * 0.7 + l.ph) * s * 0.04, r: Math.max(0, l.r * s * pop * (1 + 0.07 * Math.sin(t * l.f + l.ph))), l }));
        if (!b.len) return { lobes, pts: [], g: 0 };      // heads only: no tails
        const L = b.len * cw * g, pts = [], N = 32, w0 = s * 0.4;
        for (let i = 0; i <= N; i++) {               // an S of a tail: it swells, waves twice and thins to a thread
          const u = i / N, x = hx + b.side * (s * 0.35 + L * u);
          const y = hy + s * 0.12 + b.bend * cw * u * u + Math.sin(u * 6.6 - t * 0.8 + b.ph) * s * 0.42 * Math.sin(Math.PI * Math.min(1, u * 1.4));
          pts.push([x, y, w0 * (1 - u) * (0.75 + 0.5 * Math.sin(Math.PI * Math.min(1, u * 2.2))) + 0.5]);
        }
        return { lobes, pts, g };
      };
      // the tail as a closed outline: down one side of the centre line and back up the other
      const tailPath = pts => {
        const L = [], Rr = [];
        for (let i = 0; i < pts.length; i++) {
          const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)];
          const dx = c[0] - a[0], dy = c[1] - a[1], d = Math.hypot(dx, dy) || 1, nx = -dy / d, ny = dx / d, w = pts[i][2];
          L.push([pts[i][0] + nx * w, pts[i][1] + ny * w]); Rr.push([pts[i][0] - nx * w, pts[i][1] - ny * w]);
        }
        ctx.beginPath(); ctx.moveTo(L[0][0], L[0][1]);
        for (const p of L) ctx.lineTo(p[0], p[1]);
        for (let i = Rr.length - 1; i >= 0; i--) ctx.lineTo(Rr[i][0], Rr[i][1]);
        ctx.closePath();
      };
      const offsetLine = (pts, k, from, to) => {
        ctx.beginPath();
        for (let i = Math.round(from * (pts.length - 1)), first = true; i <= Math.round(to * (pts.length - 1)); i++) {
          const a = pts[Math.max(0, i - 1)], c = pts[Math.min(pts.length - 1, i + 1)];
          const dx = c[0] - a[0], dy = c[1] - a[1], d = Math.hypot(dx, dy) || 1, x = pts[i][0] - dy / d * pts[i][2] * k, y = pts[i][1] + dx / d * pts[i][2] * k;
          first ? ctx.moveTo(x, y) : ctx.lineTo(x, y); first = false;
        }
        ctx.stroke();
      };
      const spiral = (cx, cy, r, a0, turns, dir) => {
        ctx.beginPath();
        for (let s = 0; s <= 1.001; s += 0.04) {
          const a = a0 + dir * s * turns, rr = r * (1 - s * 0.82), x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
          s ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.stroke();
      };
      let last = 0;
      const frame = now => {
        if (skyP !== o) return;
        if (!reduce) o.raf = requestAnimationFrame(frame);
        if (document.hidden || now - last < 1000 / 30) return;
        last = now;
        const r = fig.getBoundingClientRect(), t = (now - t0) / 1000, lw = Math.max(1.2, r.width * 0.006);
        if (!r.width) return;
        const shapes = banks.map(b => shape(b, r, t));
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        ctx.lineJoin = ctx.lineCap = 'round';
        const gold = ctx.createLinearGradient(0, r.top - r.height * 0.2, 0, r.bottom + r.height * 0.2);
        gold.addColorStop(0, '#f2d27c'); gold.addColorStop(0.5, '#c8952f'); gold.addColorStop(1, '#e6bd5c');
        // one gold body a line-width larger, then the blue on top: only the outer contour stays gold
        ctx.fillStyle = ctx.strokeStyle = gold;
        for (const s of shapes) {
          if (s.g > 0.01) { tailPath(s.pts); ctx.lineWidth = lw * 2; ctx.stroke(); ctx.fill(); }
          for (const p of s.lobes) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r + lw, 0, TAU); ctx.fill(); }
        }
        ctx.fillStyle = col.fill;
        for (const s of shapes) {
          if (s.g > 0.01) { tailPath(s.pts); ctx.fill(); }
          for (const p of s.lobes) { ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill(); }
        }
        ctx.globalCompositeOperation = 'source-atop';
        for (const s of shapes) {
          for (const p of s.lobes) {                         // watercolour: pale centres, deeper blue round the edge
            if (p.r < 1) continue;
            const g = ctx.createRadialGradient(p.x - p.r * 0.25, p.y - p.r * 0.3, 0, p.x, p.y, p.r * 1.05);
            g.addColorStop(0, col.c0); g.addColorStop(0.6, col.c1); g.addColorStop(1, col.c2);
            ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, TAU); ctx.fill();
          }
          if (s.g > 0.01) {                                  // a pale core down the tail
            ctx.strokeStyle = 'rgba(240,251,255,.45)'; ctx.lineWidth = s.pts[0][2] * 0.7;
            offsetLine(s.pts, 0, 0, 0.7);
          }
        }
        ctx.strokeStyle = gold;
        for (const [i, s] of shapes.entries()) {
          const b = banks[i];
          if (s.g > 0.05) {                                  // the flow lines, drawn out as the tail unfurls
            ctx.lineWidth = lw * 0.7;
            b.lines.forEach((k, j) => offsetLine(s.pts, k, 0.04 + j * 0.05, Math.min(0.9, 0.55 + j * 0.15)));
          }
          for (const p of s.lobes) {
            if (p.r < 2) continue;
            ctx.lineWidth = lw * 0.8;                        // each lobe's upper rim: the scallops inside the bank
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
            if (p.l.curl) spiral(p.x + p.r * 0.05, p.y + p.r * 0.1, p.r * 0.48, t * 0.3 + p.l.ph, 4.4, 1);
          }
        }
        ctx.globalCompositeOperation = 'source-over';
        for (const [i, s] of shapes.entries()) {              // the curl at the end of each tail, in gold
          if (s.g < 0.6) continue;
          const e = s.pts[s.pts.length - 1], d = s.pts[s.pts.length - 4], sz = banks[i].size * r.width;
          ctx.strokeStyle = gold; ctx.lineWidth = lw * 0.9;
          const side = banks[i].side, a = Math.atan2(e[1] - d[1], e[0] - d[0]);
          const cx = e[0] + Math.cos(a - side * 1.57) * sz * 0.16, cy = e[1] + Math.sin(a - side * 1.57) * sz * 0.16;
          ctx.globalAlpha = Math.min(1, (s.g - 0.6) / 0.3);
          spiral(cx, cy, sz * 0.16, a + side * 1.57, 5, -side);
          ctx.globalAlpha = 1;
        }
        // behind the facts the clouds fade to a whisper
        const ib = info && info.getBoundingClientRect();
        if (ib && ib.width) {
          ctx.globalCompositeOperation = 'destination-out';
          const cx = ib.left + ib.width / 2, cy = ib.top + ib.height / 2, rx = ib.width / 2 + 90, ry = ib.height / 2 + 70;
          ctx.save(); ctx.translate(cx, cy); ctx.scale(rx, ry);
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
          g.addColorStop(0, 'rgba(0,0,0,.93)'); g.addColorStop(0.75, 'rgba(0,0,0,.93)'); g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
          ctx.globalCompositeOperation = 'source-over';
        }
      };
      o.raf = requestAnimationFrame(frame);
    }, delay);
  }

  /* --- Wedding Nami (OP15-086 P1): a bridal veil as big as the page lowers from above, behind everything, and keeps
     stirring slowly in a soft draught, while a flower shower of pink and white petals drifts down through the scene.
     The veil is real cloth, simulated live: a fine grid of points (verlet), gathered tight along its top edge above the
     screen and flaring towards a plain hem near the bottom, pulled by gravity and a slow wind of layered
     waves. Each point is shaded from its normal (soft light plus a narrow silk sheen) and every cell takes the
     average of its corners; the sheet is painted far to near at half size and laid over the page smoothed, so it
     reads as one white silk; small embroidered flowers ride on the cloth. Petals tumble (their width follows the turn) and sway as they fall, some behind the veil, some before it.
     One fixed canvas under the detail's stage. Reduced motion: the veil settled and still, a few petals resting. */
  const WEDDING_CARDS = { op15: ['OP15-086 P1'] };
  let wed = null;
  function weddingStop() {
    if (!wed) return;
    const o = wed; wed = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); o.off && o.off();
    if (!o.el) return;
    o.el.style.opacity = '0';
    setTimeout(() => o.el.remove(), 700);
  }
  function weddingFor(peek, card, code, set, delay) {
    weddingStop();
    if (!(WEDDING_CARDS[set || ''] || []).includes(code) || !card) return;
    const o = wed = { t: 0, raf: 0, el: null };
    o.t = setTimeout(() => {
      if (wed !== o || peek.hidden) return;
      const layer = o.el = document.createElement('div');
      layer.className = 'fx-wed';
      layer.setAttribute('aria-hidden', 'true');
      layer.innerHTML = '<canvas></canvas>';
      peek.appendChild(layer);
      const cvs = layer.firstChild, ctx = cvs.getContext('2d');
      const buf = document.createElement('canvas'), b = buf.getContext('2d');
      let W = innerWidth, H = innerHeight, dpr = 1;
      const BS = 0.5;
      const fit = () => {
        W = innerWidth; H = innerHeight; dpr = Math.min(devicePixelRatio || 1, 1.5);
        cvs.width = Math.round(W * dpr); cvs.height = Math.round(H * dpr);
        buf.width = Math.round(W * BS); buf.height = Math.round(H * BS);   // the silk is drawn at half size and laid on smoothed
      };
      fit();
      addEventListener('resize', fit);
      o.off = () => removeEventListener('resize', fit);
      requestAnimationFrame(() => layer.classList.add('is-on'));
      const small = W < 700;

      /* the cloth */
      const C = small ? 29 : 45, Rw = small ? 26 : 38;
      const VW = W * (small ? 1.5 : 1.3), VH = H * 0.98, dx = VW / (C - 1), dy = VH / (Rw - 1);
      const top = -H * 0.07, pinW = W * (small ? 0.62 : 0.66), cx0 = W / 2;
      const P = [];                                     // x y z, previous x y z, pinned
      for (let j = 0; j < Rw; j++) for (let i = 0; i < C; i++) {
        const u = i / (C - 1), v = j / (Rw - 1), f = 1 + 0.5 * v;      // flares from the gathered top to the hem
        const s = pinW / (C - 1) * f, h = Math.sqrt(Math.max(0, dx * dx - s * s));
        const x = cx0 + (u - 0.5) * pinW * f, y = top - (1 - (2 * u - 1) ** 2) * H * 0.03 + j * dy;
        const z = (i % 2 ? 0.5 : -0.5) * h * (1 - 0.35 * v) + Math.sin(u * 9 + v * 3) * dx * 0.2;
        P.push({ x, y, z, px: x, py: y, pz: z, pin: j === 0, hx: x, hy: y });
      }
      const at = (i, j) => P[j * C + i];
      const links = [];
      for (let j = 0; j < Rw; j++) for (let i = 0; i < C; i++) {
        if (i < C - 1) links.push([at(i, j), at(i + 1, j), dx]);
        if (j < Rw - 1) links.push([at(i, j), at(i, j + 1), dy]);
        if (i < C - 1 && j < Rw - 1) { const d = Math.hypot(dx, dy); links.push([at(i, j), at(i + 1, j + 1), d], [at(i + 1, j), at(i, j + 1), d]); }
      }
      // the veil starts a full length above the screen and is lowered in
      const drop = reduce ? 0 : VH * 1.08;
      P.forEach(p => { p.y -= drop; p.py = p.y; });
      const G = 520, DAMP = 0.982, STEP = 1 / 60;
      const step = t => {
        const lower = reduce ? 0 : drop * (1 - (1 - Math.pow(1 - Math.min(1, t / 3.2), 3)));
        for (const p of P) {
          if (p.pin) { p.x = p.hx + Math.sin(t * 0.4 + p.hx * 0.01) * 4; p.y = p.hy - lower; p.z = 0; continue; }
          // a slow draught: broad waves across the cloth, pushing it in and out of the page and a little sideways
          const wz = 160 * Math.sin(t * 0.38 + p.hx * 0.0035 + p.hy * 0.0016) + 70 * Math.sin(t * 0.61 - p.hx * 0.006 + p.hy * 0.0035 + 1.7);
          const wx = 40 * Math.sin(t * 0.31 + p.hy * 0.003 + 0.6) + 25 * Math.sin(t * 0.67 + p.hx * 0.004);
          const vx = (p.x - p.px) * DAMP, vy = (p.y - p.py) * DAMP, vz = (p.z - p.pz) * DAMP;
          p.px = p.x; p.py = p.y; p.pz = p.z;
          p.x += vx + wx * STEP * STEP; p.y += vy + G * STEP * STEP; p.z += vz + wz * STEP * STEP;
        }
        for (let k = 0; k < 7; k++) for (const [a, c, r] of links) {
          const ex = c.x - a.x, ey = c.y - a.y, ez = c.z - a.z, d = Math.hypot(ex, ey, ez) || 1, f = (d - r) / d / 2;
          if (d < r && r !== dx) continue;                 // vertical and shear links only pull, so the hem can billow
          const wa = a.pin ? 0 : c.pin ? 1 : 0.5, wc = c.pin ? 0 : a.pin ? 1 : 0.5, s2 = f * 2;
          a.x += ex * s2 * wa; a.y += ey * s2 * wa; a.z += ez * s2 * wa;
          c.x -= ex * s2 * wc; c.y -= ey * s2 * wc; c.z -= ez * s2 * wc;
        }
      };
      // small embroidered flowers sewn onto the silk at fixed spots (cell and place inside it)
      const motifs = Array.from({ length: small ? 16 : 34 }, () => ({ i: (Math.random() * (C - 1)) | 0, j: 2 + ((Math.random() * (Rw - 4)) | 0), a: R(0.2, 0.8), c: R(0.2, 0.8) }));
      const LX = -0.35, LY = -0.6, LZ = 0.72;            // light from the upper left, towards the viewer
      const HL = Math.hypot(LX, LY, LZ + 1), HX = LX / HL, HY = LY / HL, HZ = (LZ + 1) / HL;   // half-vector to the eye
      const shade = new Float32Array(C * Rw);
      const drawVeil = () => {
        // each point's normal from its neighbours, then its tone: soft diffuse plus a narrow silk sheen
        for (let j = 0; j < Rw; j++) for (let i = 0; i < C; i++) {
          const l = at(Math.max(0, i - 1), j), r = at(Math.min(C - 1, i + 1), j), u = at(i, Math.max(0, j - 1)), d = at(i, Math.min(Rw - 1, j + 1));
          const ax = r.x - l.x, ay = r.y - l.y, az = r.z - l.z, bx = d.x - u.x, by = d.y - u.y, bz = d.z - u.z;
          let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx;
          const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
          if (nz < 0) { nx = -nx; ny = -ny; nz = -nz; }
          const dif = Math.max(0, nx * LX + ny * LY + nz * LZ), sp = Math.pow(Math.max(0, nx * HX + ny * HY + nz * HZ), 28);
          shade[j * C + i] = Math.min(1.25, 0.35 + dif * 0.6 + sp * 0.55);
        }
        const quads = [];
        for (let j = 0; j < Rw - 1; j++) for (let i = 0; i < C - 1; i++) {
          const a = at(i, j), c = at(i + 1, j), d = at(i + 1, j + 1), e = at(i, j + 1);
          const k = (shade[j * C + i] + shade[j * C + i + 1] + shade[(j + 1) * C + i] + shade[(j + 1) * C + i + 1]) / 4;
          quads.push({ a, c, d, e, z: (a.z + c.z + d.z + e.z) / 4, k, j });
        }
        quads.sort((p, q) => p.z - q.z);
        b.setTransform(BS, 0, 0, BS, 0, 0);
        b.clearRect(0, 0, W, H);
        b.lineJoin = 'round'; b.lineWidth = 2;
        for (const q of quads) {
          // white silk with the faintest blush: the folds a soft rose-white, the sheen almost pure white
          const k = Math.min(1, q.k);
          const r = 236 + 19 * k, g = 222 + 30 * k, bl = 228 + 25 * k;
          b.fillStyle = b.strokeStyle = `rgb(${r | 0},${g | 0},${bl | 0})`;
          b.beginPath(); b.moveTo(q.a.x, q.a.y); b.lineTo(q.c.x, q.c.y); b.lineTo(q.d.x, q.d.y); b.lineTo(q.e.x, q.e.y); b.closePath();
          b.fill(); b.stroke();
        }
        ctx.imageSmoothingEnabled = true; ctx.imageSmoothingQuality = 'high';
        ctx.globalAlpha = small ? 0.46 : 0.5;
        ctx.drawImage(buf, 0, 0, W, H);
        ctx.globalAlpha = 1;
        ctx.lineCap = ctx.lineJoin = 'round';
        ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 1;
        ctx.shadowColor = 'rgba(150,150,170,.25)'; ctx.shadowBlur = 3;
        // the embroidered flowers: five little loops round a dot, foreshortened as the cloth turns
        for (const m of motifs) {
          const a = at(m.i, m.j), c = at(m.i + 1, m.j), d = at(m.i + 1, m.j + 1), e = at(m.i, m.j + 1);
          const x = (a.x * (1 - m.a) + c.x * m.a) * (1 - m.c) + (e.x * (1 - m.a) + d.x * m.a) * m.c;
          const y = (a.y * (1 - m.a) + c.y * m.a) * (1 - m.c) + (e.y * (1 - m.a) + d.y * m.a) * m.c;
          const sx = Math.max(0.25, Math.min(1, Math.hypot(c.x - a.x, c.y - a.y) / dx)), r = dx * 0.07;
          ctx.save(); ctx.translate(x, y); ctx.scale(sx, 1);
          ctx.beginPath();
          for (let k = 0; k < 5; k++) { const an = k * 1.2566; ctx.moveTo(Math.cos(an) * r * 1.6 + r * 0.55, Math.sin(an) * r * 1.6); ctx.arc(Math.cos(an) * r * 1.6, Math.sin(an) * r * 1.6, r * 0.55, 0, 6.2832); }
          ctx.stroke();
          ctx.beginPath(); ctx.arc(0, 0, r * 0.4, 0, 6.2832); ctx.fillStyle = 'rgba(255,255,255,.8)'; ctx.fill();
          ctx.restore();
        }
        ctx.shadowBlur = 0;
      };

      /* the petals */
      const petals = Array.from({ length: reduce ? (small ? 6 : 12) : small ? 20 : 38 }, () => newPetal(true));
      function newPetal(first) {
        const pink = Math.random() < 0.62;
        return {
          x: R(-0.05, 1.05) * W, y: first ? (reduce ? R(0.05, 0.95) * H : R(-0.35, 0.9) * H) : R(-0.25, -0.05) * H,
          s: R(9, 17) * (small ? 0.8 : 1), vy: R(26, 52), sway: R(18, 46), f: R(0.35, 0.8), ph: R(0, 6.28),
          rot: R(0, 6.28), vr: R(-0.9, 0.9), spin: R(0.8, 2.2), sp: R(0, 6.28), pink, front: Math.random() < 0.45,
        };
      }
      const petalPath = L => {
        ctx.beginPath();
        ctx.moveTo(0, -L / 2);
        ctx.bezierCurveTo(L * 0.58, -L * 0.34, L * 0.46, L * 0.38, L * 0.1, L * 0.5);
        ctx.lineTo(0, L * 0.36);                         // the notch at the tip
        ctx.lineTo(-L * 0.1, L * 0.5);
        ctx.bezierCurveTo(-L * 0.46, L * 0.38, -L * 0.58, -L * 0.34, 0, -L / 2);
      };
      const drawPetals = (front, t) => {
        for (const p of petals) {
          if (p.front !== front) continue;
          const turn = Math.cos(t * p.spin + p.sp);     // tumbling: the petal shows its edge, then its face again
          ctx.save();
          ctx.translate(p.x + Math.sin(t * p.f + p.ph) * p.sway, p.y);
          ctx.rotate(p.rot + t * p.vr);
          ctx.scale(Math.max(0.12, Math.abs(turn)), 1);
          petalPath(p.s);
          const g = ctx.createLinearGradient(0, -p.s / 2, 0, p.s / 2);
          if (p.pink) { g.addColorStop(0, '#f4a9c0'); g.addColorStop(0.7, '#fbd3df'); g.addColorStop(1, '#fff2f6'); }
          else { g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#f6e6ec'); }
          ctx.globalAlpha = front ? 0.92 : 0.7;
          ctx.fillStyle = g; ctx.fill();
          ctx.lineWidth = 0.6; ctx.strokeStyle = p.pink ? 'rgba(214,120,150,.45)' : 'rgba(200,160,176,.5)'; ctx.stroke();
          ctx.restore();
        }
        ctx.globalAlpha = 1;
      };

      const t0 = performance.now();
      let last = t0, simT = 0;
      if (reduce) { for (let k = 0; k < 400; k++) step(4 + k * STEP * 0); }
      const frame = now => {
        if (wed !== o) return;
        if (!reduce) o.raf = requestAnimationFrame(frame);
        if (document.hidden) { last = now; return; }
        const dt = Math.min(0.1, (now - last) / 1000);
        if (!reduce && dt < 1 / 32) return;            // about 30 frames a second
        last = now;
        if (!reduce) for (let n = Math.round(dt / STEP); n > 0; n--) { simT += STEP; step(simT); }
        const t = (now - t0) / 1000;
        if (!reduce) for (const p of petals) {
          p.y += p.vy * dt;
          if (p.y > H + 30) Object.assign(p, newPetal(false));
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, W, H);
        drawPetals(false, t);
        drawVeil();
        drawPetals(true, t);
      };
      o.raf = requestAnimationFrame(frame);
    }, delay);
  }

  /* --- The golden bell (OP15-116 P1, 고무고무 황금 라이플): one stroke of a colossal, thick bell half a second after the detail opens,
     ringing out over a long distance. No audio file: the sound is built here, once, in an OfflineAudioContext, then kept.
       strike: a short low thud and a burst of struck metal, opening from dark to bright ("뚜앙");
       body:   a bell's own partials (hum, prime, minor tierce, quint, nominal and up), each a slightly detuned pair so
               the ring slowly beats as heavy bronze does, the high ones dying first and the hum lasting longest;
       air:    a light, smooth reverb, wide in stereo, with no echoes.
     Pitched between a temple-sized bell and a church bell: weight below, a clear singing tone on top.
     A speaker button beside the heart turns it off (remembered in localStorage) or rings it again. If the browser has
     not allowed sound yet, the stroke is skipped, never held back to go off later. */
  const BELL_CARDS = { op15: ['OP15-116 P1'] };
  const BELL_KEY = 'cardraw.sound';
  let bell = null, bellCtx = null, bellBuf = null;
  const soundOn = () => { try { return localStorage.getItem(BELL_KEY) !== 'off'; } catch { return true; } };
  function bellRender() {
    if (bellBuf) return bellBuf;
    const SR = 32000, LEN = 18, OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    const ac = new OAC(2, SR * LEN, SR), T = 0.02;
    const gain = v => { const g = ac.createGain(); g.gain.value = v; return g; };
    const filt = (type, f, q) => { const b = ac.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q) b.Q.value = q; return b; };
    const noise = (sec, shape) => {
      const b = ac.createBuffer(2, Math.ceil(SR * sec), SR);
      for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * shape(i / SR); }
      return b;
    };
    const dry = gain(1), out = gain(1);
    // the mouth of the bell opening: dark at the blow, bright a moment later, then slowly closing again
    const mouth = filt('lowpass', 420, 0.8);
    mouth.frequency.setValueAtTime(900, T);
    mouth.frequency.exponentialRampToValueAtTime(9200, T + 0.05);
    mouth.frequency.exponentialRampToValueAtTime(3700, T + 5);
    mouth.connect(dry);
    // [ratio to the prime, level, seconds to fall 60 dB]
    const F = 156;
    [[0.5, 0.62, 24], [1, 0.95, 20], [1.19, 0.62, 16], [1.5, 0.24, 12], [2, 1, 15], [2.52, 0.2, 8], [2.67, 0.16, 7], [3, 0.55, 10],
     [4, 0.51, 8.5], [5.1, 0.26, 5.5], [6.2, 0.2, 4], [7.6, 0.13, 2.8], [9.1, 0.1, 2], [11.4, 0.07, 1.3], [14.2, 0.05, 0.8]
    ].forEach(([r, lv, sec], i) => {
      for (const side of [-1, 1]) {
        const o = ac.createOscillator(), g = gain(0), p = ac.createStereoPanner ? ac.createStereoPanner() : gain(1);
        o.frequency.value = F * r + side * (0.12 + i * 0.05);
        if (p.pan) p.pan.value = side * Math.min(0.7, 0.12 + i * 0.05);
        g.gain.setValueAtTime(0, T);
        g.gain.linearRampToValueAtTime(lv * 0.5, T + (r < 1 ? 0.09 : r < 2 ? 0.022 : 0.006));   // the hum swells in behind the blow
        g.gain.setTargetAtTime(0, T + 0.1, sec / 6.9);
        o.connect(g); g.connect(p); p.connect(mouth); o.start(T); o.stop(Math.min(LEN, T + sec * 1.1));
      }
    });
    // the blow itself: a falling low thud, and struck metal
    const th = ac.createOscillator(), tg = gain(0);
    th.frequency.setValueAtTime(170, T); th.frequency.exponentialRampToValueAtTime(52, T + 0.16);
    tg.gain.setValueAtTime(0, T); tg.gain.linearRampToValueAtTime(0.76, T + 0.004); tg.gain.setTargetAtTime(0, T + 0.02, 0.055);
    th.connect(tg); tg.connect(dry); th.start(T); th.stop(T + 1);
    const cl = ac.createBufferSource(), cf = filt('bandpass', 2600, 0.8), cg = gain(0.7);
    cl.buffer = noise(0.3, t => Math.exp(-t / 0.028)); cl.connect(cf); cf.connect(cg); cg.connect(dry); cl.start(T);
    // the air: no echoes, only a light, smooth reverb under the ring so it still carries
    dry.connect(out);
    const rv = ac.createConvolver(), rl = filt('lowpass', 4200), rg = gain(0.26);
    rv.buffer = noise(3, t => (t < 0.02 ? t / 0.02 : 1) * Math.exp(-t / 0.75) * Math.min(1, 3 - t));
    dry.connect(rv); rv.connect(rl); rl.connect(rg); rg.connect(out);
    out.connect(ac.destination);
    bellBuf = new Promise((ok, no) => { ac.oncomplete = e => ok(e.renderedBuffer); const p = ac.startRendering(); p && p.catch && p.catch(no); }).then(buf => {
      // loud but never clipped: soft-saturate to thicken the blow, level to -7 dB, let the very end fade to nothing
      const chs = [buf.getChannelData(0), buf.getChannelData(1)];
      let pk = 0, top = 0;
      for (const d of chs) for (let i = 0; i < d.length; i++) pk = Math.max(pk, Math.abs(d[i]));
      for (const d of chs) for (let i = 0; i < d.length; i++) { d[i] = Math.tanh(d[i] / pk * 1.2); top = Math.max(top, Math.abs(d[i])); }
      const n = buf.length, tail = SR * 5;
      for (const d of chs) for (let i = 0; i < n; i++) d[i] *= 0.434 / top * Math.min(1, (n - 1 - i) / tail);
      return buf;
    });
    bellBuf.catch(() => { bellBuf = null; });
    return bellBuf;
  }
  // built as the pointer reaches (or a finger lands on) the card, so the stroke is ready in time
  for (const ev of ['pointerover', 'pointerdown', 'focusin']) document.addEventListener(ev, e => {
    if (bellBuf || !soundOn() || !(window.OfflineAudioContext || window.webkitOfflineAudioContext)) return;
    const el = e.target.closest && e.target.closest('[data-code]');
    if (el && Object.values(BELL_CARDS).some(l => l.includes(el.dataset.code))) bellRender().catch(() => {});
  }, { passive: true });
  function bellHush(o, sec) {
    if (!o.src) return;
    const { src, g } = o, t = bellCtx.currentTime; o.src = null;
    g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(g.gain.value, t); g.gain.setTargetAtTime(0, t, sec / 4);
    src.stop(t + sec * 1.5);
  }
  // called straight from the tap that opens the card: iOS only unlocks sound inside the tap, not a moment later
  function bellWake() {
    bellCtx = bellCtx || new (window.AudioContext || window.webkitAudioContext)();
    if (bellCtx.state !== 'running') bellCtx.resume().catch(() => {});
  }
  async function bellRing(o) {
    const asked = performance.now();
    try {
      bellWake();
      const buf = await bellRender();
      for (let k = 0; k < 10 && bellCtx.state !== 'running'; k++) await new Promise(r => setTimeout(r, 50));
      if (bell !== o || !soundOn() || bellCtx.state !== 'running' || performance.now() - asked > 4000) return;
      bellHush(o, 0.15);
      const src = bellCtx.createBufferSource(), g = bellCtx.createGain();
      src.buffer = buf; src.connect(g); g.connect(bellCtx.destination); src.start();
      o.src = src; o.g = g;
      src.onended = () => { if (o.src === src) o.src = null; };
    } catch { /* no Web Audio here: the card simply stays silent */ }
  }
  // the speaker button beside the heart, for a card that makes a sound; the choice is remembered for all of them
  function soundButton(peek, name, onChange) {
    const act = peek.querySelector('.peek-act');
    if (!act) return null;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'fx-sound';
    const paint = () => {
      const on = soundOn();
      b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', name); b.title = `${name} ${on ? '끄기' : '켜기'}`;
      b.innerHTML = `<i class="ph ph-speaker-${on ? 'high' : 'slash'}" aria-hidden="true"></i>`;
    };
    b.addEventListener('click', e => {
      e.stopPropagation();
      const on = !soundOn();
      try { localStorage.setItem(BELL_KEY, on ? 'on' : 'off'); } catch { /* private mode */ }
      paint();
      onChange(on);
    });
    paint(); act.appendChild(b);
    return b;
  }
  // a sound file, fetched and decoded once
  const sndBuf = {};
  function sndLoad(name) {
    return sndBuf[name] || (sndBuf[name] = fetch(`assets/fx/${name}.mp3?v=3`).then(r => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(b => new Promise((ok, no) => { const p = bellCtx.decodeAudioData(b, ok, no); if (p && p.catch) p.catch(no); }))
      .catch(e => { delete sndBuf[name]; throw e; }));
  }
  // fades out everything `o` is playing (o.snd: its voices; o.take: which go at playing this is, so a late load stays silent)
  function sndHush(o, sec) {
    o.take++;
    for (const { src, g } of o.snd.splice(0)) {
      const t = bellCtx.currentTime, v = g.gain.value;
      g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(v, t); g.gain.setTargetAtTime(0, t, sec / 4);
      try { src.stop(t + sec * 1.5); } catch { /* already over */ }
    }
  }
  // plays a file once, from the top; too late, or sound not allowed yet, and it is skipped, never held back
  function sndOnce(o, file, loud, live) {
    sndHush(o, .1);
    const take = o.take, asked = performance.now();
    try {
      bellWake();
      sndLoad(file).then(buf => {
        if (!live() || take !== o.take || !soundOn() || bellCtx.state !== 'running' || performance.now() - asked > 4000) return;
        const src = bellCtx.createBufferSource(), g = bellCtx.createGain();
        src.buffer = buf; g.gain.value = loud; src.connect(g); g.connect(bellCtx.destination);
        src.start(); o.snd.push({ src, g });
      }).catch(() => {});
    } catch { /* no Web Audio here: the card stays silent */ }
  }
  // music rests while the page is out of sight; returns what undoes it
  function sndAway() {
    const away = () => { if (bellCtx) document.hidden ? bellCtx.suspend().catch(() => {}) : bellWake(); };
    document.addEventListener('visibilitychange', away);
    return () => document.removeEventListener('visibilitychange', away);
  }

  /* --- Little Laboon (EB01-048 P1): as the detail opens, the whale chirps the way a calf might: two pairs of high,
     dolphin-like peeps. Once; the speaker button calls him again. */
  const CRIES = { eb01: { 'EB01-048 P1': { file: 'laboon', loud: .34 } } };
  let cry = null;
  function cryStop() {
    if (!cry) return;
    const o = cry; cry = null;
    clearTimeout(o.t); if (o.btn) o.btn.remove();
    sndHush(o, .6);
  }
  function cryFor(peek, card, code, set, delay) {
    cryStop();
    const s = set ? (CRIES[set] || {})[code] : Object.values(CRIES).map(m => m[code]).find(Boolean);
    if (!s || !card || !(window.AudioContext || window.webkitAudioContext)) return;
    const o = cry = { s, t: 0, btn: null, snd: [], take: 0 }, play = () => sndOnce(o, s.file, s.loud, () => cry === o);
    o.btn = soundButton(peek, '울음소리', on => on ? play() : sndHush(o, .3));
    if (soundOn()) { try { bellWake(); sndLoad(s.file).catch(() => {}); } catch { /* no Web Audio */ } }
    o.t = setTimeout(() => { if (cry === o && !peek.hidden && soundOn()) play(); }, delay);
  }
  /* --- "DON!!" (the Red Hair Pirates at Marineford, OP09-020 P2): the print is one manga panel in crimson ink with the
     sound effect set in gold-edged lettering, so the page becomes the rest of that panel. It fades to paper and goes quiet;
     then the lettering is stamped behind the card (over it on a phone, where there is no room beside it), the card jolts, focus lines shoot out from behind it and draw away, and a ring runs out through the screentone. What stays
     is tone in the corners, breathing, and the lettering as a faint print. Tossing
     the card stamps it again as it lands. Reduced motion: paper, still tone and the faint lettering. */
  const PANEL_CARDS = { prb02: ['OP09-020 P2'] };
  let panel = null;
  function panelStop() {
    if (!panel) return;
    const o = panel; panel = null;
    o.ts.forEach(clearTimeout); cancelAnimationFrame(o.raf); if (o.off) o.off();
    o.els.forEach(e => e.classList.add('is-off'));
    setTimeout(() => o.els.forEach(e => e.remove()), 480);
  }
  // the lettering, brush-cut blocks in a 100 x 100 box per glyph; a number pair is a corner, four numbers a curve
  const PANEL_GLYPH = {
    do: [[[23, 3], [47, 0], [46, 31], [60, 37, 91, 57], [81, 78], [62, 66, 45, 58], [44, 99], [17, 101], [21, 50]],
      [[58, 8], [69, 3], [80, 25], [69, 31]], [[77, 1], [88, -4], [99, 18], [88, 24]]],
    n: [[[4, 15], [15, 2], [33, 10, 47, 26], [35, 43], [21, 27, 4, 15]],
      [[3, 79], [52, 76, 81, 13], [102, 25], [78, 98, 12, 102], [3, 79]]],
    ex: [[[8, 1], [36, -2], [29, 67], [17, 68]], [[13, 78], [29, 76], [31, 94], [14, 96]],
      [[55, 4], [84, 0], [73, 68], [61, 69]], [[57, 79], [73, 77], [75, 95], [58, 97]]]
  };
  function panelGlyph(kind, w, h) {
    const dpr = Math.min(devicePixelRatio || 1, 2), pad = h * .09, cv = document.createElement('canvas'), x = cv.getContext('2d'), s = h / 100;
    cv.width = Math.ceil((w + pad * 2) * dpr); cv.height = Math.ceil((h + pad * 2) * dpr);
    cv.className = 'fx-panel-don'; cv.style.width = `${w + pad * 2}px`; cv.style.height = `${h + pad * 2}px`; cv.style.margin = `${-pad}px`;
    x.scale(dpr, dpr); x.translate(pad, pad);
    const path = new Path2D(), kx = w / 100;
    for (const part of PANEL_GLYPH[kind]) {
      part.forEach((p, i) => p.length === 4 ? path.quadraticCurveTo(p[0] * kx, p[1] * s, p[2] * kx, p[3] * s) : path[i ? 'lineTo' : 'moveTo'](p[0] * kx, p[1] * s));
      path.closePath();
    }
    x.lineJoin = 'miter'; x.miterLimit = 3;
    // a paper margin round it, then the gold edge, light at the top as on the foil
    x.strokeStyle = '#fffaf8'; x.lineWidth = h * .075; x.stroke(path);
    const g = x.createLinearGradient(0, 0, w * .5, h);
    [[0, '#e3b45c'], [.3, '#c98f3c'], [.52, '#efcf86'], [.75, '#b97c2c'], [1, '#d9a64c']].forEach(([p, c]) => g.addColorStop(p, c));
    x.strokeStyle = g; x.lineWidth = h * .045; x.stroke(path);
    x.save(); x.clip(path);
    const f = x.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#8f1326'); f.addColorStop(.45, '#b81f38'); f.addColorStop(1, '#d9304b');
    x.fillStyle = f; x.fillRect(-pad, -pad, w + pad * 2, h + pad * 2);
    // screentone rising from the foot, and the dry streaks a fast brush leaves
    x.fillStyle = 'rgb(255 236 232 / .5)'; x.beginPath();
    const q = Math.max(4, h / 46);
    for (let j = 0, y = h; y > h * .42; y -= q * .5, j++) for (let a = j & 1 ? q / 2 : 0; a < w; a += q) { const r = q * .36 * ((y / h - .42) / .58) ** 1.3; if (r > .25) { x.moveTo(a + r, y); x.arc(a, y, r, 0, 6.3); } }
    x.fill();
    x.lineCap = 'round';
    for (let k = 0; k < 26; k++) {
      const a = R(0, w), y = R(-.05, .8) * h, l = R(.08, .34) * h; x.strokeStyle = k % 3 ? 'rgb(96 8 26 / .3)' : 'rgb(255 226 224 / .5)'; x.lineWidth = R(.4, 1.3) * h / 200;
      x.beginPath(); x.moveTo(a, y); x.lineTo(a - l * .06, y + l); x.stroke();
    }
    x.restore();
    return cv;
  }
  function panelFor(peek, card, code, set, delay) {
    panelStop();
    if (!card || !(set ? PANEL_CARDS[set] || [] : Object.values(PANEL_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info');
    const o = panel = { ts: [], raf: 0, els: [], off: null };
    const after = (ms, f) => o.ts.push(setTimeout(() => { if (panel === o && !peek.hidden) f(); }, ms));
    after(delay, () => {
      const make = cls => { const e = document.createElement('div'); e.className = `fx-panel ${cls}`; e.setAttribute('aria-hidden', 'true'); peek.append(e); o.els.push(e); return e; };
      const back = make('fx-panel-back'), front = make('fx-panel-front');
      back.innerHTML = '<div class="fx-panel-view"><canvas></canvas></div>';
      const cv = back.querySelector('canvas'), c = cv.getContext('2d');
      let W, H, dpr, C, I, under, dots, lines = [], don = [], w0, hit = -1e9;
      const fit = () => {
        W = peek.clientWidth; H = peek.clientHeight; dpr = Math.min(devicePixelRatio || 1, 1.5); w0 = W;
        for (const e of [back, front]) e.style.height = '0';
        back.firstElementChild.style.top = `-${getComputedStyle(peek).paddingTop}`;
        const full = Math.max(H, peek.scrollHeight); for (const e of [back, front]) e.style.height = `${full}px`;
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
        C = restBox(fig, peek); I = info && restBox(info, peek); under = !I || I.l < C.r;
        // the tone: a 45-degree screen, heavier toward the corners
        const q = under ? 7 : 9, mx = W / 2, my = H / 2; dots = [];
        for (let j = 0, y = 0; y < H + q; y += q / 2, j++) for (let a = j & 1 ? q / 2 : 0; a < W + q; a += q) {
          const d = Math.abs((a - mx) / mx) ** 2.4 + Math.abs((y - my) / my) ** 2.4, t = Math.max(0, Math.min(1, (d - .62) / 1.5));
          dots.push(a, y, t * t * (3 - 2 * t) * (under ? .3 : .42), Math.sin(a * .011 + 1) + Math.sin(y * .013 - a * .004));
        }
        dots.q = q;
        // the lettering
        don.forEach(e => e.remove()); don = [];
        const put = (kind, x, y, w, h, rot) => { const e = panelGlyph(kind, w, h); e.style.left = `${x}px`; e.style.top = `${y}px`; e.style.rotate = `${rot}deg`; e.style.opacity = 0; (under ? front : back).append(e); don.push(e); };
        const cw = C.r - C.l, ch = C.b - C.t;
        if (under) {                                                              // across the card's shoulders, over it
          const h = cw * .46, y = C.t + ch * .17, x = (W - h * 2.36) / 2;
          put('do', x, y + h * .1, h * .88, h * 1.12, -7); put('n', x + h * .84, y + h * .06, h * .88, h * .88, -5); put('ex', x + h * 1.74, y - h * .12, h * .6, h * .96, 7);
        } else {                                                                  // from behind it: one side large, the other running off the top
          const h = Math.min(ch * .74, C.l * 1.75), w = h * .84, t = Math.max(150, I.t - 4), n = t + 46;
          put('do', C.l - w * .7, C.t - h * .1, w, h, -8);
          put('n', C.r - n * .1, -44, n * 1.06, n * .92, -5); put('ex', C.r + n * 1.03, -34, n * .62, n * .9, 8);
        }
      };
      const paint = now => {
        const u = (now - hit) / 1000, sy = peek.scrollTop, cx = (C.l + C.r) / 2, cy = (C.t + C.b) / 2 - sy, far = Math.hypot(W, H);
        c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
        // tone: it breathes in slow patches; a stamp sends one ring out through it
        const ring = u >= 0 && u < 1.5, r0 = far * (1 - (1 - Math.min(1, u / 1.5)) ** 2.4), band = 90 + u * 120, up = ring ? .62 * (1 - u / 1.5) ** 1.2 : 0, q = dots.q, s = now / 1000;
        c.fillStyle = '#b3203a'; c.globalAlpha = .46; c.beginPath();
        for (let i = 0; i < dots.length; i += 4) {
          const x = dots[i], y = dots[i + 1]; let v = dots[i + 2];
          if (v) v *= 1 + .17 * Math.sin(s * .95 + dots[i + 3] * 1.3);
          if (ring) { const e = (Math.hypot(x - cx, y - cy) - r0) / band; if (e > -1 && e < 1) v += up * (1 - e * e) ** 2; }
          if (v < .012) continue;
          const r = q * .5 * Math.sqrt(Math.min(.8, v));
          c.moveTo(x + r, y); c.arc(x, y, r, 0, 6.283);
        }
        c.fill();
        // focus lines: each a sliver, its point toward the card; they shoot out, then the points draw away after them
        if (u >= 0 && u < 2.9) {
          const go = 1 - 2 ** (-10 * Math.min(1, u / .34)), k = Math.max(0, Math.min(1, (u - .22) / 2.6)), away = 1 - (1 - k) ** 1.5;
          c.globalAlpha = .7 * (1 - k) ** 1.15; c.fillStyle = '#a01a31'; c.beginPath();
          for (const l of lines) {
            const a = l.r + (far - l.r) * away * l.v, b = l.r + (far * 1.05 - l.r) * go; if (b <= a + 4) continue;
            const w = l.w * (b - a) / far, ca = Math.cos(l.a), sa = Math.sin(l.a), x1 = cx + ca * b, y1 = cy + sa * b;
            c.moveTo(cx + ca * a, cy + sa * a); c.lineTo(x1 - sa * w, y1 + ca * w); c.lineTo(x1 + sa * w, y1 - ca * w); c.closePath();
          }
          c.fill();
        }
        // the facts stay readable
        if (I) {
          const x0 = (I.l + I.r) / 2, y0 = (I.t + I.b) / 2 - sy, rx = (I.r - I.l) / 2 + 100, ry = (I.b - I.t) / 2 + 90;
          if (y0 - ry < H && y0 + ry > 0) {
            c.save(); c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out'; c.translate(x0, y0); c.scale(rx, ry);
            const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, 'rgb(0 0 0 / .9)'); g.addColorStop(.72, 'rgb(0 0 0 / .84)'); g.addColorStop(1, 'rgb(0 0 0 / 0)');
            c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore();
          }
        }
      };
      const stamp = () => {
        hit = performance.now();
        const n = under ? 70 : 120, cw = C.r - C.l, ch = C.b - C.t;
        lines = Array.from({ length: n }, (_, i) => {
          const a = (i + R(-.9, .9)) / n * 6.283, e = 1 / Math.max(Math.abs(Math.cos(a)) / (cw / 2), Math.abs(Math.sin(a)) / (ch / 2));   // where it leaves the card
          return { a, r: e * R(.9, 1.12) + (Math.random() < .35 ? R(20, 130) : 0), w: (Math.random() < .2 ? R(9, 17) : R(2, 7)) * (under ? .6 : 1), v: R(.75, 1.1) };
        });
        don.forEach((e, i) => {
          e.getAnimations().forEach(a => a.cancel());
          const rest = e.style.opacity = under ? 0 : .12, T = under ? 2100 : 3400, at = ms => ms / T;
          e.animate([
            { opacity: 0, transform: 'scale(1.75)', ...(under ? {} : { filter: 'blur(5px)' }), easing: 'cubic-bezier(.6, 0, .9, .5)' },
            { opacity: 1, transform: 'scale(.955)', ...(under ? {} : { filter: 'blur(0)' }), offset: at(110), easing: 'cubic-bezier(.2, .8, .3, 1)' },
            { opacity: 1, transform: 'scale(1.012)', offset: at(220), easing: 'ease-out' },
            { opacity: 1, transform: 'scale(1)', ...(under ? {} : { filter: 'blur(0)' }), offset: at(340) },
            { opacity: 1, transform: 'scale(1)', offset: at(under ? 1050 : 1500), easing: 'cubic-bezier(.4, 0, .3, 1)' },
            { opacity: rest, transform: 'scale(1)' }
          ], { duration: T, delay: i * 55, fill: 'backwards' });
        });
        // the blow reaches the card: a short jolt that dies away (the toss and the tilt use transform, this does not)
        after(105, () => { fig.animate({ translate: ['0 0', '-5px 7px', '5px -4px', '-3px 3px', '2px -1px', '0 0'] }, { duration: 340, easing: 'ease-out' }); if (navigator.vibrate) try { navigator.vibrate(14); } catch { /* not allowed */ } });
      };
      const still = () => { if (!under) don.forEach(e => { e.style.opacity = .12; }); paint(0); };
      fit();
      requestAnimationFrame(() => { if (panel === o) o.els.forEach(e => e.classList.add('is-on')); });
      let rt = 0, thrown = 0;
      const onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (panel === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { fit(); if (reduce) still(); else if (!under) don.forEach(e => { e.style.opacity = .12; }); } }, 160); };
      const onToss = e => {
        if (reduce || e.target.closest('button, a') || performance.now() - thrown < 900) return;
        thrown = performance.now();
        after(655, stamp);                                                         // the blow falls as the card comes down
      };
      const onScroll = () => { if (reduce) paint(0); };
      fig.addEventListener('click', onToss); addEventListener('resize', onSize); if (reduce) peek.addEventListener('scroll', onScroll, { passive: true });
      o.off = () => { clearTimeout(rt); fig.removeEventListener('click', onToss); removeEventListener('resize', onSize); peek.removeEventListener('scroll', onScroll); };
      if (reduce) { still(); return; }
      after(720, stamp);
      let drawn = 0;
      const tick = now => {
        if (panel !== o) return;
        o.raf = requestAnimationFrame(tick);
        if (now - hit > 3000 && now - drawn < (peek.scrollTop !== tick.sy ? 0 : 66)) return;      // breathing alone needs few frames
        tick.sy = peek.scrollTop; drawn = now; paint(now);
      };
      o.raf = requestAnimationFrame(tick);
    });
  }

  /* --- The big top (Cross Guild, OP09-057 P2): the print is a circus bill, cream and sea-blue stripes, gold edges, engraved
     shading, so the page becomes its stage. The striped curtain drops behind the card and is drawn aside and tied; two
     spotlights search the tent and lock into an X behind the card (the guild's cross); confetti bursts where they meet, a few
     red noses among it. What stays: the valance and drapes stirring, the beams breathing, a thread of Crocodile's cigar
     smoke. Tossing the card is Buggy's own trick instead of a spin: it comes apart along clean cuts (Buggy, Crocodile and
     Mihawk each keep a piece of their own), the pieces hang in the
     air, his face the highest and wagging, and snap back together. Drawn in the card's own colours.
     Reduced motion: the open stage, still. */
  const BIGTOP_CARDS = { prb02: ['OP09-057 P2'] };
  const BIGTOP_SEA = [[0, '#1d5a78'], [.34, '#4692a6'], [.68, '#5f7fb8'], [1, '#4c4f97']], BIGTOP_PAPER = [[0, '#fbfdf4'], [.5, '#e4f3f3'], [1, '#d6dcf0']];
  const BIGTOP_BITS = [['#d9ab55', '#f2d795'], ['#3f8a9c', '#8cc7cc'], ['#5f72b8', '#aab8e2'], ['#6a5aa6', '#b3a6da'], ['#fbfdf4', '#d5e6ea'], ['#a5dccf', '#dff5ef']];
  // where the card comes apart (shares of its width and height): along the gold X the print draws between the three of them
  const BIGTOP_CUTS = [
    [[0, 0], [.2, 0], [.2, .285], [0, .31]], [[.2, 0], [.79, 0], [.79, .28], [.5, .478], [.2, .285]], [[.79, 0], [1, 0], [1, .3], [.79, .28]],
    [[0, .31], [.2, .285], [.43, .432], [.31, .735], [0, .705]], [[.43, .432], [.5, .478], [.57, .43], [.69, .735], [.31, .735]], [[.57, .43], [.79, .28], [1, .3], [1, .75], [.69, .735]],
    [[0, .705], [.31, .735], [.39, 1], [0, 1]], [[.31, .735], [.69, .735], [.6, 1], [.39, 1]], [[.69, .735], [1, .75], [1, 1], [.6, 1]]
  ];
  let bigtop = null;
  function bigtopStop() {
    if (!bigtop) return;
    const o = bigtop; bigtop = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); if (o.off) o.off();
    if (o.whole) o.whole();
    if (o.facts) o.facts.forEach(a => a.cancel());
    o.peek.classList.remove('is-bigtop');
    o.els.forEach(e => e.classList.add('is-off'));
    setTimeout(() => o.els.forEach(e => e.remove()), 480);
  }
  const polyMid = p => { let a = 0, x = 0, y = 0; p.forEach((u, i) => { const v = p[(i + 1) % p.length], c = u[0] * v[1] - v[0] * u[1]; a += c; x += (u[0] + v[0]) * c; y += (u[1] + v[1]) * c; }); return { x: x / (3 * a), y: y / (3 * a) }; };
  function bigtopFor(peek, card, code, set, delay) {
    bigtopStop();
    if (!card || !(set ? BIGTOP_CARDS[set] || [] : Object.values(BIGTOP_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info'), rnd = Math.random;
    const o = bigtop = { peek, fig, t: 0, raf: 0, els: [], off: null, split: null, whole: null };
    o.t = setTimeout(() => {
      if (bigtop !== o || peek.hidden) return;
      const make = cls => { const e = document.createElement('div'); e.className = `fx-bigtop ${cls}`; e.setAttribute('aria-hidden', 'true'); e.innerHTML = '<div class="fx-bigtop-view"></div>'; peek.append(e); o.els.push(e); return e; };
      const back = make('fx-bigtop-back'), front = make('fx-bigtop-front');
      const sheet = (e, n) => { const v = document.createElement('canvas'); e.firstElementChild.append(v); return v.getContext('2d', n); };
      const g = sheet(back), c = sheet(back), d = sheet(back), f = sheet(front);       // ground, stage, confetti, confetti in front
      back.prepend(g.canvas);                                  // the ground scrolls with the card; the stage stays with the window
      const clamp = k => Math.max(0, Math.min(1, k)), ease = k => { k = clamp(k); return k * k * (3 - 2 * k); }, mix = (a, b, k) => a + (b - a) * k;
      const ramp = (x, stops, y0, y1) => { const q = x.createLinearGradient(0, y0, 0, y1); stops.forEach(([p, s]) => q.addColorStop(p, s)); return q; };
      let W, H, dpr, C, I, under, w0, sea, paper, gold, born = 0, bits = [], burst = false;
      const fit = () => {
        W = peek.clientWidth; H = peek.clientHeight; dpr = Math.min(devicePixelRatio || 1, 1.5); w0 = W;
        const pt = getComputedStyle(peek).paddingTop;
        for (const e of [back, front]) { e.style.height = '0'; e.lastElementChild.style.top = `-${pt}`; }
        const full = Math.max(H, peek.scrollHeight); for (const e of [back, front]) e.style.height = `${full}px`;
        for (const x of [g, c, d, f]) { x.canvas.width = Math.round(W * dpr); x.canvas.height = Math.round((x === g ? full : H) * dpr); }
        C = restBox(fig, peek); I = info && restBox(info, peek); under = !I || I.l < C.r;
        sea = ramp(c, BIGTOP_SEA, 0, H); paper = ramp(c, BIGTOP_PAPER, 0, H);
        gold = c.createLinearGradient(0, 0, W * .5, H); [[0, '#e8c478'], [.2, '#b98f3e'], [.42, '#f0d694'], [.66, '#b08434'], [1, '#e0b765']].forEach(([p, s]) => gold.addColorStop(p, s));
        // the ground: the print's shifting mint and lavender, engraved with rays that thicken outward
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        const q = g.createLinearGradient(0, 0, W, full); [[0, '#b9dfe2'], [.36, '#e6f3f1'], [.64, '#dfe4f3'], [1, '#bfc3e4']].forEach(([p, s]) => q.addColorStop(p, s));
        g.fillStyle = q; g.fillRect(0, 0, W, full);
        const cx = (C.l + C.r) / 2, cy = (C.t + C.b) / 2, far = Math.hypot(W, full), n = under ? 130 : 250;
        g.fillStyle = 'rgb(38 104 130 / .34)'; g.beginPath();
        for (let i = 0; i < n; i++) {
          const a = (i + R(-.35, .35)) / n * 6.283, r0 = far * R(.3, .5), w = far * 6.283 / n * R(.1, .23), ca = Math.cos(a), sa = Math.sin(a);
          g.moveTo(cx + ca * r0, cy + sa * r0); g.lineTo(cx + ca * far - sa * w, cy + sa * far + ca * w); g.lineTo(cx + ca * far + sa * w, cy + sa * far - ca * w); g.closePath();
        }
        g.fill();
        if (I) {                                               // paper left clean under the facts
          g.save(); if (under) g.globalAlpha = .62; g.translate((I.l + I.r) / 2, (I.t + I.b) / 2); g.scale((I.r - I.l) / 2 + 130, (I.b - I.t) / 2 + (under ? 60 : 110));
          const p = g.createRadialGradient(0, 0, 0, 0, 0, 1); p.addColorStop(0, 'rgb(243 249 248 / .96)'); p.addColorStop(.68, 'rgb(243 249 248 / .86)'); p.addColorStop(1, 'rgb(243 249 248 / 0)');
          g.fillStyle = p; g.fillRect(-1, -1, 2, 2); g.restore();
        }
      };
      // one drape, its left half; the right is its mirror. f: 0 at the wall, 1 at the leading edge
      const drape = (t, drop, open) => {
        const n = under ? 5 : 9, TW = under ? W * .2 : Math.min(W * .19, I ? W - I.r - 12 : W), GW = under ? 13 : W * .034, FW = under ? 15 : W * .078, ty = H * .6, Y = H * drop + 4, N = 22;
        const at = (f, y) => {
          const q = y / ty, tie = -5 + f * GW, a = f * TW, b = f * FW;
          const held = y < ty ? tie + (a - tie) * (1 - q ** 1.9) : tie + (b - tie) * ((y - ty) / (H - ty)) ** .75;
          const k = ease(open * 1.3 - .3 * (1 - y / H)), stir = Math.sin(t * .75 + f * 4.2 + y * .0065) * (under ? 1 : 2.6) * f * (y < ty ? Math.sin(Math.PI * Math.min(1, q)) : .8) + Math.sin(k * Math.PI) * Math.sin(y * .011 + f * 5) * 12;
          return mix(f * W * .505, held, k) + stir;
        };
        const edge = (f, up) => { for (let i = 0; i <= N; i++) { const y = Y * (up ? 1 - i / N : i / N); c.lineTo(at(f, y), y); } };
        for (const m of [1, -1]) {
          c.save(); if (m < 0) { c.translate(W, 0); c.scale(-1, 1); }
          for (let j = 0; j < n; j++) {
            c.fillStyle = j % 2 ? paper : sea; c.beginPath(); c.moveTo(at(j / n, 0), 0); edge(j / n); edge((j + 1) / n, true); c.closePath(); c.fill();
            // engraved folds: lines crowding toward the stripe's far side
            c.strokeStyle = j % 2 ? 'rgb(84 112 172 / .42)' : 'rgb(12 46 78 / .4)';
            (under ? [.7, .88] : [.46, .62, .75, .85, .93]).forEach((u, i) => { c.lineWidth = .5 + i * .16; c.beginPath(); edge((j + u) / n); c.stroke(); });
            c.strokeStyle = 'rgb(16 58 88 / .62)'; c.lineWidth = 1; c.beginPath(); edge((j + 1) / n); c.stroke();
          }
          c.strokeStyle = '#8a6626'; c.lineWidth = under ? 3 : 5.4; c.beginPath(); edge(1); c.stroke();
          c.strokeStyle = gold; c.lineWidth = under ? 2 : 3.8; c.beginPath(); edge(1); c.stroke();
          if (drop < 1) { c.lineWidth = 5; c.beginPath(); c.moveTo(0, Y); c.lineTo(at(1, Y), Y); c.stroke(); }
          // the cord and its tassel
          const tied = ease((open - .72) / .28);
          if (tied > 0) {
            const x1 = at(1, ty) + 3, h = under ? 5 : 10;
            c.globalAlpha = tied; c.lineCap = 'round'; c.strokeStyle = '#8a6626'; c.lineWidth = h + 2; c.beginPath(); c.moveTo(-8, ty - h * .9); c.quadraticCurveTo(x1 * .5, ty + h * .9, x1, ty - h * .1); c.stroke();
            c.strokeStyle = gold; c.lineWidth = h; c.stroke();
            if (!under) {
              c.strokeStyle = 'rgb(110 76 20 / .6)'; c.lineWidth = 1; c.beginPath(); for (let i = 1; i < 9; i++) { const x = x1 * i / 9, y = ty - h * .9 + Math.sin(i / 9 * 2.6) * h * .85; c.moveTo(x - 3, y + 4); c.lineTo(x + 3, y - 4); } c.stroke();
              const s = Math.sin(t * .9) * 2.4, bx = x1 * .62, by = ty + h * .4;
              c.fillStyle = gold; c.strokeStyle = '#8a6626'; c.beginPath(); c.arc(bx + s * .2, by + 6, 5.5, 0, 6.3); c.fill(); c.stroke();
              c.beginPath(); c.moveTo(bx - 4, by + 11); c.quadraticCurveTo(bx - 9 + s * .6, by + 26, bx - 8 + s, by + 42); c.lineTo(bx + 9 + s, by + 42); c.quadraticCurveTo(bx + 9 + s * .6, by + 26, bx + 5, by + 11); c.closePath(); c.fill(); c.stroke();
              c.beginPath(); for (let i = -2; i < 3; i++) { c.moveTo(bx + i * 1.4, by + 13); c.lineTo(bx + i * 3.4 + s, by + 41); } c.stroke();
            }
            c.globalAlpha = 1; c.lineCap = 'butt';
          }
          c.restore();
        }
      };
      const valance = (t, drop) => {
        const n = Math.round(W / (under ? 46 : 88)) | 1, w = W / n, V = under ? 13 : 34, D = w * (under ? .44 : .46), up = (V + D + 10) * (1 - drop);
        c.save(); c.translate(0, -up);
        const shade = c.createLinearGradient(0, V, 0, V + D + (under ? 16 : 30)); shade.addColorStop(0, 'rgb(14 48 78 / .34)'); shade.addColorStop(1, 'rgb(14 48 78 / 0)'); c.fillStyle = shade; c.fillRect(0, 0, W, V + D + 30);
        for (let i = 0; i < n; i++) {
          const x = i * w, s = Math.sin(t * .95 + i * .55) * (under ? .9 : 2.2), y = V + Math.sin(t * .8 + i * .55 + 1) * .9;
          const lobe = () => { c.beginPath(); c.moveTo(x, -4); c.lineTo(x, V); c.bezierCurveTo(x + s * .5, y + D * 1.25, x + w + s * .5, y + D * 1.25, x + w, V); c.lineTo(x + w, -4); c.closePath(); };
          lobe(); c.fillStyle = i % 2 ? '#f6faf3' : i % 4 ? '#5f7fb8' : '#2f7c94'; c.fill();
          c.save(); c.clip(); c.strokeStyle = i % 2 ? 'rgb(84 112 172 / .4)' : 'rgb(12 46 78 / .42)'; c.lineWidth = .8; c.beginPath();
          for (const u of [.12, .2, .3, .7, .8, .88]) { c.moveTo(x + w * u, -4); c.quadraticCurveTo(x + w * u, V, x + w * mix(.5, u, .72) + s, y + D); } c.stroke(); c.restore();
          c.beginPath(); c.moveTo(x, V); c.bezierCurveTo(x + s * .5, y + D * 1.25, x + w + s * .5, y + D * 1.25, x + w, V);
          c.strokeStyle = '#8a6626'; c.lineWidth = under ? 2.6 : 4.8; c.stroke(); c.strokeStyle = gold; c.lineWidth = under ? 1.7 : 3.3; c.stroke();
        }
        c.fillStyle = gold; c.strokeStyle = '#8a6626'; c.lineWidth = 1;
        for (let i = 1; i < n; i++) { c.beginPath(); c.arc(i * w, V + (under ? 1.5 : 3), under ? 2.4 : 4.6, 0, 6.3); c.fill(); c.stroke(); }
        c.restore();
      };
      // a spotlight as the engraver would cut it: a flat shaft of paper, gold-ruled, shaded along one side
      const beam = (m, t, on, sweep) => {
        const cx = (C.l + C.r) / 2, cy = (C.t + C.b) / 2 - peek.scrollTop, ch = C.b - C.t, y0 = -H * .06, x0 = cx - m * (cy - y0) * (under ? .62 : 1.12);
        const a = Math.atan2(cy - y0, cx - x0) + m * sweep + Math.sin(t * .5 + m) * .005, L = Math.hypot(W, H) * 1.25, w0 = ch * .045, w1 = w0 + L * .125;
        c.save(); c.translate(x0, y0); c.rotate(a); c.globalAlpha = on;
        const q = c.createLinearGradient(0, 0, L, 0); q.addColorStop(0, 'rgb(255 254 244 / .98)'); q.addColorStop(.45, 'rgb(253 253 246 / .8)'); q.addColorStop(1, 'rgb(250 252 250 / .34)');
        c.fillStyle = q; c.beginPath(); c.moveTo(0, -w0); c.lineTo(L, -w1); c.lineTo(L, w1); c.lineTo(0, w0); c.closePath(); c.fill();
        c.strokeStyle = 'rgb(78 124 170 / .36)';
        for (const u of [.93, .84, .73, .59]) { c.lineWidth = .6 + u * .7; c.beginPath(); c.moveTo(0, w0 * u * m); c.lineTo(L, w1 * u * m); c.stroke(); }
        for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, w0 * s); c.lineTo(L, w1 * s); c.strokeStyle = '#8f6d2e'; c.lineWidth = under ? 2 : 3; c.stroke(); c.strokeStyle = '#e3bd6e'; c.lineWidth = under ? 1.2 : 1.9; c.stroke(); }
        c.restore();
      };
      const smoke = (t, on) => {
        const w = C.r - C.l, h = C.b - C.t, k = under ? .42 : 1, x0 = C.l + 5, y0 = C.t - peek.scrollTop + h * .4, L = h * .48, N = 34, A = [], B = [], M = [];
        for (let i = 0; i <= N; i++) {
          const s = i / N, x = x0 - k * (w * .05 + w * .17 * s ** 1.2) + k * (Math.sin(s * 6.4 - t * .95) * w * .05 + Math.sin(s * 13 - t * 1.5 + 1) * w * .018) * Math.min(1, s * 2), y = y0 - s * L;
          const b = k * (2.5 + w * .052 * s ** .8 * (.35 + .65 * Math.abs(Math.cos(s * 4.6 - t * .5)))); A.push([x - b, y]); B.push([x + b * .8, y + b * .25]); M.push([x + b * .1, y]);
        }
        const line = p => p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y));
        const fade = (r, a) => { const q = c.createLinearGradient(0, y0, 0, y0 - L); q.addColorStop(0, `rgb(${r} / 0)`); q.addColorStop(.12, `rgb(${r} / ${a})`); q.addColorStop(.6, `rgb(${r} / ${a * .75})`); q.addColorStop(1, `rgb(${r} / 0)`); return q; };
        c.save(); c.globalAlpha = on; c.lineJoin = 'round';
        c.fillStyle = fade('252 253 247', .9); c.beginPath(); line(A); line([...B].reverse().map((p, i) => i ? p : p)); c.fill();
        c.strokeStyle = fade('26 78 108', .62); c.lineWidth = 1.1; c.beginPath(); line(A); c.stroke(); c.beginPath(); line(B); c.stroke();
        c.lineWidth = .7; c.beginPath(); line(M.slice(4, 25)); c.stroke(); c.restore();
      };
      const pop = k => {
        const n = Math.round((under ? 70 : 150) * k), cx = (C.l + C.r) / 2, cy = (C.t + C.b) / 2 - peek.scrollTop, cw = C.r - C.l;
        for (let i = 0; i < n; i++) {
          const a = rnd() * 6.283, v = cw * R(1, under ? 2.6 : 3.5), kind = i % 19 === 4 ? 'nose' : i % 13 === 2 ? 'curl' : 'bit';
          bits.push({ kind, x: cx + Math.cos(a) * cw * .3, y: cy + Math.sin(a) * cw * .42, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .95 - cw * .5, w: R(5, 10), h: R(8, 15), r: rnd() * 6.28, vr: R(-3, 3), s: rnd() * 6.28, vs: R(3, 8), fall: R(52, 100), ph: rnd() * 6.28, col: BIGTOP_BITS[rnd() * BIGTOP_BITS.length | 0], near: i % 6 === 0 });
        }
      };
      const flutter = (dt, t) => {
        for (const x of [d, f]) { x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, H); }
        for (let i = bits.length - 1; i >= 0; i--) {
          const b = bits[i], air = Math.exp(-dt * 2.3);
          b.vx *= air; b.vy = b.fall + (b.vy - b.fall) * air; b.x += (b.vx + Math.sin(t * 1.9 + b.ph) * 24) * dt; b.y += b.vy * dt; b.r += b.vr * dt * .6; b.s += b.vs * dt;
          if (b.y > H + 30) { bits.splice(i, 1); continue; }
          const over = I && b.x > I.l - 14 && b.x < I.r + 14 && b.y > I.t - peek.scrollTop - 14 && b.y < I.b - peek.scrollTop + 14;
          b.a = (b.a ?? 1) + ((over ? .22 : 1) - (b.a ?? 1)) * Math.min(1, dt * 7);                  // thin behind the facts, never over them
          const x = b.near && !over ? f : d, q = Math.cos(b.s);
          x.save(); x.globalAlpha = b.a; x.translate(b.x, b.y); x.rotate(b.r); x.strokeStyle = 'rgb(24 60 88 / .5)'; x.lineWidth = .7;
          if (b.kind === 'nose') { x.fillStyle = '#c8323a'; x.beginPath(); x.arc(0, 0, 5.4, 0, 6.3); x.fill(); x.stroke(); x.fillStyle = 'rgb(255 236 228 / .85)'; x.beginPath(); x.ellipse(-1.8, -2, 1.6, 1, -.7, 0, 6.3); x.fill(); }
          else if (b.kind === 'curl') { x.strokeStyle = b.col[0]; x.lineWidth = 2.6; x.lineCap = 'round'; x.beginPath(); for (let k = 0; k <= 16; k++) x.lineTo((k - 8) * 2.4, Math.sin(k * .85 + b.s * .6) * 5); x.stroke(); }
          else { x.scale(1, Math.abs(q) < .08 ? .08 : q); x.fillStyle = q > 0 ? b.col[0] : b.col[1]; x.fillRect(-b.w / 2, -b.h / 2, b.w, b.h); x.strokeRect(-b.w / 2, -b.h / 2, b.w, b.h); }
          x.restore();
        }
      };
      const paint = u => {
        c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, W, H);
        const drop = u < .52 ? (u / .52) ** 2 : 1, open = ease((u - .66) / 1.05), on = ease((u - 1) / .25), k = clamp((u - 1) / 1.35), sweep = (1 - ease(k)) * Math.sin(k * 7.2 + .9) * .62;
        if (on > 0) { beam(1, u, on, sweep); beam(-1, u, on, sweep * .86); }
        if (on > 0 && I) {                                     // the shafts thin out behind the facts
          c.save(); c.globalCompositeOperation = 'destination-out'; c.translate((I.l + I.r) / 2, (I.t + I.b) / 2 - peek.scrollTop); c.scale((I.r - I.l) / 2 + 60, (I.b - I.t) / 2 + 50);
          const q = c.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, 'rgb(0 0 0 / .84)'); q.addColorStop(.75, 'rgb(0 0 0 / .78)'); q.addColorStop(1, 'rgb(0 0 0 / 0)'); c.fillStyle = q; c.fillRect(-1, -1, 2, 2); c.restore();
        }
        drape(u, drop, open); valance(u, ease(u / .4));
        if (u > 1.9) smoke(u, ease((u - 1.9) / 1.4));
      };
      // Buggy's trick. Every piece is the whole card, clipped
      let pieces = [], ended = 0;
      o.whole = () => { clearTimeout(ended); pieces.forEach(e => e.remove()); pieces = []; card.style.opacity = ''; };
      o.split = () => {
        if (pieces.length) return;
        const w = card.offsetWidth, h = card.offsetHeight, T = 2100;
        const polys = BIGTOP_CUTS.map(k => k.map(([x, y]) => [x * w, y * h])).map(p => ({ p, ...polyMid(p) }));
        const head = polys.reduce((a, b) => Math.hypot(b.x - w * .5, b.y - h * .2) < Math.hypot(a.x - w * .5, a.y - h * .2) ? b : a), room = under ? Math.max(10, C.l - 12) : w * .2;
        polys.forEach((s, i) => {
          const e = document.createElement('div'), z = card.cloneNode(true); e.className = 'fx-bigtop-piece'; e.setAttribute('aria-hidden', 'true');
          z.querySelectorAll('canvas, [class*="foil"]').forEach(n => n.remove()); z.removeAttribute('id');
          e.style.cssText = `width:${w}px;height:${h}px;transform-origin:${s.x.toFixed(1)}px ${s.y.toFixed(1)}px`;
          z.style.clipPath = `polygon(${s.p.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(',')})`;
          e.append(z); fig.append(e); pieces.push(e);
          const me = s === head, dx = (s.x / w - .5) * 2 * room * .95 + R(-5, 5), dy = (s.y / h - .5) * 2 * h * .105 - (me ? h * .035 : 0) + (under && s.y < h * .3 && !me ? h * .035 : 0) + R(-6, 6), r = me ? 0 : R(5, 13) * (rnd() < .5 ? -1 : 1);
          const to = (k, rr, by = 0) => `translate(${(dx * k).toFixed(1)}px, ${(dy * k + by).toFixed(1)}px) rotate(${rr.toFixed(1)}deg)`, b = h * .012, back0 = .66 + i / polys.length * .12, sg = i % 2 ? 1 : -1;
          e.animate([
            { transform: 'none', easing: 'cubic-bezier(.1, .8, .25, 1)' },
            { transform: to(1.1, me ? -9 : r), offset: .13, easing: 'ease-in-out' },
            { transform: to(1, me ? 11 : r * .8, b * sg), offset: .28, easing: 'ease-in-out' },
            { transform: to(1.03, me ? -10 : r * 1.1, -b * sg), offset: .43, easing: 'ease-in-out' },
            { transform: to(1, me ? 8 : r * .9, b * sg), offset: .56, easing: 'ease-in-out' },
            { transform: to(1.05, me ? 0 : r, 0), offset: back0, easing: 'cubic-bezier(.6, 0, .85, .45)' },
            { transform: to(-.02, 0), offset: back0 + .12, easing: 'ease-out' },
            { transform: 'none', offset: back0 + .17 }, { transform: 'none' }
          ], { duration: T, fill: 'forwards' });
        });
        card.style.opacity = '0';
        pop(.5);
        ended = setTimeout(() => {
          o.whole();
          fig.animate({ scale: ['1', '1.014', '1'] }, { duration: 240, easing: 'ease-out' });
          if (navigator.vibrate) try { navigator.vibrate(8); } catch { /* not allowed */ }
        }, T * .955);
      };
      fit(); peek.classList.add('is-bigtop');
      requestAnimationFrame(() => { if (bigtop === o) o.els.forEach(e => e.classList.add('is-on')); });
      let rt = 0;
      const still = () => paint(60), onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (bigtop === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { o.whole(); fit(); if (reduce) still(); } }, 160); };
      addEventListener('resize', onSize); if (reduce) peek.addEventListener('scroll', still, { passive: true });
      o.off = () => { clearTimeout(rt); removeEventListener('resize', onSize); peek.removeEventListener('scroll', still); };
      if (reduce) { burst = true; still(); return; }
      // the facts wait for the curtain: nothing is read against the stripes
      if (info) o.facts = [...info.children].map(e => e.animate([{ opacity: 1 }, { opacity: 0, offset: .16 }, { opacity: 0, offset: .64 }, { opacity: 1 }], { duration: 2100, easing: 'ease-in-out' }));
      let last = 0, drawn = 0, sy = -1;
      const tick = now => {
        if (bigtop !== o) return;
        o.raf = requestAnimationFrame(tick); born = born || now;
        const u = (now - born) / 1000;
        if (!burst && u > 2.35) { burst = true; pop(1); }
        // once the stage has settled it only stirs: half the frames are plenty; the confetti keeps every one
        if (u < 2.9 || now - drawn > 30 || sy !== peek.scrollTop) { paint(u); drawn = now; sy = peek.scrollTop; }
        if (bits.length) { flutter(Math.min(.05, (now - last) / 1000), u); o.swept = false; }
        else if (!o.swept) { for (const x of [d, f]) { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, x.canvas.width, x.canvas.height); } o.swept = true; }
        last = now;
      };
      o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- The giant (Gomu Gomu no Gigant, OP09-078 P2): the print's own sky fills the page, pen-hatched bellies of cloud on a
     fine woven tone, violet into pink into pale blue, flat gold lightning without an outline. Gear 5 does two things, and
     so does this: it grows (the card arrives small, is blown up in three puffs and wobbles to rest) and it turns the world to
     rubber (the whole sky is one sheet: what lands on it dents it and sends rings through clouds, hatching and bolts).
     Tossing the card is the stomp: it swells over the page, hangs there, and comes down. The sky is drawn once on 2D
     canvases and bent by a small WebGL shader; without WebGL it is a still sky. Reduced motion: the still sky, two bolts. */
  const GIANT_CARDS = { prb02: ['OP09-078 P2'] };
  const GIANT_FRAG = `precision highp float;
    uniform sampler2D uG, uA, uB, uL; uniform vec2 uR, uT, uM; uniform float uD, uTime, uBolt, uLit, uLift; uniform vec4 uHit[4], uCard, uInfo; uniform float uAmt, uRad;
    vec4 tile(sampler2D s, vec2 p, float v) { return texture2D(s, vec2(fract((p.x + v) / uT.x), clamp((p.y + uM.y) / uT.y, 0., 1.))); }
    void main() {
      vec2 p = vec2(gl_FragCoord.x, uR.y * uD - gl_FragCoord.y) / uD, q = p; float lit = 0.;
      for (int i = 0; i < 4; i++) {
        vec4 h = uHit[i]; if (h.w <= 0.) continue;
        vec2 d = p - h.xy; float r = length(d) + .001, a = h.z; vec2 n = d / r; float k = r / uRad;
        float dent = k * exp(-k * k) * exp(-a * 2.7) * cos(a * 10.5) * 1.5;
        float s = (r - a * uRad * 3.1) / (uRad * .5), ring = exp(-s * s) * sin(s * 2.6) * exp(-a * 1.1) * smoothstep(0., .5, k);
        float m = h.w * (dent + ring * .95); q += n * m; lit += dot(n, vec2(-.55, -.83)) * m;
      }
      vec3 c = texture2D(uG, (q + uM) / (uR + 2. * uM)).rgb;
      vec2 e = (p - uInfo.xy) / uInfo.zw; float calm = uAmt * (1. - smoothstep(.45, 1., length(e)));
      vec4 a = tile(uA, q, uTime * 4.), b = tile(uB, q, uTime * 9.), l = texture2D(uL, (q + uM) / (uR + 2. * uM)) * step(p.y / uR.y, uBolt) * uLit;
      c = c * (1. - a.a) + a.rgb; c = c * (1. - l.a) + l.rgb; c = c * (1. - b.a) + b.rgb;
      c = mix(c, vec3(.957, .941, .976), calm * .84);
      lit = clamp(lit / 34., -1., 1.); c = lit > 0. ? mix(c, vec3(1., .985, 1.), lit * .5) : mix(c, c * vec3(.63, .5, .76), -lit * .6);
      vec2 w = (p - uCard.xy) / (uCard.zw * (1. + uLift * .75)); float sh = uLift * .5 * (1. - smoothstep(.5, 1.35, length(w)));
      gl_FragColor = vec4(mix(c, vec3(.24, .13, .36), sh), 1.);
    }`;
  let giant = null;
  function giantStop() {
    if (!giant) return;
    const o = giant; giant = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); o.timers.forEach(clearTimeout); if (o.off) o.off();
    [...o.anims].forEach(a => a.cancel()); o.fig.style.zIndex = o.fig.style.transformOrigin = '';
    o.peek.classList.remove('is-giant');
    if (!o.el) return;
    o.el.classList.add('is-off');
    setTimeout(() => { o.el.remove(); const x = o.gl && o.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }, 480);
  }
  // the sky's drawing: hatched bellies hanging from above, knuckled banks below, as the print cuts them. Wraps sideways
  function giantClouds(x, TW, TH, near, small) {
    const u = small ? .62 : 1, rnd = Math.random, ink = x.createLinearGradient(0, 0, 0, TH);
    (near ? [[0, '#3f2c6b'], [.4, '#5b3a80'], [.62, '#8a4a84'], [1, '#55418a']] : [[0, '#6a4f94'], [.5, '#a06a9c'], [1, '#7f78ae']]).forEach(([p, s]) => ink.addColorStop(p, s));
    x.lineCap = 'round'; x.lineJoin = 'round';
    const wrap = (bx, w, fn) => { for (const o of [-TW, 0, TW]) { if (bx + o > TW + 60 || bx + w + o < -60) continue; x.save(); x.translate(o, 0); fn(); x.restore(); } };
    const belly = (bx, by, w, h) => {
      const P = t => { const a = Math.PI * (1 - t), s = Math.max(0, Math.sin(a)); return [bx + w / 2 + Math.cos(a) * w / 2 * (1 - .08 * s), by - h + h * s ** .82]; }, hatch = [];
      const n = Math.round(w / (near ? 5.2 : 7) / u);
      for (let i = 1; i < n; i++) {
        const t = i / n, [px, py] = P(t), side = t < .55 ? 1 - t * .9 : .28 + (t - .55) * .7;
        hatch.push([px, py, w * R(.1, .3) * side + 5, R(-.1, .1), R(.5, 1.25) * (near ? 1 : .75)]);
        if (rnd() < .5) hatch.push([px + w * R(.06, .34), py - h * R(.1, .46), w * R(.04, .12), R(-.1, .1), R(.5, .95) * (near ? 1 : .75)]);
      }
      wrap(bx, w, () => {
        x.beginPath(); for (let i = 0; i <= 40; i++) x.lineTo(...P(i / 40)); x.closePath();
        const f = x.createLinearGradient(0, by - h, 0, by); f.addColorStop(0, 'rgb(170 138 190 / 0)'); f.addColorStop(.55, near ? 'rgb(164 132 188 / .62)' : 'rgb(188 158 202 / .4)'); f.addColorStop(1, near ? 'rgb(214 182 214 / .9)' : 'rgb(222 194 220 / .55)');
        x.fillStyle = f; x.fill(); x.strokeStyle = ink;
        for (const [px, py, l, a, lw] of hatch) { x.lineWidth = lw; x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + l * .5, py - l * (.02 + a), px + l, py - l * (.3 + a)); x.stroke(); }
        // the outline swells toward the belly's left shoulder, like a pressed nib
        for (let i = 2; i < 38; i++) { const t = i / 40; x.lineWidth = (near ? 3.1 : 1.8) * u * Math.max(.16, Math.max(0, Math.sin(Math.min(1, t * 1.9) * Math.PI)) ** .8); x.beginPath(); x.moveTo(...P(t)); x.lineTo(...P(t + .026)); x.stroke(); }
      });
    };
    const bank = (bx, by, w, h) => {                            // a knuckled bank of cloud, lit from above
      const L = []; let a = 0; while (a < 1) { const s = R(.045, .17); L.push([a, Math.min(1, a + s)]); a += s; }
      const Y = t => by - h * Math.max(0, Math.sin(Math.PI * t)) ** .7 * (.82 + .18 * Math.sin(t * 17 + bx));
      const K = L.map(([s, e]) => { const x0 = bx + w * s, x1 = bx + w * e; return { s, e, x0, x1, y0: Y(s), y1: Y(e), r: (x1 - x0) * .62 }; });
      const strokes = K.flatMap(({ s, e, x0, x1 }) => Array.from({ length: Math.round((x1 - x0) / 7 / u) }, (_, i) => { const t = Math.min(1, s + (e - s) * .45 + i * 4.2 * u / w); return [bx + w * t, Y(t) + R(2, 14) * u, R(10, 30) * u * (near ? 1.2 : .8), R(.5, 1.1)]; }));
      wrap(bx, w, () => {
        x.beginPath(); x.moveTo(bx, by);
        for (const k of K) { x.lineTo(k.x0, k.y0); x.bezierCurveTo(k.x0 - k.r * .25, k.y0 - k.r, k.x1 - k.r * .1, k.y1 - k.r * 1.15, k.x1, k.y1); }
        x.lineTo(bx + w, by); const f = x.createLinearGradient(0, by - h * 1.2, 0, by); f.addColorStop(0, near ? 'rgb(246 238 249 / .96)' : 'rgb(238 224 242 / .7)'); f.addColorStop(1, 'rgb(226 218 242 / 0)'); x.fillStyle = f; x.fill();
        x.strokeStyle = ink; x.lineWidth = (near ? 2.1 : 1.3) * u;
        for (const k of K) { x.beginPath(); x.moveTo(k.x0 + k.r * .1, k.y0 + k.r * .14); x.bezierCurveTo(k.x0 - k.r * .25, k.y0 - k.r, k.x1 - k.r * .1, k.y1 - k.r * 1.15, k.x1, k.y1); x.stroke(); }
        for (const [px, py, l, lw] of strokes) { x.lineWidth = lw * (near ? 1 : .8); x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px - l * .3, py + l * .45, px - l * .95, py + l * .62); x.stroke(); }
      });
    };
    const row = (n, y, w, h, f, jy) => Array.from({ length: n }, (_, i) => i).sort(() => rnd() - .5).forEach(i => { const k = i % 3 === 1 ? R(.42, .62) : R(.85, 1.5), ww = w * k; f((i + R(-.34, .34)) / n * TW, y + R(-jy, jy) - (k < .7 ? jy * 1.2 : 0), ww, Math.min(h * R(.75, 1.25), ww * .56)); });      // every size, or it reads as a scalloped hem
    const W = small ? 330 : 560;
    if (near) { row(Math.ceil(TW / W / .62), TH * .22, W, TH * .25, belly, TH * .065); row(Math.ceil(TW / W / .62), TH * .965, W * 1.1, TH * .12, bank, TH * .02); }
    else { row(Math.ceil(TW / W / .5), TH * .37, W * .62, TH * .16, belly, TH * .06); row(Math.ceil(TW / W / .5), TH * .86, W * .85, TH * .085, bank, TH * .04); }
  }
  // a flat gold bolt: a kinked ribbon, broad at the elbows, running out to a point, with a sliver off one elbow
  function giantBolt(x, x0, y0, len, lean, wide) {
    const rnd = Math.random, n = 5 + (rnd() * 2 | 0), P = [[x0, y0]]; let s = rnd() < .5 ? 1 : -1;
    for (let i = 1; i <= n; i++) { const b = P[i - 1], d = len / n * R(.7, 1.3); P.push([b[0] + lean * d + s * d * (i % 2 ? R(.75, 1.15) : R(.35, .6)), b[1] + d * (i % 2 ? .62 : 1.2)]); s = -s; }
    const A = [], B = []; P.forEach(([a, b], i) => { const w = wide * (1 - i / n) ** .7 * (i % 2 ? 1.25 : .7) * R(.85, 1.15); A.push([a - w * .5, b - w * .22]); B.push([a + w * .5, b + w * .3]); });
    const g = x.createLinearGradient(x0, y0, x0, y0 + len); g.addColorStop(0, '#b1780c'); g.addColorStop(.4, '#dca62c'); g.addColorStop(1, '#b57f17'); x.fillStyle = g;
    x.beginPath(); [...A, ...B.reverse()].forEach(p => x.lineTo(...p)); x.closePath(); x.fill();
    const [kx, ky] = P[2 + (rnd() * 2 | 0)]; x.beginPath(); x.moveTo(kx - wide * .2, ky);
    for (const [a, b] of [[.13, .09], [.1, .115], [.2, .22], [.07, .125], [.09, .1]]) x.lineTo(kx + s * len * a, ky + len * b);
    x.closePath(); x.fill();
  }
  function giantFor(peek, card, code, set, delay) {
    giantStop();
    if (!card || !(set ? GIANT_CARDS[set] || [] : Object.values(GIANT_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info');
    const o = giant = { peek, fig, t: 0, raf: 0, el: null, off: null, timers: [], anims: [], stomp: null, gl: null };
    const later = (ms, fn) => o.timers.push(setTimeout(() => { if (giant === o) fn(); }, ms));
    const move = (f, ms, id, more) => { const a = fig.animate(f, { duration: ms, id, ...more }); o.anims.push(a); a.onfinish = () => { o.anims = o.anims.filter(b => b !== a); }; };
    // rubber settling: width and height trade places and die away
    const jelly = (from, to, amp, beats) => Array.from({ length: 25 }, (_, i) => { const k = i / 24, a = amp * Math.exp(-k * 4.2) * Math.cos(k * beats * 6.283) * (1 - k); return { offset: from + (to - from) * k, scale: `${(1 + a).toFixed(4)} ${(1 - a * .92).toFixed(4)}` }; });
    // it arrives small and is blown up in three puffs, each past its mark
    const S = (a, b = a) => `${a} ${b}`, out = 'cubic-bezier(.2, .9, .3, 1)', GROW = 200;
    if (!reduce) {
      fig.style.transformOrigin = '50% 60%';
      move([
        { offset: 0, scale: S(.5, .48), easing: out }, { offset: .08, scale: S(.68, .74), easing: 'ease-in-out' }, { offset: .16, scale: S(.64, .62), easing: out }, { offset: .24, scale: S(.86, .92), easing: 'ease-in-out' },
        { offset: .32, scale: S(.81, .79), easing: out }, { offset: .425, scale: S(1.16, 1.1), easing: 'ease-in-out' }, ...jelly(.505, 1, -.06, 3)
      ], 1784, 'card-toss', { delay: delay + GROW, fill: 'backwards' });
    }
    o.t = setTimeout(() => {
      if (giant !== o || peek.hidden) return;
      const el = o.el = document.createElement('div'); el.className = 'fx-giant'; el.setAttribute('aria-hidden', 'true');
      el.innerHTML = '<div class="fx-giant-view"><canvas></canvas><canvas></canvas></div>'; peek.append(el);
      const [sky, puffs] = el.querySelectorAll('canvas'), pc = puffs.getContext('2d');
      const gl = o.gl = sky.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' });
      let W, H, D, TW, TH, M, C, I, under, bolt, hits = [], lit = null, lift = null, dust = [];
      const U = {}, tex = [], born = performance.now();
      const canvas = (w, h, k) => { const e = document.createElement('canvas'); e.width = Math.round(w * k); e.height = Math.round(h * k); const x = e.getContext('2d'); x.scale(k, k); return x; };
      const put = (i, e) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, e); };
      if (gl) {
        const sh = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); return q; }, pr = gl.createProgram();
        gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, GIANT_FRAG)); gl.linkProgram(pr);
        if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn('giant sky:', gl.getProgramInfoLog(pr)); giantStop(); return; }
        const at = gl.getAttribLocation(pr, 'a');
        gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        for (const n of ['uG', 'uA', 'uB', 'uL', 'uR', 'uT', 'uM', 'uD', 'uTime', 'uBolt', 'uLit', 'uLift', 'uHit', 'uCard', 'uInfo', 'uAmt', 'uRad']) U[n] = gl.getUniformLocation(pr, n);
        ['uG', 'uA', 'uB', 'uL'].forEach((n, i) => {
          tex[i] = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tex[i]); gl.uniform1i(U[n], i);
          for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        });
      }
      const fit = () => {
        W = peek.clientWidth; H = peek.clientHeight; D = Math.min(devicePixelRatio || 1, 1.5);
        el.style.height = '0'; el.firstElementChild.style.top = `-${getComputedStyle(peek).paddingTop}`; el.style.height = `${Math.max(H, peek.scrollHeight)}px`;
        C = restBox(fig, peek); I = info && restBox(info, peek); under = !I || I.l < C.r; M = Math.round(H * .11);
        TW = Math.round(W * 1.3); TH = H + 2 * M;
        for (const e of [sky, puffs]) { e.width = Math.round(W * D); e.height = Math.round(H * D); }
        const cap = gl ? gl.getParameter(gl.MAX_TEXTURE_SIZE) : 4096, K = Math.min(D, cap / TW, cap / TH), gw = W + 2 * M;
        // the air: violet over pink over pale blue, a fine woven tone across it, as the print lays it down
        const g = canvas(gw, TH, K), q = g.createLinearGradient(0, 0, gw * .16, TH); [[0, '#8d70ab'], [.2, '#b394c4'], [.4, '#e2bcd6'], [.56, '#ecd9ea'], [.74, '#cfdcee'], [1, '#b7aed6']].forEach(([p, s]) => q.addColorStop(p, s));
        g.fillStyle = q; g.fillRect(0, 0, gw, TH);
        const cx = (C.l + C.r) / 2 + M, cy = (C.t + C.b) / 2 + M, glow = g.createRadialGradient(cx, cy, 0, cx, cy, (C.b - C.t) * .95); glow.addColorStop(0, 'rgb(246 252 255 / .95)'); glow.addColorStop(.6, 'rgb(240 236 250 / .5)'); glow.addColorStop(1, 'rgb(240 230 248 / 0)'); g.fillStyle = glow; g.fillRect(0, 0, gw, TH);
        g.fillStyle = 'rgb(92 62 138 / .1)'; for (let i = 0; i < gw; i += 4) g.fillRect(i, 0, 1.1, TH); for (let i = 0; i < TH; i += 4) g.fillRect(0, i, gw, 1.1);
        const a = canvas(TW, TH, K), b = canvas(TW, TH, K); giantClouds(a, TW, TH, false, under); giantClouds(b, TW, TH, true, under);
        bolt = canvas(gw, TH, Math.min(1, K));
        if (gl) {
          gl.viewport(0, 0, sky.width, sky.height); [g, a, b, bolt].forEach((e, i) => put(i, e.canvas));
          gl.uniform2f(U.uR, W, H); gl.uniform2f(U.uT, TW, TH); gl.uniform2f(U.uM, M, M); gl.uniform1f(U.uD, D); gl.uniform1f(U.uRad, (C.r - C.l) * (under ? .8 : .95)); gl.uniform1f(U.uAmt, I ? (under ? .8 : 1) : 0);
        } else {                                                // no WebGL: the same sky, lying still
          el.classList.add('is-flat'); pc.setTransform(D, 0, 0, D, 0, 0); pc.drawImage(g.canvas, -M, -M, gw, TH); for (const e of [a, b]) pc.drawImage(e.canvas, 0, -M, TW, TH);
        }
      };
      // where a bolt may fall: the open air beside the card, and above the facts but never through them
      const strike = (n = 1) => {
        if (!gl) return;
        const gw = W + 2 * M, w = C.r - C.l, spots = under ? [[-.02, .62], [.97, .6], [.5, .12]] : [[C.l / W * .42, .66], [C.l / W * .8, .4], [(C.r / W + 1) / 2, .2], [.95, .56], [C.r / W + .02, .3]];
        bolt.clearRect(0, 0, gw, TH);
        spots.sort(() => Math.random() - .5).slice(0, n).forEach(([x, l]) => giantBolt(bolt, M + W * x + R(-.02, .02) * W, M - 20, H * l * R(.85, 1.1), x > .6 ? -.12 : x < .2 ? .1 : 0, w * .052));
        put(3, bolt.canvas); lit = performance.now();
      };
      const hit = amp => { hits.push({ x: (C.l + C.r) / 2, y: (C.t + C.b) / 2, t: performance.now(), a: amp * (under ? .62 : 1) }); if (hits.length > 4) hits.shift(); };
      // what the landing kicks up: little white curls of cloud with a pen outline, like his hair
      const kick = () => {
        if (!gl) return;
        const n = under ? 12 : 18, w = C.r - C.l, h = C.b - C.t;
        for (let i = 0; i < n; i++) { const a = i / n * 6.283 + R(-.14, .14), c = Math.cos(a), s = Math.sin(a), k = Math.min(w / 2 / Math.abs(c || .01), h / 2 / Math.abs(s || .01)); const near = I && (under ? s > .2 : c > .2) ? .2 : 1; dust.push({ x: (C.l + C.r) / 2 + c * k * .94, y: (C.t + C.b) / 2 + s * k * .94, vx: c * w * R(.9, 1.7) * (under ? 1 : near), vy: s * w * R(.8, 1.4) * (under ? near : 1) - w * .16, r: w * R(.05, .12) * (.55 + .45 * Math.max(0, s)) * (near < 1 ? .72 : 1), f: c < 0 ? -1 : 1, t: performance.now(), d: R(560, 900) * (near < 1 ? .8 : 1), b: [[-1, .12, .42], [-.5, -.34, .56], [.12, -.5, .66], [.66, -.12, .5], [1.08, .2, .32]].map(([x, y, q]) => [x + R(-.1, .1), y + R(-.12, .12), q * R(.85, 1.2)]) }); }      // they keep clear of the facts
      };
      const curls = now => {
        pc.setTransform(D, 0, 0, D, 0, 0); pc.clearRect(0, 0, W, H);
        dust = dust.filter(b => now - b.t < b.d);
        for (const b of dust) {
          const k = Math.max(0, now - b.t) / b.d, e = 1 - (1 - k) ** 3, r = b.r * (.45 + e * .75) * (k > .55 ? 1 - ((k - .55) / .45) ** 2 : 1);
          if (r < .6) continue;
          pc.save(); pc.translate(b.x + b.vx * e * .42, b.y + b.vy * e * .42 - peek.scrollTop); pc.scale(b.f * r, r);
          pc.beginPath(); for (const [x, y, q] of b.b) { pc.moveTo(x + q, y); pc.arc(x, y, q, 0, 6.283); }
          pc.strokeStyle = '#6d4688'; pc.lineWidth = 3.2 / r; pc.stroke(); pc.fillStyle = '#fbfcff'; pc.fill(); pc.fillRect(-.9, -.2, 1.8, .45);
          // one curl inside, and two strokes of shade under it
          pc.lineWidth = 1.3 / r; pc.lineCap = 'round'; pc.beginPath(); for (let j = 0; j <= 18; j++) { const a = j / 18 * 6.4 + 2.4, q = .4 * (1 - j / 21); pc.lineTo(.1 + Math.cos(a) * q, -.3 + Math.sin(a) * q * .85); } pc.stroke();
          pc.beginPath(); pc.moveTo(-.95, .3); pc.lineTo(-.6, .14); pc.moveTo(-.7, .4); pc.lineTo(-.3, .2); pc.stroke(); pc.restore();
        }
      };
      const paint = now => {
        if (!gl) return;
        const sy = peek.scrollTop, b = lit ? (now - lit) / 1000 : 9, v = new Float32Array(16);
        hits = hits.filter(h => now - h.t < 3200); hits.forEach((h, i) => v.set([h.x, h.y - sy, Math.max(0, now - h.t) / 1000, h.a], i * 4));
        gl.uniform4fv(U.uHit, v); gl.uniform1f(U.uTime, reduce ? 0 : (now - born) / 1000); gl.uniform1f(U.uBolt, reduce ? 2 : b / .11);
        gl.uniform1f(U.uLit, reduce ? 1 : b < .2 ? 1 : b < .26 ? .45 : Math.max(0, 1 - (b - .26) / .75)); gl.uniform1f(U.uLift, lift ? lift(now) : 0);
        gl.uniform4f(U.uCard, (C.l + C.r) / 2, (C.t + C.b) / 2 - sy, (C.r - C.l) / 2, (C.b - C.t) / 2);
        if (I) gl.uniform4f(U.uInfo, (I.l + I.r) / 2, (I.t + I.b) / 2 - sy, (I.r - I.l) / 2 + (under ? 170 : 190), (I.b - I.t) / 2 + (under ? 110 : 170));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      fit(); peek.classList.add('is-giant');
      requestAnimationFrame(() => { if (giant === o) el.classList.add('is-on'); });
      let rt = 0, w0 = W;
      const still = () => paint(born), onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (giant === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { fit(); w0 = W; if (reduce) { strike(2); still(); } } }, 160); };
      addEventListener('resize', onSize); if (reduce) peek.addEventListener('scroll', still, { passive: true });
      o.off = () => { clearTimeout(rt); removeEventListener('resize', onSize); peek.removeEventListener('scroll', still); };
      if (reduce) { strike(2); still(); return; }
      later(GROW + 40, () => hit(14)); later(GROW + 330, () => hit(20)); later(GROW + 640, () => { hit(46); strike(under ? 2 : 3); });
      o.stomp = () => {
        if (fig.getAnimations().some(a => a.id === 'card-toss')) return;
        const ch = C.b - C.t, G = under ? Math.min(2.1, H / ch) : Math.min(2.6, H * 1.62 / ch), dx = ((W / 2 - (C.l + C.r) / 2) * .8).toFixed(0), T = 2150, at = ms => ms / T, t0 = performance.now(), no = { translate: '0px 0px', rotate: '0deg' };
        fig.style.zIndex = 3; fig.style.transformOrigin = '50% 78%';
        move([
          { offset: 0, scale: S(1), ...no, easing: 'ease-out' }, { offset: at(130), scale: S(1.08, .88), ...no, easing: 'cubic-bezier(.2, .75, .25, 1)' },
          { offset: at(560), scale: S(G * .98, G * 1.02), translate: `${dx}px 0px`, rotate: '-5deg', easing: 'ease-in-out' }, { offset: at(760), scale: S(G * 1.04), translate: `${dx}px -8px`, rotate: '-6.5deg', easing: 'cubic-bezier(.7, 0, .9, .5)' },
          { offset: at(900), scale: S(.95, 1.07), ...no, easing: 'ease-out' }, { offset: at(955), scale: S(1.2, .8), ...no, easing: 'ease-in-out' },
          ...jelly(at(1060), 1, -.12, 3.5).map(k => ({ ...k, ...no }))
        ], T, 'card-toss');
        lift = now => { const k = now - t0; return k < 130 ? 0 : k < 560 ? 1 - (1 - (k - 130) / 430) ** 2 : k < 760 ? 1 : k < 900 ? 1 - ((k - 760) / 140) ** 2 : 0; };
        later(905, () => {
          hit(112); kick(); strike(under ? 3 : 4); lift = null; fig.style.zIndex = '';
          if (info) o.anims.push(...[...info.children].map((e, i) => e.animate([{ translate: '0 0' }, { translate: `0 ${9 - i}px`, offset: .16 }, { translate: `0 ${i - 7}px`, offset: .38 }, { translate: '0 3px', offset: .62 }, { translate: '0 0' }], { duration: 620, delay: 50 + i * 34, easing: 'ease-in-out' })));
          if (navigator.vibrate) try { navigator.vibrate(18); } catch { /* not allowed */ }
        });
      };
      const again = () => later(R(6500, 11000), () => { if (!document.hidden) strike(); again(); }); later(3200, again);
      let drawn = 0, sy = -1, swept = true;
      const tick = now => {
        if (giant !== o) return;
        o.raf = requestAnimationFrame(tick);
        if (hits.length || lift || (lit && now - lit < 1100) || now - drawn > 30 || sy !== peek.scrollTop) { paint(now); drawn = now; sy = peek.scrollTop; }      // a drifting sky needs half the frames
        if (dust.length) { curls(now); swept = false; } else if (!swept) { pc.clearRect(0, 0, W, H); swept = true; }
      };
      o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  /* --- Darkness and the crack ("My era begins!!!!", OP09-096 P1): the moment Blackbeard holds two fruits at once, so the page
     does both. It is the print's own manuscript: white paper, thin violet focus lines, an ink mass with the knuckled, white-
     penned edge of his hair. The ink wells up behind the card, then the air cracks like a pane around it, in the violet with a
     gold rim that the print letters its sounds in. Tossing the card feeds it to the dark: a hole opens, lines and ink spiral in,
     the card goes with them, a beat of bare paper, and the pane breaks open to let it out. Ink, lines and hole are one small
     shader; the cracks are 2D above it. Without WebGL: paper, a still shade and the cracks. Reduced motion: all of it, still. */
  const YAMI_CARDS = { prb02: ['OP09-096 P1'] };
  const YAMI_FRAG = `precision highp float;
    uniform sampler2D uF; uniform vec2 uR, uC, uS; uniform vec4 uInfo; uniform float uD, uTime, uAmt, uRise, uDim, uHole, uPull, uTwist, uLines, uShard, uFront, uPhone, uSy;
    vec3 h3(vec2 p) { vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yzz) * q.zyx); }
    float calm(vec2 p) { return uAmt * (1. - smoothstep(.55, 1.05, length((p - uInfo.xy) / uInfo.zw))); }
    float gk;                                        // the facts' clear patch at this pixel, so the swirl cannot carry ink over them
    // how deep in the dark a point is: a mound behind the card, a pool along the foot of a wide page, and the hole
    float deep(vec2 p) {
      vec2 d = p - uC, e = d / uS; float w = sin(p.x * .011 + uTime * .31) * .5 + sin(p.x * .023 - uTime * .23 + p.y * .009) * .5;
      e.x *= mix(1.12, .74, smoothstep(-.9, 1.1, e.y));
      float b = (1.5 - length(e)) * 1.7, pool = min(min((p.y - uR.y * .9 + w * 20.) / 80. + .25, 1.8), (uR.y * 1.42 - p.y) / 80.);
      b = max(b, mix(pool, -2., uPhone)) + w * .14;
      b = min(b, (p.y - uRise) / 120.) - max(calm(p), gk) * 3.2 - uDim;
      return max(b, (uHole - (length(d) - uPull)) / (uS.x * .34));
    }
    // knuckles of ink: round puffs that grow with the depth at their own middle. x distance, yz place inside the nearest, w its dice
    vec4 puffs(vec2 p, float c, float seed) {
      vec2 g = floor(p / c); vec4 o = vec4(1e3, 0., 0., 0.);
      for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) {
        vec2 id = g + vec2(float(i), float(j)); vec3 n = h3(id + seed); vec2 m = (id + .5 + .3 * sin(uTime * (.2 + .3 * n.xy) + n.yx * 6.283)) * c;
        float r = c * (.36 + .46 * n.z) * smoothstep(.16, .52, deep(m)); if (r < c * .2) continue;
        vec2 d = p - m; float s = length(d) - r; if (s < o.x) o = vec4(s, d / r, n.x);
      }
      return o;
    }
    void main() {
      vec2 p = vec2(gl_FragCoord.x, uR.y * uD - gl_FragCoord.y) / uD, d0 = p - uC; float r0 = length(d0);
      vec4 f = texture2D(uF, (p + vec2(0., uSy)) / uR); float on = uShard * f.a * (1. - smoothstep(uFront - 30., uFront, r0)); p += (f.rg - .5) * 26. * on;
      vec2 d = p - uC; float r = length(d) + .001, a = uTwist * exp(-r / (uS.x * 2.1)), s = sin(a), c = cos(a);
      vec2 n = mat2(c, s, -s, c) * d / r, q = uC + n * (r + uPull); float R = r + uPull, k = calm(p); gk = k;
      vec3 col = mix(vec3(.972, .966, .978), vec3(.905, .885, .925), smoothstep(.35, 1.15, length((p - uC) / uR)) * (1. - k));
      // focus lines drawn toward the card, thin at the near end
      float ln = 0.;
      for (int i = 0; i < 2; i++) {
        float N = i == 0 ? 132. : 58., t = (atan(n.y, n.x) / 6.28318 + .5) * N, id = floor(t); vec3 z = h3(vec2(id, 7. + float(i) * 31.));
        float st = uS.y * (1.15 + z.x * 1.9), w = (i == 0 ? .045 : .06) * (.4 + z.y) * smoothstep(st, st + uS.y * 1.5, R), px = N / (6.28318 * r) * .8;
        ln = max(ln, (1. - smoothstep(w - px, w + px, abs(fract(t) - .5 - (z.z - .5) * .5))) * step(.34, z.y) * step(.001, w) * (i == 0 ? .42 : .56));
      }
      col = mix(col, vec3(.31, .17, .45), ln * uLines * (1. - k));
      vec4 A = puffs(q, uPhone > .5 ? 62. : 88., 3.), B = puffs(q + 17., uPhone > .5 ? 25. : 34., 41.); float b = deep(q), m = min(min(A.x, B.x), (.38 - b) * 70.), kn = A.x < B.x ? -A.x / max(.05, 1. - length(A.yz)) : -B.x / max(.05, 1. - length(B.yz));
      if (m < 2.) {
        vec3 ink = mix(vec3(.098, .078, .122), vec3(.2, .125, .3), smoothstep(.2, 1.7, b) * (.5 + .5 * sin(q.x * .006 + q.y * .004 + uTime * .17)) * .75);
        // the pen's white line just inside the edge, pressed and lifted, and one curl in some of the knuckles
        float pr = .5 + .5 * sin(q.x * .045 + sin(q.y * .06) * 2.), rim = 1. - smoothstep(.5, 1.5, abs(m + 4.6) / (.35 + .75 * pr));
        float rr = length(A.yz), sp = fract(atan(A.z, A.y) / 6.28318 * (A.w > .5 ? 1. : -1.) + rr * 1.5 + A.w * 7.), cu = (1. - smoothstep(.03, .07, abs(sp - .5))) * smoothstep(.16, .3, rr) * (1. - smoothstep(.62, .78, rr)) * step(.45, A.w) * step(A.x, B.x + 30.);
        rim *= smoothstep(13., 24., kn); ink = mix(ink, vec3(.93, .9, .95), rim * .82); ink = mix(ink, vec3(.6, .5, .72), cu * .5 * (1. - smoothstep(.9, 1.9, b)));
        float core = smoothstep(.0, 1.2, (uHole - r) / (uS.x * .5)); ink = mix(ink, vec3(.055, .04, .075), core);
        col = mix(col, ink, 1. - smoothstep(-.7, .7, m));
      }
      col = mix(col, f.b > .5 ? vec3(1.) : vec3(.36, .22, .5), abs(f.b - .5) * .62 * on * (1. - k * .7));
      gl_FragColor = vec4(col, 1.);
    }`;
  let yami = null;
  function yamiStop() {
    if (!yami) return;
    const o = yami; yami = null;
    clearTimeout(o.t); cancelAnimationFrame(o.raf); o.timers.forEach(clearTimeout); if (o.off) o.off();
    [...o.anims].forEach(a => a.cancel()); o.fig.style.transformOrigin = '';
    o.peek.classList.remove('is-yami');
    if (!o.el) return;
    o.el.classList.add('is-off');
    setTimeout(() => { o.el.remove(); const x = o.gl && o.gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }, 480);
  }
  function yamiFor(peek, card, code, set, delay) {
    yamiStop();
    if (!card || !(set ? YAMI_CARDS[set] || [] : Object.values(YAMI_CARDS).flat()).includes(code)) return;
    const fig = card.closest('.peek-card') || card, info = peek.querySelector('.peek-info');
    const o = yami = { peek, fig, t: 0, raf: 0, el: null, off: null, timers: [], anims: [], swallow: null, gl: null };
    const later = (ms, fn) => o.timers.push(setTimeout(() => { if (yami === o) fn(); }, ms));
    const move = (f, ms, id) => { const a = fig.animate(f, { duration: ms, id }); o.anims.push(a); a.onfinish = () => { o.anims = o.anims.filter(b => b !== a); }; };
    const lin = (k, a, b) => Math.min(1, Math.max(0, (k - a) / (b - a))), out = k => 1 - (1 - k) ** 3;
    o.t = setTimeout(() => {
      if (yami !== o || peek.hidden) return;
      const el = o.el = document.createElement('div'); el.className = 'fx-yami'; el.setAttribute('aria-hidden', 'true');
      el.innerHTML = '<div class="fx-yami-view"><canvas></canvas><canvas></canvas></div>'; peek.append(el);
      const [dark, pane] = el.querySelectorAll('canvas'), x = pane.getContext('2d');
      const gl = o.gl = dark.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }), U = {};
      let W, H, D, G, C, I, under, cw, ch, far, web = [], bits = [], tex, born = performance.now(), gulp = 0, risen = 0, held = 1, crack = reduce ? born - 9000 : 0, glint = 0;
      if (gl) {
        const sh = (t, s) => { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); return q; }, pr = gl.createProgram();
        gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }')); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, YAMI_FRAG)); gl.linkProgram(pr);
        if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { console.warn('yami:', gl.getProgramInfoLog(pr)); yamiStop(); return; }
        const at = gl.getAttribLocation(pr, 'a');
        gl.useProgram(pr); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
        for (const n of ['uF', 'uR', 'uC', 'uS', 'uInfo', 'uD', 'uTime', 'uAmt', 'uRise', 'uDim', 'uHole', 'uPull', 'uTwist', 'uLines', 'uShard', 'uFront', 'uPhone', 'uSy']) U[n] = gl.getUniformLocation(pr, n);
        tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex); gl.uniform1i(U.uF, 0);
        for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
      } else el.classList.add('is-flat');
      // no crack may cross the facts: they run thin as they come near
      const calm = (a, b) => I ? 1 - lin(Math.hypot(Math.max(0, I.l - a, a - I.r), Math.max(0, I.t - b, b - I.b)), under ? 10 : 22, under ? 46 : 84) : 0;
      // the pane: cracks run out from behind the card in crooked rays, shorter ones tie them together; what lies between is a facet
      const shatter = () => {
        const n = under ? 11 : 15, cx = (C.l + C.r) / 2, cy = (C.t + C.b) / 2, rad = [0]; for (let r = cw * .4; r < far * 1.5; r *= 1.42) rad.push(r);
        const V = Array.from({ length: n }, (_, i) => { const a0 = (i + R(-.28, .28)) / n * 6.283; return rad.map((r, j) => { const a = a0 + R(-.3, .3) / n * 6.283 * Math.min(1, j / 2), q = r * (j > 1 ? R(.88, 1.14) : 1); return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]; }); });
        const strand = (pts, wide, rest) => { const P = []; pts.forEach((p, i) => { if (i) { const b = pts[i - 1], dx = p[0] - b[0], dy = p[1] - b[1], m = R(.36, .64), s = R(-.11, .11); P.push([b[0] + dx * m - dy * s, b[1] + dy * m + dx * s]); } P.push(p); }); const Q = P.flatMap((p, i) => { if (!i) return [p]; const b = P[i - 1], m = Math.ceil(Math.hypot(p[0] - b[0], p[1] - b[1]) / 24); return Array.from({ length: m }, (_, k) => [b[0] + (p[0] - b[0]) * (k + 1) / m, b[1] + (p[1] - b[1]) * (k + 1) / m, k + 1 < m]); }); let w = wide; return { rest, P: Q.map(([a, b, mid]) => ({ x: a, y: b, r: Math.hypot(a - cx, b - cy), w: w = mid ? w : wide * R(.5, 1.45), k: 1 - calm(a, b) })) }; };
        web = V.map(v => strand(v, cw * .017, cw * R(.82, 1.5)));
        for (let i = 0; i < n; i++) for (let j = 1; j < rad.length; j++) if (Math.random() < .4) web.push(strand([V[i][j], V[(i + 1) % n][j]], cw * .008, cw * (j < 3 ? R(.7, 1.2) : 0)));
        if (!gl) return;
        const e = document.createElement('canvas'), g = e.getContext('2d'); e.width = Math.ceil(W / 2); e.height = Math.ceil(H / 2); g.scale(.5, .5);
        for (let i = 0; i < n; i++) for (let j = 0; j < rad.length - 1; j++) { const u = (i + 1) % n; g.fillStyle = `rgb(${R(0, 255) | 0} ${R(0, 255) | 0} ${R(30, 225) | 0})`; g.beginPath(); for (const p of [V[i][j], V[i][j + 1], V[u][j + 1], V[u][j]]) g.lineTo(...p); g.closePath(); g.fill(); }
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, e);
      };
      const fit = () => {
        W = peek.clientWidth; H = peek.clientHeight; D = Math.min(devicePixelRatio || 1, 2); G = Math.min(D, 1.25);
        el.style.height = '0'; el.firstElementChild.style.top = `-${getComputedStyle(peek).paddingTop}`; el.style.height = `${Math.max(H, peek.scrollHeight)}px`;
        C = restBox(fig, peek); I = info && restBox(info, peek); under = !I || I.l < C.r; cw = C.r - C.l; ch = C.b - C.t;
        const cx = (C.l + C.r) / 2, cy = (C.t + C.b) / 2; far = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy));
        dark.width = Math.round(W * G); dark.height = Math.round(H * G); pane.width = Math.round(W * D); pane.height = Math.round(H * D);
        el.style.setProperty('--x', `${cx}px`); el.style.setProperty('--y', `${cy}px`); el.style.setProperty('--w', `${cw}px`);
        if (gl) { gl.viewport(0, 0, dark.width, dark.height); gl.uniform2f(U.uR, W, H); gl.uniform1f(U.uD, G); gl.uniform2f(U.uS, cw / 2, ch / 2); gl.uniform1f(U.uAmt, I ? 1 : 0); gl.uniform1f(U.uPhone, under ? 1 : 0); }
        shatter();
      };
      const SWALLOW = 1080, BREAK = 1330;
      const paint = now => {
        if (!gl) return;
        const sy = peek.scrollTop, g = gulp ? now - gulp : -1, c = crack ? now - crack : -1, low = under ? C.b + 60 : H + 130, high = C.t - ch * .5 - 160, inn = g >= 0 && g < BREAK;
        const up = g >= BREAK ? lin(g, BREAK + 160, BREAK + 1500) : g >= 0 ? held : reduce ? 1 : lin(now - born, 120, 1500), set = (n, v) => gl.uniform1f(U[n], v);
        risen = up; gl.uniform2f(U.uC, (C.l + C.r) / 2, (C.t + C.b) / 2 - sy);
        if (I) gl.uniform4f(U.uInfo, (I.l + I.r) / 2, (I.t + I.b) / 2 - sy, (I.r - I.l) / 2 + (under ? 170 : 150), (I.b - I.t) / 2 + (under ? 46 : 130));
        set('uTime', reduce ? 4 : (now - born) / 1000); set('uRise', low + (high - low) * (1 - (1 - up) ** 2.4) - sy); set('uSy', sy);
        set('uDim', inn ? lin(g, 560, 960) ** 2 * 5 : 0); set('uHole', inn ? cw * .59 * (out(lin(g, 90, 560)) - lin(g, 860, SWALLOW) ** 2 * 1.4) : -999);
        set('uPull', inn ? lin(g, 160, SWALLOW + 60) ** 2.6 * far * 1.2 : 0); set('uTwist', inn ? lin(g, 60, SWALLOW + 60) ** 1.7 * 7 : 0);
        set('uLines', inn ? 1 - lin(g, 900, SWALLOW + 40) : g >= 0 ? out(lin(g, BREAK, BREAK + 320)) : reduce ? 1 : lin(now - born, 0, 500));
        const big = g >= BREAK; set('uFront', c < 0 ? 0 : big ? far * 1.1 * out(lin(c, 0, 300)) : cw * 1.5); set('uShard', c < 0 || reduce ? 0 : (big ? 1 : .35) * (1 - out(lin(c, 120, big ? 1700 : 800))));
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      // the cracks, gold rim over violet, and a light that runs out along them
      const lines = now => {
        x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, W, H); if (!crack) return;
        const c = now - crack, big = gulp && now - gulp >= BREAK, g = gulp ? now - gulp : -1, cx = (C.l + C.r) / 2, cy = (C.t + C.b) / 2, front = (big ? far * 1.15 : cw * 1.6) * out(lin(c, 0, big ? 300 : 260)), heal = big ? lin(c, 620, 2300) : 1, shut = g >= 0 && g < BREAK ? 1 - out(lin(g, 60, 620)) : 1;
        if (shut <= 0) return;
        x.translate(0, -peek.scrollTop); x.lineJoin = 'round'; x.lineCap = 'round';
        const kick = 1 + (big ? 1.5 : .9) * Math.exp(-c / 260), ways = [];
        for (const s of web) {
          const P = s.P.map(p => { const rest = Math.max(0, 1 - p.r / (s.rest || 1)) ** .6 * (s.rest ? 1 : 0), wave = big ? (1 - heal) ** 1.5 * (1 - p.r / far * .62) : 0, grown = lin(front - p.r, 0, cw * .5); return Math.max(rest, wave) * grown * p.w * p.k * kick * shut; });
          let run = []; s.P.forEach((p, i) => { const on = P[i] > .12; if (on || (run.length && P[i - 1] > .12) || P[i + 1] > .12) run.push([p.x, p.y, on ? P[i] : 0]); if (!on && run.length > 1) { ways.push(run); run = P[i + 1] > .12 ? [[p.x, p.y, 0]] : []; } }); if (run.length > 1) ways.push(run);
        }
        const path = new Path2D();
        for (const w of ways) { const L = [], Q = []; w.forEach(([a, b, h], i) => { const p = w[Math.max(0, i - 1)], n = w[Math.min(w.length - 1, i + 1)], l = Math.hypot(n[0] - p[0], n[1] - p[1]) || 1, u = -(n[1] - p[1]) / l * h, v = (n[0] - p[0]) / l * h; L.push([a + u, b + v]); Q.unshift([a - u, b - v]); }); [...L, ...Q].forEach((p, i) => path[i ? 'lineTo' : 'moveTo'](...p)); path.closePath(); }
        const shade = (base, lit) => { const e = glint ? (now - glint) / 1100 : 2; if (e > 1) return base; const at = cw * (.45 + e * 1.15), z = x.createRadialGradient(cx, cy, 0, cx, cy, cw * 2), u = v => Math.min(1, Math.max(0, v / (cw * 2))); z.addColorStop(0, base); z.addColorStop(u(at - cw * .16), base); z.addColorStop(u(at), lit); z.addColorStop(u(at + cw * .07), base); z.addColorStop(1, base); return z; };
        x.strokeStyle = shade('#b98a2b', '#fff1c2'); x.lineWidth = under ? 2 : 2.6; x.stroke(path); x.fillStyle = shade('#4a2180', '#e9d8ff'); x.fill(path);
        // slivers of the pane, thrown clear of the facts
        bits = bits.filter(b => now - b.t < b.d);
        for (const b of bits) { const k = (now - b.t) / b.d, e = out(k); x.save(); x.translate(b.x + b.vx * e, b.y + b.vy * e + 90 * k * k); x.rotate(b.a + b.s * e); x.scale(1, Math.cos(b.f + k * 7)); x.globalAlpha = 1 - lin(k, .6, 1); x.beginPath(); b.p.forEach(p => x.lineTo(...p)); x.closePath(); x.fillStyle = b.c; x.fill(); x.strokeStyle = '#b98a2b'; x.lineWidth = 1.2; x.stroke(); x.restore(); }
      };
      const burst = () => {
        shatter(); crack = performance.now(); if (navigator.vibrate) try { navigator.vibrate(18); } catch { /* not allowed */ }
        for (let i = 0, n = under ? 12 : 20; i < n; i++) { const a = i / n * 6.283 + R(-.2, .2), c = Math.cos(a), s = Math.sin(a), near = I && (under ? s > .35 : c > .25) ? .25 : 1, z = cw * R(.022, .06) * (near < 1 ? .7 : 1); bits.push({ x: (C.l + C.r) / 2 + c * cw * .42, y: (C.t + C.b) / 2 + s * ch * .42, vx: c * cw * R(.5, 1.25) * (under ? 1 : near), vy: s * cw * R(.5, 1.1) * (under ? near : 1), a: R(0, 6), s: R(-3, 3), f: R(0, 3), t: crack, d: R(620, 1050) * (near < 1 ? .6 : 1), c: i % 3 ? '#fbfaff' : '#4a2180', p: [[-z, -z * .3], [z * R(.4, 1), -z * R(.5, .9)], [z * R(.1, .5), z * R(.6, 1.2)]] }); }
      };
      fit(); peek.classList.add('is-yami');
      requestAnimationFrame(() => { if (yami === o) el.classList.add('is-on'); });
      let rt = 0, w0 = W;
      const still = () => { paint(born); lines(born); }, onSize = () => { clearTimeout(rt); rt = setTimeout(() => { if (yami === o && (peek.clientWidth !== w0 || Math.abs(peek.clientHeight - H) > 120)) { fit(); w0 = W; if (reduce) still(); else lines(performance.now()); } }, 160); };
      addEventListener('resize', onSize); if (reduce) peek.addEventListener('scroll', still, { passive: true });
      o.off = () => { clearTimeout(rt); removeEventListener('resize', onSize); peek.removeEventListener('scroll', still); };
      if (reduce) { still(); return; }
      later(1000, () => { if (gulp) return; crack = performance.now(); if (!fig.getAnimations().some(a => a.id === 'card-toss')) move([{ scale: '1', rotate: '0deg' }, { scale: '1.045', rotate: '-.9deg', offset: .16, easing: 'ease-out' }, { scale: '.992', rotate: '.4deg', offset: .5 }, { scale: '1', rotate: '0deg' }], 420, 'card-jolt'); });
      o.swallow = () => {
        const now = performance.now(); if (fig.getAnimations().some(a => a.id === 'card-toss')) return;
        held = risen; gulp = now; glint = 0; bits = []; const T = 1900, at = ms => ms / T, st = (s, r, t, easing = 'ease-in-out') => ({ scale: `${s}`, rotate: `${r}deg`, offset: at(t), easing });
        move([st(1, 0, 0, 'ease-out'), st(.95, 5, 150, 'cubic-bezier(.55, 0, .85, .35)'), st(0, -560, 900, 'linear'), st(0, -14, 905, 'linear'), st(0, -14, BREAK - 10, 'cubic-bezier(.12, .8, .3, 1)'), st(1.15, 3, BREAK + 150), st(.965, -1.2, BREAK + 310), st(1.015, .4, BREAK + 440), st(1, 0, T)], T, 'card-toss');
        later(BREAK, burst);
      };
      const again = () => later(R(5200, 8600), () => { if (!document.hidden && crack) glint = performance.now(); again(); }); later(1500, again);
      let drawn = 0, sy = -1;
      const tick = now => {
        if (yami !== o) return;
        o.raf = requestAnimationFrame(tick);
        const moved = sy !== peek.scrollTop, act = now - born < 1700 || (gulp && now - gulp < BREAK + 2500), run = act || bits.length || (crack && now - crack < 900) || (glint && now - glint < 1200);
        if (act || moved || now - drawn > 30) { paint(now); drawn = now; }                      // idling ink needs half the frames
        if (run || moved || o.ran) lines(now);
        o.ran = run; sy = peek.scrollTop;
      };
      o.raf = requestAnimationFrame(tick);
    }, delay);
  }

  function bellStop() {
    if (!bell) return;
    const o = bell; bell = null;
    clearTimeout(o.t); o.btn && o.btn.remove();
    bellHush(o, 0.9);
  }
  function bellFor(peek, card, code, set, delay) {
    bellStop();
    if (!(BELL_CARDS[set || ''] || []).includes(code) || !card || !(window.AudioContext || window.webkitAudioContext)) return;
    const o = bell = { t: 0, src: null, g: null, btn: null };
    o.btn = soundButton(peek, '종소리', on => on ? bellRing(o) : bellHush(o, 0.3));
    if (soundOn()) { try { bellWake(); } catch { /* no Web Audio */ } bellRender().catch(() => {}); o.t = setTimeout(() => { if (bell === o) bellRing(o); }, delay); }
  }

  /* --- Coin toss: click the card in a detail view and it hops a little while it spins twice side over side ---
     One smooth motion: the spin eases in and out over the whole flight (no hang at the top), the hop is a low arc,
     and a slight squash on landing springs back. Runs on the figure, so the halo behind the card goes with it, and
     stays clear of the card's own pointer tilt (that lives on .dcard). One toss at a time; reduced motion gets a small
     press instead. */
  const TOSS = (y, ry, sx, sy) => `perspective(1400px) translateY(${y.toFixed(2)}%) rotateY(${ry.toFixed(1)}deg) scale(${sx}, ${sy})`;
  const TOSS_FRAMES = (() => {
    const f = [], N = 16, FLY = .84, HOP = 5;      // HOP: peak height in % of the card
    for (let i = 0; i <= N; i++) {
      const t = i / N;
      f.push({ offset: t * FLY, transform: TOSS(-HOP * 4 * t * (1 - t), 720 * (0.5 - 0.5 * Math.cos(Math.PI * t)), 1, 1) });
    }
    f.push({ offset: .92, transform: TOSS(0.6, 720, 1.02, .975), easing: 'cubic-bezier(.3, 1.5, .55, 1)' });
    f.push({ offset: 1, transform: TOSS(0, 720, 1, 1) });
    return f;
  })();
  function toss(fig) {
    if (fig.getAnimations().some(a => a.id === 'card-toss')) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      fig.animate([{ transform: 'scale(1)' }, { transform: 'scale(.975)' }, { transform: 'scale(1)' }], { duration: 220, easing: 'ease-out', id: 'card-toss' });
      return;
    }
    if (bigtop && bigtop.fig === fig && bigtop.split) { bigtop.split(); return; }      // Cross Guild: it comes apart instead
    if (giant && giant.fig === fig && giant.stomp) { giant.stomp(); return; }          // Gigant: it stomps instead
    if (yami && yami.fig === fig && yami.swallow) { yami.swallow(); return; }          // My era begins: the dark takes it
    fig.animate(TOSS_FRAMES, { duration: 900, id: 'card-toss' });
    if (fig.querySelector('.vg-mark')) vanGogh(fig);
    // a tick in the hand as it lands, where the device can
    if (navigator.vibrate) setTimeout(() => { try { navigator.vibrate(8); } catch (_) {} }, 760);
  }
  /* --- Van Gogh burst (the English promo "Pikachu with Grey Felt Hat", SVP 085): as the card is tossed, the painting
     behind it spills out around the card in short thick impasto strokes, laid down by a rippling wavefront that runs
     outward to every edge of the screen through a Starry Night flow field: swirls scattered over the screen with their
     blues laid in rings, stars and a moon ringed in concentric gold halos, a dark cypress rising on the left and dark
     hills along the bottom; each stroke carries a second bristle a shade off. Each stroke settles and stays: the painting
     remains until the detail closes or moves on (vgStop). Runs as the detail opens on the card (CardFx.vgFor), or on a
     toss if it is not up yet. Drawn on a canvas fixed inside the detail layer, under the card and its text, so the
     card's toss does not carry it round. Reduced motion: nothing. */
  const VG_BLUES = [['#13276a', .3], ['#24489a', .28], ['#4a78bf', .2], ['#8db4dc', .1], ['#c9dceb', .05], ['#2f6f78', .07]];
  const VG_GOLD = ['#f6cc2c', '#f0b43a', '#fbe38a', '#d98f22'];
  const VG_SWIRL = ['#13276a', '#2a5aa8', '#6f9fd6', '#c9dceb', '#4a78bf', '#24489a'];   // a swirl's rings, in order
  const VG_CYPRESS = ['#1b3326', '#2c4a2e', '#47552a', '#5c4426', '#22302a'];
  const VG_HILLS = ['#1d2f5e', '#2f4a7a', '#3e5f6a', '#56708f'];
  const pickL = l => l[(Math.random() * l.length) | 0];
  const pickW = list => { let r = Math.random(); for (const [c, w] of list) if ((r -= w) <= 0) return c; return list[0][0]; };
  const shade = (hex, k) => {             // darken (k < 0) or lighten (k > 0) a hex colour
    const n = parseInt(hex.slice(1), 16), f = v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k);
    return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
  };
  function vanGogh(fig) {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const host = fig.closest('.peek, .cp') || fig.parentElement;
    if (host.querySelector(':scope > .vg-burst')) return;
    const r = fig.getBoundingClientRect(), hr = { left: 0, top: 0 };   // the canvas is fixed to the screen
    // the whole visible layer is the canvas: the painting spills out to every edge of the screen
    const W = innerWidth, H = innerHeight;
    const cx = r.left - hr.left + r.width / 2, cy = r.top - hr.top + r.height / 2, a = r.width / 2, b = r.height / 2;
    const cvs = document.createElement('canvas');
    cvs.className = 'vg-burst'; cvs.setAttribute('aria-hidden', 'true');
    cvs.style.cssText = `position:fixed;left:0;top:0;width:${W}px;height:${H}px`;   // stays put while a phone scrolls the detail
    const d = Math.min(window.devicePixelRatio || 1, 2);
    cvs.width = Math.round(W * d); cvs.height = Math.round(H * d);
    const ctx = cvs.getContext('2d'); ctx.setTransform(d, 0, 0, d, 0, 0);
    host.classList.add('is-vg');
    host.prepend(cvs);

    const k = Math.max(0.85, Math.min(1.25, r.width / 380));
    // Starry Night swirls scattered over the whole screen (a jittered grid, so they never bunch): each turns one way
    // or the other; about a third are stars, ringed in yellow. Two big ones sit beside the card.
    const VORT = [{ x: cx - a * 1.6, y: cy - b * 0.7, spin: 1, star: true, R: a * 1.1 }, { x: cx + a * 1.55, y: cy - b * 0.85, spin: -1, star: true, R: a * 1.1 }];
    const cell = Math.max(170, Math.min(W, H) / 3.2);
    for (let gy = cell / 2; gy < H; gy += cell) for (let gx = cell / 2; gx < W; gx += cell) {
      const x = gx + (Math.random() - 0.5) * cell * 0.7, y = gy + (Math.random() - 0.5) * cell * 0.7;
      if (Math.abs(x - cx) < a * 1.1 && Math.abs(y - cy) < b * 1.05) continue;
      VORT.push({ x, y, spin: Math.random() < 0.5 ? -1 : 1, star: Math.random() < 0.34, R: cell * (0.32 + Math.random() * 0.22) });
    }
    // the moon, top right, ringed in orange gold (it does not stir the flow)
    VORT.push({ x: W * 0.87, y: Math.max(H * 0.13, 80), spin: 0, star: true, moon: true, R: Math.min(W, H) * 0.17 });
    // the cypress: a tall dark flame rising from the bottom left, its strokes running upward
    const cyp = { x: Math.max(W * 0.07, cx - a * 1.8), top: H * 0.16, w: Math.min(W * 0.075, 95) };
    const inCypress = (x, y) => {
      if (y < cyp.top) return false;
      const t = (y - cyp.top) / (H - cyp.top), sway = Math.sin(y * 0.012) * cyp.w * 0.25;
      return Math.abs(x - cyp.x - sway) < cyp.w * Math.pow(t, 0.55) * (1 + 0.22 * Math.sin(y * 0.045));
    };
    const flow = (x, y) => {
      const dx = x - cx, dy = y - cy, dl = Math.hypot(dx, dy) || 1;
      let fx = dx / dl * 0.22, fy = dy / dl * 0.22;            // a gentle push outward from the card
      for (const v of VORT) {
        const ux = x - v.x, uy = y - v.y, q = (ux * ux + uy * uy) / (v.R * v.R) + 1;
        fx += -uy * v.spin / (v.R * q * q) * 2.4; fy += ux * v.spin / (v.R * q * q) * 2.4;
      }
      return Math.atan2(fy, fx);
    };
    // distance in card units: a rounded box (superellipse), so the spill grows as a soft oval, not a rectangle
    const round = (x, y) => Math.pow(Math.pow(Math.abs(x - cx) / a, 2.6) + Math.pow(Math.abs(y - cy) / b, 2.6), 1 / 2.6);
    const reach = Math.max(round(0, 0), round(W, 0), round(0, H), round(W, H));   // the farthest corner
    // fine strokes on a jittered grid: even, dense coverage like brushwork, not random clumps
    const strokes = [], g = 10 * k;
    // the facts stay readable: strokes over them are laid thin
    const ib = host.querySelector('.peek-info, .cp-info')?.getBoundingClientRect();
    const quiet = ib && ib.width ? { l: ib.left - hr.left - 24, t: ib.top - hr.top - 20, r: ib.right - hr.left + 24, b: ib.bottom - hr.top + 20 } : null;
    for (let y = g / 2; y < H; y += g) for (let x = g / 2; x < W; x += g) {
      const px = x + (Math.random() - 0.5) * g, py = y + (Math.random() - 0.5) * g;
      if (Math.max(Math.abs(px - cx) / a, Math.abs(py - cy) / b) < 0.94) continue;   // under the card: never seen
      if (Math.random() < 0.08) continue;                                             // a little bare canvas between
      let col, ang, bend = (Math.random() - 0.5) * 0.5, len = (5 + Math.random() * 7) * k;
      const star = VORT.find(v => v.star && Math.hypot(px - v.x, py - v.y) < v.R * (v.moon ? 0.75 : 0.68));
      if (inCypress(px, py)) {
        col = pickL(VG_CYPRESS); len = (8 + Math.random() * 8) * k;
        ang = -Math.PI / 2 + 0.35 * Math.sin(py * 0.03 + px * 0.05) + (Math.random() - 0.5) * 0.5;
      } else if (py > H * 0.86 + Math.sin(px * 0.01) * H * 0.03) {                   // dark hills along the bottom
        col = pickL(VG_HILLS); ang = 0.25 * Math.sin(px * 0.008) + (Math.random() - 0.5) * 0.3;
      } else if (star) {
        // the halos: strokes laid round the star in rings, a pale dabbed core, rings of gold, a cool outer ring
        const dx = px - star.x, dy = py - star.y, q = Math.hypot(dx, dy) / (star.R * (star.moon ? 0.75 : 0.68));
        ang = Math.atan2(dy, dx) + Math.PI / 2 + (Math.random() - 0.5) * 0.3;
        bend = -0.35 + (Math.random() - 0.5) * 0.2;
        if (q < 0.28) { col = star.moon ? '#f7c948' : pickL(['#fff6cf', '#fbe38a']); if (!star.moon) ang = Math.random() * Math.PI * 2; len *= 0.7; }
        else if (q < 0.82) col = VG_GOLD[(Math.floor(q * 6) + (star.moon ? 1 : 0)) % VG_GOLD.length];
        else col = pickL(['#dce9f2', '#c9dceb', '#fbe38a']);
      } else {
        ang = flow(px, py) + (Math.random() - 0.5) * 0.22;
        // the stroke bends the way the flow turns a stroke-length ahead, so strokes trace the swirls
        const turn = flow(px + Math.cos(ang) * 9 * k, py + Math.sin(ang) * 9 * k) - ang;
        bend = Math.max(-0.8, Math.min(0.8, Math.atan2(Math.sin(turn), Math.cos(turn)) * 1.6)) + (Math.random() - 0.5) * 0.15;
        // near a swirl the blues run in rings (dark, mid, light, pale, mid), as in the painting
        const v = VORT.find(v => !v.star && Math.hypot(px - v.x, py - v.y) < v.R * 1.25);
        col = v ? VG_SWIRL[Math.floor(Math.hypot(px - v.x, py - v.y) / (v.R * 0.2)) % VG_SWIRL.length] : pickW(VG_BLUES);
      }
      const dn = round(px, py);
      strokes.push({
        x: px, y: py, dn, th: Math.atan2(py - cy, px - cx), ang, col, dark: shade(col, -0.38), light: shade(col, 0.5),
        col2: shade(col, Math.random() < 0.5 ? -0.22 : 0.28),      // a second bristle, a shade off, beside the first
        len: len * 1.15, w: (2.2 + Math.random() * 1.5) * k, bend,
        mute: quiet && px > quiet.l && px < quiet.r && py > quiet.t && py < quiet.b ? 0.22 : 1,
        drift: (2 + Math.random() * 4) * k, born: -1, hi: Math.random() < 0.6
      });
    }
    const FRONT = 2.6, LIFE = 1.8, END = FRONT + LIFE + 0.1;
    const ease = t => 1 - Math.pow(1 - t, 2.4);
    let t0 = 0;
    const frame = now => {
      if (!t0) t0 = now;
      const t = (now - t0) / 1000;
      if (!cvs.isConnected) return;
      if (t <= END) requestAnimationFrame(frame);        // after that the painting stays, still, until the detail closes (vgStop)
      ctx.clearRect(0, 0, W, H);
      ctx.lineCap = 'round';
      const front = 0.94 + (reach + 0.15 - 0.94) * ease(Math.min(1, t / FRONT));   // past the far corner, so every stroke gets laid
      for (const s2 of strokes) {
        // the wavefront ripples: two waves of different length run round it, so it never reads as a clean ring
        if (s2.born < 0 && s2.dn <= front + 0.07 * Math.sin(s2.th * 6 + t * 7) + 0.04 * Math.sin(s2.th * 13 - t * 9)) s2.born = t;
        if (s2.born < 0) continue;
        const age = t - s2.born;
        const paint = Math.min(1, age / 0.14);                       // laid down along its length, not popped in
        const alpha = Math.min(1, age / 0.07)
          * (0.92 - 0.34 * Math.min(1, (s2.dn - 1) / (reach - 1))) * s2.mute;    // fainter far from the card
        if (alpha <= 0.01) continue;
        const go = s2.drift * ease(Math.min(1, age / LIFE)), ca = Math.cos(s2.ang), sa = Math.sin(s2.ang);
        const sx = s2.x + ca * go, sy = s2.y + sa * go, L = s2.len * paint;
        const ex = sx + ca * L, ey = sy + sa * L;
        const mx = sx + ca * L / 2 - sa * s2.bend * L * 0.5, my = sy + sa * L / 2 + ca * s2.bend * L * 0.5;
        const path = (ox, oy) => { ctx.beginPath(); ctx.moveTo(sx + ox, sy + oy); ctx.quadraticCurveTo(mx + ox, my + oy, ex + ox, ey + oy); };
        // impasto: a shadow under the ridge, the paint, and on most strokes a wet highlight along it
        ctx.globalAlpha = alpha * 0.3; ctx.strokeStyle = s2.dark; ctx.lineWidth = s2.w; path(0.5 * k, 0.6 * k); ctx.stroke();
        ctx.globalAlpha = alpha; ctx.strokeStyle = s2.col; ctx.lineWidth = s2.w; path(0, 0); ctx.stroke();
        ctx.strokeStyle = s2.col2; ctx.lineWidth = s2.w * 0.45; path(-sa * s2.w * 0.3, ca * s2.w * 0.3); ctx.stroke();
        if (s2.hi) { ctx.globalAlpha = alpha * 0.5; ctx.strokeStyle = s2.light; ctx.lineWidth = s2.w * 0.35; path(-0.3 * k, -0.35 * k); ctx.stroke(); }
      }
      ctx.globalAlpha = 1;
    };
    requestAnimationFrame(frame);
  }

  // ... and the same burst as soon as the detail opens on that card (toss it to see it again)
  let vgT = 0;
  function vgStop() {
    clearTimeout(vgT);
    document.querySelectorAll('.vg-burst').forEach(c => { c.parentElement && c.parentElement.classList.remove('is-vg'); c.remove(); });
  }
  function vgFor(peek, card, code, set, delay) {
    vgStop();
    if (!card || !(code === 'SVP 085' && set === 'promo')) return;
    const fig = card.closest('.peek-card') || card;
    vgT = setTimeout(() => { if (!peek.hidden) vanGogh(fig); }, delay);
  }

  // the figure stays for the life of the detail view (only its contents change), so bind it once
  function bindToss(fig) {
    if (!fig || fig.dataset.toss) return;
    fig.dataset.toss = '';
    fig.addEventListener('click', e => { if (!e.target.closest('button, a')) toss(fig); });
  }

  /* --- Phone tilt: a detail card leans with the phone (deviceorientation), on every detail view.
     ask() must run inside the tap that opens the detail: iOS 13+ only lets requestPermission() through from a user
     gesture (it asks once; later calls answer at once). start(fn) feeds fn(x, y), each -1..1, every frame until stop().
     The reading at start() is the neutral pose, so it works however the phone is held, and the neutral slowly follows
     the hand so a new grip does not leave the card stuck leaning. Readings are smoothed and the axes follow the
     screen's rotation. Touch screens only; nothing under reduced motion. Browsers send the sensor on https only. */
  const gyro = (() => {
    const touch = matchMedia('(hover: none) and (pointer: coarse)');
    const ok = () => !reduce && touch.matches && 'DeviceOrientationEvent' in window;
    const clamp = v => Math.max(-1, Math.min(1, v));
    let sub = null, base = null, raw = [0, 0], cur = [0, 0], raf = 0, on = false;
    const onTurn = e => {
      if (e.beta == null || e.gamma == null) return;
      const ang = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
      let x = e.gamma, y = e.beta;                                       // portrait: gamma left/right, beta toward/away
      if (ang === 90) { x = e.beta; y = -e.gamma; }
      else if (ang === -90 || ang === 270) { x = -e.beta; y = e.gamma; }
      else if (ang === 180) { x = -e.gamma; y = -e.beta; }
      if (!base) base = [x, y];
      base[0] += (x - base[0]) * 0.004; base[1] += (y - base[1]) * 0.004;
      raw = [x - base[0], y - base[1]];
    };
    const listen = () => { if (!on) { on = true; addEventListener('deviceorientation', onTurn); } };
    const tick = () => {
      raf = sub ? requestAnimationFrame(tick) : 0;
      if (!sub) return;
      cur[0] += (raw[0] - cur[0]) * 0.14; cur[1] += (raw[1] - cur[1]) * 0.14;
      sub(clamp(cur[0] / 20), clamp(cur[1] / 20));                       // 20 degrees of lean is a full tilt
    };
    return {
      ok,
      ask() {
        if (!ok()) return;
        const D = window.DeviceOrientationEvent;
        if (typeof D.requestPermission === 'function') D.requestPermission().then(r => { if (r === 'granted') listen(); }, () => {});
        else listen();
      },
      start(fn) {
        if (!ok()) return;
        sub = fn; base = null; raw = [0, 0]; cur = [0, 0];
        if (!raf) raf = requestAnimationFrame(tick);
      },
      stop() { sub = null; }
    };
  })();

  /* --- Bounties (the wanted posters: Luffy OP13-118 P4, Ace OP13-119 P4, Sabo OP13-120 P4, Roger OP09-118 P3). Lettering: Abril Fatface (TypeTogether, SIL OFL 1.1) with a generated worn-ink texture;
     the berry sign is drawn round its B: below the card stand the berry sign and the commas of the sum, and
     between them ten figure drums spin like a fruit machine. They stop one by one from the right, so the sum grows
     000, then 000,000, until the two leading figures fall in last (Luffy: 1,500,000,000-). Each drum is round (figures shrink and fade as
     they turn away), smeared by its own speed, runs a touch past its figure and drops back into the notch; the figure
     lands wet and black, then dries to the card's brown ink. As wide as the card. One fixed layer under the detail's
     stage, drawn on one canvas that stops once the sum stands. Reduced motion: the sum, still. */
  // w: the sum's width over its height; cuts: where each character of it ends, in % of the width
  const WANTED_SUMS = {
    '1,500,000,000-': { w: 7351 / 867, cuts: [5.65, 8.94, 16.49, 25.52, 34.59, 38.02, 47.15, 56.18, 65.25, 68.68, 77.81, 86.85, 96.01, 100] },
    '550,000,000-': { w: 6539 / 867, cuts: [7.91, 16.27, 26.46, 30.32, 40.59, 50.74, 60.93, 64.79, 75.06, 85.21, 95.52, 100] },
    '602,000,000-': { w: 6609 / 867, cuts: [8.87, 18.89, 27.24, 31.06, 41.22, 51.26, 61.35, 65.16, 75.32, 85.37, 95.57, 100] },
    '5,564,800,000-': { w: 7303 / 867, cuts: [7.21, 10.56, 18.18, 26.48, 34.92, 38.3, 46.84, 55.89, 65.02, 68.47, 77.67, 86.76, 95.99, 100] },
  };
  // Luffy, Ace, Sabo and Gol D. Roger (an SP reprint found in the op13 pack)
  const WANTED_CARDS = { op13: { 'OP13-118 P4': '1,500,000,000-', 'OP13-119 P4': '550,000,000-', 'OP13-120 P4': '602,000,000-', 'OP09-118 P3': '5,564,800,000-' } };
  const wantedOf = (code, set) => set ? (WANTED_CARDS[set] || {})[code] : Object.values(WANTED_CARDS).map(m => m[code]).find(Boolean);
  const WANTED_FIG = .8316;                                    // the share of a sum's height its figures take (commas hang lower)
  let wanted = null;
  function wantedStop() {
    if (!wanted) return;
    const o = wanted; wanted = null;
    clearTimeout(o.t); o.off && o.off();
    if (!o.el) return;
    o.el.style.opacity = '0';
    setTimeout(() => { o.el.remove(); cancelAnimationFrame(o.raf); }, 500);
  }
  function wantedFor(peek, card, code, set, delay) {
    wantedStop();
    const text = wantedOf(code, set || '');
    if (!text || !card) return;
    const { w: AR, cuts } = WANTED_SUMS[text];
    // the sum's picture, piece by piece: [from, to] in % of its width, and the figure (none: a comma or the dash, which stand still)
    const pieces = [...text].map((ch, i) => { const p = [i ? cuts[i - 1] : 0, cuts[i]]; if (ch >= '0' && ch <= '9') p.push(+ch); return p; });
    const fig = card.closest('.peek-card') || card;
    const o = wanted = { t: 0, raf: 0, el: null, off: null };
    const load = n => { const im = new Image(); im.src = `assets/fx/wanted/${n}.webp?v=4`; return im.decode().then(() => im); };
    const ready = Promise.all([load(`sum-${text.replace(/\D/g, '')}`), load('digits'), load('berry')]).catch(() => null);
    o.t = setTimeout(async () => {
      const pics = await ready;
      if (!pics || wanted !== o || peek.hidden) return;
      const inked = (im, color) => {                           // the black art, dyed
        const c = document.createElement('canvas'), x = c.getContext('2d');
        c.width = im.naturalWidth; c.height = im.naturalHeight;
        x.drawImage(im, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = color; x.fillRect(0, 0, c.width, c.height);
        return c;
      };
      const DRY = '#2b1611', WET = '#0d0504';
      const sum = inked(pics[0], DRY), sumWet = inked(pics[0], WET), figs = inked(pics[1], DRY), berry = inked(pics[2], DRY);
      const layer = o.el = document.createElement('div'), cvs = document.createElement('canvas'), x = cvs.getContext('2d');
      layer.className = 'fx-wanted'; layer.setAttribute('aria-hidden', 'true');
      layer.appendChild(cvs); peek.appendChild(layer);
      const drums = pieces.filter(p => p.length > 2);
      drums.forEach((p, i) => {
        const late = drums.length - 1 - i;                     // from the right; a held breath before each of the last two
        p.T = 1.15 + late * .17 + (i < 2 ? .22 : 0) + (i < 1 ? .4 : 0);
        p.N = Math.round(p.T * 11) + 3;
      });
      let g = null;
      const place = () => {
        const f = fig.getBoundingClientRect(), base = layer.getBoundingClientRect(), info = (fig.closest('.peek-stage') || peek).querySelector('.peek-info');
        const ir = info && info.getBoundingClientRect(), below = (ir && ir.top > f.bottom ? ir.top : base.bottom) - f.bottom;   // a phone puts the facts under the card
        const D = Math.min(devicePixelRatio || 1, 3), bh = Math.min(f.width * .978 / (612 / 1298 + .2 + .68 * AR), below * .72), gap = Math.min(26, (below - bh) * .46);
        const sh = bh * .68, sw = sh * AR, bw = bh * 612 / 1298, space = bh * .2, pad = bh * .5;
        g = { D, bh, sh, sw, bw, x0: (f.width - bw - space - sw) / 2 + pad, mid: pad + bh / 2, w: f.width + pad * 2, h: bh + pad * 2 };
        g.sx = g.x0 + bw + space; g.fh = sh * WANTED_FIG;
        cvs.width = g.w * D; cvs.height = g.h * D;
        cvs.style.cssText = `left:${(f.left - base.left - pad).toFixed(1)}px;top:${(f.bottom - base.top + gap - pad).toFixed(1)}px;width:${g.w}px;height:${g.h}px`;
      };
      const piece = (p, from = sum) => {                       // a piece of the finished sum, where it belongs
        const a = p[0] / 100, w = (p[1] - p[0]) / 100;
        x.drawImage(from, a * from.width, 0, w * from.width, from.height, g.sx + a * g.sw, g.mid - g.fh / 2, w * g.sw, g.sh);
      };
      const STEP = .92, cw = figs.width / 10;                  // the drum turns this far from figure to figure
      const draw = t => {
        x.setTransform(g.D, 0, 0, g.D, 0, 0); x.clearRect(0, 0, g.w, g.h);
        x.drawImage(berry, g.x0, g.mid - g.bh / 2, g.bw, g.bh);
        let busy = false;
        for (const p of pieces) {
          if (p.length < 3 || t > p.T + 1.1) { piece(p); continue; }
          busy = true;
          const over = .16, past = t - p.T;
          if (past >= .24) {                                   // in its notch: wet, then drying
            piece(p); x.globalAlpha = Math.max(0, 1 - (past - .24) / .8); piece(p, sumWet); x.globalAlpha = 1;
            continue;
          }
          const u = Math.max(0, 1 - t / p.T), left = past < 0 ? (p.N + over) * Math.pow(u, 2.3) - over : -over * Math.pow(1 - past / .24, 2);
          const speed = past < 0 ? 2.3 * (p.N + over) / p.T * Math.pow(u, 1.3) : 0, smear = Math.min(.8, speed * .022), n = 1 + Math.ceil(smear * 22);
          const turn = past < 0 ? 1 : 1 - past / .24;          // the neighbours fade out as the drum settles
          const cx = g.sx + ((p[0] + p[1]) / 2 - (p[0] === 0 && p[2] === 1 ? .8 : 0)) / 100 * g.sw, w = g.fh * cw / figs.height, r = g.fh * 1.1 / STEP;
          x.globalCompositeOperation = 'lighter';              // the smear is an average of several exposures
          for (let s = 0; s < n; s++) {
            const at = left + (n > 1 ? (s / (n - 1) - .5) * smear : 0), near = Math.round(at);
            for (let k = near - 1; k <= near + 1; k++) {
              const a = (k - at) * STEP, c = Math.cos(a);
              if (c < .12) continue;
              const alpha = Math.pow(c, 1.6) * (k === 0 ? 1 : turn) / n, y = g.mid - r * Math.sin(a), hh = g.fh * c;
              const d = (((p[2] - k) % 10) + 10) % 10;
              x.globalAlpha = alpha;
              if (k === 0) { const A = p[0] / 100, B = (p[1] - p[0]) / 100; x.drawImage(sum, A * sum.width, 0, B * sum.width, sum.height * WANTED_FIG, g.sx + A * g.sw, y - hh / 2, B * g.sw, hh); }
              else x.drawImage(figs, d * cw, 0, cw, figs.height, cx - w / 2, y - hh / 2, w, hh);
            }
          }
          x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
        }
        return busy;
      };
      let t0 = 0, done = reduce;
      const tick = now => {
        if (!layer.isConnected) return;
        t0 = t0 || now;
        if (draw((now - t0) / 1000)) o.raf = requestAnimationFrame(tick); else done = true;
      };
      const fit = () => { place(); if (done) draw(1e3); };
      fit();
      if (!reduce) { draw(0); o.raf = requestAnimationFrame(tick); }
      addEventListener('resize', fit);
      o.off = () => removeEventListener('resize', fit);
      requestAnimationFrame(() => requestAnimationFrame(() => layer.classList.add('is-on')));
    }, delay);
  }

  return { auraHTML, startSparks, FOIL_HTML, shroomFor, shroomStop, orbsFor, orbsStop, muralFor, muralStop, sunFor, sunStop, pawFor, pawStop, nouvFor, nouvStop, filmFor, filmStop, snowFor, snowStop, cryFor, cryStop, panelFor, panelStop, bigtopFor, bigtopStop, giantFor, giantStop, yamiFor, yamiStop, drumFor, drumStop, ouryuFor, ouryuStop, olympFor, olympStop, digiFor, digiStop, belleFor, belleStop, aegisFor, aegisStop, inoriFor, inoriStop, adamasFor, adamasStop, hudieFor, hudieStop, mastiFor, mastiStop, kyokoFor, kyokoStop, omegaFor, omegaStop, memoryFor, memoryStop, brushFor, brushStop, runeFor, runeStop, plumeFor, plumeStop, zeedFor, zeedStop, gehenFor, gehenStop, susaFor, susaStop, gallantFor, gallantStop, bondFor, bondStop, jogressFor, jogressStop, bitsFor, bitsStop, sealFor, sealStop, omniFor, omniStop, crumbFor, crumbStop, dialFor, dialStop, miraFor, miraStop, ryuFor, ryuStop, starsFor, starsStop, stampFor, stampStop, munchFor, munchStop, vgFor, vgStop, quotesFor, quotesStop, gunkoFor, gunkoStop, skyFor, skyStop, weddingFor, weddingStop, bellFor, bellStop, wantedFor, wantedStop, toss, bindToss, gyro };
})();
