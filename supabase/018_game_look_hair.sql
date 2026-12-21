-- 018: four more hairs for the wardrobe (2026-12-21): hair_04 to hair_07. Only the list of allowed hairs grows; prices
-- stay as 017 has them (hair is paid at every change). 017 carries the same list, so a fresh setup needs only 017.
-- Needs 017. Safe to run again.

begin;

create or replace function public.game_look_ok(p jsonb) returns boolean
language sql immutable set search_path = public as $$
  select case when jsonb_typeof(p) = 'object' then
    not exists (select 1 from jsonb_object_keys(p) k
      where k not in ('hair','skin','face','top','bottom','shoes','gloves','acc','hairColor','skinColor','eyeColor'))
    and not exists (select 1 from jsonb_each(p) e where jsonb_typeof(e.value) not in ('string', 'null'))
    and coalesce(p->>'hair', 'hair_00') in ('hair_00', 'hair_01', 'hair_02', 'hair_03',
                                                      'hair_04', 'hair_05', 'hair_06', 'hair_07')
    and coalesce(p->>'skin', 'base') = 'base'
    and coalesce(p->>'face', 'face_00') = 'face_00'
    and not exists (select 1 from unnest(array['top','bottom','shoes','gloves','acc']) s
      where p->>s is not null and public.game_look_item_price(s, p->>s) is null)
    and not exists (select 1 from unnest(array['hairColor','skinColor','eyeColor']) c
      where p->>c is not null and p->>c !~ '^#[0-9a-f]{6}$')
  else false end;
$$;

revoke execute on function public.game_look_ok(jsonb) from public, anon, authenticated;
commit;
