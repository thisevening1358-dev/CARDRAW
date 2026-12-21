-- 015: the showroom's wall and floor finish (벽지·바닥), bought with gold and chosen in 꾸미기 (2026-12-21).
-- Owner: "벽지 4종 바닥재 4종씩" + "3종씩만 더 추가해주고, 벽지엔 페인트 1종 추가해서 이것도 컬러 자유롭게 선택 가능하게.
--         그리고 이것들도 골드로 사게 할거야". Needs 012 (and game_state from the card game).
-- The ids and prices must match room-finish.js (FINISH). 'paper' / 'walnut' are the room kit's own look, free and
-- owned by every room. A finish is bought once and kept; 'paint' is one finish whose colour (any #rrggbb) is free to
-- change after it is bought; 'paper' (free) and 'carpet' take any colour too, and the plank floors any wood in game_woods_ok. Prices are 3x the first ones (owner, 2026-12-21: "벽지랑
-- 바닥 가격들 3배로"). The page sends the price it showed; a different one is refused. Safe to run again,
-- also over the earlier versions of this file (two-, three- and four-argument game_room_finish).

begin;

alter table public.game_rooms add column if not exists wall     text  not null default 'paper';
alter table public.game_rooms add column if not exists floor    text  not null default 'walnut';
alter table public.game_rooms add column if not exists paint    text  not null default '#b9a48f';
alter table public.game_rooms add column if not exists paper    text  not null default '#eee6d1';   -- the 컬러 벽지 colour
alter table public.game_rooms add column if not exists carpet   text  not null default '#d8cfc4';   -- the 컬러 카펫 colour
alter table public.game_rooms add column if not exists woods    jsonb not null default '{"walnut": "walnut", "chevron": "oak", "elm": "elm"}'::jsonb;   -- plank floor -> its wood
alter table public.game_rooms add column if not exists finishes jsonb not null default '["paper", "walnut"]'::jsonb;
alter table public.game_rooms drop constraint if exists game_rooms_wall_check;
alter table public.game_rooms drop constraint if exists game_rooms_floor_check;
alter table public.game_rooms drop constraint if exists game_rooms_paint_check;
alter table public.game_rooms add constraint game_rooms_paint_check check (paint ~ '^#[0-9a-f]{6}$');
alter table public.game_rooms drop constraint if exists game_rooms_paper_check;
alter table public.game_rooms add constraint game_rooms_paper_check check (paper ~ '^#[0-9a-f]{6}$');

alter table public.game_rooms drop constraint if exists game_rooms_carpet_check;
alter table public.game_rooms add constraint game_rooms_carpet_check check (carpet ~ '^#[0-9a-f]{6}$');

-- a wood for each of the three plank floors, nothing else (the ids are WOODS in room-finish.js)
create or replace function public.game_woods_ok(p jsonb) returns boolean
language sql immutable set search_path = public as $$
  select case when jsonb_typeof(p) = 'object' then
    p ?& array['walnut', 'chevron', 'elm']
    and (select count(*) = 3 and bool_and(v in ('walnut', 'oak', 'elm', 'ash', 'maple', 'cherry', 'teak', 'wenge')) from jsonb_each_text(p) as x(k, v))
  else false end;
$$;
alter table public.game_rooms drop constraint if exists game_rooms_woods_check;
alter table public.game_rooms add constraint game_rooms_woods_check check (coalesce(public.game_woods_ok(woods), false));

-- the price list (G); null = no such finish. 0 = the kit's own, owned from the start
create or replace function public.game_finish_price(p_kind text, p_id text) returns bigint
language sql immutable set search_path = public as $$
  select case p_kind
    when 'wall' then case p_id
      when 'paper' then 0 when 'limewash' then 18000 when 'plaster' then 27000 when 'clay' then 15000 when 'slat' then 36000
      when 'sage' then 27000 when 'grasscloth' then 24000 when 'zellige' then 36000 when 'paint' then 45000 else null end
    when 'floor' then case p_id
      when 'walnut' then 0 when 'carpet' then 36000 when 'chevron' then 36000 when 'terracotta' then 27000 when 'terrazzo' then 36000
      when 'checker' then 30000 when 'microcement' then 24000 when 'marble' then 45000 when 'elm' then 30000 else null end
    else null end;
$$;

-- old rooms whose wall / floor is no longer known go back to the kit's own (none today, but the list may change)
update public.game_rooms set wall = 'paper' where public.game_finish_price('wall', wall) is null;
update public.game_rooms set floor = 'walnut' where public.game_finish_price('floor', floor) is null;
alter table public.game_rooms add constraint game_rooms_wall_check  check (public.game_finish_price('wall', wall) is not null);
alter table public.game_rooms add constraint game_rooms_floor_check check (public.game_finish_price('floor', floor) is not null);

-- as in 012, plus the finish: what is on the walls and floor, the paint colour, and the finishes owned
create or replace function public.game_room_get() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); r public.game_rooms;
begin
  if uid is null then raise exception 'GAME_LOGIN_REQUIRED'; end if;
  insert into public.game_rooms (user_id) values (uid) on conflict do nothing;
  select * into r from public.game_rooms where user_id = uid;
  return jsonb_build_object('w', r.w, 'd', r.d, 'owned', r.owned,
    'wall', r.wall, 'floor', r.floor, 'paint', r.paint, 'paper', r.paper, 'carpet', r.carpet, 'woods', r.woods, 'finishes', r.finishes, 'items', coalesce((
    select jsonb_agg(case when e ? 'card' and not exists (select 1 from public.game_cards c
                            where c.user_id = uid and c.id::text = e->>'card') then e - 'card' else e end order by n)
    from jsonb_array_elements(r.items) with ordinality as x(e, n)), '[]'::jsonb));
end $$;

-- buy one finish with gold
create or replace function public.game_room_finish_buy(p_kind text, p_id text, p_price bigint) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); r public.game_rooms; st public.game_state; cost bigint;
begin
  if uid is null then raise exception 'GAME_LOGIN_REQUIRED'; end if;
  cost := public.game_finish_price(p_kind, p_id);
  if cost is null then raise exception 'GAME_ROOM_FINISH_BAD'; end if;
  perform public.game_status();                            -- makes the game state on a first call
  perform public.game_room_get();                          -- and the room
  select * into r from public.game_rooms where user_id = uid for update;
  select * into st from public.game_state where user_id = uid for update;
  if cost = 0 or r.finishes ? p_id then raise exception 'GAME_ROOM_FINISH_OWNED'; end if;
  if p_price is distinct from cost then raise exception 'GAME_ROOM_PRICE'; end if;
  if st.gold < cost then raise exception 'GAME_NOT_ENOUGH_GOLD'; end if;
  update public.game_state set gold = gold - cost where user_id = uid;
  update public.game_rooms set finishes = finishes || jsonb_build_array(p_id), updated_at = now() where user_id = uid;
  return jsonb_build_object('room', public.game_room_get(), 'status', public.game_status(), 'paid', cost);
