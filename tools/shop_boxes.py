"""The card shop's shelves (assets/3d/shop-cardraw.json: one game a shelf): the newest packs of each shelf's game, and a booster box for each.
A box is made from its pack's picture the way real ones are printed: the art fills the front to its edges, and the colours at those edges run on
round the corners over the sides and the lid, which carry the set's name.
Writes assets/3d/shop-packs.webp (42 packs, 14 a row, as shop3d.js's G.packs) and assets/3d/shop-boxes.webp (one row a shelf: front, side, lid).
The official shop has only Pokemon's, three rows of eight: assets/3d/shop-official-boxes.webp, their ids in shop-official.json; of these only today's three are shown.
Run again when a game gets a new pack, and raise PLAN_V in shop3d.js."""
import json, os, re
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); os.chdir(ROOT)
PLAN = json.load(open('assets/3d/shop-cardraw.json', encoding='utf-8')); GAMES = [p['game'] for p in PLAN['parts'] if p['kind'] == 'shelf']; N = PLAN['goods']['packs']
FW, FH, SW, LH = 150, 258, 103, 103; S = 3      # front, side, lid in the sheet; drawn S times as large
FONT = 'C:/Windows/Fonts/malgunbd.ttf'

def packs_of(game, n=N):                               # [(id, name)], newest first; where packs belong to titles, one of each title
    if game == 'pokemon': got = [(p['id'], p['name'], p['id']) for p in json.load(open('data/game/pokemon-packs.json', encoding='utf-8'))['packs']]
    else:
        t = open('index.html', encoding='utf-8').read(); i = t.index(f"GAMES.find(g => g.id === '{game}').sets = ["); got = []
        for line in t[i:t.index('];', i)].split('\n'):
            m = re.search(r"\{ id: '([^']+)', name: '((?:[^'\\]|\\.)*)'", line); ip = re.search(r"ip: '([^']+)'", line)
            if m and m[1] != 'promo': got.append((m[1], m[2].replace("\\'", "'"), ip[1] if ip else m[1]))
    seen, out = set(), []
    for pid, name, ip in got:
        if ip not in seen and os.path.exists(f'assets/sets/{game}/{pid}.png'): seen.add(ip); out.append((pid, name))
    return out[:n]

def art(game, pid):                               # the pack without its empty border
    a = Image.open(f'assets/sets/{game}/{pid}.png').convert('RGBA'); return a.crop(a.getchannel('A').point(lambda v: 255 if v > 40 else 0).getbbox())
def blur(a, r): return np.asarray(Image.fromarray(np.uint8(np.clip(a, 0, 255))).filter(ImageFilter.GaussianBlur(r)), float)
def lum(c): return float(np.dot(c, (.299, .587, .114)))/255
def key(im):                                      # the pack's own colour: the one that fills most of it, vivid ones before greys; deep enough for white lettering
    q = im.convert('RGB').resize((60, 104), Image.BOX).quantize(10, Image.MEDIANCUT); pal = np.array(q.getpalette()[:30], float).reshape(-1, 3); best = (0, None)
    for n, i in q.getcolors():
        c = pal[i]; hi, lo = c.max(), c.min(); s = n*(.12+((hi-lo)/max(hi, 40))**1.3)*(.35+min(1, hi/170))
        if s > best[0]: best = (s, c)
    c = best[1]; g = c.mean(); c = np.clip(g+(c-g)*1.2, 0, 255); m = lum(c); return np.clip(c*(min(1, .34/m) if m > .34 else min(2.2, .2/max(m, .02)) if m < .2 else 1), 0, 235)

def text(im, s, box, size, turned=False):         # white, centred in box, as large as fits, in two lines where one would be small
    x0, y0, x1, y1 = box; w, h = (y1-y0, x1-x0) if turned else (x1-x0, y1-y0); best = None
    words = s.split(' '); ways = [s]+[' '.join(words[:i])+'\n'+' '.join(words[i:]) for i in range(1, len(words))]
    for way in ways:
        z = size
        while z > 8:
            f = ImageFont.truetype(FONT, z); b = ImageDraw.Draw(im).multiline_textbbox((0, 0), way, font=f, align='center', spacing=z*.18)
            if b[2]-b[0] <= w and b[3]-b[1] <= h: break
            z -= 1
        if not best or z > best[0]*1.12: best = (z, way, f, b)
    z, way, f, b = best; L = Image.new('RGBA', (w, h), (0, 0, 0, 0)); p = ((w-b[2]+b[0])/2-b[0], (h-b[3]+b[1])/2-b[1])
    k = Image.new('L', (w, h), 0); ImageDraw.Draw(k).multiline_text((p[0], p[1]+S), way, font=f, fill=150, align='center', spacing=z*.18); L.paste((0, 0, 0, 255), mask=k.filter(ImageFilter.GaussianBlur(S*1.2)))
    ImageDraw.Draw(L).multiline_text(p, way, font=f, fill=(255, 255, 255, 255), align='center', spacing=z*.18)
    if turned: L = L.rotate(-90, expand=True)
    im.paste(L, (x0, y0), L)

def sheen(a, slant, at, width, k):                # the film's soft reflection, and the printed board's lit edge
    h, w = a.shape[:2]; y, x = np.mgrid[0:h, 0:w]; t = (x/w+slant*y/h-at)/width; a = a+(255-a)*(np.exp(-t*t)*k)[..., None]
    e = np.minimum(np.minimum(x, w-1-x), np.minimum(y, h-1-y)); return a+(255-a)*(np.clip(1-e/(S*1.1), 0, 1)*.28)[..., None]

