/* English (EN) dex: card lists load from the TCGdex API (https://tcgdex.dev) when the EN tab asks for a set.
   Korean and Japanese dex data stay local in index.html; only this tab goes to the network.

   EN_CONFIG is the one place to edit:
   - sets: the expansions shown on the EN rail, newest first. id is the site's own id (the rail logo is
     assets/sets/pokemon-en/<id>.png); tcgdex is the TCGdex set id (https://api.tcgdex.net/v2/en/sets lists them);
     code is the printed set code; name is the Korean title the dex shows, en the English one; series 'sv' puts a set under the Scarlet & Violet tab (no series: MEGA).
   - promos: the promo pack, one entry per Black Star promo set, newest first. Which cards it shows is
     EN_PROMO_WHITELIST below; name is what the card's detail calls its set, grade its section in the dex (GRADES in
     index.html). imageBase: where TCGdex keeps images its API does not list (MEP).
   - rarities: TCGdex rarity -> the dex's grade (see GRADES in index.html).

   Loaded lists are kept in localStorage for cacheDays, so a set loads from the network once a week at most. */
/* EN_PROMO_WHITELIST: the promo cards the EN promo dex shows, by TCGdex promo set, then by kind, then by the product
   or event that gave the card away (sources: Bulbapedia's Black Star Promo lists). The dex groups them the same way:
   kind headers, a row per product under each.
   Kinds: upc (울트라·슈퍼 프리미엄 컬렉션), premium (프리미엄·스페셜·피규어 컬렉션), etb (엘리트 트레이너 박스),
   box (박스·틴·덱·포스터), bb (빌드 & 배틀 박스·프리릴리즈), event (대회·이벤트·캠페인), mcd (맥도날드),
   halloween (할로윈). A product may also be { code, img: n => url, under, ids }: its own card code, image by number,
   and under: another product's name to sit right below it.
   Numbers are written as TCGdex writes them: 'SWSH260' (SWSH), '085' (SVP), '011' (MEP); check one at
   https://api.tcgdex.net/v2/en/cards/svp-085. A card TCGdex has no image for takes { id, img: '<image url>' }
   (img: '' shows the card as a plain name tile).
   Remove a number to drop a card, a line to drop a product; nothing left hides the promo pack. */
