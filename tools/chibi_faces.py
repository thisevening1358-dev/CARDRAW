"""The eyelid pictures of the chibi's faces (assets/3d/chibi/face_NN.glb), for blinking and for the eye colour.

    python tools/chibi_faces.py            # every face_NN.glb there is (or: python tools/chibi_faces.py 01 05)

A face is one flat picture (brows, eyes, blush on clear) worn on the head, so a blink needs no rig: the picture is
swapped, and the eyes and the blush move up and down apart because each is its own layer. From each face's own picture
this makes, beside it:
  face_NN_open.webp   brows and eyes alone, the blush taken out from under them
  face_NN_half.webp   the same, eyes half shut: what is under the lowered lid stays, the lid line is drawn over it
  face_NN_shut.webp   the same, eyes shut: one lid line
  face_NN_blush.webp  the blush alone; what the eye covered is filled in from the blush's own shape
  face_NN_iris.png    where the eye colour goes: red = the open eye's iris, green = the part still seen half shut
A drawing of your own may take the place of open, half or shut: same size, same place, clear background.
For a new face: put face_NN.glb there, add its line to FACES, run this, look at the pictures.
"""
import io, json, struct, sys
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

DIR = Path(__file__).resolve().parent.parent / 'assets' / '3d' / 'chibi'
# seed: a point in the left iris (the right one is its mirror). drop: how far down the eye the shut lid rests (0 to 1).
# above: the iris's top, where the lid is as dark as the iris. line: the lid line's thickness in px. lash: lashes at the outer end. wide: the line's length against the eye's
FACES = {
    '00': dict(seed=(280, 260), above=181, drop=.60, line=13, lash=3),
    '01': dict(seed=(305, 480), drop=.50, line=13, lash=0, wide=1.3),
    '02': dict(seed=(268, 520), drop=.62, line=22, lash=2),
    '03': dict(seed=(285, 520), drop=.60, line=15, lash=2),
    '04': dict(seed=(260, 540), drop=.60, line=16, lash=3),
    '05': dict(seed=(200, 540), drop=.62, line=20, lash=2),
}


def spread(m, n):                                          # a mask grown by n px (n < 0: shrunk)
    im = Image.fromarray(m.astype(np.uint8) * 255)
    return np.array(im.filter((ImageFilter.MaxFilter if n > 0 else ImageFilter.MinFilter)(2 * abs(n) + 1))) > 0


def joined(m, x, y):                                       # what of a mask is joined to a point
    im = Image.fromarray(m.astype(np.uint8) * 255).copy()
    assert m[y, x], (x, y)
    ImageDraw.floodfill(im, (int(x), int(y)), 128)
    return np.array(im) == 128


def filled(m):                                             # a mask with its holes closed
    p = np.pad(~m, 1, constant_values=True)
    return ~joined(p, 0, 0)[1:-1, 1:-1]


def picture(no):
    b = (DIR / f'face_{no}.glb').read_bytes()
    n = struct.unpack('<I', b[12:16])[0]
    j = json.loads(b[20:20 + n])
    v = j['bufferViews'][j['images'][0]['bufferView']]
    o = 28 + n + v.get('byteOffset', 0)
    return np.array(Image.open(io.BytesIO(b[o:o + v['byteLength']])).convert('RGBA'))


