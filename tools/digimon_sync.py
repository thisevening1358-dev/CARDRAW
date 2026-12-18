"""Digimon card lists for the dex, from the open-tcg-json dataset (Japanese prints).

    python tools/digimon_sync.py            # card list + any missing images
    python tools/digimon_sync.py --no-images

Source: https://github.com/jeffinitelyjeff/open-tcg-json (MIT), dataSources/mainSite/DCG/JP: one JSON file per print,
archived from the official card list (digimoncard.com/cardlist). No API key: the script keeps a sparse git clone of just
that folder in ref/open-tcg-json/ (ignored by git) and pulls it on each run (--offline: use it as it is).
A pack the dataset does not have yet but the official card list does (JP_LIST below, a stopgap until the dataset
catches up) is read from that list instead, one page per pack, kept in ref/digimoncard-jp/ (--refresh-jp: read it again).
Korean names: the Korean official card list (digimoncard.co.kr/cardlist), read page by page into ref/digimoncard-kr/
(--refresh-kr: read it again), then tools/digimon_ko.json for cards not out in Korea (see its _note).
Card data and images (c)Akiyoshi Hongo, Toei Animation, Bandai.

Writes data/digimon-cards.json (what the dex reads, index.html) and assets/cards/digimon/<print>.webp (400px wide,
from the official card images, as the One Piece cards).
To add a pack: add it to PACKS below and to the Digimon sets in index.html, add its pack art, then rerun.
"""
import collections, html, io, json, re, subprocess, sys, time, unicodedata, urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
REPO_URL = 'https://github.com/jeffinitelyjeff/open-tcg-json.git'
REPO = ROOT / 'ref' / 'open-tcg-json'
JP = 'dataSources/mainSite/DCG/JP'
IMG = 'https://digimoncard.com/images/cardlist/card/{}.png'
JP_PAGE = 'https://digimoncard.com/cardlist/?search=true&category={}'
JP_CACHE = ROOT / 'ref' / 'digimoncard-jp'
KR_LIST = 'https://digimoncard.co.kr/cardlist'
KR_PAGE = 'https://digimoncard.co.kr/index.php?mid=cardlist&category={}&page={}'
KR_CACHE = ROOT / 'ref' / 'digimoncard-kr'
KO = json.loads((ROOT / 'tools' / 'digimon_ko.json').read_text(encoding='utf-8'))
# ★★ / SP parallels (tools/digimon_marks.py, read off the card images): shown as the printed rarity, grade unchanged
MARKS_FILE = ROOT / 'tools' / 'digimon_marks.json'
MARKS = json.loads(MARKS_FILE.read_text(encoding='utf-8')) if MARKS_FILE.exists() else {}
OUT_JSON = ROOT / 'data' / 'digimon-cards.json'
OUT_IMG = ROOT / 'assets' / 'cards' / 'digimon'
UA = {'User-Agent': 'Mozilla/5.0 (cardraw dex sync)'}

