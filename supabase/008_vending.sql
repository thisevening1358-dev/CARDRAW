-- 008: 카드 자판기 1+1 and sold-out (2026-12-19, STEP 1).
-- Owner: 1+1 at 15% per vending buy; sold-out from one shared stock per slot of 50 packs a day, refilled at KST midnight;
-- the 1+1 pack also leaves the stock (with one left, no 1+1). game_shop gains 'stock' for vending, game_open gains
-- 'bonus' and the GAME_SOLD_OUT error. create or replace keeps the grants 004 set. Safe to run again.

begin;
create table if not exists public.game_vending_stock (   -- 카드 자판기: one stock per pack per KST day, shared by all players
  day     date not null,
  pack_id text not null references public.game_packs (id) on delete cascade,
  sold    int  not null default 0 check (sold between 0 and 50),
  primary key (day, pack_id)
);
alter table public.game_vending_stock enable row level security;   -- no policy: only the game functions touch it
revoke all on public.game_vending_stock from anon, authenticated;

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

create or replace function public.game_open(p_spot text, p_pack text, p_unit text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := auth.uid(); t date := public.game_today(); st public.game_state;
  item jsonb; cost bigint; opened jsonb; packs jsonb; gods int;
  v_sold int; bonus boolean := false; n int; i1 int; i2 int;
begin
  if uid is null then raise exception 'GAME_LOGIN_REQUIRED'; end if;
  perform public.game_status();
  select * into st from public.game_state where user_id = uid for update;
  select x into item from jsonb_array_elements(public.game_shop(p_spot)) x where x->>'id' = p_pack;
  if item is null then raise exception 'GAME_NOT_ON_SHELF'; end if;

  if p_unit = 'pack' then
    if st.visit_day = t and st.visits >= 4 then raise exception 'GAME_NO_VISITS'; end if;
    cost := (item->>'price')::bigint;
  elsif p_unit = 'box' then
    if p_spot = 'vending' then raise exception 'GAME_NO_BOXES_HERE'; end if;
    if st.box_day = t and st.boxes >= 3 then raise exception 'GAME_NO_BOXES_LEFT'; end if;
    if p_spot = 'official' and exists (select 1 from public.game_opens o where o.user_id = uid and o.day = t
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
  if p_spot = 'vending' then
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
    visits = case when p_unit = 'pack' then (case when visit_day = t then visits else 0 end) + 1 else visits end,
    visit_day = case when p_unit = 'pack' then t else visit_day end,
    boxes = case when p_unit = 'box' then (case when box_day = t then boxes else 0 end) + 1 else boxes end,
    box_day = case when p_unit = 'box' then t else box_day end
  where user_id = uid;
  insert into public.game_cards (user_id, set_id, n, source)
    select uid, p_pack, c::int, p_spot from jsonb_array_elements(packs) pk, jsonb_array_elements_text(pk->'cards') c;
  insert into public.game_opens (user_id, day, spot, pack_id, unit, cost, god_packs)
    values (uid, t, p_spot, p_pack, p_unit, cost, gods);

  return jsonb_build_object('status', public.game_status(), 'pack', p_pack, 'packs', packs, 'bonus', bonus);
end $$;
commit;