def make(no, cfg):
    img = picture(no)
    H, W = img.shape[:2]
    rgb, al = img[..., :3].astype(float), img[..., 3]
    lum = rgb @ [.3, .59, .11] / 255
    pink = (rgb[..., 0] > rgb[..., 1] * 1.25) & (al > 8) & (lum > .4)
    solid = (al >= 200) & ~pink
    rosy = (rgb[..., 0] > rgb[..., 1] * 1.15) & (al > 0) & (lum > .4)
    clean, blush = img.copy(), np.zeros_like(img)
    todo = []
    iris = np.zeros((H, W, 3), np.uint8)
    lines = []
    for side in (0, 1):
        sx, sy = (cfg['seed'][0] if not side else W - 1 - cfg['seed'][0]), cfg['seed'][1]
        eye = filled(joined(solid, sx, sy))
        near = spread(eye, 34)         # the eye with its lashes and soft shadow
        # the skin and blush under it: the blush is even about its middle, so its lower and outer side fill the rest
        mine = (np.arange(W) < W // 2) if not side else (np.arange(W) >= W // 2)
        ys, xs = np.nonzero(pink & mine[None, :] & ~near)
        a = al[ys, xs].astype(float)
        best = None                                         # the blush is a soft oval: find its middle and shape
        b = slice(None, None, max(1, len(xs) // 4000))
        wide_ = xs.max() - xs.min()
        for step in (24, 8, 3, 1):
            c0 = best[1:] if best else ((xs.min() + xs.max()) / 2, ys.max() - wide_ / 2, 1.0)
            for dx in range(-3, 4):
                for dy in range(-3, 4):
                    for dq in range(-3, 4):
                        c = (c0[0] + dx * step, c0[1] + dy * step, c0[2] + dq * step / 160)
                        if c[2] <= .3:
                            continue
                        r = np.hypot(xs[b] - c[0], (ys[b] - c[1]) / c[2])
                        k = np.argsort(r)
                        e = np.abs(np.diff(a[b][k])).mean()
                        if best is None or e < best[0]:
                            best = (e, *c)
        _, cx, cy, q = best
        r = np.hypot(xs - cx, (ys - cy) / q).astype(int)
        n = np.bincount(r)
        prof = np.interp(np.arange(len(n) + 1), np.nonzero(n)[0], (np.bincount(r, a)[n > 0] / n[n > 0]))
        prof[-1] = 0
        tone = np.median(rgb[ys, xs][a > a.max() * .5], axis=0)
        yy, xx = np.nonzero(near)
        rr = np.hypot(xx - cx, (yy - cy) / q)
        fill = np.zeros((len(yy), 4))
        fill[:, :3] = tone
        fill[:, 3] = np.interp(rr, np.arange(len(prof)), prof, right=0)
        only = rosy & ~near & mine[None, :]                 # beside the eye the blush is as drawn; under it, by its shape
        blush[only] = img[only]
        blush[yy, xx] = np.rint(fill)
        clean[only] = 0
        a0, ab = al[near] / 255, blush[..., 3][near] / 255   # what lies over the blush near the eye (its soft shadow), alone
        over = np.clip((a0 - ab) / np.maximum(1 - ab, .01), 0, 1)
        c0 = (rgb[near] * a0[:, None] - tone * (ab * (1 - over))[:, None]) / np.maximum(over, .01)[:, None]
        over[(over < .02) | ((over < .4) & rosy[near] & (lum[near] > .5))] = 0
        clean[near] = np.rint(np.column_stack([np.clip(c0, 0, 255), over * 255]))
        clean[near & (al == 255)] = img[near & (al == 255)]
        # the lid's own line over the eye, and where it rests when shut
        cols = np.nonzero(eye.sum(0) > eye.sum(0).max() * .33)[0]
        x0, x1 = cols[0], cols[-1]
        top = np.array([np.nonzero(eye[:, x])[0][0] for x in range(x0, x1 + 1)], float)
        low = np.nonzero(eye[:, x0:x1 + 1].any(1))[0][-1]
        u = np.linspace(-1, 1, x1 - x0 + 1)
        tilt = np.polyfit(u, top, 1)[0] * .45
        tall = low - top.min()
        rest = top.min() + tall * cfg['drop'] + tilt * u + tall * .13 * (1 - u * u)
        lid = top + (rest - top) * .55
        under = np.zeros((H, W), bool)
        for x in range(max(0, x0 - 40), min(W, x1 + 41)):
            under[int(lid[min(max(x - x0, 0), len(lid) - 1)]):, x] = True
        cut = near & ~under
        todo.append((near, cut))
        # the iris: the dark joined to the seed, without the lid's flat colour, its highlights filled in
        c = np.array([x for x in rgb[eye & (np.arange(H)[:, None] < np.median(top) + tall * .12)] if x @ [.3, .59, .11] < 90])
        flat, n = np.unique(c.astype(int), axis=0, return_counts=True)
        ink = flat[n.argmax()]
        isdark = eye & (lum < .5)
        isdark[:cfg.get('above', 0)] = False
        if 'above' not in cfg and cfg['lash']:              # the lid is one flat colour: in each column the iris starts where it ends
            flat_ = np.abs(rgb - ink).max(-1) < 1
            for x in np.nonzero(eye.any(0))[0]:
                y = np.nonzero(eye[:, x])[0][0]
                run = np.nonzero(flat_[y:y + 6, x])[0]
                if len(run):
                    y += run[0]
                    while flat_[y, x]:
                        y += 1
                    isdark[:y + 1, x] = False
        ir = spread(filled(joined(spread(isdark, -2), sx, sy)), 2) & eye & (isdark | (lum >= .5))
        iris[..., 0][ir] = 255
        iris[..., 1][ir & under] = 255
        lines.append((x0, x1, u, lid, rest, ink, side))

    half, shut = clean.copy(), clean.copy()
    for near, cut in todo:
        half[cut] = 0
        shut[near] = 0

    def draw(pic, k):
        S = 4
        over = Image.new('RGBA', (W * S, H * S), (0, 0, 0, 0))
        d = ImageDraw.Draw(over)
        for x0, x1, u, lid, rest, ink, side in lines:
            y = rest if k else lid
            wide = cfg.get('wide', 1) if k else 1
            mid, hw = (x0 + x1) / 2, (x1 - x0) / 2 * wide + 3
            px, t = mid + u * hw, cfg['line'] * (1 - .72 * np.abs(u) ** 3) / 2
            col = tuple(int(v) for v in ink) + (255,)
            d.polygon([(a * S, b * S) for a, b in zip(px, y - t)] + [(a * S, b * S) for a, b in zip(px[::-1], (y + t)[::-1])], fill=col)
            out = 1 if side else -1                         # the outer end's lashes, short and pointing out and down
            for q in range(cfg['lash']):
                uu = out * (.98 - .15 * q)
                i = int(round((uu + 1) / 2 * (len(u) - 1)))
                L = cfg['line'] * (1.55 - .25 * q)
                bx, by = px[i], y[i]
                tip = (bx + out * L * (1 - .25 * q), by + L * (.35 + .3 * q))
                w = cfg['line'] * .22
                d.polygon([(bx * S - w * S, by * S), (bx * S + w * S, by * S - w * S), (tip[0] * S, tip[1] * S), (bx * S, by * S + w * S * 1.6)], fill=col)
        return Image.alpha_composite(Image.fromarray(pic), over.resize((W, H), Image.LANCZOS))
    a, b = draw(half, 0), draw(shut, 1)
    a.save(DIR / f'face_{no}_half.webp', quality=90, method=6, exact=True)
    b.save(DIR / f'face_{no}_shut.webp', quality=90, method=6, exact=True)
    Image.fromarray(clean).save(DIR / f'face_{no}_open.webp', quality=95, method=6, exact=True)
    Image.fromarray(blush).save(DIR / f'face_{no}_blush.webp', quality=90, method=6, exact=True)
    Image.fromarray(iris).save(DIR / f'face_{no}_iris.png', optimize=True)
    return Image.fromarray(img), Image.fromarray(clean), Image.fromarray(blush), a, b, iris


if __name__ == '__main__':
    sheet = None
    want = [x for x in sys.argv[1:] if x in FACES] or list(FACES)
    show = next((x.split('=', 1)[1] for x in sys.argv if x.startswith('--sheet=')), None)
    rows = []
    for no in want:
        o, c, d, a, b, m = make(no, FACES[no])
        up = Image.new('RGBA', o.size)                      # the layers put back together, the eyes and the blush moved apart
        k = o.height // 13
        up.alpha_composite(d.crop((0, k, o.width, o.height)), (0, 0))
        up.alpha_composite(c.crop((0, 0, o.width, o.height - k)), (0, k))
        t = np.array(c).astype(float)
        t[..., :3][m[..., 0] > 0] = t[..., :3][m[..., 0] > 0] * .4 + np.array([40, 120, 255]) * .6
        rows.append([o, c, Image.alpha_composite(d, b), up, Image.fromarray(t.astype(np.uint8))])
        print(no, 'done')
    if show:
        sheet = Image.new('RGB', (5 * 400, len(rows) * 330), (255, 225, 211))
        for r, row in enumerate(rows):
            for c, im in enumerate(row):
                k = im.crop((0, 0 if im.height == 512 else 150, 1024, 512 if im.height == 512 else 950)).resize((396, 198 if im.height == 512 else 309), Image.LANCZOS)
                sheet.paste(k, (c * 400, r * 330), k)
        sheet.save(show)
