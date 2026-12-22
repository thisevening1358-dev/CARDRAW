-- 017: 커마 costs gold (2026-12-21). Owner: "헤어, 피부, 얼굴은 바꿀때마다 만골드씩(사서 보유하는 개념 아니라 매번 구매해야함.).
--      그리고 상하의 신발 장갑 악세사리는 사서 보유하는 개념으로 각각 8000골드씩."
-- * hair, skin, face: 10,000 G each time the saved look changes there. The part and its colour count as one change
--   (hair + hairColor, skin + skinColor, face + eyeColor); going back to an earlier one costs again. Nothing is owned.
-- * top, bottom, shoes, gloves, acc: 8,000 G once, then kept (game_rooms.wears) and free to put on and take off.
--   What every chibi starts in (outfit_00, shoes_00, prop_heart) is owned by everyone.
-- The server works the price out itself; the page sends the price it showed and a different one is refused.
-- This replaces 013 whole (it adds the look column too): after this file, do NOT run 013 again, or saving is free again.
-- The ids and prices must match chibi-look.js. A new part goes in game_look_ok or game_look_item_price below.
-- Needs 012 and the card game (game_state, game_status). Safe to run again.

begin;

alter table public.game_rooms add column if not exists look  jsonb not null default '{}'::jsonb check (jsonb_typeof(look) = 'object');
alter table public.game_rooms add column if not exists wears jsonb not null default '["outfit_00", "shoes_00", "prop_heart"]'::jsonb;

-- what the owned categories hold and cost (G); 0 = everyone's from the start, null = no such part. New ones: 8000
create or replace function public.game_look_item_price(p_slot text, p_id text) returns bigint
language sql immutable set search_path = public as $$
  select (case p_slot
    when 'top'    then case when p_id = 'outfit_00' then 0 when p_id in ('top_01', 'top_02', 'top_03') then 8000 end
    when 'bottom' then case when p_id in ('bottom_01', 'bottom_02', 'bottom_03', 'bottom_04', 'bottom_05') then 8000 end
    when 'shoes'  then case when p_id = 'shoes_00' then 0 when p_id in ('shoes_01', 'shoes_02', 'shoes_03') then 8000 end
    when 'acc'    then case p_id when 'prop_heart' then 0 else null end
    else null end)::bigint;
$$;

create or replace function public.game_look_ok(p jsonb) returns boolean
language sql immutable set search_path = public as $$
  select case when jsonb_typeof(p) = 'object' then
    not exists (select 1 from jsonb_object_keys(p) k
      where k not in ('hair','skin','face','top','bottom','shoes','gloves','acc','hairColor','skinColor','eyeColor',
                      'eyeY','eyeX','blushY','blushX'))
    and not exists (select 1 from jsonb_each(p) e where e.key not in ('eyeY','eyeX','blushY','blushX') and jsonb_typeof(e.value) not in ('string', 'null'))
    and not exists (select 1 from unnest(array['eyeY','eyeX','blushY','blushX']) h   -- whole steps, -10 to 10
      where p ? h and (jsonb_typeof(p->h) <> 'number' or p->>h !~ '^-?([0-9]|10)$'))
    and coalesce(p->>'hair', 'hair_00') in ('hair_00', 'hair_01', 'hair_02', 'hair_03',
                                                      'hair_04', 'hair_05', 'hair_06', 'hair_07')
    and coalesce(p->>'skin', 'base') = 'base'
    and coalesce(p->>'face', 'face_00') in ('face_00', 'face_01', 'face_02', 'face_03', 'face_04', 'face_05')
    and not exists (select 1 from unnest(array['top','bottom','shoes','gloves','acc']) s
      where p->>s is not null and public.game_look_item_price(s, p->>s) is null)
    and not exists (select 1 from unnest(array['hairColor','skinColor','eyeColor']) c
      where p->>c is not null and p->>c !~ '^#[0-9a-f]{6}$')
  else false end;
$$;

-- a saved look leaves out what is as the chibi starts; this fills it in, so two looks can be compared
create or replace function public.game_look_full(p jsonb) returns jsonb
language sql immutable set search_path = public as $$
  select '{"hair": "hair_00", "hairColor": null, "skin": "base", "skinColor": null, "face": "face_00", "eyeColor": null,
           "eyeY": 0, "eyeX": 0, "blushY": 0, "blushX": 0,
           "top": "outfit_00", "bottom": null, "shoes": "shoes_00", "gloves": null, "acc": "prop_heart"}'::jsonb || p;
$$;

