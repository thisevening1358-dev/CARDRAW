"""Riftbound (League of Legends TCG, Riot) English card list -> data/riftbound-cards.json and assets/cards/riftbound/<id>.webp.

Source: the official card gallery (riftbound.leagueoflegends.com/en-us/card-gallery), whose page reads Riot's
publishing API, list riftbound_gallery_cards, 200 cards a page (cached in ref/riftbound/cards.json; --refresh reads it
again). There is no Korean edition, so the names are the Korean the user chose: tools/riftbound_ko.json, English name ->
Korean (League of Legends' official Korean for champions and places). A name missing there stops the sync: add it.
Each card also keeps its English name (en), which the dex search reads.

Packs (index.html's riftbound sets): ogn, sfd, unl, ven, rad. Proving Grounds (OGS) is a starter deck: not in the dex,
as for every game. Tokens (T01...) and runes (R01...) come in the packs and stay. Codes drop the set size
(OGN-066a/298 -> OGN-066a): a = alternate art, * = signature print. Battlefields are landscape: saved 560px wide with
wide: true, as Weiss Schwarz's sideways prints; the rest 400px wide.

Promo cards (the dex's promo pack): Riot's gallery leaves them out, so they come from Riftcodex (api.riftcodex.com, a
community card database that reads Riot's card data; cached in ref/riftbound/promo.json): Promotional Cards (PR),
Organized Play (OPP) and Judge (JDG). Each keeps a kind (index.html PROMO_KINDS rb-*) and a group (sub): the set its
card comes from, Metal prints on their own (the dex counts a group by its name, so a name is never shared by two
kinds). Codes: the card's own set and number (OGN-066, OGS-017), the kind header saying which promo line; a Metal
print adds m (OGS-017m). A tag after the code cut it off on phones. One card listed in two lines with the same image
(OGN-202 Jinx, PR and OPP) is kept once, in the first.

Products Riftcodex lacks come from riftbound.org's promo list (riftbound.org/cards/prm-promo-cards, a community card
site; the page is cached in ref/riftbound/riftbound_org_promo.html, card art from its /storage/cards/prm/<slug>.webp):
the T1 2025 Worlds Champion Signature Edition (T1S, its serial-numbered prints share the art and are left out) and
Player Bundle (T1A), Worlds Bundle 2026 (W26), the K/DA Couture Collection (KDA), the Arcane Box Set (six Arcane
champions), and the Prize Wall plated Metal legends (code + m: SFD-181m; Proving Grounds ones left out as starter
cards). Riftcodex's own Metal prints are the same art, so they give way to the Prize Wall ones.

python -I tools/riftbound_sync.py [--refresh] [--no-images] [--names]   (--names: print the names riftbound_ko.json lacks)
"""
import io
import json
import re
import sys
import time
import urllib.request
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / 'ref' / 'riftbound'
OUT = ROOT / 'data' / 'riftbound-cards.json'
IMG = ROOT / 'assets' / 'cards' / 'riftbound'
KO = Path(__file__).resolve().parent / 'riftbound_ko.json'
API = ('https://content.publishing.riotgames.com/publishing-content/v2.0/public/channel/riftbound_website/list/'
       'riftbound_gallery_cards?locale=en_US&from={}&limit=200')
HEAD = {'User-Agent': 'Mozilla/5.0 (cardraw dex sync)'}

# printed rarity -> [grade id (index.html GRADES), rarity label]
GRADE = {'common': ['RBC', 'C'], 'uncommon': ['RBU', 'U'], 'rare': ['RBR', 'R'], 'epic': ['RBE', 'E'],
         'showcase': ['RBS', 'S']}
