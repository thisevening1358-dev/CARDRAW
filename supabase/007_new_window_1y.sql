-- 007: 최신 팩 기준 6개월 -> 1년 (2026-12-18). Only replaces game_shop; its grants stay as 004 set them.
-- Run once in the Supabase SQL Editor. Safe to run again.

-- today's display of a shop: the same for every player (seeded by KST day + shop). New = released in the last 12 months (owner 2026-12-18: "최신 팩 기준을 1년으로").
--   official   공식 카드샵  new packs, list price, 3 packs
--   cardraw    카드로우샵   any pack incl. Japan-only, +20%, 5 packs
--   vending    카드 자판기  new packs, list price, 3 packs, single packs only
--   stationery 문구점       older packs only, +50~80%, 3 packs
create or replace function public.game_shop(p_spot text) returns jsonb
language sql stable security definer set search_path = public as $$
  with t as (select public.game_today() as d),
  elig as (
    select p.id, p.data, (p.data->>'date')::date as dt
    from public.game_packs p, t
    where (p.data->>'date')::date <= t.d
      and case p_spot
        when 'official'   then not (p.data->>'jpOnly')::boolean and (p.data->>'date')::date > t.d - interval '12 months'
        when 'vending'    then not (p.data->>'jpOnly')::boolean and (p.data->>'date')::date > t.d - interval '12 months'
        when 'stationery' then not (p.data->>'jpOnly')::boolean and (p.data->>'date')::date <= t.d - interval '12 months'
        when 'cardraw'    then true
        else false end),
  shown as (
    select e.* from elig e, t
    order by md5(t.d::text || p_spot || e.id)
    limit case when p_spot = 'cardraw' then 5 else 3 end)
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', id, 'name', data->>'name', 'date', data->>'date', 'kind', data->>'kindName',
      'cards', (data->>'cards')::int, 'box', (data->>'box')::int, 'list', (data->>'price')::int,
      'price', public.game_price(p_spot, id, (data->>'price')::int),
      'boxes', p_spot <> 'vending') order by dt desc, id), '[]'::jsonb)
  from shown
$$;