# dex set id -> the dataset's folder (the pack's printed code). A pack the dataset does not have yet stays empty.
PACKS = {
    'bt27': 'BT-27', 'bt26': 'BT-26', 'bt25': 'BT-25', 'bt24': 'BT-24', 'bt23': 'BT-23', 'bt22': 'BT-22', 'bt21': 'BT-21',
    'bt20': 'BT-20', 'bt19': 'BT-19', 'bt18': 'BT-18', 'bt17': 'BT-17', 'bt16': 'BT-16', 'bt15': 'BT-15', 'bt14': 'BT-14', 'bt13': 'BT-13', 'bt12': 'BT-12', 'bt11': 'BT-11', 'bt10': 'BT-10', 'bt09': 'BT-09', 'bt08': 'BT-08', 'bt07': 'BT-07', 'bt06': 'BT-06', 'bt05': 'BT-05', 'bt04': 'BT-04',
    'ex13': 'EX-13', 'ex12': 'EX-12', 'ex11': 'EX-11', 'ex10': 'EX-10', 'ex09': 'EX-09', 'ex08': 'EX-08', 'ex07': 'EX-07',
    'ex06': 'EX-06', 'ex05': 'EX-05', 'ex04': 'EX-04', 'ex03': 'EX-03', 'ex02': 'EX-02', 'ex01': 'EX-01', 'ad01': 'AD-01',
}
# packs out on the official card list (its category id) but not in the dataset yet: read from the list until they are
JP_LIST = {'BT-27': 503042, 'EX-13': 503041}
PROMO = 'プロモーションカード'   # the P- numbered promos
# products in other dataset folders whose prints (reprints of pack cards, numbered after their pack) join the promo dex
EXTRA_PROMO = {'プレミアムバンダイ・イベント物販': ('プレミアムヒロインズセット【PB-18】', 'PREMIUM HEROINES SET ver.2【PB-23】',
                                         'SPECIAL COLLECTION Ver.1', 'SPECIAL COLLECTION Ver.2',
                                         'メモリアルコレクション01', 'メモリアルコレクション02', 'メモリアルコレクション03',
                                         "WORLD TAMER'S BOX ver.1", "TAMER'S SELECTION BOX ver.CHAMPIONSHIP 2024",
                                         'TAMER’S EVOLUTION BOX -RISE OF DIGIMON-【PB-21】', "TAMER'S EVOLUTION BOX2【PB-06】",
                                         'DIGIMONLIBERATOR DEBUGGERS SET【PB-22】', 'オメガモンバインダーセット【PB-19】')}
# products the dataset does not have yet, read off the official card list (its category id) until it does
OFFICIAL_PROMO = {503902: ('TAMER’S EVOLUTION CARD SET -NEXUS OF DIGIMON-【PB-24】',)}
# where a source goes when its P- numbers do not tell (as if its newest card were P-<n>): one with no P- card, or one
# that reprints old P- cards (Memorial Collection 03: P-035...). Approximate, by when each came out.
# cards moved within their source, the user's call: (cards, 'before' | 'after', the card they go next to)
MOVE = [
    (['BT13-057 P1', 'BT8-082 P2', 'EX5-025 P2'], 'after', 'EX6-074 P2'),    # PB-23: 로제몬, 오파니몬, 디아나몬 after 미카구라 미레이
    (['BT11-086 P2', 'EX2-024 P2', 'EX6-057 P2'], 'before', 'BT10-092 P2'),  # PB-18: 메르바몬, 샤크라몬, 리리스몬 before 노유라
    # PB-19: 메탈가루몬 first, then 오메가몬, 워그레이몬, 워가루몬, 아구몬, 메탈그레이몬, 가루몬, 파피몬, 그레이몬
    (['BT17-078 P3', 'BT17-015 P1', 'BT15-026 P3', 'BT17-007 P2', 'BT14-014 P4', 'BT15-024 P1', 'BT17-019 P2', 'BT14-012 P1'],
     'after', 'BT17-027 P1'),
]
# promo sources left out of the dex, the user's call (by their Korean name)
DROP_KINDS = {'dg-meet', 'dg-league'}
DROP = {'디지몬 리버레이터 프로모션 팩 Ver.1', '업데이트 팩 2023', '업데이트 팩', '스페셜 프로모션 팩 2022', '프로모션 팩',
        '스타트 덱 스페셜 엔트리 세트 【ST-11】', '스타트 덱 구입 캠페인 팩'}
RANK_AT = {'プレミアムヒロインズセット【PB-18】': 194.5,   # just after ver.2 (P-195), its sequel
           'SPECIAL COLLECTION Ver.2': 194.4, 'SPECIAL COLLECTION Ver.1': 194.3,   # then these two, newest first
           "WORLD TAMER'S BOX ver.1": 185, "TAMER'S SELECTION BOX ver.CHAMPIONSHIP 2024": 170,
           'TAMER’S EVOLUTION BOX -RISE OF DIGIMON-【PB-21】': 160, 'メモリアルコレクション03': 70,
           'TAMER’S EVOLUTION CARD SET -NEXUS OF DIGIMON-【PB-24】': 226, 'DIGIMONLIBERATOR DEBUGGERS SET【PB-22】': 175,
           'オメガモンバインダーセット【PB-19】': 172,   # out about February 2025, between the 2024 championship box and PB-22
           'メモリアルコレクション02': 55, "TAMER'S EVOLUTION BOX2【PB-06】": 50, 'メモリアルコレクション01': 45}
