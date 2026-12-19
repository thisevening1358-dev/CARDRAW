-- CARDRAW card game (STEP 0): game wallet, owned card copies, pack data, today's shops, server-side pack opening
-- and the 카드로우샵 buyback.
-- Run once in the Supabase SQL Editor after 003_showcase.sql, then run 005_game_packs.sql (the pack data).
-- Safe to run again.
--
-- Everything a player can change goes through the security definer functions below; the tables themselves are
-- read-only to accounts (select own rows only), so gold and cards can't be written from the browser.
-- Dates are Korean time (Asia/Seoul): the shops, free visits and the daily gold reset at midnight KST.
--
-- The opening engine (game_open_box) does what tools/game_sim.py does; the odds live in the pack data
-- (tools/game_packs.py -> data/game/pokemon-packs.json -> 005_game_packs.sql). Change the odds there, not here.

-- 1) Tables ------------------------------------------------------------------------------------------------------

create table if not exists public.game_packs (
  id   text primary key,                 -- the dex set id (e.g. '938' 스톰에메랄다)
  game text not null default 'pokemon',
  data jsonb not null                    -- name, date, kind, cards, price, box, jpOnly, slots, hits, god
);

create table if not exists public.game_pack_cards (
  pack_id text not null references public.game_packs (id) on delete cascade,
  n       int  not null,                 -- card number in the set (the key the dex uses too)
  grade   text not null,
  primary key (pack_id, n)
);
create index if not exists game_pack_cards_grade on public.game_pack_cards (pack_id, grade);

create table if not exists public.game_buyback (   -- 카드로우샵 매입가: fixed per grade
  grade text primary key,
  price int not null check (price >= 0)
);

create table if not exists public.game_state (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  gold       bigint not null default 20000 check (gold >= 0),
  daily_day  date,                        -- last KST day the daily gold was taken
  visit_day  date,                        -- KST day `visits` counts for
  visits     int not null default 0,      -- free visits used that day (one pack each)
  box_day    date,
  boxes      int not null default 0,      -- boxes bought that day
  created_at timestamptz not null default now()
);

create table if not exists public.game_cards (     -- one row per physical copy: duplicates are separate rows
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users (id) on delete cascade,
  game        text not null default 'pokemon',
  set_id      text not null,
  n           int  not null,
  source      text not null,             -- the shop it came from
  obtained_at timestamptz not null default now()
);
create index if not exists game_cards_owner on public.game_cards (user_id, set_id, n);

create table if not exists public.game_opens (     -- purchase log: limits and the player's history
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  day        date not null,
  spot       text not null,
  pack_id    text not null,
  unit       text not null check (unit in ('pack', 'box')),
  cost       bigint not null,
  god_packs  int not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists game_opens_day on public.game_opens (user_id, day);

create table if not exists public.game_sales (     -- cards sold to 카드로우샵
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users (id) on delete cascade,
  day        date not null,
  cards      int not null,
  gold       bigint not null,
  created_at timestamptz not null default now()
);

create table if not exists public.game_vending_stock (   -- 카드 자판기: one stock per pack per KST day, shared by all players
  day     date not null,
  pack_id text not null references public.game_packs (id) on delete cascade,
  sold    int  not null default 0 check (sold between 0 and 50),
  primary key (day, pack_id)
);

create table if not exists public.game_testers (   -- test accounts (owner 2026-12-19): no daily limits, added by hand in the SQL Editor
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- 2) Row level security: accounts read only their own rows; nobody writes from the API --------------------------

alter table public.game_packs      enable row level security;
alter table public.game_pack_cards enable row level security;
alter table public.game_state      enable row level security;
alter table public.game_cards      enable row level security;
alter table public.game_opens      enable row level security;
alter table public.game_buyback    enable row level security;
alter table public.game_sales      enable row level security;
alter table public.game_vending_stock enable row level security;   -- no policy: only the game functions touch it
alter table public.game_testers       enable row level security;   -- no policy: only the game functions read it

drop policy if exists "own game state: read" on public.game_state;
drop policy if exists "own game cards: read" on public.game_cards;
drop policy if exists "own game opens: read" on public.game_opens;
drop policy if exists "own game sales: read" on public.game_sales;
drop policy if exists "buyback: read"        on public.game_buyback;
create policy "own game state: read" on public.game_state for select to authenticated using ((select auth.uid()) = user_id);
create policy "own game cards: read" on public.game_cards for select to authenticated using ((select auth.uid()) = user_id);
create policy "own game opens: read" on public.game_opens for select to authenticated using ((select auth.uid()) = user_id);
create policy "own game sales: read" on public.game_sales for select to authenticated using ((select auth.uid()) = user_id);
create policy "buyback: read"        on public.game_buyback for select to authenticated using (true);

revoke all on public.game_packs, public.game_pack_cards, public.game_state, public.game_cards, public.game_opens,
  public.game_buyback, public.game_sales, public.game_vending_stock, public.game_testers from anon, authenticated;
grant select on public.game_state, public.game_cards, public.game_opens, public.game_sales, public.game_buyback to authenticated;

-- 3) Rules ---------------------------------------------------------------------------------------------------------

