"""Where each One Piece promo card comes from, for the promo dex's grouping (used by tools/onepiece_sync.py).

The official Japanese card list (onepiece-cardgame.com/cardlist/?series=550901) gives every promo card its
入手情報 (how it was handed out). source_of() turns that into [kind, Korean source name, rank]:
  kind: the group chip (op-pack, op-sbp, op-league, op-meet, op-mag, op-movie, op-event, op-product), the
        ids in PROMO_KINDS in index.html
  name: the source in Korean, a subheading inside its group (WHOLE for one-offs, RULES for the recurring words)
  rank: newest source first inside a group (by date; packs by series and volume)
A source this cannot put in Korean (Japanese left over) stops the sync: add it to WHOLE.
"""
import re
WHOLE = {
 '始めようキャンペーン プロモーションパック': '시작하자 캠페인 프로모션 팩',
 '3周年！ワンピースカードトレジャーキャンペーンパック': '3주년 원피스 카드 트레저 캠페인 팩',
 'メラメラの実争奪戦 上位記念品': '이글이글 열매 쟁탈전 상위 기념품',
 'セブンイレブンタイアップキャンペーン オリジナルカード': '세븐일레븐 타이업 캠페인 오리지널 카드',
 'モスバーガータイアップキャンペーン オリジナルカード': '모스버거 타이업 캠페인 오리지널 카드',
 '「プロモーションカードセット2025」ゲットキャンペーン': '「프로모션 카드 세트 2025」 겟 캠페인',
 'ONE PIECE ODYSSEYデラックスエディション': 'ONE PIECE ODYSSEY 디럭스 에디션',
 'シリアルナンバー入りルフィ ゲットキャンペーン': '시리얼 넘버 루피 겟 캠페인',
 'シリアルナンバー入りナミ ゲットキャンペーン': '시리얼 넘버 나미 겟 캠페인',
 '『ONE PIECE学園 10巻』付録': '『ONE PIECE 학원』 10권 부록',
 '一番くじ ONE PIECE CARD GAME 購入者特典': '이치방쿠지 ONE PIECE CARD GAME 구입 특전',
 '『MONSTERS 一百三情飛龍侍極』セットBOX特典': '『MONSTERS 일백삼정 비룡시극』 세트 BOX 특전',
 'ONE PIECE magazine別冊 Focus on〝ONE PIECE FAN LETTER〟付録': 'ONE PIECE magazine 별책 Focus on "ONE PIECE FAN LETTER" 부록',
 'ONE PIECE magazine 特集 週刊少年ジャンプとONE PIECE 020 付録': 'ONE PIECE magazine 특집 주간 소년 점프와 ONE PIECE 020 부록',
 '『ONE PIECE FILM RED』第2弾入場者プレゼント チュートリアルデッキ': '『ONE PIECE FILM RED』 2탄 입장 특전 튜토리얼 덱',
 '『ONE PIECE FILM RED』入場者プレゼント フィナーレセット': '『ONE PIECE FILM RED』 입장 특전 피날레 세트',
 '『ONE PIECE FILM RED』入場者プレゼント アンコールパック': '『ONE PIECE FILM RED』 입장 특전 앙코르 팩',
 'ONE PIECEカードゲーム SOUND LOADER Volume.1 特典カード': 'ONE PIECE 카드 게임 SOUND LOADER Volume.1 특전 카드',
 'ONE PIECEカードゲーム SOUND LOADER Volume.2 特典カード': 'ONE PIECE 카드 게임 SOUND LOADER Volume.2 특전 카드',
 '交流会(小学生以下限定含む)': '교류회 (초등학생 이하 한정 포함)',
}
RULES = [
 (r'「ONE PIECE CARD GAME (\w+) ANNIVERSARY COMPLETE GUIDE」限定特典カード', r'ONE PIECE CARD GAME \1 ANNIVERSARY COMPLETE GUIDE 한정 특전 카드'),
 (r'ONE PIECE CARD GAME (\w+) ANNIVERSARY COMPLETE GUIDE付録', r'ONE PIECE CARD GAME \1 ANNIVERSARY COMPLETE GUIDE 부록'),
 (r'ONE PIECEカードゲーム ', ''),
 (r'BANDAI CARD GAMES Fest ?([\d-]+)', r'BANDAI CARD GAMES Fest \1'),
 (r'来場記念品', '방문 기념품'), (r'来場者特典', '방문 특전'), (r'in Tokyo', '도쿄'),
 (r'プロモーションパックEX', '프로모션 팩 EX'), (r'プロモーションパック', '프로모션 팩'), (r'プロモーションカードセット', '프로모션 카드 세트'),
 (r'スタンダードバトルパック', '스탠다드 배틀 팩'), (r'スタンダードバトル', '스탠다드 배틀'), (r'フラッグシップバトル', '플래그십 배틀'),
 (r'エクストラグランドバトル', '엑스트라 그랜드 배틀'), (r'8パックバトル', '8팩 배틀'), (r'チャンピオンシップセット', '챔피언십 세트'), (r'チャンピオンシップ', '챔피언십'),
 (r'交流会', '교류회'), (r'開催記念品', '개최 기념품'), (r'決勝トーナメント上位記念品', '결승 토너먼트 상위 기념품'), (r'エリア決勝大会権利獲得記念品', '지역 결승 대회 진출 기념품'),
 (r'エリア決勝大会', '지역 결승 대회'), (r'決勝大会', '결승 대회'), (r'エリア大会', '지역 대회'), (r'予選', '예선'), (r'(\d)次', r'\1차'),
 (r'優勝記念品', '우승 기념품'), (r'上位記念品', '상위 기념품'), (r'ベスト(\d+)記念品', r'베스트 \1 기념품'), (r'記念品', '기념품'), (r'優勝', '우승'),
 (r'週刊少年ジャンプ', '주간 소년 점프'), (r'最強ジャンプ', '최강 점프'), (r'Vジャンプ', 'V점프'), (r'ジャンプGIGA', '점프 GIGA'), (r'勉タメジャンプ', '벤타메 점프'),
 (r'ワンピース・マガジン', 'ONE PIECE magazine'), (r'合併特大号', '합병 특대호'), (r'特大号', '특대호'), (r'(\d+)号', r'\1호'),
 (r'応募者全員大サービス', '응모자 전원 대서비스'), (r'応募者全員サービス', '응모자 전원 서비스'), (r'付録', '부록'),
 (r'（(\d{4})年(\d+)月(\d+)日売）', r' (\1.\2.\3 발매)'), (r'(\d{4})年(\d+)月~(\d+)月', r'\1년 \2~\3월'), (r'(\d{4})年(\d+)月', r'\1년 \2월'),
 (r'(\d+)月', r'\1월'), (r'ONE PIECE DAY’(\d+)', r"ONE PIECE DAY'\1"),
 (r'\s*\u200b\s*', ' '), (r'\s+', ' '), (r' \(', ' ('), (r'(\S)\(', r'\1 ('),
]
RULES.insert(len(RULES) - 4, (r'(\d{4})年', r'\1년'))


