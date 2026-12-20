-- CARDRAW card game: fewer repeated cards in a box (owner 2026-12-20).
-- Run once in the Supabase SQL Editor after 010_game_pack_count.sql. Safe to run again.
--
-- The odds are unchanged (same grades, same hit counts). Only which card of a grade comes out changes:
--   * base cards are dealt like a shuffled deck: each card of the grade once before any repeats, and never the
--     same card twice in one pack;
--   * hits (pick) prefer a card the box hasn't had yet, and repeat only when the grade has no new card left.
-- A box has more base cards of a grade than the grade has cards (30 packs x 4 C from 38 C), so some base
-- repeats stay; that is how a real box is too.

-- a card number from a pick, avoiding the given cards while the pick still has others
create or replace function public.game_pick_fresh(p_pack text, p_options jsonb, p_avoid int[]) returns int
language plpgsql volatile set search_path = public as $$
declare opt jsonb := (public.game_choose(p_options))->1; v int;
begin
  if jsonb_typeof(opt->0) = 'string' then
    select c.n into v from public.game_pack_cards c
    where c.pack_id = p_pack and c.grade = any (array(select jsonb_array_elements_text(opt)))
    order by (c.n = any (p_avoid)), random() limit 1;
  else
    select e::int into v from jsonb_array_elements_text(opt) e order by (e::int = any (p_avoid)), random() limit 1;
  end if;
  return v;
end $$;

-- open a whole box: [{god, cards: [n, ...]}, ...]. A single pack is one random pack of such a box.
create or replace function public.game_open_box(p_pack text) returns jsonb
language plpgsql volatile set search_path = public as $$
declare
  d jsonb; nb int; nc int; ns int; nh int;
  skey text[] := '{}'; scap int[] := '{}'; soff int[] := '{}';
  pool int[]; g text; deck int[]; q int; got int[] := '{}';   -- deck: shuffled base cards still to deal; got: hits so far
  cards int[]; used int[]; god boolean[];
  ph int[] := '{}'; px int[] := '{}';            -- placed cards: hit index, pack index
  h jsonb; s jsonb; part jsonb; variant jsonb;
  i int; j int; k int; kk int; k1 int; k2 int; hi int; pos int; n int; ord int[]; ok boolean;
  res jsonb := '[]'::jsonb;
begin
  select p.data into d from public.game_packs p where p.id = p_pack;
  if d is null then raise exception 'GAME_UNKNOWN_PACK'; end if;
  nb := (d->>'box')::int; nc := (d->>'cards')::int; ns := jsonb_array_length(d->'slots'); nh := jsonb_array_length(d->'hits');
  cards := array_fill(0, array[nb * nc]); used := array_fill(0, array[nb * ns]); god := array_fill(false, array[nb]);

  -- 1. base cards: each slot draws from the first of its grades the pack has
  pos := 0;
  for k in 1..ns loop
    s := d->'slots'->(k - 1);
    skey := skey || (s->>0); scap := scap || (s->>2)::int; soff := soff || pos; pos := pos + (s->>2)::int;
    select t.gr into g from jsonb_array_elements_text(s->1) with ordinality t(gr, o)
    where exists (select 1 from public.game_pack_cards c where c.pack_id = p_pack and c.grade = t.gr)
    order by t.o limit 1;
    pool := array(select c.n from public.game_pack_cards c where c.pack_id = p_pack and c.grade = g);
    -- dealt like a shuffled deck: every card of the grade once before any comes again,
    -- and never the same card twice in one pack
    deck := '{}';
    for i in 1..nb loop
      for j in 1..scap[k] loop
        q := 1;
        loop
          if q > coalesce(array_length(deck, 1), 0) then
            exit when q > 1 and q > array_length(pool, 1) * 2;   -- a grade with fewer cards than the slot: allow it
            deck := deck || array(select x from unnest(pool) x order by random());
          end if;
          exit when not (deck[q] = any (cards[(i - 1) * nc + 1 : i * nc]));
          q := q + 1;
        end loop;
        if q > coalesce(array_length(deck, 1), 0) then q := 1; end if;
        cards[(i - 1) * nc + soff[k] + j] := deck[q];
        deck := deck[1 : q - 1] || deck[q + 1 :];
      end loop;
    end loop;
  end loop;

  -- 2. god packs replace a whole pack (each part drawn without repeats) and take no other hits
  if jsonb_typeof(d->'god') = 'object' then
    for i in 1..nb loop
      if random() < (d->'god'->>'pp')::numeric then
        god[i] := true;
        variant := public.game_choose(d->'god'->'variants');
        pos := 0;
        for part in select x from jsonb_array_elements(variant->1) x loop   -- [cards, count]: count different cards
          foreach k in array array(
              select v.n from (
                select c.n from public.game_pack_cards c
                where c.pack_id = p_pack and jsonb_typeof(part->0->0) = 'string'
                  and c.grade = any (array(select jsonb_array_elements_text(part->0)))
                union all
                select e::int from jsonb_array_elements_text(part->0) e where jsonb_typeof(part->0->0) = 'number'
              ) v order by random() limit (part->>1)::int) loop
            pos := pos + 1;
            cards[(i - 1) * nc + pos] := k;
          end loop;
        end loop;
      end if;
    end loop;
  end if;

  -- 3. hits, in order
  for hi in 0..nh - 1 loop
    h := d->'hits'->hi;
    k1 := array_position(skey, h->>'slot'); k2 := array_position(skey, h->>'over');
    if h ? 'pp' then
      ord := array(select x from generate_series(1, nb) x where not god[x] and random() < (h->>'pp')::numeric);
      n := nb;
    else
      continue when h ? 'p' and random() >= (h->>'p')::numeric;
      n := (h->'box'->>0)::int + floor(random() * ((h->'box'->>1)::int - (h->'box'->>0)::int + 1))::int;
      for j in 0..nh - 1 loop                     -- a top card that took the place of this hit's card
        if (d->'hits'->j->>'replaces')::int = hi then
          n := n - (select count(*) from unnest(ph) x where x = j)::int;
        end if;
      end loop;
      if h ? 'same' then
        ord := array(select px[x] from generate_subscripts(ph, 1) x where ph[x] = (h->>'same')::int order by random());
      else
        ord := array(select x from generate_series(1, nb) x where not god[x] order by random());
        ord := ord || ord;                         -- second pass when god packs leave too few packs
      end if;
    end if;
    foreach i in array ord loop
      exit when n <= 0;
      ok := false;
      foreach kk in array array[k1, k2] loop
        continue when kk is null;
        if used[(i - 1) * ns + kk] < scap[kk] then
          used[(i - 1) * ns + kk] := used[(i - 1) * ns + kk] + 1;
          q := public.game_pick_fresh(p_pack, h->'pick', got);   -- a hit the box hasn't had yet, while there are any
          got := got || q;
          cards[(i - 1) * nc + soff[kk] + used[(i - 1) * ns + kk]] := q;
          ok := true;
          exit;
        end if;
      end loop;
      if ok then ph := ph || hi; px := px || i; n := n - 1; end if;
    end loop;
  end loop;

  for i in 1..nb loop
    res := res || jsonb_build_array(jsonb_build_object('god', god[i], 'cards', to_jsonb(cards[(i - 1) * nc + 1 : i * nc])));
  end loop;
  return res;
end $$;

revoke execute on function public.game_pick_fresh(text, jsonb, int[]), public.game_open_box(text)
  from public, anon, authenticated;
