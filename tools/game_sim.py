"""Open CARDRAW game packs offline: a check of data/game/pokemon-packs.json and the reference for the SQL engine.

The SQL engine (supabase/004_game.sql, open_box) does the same steps, so what this script measures is what players get:
  1. Every pack in a box starts as random cards of its slots' grades.
  2. Each pack may be a god pack (god.pp); its parts are drawn without repeats; god packs take no other hits.
  3. Hits are placed in order. A box hit puts randint(box) cards (only if a roll under p passes) into distinct packs
     that still have room in its slot (else its `over` slot); if packs run short (god packs), a second pass over the
     same packs places the rest. A pp hit rolls once per pack. A `same` hit goes into a
     pack that already holds the hit it names. A `replaces` hit's cards are taken off the count of the hit it names.
  4. A single pack is one random pack of a freshly made box, so pack and box odds agree.

Run: python tools/game_sim.py [boxes per pack, default 2000] [--seed N]
"""
import json
import random
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / 'data' / 'game' / 'pokemon-packs.json').read_text(encoding='utf-8'))


class Pack:
    def __init__(self, p):
        self.p = p
        self.cards = DATA['cards'][p['id']]
        self.by_grade = {}
        for n, c in self.cards.items():
            self.by_grade.setdefault(c['grade'], []).append(int(n))

    def pool(self, opt):
        """grades or card numbers -> card numbers"""
        return [n for g in opt for n in self.by_grade.get(g, [])] if isinstance(opt[0], str) else list(opt)

    def pick(self, rng, options):
        total = sum(w for w, _ in options)
        r = rng.random() * total
        for w, opt in options:
            r -= w
            if r < 0:
                break
        return rng.choice(self.pool(opt))

    def base(self, rng, grades):
        g = next(x for x in grades if x in self.by_grade)
        return rng.choice(self.by_grade[g])

    def open_box(self, rng):
        p = self.p
        packs = [{k: [self.base(rng, gs) for _ in range(c)] for k, gs, c in p['slots']} for _ in range(p['box'])]
        used = [Counter() for _ in packs]       # slot -> cards already replaced by hits
        cap = {k: c for k, _, c in p['slots']}
        god = [bool(p['god']) and rng.random() < p['god']['pp'] for _ in packs]
        for i, is_god in enumerate(god):
            if is_god:
                w = [v[0] for v in p['god']['variants']]
                _, parts = rng.choices(p['god']['variants'], weights=w)[0]
                packs[i] = {'god': [c for opt, cnt in parts for c in rng.sample(self.pool(opt), cnt)]}
        placed = [[] for _ in p['hits']]        # hit index -> pack indexes it went into
        self.short = 0                          # box cards that found no room (must stay 0)

        def put(h, i):
            for slot in (h['slot'], h.get('over')):
                if slot and used[i][slot] < cap[slot]:
                    packs[i][slot][used[i][slot]] = self.pick(rng, h['pick'])
                    used[i][slot] += 1
                    return True
            return False

        for hi, h in enumerate(p['hits']):
            if 'pp' in h:
                for i in range(len(packs)):
                    if not god[i] and rng.random() < h['pp'] and put(h, i):
                        placed[hi].append(i)
                continue
            if 'p' in h and rng.random() >= h['p']:
                continue
            n = rng.randint(*h['box'])
            n -= sum(len(placed[j]) for j, x in enumerate(p['hits']) if x.get('replaces') == hi)
            if 'same' in h:
                order = [i for i in placed[h['same']] if not god[i]]
            else:
                order = [i for i in range(len(packs)) if not god[i]]
            rng.shuffle(order)
            if 'same' not in h:
                order += order   # second pass: when god packs leave too few packs, a pack may take a second card
            for i in order:
                if n <= 0:
                    break
                if put(h, i):
                    placed[hi].append(i)
                    n -= 1
            if 'same' not in h:
                self.short += max(n, 0)
        return [(god[i], [c for cs in pk.values() for c in cs]) for i, pk in enumerate(packs)]


def tier(grade):
    for t, gs in {'TOP': ('UR', 'MUR', 'BWR', 'FUR', 'RGB'), 'SAR': ('SAR', 'HR', 'SSR'), 'SR': ('SR', 'CSR'),
                  'AR': ('AR', 'CHR', 'MA', 'S', 'CLS', 'K'), 'RR': ('RR', 'RRR', 'ACE')}.items():
        if grade in gs:
            return t
    return None


