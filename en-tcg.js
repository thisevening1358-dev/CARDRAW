/* English (EN) dex: card lists load from the TCGdex API (https://tcgdex.dev) when the EN tab asks for a set.
   Korean and Japanese dex data stay local in index.html; only this tab goes to the network.

   EN_CONFIG is the one place to edit:
   - sets: the expansions shown on the EN rail, newest first. id is the site's own id (the rail logo is
     assets/sets/pokemon-en/<id>.png); tcgdex is the TCGdex set id (https://api.tcgdex.net/v2/en/sets lists them);
     code is the printed set code; name is the Korean title the dex shows, en the English one; series 'sv' puts a set under the Scarlet & Violet tab (no series: MEGA).
   - promos: the promo pack. tcgdex is the promo set; ids is a whitelist of card numbers to show, as TCGdex writes
     them ('001'), or { id: '001', img: '<image url>' } to give a card an image TCGdex lacks. An empty list hides
     the promo pack.
   - rarities: TCGdex rarity -> the dex's grade (see GRADES in index.html).

   Loaded lists are kept in localStorage for cacheDays, so a set loads from the network once a week at most. */
window.EN_CONFIG = {
  api: 'https://api.tcgdex.net/v2/en',
  cacheDays: 7,
  sets: [
    { id: 'delta-reign', tcgdex: 'me06', code: 'DLR', name: '델타 리전', en: 'Delta Reign', date: '2026-11-06' },
    { id: '30th', tcgdex: '30th', code: '30C', name: '30주년 셀레브레이션', en: '30th Celebration', date: '2026-09-16' },
    { id: 'pitch-black', tcgdex: 'me05', code: 'PBL', name: '피치 블랙', en: 'Pitch Black', date: '2026-07-17' },
    { id: 'chaos-rising', tcgdex: 'me04', code: 'CRI', name: '카오스 라이징', en: 'Chaos Rising', date: '2026-05-22' },
    { id: 'perfect-order', tcgdex: 'me03', code: 'POR', name: '퍼펙트 오더', en: 'Perfect Order', date: '2026-03-27' },
    { id: 'ascended-heroes', tcgdex: 'me02.5', code: 'ASC', name: '어센디드 히어로즈', en: 'Ascended Heroes', date: '2026-01-30' },
    { id: 'phantasmal-flames', tcgdex: 'me02', code: 'PFL', name: '판타즈말 플레임', en: 'Phantasmal Flames', date: '2025-11-14' },
    { id: 'mega-evolution', tcgdex: 'me01', code: 'MEG', name: '메가 에볼루션', en: 'Mega Evolution', date: '2025-09-26' },
    { id: 'white-flare', tcgdex: 'sv10.5w', code: 'WHT', name: '화이트 플레어', en: 'White Flare', date: '2025-07-18', series: 'sv' },
    { id: 'black-bolt', tcgdex: 'sv10.5b', code: 'BLK', name: '블랙 볼트', en: 'Black Bolt', date: '2025-07-18', series: 'sv' },
    { id: 'destined-rivals', tcgdex: 'sv10', code: 'DRI', name: '데스티니 라이벌즈', en: 'Destined Rivals', date: '2025-05-30', series: 'sv' },
    { id: 'journey-together', tcgdex: 'sv09', code: 'JTG', name: '저니 투게더', en: 'Journey Together', date: '2025-03-28', series: 'sv' },
    { id: 'prismatic-evolutions', tcgdex: 'sv08.5', code: 'PRE', name: '프리즈마틱 에볼루션', en: 'Prismatic Evolutions', date: '2025-01-17', series: 'sv' }
  ],
  promos: { tcgdex: 'mep', code: 'MEP', ids: [] },
  rarities: {
    'Common': 'C', 'Uncommon': 'U', 'Rare': 'R', 'Double rare': 'RR', 'Illustration rare': 'AR',
    'Special illustration rare': 'SAR', 'Ultra Rare': 'SR', 'Hyper rare': 'HR', 'Mega Hyper Rare': 'MUR',
    'Mega Attack Rare': 'MA', 'Black White Rare': 'BWR', 'ACE SPEC Rare': 'ACE', 'Shiny rare': 'S',
    'Shiny Ultra Rare': 'SSR', 'Pikachu Rare': 'PIKA', 'RGB Rare': 'RGB', 'Futuristic Rare': 'FUR',
    'Classic Collection': 'CLS'
  }
};

