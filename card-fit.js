/* 카드 보호하기: puts sleeves and toploaders on the player's own cards, one after another, by hand (sleeve3d.js). Always a
   sleeve first (owner 2026-12-24); no words of instruction on the screen, only buttons.
   fitCards({ root, cards, save, sound, onFit, onClose })
     cards  [{ img, name, fit: null | 'sleeve' | 'loader', ... }]: fit is written here as each is saved
     save(cards, fit) -> true when the server has it (it says itself what went wrong)
     sound  { on(), toggle() } · onFit(cards) after each save
   Free (owner 2026-12-24). A card is saved the moment it is in: leaving half way keeps just what was done. */
import { mount, supported } from './sleeve3d.js?v=20270105a';
import { heard, preload, wake } from './sleeve-sound.js?v=20270104a';

const lacks = (c, fit) => fit === 'sleeve' ? !c.fit : c.fit !== 'loader';

const css = document.createElement('style');
css.textContent = `
  .fit { position: absolute; inset: 0; z-index: 5; display: flex; flex-direction: column; justify-content: space-between; pointer-events: auto; opacity: 0; transition: opacity .28s cubic-bezier(.16, 1, .3, 1);
    background: linear-gradient(180deg, #eef1f6 0%, #dde2eb 58%, #cdd3df 100%); }
  .fit.on { opacity: 1; }
  .fit-stage { position: absolute; inset: 0; }
  .fit-stage canvas { display: block; width: 100%; height: 100%; touch-action: none; outline: none; }
  .fit-stage canvas:focus-visible { box-shadow: inset 0 0 0 3px var(--brand, #4c5fd7); }
  .fit-stage img { position: absolute; left: 50%; top: 46%; translate: -50% -50%; height: min(56vh, 440px); max-width: 74vw; object-fit: contain; border-radius: 4.6% / 3.29%; box-shadow: 0 18px 34px -14px rgb(20 18 40 / .5); }
  .fit .go-top, .fit .go-bottom { position: relative; pointer-events: none; } .fit .go-top button, .fit .go-bottom button { pointer-events: auto; }
  .fit .go-bottom { min-height: 82px; }
  @media (prefers-reduced-motion: reduce) { .fit { transition: none; } }`;
document.head.appendChild(css);
const BUZZ = { pinch: 6, snap: 22, seat: 14, stop: 10, slam: 40, home: 40 };