def main():
    boxes = int(next((a for a in sys.argv[1:] if a.isdigit()), 2000))
    seed = int(sys.argv[sys.argv.index('--seed') + 1]) if '--seed' in sys.argv else 20261218
    rng = random.Random(seed)
    fails = []
    print(f'{boxes} boxes a pack, seed {seed}. Per box: min~max of each tier (god packs left out); top / god per pack')
    rgb_n = rgb_packs = 0
    for p in DATA['packs']:
        pk = Pack(p)
        lo, hi, top_packs, god_packs, packs, bad, short = {}, {}, 0, 0, 0, 0, 0
        fixed_god = [[opt for opt, cnt in parts if len(opt) == cnt]          # per variant: lists that must come whole
                     for _, parts in (p['god'] or {}).get('variants', [])]
        sold = 0
        for _ in range(boxes):
            box = pk.open_box(rng)
            short += pk.short
            sold += sum(DATA['buyback'][pk.cards[str(c)]['grade']] for _, cs in box for c in cs)
            cnt = Counter()
            for is_god, cards in box:
                packs += 1
                god_packs += is_god
                bad += len(cards) != p['cards']
                if p['id'] == '506' and 205 in cards and not (is_god and set(range(201, 210)) <= set(cards)):
                    fails.append('s12a: Pikachu AR 205 outside its god pack')
                if is_god:
                    if len(set(cards)) != len(cards) and not any(pk.cards[str(c)]['grade'] in ('C', 'U') for c in cards):
                        fails.append(f"{p['id']}: repeated card in a god pack")
                    if fixed_god and not any(all(set(l) <= set(cards) for l in v) for v in fixed_god):
                        fails.append(f"{p['id']}: god pack matches no variant")
                    continue
                ts = [tier(pk.cards[str(c)]['grade']) for c in cards]
                top_packs += 'TOP' in ts
                if p['id'] == '960':
                    rgb = any(pk.cards[str(c)]['grade'] == 'RGB' for c in cards)
                    rgb_n += rgb
                    rgb_packs += 1
                cnt.update(t for t in ts if t)
            for t in ('RR', 'AR', 'SR', 'SAR', 'TOP'):
                lo[t] = min(lo.get(t, 99), cnt[t])
                hi[t] = max(hi.get(t, 0), cnt[t])
        if bad:
            fails.append(f"{p['id']}: {bad} packs of the wrong size")
        if sold / packs >= p['price']:   # selling what a pack gives must never pay for the pack (no gold loop)
            fails.append(f"{p['id']}: a pack sells back for {sold / packs:.0f} G, more than its {p['price']} G")
        if short:
            fails.append(f"{p['id']}: {short} box cards found no room")
        gp = p['god']['pp'] if p['god'] else 0
        sd = (gp * (1 - gp) / packs) ** 0.5
        if abs(god_packs / packs - gp) > 3 * sd + 1e-9:
            fails.append(f"{p['id']}: god {god_packs / packs:.4f} vs {gp}")
        span = ' '.join(f'{t} {lo[t]}~{hi[t]}' for t in ('RR', 'AR', 'SR', 'SAR', 'TOP'))
        print(f"{p['id']:>4} {p['name'][:12]:<12} {p['kindName']:<7} {span}   top {100 * top_packs / packs:.2f}%"
              f"  god {100 * god_packs / packs:.2f}%  sells back {100 * sold / packs / p['price']:.0f}%")
    r = rgb_n / rgb_packs
    want = next(h['p'] for h in next(x for x in DATA['packs'] if x['id'] == '960')['hits']
                if h['pick'] == [[1, ['RGB']]]) / 20      # one RGB in that share of 20-pack boxes (capture, 2026-12-19)
    sd = (want * (1 - want) / rgb_packs) ** 0.5
    print(f'RGB (30th) {100 * r:.4f}% a pack over {rgb_packs} packs (target {100 * want:.4f}%, 3 sigma {300 * sd:.4f}%)')
    if abs(r - want) > 3 * sd + 1e-9:
        fails.append('RGB rate off')
    print('PASS' if not fails else 'FAIL\n  ' + '\n  '.join(sorted(set(fails))))
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()