-- what going from one look to another costs: 10,000 G for each of hair, skin and face that differs
create or replace function public.game_look_fee(p_from jsonb, p_to jsonb) returns bigint
language sql immutable set search_path = public as $$
  select 10000::bigint * (
      (case when a->'hair' is distinct from b->'hair' or a->'hairColor' is distinct from b->'hairColor' then 1 else 0 end)
    + (case when a->'skin' is distinct from b->'skin' or a->'skinColor' is distinct from b->'skinColor' then 1 else 0 end)
    + (case when a->'face' is distinct from b->'face' or a->'eyeColor'  is distinct from b->'eyeColor'
               or a->'eyeY'   is distinct from b->'eyeY'   or a->'eyeX'   is distinct from b->'eyeX'
               or a->'blushY' is distinct from b->'blushY' or a->'blushX' is distinct from b->'blushX' then 1 else 0 end))
  from (select public.game_look_full(p_from) as a, public.game_look_full(p_to) as b) x;
$$;

create or replace function public.game_look_get() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); r public.game_rooms;
begin
  if uid is null then raise exception 'GAME_LOGIN_REQUIRED'; end if;
  insert into public.game_rooms (user_id) values (uid) on conflict do nothing;
  select * into r from public.game_rooms where user_id = uid;
  return jsonb_build_object('look', r.look, 'owned', r.wears);
end $$;

-- buy one part to keep
create or replace function public.game_look_buy(p_slot text, p_id text, p_price bigint) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); r public.game_rooms; st public.game_state; cost bigint;
begin
  if uid is null then raise exception 'GAME_LOGIN_REQUIRED'; end if;
  cost := public.game_look_item_price(p_slot, p_id);
  if cost is null then raise exception 'GAME_LOOK_BAD'; end if;
  perform public.game_status();                            -- makes the game state on a first call
  insert into public.game_rooms (user_id) values (uid) on conflict do nothing;
  select * into r from public.game_rooms where user_id = uid for update;
  select * into st from public.game_state where user_id = uid for update;
  if cost = 0 or r.wears ? p_id then raise exception 'GAME_LOOK_OWNED'; end if;
  if p_price is distinct from cost then raise exception 'GAME_ROOM_PRICE'; end if;
  if st.gold < cost then raise exception 'GAME_NOT_ENOUGH_GOLD'; end if;
  update public.game_state set gold = gold - cost where user_id = uid;
  update public.game_rooms set wears = wears || jsonb_build_array(p_id), updated_at = now() where user_id = uid;
  return public.game_look_get() || jsonb_build_object('status', public.game_status(), 'paid', cost);
end $$;

-- save the look, taking the gold for what changed in hair, skin and face
drop function if exists public.game_look_save(jsonb);
create or replace function public.game_look_save(p_look jsonb, p_price bigint) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); r public.game_rooms; st public.game_state; cost bigint;
begin
  if uid is null then raise exception 'GAME_LOGIN_REQUIRED'; end if;
  if p_look is null or not coalesce(public.game_look_ok(p_look), false) then raise exception 'GAME_LOOK_BAD'; end if;
  perform public.game_status();
  insert into public.game_rooms (user_id) values (uid) on conflict do nothing;
  select * into r from public.game_rooms where user_id = uid for update;
  select * into st from public.game_state where user_id = uid for update;
  if exists (select 1 from unnest(array['top','bottom','shoes','gloves','acc']) s
             where p_look->>s is not null and public.game_look_item_price(s, p_look->>s) > 0 and not r.wears ? (p_look->>s)) then
    raise exception 'GAME_LOOK_NOT_OWNED';
  end if;
  cost := public.game_look_fee(r.look, p_look);
  if p_price is distinct from cost then raise exception 'GAME_ROOM_PRICE'; end if;
  if st.gold < cost then raise exception 'GAME_NOT_ENOUGH_GOLD'; end if;
  if cost > 0 then update public.game_state set gold = gold - cost where user_id = uid; end if;
  update public.game_rooms set look = p_look, updated_at = now() where user_id = uid;
  return public.game_look_get() || jsonb_build_object('status', public.game_status(), 'paid', cost);
end $$;

revoke execute on function public.game_look_item_price(text, text) from public, anon, authenticated;
revoke execute on function public.game_look_ok(jsonb) from public, anon, authenticated;
revoke execute on function public.game_look_full(jsonb) from public, anon, authenticated;
revoke execute on function public.game_look_fee(jsonb, jsonb) from public, anon, authenticated;
revoke execute on function public.game_look_get() from public, anon, authenticated;
revoke execute on function public.game_look_buy(text, text, bigint) from public, anon, authenticated;
revoke execute on function public.game_look_save(jsonb, bigint) from public, anon, authenticated;
grant execute on function public.game_look_get() to authenticated;
grant execute on function public.game_look_buy(text, text, bigint) to authenticated;
grant execute on function public.game_look_save(jsonb, bigint) to authenticated;
commit;
