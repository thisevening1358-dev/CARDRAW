-- 014: buying more room for the showroom with gold (방 넓히기) (2026-12-21). Run after 012.
-- Owner: "버튼 누르면 바닥에 그리드 생기면서 골드로 살 수 있게, 가격은 좀 비싸게하자."
-- The room grows one whole row or column at a time, toward its open sides only (the walls stand at x 0 and z 0),
-- so every piece already placed keeps its spot. dir 'x' adds a column (w + 1), 'z' adds a row (d + 1); 4 x 4 at most.
-- Price = 2,500 G x the tiles in the room after buying x the tiles bought, rounded up to 1,000 G:
--   2x2 -> 3x2: 30,000   3x2 -> 3x3: 68,000   3x3 -> 4x3: 90,000   4x3 -> 4x4: 160,000   (4x2 -> 4x3: 120,000)
-- game.html shows the same formula; the page sends the price it showed, and a different one is refused, so nobody is
-- charged a number they did not see. Safe to run again.

begin;

create or replace function public.game_room_expand_price(p_w int, p_d int, p_dir text) returns bigint
language sql immutable set search_path = public as $$
  select case
    when p_dir = 'x' and p_w < 4 then (ceil(2500.0 * (p_w + 1) * p_d * p_d / 1000) * 1000)::bigint
    when p_dir = 'z' and p_d < 4 then (ceil(2500.0 * p_w * (p_d + 1) * p_w / 1000) * 1000)::bigint
    else null end;
$$;

create or replace function public.game_room_expand(p_dir text, p_price bigint) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); r public.game_rooms; st public.game_state; cost bigint;
begin
  if uid is null then raise exception 'GAME_LOGIN_REQUIRED'; end if;
  if p_dir is null or p_dir not in ('x', 'z') then raise exception 'GAME_ROOM_BAD'; end if;
  perform public.game_status();                            -- makes the game state on a first call
  perform public.game_room_get();                          -- and the room
  select * into r from public.game_rooms where user_id = uid for update;
  select * into st from public.game_state where user_id = uid for update;
  cost := public.game_room_expand_price(r.w, r.d, p_dir);
  if cost is null then raise exception 'GAME_ROOM_MAX'; end if;
  if p_price is distinct from cost then raise exception 'GAME_ROOM_PRICE'; end if;
  if st.gold < cost then raise exception 'GAME_NOT_ENOUGH_GOLD'; end if;
  update public.game_state set gold = gold - cost where user_id = uid;
  update public.game_rooms set w = w + (p_dir = 'x')::int, d = d + (p_dir = 'z')::int, updated_at = now() where user_id = uid;
  return jsonb_build_object('room', public.game_room_get(), 'status', public.game_status(), 'paid', cost);
end $$;

revoke execute on function public.game_room_expand_price(int, int, text) from public, anon, authenticated;
revoke execute on function public.game_room_expand(text, bigint) from public, anon, authenticated;
grant execute on function public.game_room_expand(text, bigint) to authenticated;
commit;