# printed rarity -> grade id (UR: アルティメットレア, from BT-26, between SR and SEC) (the DG grades in index.html's GRADES); a parallel (cardParallel パラレル, a file
# ending _P1, _P2...) gets its grade + 'P' (DGSECP: SEC-P)
RARITY = {'SEC': 'DGSEC', 'UR': 'DGUR', 'SR': 'DGSR', 'R': 'DGR', 'U': 'DGU', 'C': 'DGC', 'P': 'DGP'}

# Where a promo came from (入手情報), in Korean: whole names first, then rules; kind = the promo dex's group
# (PROMO_KINDS in index.html).
WHOLE = {
    'プロモーションパック': '프로모션 팩',
    'スタートデッキ購入キャンペーンパック': '스타트 덱 구입 캠페인 팩',
    '1周年記念プロモーションパック配布キャンペーン': '1주년 기념 프로모션 팩 배포 캠페인',
    'スタートデッキ デュークモン【ST-7】、スタートデッキ アルフォースブイドラモン【ST-8】': '스타트 덱 듀크몬【ST-7】 · 스타트 덱 알포스브이드라몬【ST-8】',
    'VJB バンダイ公式デジモンカードゲーム 1st Anniversary CARD CATALOG': 'VJB 반다이 공식 디지몬 카드 게임 1st Anniversary CARD CATALOG',
    'ブースターパック ネクストアドベンチャー【BT-07】キャンペーンカード': '부스터 팩 넥스트 어드벤처【BT-07】 캠페인 카드',
    'デジモンゴーストゲームプロモパック': '디지몬 고스트 게임 프로모 팩',
    'スタートデッキ スペシャルエントリーセット【ST-11】': '스타트 덱 스페셜 엔트리 세트【ST-11】',
    'デジモンサヴァイブプロモーションパック': '디지몬 서바이브 프로모션 팩',
    '3周年記念アンケートパック': '3주년 기념 앙케트 팩',
    'DIGIMON CON プロモーションパック': 'DIGIMON CON 프로모션 팩',
    'デジモンアドベンチャー02 THE BEGINNING プロモーションパック': '디지몬 어드벤처 02 THE BEGINNING 프로모션 팩',
    'デジモンリベレイター プロモーションパック Ver.1': '디지몬 리버레이터 프로모션 팩 Ver.1',
    'デジヴァイスCOLOR 特典カード': '디지바이스 COLOR 특전 카드',
    'デジモンストーリー タイムストレンジャー プロモーションパック': '디지몬 스토리 타임 스트레인저 프로모션 팩',
    'プレミアムヒロインズセット【PB-18】': '프리미엄 히로인즈 세트【PB-18】',
    'PREMIUM HEROINES SET ver.2【PB-23】': '프리미엄 히로인즈 세트 ver.2【PB-23】',
    'SPECIAL COLLECTION Ver.1': '스페셜 컬렉션 Ver.1',
    'SPECIAL COLLECTION Ver.2': '스페셜 컬렉션 Ver.2',
    'メモリアルコレクション01': '메모리얼 컬렉션 01',
    'メモリアルコレクション02': '메모리얼 컬렉션 02',
    'メモリアルコレクション03': '메모리얼 컬렉션 03',
    "WORLD TAMER'S BOX ver.1": '월드 테이머즈 박스 ver.1',
    "TAMER'S SELECTION BOX ver.CHAMPIONSHIP 2024": '테이머즈 셀렉션 박스 ver.CHAMPIONSHIP 2024',
    'TAMER’S EVOLUTION BOX -RISE OF DIGIMON-【PB-21】': '테이머즈 에볼루션 박스 -RISE OF DIGIMON-【PB-21】',
    "TAMER'S EVOLUTION BOX2【PB-06】": '테이머즈 에볼루션 박스 2【PB-06】',
    'DIGIMONLIBERATOR DEBUGGERS SET【PB-22】': '디지몬 리버레이터 디버거즈 세트【PB-22】',
    'オメガモンバインダーセット【PB-19】': '오메가몬 바인더 세트【PB-19】',
    'TAMER’S EVOLUTION CARD SET -NEXUS OF DIGIMON-【PB-24】': '테이머즈 에볼루션 카드 세트 -NEXUS OF DIGIMON-【PB-24】',
}
RULES = [
    (r'^テイマーバトルパック(\d+)$', r'테이머 배틀 팩 \1'),
    (r'^テイマーバトル(\d{4})年(\d+)月優勝・ランダム賞$', r'테이머 배틀 \1년 \2월 우승 · 랜덤 상'),
    (r'^テイマー交流会(\d{4})年(\d+)月参加記念品$', r'테이머 교류회 \1년 \2월 참가 기념품'),
    (r'^Vジャンプ(?:(\d{4})年)?(\d+)月特大号付録$', lambda m: f"V점프 {m[1] + '년 ' if m[1] else ''}{m[2]}월 특대호 부록"),
    (r'^最強ジャンプ(\d{4})年(\d+)月(特大)?号付録$', lambda m: f"최강 점프 {m[1]}년 {m[2]}월{' 특대' if m[3] else ''}호 부록"),
    (r'^デジモンドリーマーズ単行本第(\d+)巻特典$', r'디지몬 드리머즈 단행본 \1권 특전'),
    (r'^プロモーションパック\s*(Ver\.[\d.]+)$', r'프로모션 팩 \1'),
    (r'^スペシャルプロモーションパック(\d{4})$', r'스페셜 프로모션 팩 \1'),
    (r'^アップデートパック\s*(.*)$', lambda m: f"업데이트 팩 {m[1]}".strip()),
    (r'^リミテッドカードセット\s*(.*)$', lambda m: f"리미티드 카드 세트 {m[1]}".strip()),
    (r'^(?:ブースタ[ー－]パック|エクストラブースター)?[\s　]*(.+?)【(\w+-\d+)】BOX購入特典$',
     lambda m: f"{'엑스트라 부스터 ' if m[2].startswith('EX') else '부스터 팩 '}{m[1]}【{m[2]}】 BOX 구입 특전"),
]


