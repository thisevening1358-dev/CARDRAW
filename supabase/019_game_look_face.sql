-- 019: the wardrobe's faces (2026-12-21): face_01 to face_05 are allowed, and a look may say where the eyes and the
-- blush sit (eyeY, blushY: up or down; eyeX, blushX: apart or together; whole steps, -10 to 10). Prices stay as 017 has them: a face, its eye colour and its places
-- are paid once together. It also allows the hairs of 018, so 018 may be skipped. 017 carries the same, so a fresh setup
-- needs only 017.
-- Needs 017. Safe to run again.

begin;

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

revoke execute on function public.game_look_full(jsonb) from public, anon, authenticated;
revoke execute on function public.game_look_fee(jsonb, jsonb) from public, anon, authenticated;
revoke execute on function public.game_look_ok(jsonb) from public, anon, authenticated;
commit;
