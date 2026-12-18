"""Weiss Schwarz card lists for the dex, from the official card lists (Japanese prints, Korean names).

    python tools/ws_sync.py                 # card lists + any missing images
    python tools/ws_sync.py --no-images
    python tools/ws_sync.py --refresh       # read the official lists again (else the copies in ref/ are used)
    python tools/ws_sync.py --only kj8-bp   # one pack (comma-separated ids)

Sources (no key, no third-party dataset):
  ws-tcg.com: the card list's own search API (manage/CardListUser/searchJson, what ws-tcg.com/cardlist/ calls), one
    expansion id per pack (its filter-options list), and the card images it links (wordpress/wp-content/images/cardlist/).
  en.ws-tcg.com (English edition originals: Adventure Time, which has no Japanese print): the card search pages
    (cardlist/searchresults/?expansion_name=126; dex id = the product slug bp-at), which carry number, name, rarity and image on the list itself.
  ws-blau.com (Weiss Schwarz Blau: Chiikawa): the card search pages (cardlist/cardsearch/?expansion=CIKW/01B), and each
    card's page for its rarity (the list pages do not print it).
Copies of what was read go to ref/ws-tcg/, ref/ws-en/ and ref/ws-blau/ (ignored by git).
Card data and images (c)bushiroad and each title's rights holders.

Korean names: there is no Korean Weiss Schwarz, so every card name is in tools/ws_ko.json (Japanese name -> Korean,
written from each title's Korean release where one exists). English-edition packs key the table by the English name
(kept in the row's jp field, which only search reads). A card whose name is not there stops the run and is listed,
so the table has to be filled first (--allow-missing: keep the Japanese name for now).

Kept: the cards that come in the pack. Box and carton bonus PR cards (rarity PR) are left out, as the Digimon promos are.
Writes data/ws/<set>.json (one pack: what the dex reads when that pack opens), data/ws/index.json (each pack's card
count per grade, for my page) and assets/cards/ws/<set>/<print>.webp (400px wide, as the other games' cards; landscape prints 560px wide, with
wide: true on their row).
To add a pack: add it to PACKS below and to the Weiss Schwarz sets in index.html, add its pack art, fill ws_ko.json, rerun.
"""
import html, io, json, re, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KO_FILE = ROOT / 'tools' / 'ws_ko.json'
OUT_DIR = ROOT / 'data' / 'ws'
OUT_IMG = ROOT / 'assets' / 'cards' / 'ws'
CACHE_WS = ROOT / 'ref' / 'ws-tcg'
CACHE_BLAU = ROOT / 'ref' / 'ws-blau'
CACHE_EN = ROOT / 'ref' / 'ws-en'
UA = {'User-Agent': 'Mozilla/5.0 (cardraw dex sync)'}
WS_API = 'https://ws-tcg.com/manage/CardListUser/searchJson'
WS_IMG = 'https://ws-tcg.com/wordpress/wp-content/images/cardlist/'
BLAU = 'https://ws-blau.com'
EN = 'https://en.ws-tcg.com'

# dex set id -> ('ws', expansion id on ws-tcg.com), ('en', expansion id on en.ws-tcg.com) or ('blau', expansion code on ws-blau.com)
PACKS = {
    'cpk-pb': ('ws', 574),
    'nik-bp2': ('ws', 564), 'bp-nik': ('ws', 494), 'sfn-bp-vol2': ('ws', 563), 'sfn-bp': ('ws', 466),
    'osk-bp3': ('ws', 562), 'osk-bp2': ('ws', 504), 'osk-bp': ('ws', 454), 'bp-rzvol-4': ('ws', 561), 'rz-bp3': ('ws', 492),
    'pb-g-ovl': ('ws', 535), 'eb-ovl': ('ws', 515), 'bp-knk2': ('ws', 531), 'bp-knk': ('ws', 322), 'bp-bav2': ('ws', 530),
    'dal-bp-vol3': ('ws', 529), 'pb-isc': ('ws', 528), 'pb-im765': ('ws', 522), 'pb-bd10th': ('ws', 526),
    'bd-mm-bp': ('ws', 506), 'kj8-bp': ('ws', 525), 'pxr-bp2': ('ws', 523), 'mki-bp': ('ws', 520), 'bp-aoh': ('ws', 517),
    'cikw-bp2': ('blau', 'CIKW/02B'), 'cikw-bp': ('blau', 'CIKW/01B'), 'ddd-bp': ('ws', 511), 'azl-bp2': ('ws', 499),
    'lrc-pb': ('ws', 491), 'cs-bp': ('ws', 480), 'sinchan-bp': ('ws', 114),
    'spy-bp': ('ws', 433), 'ft-bp100q': ('ws', 503), 'bp-at': ('en', 126),
}
LEFT_OUT = {'PR'}   # box / carton bonus cards
# grade ids are 'WS' + the printed rarity ('+' as 'P'), in index.html's GRADES (rarest first)
grade_of = lambda rare: 'WS' + rare.replace('+', 'P')