def tr(s):
    s = re.sub(r'\s*カードリスト$', '', s).replace('\u200b', '').strip()
    if s in WHOLE:
        return WHOLE[s]
    for a, b in RULES:
        s = re.sub(a, b, s)
    s = re.sub(r'(?<=[가-힣])(?=[0-9A-Za-z])', ' ', s)
    s = re.sub(r'(?<=[0-9][월년호])(?=[가-힣A-Za-z])', ' ', s)
    s = s.replace('号', '호').replace('・', '·')
    s = re.sub(r'(?<=\S)(부록|응모자|방문|예선|결승|합병)', r' \1', s)
    s = re.sub(r'(예선)(?=\S)', r'\1 ', s)
    s = re.sub(r'(?<=\d)(?=Season)|(?<=Season)(?=\d)', ' ', s)
    return re.sub(r'\s+', ' ', s).strip()


def kind(s):
    if 'FILM RED' in s: return 'op-movie'
    if 'スタンダードバトルパック' in s: return 'op-sbp'
    if re.search(r'プロモーション(パック|カードセット)|始めようキャンペーン|トレジャーキャンペーンパック', s) and 'ゲットキャンペーン' not in s:
        return 'op-pack'
    if re.search(r'ジャンプ|magazine|マガジン|GIGA|学園', s): return 'op-mag'
    if '交流会' in s: return 'op-meet'
    if re.search(r'バトル|チャンピオンシップ|争奪戦', s): return 'op-league'
    if re.search(r'Fest|ONE PIECE DAY', s): return 'op-event'
    return 'op-product'


