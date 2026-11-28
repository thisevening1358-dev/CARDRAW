# Renders the whole-dex "ALL" pack as a liquid-chrome foil pack: a height field (pillowed body, crimped and
# sawtooth-cut ends, creases fanning out of the crimps, liquid folds along the sides, ALL pressed in, a raised chrome
# ornament) shaded by reflecting the hero's studio (ice-white sky, oxblood horizon, cobalt band, softbox strips).
# Usage: python render-pack-all.py <SUIT-Heavy.ttf> <out.png> [word=ALL]
import sys, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter

FONT, OUT = sys.argv[1], sys.argv[2]
WORD = sys.argv[3] if len(sys.argv) > 3 else 'ALL'
OW, OH = 454, 892            # 2x the real packs' 227x446
SS = 2
W, H = OW * SS, OH * SS
rng = np.random.default_rng(7)
yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
u, v = xx / W, yy / H

def smooth(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)

def blur(a, r):
    im = Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(r)), dtype=np.float32) / 255

# ---- silhouette: crimped ends cut with a sawtooth, the body's sides drawn in a little by the pillow
TOP, BOT = 0.074, 0.938
period = W / 27
tri = np.abs(((xx / period) % 1) - 0.5) * 2              # 0..1 triangle wave
tooth = 0.011 * H
body = smooth(TOP + 0.005, TOP + 0.13, v) * smooth(BOT - 0.005, BOT - 0.24, v)
inset = 0.016 * W * body * (0.6 + 0.4 * np.sin(np.pi * np.clip((v - TOP) / (BOT - TOP), 0, 1)))
mask = ((yy > tri * tooth + 2) & (yy < H - 2 - tri * tooth) & (xx > inset + 2) & (xx < W - 2 - inset)).astype(np.float32)

# ---- height field (pixels)
bu = np.clip((xx - inset) / np.maximum(W - 2 * inset, 1), 0, 1)
pillow = np.sqrt(np.clip(1 - np.abs(2 * bu - 1) ** 5, 0, 1)) * body
Hf = 46 * pillow
# heat-sealed crimps: fine vertical ribs, flat otherwise
crimp = 1 - smooth(TOP - 0.004, TOP + 0.004, v) + smooth(BOT - 0.004, BOT + 0.004, v)
rib = np.abs(np.sin(np.pi * xx / (W / 70)))
Hf += crimp * 3.2 * rib
# the seal line where crimp meets body
Hf -= 5 * (np.exp(-((v - TOP - 0.006) / 0.004) ** 2) + np.exp(-((v - BOT + 0.006) / 0.004) ** 2))
# creases fanning out of each crimp into the body, fading as they go
for edge, sign in ((TOP, 1), (BOT, -1)):
    for c in rng.uniform(0.08, 0.92, 9):
        ang = rng.uniform(-0.5, 0.5)
        d = np.clip(sign * (v - edge), 0, None)
        cx = c + ang * d
        Hf -= rng.uniform(4, 9) * np.exp(-((u - cx) / rng.uniform(0.008, 0.02)) ** 2) * np.exp(-d / rng.uniform(0.05, 0.12)) * (d > 0)
# liquid folds hugging the long edges
side = np.exp(-np.minimum(bu, 1 - bu) / 0.09) * body
Hf += 9 * side * np.sin(2 * np.pi * (v * 3.1 + 0.35 * np.sin(2 * np.pi * v * 1.3 + 1.1)))
Hf += 4 * side * np.sin(2 * np.pi * (v * 7.3 + 0.8))
# one broad diagonal swell across the body, the liquid sweep in the references
Hf += 12 * body * np.sin(2 * np.pi * (0.55 * u + 0.9 * v) + 0.6) * np.exp(-((u - 0.5) / 0.55) ** 2)

# soft dents and swells all over the body, so the mirror melts into liquid bands instead of one flat sheet
for _ in range(14):
    cx, cy, r = rng.uniform(0.05, 0.95), rng.uniform(0.15, 0.85), rng.uniform(0.1, 0.24)
    Hf += rng.uniform(-9, 9) * body * np.exp(-(((u - cx) / r) ** 2 + ((v - cy) * 0.55 / r) ** 2))

# ---- the word (ALL, P), raised chrome lettering
font = ImageFont.truetype(FONT, int(W * (0.33 if len(WORD) > 1 else 0.42)))
tm = Image.new('L', (W, H), 0)
dr = ImageDraw.Draw(tm)
bx = dr.textbbox((0, 0), WORD, font=font)
tx, ty = (W - (bx[2] - bx[0])) / 2 - bx[0], H * (0.47 if len(WORD) > 1 else 0.485) - (bx[3] - bx[1]) / 2 - bx[1]
dr.text((tx, ty), WORD, font=font, fill=255)
text = np.asarray(tm, dtype=np.float32) / 255
Hf += 30 * blur(text, 5 * SS) ** 0.6 * np.asarray(tm.filter(ImageFilter.GaussianBlur(0.6 * SS)), dtype=np.float32) / 255 + 6 * text

# ---- ornament: a spiked chrome orb above, a tribal thorn under the word
om = Image.new('L', (W, H), 0)
od = ImageDraw.Draw(om)
ox, oy, orr = W * 0.5, H * 0.3, W * 0.062
od.ellipse([ox - orr, oy - orr, ox + orr, oy + orr], fill=255)
for a, L, wdt in ((90, 2.9, 0.22), (270, 2.9, 0.22), (0, 2.0, 0.2), (180, 2.0, 0.2), (45, 1.45, 0.16), (135, 1.45, 0.16), (225, 1.45, 0.16), (315, 1.45, 0.16)):
    t = math.radians(a)
    tip = (ox + math.cos(t) * orr * L, oy - math.sin(t) * orr * L)
    n = (-math.sin(t), -math.cos(t))
    b1 = (ox + n[0] * orr * wdt * 2, oy + n[1] * orr * wdt * 2)
    b2 = (ox - n[0] * orr * wdt * 2, oy - n[1] * orr * wdt * 2)
    od.polygon([b1, tip, b2], fill=255)
