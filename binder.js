/* 내 카드 바인더: the player's own game cards in a collector's binder (owner 2026-12-24). It rises shut, the elastic slips off,
   the cover turns over on the spine once the cards are in, and the leaves are turned by hand, by button or by arrow key. A wide
   window shows two pages, a phone one; only the open pages (and the leaf being turned) are ever in the document.
   openBinder({ load, games, packs, grades, gradeName, dark, onPeek, onShop, onClose })
     load()   -> [{ id, game, set, n, fit, at, name, code, img, grade, stand }], one per copy; throws when it cannot
     packs    Map id -> { name, date } · games: Map id -> name, in the order they are listed · grades: ids from the rarest down · onPeek(list, i)
   The bare / sleeve / toploader choice is the index tabs on the binder itself; games, packs, grades and the order open under their buttons.
   A bare card, one in a sleeve and one in a toploader are the same size: the plastic grows outwards into the pocket.
   No words of instruction on the screen (owner). assets/binder: the leather and the cloth, drawn for this. */
const EASE = 'cubic-bezier(.16, 1, .3, 1)', still = matchMedia('(prefers-reduced-motion: reduce)');
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const fmt = n => n.toLocaleString('ko-KR'), sleep = ms => new Promise(r => setTimeout(r, still.matches ? 0 : ms));
const LEATHER = 'url("assets/binder/leather.webp?v=20270107a") 0 0 / 256px #1f2647', CLOTH = 'url("assets/binder/cloth.webp?v=20270107a") 0 0 / 128px #252833';