# Release dates for sources whose name gives none (or no year), so they sort by date with the rest.
# Estimates, not official dates: from the highest P- number among their cards (P- numbers go out in release order;
# dated magazines pin them: P-41 2023.8, P-66 2024.3, P-81 2024.8, P-108 2025.8, P-121 2026.3) and the newest set
# they reprint. Products added from other lists (tools/onepiece_sync.py EN_EXTRA, USER_EXTRA): retailer release dates.
DATED = {
    '스탠다드 배틀 9월 우승 기념품': (2022, 9), '스탠다드 배틀 12월 우승 기념품': (2022, 12),
    '스탠다드 배틀 3월 우승 기념품': (2023, 3), '스탠다드 배틀 6월 우승 기념품': (2023, 6),
    '이글이글 열매 쟁탈전 상위 기념품': (2024, 12),
    '챔피언십 25-26 Season 1 지역 결승 대회 베스트 32 기념품': (2025, 10),
    '챔피언십 25-26 Season 2 결승 대회 베스트 32 기념품': (2026, 3),
    '챔피언십 25-26 Season 2 결승 토너먼트 상위 기념품': (2026, 3),
    '챔피언십 25-26 Season 2 지역 결승 대회 진출 기념품': (2026, 3),
    "ONE PIECE DAY'23 방문 특전": (2023, 7), "ONE PIECE DAY'24 방문 특전": (2024, 7),
    "ONE PIECE DAY'26 프리미엄 카드 컬렉션": (2026, 8, 22),
    'BANDAI CARD GAMES Fest 23-24 World Tour TOUR FINAL in JAPAN 방문 기념품': (2024, 2),
    'BANDAI CARD GAMES Fest 24-25 World Tour 방문 기념품': (2024, 9),
    'BANDAI CARD GAMES Fest 25-26 도쿄 방문 기념품': (2025, 10),
    'V점프 10월 특대호 응모자 전원 서비스': (2023, 8),
    'ONE PIECE magazine 특집 주간 소년 점프와 ONE PIECE 020 부록': (2025, 2),
    'ONE PIECE magazine 특집 히로인즈 021 부록': (2026, 12, 11),
    'ONE PIECE magazine 별책 Focus on "ONE PIECE FAN LETTER" 부록': (2025, 5),
    '『ONE PIECE 학원』 10권 부록': (2025, 6),
    '『ONE PIECE FILM RED』 2탄 입장 특전 튜토리얼 덱': (2022, 8),
    '『ONE PIECE FILM RED』 입장 특전 피날레 세트': (2022, 11),
    '『ONE PIECE FILM RED』 입장 특전 앙코르 팩': (2023, 11),
    'ONE PIECE CARD GAME 1st ANNIVERSARY COMPLETE GUIDE 한정 특전 카드': (2023, 7),
    'ONE PIECE CARD GAME 2nd ANNIVERSARY COMPLETE GUIDE 한정 특전 카드': (2024, 7),
    'ONE PIECE CARD GAME 3rd ANNIVERSARY COMPLETE GUIDE 부록': (2025, 7),
    '세븐일레븐 타이업 캠페인 오리지널 카드': (2023, 7),
    'ONE PIECE 카드 게임 SOUND LOADER Volume.1 특전 카드': (2023, 12),
    'ONE PIECE 카드 게임 SOUND LOADER Volume.2 특전 카드': (2024, 3),
    '시리얼 넘버 루피 겟 캠페인': (2024, 3), '시리얼 넘버 나미 겟 캠페인': (2024, 6),
    '『MONSTERS 일백삼정 비룡시극』 세트 BOX 특전': (2024, 5),
    'ONE PIECE ODYSSEY 디럭스 에디션': (2024, 7),
    '모스버거 타이업 캠페인 오리지널 카드': (2024, 8),
    '「프로모션 카드 세트 2025」 겟 캠페인': (2025, 7),
    '이치방쿠지 ONE PIECE CARD GAME 구입 특전': (2025, 10),
    'SPC-01 슈퍼 프리미엄 컬렉션 Vol.1 (아시아 한정)': (2026, 11, 13),
    '히로인즈 2 기프트 컬렉션 (영문판)': (2026, 11, 20),
    '일러스트 박스 Vol.9 (영문판)': (2026, 12, 4), '일러스트 박스 Vol.10 (영문판)': (2026, 12, 4),
}


