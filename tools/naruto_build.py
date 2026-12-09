"""NARUTO CARD GAME (Bandai, out in Korea June 2027): the cards shown so far -> data/naruto-cards.json and
assets/cards/naruto/<id>.webp.

Not on sale yet, so there is no card list: the user saved each revealed card as an image named
"<name>, <number or 미정>, <where it was shown>, <date shown YYYY. MM. DD.>[, <rarity>].png"
(e.g. "우즈마키 나루토, N-001, 공식 사이트 룰 소개 & Gen Con 체험 덱, 2026. 07. 29.png"). This reads those names.

All cards go in one list, 'reveal' (index.html's only Naruto set: the dex opens straight on it, no pack rail),
grouped by the event that showed them (kind, as index.html PROMO_KINDS 'nr-*'). A card whose number is not out yet
(미정) gets 미정 01, 미정 02... so saved cards stay apart. Within a source, ORDER sets the order the user gave.

python -I tools/naruto_build.py "<folder of the images>"
"""
import hashlib
import json
import re
import sys
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / 'data' / 'naruto-cards.json'
IMG = ROOT / 'assets' / 'cards' / 'naruto'
# where it was shown -> kind (index.html PROMO_KINDS), newest event first
KINDS = [('뉴욕 코믹콘', 'nr-nycc'), ('Gen Con 2026', 'nr-gencon'), ('룰', 'nr-rule'), ('First Look', 'nr-trailer')]
FIX = [('공식사이트', '공식 사이트'), ('Gen Com', 'Gen Con')]   # slips in the file names
RARITY = {'코믹 레어': 'NRCR'}
# the order the user gave within a source (name, rarity); cards not listed keep number order after these
ORDER = {
    'First Look 트레일러 & 공식 사이트 갤러리 공개': [
        ('우즈마키 나루토', '코믹 레어'), ('우치하 사스케', '코믹 레어'), ('우즈마키 나루토', ''), ('우치하 사스케', ''),
        ('하루노 사쿠라', ''), ('지라이야', ''), ('츠나데', ''), ('오로치마루', ''), ('우치하 이타치', ''), ('우즈마키 보루토', '')],
    '공식 사이트 룰 소개 & Gen Con 체험 덱': [('우즈마키 나루토', ''), ('우치하 사스케', ''), ('가마분타', '')],
}


def main(folder):
    cards = []
    for f in sorted(Path(folder).glob('*.png')):
        parts = [p.strip() for p in f.stem.split(',')]
        name, code, src, date, rare = parts[0], parts[1], parts[2], parts[3], (parts[4] if len(parts) > 4 else '')
        for a, b in FIX:
            src = src.replace(a, b)
        y, m, d = re.findall(r'\d+', date)
        y = '2026' if y == '202' else y   # "202. 07. 30." in one name
        kind = next((k for key, k in KINDS if key in src), None)
        if not kind:
            sys.exit(f'no kind for {src!r}: add it to KINDS (and index.html PROMO_KINDS)')
        if rare and rare not in RARITY:
            sys.exit(f'unknown rarity {rare!r}: add it to RARITY (and index.html GRADES)')
        cid = hashlib.sha1(f.stem.encode()).hexdigest()[:12]
        IMG.mkdir(parents=True, exist_ok=True)
        out = IMG / f'{cid}.webp'
        if not out.exists():
            Image.open(f).convert('RGB').save(out, 'WEBP', quality=86, method=6)
        cards.append({'name': name, 'code': code, 'grade': RARITY.get(rare, ''), 'rarity': rare,
                      'img': f'assets/cards/naruto/{cid}.webp', 'kind': kind, 'sub': src,
                      'subRank': 0, 'revealed': f'{y}-{int(m):02d}-{int(d):02d}'})
    # as the dex shows them: by event (KINDS order) and source, then the user's ORDER, then numbered cards by
    # number before the ones without; 미정 then gets a running number in that order
    def place(c):
        o = ORDER.get(c['sub'], [])
        return o.index((c['name'], c['rarity'])) if (c['name'], c['rarity']) in o else len(o)
    kind_at = {k: i for i, (_, k) in enumerate(KINDS)}
    cards.sort(key=lambda c: (kind_at[c['kind']], c['sub'], place(c), c['code'] == '미정', c['code'], c['name'], c['rarity']))
    k = 0
    for c in cards:
        if c['code'] == '미정':
            k += 1
            c['code'] = f'미정 {k:02d}'
    OUT.write_text(json.dumps({'packs': {'reveal': cards}}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(len(cards), 'cards -> data/naruto-cards.json')


if __name__ == '__main__':
    main(sys.argv[1])
