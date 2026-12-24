// 감정표현 on the street and in the shops (street3d.js, shop3d.js): the user's own motions. A dance goes on until something
// else happens, the rest play once. The showroom (room3d.js) has its own, tied to its beds, chairs and editing.
// can: may one start now; onEmote: told the name of the one playing, or null
export function emotes(chibi, { can, onEmote, kick }) {
  let on = null;                                             // { name, prop: was the heart out before }
  const heart = () => chibi?.meshes.prop_heart;
  function end(rest = true) {
    if (!on) return;
    if (heart()) heart().visible = on.prop;
    on = null; if (rest) chibi.play('Idle', 0.35);
    onEmote?.(null); kick();
  }
  function emote(name) {                                     // a dance that is playing, asked again, stops
    if (!chibi?.clips[name] || !can()) return;
    if (on?.name === name && name.startsWith('Dance_')) { end(); return; }
    const prop = on ? on.prop : heart()?.visible;
    on = { name, prop };
    if (heart()) heart().visible = prop || name === 'Shy_FingerHeart';
    chibi.mixer.timeScale = 1; chibi.play(name, 0.2);
    onEmote?.(name); kick();
  }
  chibi?.mixer.addEventListener('finished', e => { if (on && e.action.getClip().name === on.name) end(); });
  return { emote, end, get on() { return !!on; } };
}
