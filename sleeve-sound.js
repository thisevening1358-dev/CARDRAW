/* 슬리브·탑로더 효과음 (owner 2026-12-24: the soft film, and only these five; the card going in and the toploader taking half stay silent).
   assets/sfx/sleeve/: pinch · snap (the mouth tears open) · slam1 slam2 (a light and a hard blow) · slam3 (the blow that brings the card home)
   Follows the speaker button of the pack opening (cardraw.game.sound). heard(what, k) takes what sleeve3d.js onFeel gives. */
const DIR = 'assets/sfx/sleeve/', V = '?v=20270103a', LEVEL = 0.9, NAMES = ['pinch', 'snap', 'slam1', 'slam2', 'slam3'];
const bufs = new Map(); let ac = null, job = null, rub = null;
const on = () => { try { return localStorage.getItem('cardraw.game.sound') !== 'off'; } catch (_) { return true; } };
// decoding needs no gesture in an offline context, so all is ready before the first touch
const get = async (n, left = 3) => {                         // a dropped connection is asked again
  try { const r = await fetch(`${DIR}${n}.mp3${V}`); if (!r.ok) throw new Error(`${r.status} ${n}`); return await r.arrayBuffer(); }
  catch (e) { if (!left) throw e; await new Promise(ok => setTimeout(ok, 500 * (4 - left))); return get(n, left - 1); }
};
export function preload() {
  if (!on()) return Promise.resolve();
  return job ??= Promise.all(NAMES.map(async n => {
    const data = await get(n), off = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 48000);
    const buf = await new Promise((ok, no) => off.decodeAudioData(data, ok, no)), d = buf.getChannelData(0);
    let i = 0; while (i < d.length && Math.abs(d[i]) < 0.0008) i++;                        // the silence MP3 puts in front
    bufs.set(n, { buf, from: Math.max(0, i / buf.sampleRate - 0.001) });
  })).catch(e => { job = null; console.warn('sleeve sound', e); });
}
// browsers let a page make sound only from inside a press; on touch that is the finger lifting
export function wake() { if (!on()) return; try { ac ??= new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); if (ac.state !== 'running') ac.resume()?.catch(() => {}); } catch (_) {} }
function play(name, gain) {
  const b = bufs.get(name); if (!b || !ac || !on()) return null;
  if (ac.state !== 'running') { const t0 = performance.now(); ac.resume()?.then(() => { if (performance.now() - t0 < 120) play(name, gain); }).catch(() => {}); return null; }   // late is worse than silent
  const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = b.buf; s.playbackRate.value = 0.97 + Math.random() * 0.06; g.gain.value = LEVEL * gain;
  s.connect(g).connect(ac.destination); s.start(0, b.from); window.__sleeveHeard?.push(name); return { s, g };
}
export function heard(what, k = 1) {
  if (what === 'pinch') rub = play('pinch', 1);
  if (what === 'snap') { if (rub) { rub.g.gain.setTargetAtTime(0, ac.currentTime, 0.012); rub = null; } play('snap', 1); }
  if (what === 'slam') play(k < 0.62 ? 'slam1' : 'slam2', 0.75 + 0.25 * k);
  if (what === 'home') play('slam3', 0.8 + 0.2 * k);
}