window.EnTcg = (() => {
  const C = window.EN_CONFIG;
  const CACHE_V = 1;
  const store = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (_) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} }
  };
  const getJSON = async url => {
    const r = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!r.ok) throw new Error(`TCGdex ${r.status}: ${url}`);
    return r.json();
  };
  // a few requests at a time: a whole-dex load asks for every set at once
  let running = 0;
  const queue = [];
  const limited = fn => new Promise((ok, no) => {
    const go = () => { running++; fn().then(ok, no).finally(() => { running--; if (queue.length) queue.shift()(); }); };
    if (running < 6) go(); else queue.push(go);
  });
  const get = url => limited(() => getJSON(url));

  /* One set's raw rows: [localId, English name, TCGdex rarity, image base URL]. The set endpoint lists cards without
     their rarity, so each rarity the config knows is asked for once (a few small requests instead of one per card);
     a card still left without one is fetched on its own. */
  async function rawSet(tcgdex) {
    const key = `cardraw.en.${tcgdex}`;
    const hit = store.get(key);
    if (hit && hit.v === CACHE_V && Date.now() - hit.t < C.cacheDays * 864e5) return hit;
    const set = await get(`${C.api}/sets/${encodeURIComponent(tcgdex)}`);
    const cards = set.cards || [];
    const rar = {};
    await Promise.all(Object.keys(C.rarities).map(async r => {
      const list = await get(`${C.api}/cards?set.id=eq:${encodeURIComponent(tcgdex)}&rarity=eq:${encodeURIComponent(r)}`);
      (list || []).forEach(c => { rar[c.localId] = r; });
    }));
    await Promise.all(cards.filter(c => !rar[c.localId]).map(async c => {
      try { rar[c.localId] = (await get(`${C.api}/cards/${encodeURIComponent(c.id)}`)).rarity || ''; } catch (_) { rar[c.localId] = ''; }
    }));
    const out = {
      v: CACHE_V, t: Date.now(), official: (set.cardCount && set.cardCount.official) || 0,
      cards: cards.map(c => [c.localId, c.name, rar[c.localId] || '', c.image || ''])
    };
    store.set(key, out);
    return out;
  }
  // the cached list without waiting, or null: lets the dex skip its loading state when nothing needs fetching
  const cached = tcgdex => {
    const hit = store.get(`cardraw.en.${tcgdex}`);
    return hit && hit.v === CACHE_V && Date.now() - hit.t < C.cacheDays * 864e5;
  };

  const pad = s => /^\d+$/.test(s) ? s.padStart(3, '0') : s;
  // 30th Celebration's RGB Mew come as R, G and B: they sort after the numbered cards, in that order
  const numberOf = id => /^\d+$/.test(id) ? +id : 1000 + 'RGB'.indexOf(id);
  const ko = n => (window.EnNames ? window.EnNames.ko(n) : n);

  /* A set's cards as dex items. game: the EN game entry in index.html (name, short). */
  async function loadSet(cfg, game) {
    const raw = await rawSet(cfg.tcgdex);
    const total = raw.official ? String(raw.official).padStart(3, '0') : '';
    const items = raw.cards.map(([id, name, rarity, image]) => {
      const grade = C.rarities[rarity] || '';
      return {
        name: ko(name), en: name, game: game.name, short: game.short, set: cfg.id, n: numberOf(id), grade,
        code: /^\d+$/.test(id) ? `${pad(id)}${total ? '/' + total : ''}` : `${id}/RGB`,
        rarity: ['PIKA', 'CLS'].includes(grade) ? '' : grade,
        img: image ? `${image}/high.webp` : '',
        api: `${cfg.tcgdex}-${id}`
      };
    }).sort((a, b) => a.n - b.n);
    // the illustrators' Pikachu carry a badge 01, 02... in number order
    let k = 0;
    items.forEach(c => { c.pika = c.grade === 'PIKA' ? ++k : 0; });
    return items;
  }

  /* The whitelisted promos (none while the list is empty). */
  async function loadPromos(game) {
    const P = C.promos;
    if (!P || !P.ids || !P.ids.length) return [];
    const raw = await rawSet(P.tcgdex);
    return P.ids.map(x => typeof x === 'string' ? { id: x } : x).map(w => {
      const r = raw.cards.find(c => c[0] === w.id);
      if (!r) return null;
      const [id, name, , image] = r;
      return {
        name: ko(name), en: name, game: game.name, short: game.short, set: 'promo', n: numberOf(id), grade: 'ENP',
        code: `${P.code}-${pad(id)}`, rarity: '', img: w.img || (image ? `${image}/high.webp` : ''), api: `${P.tcgdex}-${id}`
      };
    }).filter(Boolean);
  }
  const promosOn = () => !!(C.promos && C.promos.ids && C.promos.ids.length);

  /* A card's illustrator, asked for when its detail opens and kept for next time. */
  const ILL = 'cardraw.en.illus';
  async function illustrator(apiId) {
    const all = store.get(ILL) || {};
    if (apiId in all) return all[apiId];
    const card = await get(`${C.api}/cards/${encodeURIComponent(apiId)}`);
    const name = card.illustrator || '';
    all[apiId] = name;
    store.set(ILL, all);
    return name;
  }

  return { config: C, loadSet, loadPromos, promosOn, cached, illustrator };
})();