# showcase splits in two more (the user): signature prints (*) and overnumbered ones (a number past the set size)
SIG, OVN = ['RBSIG', 'SIG'], ['RBOVN', 'OVN']
PACKS = ['ogn', 'sfd', 'unl', 'ven', 'rad']
SKIP = {'ogs'}   # Proving Grounds: a starter set, not in the dex
PROMO_API = 'https://api.riftcodex.com/cards?set_id={}&page={}&size=100'
# promo line -> [kind (index.html PROMO_KINDS), code tag]
PROMO = {'PR': ['rb-pr', 'PR'], 'OPP': ['rb-op', 'OPP'], 'JDG': ['rb-judge', 'JDG']}
# the detail view's 출처 (src): the promo line
SRC = {'PR': '프로모션 카드 (PR)', 'OPP': '오거나이즈드 플레이 (OPP)', 'JDG': '심판 배포 (JDG)'}
# a card's set from its set size (opp-017-024: the 24-card Proving Grounds), newest first for the group order
ORIGIN = {'167': ['RAD', '레디언스'], '166': ['VEN', '벤데타'], '219': ['UNL', '언리쉬드'], '221': ['SFD', '스피릿포지드'],
          '298': ['OGN', '오리진'], '024': ['OGS', '프루빙 그라운드']}
# which promos the dex keeps (the user): no Unleashed or Spiritforged cards; of the Origins group only these numbers
# (the Metal prints are their own group and stay)
PROMO_SETS = {'OGN'}
PROMO_OGN = {f'OGN-{n}' for n in (246, 247, 249, 251, 253, 255, 257, 259, 261, 263, 265, 267, 269)}
ORG_PAGE = 'https://riftbound.org/cards/prm-promo-cards'
ORG_IMG = 'https://riftbound.org/storage/cards/prm/{}.webp'
# riftbound.org card slug -> kind (index.html PROMO_KINDS rb-*), first match wins
ORG_KINDS = [(r'^t1s-\d+-005-p$', 'rb-t1s'), (r'^t1a-', 'rb-t1a'), (r'^w26-', 'rb-w26'), (r'^kda-', 'rb-kda'),
             (r'^ogn-(036a|068a|111a|159a|202b|246b)-298-p$', 'rb-arcane'), (r'^(ogn|sfd|unl|ven)-\d+-\d+-p-prizewall$', 'rb-prize')]
ORG_SRC = {'rb-t1s': 'T1 2025 월드 챔피언 시그니처 에디션', 'rb-t1a': '월드 챔피언 T1 플레이어 번들',
           'rb-w26': '2026 월드 챔피언십 세트', 'rb-kda': 'K/DA 쿠튀르 컬렉션', 'rb-arcane': '아케인 박스 세트',
           'rb-prize': '프라이즈 월 메탈'}
# promos only the user has (no list carries them): [code, English name, kind, group, image the user saved]
# 2026 MSI Fan Festa (Korea): the Korean prints handed out at the event
USER_DIR = Path.home() / 'OneDrive' / 'Desktop' / '팩' / '리바'
USER_PROMO = [['OGN-038', 'Jinx', 'rb-event', '2026 MSI 팬 페스타', 'msi 징크스.png'],
              ['OGN-076b', 'Yasuo', 'rb-event', '2026 MSI 팬 페스타', 'msi 야스오.png']]
# riftbound.org cards whose art the user replaced with their own saved image (code -> file in USER_DIR):
# the Arcane Box Set's Chinese prints, a sharper W26-001
USER_ART = {'OGN-202b': '아케인 1.png', 'OGN-036a': '아케인 2.png', 'OGN-068a': '아케인 3.png', 'OGN-111a': '아케인 4.png',
            'OGN-246b': '아케인 5.png', 'OGN-159a': '아케인 6.png', 'W26-001': '월챔 야스오.png'}
ORDER = ['RBSIG', 'RBOVN', 'RBS', 'RBE', 'RBR', 'RBU', 'RBC']


def get(url):
    for k in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=HEAD), timeout=60) as r:
                return r.read()
        except Exception:
            if k == 3:
                raise
            time.sleep(2 * (k + 1))