def ko_source(src):
    src = src.strip()
    ko = WHOLE.get(src)
    if not ko:
        for pat, rep in RULES:
            if re.match(pat, src):
                ko = re.sub(pat, rep, src)
                break
    assert ko and not re.search(r'[぀-ヿ一-鿿]', ko), f'no Korean for promo source {src!r}: add it to WHOLE'
    return re.sub(r'(?<=\S)([【\[])', r' \1', ko)   # a space before a bracket: TIME STRANGER 【BT-24】


def kind_of(src):
    if 'テイマーバトル' in src: return 'dg-league'
    if '交流会' in src: return 'dg-meet'
    if re.search(r'ジャンプ|単行本|CATALOG', src): return 'dg-mag'
    if 'DIGIMON CON' in src: return 'dg-event'
    if re.search(r'プロモ|アップデートパック|アンケートパック', src) and 'キャンペーンパック' not in src: return 'dg-pack'
    return 'dg-product'


def get(url):
    for attempt in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                return r.read()
        except Exception as e:
            if attempt == 3 or getattr(e, 'code', 0) == 404:
                raise
            time.sleep(2 + attempt * 3)


def sync_repo():
    git = lambda *a, **k: subprocess.run(['git', *a], check=True, **k)
    if not (REPO / '.git').exists():
        REPO.parent.mkdir(parents=True, exist_ok=True)
        git('clone', '-q', '--depth', '1', '--filter=blob:none', '--sparse', REPO_URL, str(REPO))
        git('sparse-checkout', 'set', JP, cwd=REPO)
    elif '--offline' not in sys.argv:
        git('pull', '-q', '--depth', '1', cwd=REPO)


