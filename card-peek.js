// Card detail ("peek") as a drop-in: window.CardPeek.open(cards, index). Builds its own DOM the first time; looks like
// the dex's and the wishlist's detail view (card-peek.css), with the dex's foil, halos and the Mario mushroom
// (card-fx.js). Cards are wishlist entries: { name, game, set, code, image, setName, setDate, gradeLabel, gradeNote,
// cat, rarity, illus, src, fit }. fit: null | "sleeve" | "loader", what the player's own copy wears (the binder); it is
// drawn round the card, whose size stays the same, and is never saved to the wishlist. The heart adds or removes the card from the wishlist (localStorage "cardraw.wishlist").
(() => {
  const WISH = 'cardraw.wishlist';
  const GRADE_IDS = ['RGB', 'FUR', 'MUR', 'BWR', 'HR', 'UR', 'SAR', 'MA', 'CSR', 'SR', 'AR', 'CHR', 'SSR', 'S', 'RRR', 'RR', 'K', 'ACE', 'R', 'U', 'C'];
  const GAME_NAMES = { pokemon: '포켓몬 카드 게임', 'pokemon-en': '포켓몬 카드 게임 영문판', onepiece: '원피스 카드 게임', digimon: '디지몬 카드 게임', ws: '바이스 슈발츠', nibel: '니벨 아레나', unionarena: '유니온 아레나', wuwa: '명조 배틀', naruto: '나루토 카드 게임', riftbound: '리프트 바운드' };
  const esc = s => String(s ?? '').replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const gameOf = c => GAME_NAMES[c.game] || c.game || '';
  const same = (a, b) => a.code === b.code && gameOf(a) === gameOf(b) && (a.set || '') === (b.set || '');
  const readWish = () => { try { const l = JSON.parse(localStorage.getItem(WISH) || '[]'); return Array.isArray(l) ? l : []; } catch (_) { return []; } };
  const writeWish = l => { try { localStorage.setItem(WISH, JSON.stringify(l)); } catch (_) {} dispatchEvent(new CustomEvent('cardraw:wishlist')); };
  const gradeId = c => [c.cat, c.rarity, c.gradeLabel].find(g => g && GRADE_IDS.includes(g)) || '';
  const fmtDate = d => (d || '').replace(/-/g, '.');

  let el, card, list = [], at = -1, back = null, busy = false, foilX = 0, foilY = 0, foilRaf = 0;
  function build() {
    el = document.createElement('div');
    el.className = 'cp'; el.hidden = true;
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-labelledby', 'cp-name');
    el.innerHTML = `
      <button class="cp-close" type="button" data-close aria-label="닫기"><i class="ph ph-x" aria-hidden="true"></i></button>
      <div class="peek-stage">
        <figure class="peek-card"></figure>
        <div class="peek-info">
          <p class="peek-grade"></p>
          <h2 class="cp-name" id="cp-name"></h2>
          <dl class="peek-specs"></dl>
          <div class="peek-act"><button class="cp-wish" type="button" aria-pressed="false" title="위시리스트"><i class="ph ph-heart h-off" aria-hidden="true"></i><i class="ph-fill ph-heart h-on" aria-hidden="true"></i></button></div>
          <div class="peek-nav">
            <button class="cp-prev" type="button" aria-label="이전 카드"><i class="ph ph-arrow-left" aria-hidden="true"></i></button>
            <span class="peek-pos" aria-live="polite"></span>
            <button class="cp-next" type="button" aria-label="다음 카드"><i class="ph ph-arrow-right" aria-hidden="true"></i></button>
          </div>
        </div>
      </div>`;
    document.body.appendChild(el);
    card = el.querySelector('.peek-card');
    if (window.CardFx && CardFx.bindToss) CardFx.bindToss(card);
    el.addEventListener('click', e => {
      if (e.target.closest('[data-close]') || e.target === el || e.target.classList.contains('peek-stage')) close();
      else if (e.target.closest('.cp-prev')) step(-1);
      else if (e.target.closest('.cp-next')) step(1);
      else if (e.target.closest('.cp-wish')) {
        const c = list[at], l = readWish(), i = l.findIndex(w => same(w, c));
        if (i >= 0) l.splice(i, 1); else { const { fit, ...w } = c; l.push(w); }
        writeWish(l); paintWish(c);
      }
    });
    document.addEventListener('keydown', e => {
      if (el.hidden) return;
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); step(-1); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); step(1); }
      else if (e.key === 'Tab') {
        const f = [...el.querySelectorAll('button:not([disabled])')], i = f.indexOf(document.activeElement);
        if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
      }
    });
    // the dex's foil drive: tilt moves the film and fleck patch, the glare follows, the corner star fires
    if (!reduce() && matchMedia('(hover: hover)').matches) {
      el.addEventListener('pointermove', e => {
        const r = card.getBoundingClientRect();
        setFoil(Math.max(-1, Math.min(1, (e.clientX - (r.left + r.width / 2)) / (r.width * 0.9))),
                Math.max(-1, Math.min(1, (e.clientY - (r.top + r.height / 2)) / (r.height * 0.9))));
      });
      el.addEventListener('pointerleave', () => setFoil(0, 0));
    }
  }
  function setFoil(x, y) {
    foilX = x; foilY = y;
    const st = card.style;
    st.setProperty('--ry', (x * 12).toFixed(2) + 'deg');
    st.setProperty('--rx', (-y * 9).toFixed(2) + 'deg');
    st.setProperty('--lx', (50 + x * 45).toFixed(1) + '%');
    st.setProperty('--ly', (50 + y * 45).toFixed(1) + '%');
    st.setProperty('--tilt', Math.min(1, Math.hypot(x, y)).toFixed(3));
  }
  function glintTick(now) {
    foilRaf = el.hidden ? 0 : requestAnimationFrame(glintTick);
    const lx = 50 + foilX * 45, ly = 50 + foilY * 45, d = Math.hypot(lx - 94, ly - 6) / 100;
    const align = Math.exp(-(d * d) / 0.045), twinkle = 0.7 + 0.3 * Math.sin(now / 1000 * 6);
    const ph = (now % 5200) / 500, idle = ph < 1 ? Math.pow(Math.sin(Math.PI * ph), 2) * 0.55 : 0;
    card.style.setProperty('--glint', Math.min(1, Math.max(align * twinkle, idle)).toFixed(3));
  }
  // the name stays on one line: step the size down until it fits (never below 22px); only past that may it wrap
  function fitName(n) {
    n.style.fontSize = ''; n.style.whiteSpace = 'nowrap';
    if (!n.clientWidth) { requestAnimationFrame(() => n.clientWidth && fitName(n)); return; }
    let fs = parseFloat(getComputedStyle(n).fontSize);
    while (n.scrollWidth > n.clientWidth + 1 && fs > 22) { fs -= 2; n.style.fontSize = fs + 'px'; }
    if (n.scrollWidth > n.clientWidth + 1) n.style.whiteSpace = '';
  }
  function paintWish(c) {
    const on = readWish().some(w => same(w, c)), b = el.querySelector('.cp-wish');
    b.setAttribute('aria-pressed', on);
    b.setAttribute('aria-label', on ? '위시리스트에서 빼기' : '위시리스트에 담기');
  }
  function fill(i) {
    const c = list[i]; if (!c) return;
    at = i;
    const g = gradeId(c), rgb = g === 'RGB', FX = window.CardFx;
    const aura = !rgb && FX ? FX.auraHTML({ grade: g, set: c.set || '', code: c.code }) : '';
    if (c.fit) card.dataset.fit = c.fit; else delete card.dataset.fit;
    const wear = c.fit ? `<i class="cp-wear cp-film"></i>${c.fit === 'loader' ? '<i class="cp-wear cp-hard"></i>' : ''}` : '', worn = c.fit === 'loader' ? ', 탑로더에 넣음' : c.fit ? ', 슬리브에 넣음' : '';   // a toploader always has the sleeve in it
    card.innerHTML = `${aura}<div class="dcard${c.image ? ' has-img' : ''}">${c.image ? `<img src="${esc(c.image)}" alt="${esc(c.name)} 카드${worn}" decoding="async">` : `<span class="blank">${esc(c.name)}</span>`}${!rgb && FX ? FX.FOIL_HTML : ''}${wear}</div>`;
    if (FX) {
      card.querySelectorAll('.bwr-glow').forEach(FX.startSparks);
      FX.shroomFor(el, card.querySelector('.dcard'), c.name, el.hidden ? 820 : 280);
      FX.orbsFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 520 : 280);   // 30th CELEBRATION Futuristic Rare orbs
      FX.muralFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 420 : 200);   // Ancient Mew carved wall
      FX.sunFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 360 : 160);   // Arceus V sunlight
      FX.pawFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 420 : 200);   // Kuma's paw
      FX.nouvFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 760 : 280);   // Boa Hancock's frame
      FX.filmFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // Sanji & Pudding: the memory film
      FX.snowFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // Rosinante & Law: the blizzard
      FX.cryFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // Laboon: the calf's call
      FX.panelFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // Red Hair Pirates: the DON!! panel
      FX.bigtopFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // Cross Guild: the big top
      FX.giantFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // Gomu Gomu no Gigant: the rubber sky
      FX.yamiFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // My era begins: the dark and the cracked pane
      FX.drumFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // Drum Kingdom: the mountain in bloom, pink snow
      FX.ouryuFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // Alphamon Ouryuken: the two streaks and the green circle
      FX.olympFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // Jupitermon Wrath Mode: the temple on Olympus
      FX.digiFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // Burst modes (Rosemon, ShineGreymon): the words, then the digisoul
      FX.belleFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // Beelstarmon: shots round the card, then ink thrown out behind it
      FX.aegisFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // Aegiomon: the fists meet, glass flies and winds back into a barrier
      FX.inoriFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // Misono Inori: a light in the hands, crystals growing round the card
      FX.adamasFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // Yuki Dan & Yuki Kanan: meshing gears, a green and a red circuit that meet above the card
      FX.hudieFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // Hudiemon: a blue butterfly leaves the hand and draws a great pair of wings in gold round the card
      FX.mastiFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // Mastemon: white and black feathers wind round the card and the gold halo of the print opens behind it
      FX.kyokoFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // Kuremi Kyoko: the pink lenses slide out, search round the card and show Alphamon in gold line
      FX.omegaFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // Omegamon: flame and ice climb the sides, meet above the card, and the red-lined cape opens behind it
      FX.memoryFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // Taichi: the gold-ruled scenes of the print go on past the card, one box after another
      FX.brushFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // seven signed prints: the gold signature of the card is written large behind it, stroke by stroke
      FX.runeFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // Omegamon X BT20-102 P2: the Digimoji of the blade come up softly beside it from top to bottom
      FX.plumeFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // Alphamon: Ouryuken ACE BT20-060 P2: golden feathers of the print rock down from the sky
      FX.zeedFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // ZeedMillenniummon BT19-101 P2: the green ribbons of text of the print wind round the card, in front and behind
      FX.gehenFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // Lucemon: Satan Mode BT18-101 P2: the black and violet sphere of the print comes up behind the card, its whirls winding inwards
      FX.susaFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // Susanoomon ACE BT18-102 P2: the gold halo of the print is built behind the head of the card, ring first, then blade by blade
      FX.gallantFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // Gallantmon: Crimson Mode EX2-073 P3: the eight gold wings of the print open behind the card, a soft crimson light where they meet
      FX.bondFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // BT17-102 P3: the first meeting in warm silhouettes behind the card
      FX.jogressFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // BT16-025 P1 Paildramon: two beams meet, a red ring of Digimoji comes down and leaves the card, its name flies out behind it
      FX.bitsFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // BT15-102 P2 Apocalymon: the printed grid goes on past the card, with binary written on it
      FX.sealFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // BT6-111 P2 Alphamon: the dark of the print scurries in from the edges, then his gold seal is engraved behind the card
      FX.omniFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // BT1-084 P2 Omegamon: the crest of Courage and Friendship is cut behind the card, white and grey halos
      FX.crumbFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // BT5-112 P1 Omegamon Zwart DEFEAT: the print's dark squares come loose from the card, float up and crumble
      FX.dialFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // EX13-076 P2 Imperialdramon: Paladin Mode: the printed plate goes on past the card as a gold dial with Digimoji
      FX.mercyFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // EX13-077 P2 Omegamon: Merciful Mode: the printed sky-blue emblem stands large behind the card, in light
      FX.royalFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // EX13-060, -020, -015, -016 P3: the other three knights of the same illustration slowly spread from the card
      FX.susanoFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // EX12-076 P2 Susanoomon: the printed gold flames go on past the card and grow into a pair of wings
      FX.medusaFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // EX11-012 P2 Medusamon: the manga page of the print goes on behind the card, then sets into stone under the gaze
      FX.ryuguFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // EX11-018 P2 Ryugumon: the manga page of the print goes on behind the card, then clear water comes up through its panels
      FX.pyraFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // EX11-044 P2 Pyramidimon: the manga page of the print goes on behind the card, then gold sand runs out of its gutters and gives it colour
      FX.necroFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // EX11-051 P2 Necromon: the manga page of the print goes on behind the card, then blue ghost fire lights its candles and colours what it reaches
      FX.terraFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // EX10-010 P2 BlackWarGreymon ACE: dust and gold drawn into a pale gold sphere where the BT1-084 P2 crest stands
      FX.mugenFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // EX9-073 P2 Mugendramon: green data boxes and binary stood up at random round the card
      FX.prismFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // EX9-021 P1 Omegamon Alter-S: prism light strokes and data squares behind the card
      FX.dukeFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // EX8-073 P2 Dukemon X-Antibody: the shield drawn in teal line behind the card, turning
      FX.fumeFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // EX7-073 P2 Beelstarmon X-Antibody: lilac gun smoke rising behind the card
      FX.maouFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // EX6-073 P2 Ogdomon: the seven Demon Lords' crests turning as a halo over the card
      FX.wingFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // EX6-074 P1 Mikagura Mirei: black feathers down the left of the card, white down the right
      FX.hojuFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // EX5-074 P1 Huanglongmon: the four holy beasts' orbs round the card
      FX.giltFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // AD1-025 P2 Omegamon, AD1-024 P2 Imperialdramon Fighter Mode: the print's rings go on behind the card
      FX.wargameFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // AD1-025 Omegamon: born out of the egg, as in Our War Game
      FX.miraFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // BT8-038 P1 Magnamon: the Crest of Miracles rises white in a gold halo above the card, the flashes of the print twinkle; BT8-039 P1 Rapidmon: the Crest of Destiny, gold flakes blow off the card
      FX.ryuFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 620 : 280);   // BT9-111 P1 Alphamon: Ouryuken: one stream of golden light goes round the card and runs up the hilt into the sword of the print
      FX.starsFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 420 : 200);   // Poncho Pikachu stars
      FX.stampFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 360 : 160);   // Pokémon stamp box
      FX.munchFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 360 : 160);   // Munch 「절규」
      FX.vgFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 480 : 260);   // Van Gogh Pikachu
      FX.quotesFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 420 : 200);   // Nico Robin quotes
      FX.gunkoFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 380 : 180);   // Gunko magic circle
      FX.skyFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 360 : 160);   // Luffy's clouds
      FX.weddingFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 320 : 140);   // Wedding Nami veil
      FX.bellFor?.(el, card.querySelector('.dcard'), c.code, c.set, 500);   // the golden bell's stroke
      FX.wantedFor?.(el, card.querySelector('.dcard'), c.code, c.set, el.hidden ? 760 : 300);   // wanted posters: the bounty
    }
    const label = c.gradeLabel || c.cat || c.rarity || '', note = c.gradeNote || '';
    const gEl = el.querySelector('.peek-grade');
    gEl.innerHTML = label ? `<b>${esc(label)}</b>${note ? `<span>${esc(note)}</span>` : ''}` : '';
    gEl.hidden = !label;
    const n = el.querySelector('.cp-name'); n.textContent = c.name; fitName(n);
    // a card not on sale yet (Naruto): where and when it was shown, in place of its pack and release date
    const rows = (c.revealed
      ? [['카드 번호', c.code], ['출처', c.src || ''], ['공개일', fmtDate(c.revealed)], ['게임', gameOf(c)]]
      : [['카드 번호', c.code], ['확장팩', c.setLabel || (c.set === 'promo' && c.cat) || c.setName || ''], ['출처', c.src || ''], ['발매일', fmtDate(c.setDate)], ['게임', gameOf(c)], ['일러스트', c.illus || '']]
    ).filter(r => r[1]);
    el.querySelector('.peek-specs').innerHTML = rows.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('');
    paintWish(c);
    el.querySelector('.peek-pos').textContent = `${i + 1} / ${list.length}`;
    el.querySelector('.cp-prev').disabled = i <= 0;
    el.querySelector('.cp-next').disabled = i >= list.length - 1;
  }
  function open(cards, index) {
    if (!el) build();
    list = cards.slice(); back = document.activeElement;
    fill(index);
    // touch: the card leans with the phone (CardFx.gyro), from the tap that opens the detail until it closes
    window.CardFx?.gyro?.ask(); window.CardFx?.gyro?.start(setFoil);
    el.hidden = false;
    document.documentElement.classList.add('cp-lock');
    void el.offsetWidth;
    el.classList.add('is-open');
    el.querySelector('.cp-close').focus({ preventScroll: true });
    if (!reduce() && !foilRaf) foilRaf = requestAnimationFrame(glintTick);
  }
  function close() {
    if (!el || el.hidden) return;
    window.CardFx?.shroomStop(); window.CardFx?.orbsStop?.(); window.CardFx?.muralStop?.(); window.CardFx?.sunStop?.(); window.CardFx?.pawStop?.(); window.CardFx?.nouvStop?.(); window.CardFx?.filmStop?.(); window.CardFx?.snowStop?.(); window.CardFx?.cryStop?.(); window.CardFx?.panelStop?.(); window.CardFx?.bigtopStop?.(); window.CardFx?.giantStop?.(); window.CardFx?.yamiStop?.(); window.CardFx?.drumStop?.(); window.CardFx?.ouryuStop?.(); window.CardFx?.olympStop?.(); window.CardFx?.digiStop?.(); window.CardFx?.belleStop?.(); window.CardFx?.aegisStop?.(); window.CardFx?.inoriStop?.(); window.CardFx?.adamasStop?.(); window.CardFx?.hudieStop?.(); window.CardFx?.mastiStop?.(); window.CardFx?.kyokoStop?.(); window.CardFx?.omegaStop?.(); window.CardFx?.memoryStop?.(); window.CardFx?.brushStop?.(); window.CardFx?.runeStop?.(); window.CardFx?.plumeStop?.(); window.CardFx?.zeedStop?.(); window.CardFx?.gehenStop?.(); window.CardFx?.susaStop?.(); window.CardFx?.gallantStop?.(); window.CardFx?.bondStop?.(); window.CardFx?.jogressStop?.(); window.CardFx?.bitsStop?.(); window.CardFx?.sealStop?.(); window.CardFx?.omniStop?.(); window.CardFx?.crumbStop?.(); window.CardFx?.dialStop?.(); window.CardFx?.mercyStop?.(); window.CardFx?.royalStop?.(); window.CardFx?.susanoStop?.(); window.CardFx?.medusaStop?.(); window.CardFx?.ryuguStop?.(); window.CardFx?.pyraStop?.(); window.CardFx?.necroStop?.(); window.CardFx?.terraStop?.(); window.CardFx?.mugenStop?.(); window.CardFx?.prismStop?.(); window.CardFx?.dukeStop?.(); window.CardFx?.fumeStop?.(); window.CardFx?.maouStop?.(); window.CardFx?.wingStop?.(); window.CardFx?.hojuStop?.(); window.CardFx?.giltStop?.(); window.CardFx?.wargameStop?.(); window.CardFx?.miraStop?.(); window.CardFx?.ryuStop?.(); window.CardFx?.starsStop?.(); window.CardFx?.stampStop?.(); window.CardFx?.munchStop?.(); window.CardFx?.vgStop?.(); window.CardFx?.quotesStop?.(); window.CardFx?.gunkoStop?.(); window.CardFx?.skyStop?.(); window.CardFx?.weddingStop?.(); window.CardFx?.bellStop?.(); window.CardFx?.wantedStop?.();
    window.CardFx?.gyro?.stop();
    el.classList.remove('is-open');
    document.documentElement.classList.remove('cp-lock');
    const done = () => { if (!el.classList.contains('is-open')) { el.hidden = true; setFoil(0, 0); } };
    if (reduce()) done(); else setTimeout(done, 420);
    back?.focus({ preventScroll: true });
  }
  async function step(d) {
    if (busy || !list[at + d]) return;
    busy = true;
    el.classList.add('is-swapping');
    if (!reduce()) await sleep(170);
    fill(at + d); setFoil(0, 0);
    el.classList.remove('is-swapping');
    busy = false;
  }
  window.CardPeek = { open, close };
})();