export function fitCards({ root, cards, save, sound, onFit, onClose }) {
  const el = document.createElement('div'); el.className = 'fit'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '카드 보호하기');
  el.innerHTML = `<div class="fit-stage"></div>
    <div class="go-top"><span class="go-title"></span><span class="go-sub" aria-live="polite"></span><span class="go-sp"></span>
      <button class="go-ibtn fit-snd" type="button"></button><button class="go-ibtn fit-x" type="button" aria-label="그만하고 돌아가기"><i class="ph ph-x" aria-hidden="true"></i></button></div>
    <div class="go-bottom"></div>`;
  root.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
  const host = el.querySelector('.fit-stage'), bottom = el.querySelector('.go-bottom'), snd = el.querySelector('.fit-snd'), from = document.activeElement;
  let game = null, at = 0, closed = false, saving = false;
  const paintSnd = () => { const on = sound.on(); snd.innerHTML = `<i class="ph ${on ? 'ph-speaker-high' : 'ph-speaker-slash'}" aria-hidden="true"></i>`; snd.setAttribute('aria-label', on ? '소리 끄기' : '소리 켜기'); if (on) preload(); };
  snd.addEventListener('click', () => { sound.toggle(); paintSnd(); wake(); }); paintSnd();
  for (const t of ['pointerdown', 'pointerup', 'keydown', 'click']) el.addEventListener(t, wake, { capture: true, passive: true });
  const onKey = e => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } };
  addEventListener('keydown', onKey, true); el.querySelector('.fit-x').addEventListener('click', close); wake();

  function buttons(list) {                                   // [html, 'main' | 'line', fn, off]
    bottom.replaceChildren(...list.map(([html, cls, fn, off]) => { const b = document.createElement('button'); b.type = 'button'; b.className = `go-btn ${cls}`; b.innerHTML = html; b.disabled = !!off; b.addEventListener('click', fn); return b; }));
  }
  const rest = () => cards.slice(at + 1);
  async function keep(list, fit, then) {                     // the server has it, or it is asked again
    if (saving || closed) return; saving = true; buttons([]);
    const need = list.filter(c => lacks(c, fit)), ok = !need.length || await Promise.race([save(need, fit), new Promise(r => setTimeout(r, 15000, false))]).catch(() => false);   // no answer: asked again
    saving = false;
    if (ok) { for (const c of need) c.fit = fit; onFit?.(need); }
    if (closed) return;
    if (ok) then(); else buttons([['그만하기', 'line', close], ['다시 저장하기', 'main', () => keep(list, fit, then)]]);
  }
  const all = fit => { const left = rest(); return [`나머지 ${left.length}장도 ${fit === 'loader' ? '탑로더까지' : '슬리브'}`, 'line', () => keep(left, fit, close)]; };
  const onward = () => rest().length ? ['다음 카드', 'main', next] : ['완료', 'main', close];
  function sleeved() {
    const left = rest().length;
    buttons([...(rest().some(c => !c.fit) ? [all('sleeve')] : []), [left ? '이대로 다음 카드' : '이대로 마치기', 'line', left ? next : close],
      ['탑로더도 끼우기', 'main', () => { buttons([]); game.withLoader(); }]]);
  }
  function onStep(s) {
    if (closed) return;
    if (s === 'sealed' || s === 'loader') buttons([['자동으로 끼우기', 'line', () => { buttons([]); game?.finish(); }]]);
    else if (s === 'sleeved') keep([cards[at]], 'sleeve', sleeved);
    else if (s === 'done') keep([cards[at]], 'loader', () => buttons([...(rest().length ? [all('loader')] : []), onward()]));
  }
  const title = () => { el.querySelector('.go-title').textContent = cards[at].name; el.querySelector('.go-sub').textContent = cards.length > 1 ? `${at + 1}/${cards.length}` : ''; };
  async function next() { at++; title(); buttons([]); if (game) await game.renew(cards[at].img, cards[at].fit === 'sleeve'); else plain(); }
  function plain() {                                         // no 3D on this device: the same choice, without the hands
    host.innerHTML = ''; const i = new Image(); i.src = cards[at].img; i.alt = cards[at].name; host.append(i); const c = cards[at], go = fit => () => keep([c], fit, () => buttons([...(rest().length ? [all(fit)] : []), onward()]));
    buttons([...(c.fit ? [] : [['슬리브 끼우기', 'line', go('sleeve')]]), ['탑로더까지 끼우기', 'main', go('loader')]]);
  }
  function close() {
    if (closed || saving) return; closed = true; removeEventListener('keydown', onKey, true); el.classList.remove('on'); game?.dispose(); dispatchEvent(new Event('rest3d'));
    setTimeout(() => { el.remove(); dispatchEvent(new Event('rest3d')); }, 280); from?.focus?.({ preventScroll: true }); onClose?.();
  }
  title();
  (async () => {
    if (!supported()) return plain();
    try {
      const g = await mount(host, { img: cards[0].img, sleeved: cards[0].fit === 'sleeve', onStep, inset: () => ({ top: 60, bottom: bottom.offsetHeight + 8 }),
        onFeel: (what, k) => { heard(what, k); if (BUZZ[what]) try { navigator.vibrate?.(Math.round(BUZZ[what] * (0.5 + k / 2))); } catch (_) {} } });
      if (closed) return g.dispose(); game = window.__fit = g; g.canvas.focus({ preventScroll: true });
    } catch (e) { console.warn('fit', e); if (!closed) plain(); }
  })();
  return { close };
}
