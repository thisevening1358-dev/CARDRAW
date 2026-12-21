"""Union Arena card lists for the dex, from the official Japanese card list (Japanese prints, Korean names).

    python tools/ua_sync.py --fetch          # read the official lists (into ref/ua/), then build
    python tools/ua_sync.py                  # build from ref/ua/: card lists + any missing images
    python tools/ua_sync.py --no-images
    python tools/ua_sync.py --allow-missing  # keep the Japanese name where tools/ua_ko.json has none yet

Source (no key, no third-party dataset): unionarena-tcg.com/jp/cardlist/ - the search form (POST series=<id>) lists a
pack's prints (number, name, image); each print's detail_iframe.php gives its rarity, parallels included (R★, SR★★★).
Copies of what was read go to ref/ua/ (ignored by git). Card data and images (c)BANDAI and each title's rights holders.

Korean names: Union Arena is not out in Korean, so every card name is in tools/ua_ko.json (Japanese name -> Korean,
written from each title's Korean release). A name missing there stops the build and is listed (--allow-missing: keep
the Japanese name for now).

Writes data/ua/<set>.json (one pack: what the dex reads when that pack opens), data/ua/index.json (each pack's card
count per grade, for my page) and assets/cards/ua/<set>/<print>.webp (400px wide, as the other games' cards).
To add a pack: add it to PACKS and to the Union Arena sets in index.html, add its pack art, --fetch, fill ua_ko.json.
"""
import io, json, re, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KO_FILE = ROOT / 'tools' / 'ua_ko.json'
OUT_DIR = ROOT / 'data' / 'ua'
OUT_IMG = ROOT / 'assets' / 'cards' / 'ua'
CACHE = ROOT / 'ref' / 'ua'
UA = {'User-Agent': 'Mozilla/5.0 (cardraw dex sync)'}
BASE = 'https://www.unionarena-tcg.com/jp/cardlist/'

# dex set id -> the card search's series id
PACKS = {
    'upd-1': 570159, 'dgm-1': 570158, 'ex-mgs': 570218, 'mgs-1': 570142, 'ex-rez': 570217, 'rez-1': 570140, 'stg-1': 570157,
    'ex-blc-3': 570215, 'ex-blc': 570207, 'ttg-1': 570156, 'imc-1': 570155, 'mst-1': 570154, 'iys-1': 570150,
    'csm-1': 570153, 'kjn-1': 570152, 'slg-1': 570151, 'mss-1': 570149, 'kgd-1': 570148, 'tkg-1': 570147,
    'kgr-1': 570146, 'tlr-1': 570145, 'eva-1': 570144, 'smd-1': 570143, 'rnk-1': 570141, 'ex-aot': 570210,
    'aot-1': 570123, 'kin-1': 570139, 'fma-1': 570137, 'opm-1': 570135, 'cgd-1': 570134, 'ngr-1': 570133,
    'ex-tsk': 570209, 'tsk-1': 570107, 'rly-1': 570126, 'ex-mha': 570206, 'mha-1': 570110, 'bcv-1': 570120,
    'ex-jjk': 570204, 'jjk-1': 570102, 'ex-htr': 570201, 'htr-1': 570103,
}
# printed rarity (stars as S) -> grade id in index.html's GRADES: 'UA' + it. Action point cards print none: 'AP'.
grade_of = lambda rare: 'UA' + (rare.replace('★', 'S') or 'AP')


def get(url, data=None, tries=4):
    for k in range(tries):
        try:
            req = urllib.request.Request(url, data=urllib.parse.urlencode(data).encode() if data else None, headers=UA)
            with urllib.request.urlopen(req, timeout=60) as r:
                return r.read()
        except Exception:
            if k == tries - 1:
                raise
            time.sleep(2 * (k + 1))


def listing(series):
    h = get(BASE + 'index.php?search=true', {'series': series}).decode('utf-8')
    return re.findall(r'card_no=([^"]+)"><img[^>]*data-src="([^"?]+)[^"]*" alt="\S+ ([^"]*)"', h)