def official(name):
    """A pack's prints read off the official card list, in the dataset's shape: [(file stem, card fields)]."""
    return official_list(JP_LIST[name])


def official_list(category):
    """Every print on one official card list category page, in the dataset's shape: [(file stem, card fields)]."""
    page = JP_CACHE / f'{category}.html'
    if not page.exists() or '--refresh-jp' in sys.argv:
        JP_CACHE.mkdir(parents=True, exist_ok=True)
        page.write_bytes(get(JP_PAGE.format(category)))
        time.sleep(1)
    t = page.read_text(encoding='utf-8')
    text = lambda h: re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', h))).strip()
    prints = []
    for stem, blk in re.findall(r'<div class="popupCol" id="([^"]+)">(.*?)(?=<div class="popupCol" id=|</ul>\s*</div>\s*<div class="pagingCol)', t, re.S):
        field = lambda cls: text(re.search(rf'<li class="{cls}">(.*?)</li>', blk, re.S)[1])
        if 'TOKEN' in stem:   # tokens (no rarity) are not in the dataset either
            continue
        src = re.search(r'入手情報</dt>\s*<dd class="cardInfoData">(.*?)<ul', blk, re.S)
        prints.append((stem, {'cardNo': field('cardNo'), 'cardRarity': field('cardRarity'),
                              'cardTitle': text(re.search(r'<div class="cardTitle">(.*?)</div>', blk, re.S)[1]),
                              '入手情報': [text(src[1])] if src else []}))
    assert prints, f'no cards read off the official list, category {category}'
    return sorted(prints)


def folder(name):
    """Every print in one dataset folder: [(file stem, card JSON)]. None: no such folder (the pack is not out yet)."""
    d = REPO / JP / name
    if not d.is_dir():
        return official(name) if name in JP_LIST else None
    return [(p.stem, json.loads(p.read_text(encoding='utf-8'))) for p in sorted(d.glob('*.json'))]


def key(code):
    """One card number however it is written: ST15-12 and ST15-012 are the same card."""
    m = re.fullmatch(r'([A-Z]+\d*)-0*(\d+)', code)
    return f'{m[1]}-{int(m[2])}' if m else code


norm = lambda s: re.sub(r'\s+', '', unicodedata.normalize('NFKC', s))


def kr_cards():
    """Every card on the Korean official list: [(card number, Korean name)], each page read once into KR_CACHE."""
    if '--refresh-kr' in sys.argv and KR_CACHE.exists():
        for p in KR_CACHE.glob('*.html'):
            p.unlink()
    KR_CACHE.mkdir(parents=True, exist_ok=True)
    cats = list(dict.fromkeys(re.findall(r'category=(\d+)"', get(KR_LIST).decode('utf-8'))))
    out = []
    for cat in cats:
        for page in range(1, 100):
            p = KR_CACHE / f'{cat}_{page}.html'
            if not p.exists():
                p.write_bytes(get(KR_PAGE.format(cat, page)))
                time.sleep(0.4)
            found = re.findall(r'<li class="cardno">([^<]+)</li>\s*<li>([^<]*)</li>.*?<div class="card_name">(.*?)</div>',
                               p.read_text(encoding='utf-8'), re.S)
            if not found:
                break
            for no, rar, name in found:
                name = html.unescape(re.sub(r'<[^>]+>', '', name)).strip()
                name = name.removeprefix(no.strip()).removeprefix(rar.strip()).strip()
                out.append((no.strip(), re.sub(r'^[A-Z]+[\d.]*-\d+\S*\s+', '', name)))   # some names repeat the number
    return out


