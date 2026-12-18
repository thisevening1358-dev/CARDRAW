"""Nivel Arena (니벨아레나) Korean card lists, from the official card search (nivelarena.co.kr, bo_table=cardlists).

Step 1 (--fetch): every card of the booster packs in PACKS and of the promo list, read from the official card search
(each product's list, then each card's info), saved raw to tools/nibel_raw.json. Step 2 (default): nibel-cards.js
and the card images (assets/cards/nibel/<wr_id>.webp, 400px wide), from that file.
--fetch --only=sb03: read just those packs again, keeping the others.
Polite: one request at a time, a pause between them. No robots.txt on the site.
"""
import html, io, json, re, sys, time, urllib.parse, urllib.request, http.cookiejar
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / 'tools' / 'nibel_raw.json'
OUT_JS = ROOT / 'nibel-cards.js'
OUT_IMG = ROOT / 'assets' / 'cards' / 'nibel'
SITE = 'http://nivelarena.co.kr'
LIST = SITE + '/bbs/board.php?bo_table=cardlists'
MORE = SITE + '/skin/board/card_list_new/get_more_list.php'
INFO = SITE + '/skin/board/card_list_new/get_info.php'
IMG = SITE + '/data/file/cardlists/{}'
# set id in the dex -> the product name the official card search files the cards under
PACKS = {
    'bt01': '승리의 여신: 니케 니벨아레나 부스터 팩 BT01 <인카운터>',
    'bt02': '승리의 여신: 니케 니벨아레나 부스터 팩 BT02 <더 킹덤>',
    'bt03': '승리의 여신: 니케 니벨아레나 부스터 팩 BT03 <언브레이커블>',
    'bt04': '에픽세븐 니벨아레나 부스터 팩 BT04 <혹한의 날들>',
    'bt05': '이터널 리턴 니벨아레나 부스터 팩 BT05 <마츠리>',
    'sb01': '승리의 여신: 니케 니벨아레나 스페셜 부스터 팩 2025 SB01',
    'bt06': '브라운더스트2 니벨아레나 부스터 팩 BT06 <골든 타마고>',
    'bt07': '스텔라 블레이드 니벨아레나 부스터 팩 BT07 <이브 프로토콜>',
    'sb02': '이터널 리턴 니벨아레나 스페셜 부스터 팩 2026 SB02',
    'bt08': '승리의 여신: 니케 니벨아레나 부스터 팩 BT08 <웨이브 투 유>',
    'bt09': '블루 아카이브 니벨아레나 부스터 팩 BT09 <람과천청>',
    'sb03': '브라운더스트2 니벨아레나 스페셜 부스터 팩 2026 SB03',
    'promo': '니벨아레나 프로모션',
}
SFL = 'wr_subject||wr_content||ca_name||wr_1||wr_2||wr_3||wr_4||wr_5||wr_6||wr_7||wr_8||wr_11'

jar = http.cookiejar.CookieJar()
web = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(jar))
web.addheaders = [('User-Agent', 'Mozilla/5.0 (cardraw dex sync)')]


def post(url, data=None):
    time.sleep(0.25)
    body = urllib.parse.urlencode(data).encode() if data is not None else None
    for tries in range(4):
        try:
            return web.open(url, body, timeout=60).read()
        except Exception:
            if tries == 3:
                raise
            time.sleep(3)


def form(product):
    return {'bo_table': 'cardlists', 'sca': '', 'sop': 'and', 'wr_1': '', 'wr_2': '', 'wr_3': '', 'wr_5': '',
            'wr_8': product, 'wr_10': '', 'wk': 'card', 'sfl': SFL, 'stx': ''}


def items(page):
    """[(image file, wr_id)] of a list page, in order"""
    return [(f, int(w)) for f, w in re.findall(r'data-info="([^"♬]+)♬(\d+)"', page)]


def product_cards(product):
    post(LIST)   # a session for the search
    page = post(LIST, form(product)).decode('utf-8', 'replace')
    total = int(re.search(r'total_page *= *"(\d+)"', page).group(1))
    got = items(page)
    for p in range(1, total):
        got += items(post(MORE, {**form(product), 'page': p}).decode('utf-8', 'replace'))
    seen, out = set(), []
    for f, w in got:
        if w not in seen:
            seen.add(w)
            out.append((f, w))
    return out


def text(s):
    s = re.sub(r'<img[^>]*alt="([^"]*)"[^>]*>', r'[\1]', s)
    s = re.sub(r'<br\s*/?>', '\n', s)
    return html.unescape(re.sub(r'<[^>]+>', '', s)).replace('\r', '').strip()


def info(wr_id):
    h = post(INFO, {'bo_table': 'cardlists', 'wr_id': wr_id}).decode('utf-8', 'replace')
    name = text(re.search(r"id='subject'>(.*?)</h", h, re.S).group(1))
    typ = [t.strip() for t in text(re.search(r'id="type">(.*?)</h', h, re.S).group(1)).split('/')]
    cells = {text(k): text(v) for k, v in re.findall(r"<td class='h3'[^>]*>(.*?)</td>\s*<td[^>]*>(.*?)</td>", h, re.S)}
    effect = re.search(r"id='content'>(.*?)</div>", h, re.S)
    # the last rows: the product the card came in (for a promo: where it was handed out) and the title
    tail = {text(k): text(v) for k, v in re.findall(r"<tr><td class='h3'>([^<]*)</td><td colspan='3'>(.*?)</td></tr>", h, re.S)}
    cells = {k: v for k, v in cells.items() if '\n' not in k}
    return {'name': name, 'type': typ, **cells, **tail, 'effect': text(effect.group(1)) if effect else ''}


