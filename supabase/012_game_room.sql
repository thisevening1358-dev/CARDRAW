-- 012: the showroom (쇼룸) room per account: its size, the furniture it owns and where each piece stands (2026-12-20).
-- Owner: a room is a grid of 1.5 m tiles, 2 x 2 to start (gold buys more later); a new account gets four card stands,
-- one floor futon and one small drawer chest, all in the inventory, and places them in placement mode (배치모드).
-- Only these functions touch game_rooms (RLS on, no policy). The client sends the layout; it can never change what
-- the room owns (owned) or its size (w, d). The inventory is owned minus what is placed. A card stand may hold one of
-- the account's own game cards (item.card = game_cards.id, each card in one stand at most); a card sold later simply
-- drops out of its stand when the room is next read. Safe to run again.

begin;

create table if not exists public.game_rooms (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  w          int   not null default 2 check (w between 1 and 8),
  d          int   not null default 2 check (d between 1 and 8),
  owned      jsonb not null default '{"stand_card": 4, "futon": 1, "drawer_small": 1}'::jsonb,
  items      jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  updated_at timestamptz not null default now()
);
alter table public.game_rooms enable row level security;   -- no policy: only the functions below read or write it

-- the account's room; the first call makes it (the starting room, everything in the inventory)
create or replace function public.game_room_get() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); r public.game_rooms;
begin
  if uid is null then raise exception 'GAME_LOGIN_REQUIRED'; end if;
  insert into public.game_rooms (user_id) values (uid) on conflict do nothing;
  select * into r from public.game_rooms where user_id = uid;
  return jsonb_build_object('w', r.w, 'd', r.d, 'owned', r.owned, 'items', coalesce((
    select jsonb_agg(case when e ? 'card' and not exists (select 1 from public.game_cards c
                            where c.user_id = uid and c.id::text = e->>'card') then e - 'card' else e end order by n)
    from jsonb_array_elements(r.items) with ordinality as x(e, n)), '[]'::jsonb));
end $$;

-- save the layout. Checks only what stops an account giving itself furniture: known types, no more of a type than it
-- owns, inside the room, a quarter turn (ry 0-3) plus a finer turn (rf 0-89°). Overlaps are the page's job (a cheat there only spoils its own room).
create or replace function public.game_room_save(p_items jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); r public.game_rooms; it jsonb; x numeric; z numeric; ry int; rf int; t text; card text; one jsonb;
  clean jsonb := '[]'::jsonb;
begin
  if uid is null then raise exception 'GAME_LOGIN_REQUIRED'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' then raise exception 'GAME_ROOM_BAD'; end if;
  if jsonb_array_length(p_items) > 64 then raise exception 'GAME_ROOM_TOO_MANY'; end if;
  perform public.game_room_get();
  select * into r from public.game_rooms where user_id = uid for update;
  for it in select * from jsonb_array_elements(p_items) loop
    t := it->>'type';
    if t is null or not (r.owned ? t) then raise exception 'GAME_ROOM_BAD_ITEM'; end if;
    begin
      x := (it->>'x')::numeric; z := (it->>'z')::numeric; ry := coalesce((it->>'ry')::int, 0); rf := coalesce((it->>'rf')::int, 0);
    exception when others then raise exception 'GAME_ROOM_BAD'; end;
    if x is null or z is null or x < 0 or z < 0 or x > r.w * 1.5 or z > r.d * 1.5 then raise exception 'GAME_ROOM_OUTSIDE'; end if;
    if ry < 0 or ry > 3 or rf < 0 or rf > 89 then raise exception 'GAME_ROOM_BAD'; end if;   -- rf: a small prop's finer turn, degrees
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

revoke all on table public.game_rooms from public, anon, authenticated;
revoke execute on function public.game_room_get() from public, anon, authenticated;
revoke execute on function public.game_room_save(jsonb) from public, anon, authenticated;
grant execute on function public.game_room_get() to authenticated;
grant execute on function public.game_room_save(jsonb) to authenticated;
commit;