def ko_namer():
    """ko(card number, Japanese name) -> Korean name (see tools/digimon_ko.json's _note)."""
    by_code = collections.defaultdict(collections.Counter)
    for no, name in kr_cards():
        by_code[key(no)][name] += 1
    best = lambda c: c.most_common(1)[0][0]   # a name spelled two ways on the Korean list: the more common one
    by_jp = collections.defaultdict(collections.Counter)
    for p in (REPO / JP).glob('*/*.json'):
        c = json.loads(p.read_text(encoding='utf-8'))
        if key(c['cardNo']) in by_code:
            by_jp[norm(c['cardTitle'])][best(by_code[key(c['cardNo'])])] += 1
    manual = {norm(k): v for k, v in KO['manual'].items()}

    def part(jp):
        n = norm(jp)
        if n in by_jp: return best(by_jp[n])
        if n in manual: return manual[n]
        for suf, ko in (('ACE', ' ACE'), ('X抗体', ' X항체')):
            if n.endswith(suf) and len(n) > len(suf):
                return part(n[:-len(suf)]) + ko
        if '&' in n:
            return '&'.join(part(x) for x in n.split('&'))
        raise AssertionError(f'no Korean name for {jp!r}: add it to "manual" in tools/digimon_ko.json')

    def ko(code, jp):
        if code in KO['override']: return KO['override'][code]
        if key(code) in by_code: return best(by_code[key(code)])
        return part(re.split(r'\s{2,}', jp.strip())[0])   # a dual card: its first (Digimon) name only, the user's call
    # the Korean list writes its middle dots as the Japanese ・ or ･ too: one Korean ·
    return lambda code, jp: re.sub(r'[・･]', '·', ko(code, jp))


def num(code):
    m = re.fullmatch(r'([A-Z]+)(\d*)-(\d+)', code)
    return (m[1] + m[2], int(m[3])) if m else (code, 0)


def rows_for(set_id, prints, ko, promo=False):
    own = 'P' if promo else re.sub(r'-0?', '', PACKS[set_id])   # BT-21 -> BT21, EX-04 -> EX4
    rows = []
    for stem, c in prints:
        code = c['cardNo']
        # promo cards (P-) the dataset lists in these packs are left to the promo dex, where they already are (as the user asked)
        if not promo and PACKS.get(set_id) in ('BT-07',) and code.startswith('P-'):
            continue
        par = re.search(r'_P(\d+)$', stem)
        rar = c.get('cardRarity') or 'P'
        assert rar in RARITY, f'unknown rarity {rar!r} on {stem}: add it to RARITY (and to GRADES in index.html)'
        parallel = bool(par) or c.get('cardParallel') == 'パラレル'
        # in these packs a promo parallel (EX-10: P-115 P1) is shown as a plain promo card, P not P-P (as the user asked)
        if rar == 'P' and not promo and PACKS.get(set_id) in ('EX-07', 'EX-10', 'AD-01'):
            parallel = False
        # a dual card's two names come with a run of spaces between them ("ロゼモン：バーストモード          アギシャンレーヴル")
        jp = re.split(r'\s{2,}', c['cardTitle'].strip())[0]   # a dual card: its first name, as the Korean name
        row = {'code': f'{code} P{par[1]}' if par else code, 'name': ko(code, c['cardTitle']), 'jp': jp,
               'grade': RARITY[rar] + ('P' if parallel else ''), 'rarity': MARKS.get(stem) or rar + ('-P' if parallel else ''),
               'img': f'assets/cards/digimon/{stem}.webp', 'print': stem}
        if promo:
            src = (c.get('入手情報') or [''])[0]
            row.update(kind=kind_of(src), sub=ko_source(src), src=src)
        rows.append(row)
    # the pack's own cards first, then reprints from other packs; number order, a parallel right after its card
    base = lambda r: num(r['code'].split(' ')[0])
    rows.sort(key=lambda r: (base(r)[0] != own, base(r), r['code']))
    if promo:
        for moved, where, anchor in MOVE:
            picked = [r for r in rows if r['code'] in moved]
            assert len(picked) == len(moved), f'MOVE: {moved} not all in the promo list'
            rows = [r for r in rows if r['code'] not in moved]
            i = next(k for k, r in enumerate(rows) if r['code'] == anchor) + (where == 'after')
            rows[i:i] = sorted(picked, key=lambda r: moved.index(r['code']))
    codes = [r['code'] for r in rows]
    assert len(codes) == len(set(codes)), f'{set_id}: one code twice'   # the wishlist and owned marks key on set + code
    if promo:
        # sources newest first: the one with the highest P- number leads
        top = {}
        for r in rows:
            if base(r)[0] == 'P':   # only P- numbers tell the order (a reprint keeps its pack's number)
                top[r['sub']] = max(top.get(r['sub'], 0), base(r)[1])
        for r in rows:
            top[r['sub']] = RANK_AT[r['src']] if r['src'] in RANK_AT else top.get(r['sub'], 0)
        order = sorted(top, key=lambda s: -top[s])
        for r in rows:
            r['subRank'] = order.index(r['sub'])
            del r['src']
    return rows