const css = document.createElement('style');
css.textContent = `
  .bd { --b-ink: #121418; --b-soft: #565c68; --b-line: rgb(18 20 24 / .13); --b-field: rgb(255 255 255 / .66); --b-hover: #fff; --b-pop: #fff; --b-pick: #f0f2f8; --b-on: var(--brand, #4c5fd7); --b-fill: var(--brand, #4c5fd7);
    position: fixed; inset: 0; z-index: 32; display: flex; flex-direction: column; overflow: hidden; color: var(--b-ink); opacity: 0; transition: opacity .28s ${EASE}; outline: none;
    background: radial-gradient(64% 58% at 50% 46%, #f7f9fc 0%, transparent 74%), linear-gradient(180deg, #dfe4ec 0%, #d9dfe8 58%, #c8cfdb 100%); }
  .bd.dark { --b-ink: #e9ecf3; --b-soft: #aab1c0; --b-line: rgb(255 255 255 / .15); --b-field: rgb(255 255 255 / .07); --b-hover: rgb(255 255 255 / .13); --b-pop: #363d4b; --b-pick: rgb(255 255 255 / .09); --b-on: #a5b1f9; color-scheme: dark;
    background: radial-gradient(64% 58% at 50% 46%, #4a5263 0%, transparent 76%), linear-gradient(180deg, #2a303b 0%, #20242d 100%); }
  .bd.on { opacity: 1; }
  .bd button, .bd input { font: inherit; color: inherit; }
  .bd :focus-visible { outline: 2px solid var(--b-on); outline-offset: 2px; }

  /* the row above: what this is, then finding */
  .bd-top { flex: none; position: relative; z-index: 3; display: flex; align-items: center; gap: 8px; padding: max(14px, env(safe-area-inset-top)) var(--edge, 24px) 4px; }
  .bd-top h2 { font-size: 22px; font-weight: 800; letter-spacing: -.03em; white-space: nowrap; }
  .bd-n { margin: 3px auto 0 6px; font-size: 14px; font-weight: 600; color: var(--b-soft); white-space: nowrap; font-variant-numeric: tabular-nums; }
  .bd-n b { font-weight: 800; color: var(--b-ink); } .bd-n span { margin-left: 8px; }
  .bd-find { position: relative; flex: 0 1 240px; min-width: 130px; }
  .bd-find > i { position: absolute; left: 15px; top: 50%; translate: 0 -50%; font-size: 18px; color: var(--b-soft); pointer-events: none; }
  .bd-find input { width: 100%; height: 44px; padding: 0 40px 0 41px; border: 1px solid var(--b-line); border-radius: 999px; background: var(--b-field); font-size: 14px; font-weight: 600; caret-color: var(--b-on); transition: background-color .2s, border-color .2s; }
  .bd-find input::placeholder { color: var(--b-soft); opacity: 1; font-weight: 500; } .bd-find input::-webkit-search-cancel-button { display: none; }
  .bd-find input:focus { background: var(--b-pop); border-color: var(--b-on); outline: none; box-shadow: 0 0 0 1px var(--b-on); }
  .bd-wipe { position: absolute; right: 4px; top: 50%; translate: 0 -50%; display: grid; place-items: center; width: 36px; height: 36px; border: 0; border-radius: 50%; background: none; color: var(--b-soft) !important; font-size: 17px !important; cursor: pointer; } .bd-wipe[hidden] { display: none; }
  .bd-sels { display: flex; gap: 2px; min-width: 0; }
  .bd-sel { display: flex; align-items: center; gap: 6px; min-width: 0; max-width: 190px; height: 44px; padding: 0 12px 0 14px; border: 0; border-radius: 999px; background: none; font-size: 14px !important; font-weight: 700 !important; cursor: pointer; transition: background-color .2s, scale .3s ${EASE}; }
  .bd-sel span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; } .bd-sel i { flex: none; font-size: 12px; color: var(--b-soft); transition: rotate .3s ${EASE}; } .bd-sel[aria-expanded="true"] i { rotate: 180deg; }
  .bd-sel.set { background: var(--b-fill); color: #f6f7ff; } .bd-sel.set i { color: inherit; } .bd-sel:disabled { opacity: .45; cursor: default; } .bd-sel:active:not(:disabled) { scale: .96; }
  .bd-sel[aria-expanded="true"]:not(.set) { background: var(--b-field); }
  .bd-ico { flex: none; display: grid; place-items: center; width: 44px; height: 44px; border: 1px solid var(--b-line); border-radius: 50%; background: var(--b-field); font-size: 19px !important; cursor: pointer; transition: background-color .2s, opacity .25s, scale .3s ${EASE}; } .bd-x { margin-left: 6px; }
  @media (hover: hover) { .bd-ico:hover:not(:disabled), .bd-find input:hover { background: var(--b-hover); } .bd-sel:hover:not(:disabled, .set) { background: var(--b-field); } }
  .bd-ico:active:not(:disabled) { scale: .92; } .bd-ico:disabled { opacity: .3; cursor: default; }

  /* what opens under a button: games, packs, grades, the order. On a phone it comes up from the bottom */
  .bd-shade { position: absolute; inset: 0; z-index: 5; } .bd-shade[hidden] { display: none; }
  .bd-pop { position: absolute; z-index: 6; width: 232px; max-height: min(560px, calc(100% - 96px)); display: flex; flex-direction: column; overflow: hidden; border-radius: 14px; background: var(--b-pop); box-shadow: 0 28px 60px -26px rgb(20 24 50 / .6), 0 2px 8px -4px rgb(20 24 50 / .3); transform-origin: 80% 0; }
  .bd-pop[data-k="pack"] { width: 320px; } .bd-pop[data-k="grade"] { width: 300px; }
  .bd-pop h3 { display: none; font-size: 17px; font-weight: 800; letter-spacing: -.02em; padding: 20px 20px 4px; }
  .bd-list { overflow-y: auto; overscroll-behavior: contain; padding: 8px; scrollbar-width: thin; scrollbar-color: var(--b-line) transparent; }
  .bd-opt { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 44px; padding: 6px 12px; border: 0; border-radius: 9px; background: none; text-align: left; font-size: 14px !important; font-weight: 600 !important; cursor: pointer; transition: background-color .15s; }
  .bd-opt em { margin-left: auto; font-style: normal; font-size: 13px; font-weight: 600; color: var(--b-soft); font-variant-numeric: tabular-nums; } .bd-opt > i { margin-left: auto; font-size: 16px; color: var(--b-on); }
  .bd-opt[aria-pressed="true"] { background: var(--b-pick); color: var(--b-on); font-weight: 800 !important; } .bd-opt[aria-pressed="true"] em { color: inherit; }
  @media (hover: hover) { .bd-opt:hover { background: var(--b-pick); } } .bd-opt:focus-visible { outline-offset: -2px !important; }
  .bd-name { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; word-break: keep-all; line-height: 1.35; } .bd-opt em { flex: none; }
  .bd-pop[data-k="grade"] .bd-list > div { display: grid; grid-template-columns: 1fr 1fr; gap: 2px; }

  .bd-stage { flex: 1; position: relative; min-height: 0; perspective: 2400px; perspective-origin: 50% 42%; touch-action: pan-y; user-select: none; -webkit-user-select: none; }

  /* below: the card under the pointer, how far into the binder, the page */
  .bd-foot { flex: none; position: relative; z-index: 3; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 16px; min-height: 60px; padding: 0 var(--edge, 24px) max(12px, env(safe-area-inset-bottom)); transition: opacity .35s; }
  .bd-cap { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 14px; font-weight: 600; color: var(--b-soft); opacity: 0; transition: opacity .2s; } .bd-cap.on { opacity: 1; } .bd-cap b { margin-right: 8px; font-weight: 800; color: var(--b-ink); } .bd-cap span { margin-right: 8px; }
  .bd-turns { grid-column: 2; display: flex; align-items: center; gap: 12px; transition: opacity .35s; } .bd-foot.no .bd-turns, .bd-foot.no output { opacity: 0; visibility: hidden; }
  .bd-foot output { justify-self: end; font-size: 14px; font-weight: 800; font-variant-numeric: tabular-nums; white-space: nowrap; } .bd-foot output small { margin-left: 2px; font-size: inherit; font-weight: 600; color: var(--b-soft); }
  .bd-bar { position: relative; width: min(380px, 36vw); height: 44px; } .bd-bar[hidden] { display: none; }
  .bd-bar::before { content: ""; position: absolute; inset: 15px -1px 15px 0; background: repeating-linear-gradient(90deg, var(--b-soft) 0 1px, transparent 1px var(--gap, 8px)); opacity: .5; }   /* the edges of the leaves */
  .bd-bar::after { content: ""; position: absolute; left: 0; top: 11px; bottom: 11px; width: 4px; margin-left: -2px; border-radius: 2px; background: var(--b-on); transform: translateX(calc(var(--at, 0) * 1px)); transition: transform .4s ${EASE}; box-shadow: 0 3px 6px -2px rgb(20 24 50 / .5); }
  .bd-bar input { appearance: none; position: absolute; inset: 0 -10px; width: calc(100% + 20px); height: 100%; margin: 0; background: none; cursor: pointer; z-index: 1; border-radius: 8px; }
  .bd-bar input::-webkit-slider-thumb { appearance: none; width: 20px; height: 44px; background: none; } .bd-bar input::-moz-range-thumb { width: 20px; height: 44px; border: 0; background: none; } .bd-bar.held::after { transition: none; }
  .bd-bar input:focus-visible { outline: none; } .bd-bar:has(input:focus-visible)::after { outline: 2px solid var(--b-on); outline-offset: 3px; }
  .bd.wide [data-go] { position: fixed; top: var(--cy); margin-top: -26px; width: 52px; height: 52px; font-size: 21px !important; } .bd.wide [data-go="-1"] { left: calc(50% - var(--half) - 68px); } .bd.wide [data-go="1"] { left: calc(50% + var(--half) + 16px); }

  /* the binder itself. --pw --ph: a page; --cw: a card; everything is set by fit() */
  .bd-book { position: absolute; left: 50%; top: calc(50% + var(--tab) / 2); width: 0; height: var(--ph); margin-top: calc(var(--ph) / -2); transform-style: preserve-3d; }   /* its left edge is the spine */
  .bd-tabs { position: absolute; left: calc(var(--two) * var(--pw) * -1); top: calc((var(--rim) + var(--tab)) * -1); width: var(--pw); display: flex; gap: 3px; padding: 0 max(var(--pad), 10px); }
  .bd-tab { display: flex; align-items: flex-start; justify-content: center; gap: 6px; height: calc(var(--tab) + 10px); padding: 9px 15px 0; border: 0; border-radius: 9px 9px 0 0; cursor: pointer; white-space: nowrap; font-size: 13.5px !important; line-height: 18px; font-weight: 700 !important; color: #d3d9ec !important;
    background: linear-gradient(180deg, #414a70, #323a5c); box-shadow: inset 0 1px 0 rgb(255 255 255 / .16); transform: translateY(5px); opacity: 0; transition: transform .45s ${EASE}, opacity .2s, background-color .2s, filter .2s; }
  .bd-tab small { font-size: 12px; font-weight: 600; opacity: .82; font-variant-numeric: tabular-nums; } .bd.open .bd-tab { opacity: 1; } .bd:not(.open) .bd-tab { transform: translateY(calc(var(--tab) + 6px)); visibility: hidden; }
  .bd-tab:nth-child(2) { transition-delay: .04s; } .bd-tab:nth-child(3) { transition-delay: .08s; } .bd-tab:nth-child(4) { transition-delay: .12s; } .bd.ready .bd-tab { transition-delay: 0s; }
  .bd.open .bd-tab[aria-pressed="true"] { transform: none; background: linear-gradient(180deg, #5b6de0, var(--brand, #4c5fd7)); color: #fff !important; } .bd.open .bd-tab[aria-pressed="true"] small { opacity: 1; }
  @media (hover: hover) { .bd.open .bd-tab:not([aria-pressed="true"]):hover { transform: translateY(2px); filter: brightness(1.12); } } .bd-tab:focus-visible { outline-color: #fff !important; outline-offset: -4px !important; }

  .bd-board { position: absolute; inset: calc(var(--rim) * -1) calc((var(--pw) + var(--rim)) * -1) calc(var(--rim) * -1) 0; border-radius: 2px 13px 13px 2px; background: linear-gradient(90deg, rgb(0 0 0 / .5) 0, transparent 5%), ${LEATHER};
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / .07), inset 0 1.5px 0 rgb(196 206 244 / .24), 0 42px 56px -30px rgb(18 22 46 / .66), 0 10px 20px -10px rgb(18 22 46 / .5); }
  .bd-board::after { content: ""; position: absolute; inset: calc(var(--rim) * .34) calc(var(--rim) * .34) calc(var(--rim) * .34) 0; border: 1px dashed rgb(176 188 232 / .36); border-left: 0; border-radius: 0 9px 9px 0; }
  .bd-flap { position: absolute; left: calc(var(--pw) * -1); top: 0; width: var(--pw); height: 100%; transform-origin: 100% 50%; transform-style: preserve-3d; }
  .bd-flap > .bd-board { inset: calc(var(--rim) * -1) 0 calc(var(--rim) * -1) calc(var(--rim) * -1); scale: -1 1; }

  /* the cover: pebbled leather, a pressed hinge, a padded panel sewn round, the elastic */
  .bd-out { position: absolute; inset: calc(var(--rim) * -1) 0 calc(var(--rim) * -1) calc(var(--rim) * -1); transform: rotateY(180deg) translateZ(1px); backface-visibility: hidden; -webkit-backface-visibility: hidden; overflow: hidden; border-radius: 4px 13px 13px 4px; display: grid; place-items: center;
    background: linear-gradient(90deg, rgb(8 10 26 / .55) 0, rgb(150 165 225 / .16) 1.6%, transparent 4%, transparent 7.4%, rgb(6 8 22 / .6) 8.7%, rgb(6 8 22 / .3) 9.6%, rgb(170 184 236 / .2) 10.4%, transparent 12.5%), radial-gradient(90% 70% at 38% 16%, rgb(150 166 232 / .24), transparent 70%), linear-gradient(180deg, transparent 60%, rgb(6 8 24 / .34)), ${LEATHER};
    box-shadow: inset 0 0 0 1px rgb(255 255 255 / .07), inset 0 1.5px 0 rgb(200 210 246 / .3), inset -2px -3px 5px rgb(4 6 20 / .5); }
  .bd-out::after { content: ""; position: absolute; inset: 15px 15px 15px 14%; border: 1.5px dashed rgb(178 190 236 / .42); border-radius: 7px; box-shadow: 0 0 0 1.5px rgb(8 10 28 / .28), inset 0 0 0 1.5px rgb(8 10 28 / .28), inset 0 1px 9px rgb(8 10 28 / .3); }
  .bd-out img { width: 56%; margin-left: 5%; height: auto; filter: drop-shadow(0 -1px 0 rgb(4 6 20 / .5)) drop-shadow(0 1.5px 0 rgb(190 202 246 / .3)) drop-shadow(0 5px 7px rgb(4 6 20 / .5)); }
  .bd-sheen { position: absolute; inset: -10% auto -10% 0; width: 46%; transform: translateX(-130%) skewX(-14deg); background: linear-gradient(90deg, transparent, rgb(206 216 255 / .13) 45%, rgb(206 216 255 / .17) 55%, transparent); }
  .bd-band { position: absolute; z-index: 1; right: 7.5%; top: 0; bottom: 0; width: max(11px, 3%); background: linear-gradient(90deg, rgb(0 0 0 / .45), rgb(255 255 255 / .13) 28%, rgb(255 255 255 / .05) 62%, rgb(0 0 0 / .5)), repeating-linear-gradient(0deg, #14172a 0 2px, #20253f 2px 4px); box-shadow: 4px 0 7px -2px rgb(4 6 20 / .65), -2px 0 5px -2px rgb(4 6 20 / .5); }
  .bd.open .bd-out { visibility: hidden; }

  /* the leaves: cloth, clear pockets welded onto it */
  .bd-edge { position: absolute; top: 0; bottom: 0; width: calc(var(--e) * 1px); border-radius: 0 4px 4px 0; background: repeating-linear-gradient(90deg, #565d74 0 1px, #272b38 1px 3px); box-shadow: 2px 0 4px -1px rgb(4 6 20 / .5); }   /* the leaves still to come, and those already turned */
  .bd-edge.r { left: calc(var(--pw) - 2px); } .bd-edge.l { right: calc(100% - 2px); scale: -1 1; }
  .bd-page { position: absolute; inset: 0; display: grid; grid-template: repeat(var(--rows), 1fr) / repeat(var(--cols), 1fr); padding: var(--pad); border-radius: 0 6px 6px 0; box-shadow: inset 0 1px 0 rgb(255 255 255 / .12), inset 0 0 0 1px rgb(255 255 255 / .05);
    background: linear-gradient(var(--to, 90deg), rgb(4 6 16 / .72) 0, rgb(4 6 16 / .3) 3.4%, transparent 8%, rgb(255 255 255 / .05) 14%, transparent 34%, transparent 88%, rgb(4 6 16 / .18)), ${CLOTH}; }
  .bd-page.r { right: auto; width: var(--pw); padding-left: var(--hole); }
  .bd-page.l { --to: 270deg; padding-right: var(--hole); border-radius: 6px 0 0 6px; }
  .bd-page::before { content: ""; position: absolute; top: 0; bottom: 0; left: calc(var(--hole) * .62); border-left: 1px dashed rgb(190 200 236 / .26); } .bd-page.l::before { left: auto; right: calc(var(--hole) * .62); }   /* sewn into the spine */
  .bd-page.blank { --to: 270deg; }
  .bd-pocket { position: relative; display: grid; place-items: center; min-width: 0; min-height: 0; }
  .bd-pocket::before { content: ""; position: absolute; inset: 1.5px; border-radius: 5px; background: linear-gradient(116deg, rgb(255 255 255 / .1) 0, rgb(255 255 255 / .025) 30%, transparent 46%, transparent 80%, rgb(255 255 255 / .045)); box-shadow: inset 0 0 0 1px rgb(214 222 250 / .13), inset 0 1px 0 rgb(255 255 255 / .16), 0 1px 0 rgb(4 6 16 / .6); }
  .bd-page.r .bd-pocket::after, .bd-page.l .bd-pocket::after { content: ""; position: absolute; top: 9%; bottom: 9%; left: 4.5px; width: 1px; background: linear-gradient(180deg, transparent, rgb(226 232 255 / .34) 14% 86%, transparent); } .bd-page.l .bd-pocket::after { left: auto; right: 4.5px; }   /* the open side, towards the spine */
  .bd-card { all: unset; box-sizing: border-box; position: relative; width: var(--cw); aspect-ratio: 63 / 88; margin-top: calc(var(--cw) * .035); border-radius: 4.6% / 3.29%; cursor: pointer; background: #363b4a; box-shadow: 0 1px 1px rgb(4 6 16 / .5), 0 9px 13px -7px rgb(4 6 16 / .85); transition: translate .35s ${EASE}, box-shadow .35s ${EASE}; -webkit-tap-highlight-color: transparent; }
  .bd-card img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; border-radius: inherit; -webkit-user-drag: none; }
  .bd-card > span { position: absolute; inset: 0; display: grid; place-items: center; padding: 8px; text-align: center; font-size: 12px; font-weight: 700; color: #cdd3e4; word-break: keep-all; }
  .bd-card[data-many]::before { content: ""; position: absolute; inset: 0; border-radius: inherit; background: #c9cfdd; box-shadow: 0 0 0 .5px #5b6276; transform: translate(2.5px, 2.5px); } .bd-card[data-many="3"]::before { box-shadow: 0 0 0 .5px #5b6276, 2.5px 2.5px 0 -.5px #aab1c3, 2.5px 2.5px 0 0 #5b6276; }   /* the other copies behind it */
  @media (hover: hover) { .bd.ready .bd-card:hover { translate: 0 -5px; box-shadow: 0 1px 1px rgb(4 6 16 / .5), 0 17px 18px -9px rgb(4 6 16 / .9); } }
  .bd-card:focus-visible { outline: 2px solid #c3ccff !important; outline-offset: 3px !important; }
  .bd-wear { position: absolute; pointer-events: none; }   /* the proportions of the plastic to the card are those of game-open.js */
  .bd-card[data-fit="sleeve"] .bd-wear { inset: -3.2% -2.8% -2.3%; border-radius: 1.5px; box-shadow: inset 0 0 0 1px rgb(214 222 250 / .5), inset 0 1px 0 rgb(255 255 255 / .55);
    background: linear-gradient(112deg, transparent 22%, rgb(255 255 255 / .17) 31%, rgb(255 255 255 / .02) 40%, transparent 41%, transparent 72%, rgb(255 255 255 / .1) 78%, transparent 84%); }
  .bd-card[data-fit="loader"] .bd-wear { inset: -9.8% -11% -4.9%; border-radius: 4.4% / 3.4%; box-shadow: inset 0 0 0 1px rgb(226 232 255 / .62), inset 0 0 0 3.5px rgb(206 216 250 / .16), inset 0 0 0 4.5px rgb(226 232 255 / .26), inset 0 2px 0 rgb(255 255 255 / .5), 0 10px 14px -8px rgb(4 6 16 / .8);
    background: linear-gradient(112deg, transparent 18%, rgb(255 255 255 / .2) 28%, rgb(255 255 255 / .03) 38%, transparent 39%, transparent 76%, rgb(255 255 255 / .13) 81%, transparent 86%), rgb(214 222 250 / .05); }
  .bd-card b, .bd-card > i { position: absolute; z-index: 1; bottom: -8px; height: 21px; border-radius: 11px; display: grid; place-items: center; box-shadow: 0 0 0 2px #262a36, 0 4px 6px -2px rgb(4 6 16 / .7); }
  .bd-card b { right: -4px; min-width: 21px; padding: 0 6px; font-size: 12px; font-weight: 800; font-variant-numeric: tabular-nums; background: #f3f5fb; color: #1b2036; }
  .bd-card > i { left: -4px; width: 21px; font-size: 12.5px; background: var(--brand, #4c5fd7); color: #fff; }
  .bd-leaf { position: absolute; left: 0; top: 0; width: var(--pw); height: 100%; transform-origin: 0 50%; transform-style: preserve-3d; will-change: transform; }
  .bd-face { position: absolute; inset: 0; overflow: hidden; border-radius: 0 6px 6px 0; backface-visibility: hidden; -webkit-backface-visibility: hidden; transform: translateZ(.5px); } .bd-face.bk { transform: rotateY(180deg) translateZ(.5px); border-radius: 6px 0 0 6px; }
  .bd-face::after { content: ""; position: absolute; inset: 0; pointer-events: none; opacity: var(--shade, 0); background: linear-gradient(90deg, rgb(4 6 16 / .7), rgb(4 6 16 / .2)); } .bd-face.bk::after { scale: -1 1; }
  .bd-glint { position: absolute; inset: 0 auto 0 0; width: 55%; pointer-events: none; opacity: var(--shade, 0); transform: translateX(calc(var(--k, 0) * 190% - 60%)); background: linear-gradient(100deg, transparent, rgb(226 232 255 / .5) 50%, transparent); }   /* the light runs over the film as it turns */
  .bd-cast { position: absolute; top: 0; bottom: 0; left: 0; width: var(--pw); pointer-events: none; opacity: 0; background: linear-gradient(90deg, rgb(4 6 16 / .8), transparent 80%); } .bd-cast.l { left: calc(var(--pw) * -1); scale: -1 1; }
  .bd-spine { position: absolute; left: -14px; width: 28px; top: calc(var(--rim) * -1); bottom: calc(var(--rim) * -1); pointer-events: none; background: linear-gradient(90deg, transparent, rgb(4 6 16 / .4) 44%, rgb(4 6 16 / .75) 50%, rgb(4 6 16 / .4) 56%, transparent); } .bd:not(.open) .bd-spine { visibility: hidden; }

  .bd-say { position: absolute; left: calc(50% + var(--sx, 0px)); top: calc(50% + var(--sy, 0px)); translate: -50% -50%; z-index: 4; width: max-content; max-width: calc(100% - 48px); padding: 26px 30px 24px; border-radius: 14px; display: grid; justify-items: center; gap: 16px; text-align: center; font-size: 16px; font-weight: 700; letter-spacing: -.01em; background: var(--b-pop); box-shadow: 0 26px 50px -22px rgb(8 10 28 / .75); }
  .bd-say button { height: 44px; padding: 0 20px; border: 0; border-radius: 999px; background: var(--b-ink); color: #f6f7f9; font-size: 15px; font-weight: 700; cursor: pointer; transition: scale .3s ${EASE}; } .bd.dark .bd-say button { color: #1c2028; } .bd-say button:active { scale: .96; }
  .bd-sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); }
  @media (max-width: 1080px) { .bd-find { flex-basis: 170px; } .bd-sel { max-width: 128px; padding: 0 9px 0 11px; } }
  @media (max-width: 819px) {
    .bd-top { display: grid; grid-template: 'h n f x' auto 's s s s' auto / auto 1fr auto auto; gap: 4px 0; padding-inline: 14px; } .bd-top h2 { grid-area: h; font-size: 20px; } .bd-n { grid-area: n; } .bd-x { grid-area: x; } .bd-find { grid-area: f; width: 44px; min-width: 0; } .bd-find input { font-size: 16px; } .bd-sels { grid-area: s; margin: 0 -8px; } .bd-sel { max-width: 150px; padding: 0 8px; gap: 4px; }
    .bd-find:not(:focus-within):not(:has(input:not(:placeholder-shown))) { & input { padding: 0; cursor: pointer; } & input::placeholder { color: transparent; } & > i { left: 50%; translate: -50% -50%; color: var(--b-ink); } }
    .bd-find:is(:focus-within, :has(input:not(:placeholder-shown))) { grid-area: 1 / 1 / 2 / 4; width: 100%; } .bd-top:has(.bd-find:focus-within, .bd-find input:not(:placeholder-shown)) :is(h2, .bd-n) { visibility: hidden; }
    .bd-foot { padding-inline: 14px; gap: 10px; grid-template-columns: 1fr auto; } .bd-cap { display: none; } .bd-turns { grid-column: 1; } .bd-bar { flex: 1; width: auto; } .bd-tab { flex: 1 1 auto; padding-inline: 4px; }
    .bd-pop, .bd-pop[data-k] { left: 0 !important; right: 0 !important; top: auto !important; bottom: 0; width: auto; max-height: 72%; border-radius: 18px 18px 0 0; padding-bottom: env(safe-area-inset-bottom); } .bd-pop h3 { display: block; } .bd-list { padding: 8px 12px 14px; } .bd-opt { font-size: 15px !important; min-height: 48px; } .bd-shade { background: rgb(14 12 20 / .42); } }
  @media (min-width: 640px) and (max-width: 819px) and (max-height: 500px) { .bd-top { grid-template: 'h n s f x' auto / auto 1fr minmax(0, auto) auto auto; } .bd-sels { margin: 0; } .bd-find:is(:focus-within, :has(input:not(:placeholder-shown))) { grid-area: 1 / 1 / 2 / 3; } }
  .bd.dark :is(.bd-pop, .bd-say) { box-shadow: inset 0 0 0 1px rgb(255 255 255 / .1), 0 28px 60px -20px rgb(4 6 16 / .9); }
  @media (max-width: 350px) { .bd-sel { padding: 0 7px; } .bd-tab { font-size: 12.5px !important; gap: 4px; } }
  @media (max-height: 480px) { .bd-top { padding-top: 6px; padding-bottom: 0; } .bd-foot { min-height: 40px; padding-bottom: 2px; } .bd-bar, .bd-foot .bd-ico { height: 38px; } .bd-foot .bd-ico { width: 38px; } }
  @media (prefers-reduced-motion: no-preference) {
    .bd-pop { animation: bd-pop .32s ${EASE}; } @keyframes bd-pop { from { opacity: 0; transform: translateY(-6px) scale(.97); } } .bd-shade { animation: bd-in .25s ease-out; } @keyframes bd-in { from { opacity: 0; } } .bd-say { animation: bd-in .3s ease-out; }
    .bd-stage[aria-busy="true"] .bd-sheen { animation: bd-sheen 2.4s ${EASE} .3s infinite; } @keyframes bd-sheen { 60%, to { transform: translateX(260%) skewX(-14deg); } } }
  @media (prefers-reduced-motion: no-preference) and (max-width: 819px) { @keyframes bd-pop { from { transform: translateY(100%); } } }
  @media (prefers-reduced-motion: reduce) { .bd, .bd *, .bd *::after { transition: none !important; } }`;
