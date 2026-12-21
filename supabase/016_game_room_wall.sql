-- 016: bigger rooms and 가벽 (partition walls) for the showroom (2026-12-21). Run after 012 and 014.
-- Owner: "넓히기 제한은 없애주고 가벽 세우기 기능도 만들어줘".
-- * 방 넓히기 has no 4 x 4 cap any more. The price (014's formula, unchanged) still climbs fast,
--   and a room stops at 10 tiles each way (room3d.js ROOM_MAX, the same number).
-- * 가벽 ('partition'): bought with gold, one at a time, then placed like furniture in 배치모드 (game_room_save). The
--   price must match room3d.js CATALOG.partition.price. A purchase adds one to game_rooms.owned, so the save accepts it.
-- * game_room_save takes up to 256 pieces (was 64), for big rooms with walls. Everything else in it is as in 012.
-- Safe to run again.

begin;

alter table public.game_rooms drop constraint if exists game_rooms_w_check;
alter table public.game_rooms drop constraint if exists game_rooms_d_check;
alter table public.game_rooms add constraint game_rooms_w_check check (w between 1 and 10);
alter table public.game_rooms add constraint game_rooms_d_check check (d between 1 and 10);

create or replace function public.game_room_expand_price(p_w int, p_d int, p_dir text) returns bigint
language sql immutable set search_path = public as $$
  select case
    when p_dir = 'x' and p_w < 10 then (ceil(2500.0 * (p_w + 1) * p_d * p_d / 1000) * 1000)::bigint
    when p_dir = 'z' and p_d < 10 then (ceil(2500.0 * p_w * (p_d + 1) * p_w / 1000) * 1000)::bigint
    else null end;
$$;

-- what the room shop sells (G); null = not for sale
create or replace function public.game_room_item_price(p_type text) returns bigint
language sql immutable set search_path = public as $$
  select (case p_type when 'partition' then 40000 else null end)::bigint;
$$;

create or replace function public.game_room_item_buy(p_type text, p_price bigint) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); r public.game_rooms; st public.game_state; cost bigint; n int;
begin
  if uid is null then raise exception 'GAME_LOGIN_REQUIRED'; end if;
  cost := public.game_room_item_price(p_type);
  if cost is null then raise exception 'GAME_ROOM_BAD_ITEM'; end if;
  perform public.game_status();                            -- makes the game state on a first call
  perform public.game_room_get();                          -- and the room
  select * into r from public.game_rooms where user_id = uid for update;
  select * into st from public.game_state where user_id = uid for update;
  n := coalesce((r.owned->>p_type)::int, 0);
  if n >= 60 then raise exception 'GAME_ROOM_TOO_MANY'; end if;
  if p_price is distinct from cost then raise exception 'GAME_ROOM_PRICE'; end if;
  if st.gold < cost then raise exception 'GAME_NOT_ENOUGH_GOLD'; end if;
  update public.game_state set gold = gold - cost where user_id = uid;
  update public.game_rooms set owned = owned || jsonb_build_object(p_type, n + 1), updated_at = now() where user_id = uid;
  return jsonb_build_object('room', public.game_room_get(), 'status', public.game_status(), 'paid', cost);
end $$;

-- as in 012, with room for 256 pieces
create or replace function public.game_room_save(p_items jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); r public.game_rooms; it jsonb; x numeric; z numeric; ry int; rf int; t text; card text; one jsonb;
  clean jsonb := '[]'::jsonb;
begin
  if uid is null then raise exception 'GAME_LOGIN_REQUIRED'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' then raise exception 'GAME_ROOM_BAD'; end if;
  if jsonb_array_length(p_items) > 256 then raise exception 'GAME_ROOM_TOO_MANY'; end if;
  perform public.game_room_get();
  select * into r from public.game_rooms where user_id = uid for update;
  for it in select * from jsonb_array_elements(p_items) loop
    t := it->>'type';
    if t is null or not (r.owned ? t) then raise exception 'GAME_ROOM_BAD_ITEM'; end if;
    begin
      x := (it->>'x')::numeric; z := (it->>'z')::numeric; ry := coalesce((it->>'ry')::int, 0); rf := coalesce((it->>'rf')::int, 0);
    exception when others then raise exception 'GAME_ROOM_BAD'; end;
    if x is null or z is null or x < 0 or z < 0 or x > r.w * 1.5 or z > r.d * 1.5 then raise exception 'GAME_ROOM_OUTSIDE'; end if;
    if ry < 0 or ry > 3 or rf < 0 or rf > 89 then raise exception 'GAME_ROOM_BAD'; end if;
    one := jsonb_build_object('type', t, 'x', round(x, 3), 'z', round(z, 3), 'ry', ry, 'rf', rf);
    card := nullif(it->>'card', '');
    if card is not null then
      if t <> 'stand_card' then raise exception 'GAME_ROOM_BAD'; end if;
      if not exists (select 1 from public.game_cards c where c.user_id = uid and c.id::text = card) then raise exception 'GAME_ROOM_NO_CARD'; end if;
      one := one || jsonb_build_object('card', card);
    end if;
    clean := clean || jsonb_build_array(one);
  end loop;
  if exists (select 1 from jsonb_array_elements(clean) e group by e->>'type'
             having count(*) > coalesce((r.owned->>(e->>'type'))::int, 0)) then
    raise exception 'GAME_ROOM_NOT_OWNED';
  end if;
  if exists (select 1 from jsonb_array_elements(clean) e where e ? 'card' group by e->>'card' having count(*) > 1) then
    raise exception 'GAME_ROOM_CARD_TWICE';
  end if;
  update public.game_rooms set items = clean, updated_at = now() where user_id = uid;
  return jsonb_build_object('w', r.w, 'd', r.d, 'owned', r.owned, 'items', clean);
end $$;

revoke execute on function public.game_room_expand_price(int, int, text) from public, anon, authenticated;
revoke execute on function public.game_room_item_price(text) from public, anon, authenticated;
revoke execute on function public.game_room_item_buy(text, bigint) from public, anon, authenticated;
revoke execute on function public.game_room_save(jsonb) from public, anon, authenticated;
grant execute on function public.game_room_item_buy(text, bigint) to authenticated;
grant execute on function public.game_room_save(jsonb) to authenticated;
commit;