end $$;

-- put finishes the room owns on its walls and floor (and the free choices: paint, paper and carpet colours, the woods)
drop function if exists public.game_room_finish(text, text);
drop function if exists public.game_room_finish(text, text, text);
drop function if exists public.game_room_finish(text, text, text, text);
create or replace function public.game_room_finish(p_wall text, p_floor text, p_paint text, p_paper text, p_carpet text, p_woods jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); r public.game_rooms;
begin
  if uid is null then raise exception 'GAME_LOGIN_REQUIRED'; end if;
  if public.game_finish_price('wall', p_wall) is null or public.game_finish_price('floor', p_floor) is null
     or p_paint is null or p_paint !~ '^#[0-9a-f]{6}$' or p_paper is null or p_paper !~ '^#[0-9a-f]{6}$'
     or p_carpet is null or p_carpet !~ '^#[0-9a-f]{6}$' or not coalesce(public.game_woods_ok(p_woods), false) then
    raise exception 'GAME_ROOM_FINISH_BAD';
  end if;
  perform public.game_room_get();
  select * into r from public.game_rooms where user_id = uid for update;
  if (public.game_finish_price('wall', p_wall) > 0 and not r.finishes ? p_wall)
     or (public.game_finish_price('floor', p_floor) > 0 and not r.finishes ? p_floor) then
    raise exception 'GAME_ROOM_FINISH_NOT_OWNED';
  end if;
  update public.game_rooms set wall = p_wall, floor = p_floor, paint = p_paint, paper = p_paper, carpet = p_carpet, woods = p_woods, updated_at = now() where user_id = uid;
  return public.game_room_get();
end $$;

revoke execute on function public.game_woods_ok(jsonb) from public, anon, authenticated;
revoke execute on function public.game_finish_price(text, text) from public, anon, authenticated;
revoke execute on function public.game_room_get() from public, anon, authenticated;
revoke execute on function public.game_room_finish_buy(text, text, bigint) from public, anon, authenticated;
revoke execute on function public.game_room_finish(text, text, text, text, text, jsonb) from public, anon, authenticated;
grant execute on function public.game_room_get() to authenticated;
grant execute on function public.game_room_finish_buy(text, text, bigint) to authenticated;
grant execute on function public.game_room_finish(text, text, text, text, text, jsonb) to authenticated;
commit;