document.head.appendChild(css);

const TABS = [['', '전체'], ['bare', '생카드'], ['sleeve', '슬리브'], ['loader', '탑로더']], SORTS = [['new', '최근에 뽑은 순', '최근순'], ['grade', '등급 높은 순', '등급순'], ['pack', '팩 순', '팩순']], KIND = { game: '카드게임', pack: '팩', grade: '등급', sort: '정렬' };

export function openBinder({ load, games, packs, grades, gradeName, dark, onPeek, onShop, onClose }) {
  const el = document.createElement('div'), from = document.activeElement, back = document.querySelector('.wrap');
  el.className = `bd${dark ? ' dark' : ''}`; el.tabIndex = -1; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'bd-h');
  el.innerHTML = `<div class="bd-top"><h2 id="bd-h">내 카드</h2><p class="bd-n" role="status"></p>
      <div class="bd-find"><i class="ph ph-magnifying-glass" aria-hidden="true"></i><input type="search" aria-label="카드 이름 검색" placeholder="카드 이름" autocomplete="off" spellcheck="false" enterkeyhint="search"><button class="bd-wipe" type="button" aria-label="검색어 지우기" hidden><i class="ph-fill ph-x-circle" aria-hidden="true"></i></button></div>
      <div class="bd-sels">${Object.keys(KIND).map(k => `<button class="bd-sel" type="button" data-pop="${k}" aria-haspopup="dialog" aria-expanded="false" disabled><span>${k === 'sort' ? SORTS[0][2] : KIND[k]}</span><i class="ph-bold ph-caret-down" aria-hidden="true"></i></button>`).join('')}</div>
      <button class="bd-ico bd-x" type="button" aria-label="바인더 닫기"><i class="ph ph-x" aria-hidden="true"></i></button></div>
    <div class="bd-stage" aria-busy="true"><div class="bd-book">
      <div class="bd-tabs" role="group" aria-label="보호 상태">${TABS.map(([v, t]) => `<button class="bd-tab" type="button" data-tab="${v}" aria-pressed="${!v}">${t}<small></small></button>`).join('')}</div>
      <div class="bd-flap"><div class="bd-board"></div><div class="bd-edge l"></div><div class="bd-page l"></div><div class="bd-out"><img src="assets/logo-cardraw.png?v=20261205" alt="" width="640" height="219"><div class="bd-sheen"></div><div class="bd-band"></div></div></div>
      <div class="bd-board"></div><div class="bd-edge r"></div><div class="bd-page r"></div><div class="bd-cast r"></div><div class="bd-cast l"></div><div class="bd-spine"></div></div></div>
    <div class="bd-foot no"><p class="bd-cap" aria-hidden="true"></p><div class="bd-turns"><button class="bd-ico" type="button" data-go="-1" aria-label="이전 장"><i class="ph ph-caret-left" aria-hidden="true"></i></button>
      <div class="bd-bar"><input type="range" min="0" step="1" value="0" aria-label="쪽 이동"></div><button class="bd-ico" type="button" data-go="1" aria-label="다음 장"><i class="ph ph-caret-right" aria-hidden="true"></i></button></div><output></output></div>
    <div class="bd-shade" hidden></div>`;
  document.body.appendChild(el); if (back) back.inert = true;
  const q = s => el.querySelector(s), stage = q('.bd-stage'), book = q('.bd-book'), flap = q('.bd-flap'), R = q('.bd-page.r'), L = q('.bd-page.l'), foot = q('.bd-foot'), track = q('.bd-bar'), bar = q('.bd-bar input'), find = q('.bd-find input'), wipe = q('.bd-wipe'), count = q('.bd-n'), cap = q('.bd-cap'), shade = q('.bd-shade'), castR = q('.bd-cast.r'), castL = q('.bd-cast.l');
  let all = [], list = [], first = 0, G = { cols: 3, rows: 3, two: true, per: 18 }, gone = false, opened = false, turn = null, pop = null;
  const F = { game: '', pack: '', grade: '', fit: '', sort: 'new' };

  // ---------------------------------------------------------------- sizes: a pocket holds a toploader; as many pockets (up to 12 a page) as fill the screen
  function fit() {
    const W = stage.clientWidth, H = stage.clientHeight; if (!W || !H) return; const two = W >= 820 && W > H * 1.1 || W >= 640 && H < 330, small = W < 900, wide = W >= 1000 && two, rim = small ? 8 : 13, tab = 32;
    const side = wide ? 78 : small ? 8 : 28, pad = small ? 4 : 9, hole = small ? 18 : 30, room = (W - side * 2 - rim * (two ? 2 : 1)) / (two ? 2 : 1) - 10, tall = H - rim * 2 - tab - (small ? 14 : 24) - pad * 2;
    const at = ([c, r]) => Math.min(190, (room - pad - hole) / c / 1.26, tall / r / (88 / 63 * 1.19)), size = [[3, 3], [4, 3], [3, 4], [3, 2], [4, 2]].map(g => [g, at(g)]), ok = size.filter(s => s[1] >= 62);
    const [[cols, rows], c] = (ok.length ? ok : size).reduce((a, b) => (ok.length ? b[1] ** 2 * b[0][0] * b[0][1] > a[1] ** 2 * a[0][0] * a[0][1] * 1.04 : b[1] > a[1]) ? b : a);
    const cw = Math.max(40, Math.floor(c)), pw = Math.round(cw * 1.26 * cols + pad + hole), ph = Math.round(cw * 88 / 63 * 1.19 * rows + pad * 2);
    G = { cols, rows, two, per: cols * rows * (two ? 2 : 1), pw, ph, rim }; el.classList.toggle('wide', wide); const box = stage.getBoundingClientRect();
    for (const [k, v] of Object.entries({ pw, ph, cw, rim, pad, hole, tab })) book.style.setProperty('--' + k, v + 'px'); for (const [k, v] of Object.entries({ cols, rows, two: two ? 1 : 0 })) book.style.setProperty('--' + k, v);
    el.style.setProperty('--half', pw + rim + 'px'); el.style.setProperty('--cy', box.top + H / 2 + tab / 2 + 'px'); book.style.transform = `translateX(${opened ? openX() : -pw / 2}px)`;
  }
  const openX = () => G.two ? 0 : -(G.pw + G.rim) / 2 + 4;   // one page: that page in the middle, its spine at the left
  const pages = () => Math.max(1, Math.ceil(list.length / G.per)), pageAt = () => Math.floor(first / G.per);

  // ---------------------------------------------------------------- what is on a page
  const cell = i => { const g = list[i]; if (!g) return '<div class="bd-pocket"></div>'; const n = g.ids.length;
    const say = [g.name || '카드', gradeName(g.grade), g.fit === 'loader' ? '탑로더' : g.fit === 'sleeve' ? '슬리브' : '', `${n}장`, g.stand ? '쇼룸 거치대에 있음' : ''].filter(Boolean).join(', ');
    return `<div class="bd-pocket"><button class="bd-card" type="button" data-i="${i}"${g.fit ? ` data-fit="${g.fit}"` : ''}${n > 1 ? ` data-many="${Math.min(3, n)}"` : ''} aria-label="${esc(say)}, 자세히 보기"><span aria-hidden="true">${esc(g.name)}</span>${g.img ? `<img src="${esc(g.img)}" alt="" decoding="async" draggable="false" onerror="this.remove()">` : ''}<em class="bd-wear"></em>${g.stand ? '<i class="ph-fill ph-house-line" aria-hidden="true"></i>' : ''}${n > 1 ? `<b aria-hidden="true">${fmt(n)}</b>` : ''}</button></div>`; };
  const half = (p, side) => { const n = G.cols * G.rows, s = p * G.per + (side === 'r' && G.two ? n : 0); return Array.from({ length: n }, (_, k) => cell(s + k)).join(''); };
  const spread = p => ({ l: G.two ? half(p, 'l') : '', r: half(p, 'r') });
  function show() {
    const p = pageAt(), s = spread(p); first = p * G.per; R.innerHTML = s.r; L.innerHTML = s.l; cap.classList.remove('on'); paintFoot(p);
    for (const k of [p - 1, p + 1]) for (const g of list.slice(Math.max(0, k * G.per), Math.max(0, (k + 1) * G.per))) if (g.img) new Image().src = g.img;   // the next leaf is ready before it turns
  }
  const pageText = p => { const a = p * (G.two ? 2 : 1) + 1, z = Math.max(1, Math.ceil(list.length / (G.cols * G.rows))); return `${fmt(a)}${G.two && a < z ? `-${fmt(a + 1)}` : ''}<small> / ${fmt(z)}쪽</small>`; };
  function paintBar(p) { const n = pages(), w = track.clientWidth; let step = w / Math.max(1, n - 1); while (w && step < 5) step *= 2; while (step > 10) step /= 2; track.style.setProperty('--gap', step + 'px'); track.style.setProperty('--at', (n > 1 ? p / (n - 1) * w : 0).toFixed(1)); bar.setAttribute('aria-valuetext', `${p * (G.two ? 2 : 1) + 1}쪽`); q('output').innerHTML = pageText(p); }
  function paintFoot(p) {
    const n = pages(); foot.classList.toggle('no', !opened || n < 2); track.hidden = n < 3; bar.max = n - 1; bar.value = p; paintBar(p);
    q('[data-go="-1"]').disabled = p <= 0; q('[data-go="1"]').disabled = p >= n - 1;
    const thick = Math.min(10, 1 + n), k = n > 1 ? p / (n - 1) : 0.5; q('.bd-edge.r').style.setProperty('--e', (3 + thick * (1 - k)).toFixed(1)); q('.bd-edge.l').style.setProperty('--e', (3 + thick * k).toFixed(1));
  }

  // ---------------------------------------------------------------- turning a leaf. k: 0 lying where it was .. 1 turned over
  function flip(on, old, neu, to, commit) {                   // it always hangs from the spine over the right page: its front is that side, its back the left page
    const leaf = document.createElement('div'); leaf.className = 'bd-leaf'; leaf.inert = true;
    const face = (c, side, html) => `<div class="bd-face ${c}"><div class="bd-page ${side}${html ? '' : ' blank'}">${html}</div><div class="bd-glint"></div></div>`;
    leaf.innerHTML = face('', 'r', on ? old.r : neu.r) + face('bk', 'l', on ? neu.l : old.l);
    if (on) { R.innerHTML = neu.r; L.innerHTML = old.l; } else { R.innerHTML = old.r; L.innerHTML = neu.l; }
    book.insertBefore(leaf, q('.bd-spine')); cap.classList.remove('on'); el.classList.remove('ready'); turn = { to, on, leaf, k: 0, raf: 0, commit }; pose(0);
  }
  const lift = to => flip(to > pageAt(), spread(pageAt()), spread(to), to, () => { first = to * G.per; });
  function pose(k) {
    const t = turn; t.k = k; const a = t.on ? k : 1 - k, up = Math.sin(Math.PI * k); t.leaf.style.transform = `rotateY(${(-180 * a).toFixed(2)}deg)`; t.leaf.style.setProperty('--shade', (up * .5).toFixed(3)); t.leaf.style.setProperty('--k', a.toFixed(3));
    castR.style.opacity = (a < .5 ? up * .75 : up * .2).toFixed(3); castL.style.opacity = G.two ? (a > .5 ? up * .75 : 0).toFixed(3) : 0;
  }
  function land(done) {                                      // laid flat: plain pages again, sharp and clickable
    const t = turn; if (!t) return; cancelAnimationFrame(t.raf); turn = null; if (done) t.commit(); castR.style.opacity = castL.style.opacity = 0; const had = el.contains(document.activeElement) ? document.activeElement : null; show(); t.leaf.remove(); el.classList.add('ready'); if (had?.disabled) el.focus({ preventScroll: true });
  }
  function run(goal, ms) {
    const t = turn, k0 = t.k, t0 = performance.now(), T = Math.max(140, ms * Math.abs(goal - k0));
    const step = now => { if (turn !== t) return; const u = Math.min(1, Math.max(0, (now - t0) / T)), e = k0 > 0 ? 1 - (1 - u) ** 3 : u < 0.4 ? 3.75 * u ** 2.4 : 1 - (1 - .4157) * ((1 - u) / .6) ** 2.6; pose(k0 + (goal - k0) * Math.min(1, e)); if (u < 1) t.raf = requestAnimationFrame(step); else land(goal === 1); };
    t.goal = goal; t.raf = requestAnimationFrame(step);
  }
  function go(to) {
    if (!opened || gone) return; if (turn) land(turn.goal !== 0);   // pressed again while one is on its way: that one is down at once
    to = Math.max(0, Math.min(pages() - 1, to)); if (to === pageAt()) return;
    if (still.matches) { first = to * G.per; show(); return; } lift(to); run(1, 680);
  }
  const by = d => go((turn && turn.goal !== 0 ? turn.to : pageAt()) + d);

  let grab = null, slid = 0;
  stage.addEventListener('pointerdown', e => { if (!opened || e.button || !e.isPrimary || e.target.closest('.bd-tabs, .bd-say')) return; grab = { id: e.pointerId, x: e.clientX, y: e.clientY, on: false, log: [] }; });
  stage.addEventListener('pointermove', e => {
    if (!grab || e.pointerId !== grab.id) return; const dx = e.clientX - grab.x;
    if (!grab.on) { if (Math.abs(dx) < 9 || Math.abs(dx) < Math.abs(e.clientY - grab.y)) return; if (turn) land(true); const to = pageAt() + (dx < 0 ? 1 : -1); if (to < 0 || to >= pages()) { grab = null; return; }
      grab.on = true; grab.dir = dx < 0 ? -1 : 1; stage.setPointerCapture(e.pointerId); if (!still.matches) { lift(to); turn.drag = true; } else grab.to = to; }
    grab.log.push([e.timeStamp, e.clientX]); if (grab.log.length > 5) grab.log.shift(); if (turn?.drag) pose(Math.max(0.001, Math.min(1, dx * grab.dir / (G.pw * (G.two ? 1.7 : 0.95)))));
  });
  const drop = e => {
    if (!grab || e.pointerId !== grab.id) return; const g = grab; grab = null; if (!g.on) return; slid = performance.now();
    const a = g.log[0], b = g.log.at(-1), v = a && b[0] > a[0] ? (b[1] - a[1]) / (b[0] - a[0]) * g.dir : 0, ok = e.type === 'pointerup' && (v > 0.35 || (turn?.k ?? 1) > 0.42 && v > -0.35);
    if (still.matches) { if (e.type === 'pointerup') go(g.to); return; } if (turn?.drag) { turn.drag = false; run(ok ? 1 : 0, 520); }
  };
  for (const t of ['pointerup', 'pointercancel']) stage.addEventListener(t, drop);
  stage.addEventListener('click', e => { const b = e.target.closest('.bd-card'); if (!b || turn || performance.now() - slid < 80) return; onPeek(list, +b.dataset.i); });
  let wheel = 0; stage.addEventListener('wheel', e => { if (e.ctrlKey) return; e.preventDefault(); const d = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX, now = performance.now(); if (Math.abs(d) < 8 || now - wheel < 360) return; wheel = now; by(d > 0 ? 1 : -1); }, { passive: false });
  foot.addEventListener('click', e => { const b = e.target.closest('[data-go]'); if (b) by(+b.dataset.go); });
  bar.addEventListener('input', () => { track.classList.add('held'); paintBar(+bar.value); }); bar.addEventListener('change', () => { track.classList.remove('held'); go(+bar.value); });
  const tell = e => { const b = e.target.closest?.('.bd-card'), g = b && !turn && list[+b.dataset.i]; cap.classList.toggle('on', !!g); if (g) cap.innerHTML = `<b>${esc(g.name)}</b><span>${esc(gradeName(g.grade))}</span>${esc(packs.get(g.set)?.name || '')}`; };
  stage.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') tell(e); }); stage.addEventListener('pointerleave', tell); stage.addEventListener('focusin', tell);

  // ---------------------------------------------------------------- finding
  const word = () => find.value.trim().toLowerCase();
  const fits = (g, but) => (!word() || g.name.toLowerCase().includes(word())) && (but === 'game' || !F.game || g.game === F.game) && (but === 'pack' || but === 'game' || !F.pack || g.set === F.pack) && (but === 'grade' || but === 'game' || !F.grade || g.grade === F.grade) && (but === 'fit' || !F.fit || (g.fit || 'bare') === F.fit);
  const sum = l => l.reduce((s, g) => s + g.ids.length, 0), day = id => packs.get(id)?.date || '';
  function sift() {
    if (turn) land(turn.goal !== 0); const rank = new Map(grades.map((g, i) => [g, i])), gr = g => rank.get(g.grade) ?? 99; list = all.filter(g => fits(g));
    const pack = (a, b) => day(b.set).localeCompare(day(a.set)) || a.set.localeCompare(b.set) || a.n - b.n, wear = (a, b) => (a.fit || '').length - (b.fit || '').length;
    list.sort(F.sort === 'grade' ? (a, b) => gr(a) - gr(b) || pack(a, b) || wear(a, b) : F.sort === 'pack' ? (a, b) => pack(a, b) || wear(a, b) : (a, b) => b.at.localeCompare(a.at) || gr(a) - gr(b) || pack(a, b) || wear(a, b));
    first = 0; const on = word() || F.game || F.pack || F.grade || F.fit; wipe.hidden = !find.value;
    count.innerHTML = on ? `<b>${fmt(sum(list))}</b>장 찾음` : `<b>${fmt(sum(list))}</b>장<span><b>${fmt(new Set(list.map(g => g.set + ':' + g.n)).size)}</b>종</span>`;
    const near = all.filter(g => fits(g, 'fit')); for (const b of el.querySelectorAll('.bd-tab')) { const v = b.dataset.tab; b.setAttribute('aria-pressed', String(v === F.fit)); b.lastChild.textContent = fmt(sum(v ? near.filter(g => (g.fit || 'bare') === v) : near)); }
    for (const b of el.querySelectorAll('.bd-sel')) { const k = b.dataset.pop, v = F[k]; b.disabled = !all.length; b.classList.toggle('set', k !== 'sort' && !!v); b.firstChild.textContent = k === 'sort' ? SORTS.find(s => s[0] === v)[2] : !v ? KIND[k] : k === 'game' ? games.get(v) || v : k === 'pack' ? packs.get(v)?.name || v : gradeName(v); }
    if (opened) say(!all.length ? ['아직 모은 카드가 없어요.', '팩 사러 가기', () => close(false, onShop)] : !list.length ? ['찾는 카드가 없어요.', '조건 지우기', clear] : null);
  }
  function pick(k, v) {                                      // another game (it clears the pack and the grade, which are its own), tab, pack, grade or order: the binder is turned to it
    if (F[k] === v) return; if (turn) land(turn.goal !== 0); const at = x => TABS.findIndex(t => t[0] === x), on = k !== 'fit' || at(v) > at(F.fit), old = spread(pageAt());
    F[k] = v; if (k === 'game') F.pack = F.grade = ''; sift(); if (!opened) return; if (still.matches) show(); else { flip(on, old, spread(0), 0, () => { first = 0; }); run(1, 620); }
  }
  function clear() { find.value = ''; F.game = F.pack = F.grade = F.fit = ''; sift(); show(); el.focus({ preventScroll: true }); }
  function say(m, y = 0) { q('.bd-say')?.remove(); if (!m) return; const d = document.createElement('div'); d.className = 'bd-say'; d.setAttribute('role', 'status'); d.style.setProperty('--sy', y + 'px'); d.innerHTML = `<p>${m[0]}</p><button type="button">${m[1]}</button>`; d.lastChild.addEventListener('click', m[2]); stage.append(d); }
  find.addEventListener('input', () => { if (opened) { sift(); show(); } }); wipe.addEventListener('click', () => { find.value = ''; if (opened) { sift(); show(); } find.focus(); });
  q('.bd-tabs').addEventListener('click', e => { const b = e.target.closest('.bd-tab'); if (b && performance.now() - slid > 80) pick('fit', b.dataset.tab); });

  function openPop(btn) {
    const k = btn.dataset.pop, near = all.filter(g => fits(g, k)), n = new Map(); shutPop(); if (k !== 'sort') for (const g of near) { const v = k === 'game' ? g.game : k === 'pack' ? g.set : g.grade; n.set(v, (n.get(v) || 0) + g.ids.length); } if (F[k] && k !== 'sort' && !n.has(F[k])) n.set(F[k], 0);
    const opt = (v, inner) => `<button class="bd-opt" type="button" data-v="${esc(v)}" aria-pressed="${F[k] === v}">${inner}</button>`, every = t => opt('', `${t}<em>${fmt(sum(near))}장</em>`);
    const d = pop = document.createElement('div'); d.className = 'bd-pop'; d.dataset.k = k; d.btn = btn; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', KIND[k]);
    d.innerHTML = `<h3>${KIND[k]}</h3><div class="bd-list">${k === 'sort' ? SORTS.map(([v, t]) => opt(v, `${t}${F.sort === v ? '<i class="ph-bold ph-check" aria-hidden="true"></i>' : ''}`)).join('')
      : k === 'game' ? every('모든 카드게임') + [...games.keys()].filter(v => n.has(v)).map(v => opt(v, `${esc(games.get(v))}<em>${fmt(n.get(v))}장</em>`)).join('')
      : k === 'pack' ? every('모든 팩') + `<div>${[...n.keys()].sort((a, b) => day(b).localeCompare(day(a))).map(v => opt(v, `<span class="bd-name">${esc(packs.get(v)?.name || v)}</span><em>${fmt(n.get(v))}장</em>`)).join('')}</div>`
      : every('모든 등급') + `<div>${grades.filter(g => n.has(g)).map(v => opt(v, `${esc(gradeName(v))}<em>${fmt(n.get(v))}장</em>`)).join('')}</div>`}</div>`;
    const r = btn.getBoundingClientRect(); d.style.top = r.bottom + 8 + 'px'; d.style.right = Math.max(12, Math.min(innerWidth - r.right, innerWidth - 340)) + 'px'; btn.setAttribute('aria-expanded', 'true'); shade.hidden = false; el.append(d);
    d.addEventListener('click', e => { const b = e.target.closest('.bd-opt'); if (b) { shutPop(true); pick(k, b.dataset.v); } }); (d.querySelector('[aria-pressed="true"]') || d.querySelector('.bd-opt')).focus({ preventScroll: false });
  }
  function shutPop(focus) { if (!pop) return; const p = pop; pop = null; p.remove(); shade.hidden = true; p.btn.setAttribute('aria-expanded', 'false'); if (focus) p.btn.focus({ preventScroll: true }); }
  q('.bd-sels').addEventListener('click', e => { const b = e.target.closest('.bd-sel'); if (b) openPop(b); }); shade.addEventListener('click', () => shutPop(true));

  // ---------------------------------------------------------------- coming, opening, going
  const band = q('.bd-band'), OVER = 'cubic-bezier(.45, .05, .2, 1)';
  async function fill() {
    say(null); stage.setAttribute('aria-busy', 'true'); let rows; const up = sleep(620);
    try { rows = await load(); } catch (err) { console.warn('binder', err); await up; if (!gone) { stage.setAttribute('aria-busy', 'false'); say(['카드를 불러오지 못했어요.', '다시 불러오기', () => { el.focus({ preventScroll: true }); fill(); }], G.ph * .24); } return; }
    await up; if (gone) return; const m = new Map();
    for (const r of rows) { const k = `${r.set}:${r.n}:${r.fit || ''}`; let g = m.get(k); if (!g) m.set(k, g = { ...r, fit: r.fit || null, name: r.name || '', at: r.at || '', grade: r.grade || '', ids: [], stand: false }); g.ids.push(r.id); if ((r.at || '') > g.at) g.at = r.at; g.stand ||= r.stand; }
    all = [...m.values()]; stage.setAttribute('aria-busy', 'false'); fit(); sift(); show();
    if (!still.matches) await band.animate([{ transform: 'none' }, { transform: 'translateX(-5px)', offset: .3 }, { transform: 'translateX(420%)', opacity: 1, offset: .9 }, { transform: 'translateX(480%)', opacity: 0 }], { duration: 300, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => {}); if (gone) return;
    const o = { duration: still.matches ? 1 : 980, easing: OVER, fill: 'both' };   // the cover goes over on the spine as the binder makes room for it
    const a = flap.animate([{ transform: 'rotateY(180deg)' }, { transform: 'rotateY(0deg)' }], o), b = book.animate([{ transform: `translateX(${-G.pw / 2}px)` }, { transform: `translateX(${openX()}px)` }], o);
    await Promise.all([a.finished, b.finished]).catch(() => {}); if (gone) return;
    opened = true; el.classList.add('open'); flap.style.transform = 'none'; a.cancel(); b.cancel(); fit(); sift(); show(); setTimeout(() => { if (!turn) el.classList.add('ready'); }, still.matches ? 0 : 600);
  }
  const ro = new ResizeObserver(() => { const was = [G.per, G.pw, G.two].join(); shutPop(); if (turn) land(turn.goal !== 0); const keep = first; fit(); if (opened) { first = keep; if (was !== [G.per, G.pw, G.two].join()) show(); else paintBar(pageAt()); } }); ro.observe(stage);
  function onKey(e) {                                        // the place behind hears nothing; the big view of a card has its own keys
    if (document.querySelector('.cp:not([hidden])')) return; e.stopImmediatePropagation(); if (gone) return;
    if (e.key === 'Escape') { e.preventDefault(); if (pop) shutPop(true); else if (e.target === find && find.value) { find.value = ''; if (opened) { sift(); show(); } } else close(); return; }
    if (e.key === 'Tab') { const f = [...(pop || el).querySelectorAll('button, input')].filter(x => !x.disabled && !x.closest('[inert]') && x.getClientRects().length && getComputedStyle(x).visibility !== 'hidden'), i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1 || i < 0) { e.preventDefault(); f.at(e.shiftKey ? -1 : 0)?.focus(); } return; }
    if (pop) { const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const f = [...pop.querySelectorAll('.bd-opt')], i = f.indexOf(document.activeElement); f[Math.max(0, Math.min(f.length - 1, i + d))].focus(); } return; }
    if (e.target.closest?.('input') || e.ctrlKey || e.metaKey || e.altKey) return;
    const d = { ArrowRight: 1, PageDown: 1, ArrowLeft: -1, PageUp: -1 }[e.key]; if (d) { e.preventDefault(); by(d); } else if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); go(e.key === 'Home' ? 0 : pages() - 1); }
  }
  const hush = e => e.stopPropagation();                    // the big view listens on the document: past it, the page's own keys on the window hear nothing
  addEventListener('keydown', onKey, true); document.addEventListener('keydown', hush);
  async function close(now, then) {                          // the cover comes back over, the binder goes down again
    if (gone) return; shutPop(); if (turn) land(turn.goal !== 0); gone = true; ro.disconnect(); el.style.pointerEvents = 'none';
    const done = () => { if (!el.classList.contains('on')) return; removeEventListener('keydown', onKey, true); document.removeEventListener('keydown', hush); el.classList.remove('on'); if (back) back.inert = false; dispatchEvent(new Event('rest3d')); from?.focus?.({ preventScroll: true }); onClose?.(); then?.(); };
    if (now === true) { done(); el.remove(); return; }
    if (!still.matches && el.classList.contains('open')) {
      el.classList.remove('open', 'ready'); foot.classList.add('no'); cap.classList.remove('on'); q('.bd-say')?.remove(); band.getAnimations().forEach(a => a.cancel()); band.style.opacity = 0; const o = { duration: 460, easing: OVER, fill: 'both' };
      flap.animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(180deg)' }], o); await book.animate([{ transform: `translateX(${openX()}px)` }, { transform: `translateX(${-G.pw / 2}px)` }], o).finished.catch(() => {});
    }
    if (!still.matches) book.animate([{ transform: `translateX(${-G.pw / 2}px)` }, { transform: `translate(${-G.pw / 2}px, 16vh) rotateX(14deg)` }], { duration: 300, easing: 'ease-in', fill: 'both' });
    done(); setTimeout(() => el.remove(), still.matches ? 0 : 300);
  }
  q('.bd-x').addEventListener('click', () => close());
  fit(); flap.style.transform = 'rotateY(180deg)';
  if (!still.matches) book.animate([{ transform: `translate(${-G.pw / 2}px, 46vh) rotateX(28deg) rotateZ(-6deg)` }, { transform: `translateX(${-G.pw / 2}px)` }], { duration: 720, easing: EASE });
  el.offsetWidth; el.classList.add('on'); el.focus({ preventScroll: true }); fill();
  return { close };
}