def box(game, pid, name):
    a = art(game, pid); w, h = a.size; a = a.crop((int(w*.012), int(h*.068), int(w*.988), int(h*.955))); w, h = a.size; q = FW/FH     # off with the crimped ends
    if w/h > q: d = (w-h*q)/2; a = a.crop((int(d), 0, int(w-d), h))
    else: d = h-w/q; a = a.crop((0, int(d*.8), w, int(h-d*.2)))       # the title stands low on a pack
    a = a.resize((FW*S, FH*S), Image.LANCZOS); under = Image.new('RGBA', a.size, tuple(int(v) for v in np.asarray(a.convert('RGB').resize((1, 1), Image.BOX))[0, 0])+(255,)); under.alpha_composite(a)
    F = np.asarray(under.convert('RGB').filter(ImageFilter.UnsharpMask(2, 60, 2)), float); fh, fw = F.shape[:2]; sw = SW*S; lh = LH*S; C = key(under)
    u = np.linspace(0, 1, sw)[None, :, None]; G = np.asarray(under.convert('L').filter(ImageFilter.GaussianBlur(S*.7)), float)/255
    def tint(h, w, y, k): m = np.asarray(Image.fromarray(np.uint8(G*255)).resize((int(w*k), int(w*k*fh/fw)), Image.LANCZOS), float)[y:y+h, int(w*(k-1)/2):][:, :w, None]/255; return C*(.8+.42*m)       # its picture, large and faint, in one colour
    base = tint(fh, sw, 0, fh/sw*fw/fh*1.02)*(1.06-.2*np.linspace(0, 1, fh)[:, None, None])
    soft = blur(F, 2.5); reach = int(sw*.5); left = np.zeros((fh, sw, 3)); left[:, :reach] = soft[:, ::-1][:, :reach]; right = np.zeros((fh, sw, 3)); right[:, -reach:] = soft[:, :reach][:, ::-1]
    ka = np.clip(1-u/.2, 0, 1)**1.3; kb = np.clip(1-(1-u)/.2, 0, 1)**1.3;       # the front's picture runs a little way round each corner
    side = base*(1-ka-kb)+left*ka+right*kb
    side = Image.fromarray(np.uint8(np.clip(sheen(side, .5, .95, .22, .13), 0, 255))); D = ImageDraw.Draw(side, 'RGBA'); m = int(sw*.27)
    for y in (int(fh*.085), int(fh*.915)): D.rectangle((m, y-S//2, sw-m, y+S//2), fill=(255, 255, 255, 120))
    text(side, name, (int(sw*.24), int(fh*.12), int(sw*.76), int(fh*.88)), int(sw*.3), True)
    v = np.linspace(0, 1, lh)[:, None, None]; lid = tint(lh, fw, int(fh*.3), 1.02)*(.9+.14*v); kc = np.clip((v-.8)/.2, 0, 1)**1.3; f2 = soft[:lh][::-1]; lid = lid*(1-kc)+f2*kc
    lid = Image.fromarray(np.uint8(np.clip(sheen(lid, .4, .5, .2, .14), 0, 255))); D = ImageDraw.Draw(lid, 'RGBA'); D.line((0, int(lh*.13), fw, int(lh*.13)), fill=(0, 0, 0, 90), width=S); D.ellipse((fw/2-S*9, int(lh*.13)-S*8, fw/2+S*9, int(lh*.13)+S*8), fill=(0, 0, 0, 70))
    text(lid, name, (int(fw*.1), int(lh*.3), int(fw*.9), int(lh*.74)), int(lh*.24))
    return [x.resize(z, Image.LANCZOS) for x, z in ((Image.fromarray(np.uint8(np.clip(sheen(F, .35, .3, .12, .1), 0, 255))), (FW, FH)), (side, (SW, FH)), (lid, (FW, LH)))]

picked = [packs_of(g) for g in GAMES]
for g, p in zip(GAMES, picked): print(g, len(p), ', '.join(n for _, n in p))
flat = [(g, *p[i % len(p)]) for g, p in zip(GAMES, picked) for i in range(N)]; k = GAMES.index('pokemon'); P = Image.new('RGBA', (2048, 890), (0, 0, 0, 0))
for i, (g, pid, _) in enumerate((flat+flat[k*N:])[:42]):
    a = art(g, pid); z = min(144/a.width, 293/a.height); a = a.resize((round(a.width*z), round(a.height*z)), Image.LANCZOS); P.paste(a, (1+146*(i % 14)+(144-a.width)//2, 1+296*(i//14)+293-a.height))
P.save('assets/3d/shop-packs.webp', quality=86, method=6)
def sheet(flat, name):
    B = Image.new('RGB', ((FW+SW+3)*N, (FH+LH+3)*-(-len(flat)//N)), (60, 50, 44))
    for i, (g, pid, title) in enumerate(flat):
        f, s, l = box(g, pid, title); x, y = i % N*(FW+SW+3), i//N*(FH+LH+3); B.paste(f, (x+1, y+1)); B.paste(s, (x+FW+2, y+1)); B.paste(l, (x+1, y+FH+2))
    B.save(f'assets/3d/{name}.webp', quality=88, method=6); print(name, B.size, os.path.getsize(f'assets/3d/{name}.webp'))
sheet(flat, 'shop-boxes'); own = packs_of('pokemon', 24); sheet([('pokemon', *p) for p in own], 'shop-official-boxes')
F = 'assets/3d/shop-official.json'; t = open(F, encoding='utf-8', newline='').read(); t = re.sub(r'"goods":\{("ids":\[[^]]*\],)?', lambda m: '"goods":{"ids":'+json.dumps([p for p, _ in own], separators=(',', ':'))+',', t, count=1); open(F, 'w', encoding='utf-8', newline='').write(t)      # which box is whose: shop3d.js shows only the ones on sale
