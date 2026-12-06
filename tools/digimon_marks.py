"""Which Digimon parallels carry a ★★ or SP mark, read off the card images.

    python tools/digimon_marks.py      # after tools/digimon_sync.py has fetched the images; then rerun digimon_sync.py

A parallel print has a small mark printed just left of its rarity badge: ★ (most parallels), ★★ (the special secret and
super rare parallels) or SP (the special cards). The official card list does not say which, so this finds the ★★ and SP
marks in the card images (assets/cards/digimon/*_P*.webp) by template matching on the image gradient, which holds up on
every frame colour. The templates are cut from cards checked by eye; a new frame colour that is missed gets a template
added below from one of its cards. Every hit was checked by eye when this was written (64 SP, 21 ★★, December 2026).

Writes tools/digimon_marks.json: print id (file stem) -> "SP" or "★★". tools/digimon_sync.py shows that mark as the
card's printed rarity (the dex draws ★★ as two star icons); the card keeps its grade (UR-P, SEC-P...).
"""
import json
from pathlib import Path

import cv2
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
IMG = ROOT / 'assets' / 'cards' / 'digimon'
OUT = ROOT / 'tools' / 'digimon_marks.json'
THRESHOLD = 0.78   # hits score 0.8 and up, everything else 0.75 and below
# (mark, card the template is cut from, (top, bottom, left, right) in its 400px image)
TEMPLATES = [
    ('SP', 'BT26-050_P2', (416, 429, 317, 334)),   # white box on red
    ('SP', 'BT24-084_P2', (433, 446, 318, 334)),   # on yellow
    ('SP', 'EX12-057_P2', (514, 527, 318, 335)),
    ('SP', 'EX6-028_P2', (454, 467, 317, 334)),    # on pale blue
    ('SP', 'EX9-064_P2', (454, 467, 318, 335)),    # on black
    ('SP', 'EX7-062_P2', (514, 527, 317, 334)),    # on pink
    ('★★', 'BT26-103_P2', (509, 522, 315, 328)),   # gold on black
    ('★★', 'EX10-010_P2', (483, 496, 320, 333)),
    ('★★', 'EX7-073_P2', (514, 527, 316, 329)),    # on purple
]


def gradient(stem):
    im = cv2.imread(str(IMG / f'{stem}.webp'), cv2.IMREAD_GRAYSCALE).astype(np.float32)
    return cv2.magnitude(cv2.Sobel(im, cv2.CV_32F, 1, 0), cv2.Sobel(im, cv2.CV_32F, 0, 1))


def main():
    temps = [(mark, gradient(stem)[t:b, l:r]) for mark, stem, (t, b, l, r) in TEMPLATES]
    out = {}
    for p in sorted(IMG.glob('*_P*.webp')):
        g = gradient(p.stem)
        h, w = g.shape
        region = g[int(h * .55):, int(w * .7):]   # the mark sits in the lower right, by the rarity badge
        best = {}
        for mark, t in temps:
            m = cv2.matchTemplate(region, t, cv2.TM_CCOEFF_NORMED)
            # a flat patch scores high against anything: only count windows with about as much edge as the mark
            energy = cv2.boxFilter(region, -1, (t.shape[1], t.shape[0]), anchor=(0, 0))[:m.shape[0], :m.shape[1]]
            m[energy < 0.4 * t.mean()] = 0
            best[mark] = max(best.get(mark, 0), float(m.max()))
        hits = [mark for mark, s in best.items() if s >= THRESHOLD]
        assert len(hits) < 2, f'{p.stem}: both marks found ({best}): check the card by eye'
        if hits:
            out[p.stem] = hits[0]
    OUT.write_text(json.dumps(out, ensure_ascii=False, indent=0) + '\n', encoding='utf-8', newline='\n')
    print({m: sum(v == m for v in out.values()) for m in ('SP', '★★')})


if __name__ == '__main__':
    main()
