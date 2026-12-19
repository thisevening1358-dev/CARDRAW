"""Build the CARDRAW card game's Pokémon pack table: data/game/pokemon-packs.json.

One source of truth for the game's packs: price, cards per pack, packs per box, the slot layout, the box guarantees
(확정 봉입) and god packs. The server (supabase/005_game_packs.sql, made by tools/game_seed.py) and the simulation
(tools/game_sim.py) both read this file, so the odds the server uses are the ones that were simulated.

Cards come from the Korean Pokémon dex in index.html: the `const NAME = [[n, code, name, grade, illus], ...]` rows passed
to addPrintedSet, plus 30th CELEBRATION, which index.html builds by hand. Only code is read, never the image folders.
A card is keyed by set id + number (n), never by its printed code (Inferno X and Nihil Zero both print /080 numbers).

Figures from the site owner, 2026-12-18: list prices (1 won = 1 G), cards per pack, packs per box. From 2026-12-19 the
box contents, two-hit rates and god pack rates follow the Gemini research captures the owner saved on the Figma page
"카드 확률표" (midpoints of every range; see recipe()). Values marked ASSUMED below are defaults the owner has not confirmed.

How a pack is made (tools/game_sim.py and the SQL engine do exactly this):
  slots  - the pack's layout: [key, grades, count]. Every card starts as a random card of the first of the slot's
           grades the pack has (a fallback chain: ['R', 'U', 'C'] means R, or U if the pack has no R...).
  hits   - cards that replace slot cards. A hit has:
             pick  [[weight, grades or card numbers], ...]: which kind of card it is (any card of those grades)
             box   [min, max]: how many a box holds (확정 봉입); a single pack rolls it at (average / packs per box)
             pp    the chance per pack instead of a box count
             p     the chance the hit happens at all in a box (for "sometimes" hits such as two-hit boxes)
             slot  the slot it replaces a card in; over: the slot to use when that one is already full
             same  for two-hits: index of the hit whose pack it joins
  god    - per-pack chance and weighted variants; a god pack replaces the whole pack: [[cards, count], ...] draws
           `count` different cards of each list (drawn without repeats)
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'data' / 'game' / 'pokemon-packs.json'

# set folder -> pack kind. EXP 확장팩, ENH 강화 확장팩, HIGH 하이클래스 팩, A25 / A30 the anniversary packs
KIND = {
    **dict.fromkeys('m1s m1l m2 m3 m4 m5 m6 m7 sv1s sv1v sv2p sv2d sv3 sv4k sv4m sv5k sv5m sv6 sv7 sv8 sv9 sv10 '
                    's7r s7d s8 s9 s10p s10d s11 s12 s6a'.split(), 'EXP'),     # s6a: the early 30-pack enhanced pack
    **dict.fromkeys('sv1a sv2a sv3a sv5a sv6a sv7a sv9a sv11b sv11w s9a s10a s10b s11a'.split(), 'ENH'),
    **dict.fromkeys('m2a sv4a sv8a s8b s12a'.split(), 'HIGH'),
    's8a': 'A25', 'm6a': 'A30',
}
KIND_NAME = {'EXP': '확장팩', 'ENH': '강화 확장팩', 'HIGH': '하이클래스 팩', 'A25': '25주년 팩', 'A30': '30주년 팩'}
JP_ONLY = {'m7'}                 # out in Japan only: sold at 카드로우샵 only
NEW_PRICE_FROM = '2026-06-01'    # expansion packs released from here on: 1,500 G (before: 1,000 G)
EARLY_ENH = {'s6a'}              # 이브이 히어로즈: enhanced, but a 30-pack box built like an expansion box

# 카드로우샵 매입가: a fixed price per grade (owner 2026-12-18: "매입가는 등급당 고정가로", then "두배씩 늘려줘").
BUYBACK = {'C': 20, 'U': 40, 'REG': 20, 'NRG': 20, 'R': 100, 'RR': 400, 'ACE': 400, 'RRR': 600, 'S': 600, 'PIKA': 600,
           'K': 800, 'AR': 1000, 'CHR': 1000, 'MA': 1600, 'SR': 2000, 'CLS': 2000, 'CSR': 2400, 'SSR': 6000, 'HR': 6000,
           'SAR': 8000, 'UR': 12000, 'BWR': 16000, 'MUR': 20000, 'FUR': 20000, 'RGB': 60000}

# god packs a pack, from the captures (midpoints)
GOD_PP = {'m2a': 0.0025, 'sv4a': 0.0025, 'sv8a': 0.0025, 'sv11b': 0.0025, 'sv11w': 0.0025, 'sv2a': 0.00135,
          's12a': 0.00225, 's8b': 0.0021}


def era(folder):
    return 'mega' if folder.startswith('m') else 'sv' if folder.startswith('sv') else 'swsh'


def shape(folder, date):
    """(cards per pack, price G, packs per box)"""
    k = KIND[folder]
    if k == 'EXP':
        if folder in EARLY_ENH:
            return 5, 1000, 30   # ASSUMED: 이브이 히어로즈 priced like a 1,000 G expansion pack
        return 5, 1500 if date >= NEW_PRICE_FROM else 1000, 30
    if k == 'ENH':   # owner 2026-12-19, Figma price table "포켓몬 팩·박스 가격표"
        if folder in ('sv2a', 's10b'):            # 151, Pokémon GO
            return (7, 2500, 20) if folder == 'sv2a' else (6, 2500, 20)
        if folder in ('sv11b', 'sv11w'):          # 블랙볼트 / 화이트플레어
            return 7, 2000, 20
        if era(folder) == 'swsh':                 # 배틀리전, 다크판타스마, 백열의 아르카나
            return 6, 2000, 20
        return 5, 1000, 30                        # Scarlet & Violet enhanced packs
    return {'HIGH': (10, 5000, 10), 'A25': (5, 2500, 16), 'A30': (6, 3500, 20)}[k]


def recipe(folder, cards):
    """(slots, hits, god) for one pack. cards: {n: grade}

    Owner 2026-12-19: the odds follow the Gemini research captures saved on the Figma page "카드 확률표"
    (midpoints of every range). A box holds exactly one card of its base SR+ slot; a two-hit box (rate t) adds a
    second card. Grades the captures call 투힛 전용 come only from the two-hit card. Per the owner, the SR+ cards
    total 1 + t a box and keep the captures' ratios between grades. Fixed extras (item SR, VSTAR energy SR, the
    high-class SAR/SSR/CSR) do not count toward the SR+ card."""
    have = set(cards.values())
    g = lambda *gs: [x for x in gs if x in have]          # keep the grades this pack has
    k, e = KIND[folder], era(folder)
    n_cards, _, n_box = shape(folder, '0000')
    # no card type in the data: a name ending in a Pokémon suffix is a Pokémon card, anything else a trainer/energy
    is_mon = lambda n: bool(re.search(r'(ex|V|VMAX|VSTAR|GX)$', CARD_NAMES[n]))
    sel = lambda gr, mon: [n for n, x in cards.items() if x == gr and is_mon(n) == mon]

    def sr_box(base, extra=(), t=0.0, slot='hit', over='c', p=None):
        """base: [(per-box amount, pool)] for the base SR+ slot; extra: [(amount, pool)] two-hit only; t: two-hit rate.
        Returns the base hit and the two-hit hit (None when t is 0)."""
        base = [(a, o) for a, o in base if o and a > 0]
        extra = [(a, o) for a, o in extra if o and a > 0]
        hb = {'pick': [[round(a * 10000), o] for a, o in base], 'box': [1, 1], 'slot': slot, 'over': over}
        if p is not None:
            hb['p'] = p
        if not t:
            return [hb]
        rest = t - sum(a for a, _ in extra)
        assert rest >= -1e-9, (folder, 'two-hit-only grades exceed the two-hit rate')
        tb = sum(a for a, _ in base)
        pick = [[round(a * 10000), o] for a, o in extra] + [[round(a / tb * rest * 10000), o] for a, o in base if rest > 0]
        return [hb, {'pick': [w for w in pick if w[0] > 0], 'box': [1, 1], 'p': round(t, 4), 'slot': slot, 'over': over}]

    fixed = lambda pick, n, slot='hit', over='c': {'pick': pick, 'box': [n, n] if isinstance(n, int) else n,
                                                    'slot': slot, 'over': over}

    if k == 'A30':   # capture "30th CELEBRATION": PIKA every pack, RR 4~5, AR 3~4, CLS 1~2, SAR 0.65, FUR / RGB two-hit
        slots = [['c', ['REG'], 3], ['pika', ['PIKA'], 1], ['nrg', ['NRG'], 1], ['hit', ['REG'], 1]]
        hits = [{'pick': [[1, ['SAR']]], 'box': [1, 1], 'p': 0.65, 'slot': 'hit', 'over': 'c'},
                {'pick': [[1, ['FUR']]], 'box': [1, 1], 'p': 0.135, 'slot': 'hit', 'over': 'c'},
                {'pick': [[1, ['RGB']]], 'box': [1, 1], 'p': 0.00075, 'slot': 'hit', 'over': 'c'},
                fixed([[1, ['CLS']]], [1, 2]), fixed([[1, ['AR']]], [3, 4]), fixed([[1, ['RR']]], [4, 5])]
        return slots, hits, None
    if k == 'A25':   # capture "25th": RR/RRR 4~5, one SR (0.5) or UR (0.4) in 90% of boxes
        slots = [['c', ['C'], 4], ['hit', ['C'], 1]]
        hits = sr_box([(0.5, g('SR')), (0.4, g('UR'))], p=0.9) + \
            [fixed([[70, g('RR')], [30, g('RRR')]], [4, 5])]
        return slots, hits, None

    if k == 'HIGH':
        slots = [['c', ['C'], 4], ['u', ['U', 'C'], 2], ['r', ['R', 'U', 'C'], 2], ['rr', ['R', 'U', 'C'], 1],
                 ['hit', ['R', 'U', 'C'], 1]]
        rr = lambda pick, n: fixed(pick, n, 'rr', 'r')
        if folder == 'sv4a':     # capture: RR 10, S 3, AR 1, SSR 1; SR/SAR/UR two-hit in 40% of boxes
            slots = [['c', ['C'], 4], ['u', ['U'], 2], ['r', ['R'], 1], ['shiny', ['R'], 1], ['rr', ['R'], 1],
                     ['hit', ['R'], 1]]
            hits = [fixed([[1, g('SSR')]], 1, 'hit', 'r'), fixed([[1, g('AR')]], 1, 'hit', 'r'),
                    fixed([[1, g('S')]], 3, 'shiny', 'r'), rr([[1, g('RR')]], 10),
                    {'pick': [[7000, g('SR')], [2500, g('SAR')], [900, g('UR')]], 'box': [1, 1], 'p': 0.40,
                     'slot': 'hit', 'over': 'r'}]
        elif folder == 'sv8a':   # capture: RR 10, ACE 1, SAR 1; SR/UR two-hit in 17.5% of boxes
            hits = [fixed([[1, g('SAR')]], 1, 'hit', 'r'), fixed([[1, g('ACE')]], 1, 'hit', 'r'),
                    rr([[1, g('RR')]], 10),
                    {'pick': [[7000, g('SR')], [900, g('UR')]], 'box': [1, 1], 'p': 0.175, 'slot': 'hit', 'over': 'r'}]
        elif folder == 's12a':   # capture: RR/RRR 10, AR 3, K 1, SAR 1, energy SR 1; support SR / UR two-hit 45%
            energy = [n for n, gr in cards.items() if gr == 'SR' and '에너지' in CARD_NAMES[n]]
            support = [n for n, gr in cards.items() if gr == 'SR' and n not in energy]
            ar = [n for n, gr in cards.items() if gr == 'AR' and n != 205]   # the Pikachu AR: god pack only
            hits = [fixed([[1, g('SAR')]], 1, 'hit', 'r'), fixed([[1, energy]], 1, 'hit', 'r'),
                    fixed([[1, g('K')]], 1, 'hit', 'r'), fixed([[1, ar]], 3, 'hit', 'r'),
                    rr([[1, g('RRR')]], 2), rr([[1, g('RR')]], 8),
                    {'pick': [[2750, support], [1750, g('UR')]], 'box': [1, 1], 'p': 0.45, 'slot': 'hit', 'over': 'r'}]
        elif folder == 's8b':    # capture: RR/RRR 10, CHR 3, CSR 1; SR / UR two-hit 47.5%
            hits = [fixed([[1, g('CSR')]], 1, 'hit', 'r'), fixed([[1, g('CHR')]], 3, 'hit', 'r'),
                    rr([[1, g('RRR')]], 3), rr([[1, g('RR')]], 7),
                    {'pick': [[3000, g('SR')], [1750, g('UR')]], 'box': [1, 1], 'p': 0.475, 'slot': 'hit', 'over': 'r'}]
        else:                    # m2a, capture: RR 10, AR 3, MA 1, item SR 1; Pokémon SAR / trainer SR, SAR / MUR two-hit
            trainer = sel('SR', False) + sel('SAR', False)
            hits = [fixed([[1, sel('SR', False) or g('SR')]], 1, 'hit', 'r'), fixed([[1, g('MA')]], 1, 'hit', 'r'),
                    fixed([[1, g('AR')]], 3, 'hit', 'r'), rr([[1, g('RR')]], 10),
                    {'pick': [[3500, sel('SAR', True)], [375, trainer], [150, g('MUR')]], 'box': [1, 1],
                     'p': 0.4025, 'slot': 'hit', 'over': 'r'}]
        return slots, hits, god(folder, cards)

    slots = ([['c', ['C'], 3], ['u', ['U'], 1], ['hit', ['R', 'U', 'C'], 1]] if n_cards == 5 else
             [['c', ['C'], n_cards - 3], ['u', ['U'], 2], ['hit', ['R', 'U', 'C'], 1]])
    if folder == 's10b':         # capture "Pokémon GO": RR 3, RRR 1, K 1; SR 0.70 + V SA 0.175, HR/UR 0.175; two-hit 12.5%
        hits = [fixed([[1, g('K')]], 1), fixed([[1, g('RRR')]], 1), fixed([[1, g('RR')]], 3)] + \
            sr_box([(0.875, g('SR')), (0.175 * 25 / 34, g('HR')), (0.175 * 9 / 34, g('UR'))], t=0.125)
    elif e == 'swsh' and k == 'ENH':   # capture: 30 packs, RR 4, RRR 2, K 1, CHR 3; SR .50 CSR .29 HR .175 UR .09
        hits = [fixed([[1, g('K')]], 1), fixed([[1, g('CHR')]], 3), fixed([[1, g('RRR')]], 2),
                fixed([[1, g('RR')]], 4)] + \
            sr_box([(0.50, g('SR')), (0.29, g('CSR')), (0.175, g('HR')), (0.09, g('UR'))], t=0.125)
    elif e == 'swsh':            # capture "소드&실드 30팩": RR 4, RRR 2; SR .70 + SA .25, HR .175 + HR SA .06, UR .09; 12.5%
        hits = [fixed([[1, g('RRR')]], 2), fixed([[1, g('RR', 'K')]], 4)] + \
            sr_box([(0.95, g('SR')), (0.235, g('HR')), (0.09, g('UR'))], t=0.125)
    elif e == 'mega':            # capture "메가 확장팩" / "파동시커": RR 4, AR 3, item SR 1; SR .70, SAR .29; MUR two-hit
        hits = [fixed([[1, sel('SR', False) or g('SR')]], 1), fixed([[1, g('AR')]], 3), fixed([[1, g('RR')]], 4)] + \
            sr_box([(0.70, sel('SR', True) or g('SR')), (0.29, g('SAR'))], [(0.03, g('MUR'))], t=0.175)
    elif folder == 'sv2a':       # capture "151": RR 4, AR 3; SR .675, SAR .25, UR .10; two-hit 17.5% (owner)
        hits = [fixed([[1, g('AR')]], 3), fixed([[1, g('RR')]], 4)] + \
            sr_box([(0.675, g('SR')), (0.25, g('SAR')), (0.10, g('UR'))], t=0.175)
    elif folder in ('sv11b', 'sv11w'):   # capture: RR 4, AR 4; SR .675, SAR .25; BWR two-hit; two-hit 17.5% (owner)
        hits = [fixed([[1, g('AR')]], 4), fixed([[1, g('RR')]], 4)] + \
            sr_box([(0.675, g('SR')), (0.25, g('SAR'))], [(0.0165, g('BWR'))], t=0.175)
    elif folder in ('sv9', 'sv9a', 'sv10'):   # capture "SV 후기": RR 4, AR 3; SR .70, SAR .275, UR .09; 17.5% (owner)
        hits = [fixed([[1, g('AR')]], 3), fixed([[1, g('RR')]], 4)] + \
            sr_box([(0.70, g('SR')), (0.275, g('SAR')), (0.09, g('UR'))], t=0.175)
    else:                        # capture "SV 확장팩" / "SV 강화 확장팩": RR 4, AR 3, ACE 1 (SV5 on); SR .70 SAR .25 UR .10
        ur = 0.09 if k == 'ENH' else 0.10
        hits = [fixed([[1, g('AR')]], 3), fixed([[1, g('RR')]], 4)] + \
            ([fixed([[1, g('ACE')]], 1)] if g('ACE') else []) + \
            sr_box([(0.70, g('SR')), (0.25, g('SAR')), (ur, g('UR'))], t=0.175)
    return slots, hits, god(folder, cards)


CARD_NAMES = {}


def god(folder, cards):
    """god packs: the Figma "갓팩 봉입" table. [[weight, [[cards, count], ...]], ...]: `count` different cards of `cards`
    (card numbers here; grades work too). A list as long as its count means exactly those cards."""
    by = lambda *gs: [n for n, gr in cards.items() if gr in gs]
    named = lambda gr, *names: [n for n, g in cards.items() if g == gr and CARD_NAMES[n].split(' ')[0] in names]
    if folder == 's8b':
        v = [[1, [[by('SR', 'CHR', 'CSR'), 10]]]]
    elif folder == 's12a':   # ① AR 5 + SAR 5   ② the nine connected ARs 201-209 (with the Pikachu AR) + 1 common
        v = [[1, [[[n for n in by('AR') if n != 205], 5], [by('SAR'), 5]]], [1, [[list(range(201, 210)), 9], [by('C'), 1]]]]
    elif folder == 'sv2a':   # two of the three Kanto starter lines (AR, AR, SAR each) + 1 common: one variant per pair
        lines = [[166, 167, 200], [168, 169, 201], [170, 171, 202]]
        v = [[1, [[lines[a] + lines[b], 6], [by('C'), 1]]] for a, b in ((0, 1), (0, 2), (1, 2))]
    elif folder == 'sv4a':
        v = [[1, [[by('AR'), 1], [by('S'), 6], [by('SSR'), 3]]]]
    elif folder == 'sv8a':   # ① full: Eevee + the eight evolutions, SAR (one of the two Eevee ex) + 1 common
        evo = named('SAR', '리피아', '부스터', '샤미드', '글레이시아', '쥬피썬더', '에브이', '님피아', '블래키')
        eevee = named('SAR', '이브이')
        # ② semi: three of those SARs + 7 commons ("미러" cards are not in the dex). ASSUMED: full 30%, semi 70%
        v = [[3, [[evo, 8], [eevee, 1], [by('C'), 1]]], [7, [[evo + eevee, 3], [by('C'), 7]]]]
    elif folder in ('sv11b', 'sv11w'):
        v = [[1, [[by('AR'), 6], [by('SAR'), 1]]]]
    elif folder == 'm2a':
        v = [[1, [[by('MA'), 5], [by('SAR'), 4], [by('AR'), 1]]]]
    else:
        return None
    return {'pp': GOD_PP[folder], 'variants': v}


def main():
    s = (ROOT / 'index.html').read_text(encoding='utf-8')
    arrays = {m.group(1): m.group(2) for m in re.finditer(r'const (\w+) = (\[\[.*?\]\]);', s)}
    sets = {m.group(1): (m.group(2), m.group(3)) for m in
            re.finditer(r"\{ id: '([\w-]+)', name: '([^']*)', date: '([^']*)'", s)}
    rows_by_set = {}
    for var, sid, folder in re.findall(r"addPrintedSet\((\w+), '([\w-]+)', '(\w+)'", s):
        if folder in KIND:
            rows_by_set[sid] = (folder, [(r[0], r[1], r[2], r[3]) for r in json.loads(arrays[var])])

    # 30th CELEBRATION: rows [n, code, name], grades as index.html's m6aGrade, plus the three RGB Mew cards
    def m6a_grade(n, name):
        return ('NRG' if n >= 169 else 'CLS' if n >= 136 else 'FUR' if n >= 134 else 'SAR' if n >= 124 else
                'AR' if n >= 104 else 'RR' if re.search(r'\sex$', name, re.I) else 'PIKA' if name == '피카츄' else 'REG')
    m6a = [(n, code if n < 169 else f'에너지 {n - 168}', name, m6a_grade(n, name)) for n, code, name in json.loads(arrays['M6A'])]
    m6a += [(166 + i, f'{c}/RGB', '뮤', 'RGB') for i, c in enumerate('RGB')]
    rows_by_set['960'] = ('m6a', m6a)

    packs, cards = [], {}
    for sid, (folder, rows) in rows_by_set.items():
        name, date = sets[sid]
        n_cards, price, box = shape(folder, date)
        keep = {}
        for n, code, cname, grade in rows:
            if grade == 'NRG' and folder != 'm6a':      # basic energies are only packed in 30th CELEBRATION
                continue
            img = (f'assets/cards/pokemon/m6a/rgb-{code[0].lower()}.jpg' if grade == 'RGB'
                   else f'assets/cards/pokemon/{folder}/{n:03d}.jpg')
            cards.setdefault(sid, {})[n] = {'code': code, 'name': cname, 'grade': grade, 'img': img}
            keep[n] = grade
        CARD_NAMES.clear()
        CARD_NAMES.update({n: c['name'] for n, c in cards[sid].items()})
        slots, hits, godp = recipe(folder, keep)
        # drop pick options the pack has no cards for, and hits left with none (a two-hit whose first hit went goes too);
        # `same` / `replaces` are then renumbered to the kept hits (a `replaces` whose target went is simply dropped)
        keep_i = [i for i, h in enumerate(hits) if any(o[1] for o in h['pick'])]
        keep_i = [i for i in keep_i if 'same' not in hits[i] or hits[i]['same'] in keep_i]
        remap = {old: new for new, old in enumerate(keep_i)}
        out = []
        for i in keep_i:
            h = {**hits[i], 'pick': [o for o in hits[i]['pick'] if o[1]]}
            for k in ('same', 'replaces'):
                if k in h:
                    if h[k] in remap:
                        h[k] = remap[h[k]]
                    else:
                        del h[k]
            out.append(h)
        hits = out
        for i, h in enumerate(hits):   # links point back to an earlier box hit
            for k in ('same', 'replaces'):
                if k in h:
                    t = hits[h[k]]
                    assert 'box' in t and (h[k] < i if k == 'same' else h[k] > i), (sid, i, k)
        assert sum(c for _, _, c in slots) == n_cards, (sid, folder)
        for _, parts in (godp or {}).get('variants', []):          # a god pack holds a full pack of cards
            assert sum(c for _, c in parts) == n_cards and all(len(o) >= c for o, c in parts), (sid, 'god')
        packs.append({'id': sid, 'folder': folder, 'name': name, 'date': date, 'kind': KIND[folder],
                      'kindName': KIND_NAME[KIND[folder]], 'cards': n_cards, 'price': price, 'box': box,
                      'jpOnly': folder in JP_ONLY, 'slots': slots, 'hits': hits, 'god': godp})
    packs.sort(key=lambda p: p['date'], reverse=True)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    missing = {c['grade'] for v in cards.values() for c in v.values()} - set(BUYBACK)
    assert not missing, f'no buyback price for {missing}'
    OUT.write_text(json.dumps({'game': 'pokemon', 'currency': 'G', 'newWindowMonths': 12, 'buyback': BUYBACK, 'packs': packs,
                               'cards': cards}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(f'{len(packs)} packs, {sum(len(v) for v in cards.values())} cards -> {OUT.relative_to(ROOT)}')


if __name__ == '__main__':
    main()
