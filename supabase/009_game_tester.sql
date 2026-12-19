-- 009: test accounts (2026-12-19). Owner: "내 계정만 구매 기회 무한으로 해주고 골드 많이 줄 수 있어?"
-- A test account skips the 4 visits, the 3 boxes, the official one-box-a-pack rule and the vending stock
-- (it neither needs nor uses the shared stock). Accounts are added by hand below; nobody can add one from the site.
-- create or replace keeps the grants 004 set. Safe to run again.

begin;
create table if not exists public.game_testers (   -- test accounts (owner 2026-12-19): no daily limits, added by hand in the SQL Editor
  user_id    uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.game_testers enable row level security;   -- no policy: only the game functions read it
revoke all on public.game_testers from anon, authenticated;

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
commit;

-- Then, once, with your site ID (아이디, profiles.username; the site logs in by ID, not by e-mail):
--   insert into public.game_testers (user_id) select id from public.profiles where username = 'MY_ID' on conflict do nothing;
--   insert into public.game_state (user_id) select id from public.profiles where username = 'MY_ID' on conflict do nothing;
--   update public.game_state set gold = gold + 10000000 where user_id = (select id from public.profiles where username = 'MY_ID');
