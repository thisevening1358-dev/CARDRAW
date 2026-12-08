"""One Piece card lists for the dex, from the punk-records dataset (Japanese prints).

    python tools/onepiece_sync.py            # card list + any missing images
    python tools/onepiece_sync.py --no-images

Source: https://github.com/buhbbl/punk-records (japanese/data/<pack>.json, made with vegapull from
onepiece-cardgame.com). The card data and images are (c)Eiichiro Oda/Shueisha, Toei Animation, Bandai; punk-records'
own pipeline code is AGPL-3.0 and none of it is copied here.

Writes onepiece-cards.js (window.OP_CARDS: set id -> rows) and assets/cards/onepiece/<card id>.webp (400px wide).
The official images cannot be shown from another site (Cross-Origin-Resource-Policy: same-site), so they are kept here.
To add a pack: add it to PACKS below and to the One Piece sets in index.html, add its pack art, then rerun.
"""
import io, json, re, sys, time, unicodedata, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
import onepiece_promo_src  # noqa: E402  (where each promo card comes from)

ROOT = Path(__file__).resolve().parent.parent
DATA = 'https://raw.githubusercontent.com/buhbbl/punk-records/main/japanese/data/{}.json'
IMG = 'https://www.onepiece-cardgame.com/images/cardlist/card/{}.png'
OUT_JS = ROOT / 'onepiece-cards.js'
OUT_IMG = ROOT / 'assets' / 'cards' / 'onepiece'
# Korean names (tools/onepiece_ko.json): the user's override by card number, then the Korean official name by number, else by the Japanese name, else the
# hand translation in "manual" (a card not out in Korea). A name with none of them stops the run: add it to "manual".
KO = json.loads((ROOT / 'tools' / 'onepiece_ko.json').read_text(encoding='utf-8'))
norm = lambda s: re.sub(r'\s+', '', unicodedata.normalize('NFKC', s))
KO_JP = {norm(k): v for k, v in {**KO['by_jp'], **KO['manual']}.items()}


def ko_name(base, jp):
    name = KO['override'].get(base.upper()) or KO['by_code'].get(base.upper()) or KO_JP.get(norm(jp))
    assert name, f'no Korean name for {base} {jp}: add it to "manual" in tools/onepiece_ko.json'
    # the user's spelling: a Mr. or Miss (미스) name keeps its real name in brackets, one space before them
    if name.startswith(('Mr.', '미스')):
        name = re.sub(r'\s*\(', ' (', name)
    return name

# dex set id -> punk-records pack id
PACKS = {
    'op13': '550113', 'op14': '550114', 'op15': '550115', 'op16': '550116', 'op17': '550117', 'op18': '550118',
    'eb01': '550201', 'eb02': '550202', 'eb03': '550203', 'eb04': '550204', 'eb05': '550205',
    'prb01': '550301', 'prb02': '550302',
    'promo': '550901',
}
# printed rarity -> grade id (the OP grades in index.html's GRADES). A parallel (an id ending _p1, _p2...) of
# L/SEC/SR/R/UC/C gets its grade + 'P' (OPSECP: SEC-P); Special (SP cards) and Treasure Rare are always parallels and
# keep their own grade.
RARITY = {'Leader': 'OPL', 'SecretRare': 'OPSEC', 'SuperRare': 'OPSR', 'Rare': 'OPR', 'Uncommon': 'OPUC',
          'Common': 'OPC', 'Special': 'OPSP', 'TreasureRare': 'OPTR', 'Promo': 'OPPRO'}
SHORT = {'Leader': 'L', 'SecretRare': 'SEC', 'SuperRare': 'SR', 'Rare': 'R', 'Uncommon': 'UC', 'Common': 'C',
         'Special': 'SP', 'TreasureRare': 'TR', 'Promo': 'P'}
UA = {'User-Agent': 'Mozilla/5.0 (cardraw dex sync)'}
# The user's corrections, by set (codes as the dex shows them):
#   AS_PARALLEL: official ids of reprints (_r1, _r2) with manga art, graded as parallels (SEC-P, SR-P...). A reprint id
#     alone does not say parallel (many _r cards keep the original art), so each one is named here.
#   DROP: prints that are not real parallels of their card, which the set already lists under its own grade, and
#     duplicate prints of one card
AS_PARALLEL = {
    'prb01': {'OP01-120_r2', 'OP03-122_r1', 'OP05-119_r2', 'OP06-118_r1', 'EB01-006_r1', 'OP02-013_r1', 'OP04-083_r1',
              'OP05-069_r1', 'OP05-074_r2'},
}
DROP = {
    'prb01': {
        'P-014 P1', 'P-029 P2', 'P-053 P2', 'P-055 P2', 'ST12-014 P1', 'ST09-014 P1', 'ST07-007 P2', 'ST06-014 P1',
        'ST06-010 P1', 'ST04-016 P3', 'ST04-005 P4', 'ST03-013 P2', 'ST03-008 P7', 'ST03-005 P4', 'ST02-004 P3', 'ST01-014 P2',
        'ST01-006 P8', 'OP06-079 P1', 'OP06-068 P1', 'OP06-066 P1', 'OP06-064 P1', 'OP06-060 P1', 'OP04-095 P2', 'OP04-036 P1',
        'OP03-121 P4', 'OP04-029 P1', 'OP03-055 P2', 'OP06-114 P1', 'OP06-110 P1', 'OP06-100 P1', 'OP06-091 P1', 'OP06-056 P1',
        'OP06-038 P2', 'OP06-003 P1', 'OP05-117 P1', 'OP05-114 P2', 'OP05-081 P1', 'OP05-073 P1', 'OP05-010 P1', 'OP04-032 P1',
        'OP03-116 P2', 'OP03-094 P1', 'OP03-079 P2', 'OP03-060 P1', 'OP03-056 P1', 'OP02-117 P4', 'OP02-106 P4', 'OP02-015 P1',
        'OP01-052 P1', 'OP01-033 P2', 'OP01-029 P3', 'OP01-006 P1', 'OP06-067 P1', 'OP06-065 P1', 'OP06-036 P1', 'OP06-023 P1',
        'OP05-115 P1', 'OP05-105 P1', 'OP05-082 P1', 'OP05-057 P1', 'OP05-034 P2', 'OP05-015 P2', 'OP04-100 P3', 'OP04-089 P1',
        'OP04-056 P1', 'OP03-110 P2', 'OP03-089 P3', 'OP03-057 P1', 'OP03-003 P3', 'OP02-089 P1', 'OP02-018 P3', 'OP01-041 P2',
    },
    'promo': {'P-159 P1'},   # Weekly Shonen Jump #33's Luffy: the same card as P-159
}