create or replace function public.game_today() returns date
language sql stable set search_path = public as $$
  select (now() at time zone 'Asia/Seoul')::date
$$;

-- shop price of one pack. official / vending: list price; cardraw +20%; stationery +50~80%, set per pack per day
create or replace function public.game_price(p_spot text, p_pack text, p_list int) returns int
language sql stable set search_path = public as $$
  select case p_spot
    when 'cardraw'    then round(p_list * 1.2 / 10) * 10
    when 'stationery' then round(p_list * (1.5 + (('x' || substr(md5(public.game_today()::text || p_pack), 1, 7))::bit(28)::int % 31) / 100.0) / 10) * 10
    else p_list end::int
$$;

-- today's display of a shop: the same for every player (seeded by KST day + shop). New = released in the last 12 months (owner 2026-12-18: "최신 팩 기준을 1년으로").
--   official   공식 카드샵  new packs, list price, 3 packs
--   cardraw    카드로우샵   any pack incl. Japan-only, +20%, 5 packs
--   vending    카드 자판기  new packs, list price, 3 packs, single packs only
--   stationery 문구점       older packs only, +50~80%, 3 packs
create or replace function public.game_shop(p_spot text) returns jsonb
language sql stable security definer set search_path = public as $$
  with t as (select public.game_today() as d),
  elig as (
    select p.id, p.data, (p.data->>'date')::date as dt
    from public.game_packs p, t
    where (p.data->>'date')::date <= t.d
      and case p_spot
        when 'official'   then not (p.data->>'jpOnly')::boolean and (p.data->>'date')::date > t.d - interval '12 months'
        when 'vending'    then not (p.data->>'jpOnly')::boolean and (p.data->>'date')::date > t.d - interval '12 months'
        when 'stationery' then not (p.data->>'jpOnly')::boolean and (p.data->>'date')::date <= t.d - interval '12 months'
        when 'cardraw'    then true
        else false end),
  shown as (
    select e.* from elig e, t
    order by md5(t.d::text || p_spot || e.id)
    limit case when p_spot = 'cardraw' then 5 else 3 end)
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', id, 'name', data->>'name', 'date', data->>'date', 'kind', data->>'kindName',
      'cards', (data->>'cards')::int, 'box', (data->>'box')::int, 'list', (data->>'price')::int,
      'price', public.game_price(p_spot, id, (data->>'price')::int),
      'boxes', p_spot <> 'vending',
      -- 카드 자판기: packs left today in this slot, shared by every player (sold-out packs stay on the shelf)
      'stock', case when p_spot = 'vending' then 50 - coalesce((select v.sold from public.game_vending_stock v
                 where v.day = public.game_today() and v.pack_id = shown.id), 0) end) order by dt desc, id), '[]'::jsonb)
  from shown
$$;

-- 4) Opening engine ------------------------------------------------------------------------------------------------

-- one option of [[weight, value], ...] by weight
create or replace function public.game_choose(p_options jsonb) returns jsonb
language plpgsql volatile set search_path = public as $$
declare total numeric; r numeric; o jsonb;
begin
  select sum((x->>0)::numeric) into total from jsonb_array_elements(p_options) x;
  r := random() * total;
  for o in select x from jsonb_array_elements(p_options) x loop
    r := r - (o->>0)::numeric;
    if r < 0 then return o; end if;
  end loop;
  return o;
end $$;