def blade(sx):
    # a tapered thorn: from the middle outward, curling up at the tip
    pts_top, pts_bot = [], []
    for i in range(61):
        s = i / 60
        x = W * 0.5 + sx * W * (0.02 + 0.36 * s)
        y = H * 0.618 + H * 0.006 * math.sin(math.pi * s) - H * 0.018 * s ** 3
        wdt = H * 0.0105 * (1 - s) ** 1.1 + 0.8
        pts_top.append((x, y - wdt)); pts_bot.append((x, y + wdt))
    od.polygon(pts_top + pts_bot[::-1], fill=255)
    # a short back-spur
    od.polygon([(W * 0.5 + sx * W * 0.13, H * 0.622), (W * 0.5 + sx * W * 0.19, H * 0.645), (W * 0.5 + sx * W * 0.17, H * 0.622)], fill=255)
blade(1); blade(-1)
od.polygon([(W * 0.5, H * 0.598), (W * 0.518, H * 0.62), (W * 0.5, H * 0.642), (W * 0.482, H * 0.62)], fill=255)
orn = np.asarray(om.filter(ImageFilter.GaussianBlur(0.6 * SS)), dtype=np.float32) / 255
Hf += 24 * blur(orn, 3.6 * SS) ** 0.6 * orn + 5 * orn
# the orb is a sphere, not a bevel
dist = np.sqrt((xx - ox) ** 2 + (yy - oy) ** 2) / orr
Hf += np.where(dist < 1, 24 * np.sqrt(np.clip(1 - dist ** 2, 0, 1)), 0)

# ---- normals and reflection
gy, gx = np.gradient(Hf)
n = np.dstack([-gx, -gy, np.ones_like(Hf)])
n /= np.linalg.norm(n, axis=2, keepdims=True)
rx, ry, rz = 2 * n[..., 2] * n[..., 0], 2 * n[..., 2] * n[..., 1], 2 * n[..., 2] ** 2 - 1
up = -ry                                                   # image y runs down

# studio: sky to a hard oxblood horizon, cobalt just above it; the viewer stands a little high
e = up * 0.95 + 0.1
# the hero card back's chrome: navy-black depths, a cobalt horizon, ice-blue highlights (kept to the bottom and sides)
stops = [(-1, '#8e97b5'), (-0.45, '#6c7595'), (-0.16, '#5a6383'), (-0.03, '#454c68'), (0.02, '#7d8fcf'), (0.09, '#b2bcdb'),
         (0.2, '#dee4f2'), (0.45, '#f2f5fc'), (1, '#ffffff')]
def hexc(h): return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255
col = np.zeros((H, W, 3), np.float32)
for (e0, c0), (e1, c1) in zip(stops, stops[1:]):
    t = np.clip((e - e0) / (e1 - e0), 0, 1)[..., None]
    sel = ((e >= e0) & (e < e1))[..., None] if e1 != 1 else (e >= e0)[..., None]
    col = np.where(sel, hexc(c0) * (1 - t) + hexc(c1) * t, col)
col = np.where((e < -1)[..., None], hexc('#0d070a'), col)
col = np.where((e >= 1)[..., None], 1.0, col)
# dark studio walls at the sides
col *= (1 - 0.3 * smooth(0.25, 0.85, np.abs(rx)))[..., None]
# softbox strips (bright where the reflection points into them) and one cobalt sweep
sky = smooth(-0.15, 0.05, e)[..., None]
col += sky * 0.75 * np.exp(-((rx + 0.38) / 0.05) ** 2)[..., None]
col += sky * 0.5 * np.exp(-((rx - 0.3) / 0.02) ** 2)[..., None]
# clearcoat: the same lacquer as the hero's card back, a crisp lift on every surface facing the overhead light
col += 0.22 * smooth(0.55, 0.85, up)[..., None]
# the hero chrome's blue cast (material colour #e6ecff)
col *= np.array([0.93, 0.95, 1.0], np.float32)
col += sky * np.exp(-((rx - 0.6) / 0.05) ** 2)[..., None] * hexc('#4a6cf0') * 0.45
# fine grain, as metallised film has
col += rng.normal(0, 0.012, (H, W, 1)).astype(np.float32)
img = np.clip(col, 0, 1)
rgba = np.dstack([img, mask])
out = Image.fromarray((rgba * 255).astype(np.uint8), 'RGBA').resize((OW, OH), Image.LANCZOS)
# sparkles on the ornament, like glints on cut chrome
sp = ImageDraw.Draw(out)
def glint(x, y, s):
    for k in range(3, 0, -1):
        a = int(255 * (0.35 + 0.65 * (1 - k / 3)))
        sp.polygon([(x, y - s * k / 3), (x + s * 0.09, y), (x, y + s * k / 3), (x - s * 0.09, y)], fill=(255, 255, 255, a))
        sp.polygon([(x - s * k / 3 * 0.8, y), (x, y + s * 0.09), (x + s * k / 3 * 0.8, y), (x, y - s * 0.09)], fill=(255, 255, 255, a))
glint(OW * 0.47, OH * 0.29, 18)
glint(OW * 0.79, OH * 0.73, 10)
out.save(OUT)
print('ok', out.size)
