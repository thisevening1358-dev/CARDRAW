/* Pack opening for the card game (STEP 1, owner decisions 2026-12-19). One drop-in: window.GameOpen.play(opts).
   game.html calls it after game_open; the 3D shops will call the same sequence later.

   opts = { packs: [{ god, cards: [n, ...] }], pack: { id, name }, cards: { n: { code, name, grade, img } },
            unit: 'pack' | 'box', count: packs bought (several packs open like a box), bonus: bool (자판기 1+1),
            date: 'YYYY-MM-DD', onClose(),
            fit: { resolve([{ set, n }]), save(cards, fit) } for 카드 보호하기 on the results (card-fit.js); left out, no button }

   The sequence, as the owner chose it:
   - the pack appears large; drag along the tear line at its top to rip it open (a tap tears it by itself)
   - god packs: chrome light leaks out of the tear
   - the cards come up as a face-up stack, rares last; tap or swipe to send the front card flying to a pile beside
   - a rare next in line glows from behind the front card: SR·CSR white, SAR·HR·SSR rainbow, UR·MUR·BWR gold,
     RGB·FUR chrome (god packs too); AR-class cards (AR CHR S K MA CLS) get no warning, only a small glint as they surface
   - after the last card the pile fans out into one row (a swipeable row on phones); a card opens the dex's detail view
   - '모두 보기' skips to the row; a box lays out its packs to open one by one or all at once; 1+1 drops a second pack
   - sound, on by default: the wrapper, the cards and the bells that rise with the grade, files in assets/sfx/pack/
     (owner 2026-12-22); the pack landing, the card swish and the fan-out are synthesised, as they first were (owner 2026-12-24) */