-- a card number from a pick: [[weight, grades or card numbers], ...]
create or replace function public.game_pick(p_pack text, p_options jsonb) returns int
language plpgsql volatile set search_path = public as $$
declare opt jsonb := (public.game_choose(p_options))->1; v int;
begin
  if jsonb_typeof(opt->0) = 'string' then
    select c.n into v from public.game_pack_cards c
    where c.pack_id = p_pack and c.grade = any (array(select jsonb_array_elements_text(opt)))
    order by random() limit 1;
  else
    v := (opt->>floor(random() * jsonb_array_length(opt))::int)::int;
  end if;
  return v;
end $$;

-- open a whole box: [{god, cards: [n, ...]}, ...]. A single pack is one random pack of such a box.
create or replace function public.game_open_box(p_pack text) returns jsonb
language plpgsql volatile set search_path = public as $$
declare
  d jsonb; nb int; nc int; ns int; nh int;
  skey text[] := '{}'; scap int[] := '{}'; soff int[] := '{}';
  pool int[]; g text;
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
    for i in 1..nb loop
      for j in 1..scap[k] loop
        cards[(i - 1) * nc + soff[k] + j] := pool[1 + floor(random() * array_length(pool, 1))::int];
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
          cards[(i - 1) * nc + soff[kk] + used[(i - 1) * ns + kk]] := public.game_pick(p_pack, h->'pick');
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

-- 5) What players call -------------------------------------------------------------------------------------------

-- the account's game state (made on first call): gold, free visits and boxes left today, daily gold taken
create or replace function public.game_status() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); t date := public.game_today(); st public.game_state; tester boolean;
begin
  if uid is null then raise exception 'GAME_LOGIN_REQUIRED'; end if;
  insert into public.game_state (user_id) values (uid) on conflict (user_id) do nothing;
  select * into st from public.game_state where user_id = uid;
  tester := exists (select 1 from public.game_testers g where g.user_id = uid);
  return jsonb_build_object(
    'today', t, 'gold', st.gold, 'tester', tester,
    'visitsLeft', case when tester then 99 else 4 - case when st.visit_day = t then st.visits else 0 end end,
    'boxesLeft',  case when tester then 99 else 3 - case when st.box_day = t then st.boxes else 0 end end,
    'dailyTaken', st.daily_day is not distinct from t);
end $$;

-- the daily gold: 3,000 G once per KST day
create or replace function public.game_claim_daily() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); t date := public.game_today();
begin
  if uid is null then raise exception 'GAME_LOGIN_REQUIRED'; end if;
  perform public.game_status();
  update public.game_state set gold = gold + 3000, daily_day = t
  where user_id = uid and daily_day is distinct from t;
  if not found then raise exception 'GAME_DAILY_TAKEN'; end if;
  return public.game_status();
end $$;