def fetch(refresh):
    CACHE.mkdir(parents=True, exist_ok=True)
    f = CACHE / 'cards.json'
    if f.exists() and not refresh:
        return json.loads(f.read_text(encoding='utf-8'))
    rows, at = [], 0
    while True:
        d = json.loads(get(API.format(at)))
        rows += d['data']
        at += 200
        if at >= d['metadata']['totalItems']:
            break
        time.sleep(0.3)
    # pages come back a few short of their 200 (the gallery page itself shows the same 1408 of 1416): unpublished entries
    rows = list({c['id']: c for c in rows}.values())
    print(f'{len(rows)} cards ({d["metadata"]["totalItems"]} listed)')
    f.write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding='utf-8')
    return rows


def fetch_promo(refresh):
    f = CACHE / 'promo.json'
    if f.exists() and not refresh:
        return json.loads(f.read_text(encoding='utf-8'))
    out = {}
    for line in PROMO:
        rows, page = [], 1
        while True:
            d = json.loads(get(PROMO_API.format(line, page)))
            rows += d['items']
            if page >= d.get('pages', 1):
                break
            page += 1
            time.sleep(0.3)
        out[line] = rows
        print(line, len(rows))
    f.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding='utf-8')
    return out


def user_name(code):
    import hashlib
    return f'user-{code.lower()}-{hashlib.sha1((USER_DIR / USER_ART[code]).read_bytes()).hexdigest()[:6]}'


def fetch_org(refresh):
    f = CACHE / 'riftbound_org_promo.html'
    if not f.exists() or refresh:
        f.write_bytes(get(ORG_PAGE))
    return f.read_text(encoding='utf-8')


