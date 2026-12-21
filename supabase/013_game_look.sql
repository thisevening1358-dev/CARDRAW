-- NOTE (2026-12-21): replaced whole by 017_game_look_price.sql. Do NOT run this file after 017: saving would be free again.
-- 013: the chibi's look (커마) per account, kept beside the showroom room (012 must run first) (2026-12-20).
-- The wardrobe (a drawer chest in the room) dresses the chibi: one item per category, or none where the category
-- may be empty, plus a free hair, skin and eye colour (#rrggbb, lower case). The ids are the same lists as
-- chibi-look.js; anything else is refused. An empty look means the default chibi. Safe to run again.

begin;

alter table public.game_rooms add column if not exists look jsonb not null default '{}'::jsonb
  check (jsonb_typeof(look) = 'object');

-- the allowed values per key (null = the category left empty, or the colour left as the model's own)
create or replace function public.game_look_ok(p jsonb) returns boolean
language sql immutable set search_path = public as $$
  select jsonb_typeof(p) = 'object'
    and not exists (select 1 from jsonb_object_keys(p) k
      where k not in ('hair','skin','face','top','bottom','shoes','gloves','acc','hairColor','skinColor','eyeColor'))
    and not exists (select 1 from jsonb_each(p) e where jsonb_typeof(e.value) not in ('string', 'null'))
    and coalesce(p->>'hair', 'hair_00') in ('hair_00', 'hair_01', 'hair_02', 'hair_03')
    and coalesce(p->>'skin', 'base') = 'base'
    and coalesce(p->>'face', 'face_00') = 'face_00'
    and coalesce(p->>'top', 'outfit_00') in ('outfit_00')
    and p->>'bottom' is null and p->>'gloves' is null
    and coalesce(p->>'shoes', 'shoes_00') in ('shoes_00')
    and coalesce(p->>'acc', 'prop_heart') in ('prop_heart')
    and not exists (select 1 from unnest(array['hairColor','skinColor','eyeColor']) c
      where p->>c is not null and p->>c !~ '^#[0-9a-f]{6}$');
$$;

create or replace function public.game_look_get() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); l jsonb;
begin
  if uid is null then raise exception 'GAME_LOGIN_REQUIRED'; end if;
  insert into public.game_rooms (user_id) values (uid) on conflict do nothing;
  select look into l from public.game_rooms where user_id = uid;
  return coalesce(l, '{}'::jsonb);
end $$;

create or replace function public.game_look_save(p_look jsonb) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then raise exception 'GAME_LOGIN_REQUIRED'; end if;
  if p_look is null or not public.game_look_ok(p_look) then raise exception 'GAME_LOOK_BAD'; end if;
  insert into public.game_rooms (user_id) values (uid) on conflict do nothing;
  update public.game_rooms set look = p_look, updated_at = now() where user_id = uid;
  return p_look;
end $$;

revoke execute on function public.game_look_ok(jsonb) from public, anon, authenticated;
revoke execute on function public.game_look_get() from public, anon, authenticated;
revoke execute on function public.game_look_save(jsonb) from public, anon, authenticated;
grant execute on function public.game_look_get() to authenticated;
grant execute on function public.game_look_save(jsonb) to authenticated;
commit;