(() => {
  const SOUND_KEY = 'cardraw.game.sound';
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const EASE = 'cubic-bezier(.16, 1, .3, 1)';

  // grade -> place in the pack (rares last) and its effect
  const RANK = { C: 0, U: 0, R: 0, REG: 0, NRG: 0, PIKA: 1, RR: 2, ACE: 2, RRR: 2,
    AR: 3, CHR: 3, S: 3, K: 3, MA: 3, CLS: 3, SR: 4, CSR: 4, SAR: 5, HR: 5, SSR: 5, UR: 6, MUR: 6, BWR: 6, RGB: 7, FUR: 7 };
  const rank = g => RANK[g] ?? 0;
  const tierOf = g => { const r = rank(g); return r === 3 ? 'glint' : r >= 4 ? r - 3 : 0; };   // 'glint' | 1..4 | 0

  /* ---------- sound ---------- */
  let ac = null, noiseBuf = null;
  const soundOn = () => localStorage.getItem(SOUND_KEY) !== 'off';
  function audio() {                     // first made inside a gesture, so autoplay rules allow it
    if (!soundOn()) return null;
    try {
      ac = ac || new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
      return ac;
    } catch (_) { return null; }
  }
  // the recorded ones: fetched at the first press on the page, decoded without needing one
  const FILES = ['pack_tear', 'pack_tear_loop', 'pack_tear_end',
    'rare_glint', 'rare_white', 'rare_rainbow', 'rare_gold', 'rare_chrome', 'god_pack'];
  const bufs = {}, jobs = {}, live = new Set();
  let off = null, cueNow = null, pull = null;
  const load = name => jobs[name] ||= (async () => {
    const r = await fetch(`assets/sfx/pack/${name}.mp3?v=20261222c`); if (!r.ok) throw new Error(`${r.status} ${name}`);
    off ||= new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 48000);
    const data = await r.arrayBuffer(); bufs[name] = await new Promise((ok, no) => off.decodeAudioData(data, ok, no));
  })().catch(err => { delete jobs[name]; console.warn('pack sound', err); });
  const ready = () => { if (soundOn()) FILES.forEach(load); };
  addEventListener('pointerdown', ready, { once: true, capture: true });
  function fade(v, len) { if (!v || !live.has(v)) return; live.delete(v); const t = ac.currentTime; v.g.gain.setTargetAtTime(0, t, len / 3); v.s.stop(t + len * 2); }
  const quiet = (len = 0.3) => { for (const v of [...live]) fade(v, len); };
  function ring(name, { from = 0, rate = 1 } = {}) {
    const a = audio(); if (!a) return null;
    if (!bufs[name]) { const t0 = performance.now(); load(name).then(() => { if (bufs[name] && performance.now() - t0 < 300) ring(name, { from, rate }); }); return null; }
    const s = a.createBufferSource(), g = a.createGain(), v = { s, g };
    s.buffer = bufs[name]; s.playbackRate.value = rate; s.connect(g).connect(a.destination);
    if (from) { g.gain.setValueAtTime(0, a.currentTime); g.gain.linearRampToValueAtTime(1, a.currentTime + 0.03); }
    s.start(0, from); live.add(v); s.onended = () => live.delete(v);
    return v;
  }
  function noise(dur, { freq = 2600, q = 0.9, type = 'bandpass', gain = 0.22, attack = 0.004 } = {}) {
    const a = audio(); if (!a) return;
    if (!noiseBuf) { noiseBuf = a.createBuffer(1, a.sampleRate, a.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
    const t = a.currentTime, src = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain();
    src.buffer = noiseBuf; src.loop = true;
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    src.connect(f).connect(g).connect(a.destination);
    src.start(t, Math.random() * 0.8); src.stop(t + dur + 0.02);
  }
  const SFX = {
    tearRip: () => { SFX.tearStop(); ring('pack_tear', { rate: 0.97 + Math.random() * 0.06 }); },
    // pulled by hand: one unbroken tear going round, as loud and as high as the hand is fast (speed: pack widths a second),
    // that dies away by itself when the hand waits
    tearMove: speed => {
      const a = audio(); if (!a || !bufs.pack_tear_loop) return;
      if (!pull || !live.has(pull)) {
        const s = a.createBufferSource(), g = a.createGain();
        s.buffer = bufs.pack_tear_loop; s.loop = true; s.loopStart = 0.4; s.loopEnd = 2.4; g.gain.value = 0;   // the file repeats every 2 s
        s.connect(g).connect(a.destination); s.start(0, 0.4 + Math.random() * 1.9);
        pull = { s, g }; live.add(pull);
      }
      const t = a.currentTime, k = Math.min(1, speed / 2.2), G = pull.g.gain;
      G.cancelScheduledValues(t); G.setTargetAtTime(0.25 + 0.75 * k, t, 0.012); G.setTargetAtTime(0, t + 0.045, 0.035);
      pull.s.playbackRate.setTargetAtTime(0.86 + 0.26 * k, t, 0.03);
    },
    tearStop: () => { fade(pull, 0.05); pull = null; },
    tearEnd: () => { SFX.tearStop(); ring('pack_tear_end'); },
    flick: () => noise(0.16, { type: 'highpass', freq: 1400, q: 0.5, gain: 0.07, attack: 0.03 }),
    spread: () => { SFX.flick(); setTimeout(SFX.flick, 160); },
    drop: () => {
      const a = audio(); if (!a) return;
      const t = a.currentTime, o = a.createOscillator(), g = a.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(60, t + 0.18);
      g.gain.setValueAtTime(0.22, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      o.connect(g).connect(a.destination); o.start(t); o.stop(t + 0.25);
      noise(0.05, { freq: 900, gain: 0.07 });
    },
    // what comes next: glass for white, a run of glasses for rainbow, bronze bells for gold, the whole set for chrome.
    // They ring long, so a new one lets the last one go
    chime: tier => { fade(cueNow, 0.5); cueNow = ring(['', 'rare_white', 'rare_rainbow', 'rare_gold', 'rare_chrome'][tier] || 'rare_white'); },
    god: () => ring('god_pack', { from: 0.2 }),              // its burst comes with the flash
    glint: () => ring('rare_glint')
  };

  /* ---------- styles ---------- */
  const css = document.createElement('style');
  css.textContent = `
  .go { position: fixed; inset: 0; z-index: 35; display: grid; grid-template-rows: auto 1fr auto; color: var(--ink, #121418);
    background: radial-gradient(80% 70% at 50% 40%, #f6f8fb 0%, #e3e7ee 62%, #d5dae3 100%);
    font-family: "SUIT Variable", SUIT, system-ui, sans-serif; overflow: hidden; touch-action: none; user-select: none;
    opacity: 0; transition: opacity .3s ${EASE}; }
  .go.on { opacity: 1; }
  .go-top { display: flex; align-items: center; gap: 12px; padding: 12px clamp(16px, 3vw, 32px); min-height: 64px; }
  .go-title { font-size: 16px; font-weight: 800; letter-spacing: -0.01em; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .go-sub { flex: none; font-size: 13px; font-weight: 600; color: var(--ink-soft, #5d626c); font-variant-numeric: tabular-nums; }
  .go-chip { flex: none; padding: 4px 10px; border-radius: 999px; font-size: 12px; font-weight: 800; color: #1b2142;
    background: linear-gradient(180deg, #fff 0%, #e6ecf8 42%, #a9b5da 58%, #eef2fb 100%);
    box-shadow: inset 0 .5px 0 rgb(255 255 255 / .95), 0 0 0 .5px rgb(18 20 24 / .3), 0 2px 4px -1px rgb(20 16 40 / .35); }
  .go-chip[hidden] { display: none; }
  .go-sp { margin-left: auto; }
  .go-ibtn { all: unset; box-sizing: border-box; flex: none; width: 40px; height: 40px; border-radius: 999px; display: grid; place-items: center;
    cursor: pointer; font-size: 20px; color: var(--ink-soft, #5d626c); transition: background-color .2s, color .2s; }
  .go-ibtn:hover { background: rgb(18 20 24 / .07); color: var(--ink, #121418); }
  .go :focus-visible { outline: 2px solid var(--ink, #121418); outline-offset: 3px; }
  .go-stage { position: relative; min-height: 0; }
  .go-bottom { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 10px 14px;
    padding: 10px 16px calc(18px + env(safe-area-inset-bottom)); min-height: 76px; }
  .go-btn { all: unset; box-sizing: border-box; height: 44px; padding: 0 20px; border-radius: 999px; display: inline-flex; align-items: center;
    gap: 8px; cursor: pointer; font-size: 15px; font-weight: 700; white-space: nowrap; transition: background-color .2s, transform .15s ${EASE}; }
  .go-btn:active { transform: scale(.98); }
  .go-btn.main { background: var(--ink, #121418); color: #f6f7f9; }
  .go-btn.main:hover { background: #2a2e36; }
  .go-btn.line { background: rgb(255 255 255 / .72); box-shadow: inset 0 0 0 1px rgb(18 20 24 / .14); }
  .go-btn.line:hover { background: #fff; }
  .go-hint { font-size: 13px; font-weight: 600; color: var(--ink-soft, #5d626c); }

  /* the pack and its tear. The art sits over a plain foil, so a missing image still leaves a pack to tear */
  .go-pack { all: unset; position: absolute; left: 50%; top: 50%; width: var(--pw); height: var(--ph); translate: -50% -50%;
    cursor: grab; touch-action: none; }
  .go-pack.drop { animation: goDrop .62s ${EASE} both; }
  @keyframes goDrop { from { transform: translateY(-70vh) rotate(-4deg); } 70% { transform: translateY(6px) rotate(.6deg); } to { transform: none; } }
  .go-pack .pc, .go-p2, .go-bx i { background: var(--art) center / 100% 100% no-repeat; }
  .go.noart .go-pack .pc, .go.noart .go-p2, .go.noart .go-bx i { background: linear-gradient(160deg, #f4f6fa, #b9c1d2 55%, #e9edf4); border-radius: 4px; }
  .go-pack .pc { position: absolute; inset: 0; filter: drop-shadow(0 18px 22px rgb(20 18 40 / .3)); }
  .go-pack .torn { filter: drop-shadow(0 6px 8px rgb(20 18 40 / .28)); }
  .go-line { position: absolute; left: 9%; right: 9%; top: var(--ty); border-top: 1.5px dashed rgb(255 255 255 / .9);
    filter: drop-shadow(0 0 1px rgb(18 20 24 / .7)); pointer-events: none; }
  .go-nudge { position: absolute; left: 50%; bottom: calc(100% + 14px); translate: -50% 0; white-space: nowrap;
    font-size: 13px; font-weight: 700; color: var(--ink-soft, #5d626c); display: flex; gap: 6px; align-items: center; pointer-events: none; }
  @media (prefers-reduced-motion: no-preference) { .go-nudge i { animation: goNudge 1.6s ${EASE} infinite; } }
  @keyframes goNudge { 0%, 100% { transform: translateX(-3px); opacity: .5; } 50% { transform: translateX(5px); opacity: 1; } }
  .go-leak { position: absolute; left: -8%; right: -8%; top: calc(var(--ty) - 26px); height: 52px; pointer-events: none; opacity: 0;
    background: radial-gradient(50% 50% at 50% 50%, #fff 0%, rgb(214 228 255 / .9) 26%, rgb(150 176 255 / .45) 52%, transparent 74%);
    filter: blur(6px); mix-blend-mode: screen; }
  .go-flash { position: absolute; inset: 0; pointer-events: none; opacity: 0;
    background: radial-gradient(60% 55% at 50% 45%, rgb(255 255 255 / .9), rgb(200 214 255 / .35) 45%, transparent 75%); }
  .go-p2 { position: absolute; top: 50%; right: clamp(12px, 8vw, 120px); width: calc(var(--pw) * .5); height: calc(var(--ph) * .5);
    translate: 0 -50%; filter: drop-shadow(0 10px 14px rgb(20 18 40 / .3)); transition: opacity .3s; }
  .go-p2 .go-chip { position: absolute; top: -12px; left: 50%; translate: -50% 0; }

  /* the stack, the pile and the row */
  .go-card { position: absolute; left: 0; top: 0; width: var(--cw); aspect-ratio: 63 / 88; border-radius: 4.6% / 3.29%;
    background: #e9ebef; box-shadow: 0 14px 26px -12px rgb(20 18 40 / .5); }
  .go-card img, .go-tile img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; border-radius: inherit; display: block; -webkit-user-drag: none; }
  .go-face { position: absolute; inset: 0; display: grid; place-items: center; padding: 12%; text-align: center; font-size: 14px; font-weight: 800;
    color: var(--ink-soft, #5d626c); background: linear-gradient(160deg, #fff, #eef1f6); border-radius: inherit; word-break: keep-all; }
  .go-stack .go-card { cursor: pointer; }
  .go-cue { position: absolute; pointer-events: none; border-radius: 8% / 5.8%; opacity: 0; transition: opacity .5s ${EASE}; }
  .go-cue.on { opacity: 1; }
  .go-cue.t1, .go-tile[data-t="1"]::before { box-shadow: 0 0 16px 5px rgb(255 255 255 / .95), 0 0 44px 12px rgb(178 196 238 / .5); }
  .go-cue.t2, .go-tile[data-t="2"]::before { background: conic-gradient(from var(--a, 0deg), #ffb3d1, #ffe5a3, #b9f5d0, #a9d8ff, #d6b8ff, #ffb3d1); filter: blur(14px); }
  .go-cue.t3, .go-tile[data-t="3"]::before { background: conic-gradient(from var(--a, 0deg), #fff3c4, #e8b94a, #fff8de, #c99a2e, #fff3c4); filter: blur(13px); }
  .go-cue.t4, .go-tile[data-t="4"]::before { background: conic-gradient(from var(--a, 0deg), #fff, #d6e1ff, #8a9ad0, #2a2337, #f4f8ff, #9fb3ec, #3a3347, #c6d4ff, #fff); filter: blur(12px); }
  @property --a { syntax: '<angle>'; inherits: false; initial-value: 0deg; }
  @media (prefers-reduced-motion: no-preference) {
    .go-cue.on.t1 { animation: goBreathe 1.8s ease-in-out infinite; }
    .go-cue.on.t2, .go-cue.on.t3 { animation: goSpin 3.2s linear infinite, goBreathe 1.8s ease-in-out infinite; }
    .go-cue.on.t4 { animation: goSpin 2.2s linear infinite, goBreathe 1.4s ease-in-out infinite; }
  }
  @keyframes goSpin { to { --a: 360deg; } }
  @keyframes goBreathe { 0%, 100% { opacity: .72; } 50% { opacity: 1; } }
  .go-spark { position: absolute; width: 4px; height: 4px; border-radius: 50%; pointer-events: none; background: #fff6d8;
    box-shadow: 0 0 6px 2px rgb(255 214 120 / .8); }
  /* the moment a rare surfaces: one pass of light across the print, coloured by its tier */
  .go-sheen { position: absolute; inset: 0; border-radius: inherit; overflow: hidden; pointer-events: none; }
  .go-sheen::after { content: ""; position: absolute; inset: -30%; transform: translateX(-80%);
    background: linear-gradient(115deg, transparent 38%, var(--sh, rgb(255 255 255 / .8)) 49%, transparent 60%); mix-blend-mode: screen; }
  .go-sheen.run::after { transition: transform .9s ${EASE}; transform: translateX(80%); }
  .go-cap { position: absolute; left: 50%; translate: -50% 0; max-width: 90%; text-align: center; pointer-events: none; }
  .go-cap b { display: block; font-size: 17px; font-weight: 800; letter-spacing: -0.01em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .go-cap span { font-size: 13px; font-weight: 700; color: var(--ink-soft, #5d626c); }
  .go-cap.r span { color: var(--brand, #4c5fd7); }

  /* a finished card: in the row, the box summary. Rares keep a still glow of their tier */
  .go-tile { all: unset; box-sizing: border-box; position: relative; display: block; aspect-ratio: 63 / 88;
    border-radius: 4.6% / 3.29%; cursor: pointer; background: #e9ebef; box-shadow: 0 12px 22px -12px rgb(20 18 40 / .5);
    transition: translate .25s ${EASE}; }
  .go-tile[data-t]::before { content: ""; position: absolute; inset: -5px; border-radius: 7% / 5%; z-index: -1; opacity: .8; pointer-events: none; }
  @media (hover: hover) { .go-tile:hover { translate: 0 -4px; } }
  .go-tile em { position: absolute; left: 0; right: 0; top: calc(100% + 8px); text-align: center; font-style: normal;
    font-size: 12px; font-weight: 700; color: var(--ink-soft, #5d626c); }
  .go-tile[data-t] em { color: var(--brand, #4c5fd7); }
  /* the cards of a pack: all of them on the screen, in as many rows as that takes (fitRow gives --cw). Tiles stand far
     enough apart for a toploader round each one, so a card keeps its size in it (owner 2026-12-24) */
  .go-row { position: absolute; inset: 0; display: flex; flex-wrap: wrap; justify-content: center; align-content: safe center; gap: calc(34px + var(--cw) * .2) calc(var(--cw) * .24);
    padding: 12px calc((100% - var(--rw)) / 2) 32px; overflow: hidden auto; scrollbar-width: none; touch-action: pan-y; isolation: isolate; }
  .go-row::-webkit-scrollbar { display: none; }
  .go-row .go-tile { flex: none; width: var(--cw); }

  /* a box (or several packs): one centred row, the middle pack in front, the side packs a little smaller and dimmer
     (owner sketch 2026-12-20). A horizontal chrome tick bar under it (the main page's scroll ticks, laid on their side)
     scrubs through the packs. */
  .go-cf { position: absolute; inset: 0; overflow: hidden; touch-action: pan-y; --pw: clamp(112px, 20vw, 200px); }
  @media (max-height: 480px) { .go-cf { --pw: 22vh; } }   /* a phone on its side */
  .go-cf .go-bx { position: absolute; left: 50%; top: 46%; width: var(--pw); margin-left: calc(var(--pw) / -2);
    translate: 0 -50%; transition: transform .5s ${EASE}, filter .5s ${EASE}, opacity .5s; will-change: transform; }
  .go-cf.drag .go-bx { transition: none; }
  .go-bx { all: unset; box-sizing: border-box; cursor: pointer; display: grid; gap: 8px; justify-items: center; }
  .go-bx:focus-visible { outline: none; }
  .go-bx:focus-visible i { outline: 2px solid var(--ink, #121418); outline-offset: 4px; border-radius: 4px; }
  .go-bx i { display: block; width: 100%; aspect-ratio: 220 / 446; filter: drop-shadow(0 12px 14px rgb(20 18 40 / .3));
    transition: transform .25s ${EASE}, opacity .3s, filter .3s; }
  @media (hover: hover) { .go-bx.mid:hover i { transform: translateY(-5px); } }
  .go-bx span { font-size: 12px; font-weight: 700; color: var(--ink-soft, #5d626c); min-height: 1.2em; }
  .go-bx.done i { opacity: .4; filter: grayscale(.6) drop-shadow(0 8px 10px rgb(20 18 40 / .2)); }
  .go-bx.done span { color: var(--ink, #121418); }
  .go-bx.r span { color: var(--brand, #4c5fd7); }
  .go-ticks { position: absolute; left: 50%; bottom: 18px; translate: -50% 0; width: min(420px, 72vw); height: 30px;
    display: flex; justify-content: space-between; align-items: flex-end; cursor: ew-resize; touch-action: none; }
  .go-ticks[hidden] { display: none; }
  .go-tick { --s: 1; --hy: 30%; position: relative; width: 4px; height: calc(9px * var(--s)); border-radius: 999px;
    background:
      linear-gradient(180deg, transparent calc(var(--hy) - 16%), rgb(255 255 255 / .95) var(--hy), transparent calc(var(--hy) + 16%)),
      linear-gradient(90deg, #ffffff 0%, #e4ecff 18%, #9aa8d6 36%, #1c1219 50%, #2a2337 60%, #6f86d8 76%, #c9d6ff 92%, #f2f6ff 100%);
    box-shadow: inset .5px 0 0 rgb(255 255 255 / .9), inset -.5px 0 0 rgb(30 40 90 / .45), 1.5px 0 1.5px -.5px rgb(20 16 40 / .45), 0 0 0 .5px rgb(28 26 48 / .18);
    opacity: .6; }
  .go-tick::after { content: ""; position: absolute; left: .5px; top: .5px; width: 1.5px; height: 3px; border-radius: 999px; background: rgb(255 255 255 / .85); filter: blur(.3px); }
  /* the stand-in box (a real model comes later): front, side, top and a lid that swings open */
  .go-crate { position: absolute; left: 50%; top: 52%; width: clamp(150px, 24vw, 230px); aspect-ratio: 5 / 7; translate: -50% -50%; perspective: 900px; }
  .go-crate .f { position: absolute; inset: 0; z-index: 3; border-radius: 6px; background: var(--art) center 30% / 130% auto no-repeat, #2a3350;
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / .25), inset 0 -60px 60px -30px rgb(10 12 24 / .45), 0 24px 40px -20px rgb(20 18 40 / .55); }
  .go.noart .go-crate .f { background: linear-gradient(160deg, #e9edf4, #9aa6c0); }
  .go-crate .sd { position: absolute; top: 0; bottom: 0; left: 100%; width: 16%; z-index: 2; transform-origin: left; transform: skewY(-35deg);
    background: linear-gradient(90deg, #1c2238, #3a4466); border-radius: 0 4px 4px 0; }
  .go-crate .lid { position: absolute; left: 0; right: 0; bottom: 100%; height: 11%; z-index: 4; transform-origin: bottom; border-radius: 5px 5px 2px 2px;
    background: linear-gradient(180deg, #4a5578, #2a3350); box-shadow: inset 0 1px 0 rgb(255 255 255 / .3); }
  .go-crate .pk { position: absolute; left: 14%; width: 72%; bottom: 8%; aspect-ratio: 220 / 446; z-index: 1;
    background: var(--art) center / 100% 100% no-repeat; filter: drop-shadow(0 6px 8px rgb(20 18 40 / .3)); }
  .go.noart .go-crate .pk { background: linear-gradient(160deg, #f4f6fa, #b9c1d2 55%, #e9edf4); }
  .go-sum { position: absolute; inset: 0; overflow-y: auto; padding: 14px clamp(16px, 4vw, 48px) 32px; touch-action: pan-y; isolation: isolate; }
  /* every row centred, the last one too; cards about 20% larger than the old stretched grid (owner 2026-12-20) */
  .go-sum .grid { --cw: clamp(120px, 14.5vw, 190px); display: flex; flex-wrap: wrap; justify-content: center; gap: calc(34px + var(--cw) * .2) calc(var(--cw) * .24); padding-top: 16px; }
  .go-sum .grid > * { flex: none; width: var(--cw); }
  .go-sum p { margin-top: 30px; font-size: 14px; color: var(--ink-soft, #5d626c); text-align: center; }
  /* centred top to bottom too; auto margins keep the top reachable when the cards run past the screen */
  .go-sum { display: flex; flex-direction: column; }
  .go-sum .grid { margin-top: auto; }
  .go-sum.all .grid { --cw: clamp(88px, 9.4vw, 138px); margin-bottom: auto; padding: 16px 0 28px; }
  /* .all: 25 to 100 cards: smaller, so more of the haul shows at once */
  .go-sum p { margin-bottom: auto; }
  /* 카드 보호하기: what a card wears, and the choosing. The film and the toploader keep their real proportions to the card */
  .go-btn small { font-size: 13px; font-weight: 600; opacity: .72; } .go-btn:disabled { opacity: .42; cursor: default; transform: none; }
  .go-tile .go-wear { position: absolute; pointer-events: none; opacity: 0; transition: opacity .4s ${EASE}, transform .5s ${EASE}; transform: translateY(-10%); }
  .go-tile[data-fit="loader"] em { top: calc(105% + 8px); }
  .go-tile[data-fit] .go-wear { opacity: 1; transform: none; }
  .go-tile[data-fit="sleeve"] .go-wear { inset: -3.2% -2.8% -2.3%; border-radius: 1.5px; box-shadow: inset 0 0 0 1px rgb(120 134 172 / .7), 0 12px 22px -12px rgb(20 18 40 / .5);
    background: linear-gradient(112deg, transparent 22%, rgb(255 255 255 / .22) 31%, rgb(255 255 255 / .03) 40%, transparent 41%, transparent 70%, rgb(255 255 255 / .16) 77%, transparent 84%), linear-gradient(rgb(198 208 232 / .05), rgb(198 208 232 / .05)); }
  .go-tile[data-fit="loader"] .go-wear { inset: -9.8% -11% -4.9%; border-radius: 4.4% / 3.4%;
    box-shadow: inset 0 0 0 1.5px rgb(108 122 164 / .62), inset 0 0 0 3.5px rgb(255 255 255 / .42), inset 0 0 0 4.5px rgb(108 122 164 / .22), 0 14px 24px -12px rgb(20 18 40 / .55);
    background: linear-gradient(112deg, transparent 18%, rgb(255 255 255 / .28) 28%, rgb(255 255 255 / .04) 38%, transparent 39%, transparent 74%, rgb(255 255 255 / .2) 80%, transparent 86%), linear-gradient(rgb(206 215 236 / .08), rgb(206 215 236 / .08)); }
  .go-tile .go-mark { position: absolute; right: 6%; bottom: 5%; width: 26px; height: 26px; border-radius: 50%; display: none; place-items: center; font-size: 15px; color: transparent;
    background: rgb(255 255 255 / .82); box-shadow: inset 0 0 0 1.5px rgb(18 20 24 / .4); transition: background-color .2s, color .2s; }
  body:has(.go) .toast { bottom: 104px; }   /* above the row of buttons */
  @media (max-width: 520px) { body:has(.fit) .toast { bottom: 150px; } }
  .picking .go-mark { display: grid; } .picking .go-tile[aria-disabled="true"] { cursor: default; opacity: .5; } .picking .go-tile[aria-disabled="true"] .go-mark { display: none; }
  .picking .go-tile[aria-pressed="true"] { outline: 3px solid var(--brand, #4c5fd7); outline-offset: 3px; } .picking .go-tile[aria-pressed="true"] .go-mark { background: var(--brand, #4c5fd7); color: #fff; box-shadow: none; }
  @media (max-width: 520px) { .go-btn { padding: 0 16px; } }
  @media (prefers-reduced-motion: reduce) { .go, .go-cue, .go-sheen.run::after, .go-tile, .go-tile * { transition: none; } .go-pack.drop { animation: none; } }
  `;
  document.head.appendChild(css);

  /* ---------- the player ---------- */
  function play(o) {
    const P = o.packs || [], CARDS = o.cards || {}, art = `assets/sets/pokemon/${encodeURIComponent(o.pack.id)}.png?v=20261210a`;
    const info = n => CARDS[n] || { code: String(n), name: `${n}번`, grade: '', img: '' };
    // every copy that came out is its own thing, also when two are the same card: it can wear a sleeve while the other does not
    const COPIES = P.map(pk => pk.cards.map(n => { const s = String(n), k = s.lastIndexOf(':'); return { n, set: k < 0 ? o.pack.id : s.slice(0, k), num: +(k < 0 ? s : s.slice(k + 1)), name: info(n).name, img: info(n).img, id: null, fit: null }; }));
    const grade = c => rank(info(c.n).grade), order = cs => cs.map((c, i) => [c, i]).sort((a, b) => grade(a[0]) - grade(b[0]) || a[1] - b[1]).map(x => x[0]);
    const opened = P.map(() => false);
    const back = document.activeElement;
    let closed = false, keyHandler = null;

    const el = document.createElement('div');
    el.className = 'go'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', `${o.pack.name} 개봉`);
    el.innerHTML = `
      <div class="go-top"><span class="go-title">${esc(o.pack.name)}</span><span class="go-sub" aria-live="polite"></span><span class="go-chip go-god" hidden>갓팩</span>
        <span class="go-sp"></span>
        <button class="go-ibtn go-snd" type="button"></button>
        <button class="go-ibtn go-x" type="button" aria-label="닫기"><i class="ph ph-x" aria-hidden="true"></i></button></div>
      <div class="go-stage"></div>
      <div class="go-bottom"></div>`;
    document.body.appendChild(el);
    const probe = new Image(); probe.onerror = () => el.classList.add('noart'); probe.src = art;
    document.documentElement.style.overflow = 'hidden';
    requestAnimationFrame(() => el.classList.add('on'));
    const stage = el.querySelector('.go-stage'), bottom = el.querySelector('.go-bottom'), sub = el.querySelector('.go-sub'), god = el.querySelector('.go-god');
    const snd = el.querySelector('.go-snd');
    const paintSnd = () => {
      snd.innerHTML = `<i class="ph ${soundOn() ? 'ph-speaker-high' : 'ph-speaker-slash'}" aria-hidden="true"></i>`;
      snd.setAttribute('aria-label', soundOn() ? '소리 끄기' : '소리 켜기');
    };
    paintSnd();
    snd.addEventListener('click', () => { try { localStorage.setItem(SOUND_KEY, soundOn() ? 'off' : 'on'); } catch (_) {} if (soundOn()) ready(); else quiet(0.1); paintSnd(); });
    const onKey = e => {
      if (document.querySelector('.cp:not([hidden]), .fit')) return;      // the detail view handles its own keys
      if (e.key === 'Escape') { if (unpick) unpick(); else close(); } else keyHandler?.(e);
    };
    document.addEventListener('keydown', onKey);
    el.querySelector('.go-x').addEventListener('click', close);
    function close() {
      if (closed) return; closed = true; fitting?.close();
      document.removeEventListener('keydown', onKey);
      el.classList.remove('on');
      quiet();
      setTimeout(() => { el.remove(); document.documentElement.style.overflow = ''; back?.focus?.({ preventScroll: true }); o.onClose?.(); }, reduce() ? 0 : 300);
    }
    let bar = [], unpick = null;                             // the row of buttons as it stands; the way out of the choosing
    const buttons = (list, over = false) => {   // [[html, 'main' | 'line', fn, off], ...]
      if (!over) bar = list;
      bottom.innerHTML = '';
      list.forEach(([label, cls, fn, off]) => {
        const b = document.createElement('button'); b.type = 'button'; b.className = `go-btn ${cls}`; b.innerHTML = label; b.disabled = !!off;
        b.addEventListener('click', fn); bottom.appendChild(b);
      });
      return bottom.querySelector('.go-btn');
    };
    const hint = t => { bottom.innerHTML = `<span class="go-hint">${t}</span>`; };

    const size = () => {
      const r = stage.getBoundingClientRect();
      const ph = Math.min(r.height * 0.8, 470), pw = ph * 220 / 446;
      const cw = Math.min(300, r.width * (r.width < 640 ? 0.62 : 0.3), (r.height - 80) * 63 / 88);
      return { W: r.width, H: r.height, ph, pw, cw, ch: cw * 88 / 63, phone: r.width < 640 };
    };
    const face = n => { const c = info(n); return c.img ? `<img src="${esc(c.img)}" alt="" draggable="false" decoding="async" onerror="this.remove()"><span class="go-face" style="z-index:-1">${esc(c.name)}</span>` : `<span class="go-face">${esc(c.name)}</span>`; };
    const entry = n => { const c = info(n); return { name: c.name, game: 'pokemon', set: c.set || o.pack.id, code: c.code, image: c.img, setName: c.setName || o.pack.name, setDate: c.setDate || o.date, gradeLabel: c.grade, rarity: c.grade, src: '카드 수집 게임' }; };
    const peek = (list, i) => window.CardPeek?.open(list.map(entry), i);
    const tileHTML = (copy, i) => {
      const n = copy.n, c = info(n), t = tierOf(c.grade);
      return `<button class="go-tile" type="button" data-i="${i}"${typeof t === 'number' && t ? ` data-t="${t}"` : ''}${copy.fit ? ` data-fit="${copy.fit}"` : ''} aria-label="${esc(c.name)} ${esc(c.grade)}, 자세히 보기">${face(n)}<span class="go-wear"></span><span class="go-mark"><i class="ph-bold ph-check" aria-hidden="true"></i></span><em>${esc(c.grade)}</em></button>`;
    };
    /* the finished cards on the screen: a press opens the detail view, or, while choosing, picks the card.
       카드 보호하기 (owner 2026-12-24): choose some, then each is put into its sleeve by hand over this screen */
    let field = null;                                        // { el, copies, picked: null | Set }
    function lay(box, copies) {
      field = { el: box, copies, picked: null }; unpick = null; const me = field;
      box.addEventListener('click', e => {
        const b = e.target.closest('.go-tile'); if (!b || field !== me) return; const c = copies[+b.dataset.i];
        if (!me.picked) return void peek(copies.map(x => x.n), +b.dataset.i);
        if (c.fit === 'loader') return;
        me.picked.has(c) ? me.picked.delete(c) : me.picked.add(c); b.setAttribute('aria-pressed', me.picked.has(c)); pickBar();
      });
    }
    /* how wide the n cards of a pack may be so that every one is on the screen, name of the grade and toploader included:
       one row as long as that keeps them a fair size, else the number of columns that makes them largest */
    function fitRow(row, n) {
      const W = row.clientWidth - (row.clientWidth < 640 ? 32 : 64), H = row.clientHeight - 44, cap = 204; if (W < 60 || H < 60) return;
      const at = c => { const r = Math.ceil(n / c); return Math.min(cap, W / (c + (c - 1) * .24 + .22), (H - 28 - (r - 1) * 34) / (r * 88 / 63 + (r - 1) * .2 + .21)); };
      let c = n; for (let k = n - 1; k > 0; k--) if (at(k) > at(c) * (c === n ? 1.12 : 1.02)) c = k;
      const w = Math.max(56, Math.floor(at(c)));
      row.style.setProperty('--cw', `${w}px`); row.style.setProperty('--rw', `${Math.ceil(w * (c + (c - 1) * .24)) + 2}px`);
    }
    const tilesOf = f => [...f.el.querySelectorAll('.go-tile')];
    function pickBar() {
      const cs = [...field.picked], n = cs.length;
      buttons([['취소', 'line', () => unpick()], [n ? `${n}장 보호하기` : '보호하기', 'main', start, !n]], true);
    }
    const PROTECT = ['<i class="ph ph-shield-check" aria-hidden="true"></i>카드 보호하기', 'line', async e => {
      const f = field, b = e.currentTarget; if (!f || b.disabled) return; b.disabled = true;
      const flat = COPIES.flat();
      if (!flat[0].id) {                                     // which copies of the account these are, asked once
        const got = await o.fit.resolve(flat.map(c => ({ set: c.set, n: c.num })));
        if (got) flat.forEach((c, i) => Object.assign(c, got[i]));
      }
      b.disabled = false; if (closed || field !== f || !b.isConnected || !flat[0].id) return;
      f.picked = new Set(); f.el.classList.add('picking');
      tilesOf(f).forEach((t, i) => { const c = f.copies[i]; if (c.fit) t.dataset.fit = c.fit; if (c.fit === 'loader') t.setAttribute('aria-disabled', 'true'); else t.setAttribute('aria-pressed', 'false'); });
      unpick = () => { unpick = null; f.picked = null; f.el.classList.remove('picking'); tilesOf(f).forEach(t => { t.removeAttribute('aria-pressed'); t.removeAttribute('aria-disabled'); }); buttons(bar); bottom.querySelector('.go-btn')?.focus({ preventScroll: true }); };
      pickBar();
    }];
    const withFit = list => o.fit && field ? [PROTECT, ...list] : list;
    async function start() {
      const f = field, cs = f.copies.filter(c => f.picked.has(c)); if (!cs.length) return; bottom.querySelectorAll('button').forEach(b => { b.disabled = true; }); audio();
      let m; try { m = await import('./card-fit.js?v=20270105a'); } catch (err) { console.warn(err); if (!closed && unpick) pickBar(); return; }
      if (closed || field !== f || !unpick) return; unpick();
      const wore = new Map(cs.map(c => [c, c.fit]));
      fitting = m.fitCards({ root: el, cards: cs, save: o.fit.save, sound: { on: soundOn, toggle: () => snd.click() },
        onClose: () => { fitting = null; if (closed) return;   // back on this screen, they slip on one after another
          let k = 0; tilesOf(f).forEach((t, i) => { const c = f.copies[i]; if (wore.has(c) && wore.get(c) !== c.fit) setTimeout(() => { t.dataset.fit = c.fit; }, reduce() ? 0 : 160 + 60 * Math.min(k++, 12)); }); } });
    }
    let fitting = null;

    /* tear one pack open; resolves with the pack element once it is open */
    function tear(pk, extra) {
      return new Promise(resolve => {
        const s = size(), TY = 0.115;
        stage.innerHTML = '';
        const btn = document.createElement('button');
        btn.type = 'button'; btn.className = 'go-pack drop';
        btn.setAttribute('aria-label', '팩 뜯기');
        btn.style.cssText = `--pw:${s.pw}px; --ph:${s.ph}px; --art:url("${art}"); --ty:${TY * 100}%`;
        // a jagged tear: points across the width, a little above and below the line
        const pts = Array.from({ length: 23 }, (_, i) => [i / 22 * 100, (TY + (Math.random() - 0.5) * 0.014 + (i % 2 ? 0.004 : -0.004)) * 100]);
        const yAt = x => { const i = Math.max(0, Math.min(21, Math.floor(x / 100 * 22) || 0)); const [x0, y0] = pts[i], [x1, y1] = pts[i + 1]; return y0 + (y1 - y0) * ((x - x0) / (x1 - x0)); };
        const strip = (a, b) => {   // the top strip between x = a% and b%
          const inner = pts.filter(p => p[0] > a && p[0] < b).reverse();
          return `polygon(${a}% 0, ${b}% 0, ${b}% ${yAt(b)}%, ${inner.map(p => `${p[0]}% ${p[1]}%, `).join('')}${a}% ${yAt(a)}%)`;
        };
        btn.innerHTML = `<span class="pc body" style="clip-path:polygon(${pts.map(p => `${p[0]}% ${p[1]}%`).join(', ')}, 100% 100%, 0 100%)"></span>
          <span class="pc torn"></span><span class="pc rest"></span>
          <span class="go-leak"></span><span class="go-line"></span><span class="go-nudge"><i class="ph-bold ph-arrow-right" aria-hidden="true"></i>윗부분을 밀어서 뜯기</span>`;
        stage.appendChild(btn);
        if (extra) {   // 1+1: the second pack drops beside, waiting its turn
          const p2 = document.createElement('div');
          p2.className = 'go-p2'; p2.style.cssText = `--pw:${s.pw}px; --ph:${s.ph}px; --art:url("${art}")`;
          p2.innerHTML = '<span class="go-chip">1+1</span>';
          stage.appendChild(p2);
          if (!reduce()) p2.animate([{ transform: 'translateY(-70vh)' }, { transform: 'translateY(5px)', offset: 0.75 }, { transform: 'none' }], { duration: 640, delay: 700, easing: EASE, fill: 'backwards' });
          setTimeout(SFX.drop, reduce() ? 0 : 900);
        }
        setTimeout(SFX.drop, reduce() ? 0 : 190);      // as it touches down
        hint('팩 윗부분을 옆으로 밀거나 눌러서 뜯어 주세요');
        const torn = btn.querySelector('.torn'), rest = btn.querySelector('.rest'), leak = btn.querySelector('.go-leak');
        const line = btn.querySelector('.go-line'), nudge = btn.querySelector('.go-nudge');
        let p = 0, done = false;
        const draw = () => {
          if (!Number.isFinite(p)) p = 0;
          const x = p * 100;
          torn.style.clipPath = strip(0, Math.max(0.01, x));
          rest.style.clipPath = strip(x, 100);
          torn.style.transformOrigin = `${x}% ${TY * 100}%`;
          torn.style.transform = `rotate(${-p * 16}deg) translateY(${-p * 4}px)`;
          line.style.opacity = String(Math.max(0, 1 - p * 1.4));
          nudge.style.opacity = String(Math.max(0, 1 - p * 3));
          if (pk.god) leak.style.opacity = String(Math.min(1, p * 1.6));
        };
        draw();
        const finish = async () => {
          if (done) return; done = true;
          keyHandler = null; p = 1; draw();
          if (pk.god) {
            god.hidden = false;
            const fl = document.createElement('div'); fl.className = 'go-flash'; stage.appendChild(fl);
            fl.animate([{ opacity: 0 }, { opacity: .85, offset: .3 }, { opacity: 0 }], { duration: reduce() ? 1 : 1100, easing: 'ease-out', fill: 'forwards' });
            SFX.god();
          }
          if (!reduce()) {
            torn.animate([{ transform: torn.style.transform, opacity: 1 }, { transform: 'translate(-30px, -140px) rotate(-38deg)', opacity: 0 }], { duration: 520, easing: EASE, fill: 'forwards' });
            await sleep(pk.god ? 700 : 280);
          }
          resolve(btn);
        };
        const autoTear = () => {
          if (done) return;
          audio(); SFX.tearRip();
          if (reduce()) return finish();
          const from = p, t1 = performance.now();
          const step = now => { if (done) return; p = Math.min(1, from + (1 - from) * Math.min(1, (now - t1) / 420)); draw(); if (p < 1) requestAnimationFrame(step); else finish(); };
          requestAnimationFrame(step);
        };
        // drag along the top; a short press is a tap that tears it by itself
        let x0 = null, t0 = 0, last = 0, lastT = 0;
        btn.addEventListener('pointerdown', e => {
          if (done) return;
          btn.setPointerCapture(e.pointerId); x0 = e.clientX; t0 = lastT = performance.now(); last = e.clientX; audio();
        });
        btn.addEventListener('pointermove', e => {
          if (x0 === null || done) return;
          const r = btn.getBoundingClientRect();
          const np = Math.max(p, Math.min(1, (e.clientX - x0) / (r.width * 0.85)));
          if (np > p && e.clientX - last > 2) { const now = performance.now(); SFX.tearMove((e.clientX - last) / r.width / Math.max(8, now - lastT) * 1000); last = e.clientX; lastT = now; }
          p = np; draw();
          if (p >= 0.97) { SFX.tearEnd(); finish(); }
        });
        btn.addEventListener('pointerup', e => {
          if (x0 === null || done) return;
          const tap = Math.abs(e.clientX - x0) < 8 && performance.now() - t0 < 400;
          x0 = null;
          if (tap || p > 0.55) autoTear(); else SFX.tearStop();          // a tap, or let go past halfway: it finishes the rip
        });
        btn.addEventListener('pointercancel', () => { x0 = null; SFX.tearStop(); });
        btn.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); autoTear(); } });
        btn.addEventListener('click', e => e.preventDefault());
        setTimeout(() => btn.focus({ preventScroll: true }), 50);
      });
    }

    /* the stack: one card at a time to the pile, then the row */
    function reveal(pk, packEl) {
      return new Promise(resolve => {
        const s = size(), held = order(COPIES[P.indexOf(pk)]), list = held.map(c => c.n);
        const stack = document.createElement('div'); stack.className = 'go-stack';
        const cx = s.W / 2 - s.cw / 2, cy = (s.H - s.ch) / 2 - (s.phone ? 30 : 18);
        const pileS = s.phone ? 0.3 : 0.56;
        const pileX = s.phone ? s.W - s.cw * pileS - 14 : Math.min(s.W - s.cw * pileS - 28, cx + s.cw + 48);
        const pileY = s.phone ? s.H - s.ch * pileS - 8 : cy + s.ch * (1 - pileS) / 2;
        const cards = list.map((n, i) => {
          const c = document.createElement('div');
          c.className = 'go-card'; c.style.setProperty('--cw', `${s.cw}px`);
          c.innerHTML = face(n) + '<span class="go-sheen"></span>';
          stack.appendChild(c);
          return c;
        });
        const cue = document.createElement('div'); cue.className = 'go-cue';
        cue.style.cssText = `left:${cx - 6}px; top:${cy - 6}px; width:${s.cw + 12}px; height:${s.ch + 12}px; z-index:199`;
        stack.prepend(cue);
        const cap = document.createElement('div'); cap.className = 'go-cap'; cap.style.top = `${cy + s.ch + 14}px`;
        stack.appendChild(cap);
        stage.appendChild(stack);
        let at = 0;
        // the front card sits at 200, the cue at 199 just behind it, the rest below
        const layout = () => cards.forEach((c, i) => {
          if (i < at) return;
          const d = i - at;
          c.style.zIndex = String(d ? 150 - d : 200);
          c.style.transform = `translate(${cx + Math.min(d, 4) * 1.5}px, ${cy + Math.min(d, 4) * 3}px)`;
          c.style.filter = d ? `brightness(${1 - Math.min(d, 4) * 0.03})` : '';
        });
        layout();
        stage.querySelector('.go-p2')?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' });
        if (packEl && !reduce()) {   // the cards rise out of the opened pack as it falls away
          packEl.style.zIndex = '300'; packEl.style.pointerEvents = 'none';
          packEl.querySelectorAll('.pc.body, .go-leak').forEach(x => x.animate([{ transform: 'none', opacity: 1 }, { transform: `translateY(${s.ph * 0.7}px)`, opacity: 0 }], { duration: 720, easing: EASE, fill: 'forwards' }));
          stack.animate([{ transform: `translateY(${s.ch * 0.4}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 720, delay: 120, easing: EASE, fill: 'backwards' });
          setTimeout(() => packEl.remove(), 760);
        } else packEl?.remove();

        const sparks = [];
        const stopSparks = () => { sparks.forEach(x => x.remove()); sparks.length = 0; };
        const startSparks = () => {   // gold and chrome: a few motes drifting up the sides of the front card
          if (reduce()) return;
          for (let k = 0; k < 6; k++) {
            const m = document.createElement('span'); m.className = 'go-spark';
            m.style.left = `${cx + (k % 2 ? s.cw + 4 : -8) + Math.random() * 6}px`;
            m.style.top = `${cy + s.ch * (0.2 + Math.random() * 0.7)}px`;
            m.style.zIndex = '199';
            stack.appendChild(m);
            m.animate([{ transform: 'none', opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: `translateY(-${30 + Math.random() * 40}px)`, opacity: 0 }],
              { duration: 1600 + Math.random() * 900, delay: k * 220, iterations: Infinity, easing: 'ease-out' });
            sparks.push(m);
          }
        };
        const SHEEN = { glint: 'rgb(255 255 255 / .6)', 1: 'rgb(255 255 255 / .85)', 2: 'rgb(255 214 240 / .9)', 3: 'rgb(255 228 150 / .95)', 4: 'rgb(220 232 255 / 1)' };
        const show = () => {
          const c = info(list[at]), t = tierOf(c.grade);
          sub.textContent = `${at + 1} / ${list.length}`;
          cap.className = `go-cap${t ? ' r' : ''}`;
          cap.innerHTML = `<b>${esc(c.name)}</b><span>${esc(c.grade)}</span>`;
          if (t) {   // the card that just surfaced: a pass of light in its tier's colour
            const sh = cards[at].querySelector('.go-sheen');
            sh.style.setProperty('--sh', SHEEN[t]);
            if (!reduce()) requestAnimationFrame(() => requestAnimationFrame(() => sh.classList.add('run')));
            if (t === 'glint') SFX.glint();
          }
          // the next one: if it is SR or above, light leaks from behind the front card
          stopSparks();
          const nt = at + 1 < list.length ? tierOf(info(list[at + 1]).grade) : 0;
          cue.className = 'go-cue';
          if (typeof nt === 'number' && nt > 0) {
            cue.classList.add(`t${nt}`);
            requestAnimationFrame(() => cue.classList.add('on'));
            setTimeout(() => SFX.chime(nt), 200);
            if (nt >= 3) startSparks();
          }
        };
        show();
        bottom.innerHTML = '<span class="go-hint">카드를 옆으로 끌거나 눌러서 넘기기</span>';
        const allBtn = document.createElement('button'); allBtn.type = 'button'; allBtn.className = 'go-btn line'; allBtn.textContent = '모두 보기';
        bottom.appendChild(allBtn);

        let busy = false, ended = false;
        const fly = (c, k, instant) => {
          const rot = (k % 2 ? 1 : -1) * (3 + Math.random() * 5);
          const ox = -s.cw * (1 - pileS) / 2, oy = -s.ch * (1 - pileS) / 2;   // scale is about the centre
          const to = `translate(${pileX + ox + (Math.random() - 0.5) * 8}px, ${pileY + oy + (Math.random() - 0.5) * 8}px) rotate(${rot}deg) scale(${pileS})`;
          c.style.zIndex = String(210 + k); c.style.filter = '';
          c.querySelector('.go-sheen')?.classList.remove('run');
          const from = c.style.transform;
          c.style.transform = to;
          if (instant || reduce()) return Promise.resolve();
          return c.animate([{ transform: from },
            { transform: `translate(${(cx + pileX + ox) / 2 + s.cw * 0.15}px, ${Math.min(cy, pileY + oy) - 36}px) rotate(${rot * 2}deg) scale(${(1 + pileS) / 2})`, offset: 0.45 },
            { transform: to }], { duration: 460, easing: EASE }).finished.catch(() => {});
        };
        const next = async () => {
          if (busy || ended) return;
          busy = true; SFX.flick();
          cue.classList.remove('on'); stopSparks();
          const flight = fly(cards[at], at);
          at++;
          if (at >= list.length) { await flight; return spread(); }
          layout(); show();
          await sleep(reduce() ? 0 : 170);
          busy = false;
        };
        allBtn.addEventListener('click', () => {
          if (ended) return;
          audio(); cue.classList.remove('on'); stopSparks();
          for (; at < list.length; at++) fly(cards[at], at, true);
          spread();
        });
        // the front card follows the finger, so it can be slid off slowly and the next one peeks out from under it
        // (owner 2026-12-19: "드래그로 천천히 넘길 수 있게, 뒤에 카드를 조금씩 확인하는 감질맛"). A tap still sends it at once;
        // let go far enough out, or flick it, and it flies to the pile; otherwise it settles back.
        let drag = null;
        const home = () => `translate(${cx}px, ${cy}px)`;
        stack.addEventListener('pointerdown', e => {
          const c = e.target.closest('.go-card');
          if (!c || c !== cards[at] || busy || ended) return;
          audio(); c.setPointerCapture(e.pointerId);
          drag = { id: e.pointerId, c, x: e.clientX, y: e.clientY, t: performance.now(), lx: e.clientX, lt: performance.now(), vx: 0, moved: false };
        });
        stack.addEventListener('pointermove', e => {
          if (!drag || e.pointerId !== drag.id) return;
          const dx = e.clientX - drag.x, dy = e.clientY - drag.y, now = performance.now();
          if (!drag.moved && Math.hypot(dx, dy) < 6) return;
          drag.moved = true;
          drag.vx = (e.clientX - drag.lx) / Math.max(1, now - drag.lt); drag.lx = e.clientX; drag.lt = now;
          const k = Math.min(1, Math.abs(dx) / s.cw);
          drag.c.style.transform = `translate(${cx + dx}px, ${cy + dy * 0.35 - k * 10}px) rotate(${dx / s.cw * 9}deg)`;
          const under = cards[at + 1];
          if (under) under.style.filter = `brightness(${0.97 + k * 0.03})`;
        });
        const release = e => {
          if (!drag || e.pointerId !== drag.id) return;
          const d = drag; drag = null;
          if (!d.moved) { if (performance.now() - d.t < 450) next(); return; }
          const dx = e.clientX - d.x;
          if (Math.abs(dx) > s.cw * 0.42 || Math.abs(d.vx) > 0.55) return next();
          const from = d.c.style.transform;
          d.c.style.transform = home();
          if (cards[at + 1]) cards[at + 1].style.filter = 'brightness(.97)';
          if (!reduce()) d.c.animate([{ transform: from }, { transform: home() }], { duration: 380, easing: EASE });
        };
        stack.addEventListener('pointerup', release);
        stack.addEventListener('pointercancel', release);
        keyHandler = e => { if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); next(); } };

        // the pile fans out into one row: FLIP from each card's place in the pile
        function spread() {
          ended = true; keyHandler = null; stopSparks();
          sub.textContent = `${list.length}장`;
          const firsts = cards.map(c => c.getBoundingClientRect());
          const row = document.createElement('div'); row.className = 'go-row';
          row.innerHTML = held.map(tileHTML).join('');
          stack.remove(); stage.appendChild(row); fitRow(row, held.length); new ResizeObserver(() => fitRow(row, held.length)).observe(row);
          if (!reduce()) {
            [...row.children].forEach((b, i) => {
              const L = b.getBoundingClientRect(), F = firsts[i];
              b.animate([{ transform: `translate(${F.left - L.left}px, ${F.top - L.top}px) scale(${F.width / L.width})`, transformOrigin: '0 0' },
                { transform: 'none', transformOrigin: '0 0' }], { duration: 620, delay: i * 36, easing: EASE, fill: 'backwards' });
            });
            SFX.spread();
          }
          lay(row, held);
          resolve(row);
        }
      });
    }

    async function openPack(i, extra) {
      god.hidden = true; sub.textContent = ''; field = null;
      const packEl = await tear(P[i], extra);
      if (closed) return null;
      opened[i] = true;
      return reveal(P[i], packEl);
    }
    const focusFirst = row => (row?.querySelector('.go-tile') || bottom.querySelector('.go-btn'))?.focus({ preventScroll: true });

    /* a box: its packs in rows; open one, or the rest at once */
    // a box, or several packs bought at once: the packs laid out to open one by one or all together
    const isBox = o.unit === 'box', BACK = isBox ? '박스로 돌아가기' : '팩 목록으로';
    let at = Math.floor((P.length - 1) / 2), intro = isBox && !reduce();   // the pack in front; the box opens only once
    const sleepIf = ms => (closed ? Promise.resolve() : sleep(ms));
    const T = ms => Math.round(ms / 0.7 * 0.85);   // box motion: 30% slower, then 15% faster again (owner 2026-12-20)
    // box opens, the packs rise out of it, the box drops away; then the packs come back down into the row
    async function crateIntro() {
      const c = document.createElement('div'); c.className = 'go-crate'; c.style.setProperty('--art', `url("${art}")`);
      c.innerHTML = '<div class="lid"></div><div class="sd"></div>' + '<div class="pk"></div>'.repeat(5) + '<div class="f"></div>';
      stage.appendChild(c);
      const pks = [...c.querySelectorAll('.pk')];
      c.animate([{ opacity: 0, transform: 'translateY(30px) scale(.92)' }, { opacity: 1, transform: 'none' }], { duration: T(420), easing: EASE, fill: 'both' });
      await sleepIf(T(380));
      c.querySelector('.lid').animate([{ transform: 'rotateX(0)' }, { transform: 'rotateX(-115deg) translateY(-4px)', opacity: .9 }], { duration: T(460), easing: EASE, fill: 'forwards' });
      await sleepIf(T(300));
      // the packs shoot straight up out of the box and off the top, no fanning out
      pks.forEach((k, j) => k.animate([{ transform: 'none' }, { transform: 'translateY(-90vh)' }],
        { duration: T(700), delay: T(j * 45), easing: 'cubic-bezier(.55, 0, .75, .35)', fill: 'forwards' }));
      await sleepIf(T(380));
      // then the box falls away below
      for (const part of c.querySelectorAll('.f, .sd, .lid'))
        part.animate([{ transform: getComputedStyle(part).transform === 'none' ? 'none' : getComputedStyle(part).transform, opacity: 1 },
          { transform: 'translateY(70vh)', opacity: 0 }], { duration: T(520), easing: 'cubic-bezier(.5, 0, .9, .4)', fill: 'forwards' });
      await sleepIf(T(560));
      c.remove();
    }
    // open one pack of the box; its result offers the next unopened pack straight away
    async function openAt(i) {
      keyHandler = null;
      at = i;
      const row = await openPack(i);
      if (closed) return;
      const next = P.map((_, k) => (i + 1 + k) % P.length).find(k => !opened[k]);
      const back = ['<i class="ph ph-arrow-left" aria-hidden="true"></i>' + BACK, 'line', boxView];
      buttons(withFit(next != null ? [back, ['다음 팩 열기', 'main', () => openAt(next)]]
                                   : [back, [isBox ? '박스 결과 보기' : '전체 결과 보기', 'main', summary]]));
      focusFirst(row);
    }
    async function boxView() {
      god.hidden = true; field = null;
      const left = opened.filter(x => !x).length;
      sub.textContent = `${P.length}팩 중 ${P.length - left}팩 개봉`;
      stage.innerHTML = '';
      bottom.innerHTML = '';
      const fall = intro || (!isBox && !reduce() && !opened.some(Boolean));
      if (intro) { intro = false; await crateIntro(); if (closed) return; }
      // opened packs leave the row (owner 2026-12-20); only the unopened ones stay
      const vis = P.map((_, i) => i).filter(i => !opened[i]);
      if (!vis.length) return summary();
      const N = vis.length;
      const g = document.createElement('div'); g.className = 'go-cf';
      g.innerHTML = vis.map(i => `<button class="go-bx" type="button" data-i="${i}" style="--art:url('${art}')" aria-label="${i + 1}번째 팩, 뜯기"><i></i><span></span></button>`).join('');
      const COUNT = N < 2 ? 0 : innerWidth < 768 ? 25 : 41;
      const bar = document.createElement('div'); bar.className = 'go-ticks'; bar.hidden = !COUNT; bar.setAttribute('aria-hidden', 'true');
      bar.innerHTML = '<span class="go-tick"></span>'.repeat(COUNT);
      g.appendChild(bar);
      stage.appendChild(g);
      const bxs = [...g.querySelectorAll('.go-bx')], ticks = [...bar.children];
      // pos counts along the row of unopened packs; start at the pack in front, or the next one after it
      let pos = Math.max(0, vis.findIndex(i => i >= at)); if (vis[pos] < at) pos = N - 1;
      function layout() {
        const W = bxs[0]?.offsetWidth || 160;
        bxs.forEach((b, i) => {
          const d = i - pos, a = Math.abs(d);
          const x = Math.sign(d) * (Math.min(a, 1) * W * 0.79 + Math.max(0, a - 1) * W * 0.48);   // 20% wider than first cut
          b.style.transform = `translateX(${x.toFixed(1)}px) scale(${Math.max(0.3, 1 - a * 0.09).toFixed(3)})`;   // keeps shrinking to the ends
          const far = Math.max(0, a - 2);                                           // past two packs out: fade and blur
          b.style.filter = a < 0.5 ? 'none' : `brightness(${Math.max(0.7, 1 - a * 0.08).toFixed(3)}) saturate(${Math.max(0.6, 1 - a * 0.1).toFixed(3)})${far ? ` blur(${(far * 1.6).toFixed(2)}px)` : ''}`;
          b.style.opacity = Math.max(0, 1 - far * 0.26).toFixed(3);
          b.style.zIndex = String(100 - Math.round(a * 10));
          b.classList.toggle('mid', Math.round(pos) === i);
          b.tabIndex = Math.round(pos) === i ? 0 : -1;
        });
        const pp = N > 1 ? pos / (N - 1) : 0.5, tAt = pp * (COUNT - 1);
        ticks.forEach((t, i) => {
          const k = Math.exp(-((i - tAt) ** 2) / 5);
          t.style.setProperty('--s', (1 + k * 1.9).toFixed(3));
          t.style.opacity = (0.5 + k * 0.5).toFixed(3);
          t.style.setProperty('--hy', (((pp * 260 + i * 7) % 150) - 25).toFixed(1) + '%');
        });
      }
      const goTo = (v, focus) => { pos = Math.max(0, Math.min(N - 1, v)); at = vis[pos]; layout(); if (focus) bxs[pos].focus({ preventScroll: true }); };
      at = vis[pos];
      layout();
      if (fall) bxs.forEach((b, i) => b.querySelector('i').animate([{ transform: 'translateY(-75vh)', opacity: 0 }, { transform: 'none', opacity: 1 }],
        { duration: T(720), delay: T(Math.min(Math.abs(i - pos), 8) * 60), easing: 'cubic-bezier(.2, .9, .25, 1.08)', fill: 'backwards' }));
      // drag along the bar to move through the packs
      const scrub = e => {
        const r = bar.getBoundingClientRect();
        pos = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * (N - 1);
        layout();
      };
      bar.addEventListener('pointerdown', e => { bar.setPointerCapture(e.pointerId); g.classList.add('drag'); scrub(e); });
      bar.addEventListener('pointermove', e => { if (bar.hasPointerCapture(e.pointerId)) scrub(e); });
      const release = () => { if (!g.classList.contains('drag')) return; g.classList.remove('drag'); goTo(Math.round(pos), true); };
      bar.addEventListener('pointerup', release); bar.addEventListener('pointercancel', release);
      new ResizeObserver(layout).observe(g);
      keyHandler = e => {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); goTo(Math.round(pos) + (e.key === 'ArrowRight' ? 1 : -1), true); }
      };
      g.addEventListener('click', async e => {
        const b = e.target.closest('.go-bx'); if (!b) return;
        const i = +b.dataset.i, v = vis.indexOf(i);
        if (v !== Math.round(pos)) { goTo(v, true); return; }   // a side pack comes to the front first
        openAt(i);
      });
      buttons([['남은 팩 모두 열기', 'main', summary]]);
      bxs[pos]?.focus({ preventScroll: true });
    }
    // the result of several packs at once, whatever sets they are from (o.result, 출석 보너스): every card, best grades first
    function result() {
      const all = COPIES.flat().sort((a, b) => grade(b) - grade(a)), gods = P.filter(pk => pk.god).length;
      sub.textContent = `${P.length}팩 ${all.length}장`;
      god.hidden = !gods; god.textContent = gods > 1 ? `갓팩 ${gods}` : '갓팩';
      stage.innerHTML = `<div class="go-sum all"><div class="grid">${all.map(tileHTML).join('').replaceAll('<img ', '<img loading="lazy" ')}</div></div>`;
      const grid = stage.querySelector('.grid');
      if (!reduce()) [...grid.children].forEach((b, i) => b.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: Math.min(i, 24) * 26, easing: EASE, fill: 'backwards' }));
      lay(grid, all);
      buttons(withFit([['확인', 'main', close]]));
      bottom.querySelector('.go-btn.main').focus({ preventScroll: true });
    }
    function summary() {
      keyHandler = null;
      P.forEach((_, i) => { opened[i] = true; });
      const all = COPIES.flat();
      const hits = all.filter(c => grade(c) >= 1).sort((a, b) => grade(b) - grade(a));
      const gods = P.filter(pk => pk.god).length;
      sub.textContent = `${P.length}팩 ${all.length}장`;
      god.hidden = !gods; god.textContent = gods > 1 ? `갓팩 ${gods}` : '갓팩';
      stage.innerHTML = `<div class="go-sum"><div class="grid">${hits.map(tileHTML).join('')}</div>
        <p>${hits.length ? `레어 카드 ${hits.length}장을 높은 등급부터 보여 드려요. ` : ''}그 밖의 카드 ${all.length - hits.length}장도 함께 담았어요.</p></div>`;
      const grid = stage.querySelector('.grid');
      if (!reduce()) [...grid.children].forEach((b, i) => b.animate([{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 420, delay: Math.min(i, 20) * 30, easing: EASE, fill: 'backwards' }));
      field = null; if (hits.length) lay(grid, hits);
      buttons(withFit([['확인', 'main', close]]));
      focusFirst(grid);
    }

    (async () => {
      if (o.result) return void result();
      if (isBox || (o.count || 1) > 1) return void boxView();
      const two = P.length > 1;
      const row = await openPack(0, two && o.bonus);
      if (closed) return;
      if (two) {
        buttons(withFit([['<span class="go-chip">1+1</span>팩 뜯기', 'main', async () => {
          const r2 = await openPack(1);
          if (!closed) { buttons(withFit([['확인', 'main', close]])); focusFirst(r2); }
        }]]));
      } else buttons(withFit([['확인', 'main', close]]));
      focusFirst(row);
    })();
    return { close };
  }

  window.GameOpen = { play, tierOf };
})();