def rarity(no):
    h = get(BASE + 'detail_iframe.php?card_no=' + urllib.parse.quote(no, safe='/')).decode('utf-8')
    time.sleep(0.15)
    base = no.split('_')[0]
    t = re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', h))
    m = re.search(re.escape(base) + r' (\S+) カード画像', t)
    return m.group(1) if m else ''


def fetch(only=None):
    CACHE.mkdir(parents=True, exist_ok=True)
    for set_id, series in PACKS.items():
        if only and set_id not in only:
            continue
        rows = listing(series)
        with ThreadPoolExecutor(3) as ex:
            rares = list(ex.map(rarity, [r[0] for r in rows]))
        cards = [{'no': no, 'img': img, 'jp': name, 'rare': rare} for (no, img, name), rare in zip(rows, rares)]
        (CACHE / f'{set_id}.json').write_text(json.dumps(cards, ensure_ascii=False, indent=1), encoding='utf-8')
        print(set_id, len(cards), flush=True)


def fetch_image(job):
    url, path = job
    from PIL import Image
    try:
        im = Image.open(io.BytesIO(get(url))).convert('RGB')
        im = im.resize((400, round(im.height * 400 / im.width)), Image.LANCZOS)
        path.parent.mkdir(parents=True, exist_ok=True)
        im.save(path, 'WEBP', quality=82, method=6)
        return None
    except Exception as e:
        return f'{path.name}: {str(e)[:60]}'


def build(images=True, allow_missing=False):
    ko = json.loads(KO_FILE.read_text(encoding='utf-8')) if KO_FILE.exists() else {}
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    index, missing, jobs = {}, {}, []
    for set_id in PACKS:
        cards = json.loads((CACHE / f'{set_id}.json').read_text(encoding='utf-8'))
        rows = []
        for c in cards:
            name = ko.get(c['jp'])
            if name is None:
                missing.setdefault(c['jp'], set_id)
                name = c['jp']
            no = c['no']
            code =re.sub(r'_p(\d+)$', r' P\1', no)   # parallels after their number, as One Piece's (UA58BT/DGM-1-003 P1)
            file = no.replace('/', '_')
            path = OUT_IMG / set_id / f'{file}.webp'
            # rarity as the dex shows it: outline stars (☆) for the printed ★
            rows.append({'code': code, 'name': name, 'jp': c['jp'], 'grade': grade_of(c['rare']),
                         'rarity': (c['rare'] or 'AP').replace('★', '☆'), 'img': f'assets/cards/ua/{set_id}/{file}.webp'})
            if not path.exists():
                jobs.append(('https://www.unionarena-tcg.com' + c['img'], path))
        assert len({r['code'] for r in rows}) == len(rows), f'{set_id}: one code twice'
        (OUT_DIR / f'{set_id}.json').write_text(json.dumps({'cards': rows}, ensure_ascii=False, separators=(',', ':')),
                                                encoding='utf-8')
        count = {}   # by the label my page shows (the printed rarity), as data/ws/index.json
        for r in rows:
            count[r['rarity']] = count.get(r['rarity'], 0) + 1
        index[set_id] = {'total': len(rows), 'grades': count}
    (OUT_DIR / 'index.json').write_text(json.dumps(index, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    if missing and not allow_missing:
        (ROOT / 'tools' / 'ua_ko_missing.json').write_text(
            json.dumps(missing, ensure_ascii=False, indent=1), encoding='utf-8')
        sys.exit(f'{len(missing)} names missing from ua_ko.json (listed in tools/ua_ko_missing.json)')
    print('cards', sum(v['total'] for v in index.values()), 'missing names', len(missing),
          'images to fetch', len(jobs) if images else 0, flush=True)
    if images and jobs:
        with ThreadPoolExecutor(4) as ex:
            bad = [e for e in ex.map(fetch_image, jobs) if e]
        print('failed', len(bad), bad[:10])


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    only = next((a.split('=', 1)[1].split(',') for a in sys.argv if a.startswith('--only=')), None)
    if '--fetch' in sys.argv:
        fetch(only)
    else:
        build(images='--no-images' not in sys.argv, allow_missing='--allow-missing' in sys.argv)
