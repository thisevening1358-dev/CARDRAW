"""The cards the CARDRAW shop on the street may show, one list per game: data/shop-cards.json (read by game.html dressShop()).

The user's rule (2026-12-23): One Piece from SR parallel up (SEC-P, SEC, SR-P in the dex's order), Digimon the two-star and SP prints,
every other game only cards that carry a signature. Pokemon (above SR) is picked in game.html from the game's own list.
No list says which prints are signed, so SIGNED names them after looking at the pictures (December 2026). A new pack is not shown
until it is added there. Run again after a card sync, then raise SHOP_CARDS' version in game.html.
"""
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
load = lambda p: json.loads((ROOT / p).read_text(encoding="utf-8"))
S, SS, E, EP = "SP", "SSP", "SEC", "SEC+"
WS = {  # pack: the rarities whose every upright print is signed, but for WS_NOT
    "cpk-pb": (S, SS), "nik-bp2": (S, SS, E), "bp-nik": (S, EP), "sfn-bp-vol2": (S, SS), "sfn-bp": (S, SS), "osk-bp3": (S, SS),
    "osk-bp2": (S, SS, EP), "osk-bp": (S, SS), "bp-rzvol-4": (S, SS, E), "rz-bp3": (S, EP), "pb-g-ovl": (S, E), "eb-ovl": (S, E),
    "bp-knk2": (S, E), "bp-knk": (S, SS), "bp-bav2": (S, E), "dal-bp-vol3": (S, E), "pb-isc": (S, SS), "pb-im765": (S, SS),
    "bd-mm-bp": (S, SS), "kj8-bp": (S, E), "pxr-bp2": (E,), "mki-bp": (S, E), "bp-aoh": (S, E), "azl-bp2": (S,), "cs-bp": (S,),
    "sinchan-bp": (S,), "spy-bp": (S, E), "ft-bp100q": (S, EP), "bp-at": (S,)}
WS_NOT = {"ISC/SE53-02SP"}                       # a printed name plate, no signature
UA_NOT = {"kgr-1", "eva-1", "cgd-1", "tsk-1", "ex-mha", "mha-1", "bcv-1", "ex-jjk", "jjk-1", "ex-htr", "htr-1", "tkg-1"}   # three stars, no signature

flat = lambda f: [c for p in load(f)["packs"].values() for c in (p["cards"] if isinstance(p, dict) else p)]
rows = [json.loads(l.strip().rstrip(",")) for l in (ROOT / "onepiece-cards.js").read_text(encoding="utf-8").splitlines() if l.strip().startswith('["')]
out = {
    "onepiece": [f"assets/cards/onepiece/{r[4]}.webp" for r in rows if r[2] in ("OPSECP", "OPSEC", "OPSRP")],
    "digimon": [c["img"] for c in flat("data/digimon-cards.json") if c["rarity"] in ("★★", "SP")],
    "ws": [c["img"] for p, r in WS.items() for c in load(f"data/ws/{p}.json")["cards"] if c["rarity"] in r and not c.get("wide") and c["code"] not in WS_NOT],
    "nibel": [c["img"] for c in flat("data/nibel-cards.json") if c["rarity"] in ("SSL", "SSR", "ANL")],
    "unionarena": [c["img"] for p in load("data/ua/index.json") if p not in UA_NOT for c in load(f"data/ua/{p}.json")["cards"] if c["rarity"].endswith("☆☆☆")],
    "wuwa": [c["img"] for c in flat("data/wuwa-cards.json") if c["rarity"] == "☆☆☆☆☆"],     # the character's name, handwritten in gold
    "riftbound": [c["img"] for c in flat("data/riftbound-cards.json") if c["rarity"] == "SIG"],
}
for g, l in out.items():
    l = list(dict.fromkeys(l)); out[g] = [i for i in l if (ROOT / i).exists()]
    print(g, len(out[g]), "missing", len(l) - len(out[g]))
(ROOT / "data/shop-cards.json").write_text(json.dumps(out, separators=(",", ":")), encoding="utf-8")