def fetch(only=None):
    # only: set ids to read again, the rest kept from nibel_raw.json (--only=sb03)
    raw = json.loads(RAW.read_text(encoding='utf-8')) if only and RAW.exists() else {}
    for set_id, product in PACKS.items():
        if only and set_id not in only:
            continue
        cards = product_cards(product)
        print(set_id, len(cards), flush=True)
        raw[set_id] = [{'wr_id': w, 'file': f, **info(w)} for f, w in cards]
    RAW.write_text(json.dumps(raw, ensure_ascii=False, indent=1), encoding='utf-8')


# rarity printed on the card -> the dex's grade id (GRADES in index.html: NA + the rarity)
RARITIES = ['SSL', 'SSR', 'ANL', 'SBL', 'SPL', 'SBR', 'SPR', 'UR', 'SR', 'L', 'RR', 'R', 'CC', 'C', 'P']
OUT_JSON = ROOT / 'data' / 'nibel-cards.json'


def promo_kind(src):
    """PROMO_KINDS id in index.html for a promo's source"""
    if 'AGF' in src:
        return 'na-event'
    if '프로모션 팩' in src:
        return 'na-pack'
    if 'KCS' in src or '리그' in src or '시리얼 넘버' in src:
        return 'na-league'
    return 'na-product'


def build(images=True):
    from PIL import Image
    raw = json.loads(RAW.read_text(encoding='utf-8'))
    OUT_IMG.mkdir(parents=True, exist_ok=True)
    packs, todo = {}, []
    for set_id, cards in raw.items():
        rows = []
        for c in cards:
            rar = c.get('레어도', '')
            assert rar in RARITIES, f"{set_id} {c['wr_id']}: rarity {rar!r} not in RARITIES"
            rows.append({'name': c['name'], 'code': c['type'][0], 'grade': 'NA' + rar, 'rarity': rar,
                         'img': f"assets/cards/nibel/{c['wr_id']}.webp", 'wr': c['wr_id'], 'file': c['file']})
        # card number order, a card's base print before its special ones
        rows.sort(key=lambda r: (r['code'], RARITIES[::-1].index(r['rarity']), r['wr']))
        # the wishlist and owned marks key on set + code: a number's special prints are numbered after it, as One
        # Piece's parallels are (BT01-001, BT01-001 P1, BT01-001 P2)
        seen, prints = set(), {}
        for r in rows:
            base = r['code']
            if base in prints:
                prints[base] += 1
                r['code'] = f'{base} P{prints[base]}'
            else:
                prints[base] = 0
            seen.add(r['code'])
        assert len(seen) == len(rows), f'{set_id}: one code twice'
        for r in rows:
            if not (OUT_IMG / f"{r['wr']}.webp").exists():
                todo.append((r['wr'], r['file']))
            del r['wr'], r['file']
        packs[set_id] = rows
    # promo cards: where each came out, from the card's product line. The official list is newest first, so the
    # order a source first appears in it ranks the groups (subRank, newest first)
    order = []
    for c in raw.get('promo', []):
        if c['제품명'] not in order:
            order.append(c['제품명'])
    by_wr = {c['wr_id']: c['제품명'] for c in raw.get('promo', [])}
    for r in packs.get('promo', []):
        src = by_wr[int(r['img'].rsplit('/', 1)[1].split('.')[0])]
        r.update(kind=promo_kind(src), sub=src.replace('니벨아레나 ', ''), subRank=order.index(src))
    OUT_JSON.write_text(json.dumps({'packs': packs}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print('cards', sum(map(len, packs.values())), 'images to fetch', len(todo) if images else 0, flush=True)
    if not images:
        return
    failed = []
    for k, (wr, f) in enumerate(todo):
        try:
            im = Image.open(io.BytesIO(post(IMG.format(urllib.parse.quote(f))))).convert('RGB')
            im = im.resize((400, round(im.height * 400 / im.width)), Image.LANCZOS)
            im.save(OUT_IMG / f'{wr}.webp', 'WEBP', quality=82, method=6)
        except Exception as e:
            failed.append((wr, str(e)[:60]))
        if k % 100 == 99:
            print('  ', k + 1, '/', len(todo), flush=True)
    print('failed', len(failed), failed[:10])


def refresh_info(set_id):
    """read one list's card info again (after a change to info())"""
    raw = json.loads(RAW.read_text(encoding='utf-8'))
    raw[set_id] = [{'wr_id': c['wr_id'], 'file': c['file'], **info(c['wr_id'])} for c in raw[set_id]]
    RAW.write_text(json.dumps(raw, ensure_ascii=False, indent=1), encoding='utf-8')


if __name__ == '__main__':
    only = next((a.split('=', 1)[1].split(',') for a in sys.argv if a.startswith('--only=')), None)
    if '--fetch' in sys.argv:
        fetch(only)
    for a in sys.argv:
        if a.startswith('--refresh='):
            refresh_info(a.split('=', 1)[1])
    build(images='--no-images' not in sys.argv)