def get(url, tries=3):
    for k in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return r.read()
        except Exception:
            if k == tries - 1:
                raise
            time.sleep(2 + 3 * k)


def ws_cards(set_id, exp, refresh):
    """Every card of one ws-tcg.com expansion: [{no, jp, rare, img}]"""
    f = CACHE_WS / f'{set_id}.json'
    if refresh or not f.exists():
        items, page = [], 1
        while True:
            q = urllib.parse.urlencode({'expansion': exp, 'show_page_count': 100, 'page': page})
            d = json.loads(get(f'{WS_API}?{q}'))
            items += d['items']
            if page >= d['page_count']:
                break
            page += 1
            time.sleep(0.6)
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(json.dumps(items, ensure_ascii=False), encoding='utf-8')
    return [{'no': c['card_number'].strip(), 'jp': c['card_name'].strip(), 'rare': c['rare'].strip(),
             'img': WS_IMG + c['picture']} for c in json.loads(f.read_text(encoding='utf-8'))]


def blau_cards(set_id, exp, refresh):
    """Every card of one ws-blau.com expansion: the list pages give number, name and image; each card's page its rarity"""
    f = CACHE_BLAU / f'{set_id}.json'
    if refresh or not f.exists():
        q = urllib.parse.quote(exp, safe='')
        first = get(f'{BLAU}/cardlist/cardsearch/?expansion={q}&view=text').decode('utf-8')
        pages = [first]
        last = int((re.search(r'max_page = (\d+)', first) or [0, 1])[1])
        for p in range(2, last + 1):
            time.sleep(0.6)
            pages.append(get(f'{BLAU}/cardlist/cardsearch_ex?expansion={q}&view=text&page={p}').decode('utf-8'))
        cards, seen = [], set()
        for t in pages:
            for no, img, name in re.findall(r'cardno=([^&"]+)&[^"]*">\s*<div class="img">\s*<div class="img-Box">'
                                            r'<img src="([^"]+)" alt="([^"]*)"', t):
                if no not in seen:
                    seen.add(no)
                    cards.append({'no': no, 'jp': html.unescape(name).strip(), 'img': BLAU + img})
        for c in cards:
            time.sleep(0.5)
            t = get(f'{BLAU}/cardlist/?cardno={urllib.parse.quote(c["no"], safe="/")}').decode('utf-8')
            m = re.search(r'<dt>レアリティ</dt>\s*<dd>([^<]+)</dd>', t)
            c['rare'] = m[1].strip() if m else ''
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(json.dumps(cards, ensure_ascii=False), encoding='utf-8')
    return json.loads(f.read_text(encoding='utf-8'))


def en_cards(set_id, exp, refresh):
    """Every card of one en.ws-tcg.com expansion: the list pages give number, name, rarity and image"""
    f = CACHE_EN / f'{set_id}.json'
    if refresh or not f.exists():
        first = get(f'{EN}/cardlist/searchresults/?expansion_name={exp}').decode('utf-8')
        pages = [first]
        last = int((re.search(r'max_page = (\d+)', first) or [0, 1])[1])
        for p in range(2, last + 1):
            time.sleep(0.6)
            pages.append(get(f'{EN}/cardlist/cardsearch_ex?expansion_name={exp}&view=text&page={p}').decode('utf-8'))
        cards, seen = [], set()
        for t in pages:
            for li in re.findall(r'<li[^>]*>(.*?)</li>', t, re.S):
                m = re.search(r'cardno=([^&"]+)&', li)
                im = re.search(r'<div class="image"><img src="([^"]+)" alt="([^"]*)"', li)
                rr = re.search(r'<dt>Rarity</dt>\s*<dd>([^<]*)</dd>', li)
                if not (m and im) or m[1] in seen:
                    continue
                seen.add(m[1])
                cards.append({'no': m[1], 'jp': html.unescape(im[2]).strip(), 'rare': (rr[1] if rr else '').strip(), 'img': EN + im[1]})
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(json.dumps(cards, ensure_ascii=False), encoding='utf-8')
    return json.loads(f.read_text(encoding='utf-8'))


def file_of(no):
    # KJ8/S123-001SSP -> KJ8_S123-001SSP
    return re.sub(r'[^A-Za-z0-9-]', '_', no)