-- buy and open: p_unit 'pack' (uses one of today's 4 free visits) or 'box' (up to 3 a day; the official shop sells
-- one box of each pack a day; the vending machine sells no boxes). Returns the new status and the opened packs.
create or replace function public.game_open(p_spot text, p_pack text, p_unit text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := auth.uid(); t date := public.game_today(); st public.game_state;
  item jsonb; cost bigint; opened jsonb; packs jsonb; gods int;
  v_sold int; bonus boolean := false; n int; i1 int; i2 int; tester boolean;
begin
  if uid is null then raise exception 'GAME_LOGIN_REQUIRED'; end if;
  perform public.game_status();
  select * into st from public.game_state where user_id = uid for update;
  -- a test account skips the daily limits and the vending stock (so it never empties the shared stock)
  tester := exists (select 1 from public.game_testers g where g.user_id = uid);
  select x into item from jsonb_array_elements(public.game_shop(p_spot)) x where x->>'id' = p_pack;
  if item is null then raise exception 'GAME_NOT_ON_SHELF'; end if;

  if p_unit = 'pack' then
    if not tester and st.visit_day = t and st.visits >= 4 then raise exception 'GAME_NO_VISITS'; end if;
    cost := (item->>'price')::bigint;
  elsif p_unit = 'box' then
    if p_spot = 'vending' then raise exception 'GAME_NO_BOXES_HERE'; end if;
    if not tester and st.box_day = t and st.boxes >= 3 then raise exception 'GAME_NO_BOXES_LEFT'; end if;
    if not tester and p_spot = 'official' and exists (select 1 from public.game_opens o where o.user_id = uid and o.day = t
        and o.spot = 'official' and o.pack_id = p_pack and o.unit = 'box') then
      raise exception 'GAME_BOX_LIMIT';
    end if;
    cost := (item->>'price')::bigint * (item->>'box')::bigint;
  else
    raise exception 'GAME_BAD_UNIT';
  end if;
  if st.gold < cost then raise exception 'GAME_NOT_ENOUGH_GOLD'; end if;

  -- 카드 자판기: one shared stock of 50 packs per slot per day (owner 2026-12-19). The state row is locked above, the
  -- stock row here, always in that order. Each buy may drop a second pack (1+1, 15%) if two are left; both leave stock.
  if p_spot = 'vending' and tester then
    bonus := random() < 0.15;
  elsif p_spot = 'vending' then
    insert into public.game_vending_stock (day, pack_id) values (t, p_pack) on conflict do nothing;
    select v.sold into v_sold from public.game_vending_stock v where v.day = t and v.pack_id = p_pack for update;
    if v_sold >= 50 then raise exception 'GAME_SOLD_OUT'; end if;
    bonus := v_sold <= 48 and random() < 0.15;
    update public.game_vending_stock v set sold = v.sold + case when bonus then 2 else 1 end where v.day = t and v.pack_id = p_pack;
  end if;

  opened := public.game_open_box(p_pack);
  if p_unit = 'pack' then
    n := jsonb_array_length(opened);
    i1 := floor(random() * n)::int;
    packs := jsonb_build_array(opened->i1);
    if bonus then                                   -- the 1+1 pack: another pack of the same box
      i2 := (i1 + 1 + floor(random() * (n - 1))::int) % n;
      packs := packs || jsonb_build_array(opened->i2);
    end if;
  else
    packs := opened;
  end if;
  select count(*) into gods from jsonb_array_elements(packs) x where (x->>'god')::boolean;

  update public.game_state set
    gold = gold - cost,
    visits = case when p_unit = 'pack' and not tester then (case when visit_day = t then visits else 0 end) + 1 else visits end,
    visit_day = case when p_unit = 'pack' and not tester then t else visit_day end,
    boxes = case when p_unit = 'box' and not tester then (case when box_day = t then boxes else 0 end) + 1 else boxes end,
    box_day = case when p_unit = 'box' and not tester then t else box_day end
  where user_id = uid;
  insert into public.game_cards (user_id, set_id, n, source)
    select uid, p_pack, c::int, p_spot from jsonb_array_elements(packs) pk, jsonb_array_elements_text(pk->'cards') c;
  insert into public.game_opens (user_id, day, spot, pack_id, unit, cost, god_packs)
    values (uid, t, p_spot, p_pack, p_unit, cost, gods);

  return jsonb_build_object('status', public.game_status(), 'pack', p_pack, 'packs', packs, 'bonus', bonus);
end $$;

-- sell owned copies to 카드로우샵 at the fixed price of their grade. Returns the new status and the gold paid.
create or replace function public.game_sell(p_ids uuid[]) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); n int; paid bigint;
begin
  if uid is null then raise exception 'GAME_LOGIN_REQUIRED'; end if;
  if coalesce(cardinality(p_ids), 0) = 0 then raise exception 'GAME_NOTHING_TO_SELL'; end if;
  perform public.game_status();
  perform 1 from public.game_state where user_id = uid for update;
  with sold as (
    delete from public.game_cards gc where gc.user_id = uid and gc.id = any (p_ids)
    returning gc.set_id, gc.n
  )
  select count(*), coalesce(sum(b.price), 0) into n, paid
  from sold s
  join public.game_pack_cards c on c.pack_id = s.set_id and c.n = s.n
  join public.game_buyback b on b.grade = c.grade;
  if n = 0 then raise exception 'GAME_NOTHING_TO_SELL'; end if;
  update public.game_state set gold = gold + paid where user_id = uid;
  insert into public.game_sales (user_id, day, cards, gold) values (uid, public.game_today(), n, paid);
  return jsonb_build_object('status', public.game_status(), 'sold', n, 'gold', paid);
end $$;

-- 6) Who may call what: players get game_shop, game_status, game_claim_daily, game_open, game_sell -----------

revoke execute on function public.game_today(), public.game_price(text, text, int), public.game_shop(text),
  public.game_choose(jsonb), public.game_pick(text, jsonb), public.game_open_box(text),
  public.game_status(), public.game_claim_daily(), public.game_open(text, text, text), public.game_sell(uuid[])
  from public, anon, authenticated;
grant execute on function public.game_shop(text), public.game_status(), public.game_claim_daily(),
  public.game_open(text, text, text), public.game_sell(uuid[]) to authenticated;