def when(ko):
    """(year, month, day, volume) for newest-first order; 0 where the name gives none"""
    v = re.search(r'(?:Vol|vol|Volume|Season|WAVE)\.? ?(\d+)', ko)
    v = int(v.group(1)) if v else 0
    if ko in DATED:
        y, m, dd = (DATED[ko] + (0,))[:3]
        return (y, m, dd, v)
    d = re.search(r'\((\d{4})\.(\d+)\.(\d+) 발매\)', ko)
    if d:
        y, m, dd = map(int, d.groups())
    else:
        y = re.search(r'(?<!\d)(20\d\d)(?!\d)', ko)
        y = int(y.group(1)) if y else 0
        m = re.search(r'(\d+)(?:~\d+)?월', ko)
        m, dd = (int(m.group(1)) if m else 0), 0
    return (y, m, dd, v)


# sources the user put together: the card shows under the second one
SAME_AS = {
}


def sources(raw):
    """raw: card id -> 入手情報. Returns card id -> [kind, Korean name, rank]."""
    raw = {cid: re.sub(r'\s*カードリスト$', '', s).strip() for cid, s in raw.items()}
    raw = {cid: SAME_AS.get(s, s) for cid, s in raw.items()}
    names = {s: tr(s) for s in set(raw.values())}
    bad = [s for s, k in names.items() if re.search(r'[\u3040-\u30ff\u4e00-\u9fff]', k)]
    assert not bad, f'promo sources left in Japanese, add them to WHOLE in tools/onepiece_promo_src.py: {bad}'
    # packs (프로모션 팩, 스탠다드 배틀 팩) print no date: the main series by volume ("2022" and "2022 Vol.2" were its
    # Vol.1 and 2), then the EX series, then the rest; a dated one (카드 세트 2026) still goes by its year
    rank = ranks({names[s]: kind(s) for s in names})
    return {cid: [kind(s), names[s], rank[names[s]]] for cid, s in raw.items()}


def order_key(ko, k):
    """newest-first sort key of a Korean source name of kind k"""
    if k not in ('op-pack', 'op-sbp'):
        return (when(ko), ko)
    y, m, d, v = when(ko)
    if re.search(r' 2022( |$)', ko):
        y, v = 0, v or 1
    line = 1 if ' EX ' in ko else 2 if re.search(r'(프로모션|스탠다드 배틀) 팩 (Vol|2022)', ko) else 0
    return ((y, line, v, m, d), ko)


def ranks(kinds):
    """kinds: Korean source name -> kind. Returns name -> rank, 0 the newest."""
    order = sorted(kinds, key=lambda ko: order_key(ko, kinds[ko]), reverse=True)
    return {ko: i for i, ko in enumerate(order)}


def rerank(rows):
    """promo rows [..., kind, source, rank]: rank again with every source in (sources added after sources())"""
    rank = ranks({r[7]: r[6] for r in rows})
    for r in rows:
        r[8] = rank[r[7]]


def fetch(get):
    """card id -> 入手情報 from the official promo card list; get(url) -> bytes"""
    import html
    page = get('https://www.onepiece-cardgame.com/cardlist/?series=550901').decode('utf-8', 'replace')
    raw = {}
    for part in page.split('<dl class="modalCol" id="')[1:]:
        g = re.search(r'入手情報</h3>(.*?)</div>', part, re.S)
        raw[part[:part.find('"')]] = html.unescape(re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', g.group(1))).strip()) if g else ''
    return raw
