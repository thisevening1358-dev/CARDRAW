-- 010: buy several packs at once (2026-12-20). Owner: "각 상점에서 팩 갯수 정해서 살 수 있게 해줘".
-- game_open gets p_count (default 1, so an old page that sends 3 arguments still buys one pack).
-- Each pack still uses one free visit (owner chose "산 팩 수만큼 차감"), so a day is still at most 4 single packs.
-- The packs come from one shuffled box, so they never repeat a pack. 카드 자판기: every pack takes stock and rolls its own
-- 1+1 (15%) while stock lasts. Replaces the 3-argument game_open from 009. Safe to run again.

begin;
drop function if exists public.game_open(text, text, text);

create or replace function public.game_open(p_spot text, p_pack text, p_unit text, p_count int default 1) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := auth.uid(); t date := public.game_today(); st public.game_state;
  item jsonb; cost bigint; opened jsonb; packs jsonb; gods int;
  v_sold int; bonus int := 0; nb int; c int; k int; tester boolean; used int;
begin
  if uid is null then raise exception 'GAME_LOGIN_REQUIRED'; end if;
  perform public.game_status();
  select * into st from public.game_state where user_id = uid for update;
  -- a test account skips the daily limits and the vending stock (so it never empties the shared stock)
  tester := exists (select 1 from public.game_testers g where g.user_id = uid);
  select x into item from jsonb_array_elements(public.game_shop(p_spot)) x where x->>'id' = p_pack;
  if item is null then raise exception 'GAME_NOT_ON_SHELF'; end if;
  nb := (item->>'box')::int;
  used := case when st.visit_day = t then st.visits else 0 end;

  if p_unit = 'pack' then
    c := coalesce(p_count, 1);
    if c < 1 or c > nb then raise exception 'GAME_BAD_COUNT'; end if;
    if not tester and used + c > 4 then raise exception 'GAME_NO_VISITS'; end if;
    cost := (item->>'price')::bigint * c;
  elsif p_unit = 'box' then
    if p_spot = 'vending' then raise exception 'GAME_NO_BOXES_HERE'; end if;
    if not tester and st.box_day = t and st.boxes >= 3 then raise exception 'GAME_NO_BOXES_LEFT'; end if;
    if not tester and p_spot = 'official' and exists (select 1 from public.game_opens o where o.user_id = uid and o.day = t
        and o.spot = 'official' and o.pack_id = p_pack and o.unit = 'box') then
      raise exception 'GAME_BOX_LIMIT';
    end if;
    cost := (item->>'price')::bigint * nb;
  else
    raise exception 'GAME_BAD_UNIT';
  end if;
  if st.gold < cost then raise exception 'GAME_NOT_ENOUGH_GOLD'; end if;

  -- 카드 자판기: one shared stock of 50 packs per slot per day (owner 2026-12-19). The state row is locked above, the
  -- stock row here, always in that order. Each pack bought may drop one more (1+1, 15%) while stock and the box last.
  if p_spot = 'vending' then
    if not tester then
      insert into public.game_vending_stock (day, pack_id) values (t, p_pack) on conflict do nothing;
      select v.sold into v_sold from public.game_vending_stock v where v.day = t and v.pack_id = p_pack for update;
      if v_sold >= 50 then raise exception 'GAME_SOLD_OUT'; end if;
      if v_sold + c > 50 then raise exception 'GAME_NOT_ENOUGH_STOCK'; end if;
    end if;
    for k in 1..c loop
      if c + bonus < nb and (tester or v_sold + c + bonus < 50) and random() < 0.15 then bonus := bonus + 1; end if;
    end loop;
    if not tester then
      update public.game_vending_stock v set sold = v.sold + c + bonus where v.day = t and v.pack_id = p_pack;
    end if;
  end if;

  opened := public.game_open_box(p_pack);
  if p_unit = 'pack' then                           -- c packs (+ the 1+1 packs) from one shuffled box, no repeats
    select coalesce(jsonb_agg(s.x), '[]'::jsonb) into packs
    from (select x from jsonb_array_elements(opened) x order by random() limit c + bonus) s;
  else
    packs := opened;
  end if;
  select count(*) into gods from jsonb_array_elements(packs) x where (x->>'god')::boolean;

  update public.game_state set
    gold = gold - cost,
    visits = case when p_unit = 'pack' and not tester then used + c else visits end,
    visit_day = case when p_unit = 'pack' and not tester then t else visit_day end,
    boxes = case when p_unit = 'box' and not tester then (case when box_day = t then boxes else 0 end) + 1 else boxes end,
    box_day = case when p_unit = 'box' and not tester then t else box_day end
  where user_id = uid;
  insert into public.game_cards (user_id, set_id, n, source)
    select uid, p_pack, c2::int, p_spot from jsonb_array_elements(packs) pk, jsonb_array_elements_text(pk->'cards') c2;
  insert into public.game_opens (user_id, day, spot, pack_id, unit, cost, god_packs)
    values (uid, t, p_spot, p_pack, p_unit, cost, gods);

  return jsonb_build_object('status', public.game_status(), 'pack', p_pack, 'packs', packs,
    'count', case when p_unit = 'pack' then c else nb end, 'bonus', bonus > 0, 'bonusCount', bonus);
end $$;

revoke execute on function public.game_open(text, text, text, int) from public, anon, authenticated;
grant execute on function public.game_open(text, text, text, int) to authenticated;
commit;