def num_key(no):
    m = re.search(r'-([A-Z]*)(\d+)([A-Za-z+]*)$', no)
    return (m[1], int(m[2]), m[3]) if m else ('', 0, no)


WIDE_W = 560   # landscape cards (climax and the like): the short side stays 400px, as a portrait card's width


def img_size(path):
    from PIL import Image
    with Image.open(path) as im:
        return im.size


def is_wide(path):
    w, h = img_size(path)
    return w > h


def stale_wide(path):
    # a landscape print saved before WIDE_W (400px wide, too small sideways)
    w, h = img_size(path)
    return w > h and w < WIDE_W


def fetch_image(job):
    url, out = job
    if out.exists() and not stale_wide(out):
        return 0
    from PIL import Image
    data = get(url)
    im = Image.open(io.BytesIO(data)).convert('RGB')
    w = WIDE_W if im.width > im.height else 400
    im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
    out.parent.mkdir(parents=True, exist_ok=True)
    tmp = out.with_suffix('.tmp')
    im.save(tmp, 'WEBP', quality=80, method=6)
    tmp.replace(out)
    time.sleep(0.3)
    return 1


def main():
    args = sys.argv[1:]
    refresh, no_images, allow_missing = '--refresh' in args, '--no-images' in args, '--allow-missing' in args
    only = set(args[args.index('--only') + 1].split(',')) if '--only' in args else None
    ko = json.loads(KO_FILE.read_text(encoding='utf-8')) if KO_FILE.exists() else {}
    packs = {k: v for k, v in PACKS.items() if not only or k in only}
    missing, out, jobs = {}, {}, []
    for set_id, (site, exp) in packs.items():
        raw = {'ws': ws_cards, 'en': en_cards, 'blau': blau_cards}[site](set_id, exp, refresh)
        cards = sorted((c for c in raw if c['rare'] not in LEFT_OUT), key=lambda c: num_key(c['no']))
        rows = []
        for c in cards:
            name = ko.get(c['jp'])
            if not name:
                missing.setdefault(set_id, []).append(c['jp'])
                name = c['jp']
            img = f'assets/cards/ws/{set_id}/{file_of(c["no"])}.webp'
            rows.append({'code': c['no'], 'name': name, 'jp': c['jp'], 'grade': grade_of(c['rare']), 'rarity': c['rare'], 'img': img})
            jobs.append((c['img'], ROOT / img))
        out[set_id] = rows
        print(f'{set_id}: {len(rows)} cards ({len(raw) - len(rows)} bonus PR left out)')
    if missing and not allow_missing:
        for s, names in missing.items():
            uniq = list(dict.fromkeys(names))
            print(f'\n{s}: {len(uniq)} names not in tools/ws_ko.json')
            print('\n'.join(uniq[:40]) + ('\n...' if len(uniq) > 40 else ''))
        sys.exit('\nfill tools/ws_ko.json (or --allow-missing), then rerun')
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    idx_file = OUT_DIR / 'index.json'
    index = json.loads(idx_file.read_text(encoding='utf-8')) if idx_file.exists() else {}
    for set_id, rows in out.items():
        (OUT_DIR / f'{set_id}.json').write_text(json.dumps(
            {'v': 1, 'note': 'generated by tools/ws_sync.py: do not edit by hand', 'cards': rows},
            ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
        grades = {}
        for r in rows:
            grades[r['rarity']] = grades.get(r['rarity'], 0) + 1
        index[set_id] = {'total': len(rows), 'grades': grades}
    index = {k: index[k] for k in PACKS if k in index}
    idx_file.write_text(json.dumps(index, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    if not no_images:
        todo = [j for j in jobs if not j[1].exists() or stale_wide(j[1])]
        print(f'images: {len(todo)} to fetch')
        done = 0
        with ThreadPoolExecutor(3) as ex:
            for n in ex.map(fetch_image, todo):
                done += n
                if done and done % 200 == 0:
                    print(f'  {done}/{len(todo)}', flush=True)
        print(f'images: {done} fetched')
    # landscape prints (climax cards and some parallels) carry wide: the dex lays them out sideways
    for set_id, rows in out.items():
        for r in rows:
            f = ROOT / r['img']
            if f.exists() and is_wide(f):
                r['wide'] = True
        (OUT_DIR / f'{set_id}.json').write_text(json.dumps(
            {'v': 1, 'note': 'generated by tools/ws_sync.py: do not edit by hand', 'cards': rows},
            ensure_ascii=False, separators=(',', ':')), encoding='utf-8')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
