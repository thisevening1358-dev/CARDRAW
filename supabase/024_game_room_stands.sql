-- 024: 거치대 for the showroom (2026-12-23). Run after 023.
-- Card stands with several places, in the tray's own 거치대 tab. Prices (G), the same as in room3d.js CATALOG:
--   1구 5,000 · 3구 아크릴 15,000 · 9칸 35,000 · 세로형 대형 45,000 · 계단식 대형 60,000 · 2단 대형 80,000
-- * game_room_item_price: as in 023, with the stands.
-- * game_room_save: as in 016, and a stand may carry "cards": one entry a place, a game_cards.id or null. Every card has
--   to be the player's own, and a card can be in one place only, over all stands.
-- * game_room_get: as in 015, and a card that was sold leaves its place empty (the others keep theirs).
-- Safe to run again.

begin;

create or replace function public.game_room_item_price(p_type text) returns bigint
language sql immutable set search_path = public as $$
  select (case
    when p_type = 'partition' then 40000
    when p_type ~ '^(bed|seat|table|storage|shelf|light|textile|prop)_(medieval|gothic|rococo|modern|nordic|midcentury|industrial|korean)$' then
      case split_part(p_type, '_', 1)
        when 'bed' then 60000 when 'seat' then 40000 when 'table' then 35000 when 'storage' then 45000
        when 'shelf' then 45000 when 'light' then 25000 when 'textile' then 20000 when 'prop' then 12000 end
    when p_type ~ '^window_(medieval|gothic|rococo|modern|nordic|midcentury|industrial|korean|slim|box|pivot)$' then 30000
    when p_type = 'stand_card' then 5000
    when p_type = 'stand_acrylic3' then 15000
    when p_type = 'stand_case9' then 35000
    when p_type = 'stand_tall' then 45000
    when p_type = 'stand_step6' then 60000
    when p_type = 'stand_double' then 80000
    else null end)::bigint;
$$;

-- how many cards a stand with several places holds (null: not one of them)
create or replace function public.game_room_stand_places(p_type text) returns int
language sql immutable set search_path = public as $$
  select case p_type when 'stand_acrylic3' then 3 when 'stand_case9' then 9 when 'stand_tall' then 12
    when 'stand_step6' then 24 when 'stand_double' then 25 else null end;
$$;

create or replace function public.game_room_get() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); r public.game_rooms;
begin
  if uid is null then raise exception 'GAME_LOGIN_REQUIRED'; end if;
  insert into public.game_rooms (user_id) values (uid) on conflict do nothing;
  select * into r from public.game_rooms where user_id = uid;
  return jsonb_build_object('w', r.w, 'd', r.d, 'owned', r.owned,
    'wall', r.wall, 'floor', r.floor, 'paint', r.paint, 'paper', r.paper, 'carpet', r.carpet, 'woods', r.woods, 'finishes', r.finishes, 'items', coalesce((
    select jsonb_agg(case when jsonb_typeof(e->'cards') = 'array' then jsonb_set(e, '{cards}', (
                            select coalesce(jsonb_agg(case when exists (select 1 from public.game_cards c
                              where c.user_id = uid and c.id::text = s.v #>> '{}') then s.v else 'null'::jsonb end order by s.k), '[]'::jsonb)
                            from jsonb_array_elements(e->'cards') with ordinality as s(v, k)))
                          when e ? 'card' and not exists (select 1 from public.game_cards c
                            where c.user_id = uid and c.id::text = e->>'card') then e - 'card' else e end order by n)
    from jsonb_array_elements(r.items) with ordinality as x(e, n)), '[]'::jsonb));
end $$;

create or replace function public.game_room_save(p_items jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); r public.game_rooms; it jsonb; x numeric; z numeric; ry int; rf int; t text; card text; one jsonb;
  clean jsonb := '[]'::jsonb; places int; cv jsonb;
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
    if jsonb_typeof(it->'cards') = 'array' then              -- a stand with several places: one entry a place, null when empty
      places := public.game_room_stand_places(t);
      if places is null or jsonb_array_length(it->'cards') > places then raise exception 'GAME_ROOM_BAD'; end if;
      for cv in select * from jsonb_array_elements(it->'cards') loop
        if jsonb_typeof(cv) = 'null' then continue; end if;
        if jsonb_typeof(cv) <> 'string' then raise exception 'GAME_ROOM_BAD'; end if;
        if not exists (select 1 from public.game_cards c where c.user_id = uid and c.id::text = cv #>> '{}') then raise exception 'GAME_ROOM_NO_CARD'; end if;
      end loop;
      one := one || jsonb_build_object('cards', it->'cards');
    end if;
    clean := clean || jsonb_build_array(one);
  end loop;
  if exists (select 1 from jsonb_array_elements(clean) e group by e->>'type'
             having count(*) > coalesce((r.owned->>(e->>'type'))::int, 0)) then
    raise exception 'GAME_ROOM_NOT_OWNED';
  end if;
  if exists (select 1 from (
      select e->>'card' as id from jsonb_array_elements(clean) e where e ? 'card'
      union all
      select s.v #>> '{}' from jsonb_array_elements(clean) e, jsonb_array_elements(e->'cards') as s(v) where e ? 'cards' and jsonb_typeof(s.v) = 'string'
    ) q group by q.id having count(*) > 1) then
    raise exception 'GAME_ROOM_CARD_TWICE';
  end if;
  update public.game_rooms set items = clean, updated_at = now() where user_id = uid;
  return jsonb_build_object('w', r.w, 'd', r.d, 'owned', r.owned, 'items', clean);
end $$;

revoke execute on function public.game_room_item_price(text) from public, anon, authenticated;
revoke execute on function public.game_room_stand_places(text) from public, anon, authenticated;
revoke execute on function public.game_room_get() from public, anon, authenticated;
revoke execute on function public.game_room_save(jsonb) from public, anon, authenticated;
grant execute on function public.game_room_get() to authenticated;
grant execute on function public.game_room_save(jsonb) to authenticated;
commit;
