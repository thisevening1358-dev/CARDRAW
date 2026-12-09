"""Wuthering Waves: Battle (명조: 배틀, UCP) Korean card list -> data/wuwa-cards.json and assets/cards/wuwa/<id>.webp.

Source: the official Korean card search (wwcg.ucp-jp.com/kr), whose page reads mc-api.ucp-jp.com/api/web/card/list
and /card/info with the header x-lang: ko-kr. The list gives id, code, name and image; the rarity and where a card
comes from ("obtain") are only in each card's info, so every card is read once (cached in ref/wuwa/info.json;
--refresh reads them again).

Packs (index.html's wuwa sets): bp01 (booster pack 1) and promo (PR prints and TP01). Starter decks (SD01, SD02)
are left out, as for every game in the dex: a card that comes only in one is skipped, one reprinted in a booster
stays in that booster's list. The same
print number can come at several rarities (BP01-001 at ★★★, ★★★★, ★★★★★): the commonest keeps the number, the
others become BP01-001 P1, P2... so saved cards stay apart.

python -I tools/wuwa_sync.py [--refresh] [--no-images]
"""
import json
import sys
import time
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / 'ref' / 'wuwa'
OUT = ROOT / 'data' / 'wuwa-cards.json'
IMG = ROOT / 'assets' / 'cards' / 'wuwa'
API = 'https://mc-api.ucp-jp.com/api/web/card/'
HEAD = {'x-lang': 'ko-kr', 'User-Agent': 'Mozilla/5.0 (cardraw dex sync)'}

# printed rarity -> grade id (index.html GRADES)
GRADE = {'★': 'WW1', '★★': 'WW2', '★★★': 'WW3', '★★★★': 'WW4', '★★★★★': 'WW5',
         'PR★★': 'WWPR2', 'PR★★★': 'WWPR3', 'PR★★★★': 'WWPR4'}
# promo source (the info's "obtain") -> [kind (index.html PROMO_KINDS), source line, rank (lower first)]
PROMO_SRC = {
    'TP01': ['ww-pack', '프로모션 팩 TP01', 0],
    '비기너즈 컬렉션 기프트 박스': ['ww-product', '비기너즈 컬렉션 기프트 박스', 1],
    '매장 대회 우승': ['ww-league', '매장 대회 우승', 2],
    '테마 대회·카멜리아 우승': ['ww-league', '테마 대회·카멜리아 우승', 3],
    '': ['ww-booster', '부스터 팩 프로모', 9],   # the official search leaves these blank: booster pack promos (user)
}
PACKS = ['bp01']
SKIP = {'sd01', 'sd02'}   # starter decks: not in the dex


def get(url):
    for k in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=HEAD), timeout=30) as r:
                return r.read()
        except Exception:
            if k == 3:
                raise
            time.sleep(2 * (k + 1))


def fetch(refresh):
    CACHE.mkdir(parents=True, exist_ok=True)
    f = CACHE / 'info.json'
    old = {} if refresh or not f.exists() else {c['id']: c for c in json.loads(f.read_text(encoding='utf-8'))}
    rows, page = [], 1
    while True:
        d = json.loads(get(f'{API}list?page={page}'))['data']
        rows += d['list']
        if not d['has_more']:
            break
        page += 1
        time.sleep(0.3)
    info = []
    for r in rows:
        if r['id'] not in old:
            old[r['id']] = json.loads(get(f'{API}info?id={r["id"]}'))['data']
            time.sleep(0.15)
        info.append(old[r['id']])
    f.write_text(json.dumps(info, ensure_ascii=False, indent=1), encoding='utf-8')
    return info


def build(info, images=True):
    packs = {p: [] for p in PACKS + ['promo']}
    for c in info:
        rare = c['rarity_name']
        if rare not in GRADE:
            sys.exit(f'unknown rarity {rare!r} on {c["code"]}: add it to GRADE (and index.html GRADES)')
        card = {'name': c['name'], 'code': c['code'], 'grade': GRADE[rare], 'rarity': rare.replace('★', '☆'),   # shown as outline stars
                'img': f'assets/cards/wuwa/{c["id"]}.webp', '_url': c['img'],
                # whose card it is: a character card's own name, an action card's character ('일반' for none)
                '_who': c['name'] if c['card_type'] != 'action' else (c['character_name'] or '일반')}
        src = c['obtain'] or ''
        if rare.startswith('PR') or src in PROMO_SRC:
            if src not in PROMO_SRC:
                sys.exit(f'unknown promo source {src!r} on {c["code"]}: add it to PROMO_SRC')
            kind, sub, rank = PROMO_SRC[src]
            packs['promo'].append({**card, 'kind': kind, 'sub': sub, 'subRank': rank})
            continue
        for p in src.replace(' ', '').split('、'):
            if p.lower() in SKIP:
                continue
            if p.lower() not in packs:
                sys.exit(f'unknown product {p!r} on {c["code"]}')
            packs[p.lower()].append(dict(card))
    stars = lambda c: (c['rarity'].startswith('PR'), len(c['rarity']))   # fewer stars first
    for p, cards in packs.items():
        cards.sort(key=lambda c: (c['code'], stars(c)))
        seen = {}
        for c in cards:   # same number at another rarity: P1, P2... (the commonest keeps the plain number)
            n = seen.get(c['code'], 0)
            seen[c['code']] = n + 1
            if n:
                c['code'] = f'{c["code"]} P{n}'
        # the dex shows a pack by grade, each grade in this order: a character's cards together (characters in the
        # order they first come in the pack, '일반' last), then by number
        first = {}
        for c in cards:
            first.setdefault(c['_who'], len(first))
        rank = lambda c: len(first) if c['_who'] == '일반' else first[c['_who']]
        cards.sort(key=lambda c: (rank(c), c['code'].split(' ')[0], stars(c)))
    if images:
        IMG.mkdir(parents=True, exist_ok=True)
        for cards in packs.values():
            for c in cards:
                f = ROOT / c['img']
                if not f.exists():
                    f.write_bytes(get(c['_url']))
                    time.sleep(0.1)
    for cards in packs.values():
        for c in cards:
            del c['_url'], c['_who']
    OUT.write_text(json.dumps({'packs': packs}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(' '.join(f'{p} {len(c)}' for p, c in packs.items()), '-> data/wuwa-cards.json')


if __name__ == '__main__':
    build(fetch('--refresh' in sys.argv), images='--no-images' not in sys.argv)
