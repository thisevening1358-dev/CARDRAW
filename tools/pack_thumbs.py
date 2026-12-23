"""Small pictures of the game's packs in one sheet, for the shelves of the official shop on the street (street3d.js).

Reads the pack ids from data/game/pokemon-packs.json and their art from assets/sets/pokemon/<id>.png.
Writes assets/3d/pack-thumbs.webp and pack-thumbs.json. Run again after adding a pack, then raise THUMBS' version in
street3d.js; until then a new pack is shown from its full picture.
"""
import json
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
W, H, COLS = 146, 296, 14

ids = [p["id"] for p in json.loads((ROOT / "data/game/pokemon-packs.json").read_text(encoding="utf-8"))["packs"]]
found = [i for i in ids if (ROOT / f"assets/sets/pokemon/{i}.png").exists()]
sheet = Image.new("RGBA", (W * COLS, H * -(-len(found) // COLS)))
for n, i in enumerate(found):
    im = Image.open(ROOT / f"assets/sets/pokemon/{i}.png").convert("RGBA")
    im.thumbnail((W - 2, H - 3), Image.LANCZOS)
    sheet.paste(im, (n % COLS * W + (W - im.width) // 2, n // COLS * H + H - 1 - im.height))
sheet.save(ROOT / "assets/3d/pack-thumbs.webp", quality=84, method=6)
(ROOT / "assets/3d/pack-thumbs.json").write_text(json.dumps({"w": W, "h": H, "cols": COLS, "ids": found}), encoding="utf-8")
print(len(found), "packs; missing:", [i for i in ids if i not in found])
