"""Build the CARDRAW card game's Pokémon pack table: data/game/pokemon-packs.json.

One source of truth for the game's packs: price, cards per pack, packs per box, the slot layout, the box guarantees
(확정 봉입) and god packs. The server (supabase/005_game_packs.sql, made by tools/game_seed.py) and the simulation
(tools/game_sim.py) both read this file, so the odds the server uses are the ones that were simulated.

Cards come from the Korean Pokémon dex in index.html: the `const NAME = [[n, code, name, grade, illus], ...]` rows passed
to addPrintedSet, plus 30th CELEBRATION, which index.html builds by hand. Only code is read, never the image folders.
A card is keyed by set id + number (n), never by its printed code (Inferno X and Nihil Zero both print /080 numbers).

Figures from the site owner, 2026-12-18: list prices (1 won = 1 G), cards per pack, packs per box, box guarantees, god
packs (1.2% a pack, only the packs in the Figma "갓팩 봉입" table), RGB as the rarest card at 0.85% a pack with every other
top-tier card a little above it. Values marked ASSUMED below are defaults the owner has not confirmed.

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
             replaces  index of a box hit this one takes the place of (a top card instead of the box's SR+ card)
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

TOP = ['UR', 'MUR', 'BWR']       # top tier outside the anniversary packs
TOP_PP = 0.009                   # a top-tier card: 0.9% a pack, just above RGB's 0.85%
GOD_PP = 0.012


def era(folder):
    return 'mega' if folder.startswith('m') else 'sv' if folder.startswith('sv') else 'swsh'


def shape(folder, date):
    """(cards per pack, price G, packs per box)"""
    k = KIND[folder]
    if k == 'EXP':
        if folder in EARLY_ENH:
            return 5, 1000, 30   # ASSUMED: 이브이 히어로즈 priced like a 1,000 G expansion pack
        return 5, 1500 if date >= NEW_PRICE_FROM else 1000, 30
    if k == 'ENH':
        return (6, 2500, 20) if era(folder) == 'swsh' else (7, 2500, 20)
    return {'HIGH': (10, 5000, 10), 'A25': (5, 2500, 16), 'A30': (6, 3500, 20)}[k]


def recipe(folder, cards):
    """(slots, hits, god) for one pack. cards: {n: grade}"""
    have = set(cards.values())
    g = lambda *gs: [x for x in gs if x in have]          # keep the grades this pack has
    top = {'pick': [[1, g(*TOP)]], 'pp': TOP_PP, 'slot': 'hit', 'over': 'c'}
    top_x = {**top, 'replaces': 1}     # "SR 이상 1장 (택1)": a top card takes the place of the box's SR+ card (hits[1])
    k, e = KIND[folder], era(folder)
    n_cards = shape(folder, '0000')[0]
    srp = lambda w_sr, w_sar: [[w_sr, g('SR', 'CSR')], [w_sar, g('SAR', 'HR')]]   # "SR 이상 1장" (top tier rolls apart)

    if k == 'A30':
        slots = [['c', ['REG'], 3], ['pika', ['PIKA'], 1], ['nrg', ['NRG'], 1], ['hit', ['REG'], 1]]
        hits = [{'pick': [[1, ['RGB']]], 'pp': 0.0085, 'slot': 'hit', 'over': 'c'},
                {'pick': [[1, ['FUR']]], 'pp': 0.012, 'slot': 'hit', 'over': 'c'},          # ASSUMED: FUR 1.2% a pack
                {'pick': [[1, ['SAR']]], 'box': [1, 1], 'slot': 'hit', 'over': 'c'},
                {'pick': [[1, ['CLS']]], 'box': [2, 2], 'slot': 'hit', 'over': 'c'},
                {'pick': [[1, ['AR']]], 'box': [4, 4], 'slot': 'hit'},
                {'pick': [[1, ['RR']]], 'box': [5, 5], 'slot': 'hit'}]
        return slots, hits, None
    if k == 'A25':
        slots = [['c', ['C'], 4], ['hit', ['C'], 1]]
        hits = [top_x, {'pick': [[1, g('SR')]], 'box': [1, 1], 'slot': 'hit', 'over': 'c'},
                {'pick': [[70, g('RR')], [30, g('RRR')]], 'box': [4, 5], 'slot': 'hit'}]
        return slots, hits, None

    if k == 'HIGH':
        slots = [['c', ['C'], 4], ['u', ['U', 'C'], 2], ['r', ['R', 'U', 'C'], 2], ['rr', ['R', 'U', 'C'], 1],
                 ['hit', ['R', 'U', 'C'], 1]]
        if folder == 'sv4a':   # ASSUMED: one shiny (S) in every pack
            slots = [['c', ['C'], 4], ['u', ['U'], 2], ['r', ['R'], 1], ['shiny', ['S'], 1], ['rr', ['R'], 1],
                     ['hit', ['R'], 1]]
        exclude_ar = [205] if folder == 's12a' else []     # the Pikachu AR only comes in the s12a god pack
        ar = [n for n, gr in cards.items() if gr in ('AR', 'MA') and n not in exclude_ar]
        if folder == 's8b':    # ASSUMED: V 5 + VMAX 3 a box
            hits = [top, {'pick': [[1, g('CSR')]], 'box': [1, 1], 'slot': 'hit'},
                    {'pick': [[1, g('CHR')]], 'box': [3, 3], 'slot': 'hit'},
                    {'pick': [[1, g('SR')]], 'box': [1, 1], 'p': 0.25, 'slot': 'r', 'same': 1},
                    {'pick': [[1, g('RRR')]], 'box': [3, 3], 'slot': 'rr', 'over': 'r'},
                    {'pick': [[1, g('RR')]], 'box': [5, 5], 'slot': 'rr', 'over': 'r'}]
        elif folder == 's12a':  # ASSUMED: V 6 + VSTAR 2 a box
            energy = [n for n, gr in cards.items() if gr == 'SR' and '에너지' in CARD_NAMES[n]]
            support = [n for n, gr in cards.items() if gr == 'SR' and n not in energy]
            hits = [top, {'pick': [[1, g('SAR')]], 'box': [1, 1], 'slot': 'hit'},
                    {'pick': [[1, energy]], 'box': [1, 1], 'slot': 'hit'},
                    {'pick': [[1, g('K')]], 'box': [1, 1], 'slot': 'hit'},
                    {'pick': [[1, ar]], 'box': [3, 3], 'slot': 'hit'},
                    {'pick': [[1, support]], 'box': [1, 1], 'p': 0.25, 'slot': 'r', 'same': 1},
                    {'pick': [[1, g('RRR')]], 'box': [2, 2], 'slot': 'rr', 'over': 'r'},
                    {'pick': [[1, g('RR')]], 'box': [6, 6], 'slot': 'rr', 'over': 'r'}]
        elif folder == 'sv8a':  # owner 2026-12-18: SAR 1 + RR (ex) 8~10, two-hit with a trainer SR or SAR (UR: the top hit)
            hits = [top, {'pick': [[1, g('SAR')]], 'box': [1, 1], 'slot': 'hit'},
                    {'pick': srp(70, 30), 'box': [1, 1], 'p': 0.25, 'slot': 'r', 'same': 1},
                    {'pick': [[1, g('RR', 'ACE')]], 'box': [8, 10], 'slot': 'rr', 'over': 'r'}]
        else:                   # sv4a, m2a: SAR or SSR 1 + AR 3 + RR 7~9, two-hit in 25% of boxes
            hits = [top, {'pick': [[1, g('SAR', 'SSR')]], 'box': [1, 1], 'slot': 'hit'},
                    {'pick': [[1, ar]], 'box': [3, 3], 'slot': 'hit'},
                    {'pick': srp(70, 30), 'box': [1, 1], 'p': 0.25, 'slot': 'r', 'same': 1},
                    {'pick': [[1, g('RR', 'ACE')]], 'box': [7, 9], 'slot': 'rr', 'over': 'r'}]
        return slots, hits, god(folder, cards)

    slots = ([['c', ['C'], 3], ['u', ['U'], 1], ['hit', ['R', 'U', 'C'], 1]] if n_cards == 5 else
             [['c', ['C'], n_cards - 3], ['u', ['U'], 2], ['hit', ['R', 'U', 'C'], 1]])
    if e == 'swsh' and k == 'ENH':      # late 20-pack enhanced box: RR ~4, RRR 2, CHR 3, K 1, SR+ 1
        hits = [top_x, {'pick': srp(70, 30), 'box': [1, 1], 'slot': 'hit'},
                {'pick': [[1, g('K')]], 'box': [1, 1], 'slot': 'hit'},
                {'pick': [[1, g('CHR')]], 'box': [3, 3], 'slot': 'hit'},
                {'pick': [[1, g('RRR')]], 'box': [2, 2], 'slot': 'hit'},
                {'pick': [[1, g('RR')]], 'box': [3, 5], 'slot': 'hit'}]
    elif e == 'swsh':                   # expansion (and 이브이 히어로즈): RR 4~5, RRR 2, SR+ 1
        hits = [top_x, {'pick': srp(70, 30), 'box': [1, 1], 'slot': 'hit'},
                {'pick': [[1, g('RRR')]], 'box': [2, 2], 'slot': 'hit'},
                {'pick': [[1, g('RR', 'K')]], 'box': [4, 5], 'slot': 'hit'}]
    else:                               # Scarlet & Violet / MEGA: RR 4, AR 3 (enhanced 3~4), SR+ 1
        hits = [top_x, {'pick': srp(70, 30), 'box': [1, 1], 'slot': 'hit'},
                {'pick': [[1, g('AR')]], 'box': [3, 4] if k == 'ENH' else [3, 3], 'slot': 'hit'},
                {'pick': [[1, g('RR', 'ACE')]], 'box': [4, 4], 'slot': 'hit'}]
        if e == 'mega' and k == 'EXP':  # two-hit: an SAR/top card next to the SR in the same pack, ASSUMED 10% of boxes
            hits.insert(2, {'pick': [[70, g('SAR')], [30, g(*TOP)]], 'box': [1, 1], 'p': 0.10, 'slot': 'c', 'same': 1})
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
    return {'pp': GOD_PP, 'variants': v}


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
