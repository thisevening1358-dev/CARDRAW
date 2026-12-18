"""Write supabase/005_game_packs.sql (the game's pack data) from data/game/pokemon-packs.json.

Run after tools/game_packs.py, then paste the file into the Supabase SQL Editor (after 004_game.sql). Safe to run again:
packs are upserted and each pack's card list is replaced.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DATA = json.loads((ROOT / 'data' / 'game' / 'pokemon-packs.json').read_text(encoding='utf-8'))
OUT = ROOT / 'supabase' / '005_game_packs.sql'


def q(s):
    return "'" + str(s).replace("'", "''") + "'"


def main():
    packs = DATA['packs']
    ids = ', '.join(q(p['id']) for p in packs)
    lines = ['-- CARDRAW game pack data, made by tools/game_seed.py from data/game/pokemon-packs.json. Do not edit by hand.',
             '-- Run in the Supabase SQL Editor after 004_game.sql. Safe to run again.', '', 'begin;', '',
             'insert into public.game_packs (id, game, data) values']
    lines.append(',\n'.join(f"  ({q(p['id'])}, {q(DATA['game'])}, {q(json.dumps(p, ensure_ascii=False, separators=(',', ':')))}::jsonb)"
                            for p in packs))
    lines += ['on conflict (id) do update set game = excluded.game, data = excluded.data;', '',
              f'delete from public.game_pack_cards where pack_id in ({ids});', '',
              'insert into public.game_pack_cards (pack_id, n, grade) values']
    rows = [f"({q(p['id'])},{n},{q(c['grade'])})" for p in packs for n, c in DATA['cards'][p['id']].items()]
    lines.append(',\n'.join(','.join(rows[i:i + 12]) for i in range(0, len(rows), 12)) + ';')
    lines += ['', 'insert into public.game_buyback (grade, price) values',
              ',\n'.join(f'  ({q(g)}, {v})' for g, v in DATA['buyback'].items()),
              'on conflict (grade) do update set price = excluded.price;']
    lines += ['', 'commit;', '']
    OUT.write_text('\n'.join(lines), encoding='utf-8')
    print(f'{len(packs)} packs, {len(rows)} cards -> {OUT.relative_to(ROOT)} ({OUT.stat().st_size // 1024} KB)')


if __name__ == '__main__':
    main()
