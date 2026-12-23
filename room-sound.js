/* 쇼룸 가구 효과음 (owner 2026-12-22). One recording per piece and action, assets/sfx/room/<type>_<action>.mp3:
     light _on _off · seat and cushion _sit _up · bed and futon _lie _up · wardrobe _open _close ·
     window _open _close · stand_card · door_open (the lock and the front door, on the way out to the street)
   Only the pieces standing in the room are fetched. The showroom's own speaker button (cardraw.room.sound) turns
   them on and off; until it is used they follow the one of the pack opening (cardraw.game.sound). */
const KEY = 'cardraw.room.sound', PACKS = 'cardraw.game.sound', DIR = 'assets/sfx/room/', V = '?v=20261223c', LEVEL = 0.8;
const ACTS = { light: ['_on', '_off'], seat: ['_sit', '_up'], bed: ['_lie', '_up'], wardrobe: ['_open', '_close'], window: ['_open', '_close'], stand: [''], door: ['_open'] };
const bufs = new Map(), jobs = new Map(), live = new Map();   // name -> { buf, from } | its fetch | channel -> what it plays
let ac = null, off = null;
let mine = null;                                             // the choice made here, also when storage is blocked
export const on = () => { if (mine !== null) return mine; try { return (localStorage.getItem(KEY) ?? localStorage.getItem(PACKS)) !== 'off'; } catch (_) { return true; } };
export function set(v) {                                     // from the button's press
  mine = v; try { localStorage.setItem(KEY, v ? 'on' : 'off'); } catch (_) {}
  if (v) wake(); else for (const chan of [...live.keys()]) hush(chan);
}

// decoding needs no gesture in an offline context, so the sounds are ready before the first click
function load(name) {
  if (!jobs.has(name)) jobs.set(name, (async () => {
    const r = await fetch(`${DIR}${name}.mp3${V}`); if (!r.ok) throw new Error(`${r.status} ${name}`);
    off ??= new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 48000);
    const data = await r.arrayBuffer(), buf = await new Promise((ok, no) => off.decodeAudioData(data, ok, no)), d = buf.getChannelData(0);
    let i = 0; while (i < d.length && Math.abs(d[i]) < 0.0008) i++;                       // the silence MP3 puts in front
    bufs.set(name, { buf, from: Math.max(0, i / buf.sampleRate - 0.002) });
  })().catch(err => { jobs.delete(name); console.warn('room sound', err); }));
  return jobs.get(name);
}
export function preload(types) {                             // [[type, use]]
  if (!on()) return;
  for (const [type, use] of types) for (const a of ACTS[use] || []) load(type + a);
}
// inside a press: browsers let a page make sound only from there
export function wake() {
  if (!on()) return;
  try { ac ??= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state !== 'running') ac.resume()?.catch(() => {}); } catch (_) {}
}
export function hush(chan) {                                 // the same thing doing something else: the old sound bows out
  const v = live.get(chan); if (!v || !ac) return;
  live.delete(chan);
  const t = ac.currentTime; v.g.gain.cancelScheduledValues(t); v.g.gain.setTargetAtTime(0, t, 0.025); v.s.stop(t + 0.15);
}
// true when it will be heard. after: seconds to wait, so it lands with the motion.
// skip: seconds left out at the start, for a motion that begins half way
export function play(name, { chan = name, after = 0, skip = 0, same = false } = {}) {
  if (!on() || !ac) return false;
  hush(chan);
  const b = bufs.get(name);
  if (!b) { const t0 = performance.now(); load(name).then(() => { const late = (performance.now() - t0) / 1000; if (bufs.has(name) && late < after + 0.3) play(name, { chan, after: Math.max(0, after - late), skip, same }); }); return false; }
  const s = ac.createBufferSource(), g = ac.createGain(), t = ac.currentTime + after;
  s.buffer = b.buf; s.playbackRate.value = same ? 1 : 0.97 + Math.random() * 0.06; g.gain.value = same ? LEVEL : LEVEL * (0.9 + Math.random() * 0.15);   // never twice the same, but for a machine's own tune
  s.connect(g).connect(ac.destination); s.start(t, b.from + skip);
  if (skip) { const lv = g.gain.value; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(lv, t + 0.03); }
  const v = { s, g }; live.set(chan, v); s.onended = () => { if (live.get(chan) === v) live.delete(chan); };
  return true;
}