// Limitless TCG's scan of a MEP promo, for the numbers TCGdex has no image for yet (046 on)
const enPromoImg = n => `https://limitlesstcg.nyc3.cdn.digitaloceanspaces.com/tpci/MEP/MEP_${n}_R_EN_LG.png`;
// a McDonald's year's scans on pokemontcg.io, by card number
const mcdImg = yy => n => `https://images.pokemontcg.io/mcd${yy}/${+n}.png`;
// a run of card ids: enRange('2021swsh', 25) -> '2021swsh-1' ... '2021swsh-25'
const enRange = (set, n) => Array.from({ length: n }, (_, i) => `${set}-${i + 1}`);
window.EN_PROMO_WHITELIST = {
  // MEP Black Star Promos (Mega Evolution). TCGdex has images only for 001-045 so far
  mep: {
    upc: {
      '30주년 셀레브레이션 울트라 프리미엄 컬렉션 (낮)': [{ id: '107', img: enPromoImg('107') }, { id: '108', img: enPromoImg('108') }],
      '30주년 셀레브레이션 울트라 프리미엄 컬렉션 (밤)': [{ id: '109', img: enPromoImg('109') }, { id: '110', img: enPromoImg('110') }],
      '메가리자몽X ex 울트라 프리미엄 컬렉션': ['023', '024']
    },
    premium: {
      '메가이상해꽃 ex 프리미엄 컬렉션': ['013'],
      '메가루카리오 ex 피규어 컬렉션': ['012'],
      // 시리즈 1-3 (series 4-9 are not out yet: add them here as they come)
      '스타팅 파트너 일러스트 컬렉션 시리즈 1': ['037', '038', '039', '040', '041', '042', '043', '044', '045'],
      '스타팅 파트너 일러스트 컬렉션 시리즈 2': [
        { id: '046', img: enPromoImg('046') }, { id: '047', img: enPromoImg('047') }, { id: '048', img: enPromoImg('048') }, { id: '049', img: enPromoImg('049') }, { id: '050', img: enPromoImg('050') }, { id: '051', img: enPromoImg('051') }, { id: '052', img: enPromoImg('052') }, { id: '053', img: enPromoImg('053') }, { id: '054', img: enPromoImg('054') }
      ],
      '스타팅 파트너 일러스트 컬렉션 시리즈 3': [
        { id: '055', img: enPromoImg('055') }, { id: '056', img: enPromoImg('056') }, { id: '057', img: enPromoImg('057') }, { id: '058', img: enPromoImg('058') }, { id: '059', img: enPromoImg('059') }, { id: '060', img: enPromoImg('060') }, { id: '061', img: enPromoImg('061') }, { id: '062', img: enPromoImg('062') }, { id: '063', img: enPromoImg('063') }
      ]
    },
    etb: {
      '어센디드 히어로즈 엘리트 트레이너 박스': ['031'],
      '메가 에볼루션 엘리트 트레이너 박스 (메가루카리오)': ['010']
    },
    box: {
      '메가리자몽 틴': ['029', '030'],
      '메가라티아스 ex 박스': ['011'],
      '메가캥카 ex 박스': ['025'],
      '메가디안시 ex 메가 배틀 덱': ['026']
    },
    bb: {
      '판타즈말 플레임 빌드 & 배틀 박스': ['014', '015'],
      '메가 에볼루션 빌드 & 배틀 박스': ['001']
    },
    event: {
      // unnumbered jumbo card: a gift with purchase at the exhibition (photo saved in the project)
      '포켓몬 화석 박물관 (런던 자연사 박물관)': [{ id: 'Museum', code: 'MEP 박물관', img: 'assets/cards/pokemon-en/promo/museum-pikachu.webp' }],
      '2025 챔피언십 리워드 (에이스 트레이너 스탬프)': ['028']
    }
  },
  // SVP Black Star Promos (Scarlet & Violet)
  svp: {
    upc: {
      '테라파고스 ex 울트라 프리미엄 컬렉션': ['165', '163', '164'],
      '프리즈마틱 에볼루션 슈퍼 프리미엄 컬렉션': ['174'],
      '리자몽 ex 슈퍼 프리미엄 컬렉션': ['161'],
      '151 울트라 프리미엄 컬렉션': ['052', '053']
    },
    premium: {
      '모야모의 찌리배리 ex 프리미엄 컬렉션': ['194'],
      '릴리에 프리미엄 토너먼트 컬렉션': ['195'],
      '모야모 프리미엄 토너먼트 컬렉션': ['124'],
      '슈라우디드 페이블 스페셜 일러스트 컬렉션': ['131', '132'],
      '리자몽 ex 프리미엄 컬렉션': ['056']
    },
    etb: {
      '저니 투게더 엘리트 트레이너 박스': ['189'],
      '프리즈마틱 에볼루션 엘리트 트레이너 박스': ['173'],
      '트와일라잇 마스커레이드 엘리트 트레이너 박스': ['123'],
      '팔데아 페이트 엘리트 트레이너 박스': ['075'],
      '옵시디언 플레임 엘리트 트레이너 박스': ['044'],
      '151 엘리트 트레이너 박스': ['051'],
      '팔데아 이볼브드 엘리트 트레이너 박스': ['027']
    },
    box: {
      '마리 라이벌 배틀 덱': ['206'],
      '성호 라이벌 배틀 덱': ['207'],
      '호브의 자시안 ex 박스': ['193'],
      '다투곰 붉은 달 ex 박스': ['177'],
      '프리즈마틱 에볼루션 포스터 컬렉션': ['167', '168', '169'],
      '프리즈마틱 에볼루션 테크 스티커 컬렉션': ['170', '171', '172'],
      '비크티니 ex 배틀 덱': ['142'],
      '배틀 아카데미 2024 (피카츄 덱 · 다크라이 덱)': ['106', '110'],
      '팔데아 어드벤처 체스트': ['088'],
      '팔데아 페이트 틴': ['074'],
      '개굴닌자 ex 배틀 덱': ['054'],
      '캥카 ex 배틀 덱': ['055'],
      '151 컬렉션 (썬더 ex · 후딘 ex)': ['049', '050'],
      '151 포스터 컬렉션': ['046', '047', '048'],
      '옵시디언 플레임 3팩 블리스터': ['043'],
      '팔데아 레전드 틴': ['028', '029'],
      '따라큐 ex 박스': ['004']
    },
    bb: {
      '저니 투게더 빌드 & 배틀 박스': ['181', '184']
    },
    event: {
      '2024 월드 챔피언십': ['150'],
      '아시아 챔피언십 시리즈 2023-24': ['101'],
      '2023 월드 챔피언십': ['045'],
      // TCGdex has no image: pokemontcg.io's
      '포켓몬 × 반 고흐 미술관 콜라보': [{ id: '085', img: 'https://images.pokemontcg.io/svp/85.png' }]
    }
  },
  // Cards from regular sets given out again with a promo stamp, written as TCGdex card ids ('swsh2-015'); a product
  // takes { code, ids } so its cards show that code (TOT22 015/192) instead of their set's
  reprints: {
    // McDonald's Happy Meal collections, newest first. TCGdex lists the cards without images and only some years
    // have scans elsewhere (pokemontcg.io): 2014, 2015, 2017, 2018, 2023 and 2024 wait for images
    mcd: {
      '맥도날드 해피밀 2022 (매치 배틀)': { code: 'MCD22', img: mcdImg(22), ids: enRange('2022swsh', 15) },
      '맥도날드 해피밀 2021 (25주년)': { code: 'MCD21', img: mcdImg(21), ids: enRange('2021swsh', 25) },
      '맥도날드 해피밀 2019': { code: 'MCD19', img: mcdImg(19), ids: enRange('2019sm', 12) },
      '맥도날드 해피밀 2016': { code: 'MCD16', img: mcdImg(16), ids: enRange('2016xy', 12) },
      '맥도날드 해피밀 2012': { code: 'MCD12', img: mcdImg(12), ids: enRange('2012bw', 12) },
      '맥도날드 해피밀 2011': { code: 'MCD11', img: mcdImg(11), ids: enRange('2011bw', 12) }
    },
    event: {
      // White Flare's Archeops with the fossil museum Pikachu stamp (photo saved in the project)
      '포켓몬 화석 박물관 전시회 (스탬프)': { code: 'WHT', under: '포켓몬 화석 박물관 (런던 자연사 박물관)', ids: [{ id: 'sv10.5w-051', img: 'assets/cards/pokemon-en/promo/museum-archeops.webp' }] }
    },
    halloween: {
      '2025 할로윈 프로모 (호박 스탬프)': { code: 'HW25', ids: ['me01-087'] },
        '트릭 오어 트레이드 2024': { code: 'TOT24', ids: [
          'sv02-012', 'sv02-050', 'sv03-130', 'sv03-131', 'sv03-133', 'sv03-136',
          'sv04-023', 'sv04-077', 'sv04-078', 'sv04.5-018', 'sv04.5-037', 'sv04.5-042',
          'sv04.5-043', 'sv04.5-057', 'sv05-077', 'sv05-078', 'sv05-102', 'sv05-103',
          'sv05-139', 'sv06-012', 'sv06-013', 'sv06-021', 'sv06-022', 'sv06-024',
          'sv06-036', 'sv06-037', 'sv06-038', 'sv06-095', 'sv06-096', 'sv06-111'
        ] },
        '트릭 오어 트레이드 2023': { code: 'TOT23', ids: [
          'swsh1-89', 'swsh1-90', 'swsh2-102', 'swsh4-19', 'swsh4-69', 'swsh4-70',
          'swsh4-71', 'swsh4-95', 'swsh7-80', 'swsh11-016', 'swsh11-017', 'swsh11-024',
          'swsh11-025', 'swsh11-026', 'swsh11-064', 'swsh11-065', 'swsh11-066', 'swsh11-073',
          'swsh11-081', 'swsh12-103', 'sv01-034', 'sv01-087', 'sv01-089', 'sv01-090',
          'sv01-104', 'sv01-106', 'sv02-062', 'sv02-088', 'sv02-097', 'sv02-131'
        ] },
        '트릭 오어 트레이드 2022': { code: 'TOT22', ids: [
          'swsh2-15', 'swsh2-31', 'swsh2-32', 'swsh2-33', 'swsh3-81', 'swsh3-82',
          'swsh3-83', 'swsh3-102', 'swsh3-103', 'swsh3-105', 'swsh3.5-18', 'swsh5-69',
          'swsh5-89', 'swsh5-93', 'swsh6-55', 'swsh6-56', 'swsh6-57', 'swsh6-72',
          'swsh6-73', 'swsh7-49', 'swsh7-76', 'swsh7-77', 'swsh8-16', 'swsh9-056',
          'swsh9-060', 'swsh9-061', 'swsh9-062', 'swsh10-058', 'swsh10-059', 'swsh10-103'
        ] }
    }
  },
  // SWSH Black Star Promos (Sword & Shield)
  swshp: {
    upc: {
      '소드&실드 울트라 프리미엄 컬렉션 (리자몽)': ['SWSH260', 'SWSH261', 'SWSH262'],
      '25th 셀레브레이션 울트라 프리미엄 컬렉션': ['SWSH145', 'SWSH146'],
      '소드&실드 울트라 프리미엄 컬렉션 (자시안 & 자마젠타)': ['SWSH076', 'SWSH077']
    },
    premium: {
      '크라운 제니스 스페셜 컬렉션 (피카츄 VMAX)': ['SWSH285', 'SWSH286'],
      '포켓몬 GO 프리미엄 컬렉션 (빛나는 이브이)': ['SWSH230'],
      '루카리오 VSTAR 프리미엄 컬렉션': ['SWSH213', 'SWSH214'],
      '아르세우스 V 피규어 컬렉션': ['SWSH204'],
      '부스터 VMAX 프리미엄 컬렉션': ['SWSH179', 'SWSH180'],
      '샤미드 VMAX 프리미엄 컬렉션': ['SWSH181', 'SWSH182'],
      '쥬피썬더 VMAX 프리미엄 컬렉션': ['SWSH183', 'SWSH184'],
      '25th 셀레브레이션 스페셜 컬렉션 (피카츄 V-UNION)': ['SWSH139', 'SWSH140', 'SWSH141', 'SWSH142'],
      '25th 셀레브레이션 프리미엄 피규어 컬렉션 (피카츄 VMAX)': ['SWSH062']
    },
    etb: {
      '포켓몬 GO 엘리트 트레이너 박스': ['SWSH229'],
      '25th 셀레브레이션 엘리트 트레이너 박스': ['SWSH144'],
      '챔피언스 패스 엘리트 트레이너 박스': ['SWSH050']
    },
    box: {
      '홀리데이 캘린더 2022': ['SWSH153'],
      'V 히어로즈 틴': ['SWSH203'],
      '25th 셀레브레이션 컬렉션 (목호의 리자몽 V)': ['SWSH133'],
      'V 배틀 덱 (레쿠쟈 vs. 음번)': ['SWSH147'],
      '샤이닝 페이트 컬렉션 (피카츄 V)': ['SWSH061'],
      'V 파워 틴': ['SWSH063']
    },
    bb: {
      '비비드 볼티지 빌드 & 배틀 박스': ['SWSH066', 'SWSH069']
    },
    event: {
      // the Special Delivery cards; TCGdex has no images: pokemontcg.io's
      '비버니 데이 구매 캠페인': [{ id: 'SWSH177', img: 'https://images.pokemontcg.io/swshp/SWSH177.png' }],
      '영국 포켓몬센터 오픈 구매 캠페인': [{ id: 'SWSH075', img: 'https://images.pokemontcg.io/swshp/SWSH075.png' }],
      '캐나다 출시 구매 캠페인': [{ id: 'SWSH074', img: 'https://images.pokemontcg.io/swshp/SWSH074.png' }]
    }
  }
};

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
  promos: [
    { tcgdex: 'mep', code: 'MEP', grade: 'ENMEP', name: '메가 진화 블랙 스타 프로모', imageBase: 'https://assets.tcgdex.net/en/me/mep' },
    { tcgdex: 'svp', code: 'SVP', grade: 'ENSVP', name: '스칼렛&바이올렛 블랙 스타 프로모' },
    { tcgdex: 'swshp', code: 'SWSH', grade: 'ENSWSH', name: '소드&실드 블랙 스타 프로모' }
  ],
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
  // withRarity false: one request for the set and nothing more (promo sets: their grade is the set itself)
  // (a plain list is kept apart from a full one, so a set's own dex never gets a list without rarities)
  async function rawSet(tcgdex, withRarity = true) {
    const fresh = h => h && h.v === CACHE_V && Date.now() - h.t < C.cacheDays * 864e5;
    const full = store.get(`cardraw.en.${tcgdex}`);
    if (fresh(full)) return full;
    const key = withRarity ? `cardraw.en.${tcgdex}` : `cardraw.en.${tcgdex}.plain`;
    const hit = withRarity ? null : store.get(key);
    if (fresh(hit)) return hit;
    const set = await get(`${C.api}/sets/${encodeURIComponent(tcgdex)}`);
    const cards = set.cards || [];
    const rar = {};
    if (withRarity) await Promise.all(Object.keys(C.rarities).map(async r => {
      const list = await get(`${C.api}/cards?set.id=eq:${encodeURIComponent(tcgdex)}&rarity=eq:${encodeURIComponent(r)}`);
      (list || []).forEach(c => { rar[c.localId] = r; });
    }));
    if (withRarity) await Promise.all(cards.filter(c => !rar[c.localId]).map(async c => {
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

  /* How many cards a set has, without its rarities: the cached full list if there is one, else one request for the
     set (kept for cacheDays). For my page's collection rates on packs the dex has not opened yet. */
  async function count(tcgdex) {
    const fresh = h => h && h.v === CACHE_V && Date.now() - h.t < C.cacheDays * 864e5;
    const full = store.get(`cardraw.en.${tcgdex}`);
    if (fresh(full)) return full.cards.length;
    const key = `cardraw.en.${tcgdex}.count`, hit = store.get(key);
    if (fresh(hit)) return hit.n;
    const set = await get(`${C.api}/sets/${encodeURIComponent(tcgdex)}`);
    const n = (set.cards || []).length;
    store.set(key, { v: CACHE_V, t: Date.now(), n });
    return n;
  }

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

  /* The whitelisted promos (EN_PROMO_WHITELIST), every promo set at once: one request per set, then the cache.
     Each card carries what the KR/JP promo dex groups by: kind ('en-' + the whitelist's kind), sub (the product) and
     subRank (newest set first, then the whitelist's order). */
  const W = window.EN_PROMO_WHITELIST || {};
  const KINDS = ['upc', 'premium', 'etb', 'box', 'bb', 'event', 'mcd', 'halloween'];
  const wanted = tcgdex => {
    const seen = new Set(), out = [];          // a number listed twice shows once, under its first product
    let rank = 0;
    for (const kind of KINDS) for (const [sub, ids] of Object.entries((W[tcgdex] || {})[kind] || {})) {
      rank++;
      const g = Array.isArray(ids) ? { ids } : ids;
      for (const x of g.ids) {
        const w = typeof x === 'string' ? { id: x } : x;
        if (!seen.has(w.id)) { seen.add(w.id); out.push({ code: g.code, imgOf: g.img, under: g.under, ...w, kind, sub, rank }); }
      }
    }
    return out;
  };
  async function loadPromos(game) {
    const sets = (C.promos || []).filter(p => wanted(p.tcgdex).length);
    const lists = await Promise.all(sets.map(async (P, si) => {
      const raw = await rawSet(P.tcgdex, false);
      return wanted(P.tcgdex).map(w => {
        const r = raw.cards.find(c => c[0] === w.id);
        if (!r) return null;
        const [id, name, , image] = r;
        const img = 'img' in w ? w.img : (image ? `${image}/high.webp` : P.imageBase ? `${P.imageBase}/${id}/high.webp` : '');
        return {
          name: ko(name), en: name, game: game.name, short: game.short, set: 'promo', grade: P.grade, rarity: '',
          n: +(id.match(/\d+/) || [0])[0],
          code: w.code || (/^\d+$/.test(id) ? `${P.code} ${id}` : id), setLabel: P.name,
          kind: `en-${w.kind}`, sub: w.sub, subRank: si * 1000 + w.rank, src: w.sub, note: '',
          img, api: `${P.tcgdex}-${id}`
        };
      }).filter(Boolean);
    }));
    const all = lists.flat().concat(await loadReprints(game, sets.length));
    // a product with under: '<other product>' sits right below that one
    all.forEach(c => { if (c.under) { const t = all.find(x => x.sub === c.under); if (t) c.subRank = t.subRank + 0.5; } delete c.under; });
    return all;
  }
  /* reprints: stamped cards from regular sets, each set's list read once (and shared with that set's own dex) */
  async function loadReprints(game, after) {
    const list = wanted('reprints');
    const setOf = id => id.slice(0, id.lastIndexOf('-'));
    const raws = {};
    await Promise.all([...new Set(list.map(w => setOf(w.id)))].map(async s => { raws[s] = await rawSet(s, false); }));
    return list.map(w => {
      const s = setOf(w.id), local = w.id.slice(s.length + 1), raw = raws[s];
      const r = raw.cards.find(c => c[0] === local);
      if (!r) return null;
      const [id, name, , image] = r;
      const total = raw.official ? '/' + String(raw.official).padStart(3, '0') : '';
      return {
        name: ko(name), en: name, game: game.name, short: game.short, set: 'promo', rarity: '',
        n: +(id.match(/\d+/) || [0])[0], code: `${w.code || s.toUpperCase()} ${pad(id)}${total}`,
        setLabel: w.kind === 'mcd' ? '맥도날드 해피밀' : w.kind === 'halloween' ? '할로윈 프로모' : '스탬프 프로모',
        kind: `en-${w.kind}`, sub: w.sub, subRank: after * 1000 + w.rank, src: w.sub, note: '', under: w.under,
        grade: w.kind === 'mcd' ? 'ENMCD' : w.kind === 'halloween' ? 'ENHW' : 'ENSTAMP',
        img: 'img' in w ? w.img : w.imgOf ? w.imgOf(local) : image ? `${image}/high.webp` : '', api: w.id
      };
    }).filter(Boolean);
  }
  const promosOn = () => (C.promos || []).some(p => wanted(p.tcgdex).length) || wanted('reprints').length > 0;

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

  return { config: C, loadSet, loadPromos, promosOn, cached, illustrator, count };
})();