def main():
    images = '--no-images' not in sys.argv
    sync_repo()
    ko = ko_namer()
    packs, missing = {}, []
    for set_id, name in PACKS.items():
        prints = folder(name)
        if prints is None:
            missing.append(name)
            continue
        packs[set_id] = {'code': name, 'cards': rows_for(set_id, prints, ko)}
        print(set_id, len(packs[set_id]['cards']))
    extra = [(stem, c) for name, srcs in EXTRA_PROMO.items() for stem, c in folder(name)
             if (c.get('入手情報') or [''])[0] in srcs]
    have = {(c.get('入手情報') or [''])[0] for _, c in folder(PROMO) + extra}
    extra += [(stem, c) for cat, srcs in OFFICIAL_PROMO.items() for stem, c in official_list(cat)
              if (c.get('入手情報') or [''])[0] in srcs and (c.get('入手情報') or [''])[0] not in have]
    # tamer meetups and tournament prizes are left out altogether (as the user asked)
    src = lambda c: (c.get('入手情報') or [''])[0]
    kept = [(stem, c) for stem, c in folder(PROMO) + extra
            if ko_source(src(c)) not in DROP and kind_of(src(c)) not in DROP_KINDS]
    promo = rows_for('promo', kept, ko, promo=True)
    print('promo', len(promo), 'sources', len({r['sub'] for r in promo}))
    if missing:
        print('not in the dataset yet (left empty):', ', '.join(missing))
    OUT_JSON.parent.mkdir(parents=True, exist_ok=True)
    OUT_JSON.write_text(json.dumps({
        'v': 1, 'source': 'open-tcg-json (github.com/jeffinitelyjeff/open-tcg-json), dataSources/mainSite/DCG/JP'
                          + ''.join(f'; {n}: digimoncard.com/cardlist' for n in JP_LIST if not (REPO / JP / n).is_dir()),
        'note': 'generated by tools/digimon_sync.py: do not edit by hand', 'packs': packs, 'promo': promo,
    }, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf-8', newline='\n')
    stems = sorted({r['print'] for p in packs.values() for r in p['cards']} | {r['print'] for r in promo})
    print('cards', sum(len(p['cards']) for p in packs.values()) + len(promo), 'images', len(stems))
    if not images:
        return
    from PIL import Image
    OUT_IMG.mkdir(parents=True, exist_ok=True)
    todo = [s for s in stems if not (OUT_IMG / f'{s}.webp').exists()]
    print('to fetch', len(todo))
    failed = []

    def one(stem):
        try:
            im = Image.open(io.BytesIO(get(IMG.format(stem)))).convert('RGB')
            im = im.resize((400, round(im.height * 400 / im.width)), Image.LANCZOS)
            im.save(OUT_IMG / f'{stem}.webp', 'WEBP', quality=82, method=6)
        except Exception as e:
            failed.append((stem, str(e)[:80]))
        time.sleep(0.15)

    with ThreadPoolExecutor(3) as ex:
        for k, _ in enumerate(ex.map(one, todo), 1):
            if k % 100 == 0:
                print('  ', k, '/', len(todo), flush=True)
    print('failed', len(failed), failed[:20])


if __name__ == '__main__':
    main()