def get(url):
    for attempt in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return r.read()
        except Exception:
            if attempt == 3:
                raise
            time.sleep(2 + attempt * 3)


def rows_for(set_id, cards):
    rows, seen = [], set()
    for c in cards:
        cid = c['id']
        m = re.fullmatch(r'(.+?)(?:_p(\d+))?', cid)
        base, par = m.group(1), m.group(2)
        rar = c['rarity']
        if set_id == 'promo':
            # the promo dex: P- numbered promos, then promo prints of pack and deck cards
            grade = 'OPPRO' if base.startswith('P-') else 'OPPRV'
        elif (par or cid in AS_PARALLEL.get(set_id, ())) and rar not in ('Special', 'TreasureRare'):
            grade = RARITY[rar] + 'P'
        else:
            grade = RARITY[rar]
        code = f'{base} P{par}' if par else base
        if code in DROP.get(set_id, ()):
            continue
        assert (set_id, code) not in seen, (set_id, code)   # the wishlist and owned marks key on set + code
        seen.add((set_id, code))
        label = SHORT[rar]
        rows.append([code, ko_name(base, c['name']), grade, label + '-P' if grade.endswith('P') and grade != 'OPSP' and set_id != 'promo' else label, cid,
                     c['name']])
    return rows


# Promo sources left out of the dex (as the user asked): every standard battle pack, the July issues' magazine
# extras below, and every meetup (交流会) except the four kept here.
MEET_KEEP = {'교류회 2025년 11월 개최 기념품', '교류회 2025년 7월 개최 기념품', '교류회 2024년 9월 개최 기념품',
             '교류회 2023년 9월 개최 기념품'}
MAG_DROP = ('최강 점프 7월호 부록', 'V점프 7월 특대호 부록')   # all years


def promo_dropped(r):
    kind, sub = r[6], r[7]
    return kind == 'op-sbp' or (kind == 'op-meet' and sub not in MEET_KEEP) or sub.startswith(MAG_DROP)


def main():
    images = '--no-images' not in sys.argv
    out, ids = {}, set()
    for set_id, pack in PACKS.items():
        cards = json.loads(get(DATA.format(pack)).decode('utf-8'))
        out[set_id] = rows_for(set_id, cards)
        ids.update(c['id'] for c in cards)
        print(set_id, len(out[set_id]))
    # promo cards also carry where they come from (the official card list's 入手情報): [kind, source, rank]
    src = onepiece_promo_src.sources(onepiece_promo_src.fetch(get))
    missing = [r[4] for r in out['promo'] if r[4] not in src]
    assert not missing, f'promo cards with no source on the official list: {missing}'
    for r in out['promo']:
        r.extend(src[r[4]])
    out['promo'] = [r for r in out['promo'] if not promo_dropped(r)]
    body = ',\n'.join(f'  {k}: [\n' + ',\n'.join('    ' + json.dumps(r, ensure_ascii=False) for r in v) + '\n  ]'
                      for k, v in out.items())
    OUT_JS.write_text(
        '// One Piece card lists (Japanese prints), generated by tools/onepiece_sync.py from the punk-records dataset\n'
        '// (github.com/buhbbl/punk-records, japanese/data). Do not edit by hand: rerun the script.\n'
        '// Card data and images (c)Eiichiro Oda/Shueisha, Toei Animation, Bandai.\n'
        '// set id -> [code, Korean name, grade, printed rarity, image id, Japanese name];\n'
        '// promo rows add [source kind, source name, source rank] (tools/onepiece_promo_src.py)\n'
        '// images at assets/cards/onepiece/<image id>.webp\n'
        f'window.OP_CARDS = {{\n{body}\n}};\n', encoding='utf-8', newline='\n')
    print('cards', sum(len(v) for v in out.values()), 'images', len(ids))
    if not images:
        return
    from PIL import Image
    OUT_IMG.mkdir(parents=True, exist_ok=True)
    todo = sorted(i for i in ids if not (OUT_IMG / f'{i}.webp').exists())
    print('to fetch', len(todo))
    failed = []

    def one(cid):
        try:
            im = Image.open(io.BytesIO(get(IMG.format(cid)))).convert('RGB')
            im = im.resize((400, round(im.height * 400 / im.width)), Image.LANCZOS)
            im.save(OUT_IMG / f'{cid}.webp', 'WEBP', quality=82, method=6)
        except Exception as e:
            failed.append((cid, str(e)[:80]))
        time.sleep(0.15)

    with ThreadPoolExecutor(3) as ex:
        for k, _ in enumerate(ex.map(one, todo), 1):
            if k % 100 == 0:
                print('  ', k, '/', len(todo), flush=True)
    print('failed', len(failed), failed[:20])


if __name__ == '__main__':
    main()
