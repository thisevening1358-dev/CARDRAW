-- CARDRAW game: a check of the opening engine. Run in the Supabase SQL Editor after 004_game.sql and 005_game_packs.sql.
-- Read-only: it opens 300 boxes of eight packs in memory and saves nothing. Takes a few seconds.
-- Compare with `python tools/game_sim.py` (same columns): RR / AR min~max must match, wrong_size and god_repeats 0.

with boxes as (
  select p.id, b.i, public.game_open_box(p.id) as box
  from unnest(array['938', '797', '506', '401', '708', '387', '960', '376']) as p(id), generate_series(1, 300) as b(i)
),
packs as (
  select bx.id, bx.i, pk.o, (pk.v->>'god')::boolean as god,
         array(select jsonb_array_elements_text(pk.v->'cards')::int) as cards
  from boxes bx, jsonb_array_elements(bx.box) with ordinality as pk(v, o)
),
tiers as (
  select pa.id, pa.i, pa.o, pa.god,
         case when c.grade in ('UR', 'MUR', 'BWR', 'FUR', 'RGB') then 'TOP'
              when c.grade in ('SAR', 'HR', 'SSR') then 'SAR'
              when c.grade in ('SR', 'CSR') then 'SR'
              when c.grade in ('AR', 'CHR', 'MA', 'S', 'CLS', 'K') then 'AR'
              when c.grade in ('RR', 'RRR', 'ACE') then 'RR' end as tier
  from packs pa
  cross join lateral unnest(pa.cards) as u(n)
  join public.game_pack_cards c on c.pack_id = pa.id and c.n = u.n
),
per_box as (
  select id, i,
         count(*) filter (where tier = 'RR'  and not god) as rr,
         count(*) filter (where tier = 'AR'  and not god) as ar,
         count(*) filter (where tier = 'SR'  and not god) as sr,
         count(*) filter (where tier = 'SAR' and not god) as sar,
         count(*) filter (where tier = 'TOP' and not god) as top
  from tiers group by id, i
)
select pb.id, gp.data->>'name' as name,
       min(rr) || '~' || max(rr) as rr, min(ar) || '~' || max(ar) as ar, min(sr) || '~' || max(sr) as sr,
       min(sar) || '~' || max(sar) as sar, min(top) || '~' || max(top) as top,
       (select count(*) from packs pa where pa.id = pb.id and cardinality(pa.cards) <> (gp.data->>'cards')::int) as wrong_size,
       (select count(*) from packs pa where pa.id = pb.id and pa.god) as god_packs,
       (select count(*) from packs pa where pa.id = pb.id and pa.god
          and cardinality(pa.cards) <> (select count(distinct x) from unnest(pa.cards) x)
          and not exists (select 1 from public.game_pack_cards c where c.pack_id = pa.id and c.n = any (pa.cards) and c.grade in ('C', 'U'))
       ) as god_repeats
from per_box pb join public.game_packs gp on gp.id = pb.id
group by pb.id, gp.data
order by pb.id desc;