def org_rows(page, ko):
    # -> (riftbound.org promo cards for the kinds in ORG_KINDS, names riftbound_ko.json lacks)
    import html as H
    seen, rows, missing = set(), [], set()
    for m in re.finditer(r'<a[^>]+href="/cards/prm-promo-cards/([^/"]+)/[^"]*"[^>]*>(.*?)</a>', page, re.S):
        slug, text = m.group(1), H.unescape(re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', m.group(2)))).strip()
        t = re.match(r'^([A-Z0-9]+)-(\d+)([a-z*]?) P (.+?)(?: , .*)?$', text)
        kind = next((k for re_, k in ORG_KINDS if re.search(re_, slug)), None)
        if not t or not kind or slug in seen:
            continue
        seen.add(slug)
        pre, num, var, name = t.groups()
        champ, _, sub = name.partition(', ')
        if champ not in ko:
            missing.add(champ)
            continue
        code = f'{pre}-{num}{var}' + ('m' if kind == 'rb-prize' else '')
        org = ORIGIN.get(re.search(r'-(\d+)-p', slug).group(1), [pre, pre])
        # Prize Wall metal: one group per set, ahead of the OPP group (-10 + the set's newest-first rank)
        grp = [f'{org[1]} 메탈', list(ORIGIN).index(re.search(r'-(\d+)-p', slug).group(1)) - 10] if kind == 'rb-prize' else \
            [ORG_SRC[kind], list(ORG_SRC).index(kind)]
        rows.append({'name': ko[champ], 'en': f'{champ} {sub}'.strip(), 'code': code, 'grade': 'RBP', 'rarity': 'P',
                     # the five products file under one kind, 상품 특전, a group each; the Prize Wall metal legends under
                     # 대회 특전 (rb-op) with the OPP cards (the user)
                     'kind': 'rb-op' if kind == 'rb-prize' else 'rb-product', 'sub': grp[0], 'subRank': grp[1],
                     'src': ORG_SRC[kind],
                     # a user image's name carries its content hash: a re-saved image gets a new file (no stale cache)
                     'img': f'assets/cards/riftbound/promo-{user_name(code) if code in USER_ART else slug.replace("*", "s")}.webp',
                     '_url': ORG_IMG.format(slug), **({'_file': USER_DIR / USER_ART[code]} if code in USER_ART else {}),
                     '_k': ([k for _, k in ORG_KINDS].index(kind), grp[1], int(num), var)})
    rows.sort(key=lambda r: r.pop('_k'))
    return rows, missing


def promo_rows(promo, ko):
    # -> (cards for the promo pack, names riftbound_ko.json lacks)
    rows, missing = [], set()
    for line, cards in promo.items():
        kind, tag = PROMO[line]
        for c in cards:
            m = re.match(r'^[a-z]+-(\d+)([a-z]?)-(\d+)$', c['riftbound_id'])
            num, var, size = m.groups()
            if size == '024':   # a Proving Grounds (starter set) card's promo print: no starter cards, as SKIP
                continue
            metal = c['name'].endswith('(Metal)')
            base = re.sub(r'\s*\((Metal|Alternate Art|Launch Exclusive|GG EZ)\)$', '', c['name'])
            champ, _, sub = base.partition(' - ')
            legend = c['classification']['type'] == 'Legend'
            key = {"Rek'sai": "Rek'Sai"}.get(sub if legend and sub else champ, sub if legend and sub else champ)
            if key not in ko:
                missing.add(key)
                continue
            org, org_ko = ORIGIN[size]
            code = f'{org}-{num}{var}{"m" if metal else ""}'
            if org not in PROMO_SETS or metal or code not in PROMO_OGN:
                continue
            grp = ['메탈 프린트', -1] if metal else [f'{org_ko} 카드' + ('' if line == 'OPP' else f' · {tag}'),
                                                   list(ORIGIN).index(size)]
            en = ' '.join([base.replace(' - ', ' ')] + ([f'{champ} {ko[champ]}'] if legend and champ in ko else []) +
                          (['Metal'] if metal else []))
            rows.append({'name': ko[key], 'en': en, 'code': code,
                         'grade': 'RBP', 'rarity': 'P', 'kind': kind, 'sub': grp[0], 'subRank': grp[1],
                         'src': SRC[line] + (' · 메탈 프린트' if metal else ''),
                         'img': f'assets/cards/riftbound/promo-{c["riftbound_id"]}{"-m" if metal else ""}.webp',
                         '_url': c['media']['image_url'], '_k': (list(PROMO).index(line), grp[1], org, int(num), var),
                         **({'wide': True} if c.get('orientation') == 'landscape' else {})})
    rows.sort(key=lambda r: r['_k'])
    seen, out = set(), []
    for r in rows:
        del r['_k']
        if r['code'] not in seen:
            seen.add(r['code'])
            out.append(r)
    return out, missing


def code_of(c):
    return re.sub(r'/\d+$', '', c['publicCode'])


def sort_key(c):
    # number order inside a set: numbered cards, then SP, tokens, runes; a / * after their plain print
    m = re.match(r'^[A-Z]+-(SP|T|R)?(\d+)([a*]?)$', c['code'])
    fam = {None: 0, 'SP': 1, 'T': 2, 'R': 3}[m.group(1)]
    return (fam, int(m.group(2)), m.group(3))


def build(rows, promo, org, images=True, names_only=False):
    ko = json.loads(KO.read_text(encoding='utf-8')) if KO.exists() else {}
    cards = [c for c in rows if c['set']['value']['id'].lower() not in SKIP]
    promos, pmiss = promo_rows(promo, ko)
    extra, omiss = org_rows(org, ko)
    user = [{'name': ko[en], 'en': f'{en} MSI Fan Festa Korean', 'code': code, 'grade': 'RBP', 'rarity': 'P', 'kind': kind,
             'sub': grp, 'subRank': 0, 'src': grp + ' (한국판)', 'img': f'assets/cards/riftbound/promo-user-{code.lower()}.webp',
             '_file': USER_DIR / f} for code, en, kind, grp, f in USER_PROMO]
    promos, pmiss = extra + user + promos, pmiss | omiss
    missing = sorted({c['name'] for c in cards} - set(ko) | pmiss)
    if names_only:
        print('\n'.join(missing))
        print(len(missing), 'missing', file=sys.stderr)
        return
    if missing:
        sys.exit(f'{len(missing)} names missing from tools/riftbound_ko.json (run with --names): {missing[:10]}')
    packs = {p: [] for p in PACKS}
    for c in cards:
        s = c['set']['value']['id'].lower()
        if s not in packs:
            sys.exit(f'unknown set {s!r} on {c["publicCode"]}: add it to PACKS (and index.html riftbound sets)')
        r = c['rarity']['value']['id']
        if r not in GRADE:
            sys.exit(f'unknown rarity {r!r} on {c["publicCode"]}: add it to GRADE (and index.html GRADES)')
        wide = c.get('orientation') == 'landscape'
        grade = GRADE[r]
        if r == 'showcase':
            m = re.match(r'^[A-Z]+-(\d+)([a*]?)/(\d+)$', c['publicCode'])
            if m and m.group(2) == '*':
                grade = SIG
            elif m and not m.group(2) and int(m.group(1)) > int(m.group(3)):
                grade = OVN
        # en (search only, never shown): the English name, a unit's subtitle (Ahri, Alluring) and a legend's champion
        # in English and Korean (Nine-Tailed Fox is Ahri's), so 아리 or Ahri finds her legend too
        champs = [t for t in (c.get('tags') or {}).get('tags', []) if t in ko] if c['cardType']['type'] and \
            c['cardType']['type'][0]['id'] == 'legend' else []
        en = ' '.join([c['name'], c.get('subtitle') or ''] + [f'{t} {ko[t]}' for t in champs]).strip()
        row = {'name': ko[c['name']], 'en': re.sub(r'\s+', ' ', en), 'code': code_of(c), 'grade': grade[0], 'rarity': grade[1],
               'img': f'assets/cards/riftbound/{c["id"].replace("*", "s")}.webp', '_url': c['cardImage']['url']}
        if wide:
            row['wide'] = True
        packs[s].append(row)
    for p, cs in packs.items():
        codes = [c['code'] for c in cs]
        assert len(codes) == len(set(codes)), f'{p}: the same code twice'
        cs.sort(key=lambda c: (ORDER.index(c['grade']), sort_key(c)))
    packs['promo'] = promos   # already in order: kind, group, set, number
    codes = [c['code'] for c in promos]
    assert len(codes) == len(set(codes)), 'promo: the same code twice'
    if images:
        IMG.mkdir(parents=True, exist_ok=True)
        todo = [c for cs in packs.values() for c in cs if not (ROOT / c['img']).exists()]
        print('images to fetch', len(todo))
        for i, c in enumerate(todo):
            w = 560 if c.get('wide') else 400
            if '_file' in c:   # an image the user saved
                im = Image.open(c['_file']).convert('RGB')
            else:
                url = c['_url'] + ('&' if '?' in c['_url'] else '?') + f'w={w}'
                im = Image.open(io.BytesIO(get(url))).convert('RGB')
            if im.width != w:
                im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            if im.width > im.height and not c.get('wide'):   # riftbound.org gives no orientation: a sideways image is a battlefield
                c['wide'] = True
                im = im.resize((560, round(im.height * 560 / im.width)), Image.LANCZOS)
            im.save(ROOT / c['img'], 'WEBP', quality=82, method=6)
            if i % 100 == 0:
                print(i, flush=True)
            time.sleep(0.05)
    for c in packs['promo']:   # riftbound.org cards: a sideways saved image is a battlefield
        f = ROOT / c['img']
        if f.exists() and not c.get('wide'):
            with Image.open(f) as im:
                if im.width > im.height:
                    c['wide'] = True
    for cs in packs.values():
        for c in cs:
            c.pop('_url', None)
            c.pop('_file', None)
    OUT.write_text(json.dumps({'packs': packs}, ensure_ascii=False, separators=(',', ':')), encoding='utf-8')
    print(' '.join(f'{p} {len(c)}' for p, c in packs.items()), '-> data/riftbound-cards.json')


if __name__ == '__main__':
    build(fetch('--refresh' in sys.argv), fetch_promo('--refresh' in sys.argv),
          fetch_org('--refresh' in sys.argv), images='--no-images' not in sys.argv, names_only='--names' in sys.argv)
