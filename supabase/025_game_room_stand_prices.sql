-- 025: 거치대 prices (2026-12-23). Run after 024.
-- 계단식 대형 and 세로형 대형 swap: 계단식 대형 45,000 · 세로형 대형 60,000 (G), the same as in room3d.js CATALOG. The rest as in 024.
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
    when p_type = 'stand_tall' then 60000
    when p_type = 'stand_step6' then 45000
    when p_type = 'stand_double' then 80000
    else null end)::bigint;
$$;

revoke execute on function public.game_room_item_price(text) from public, anon, authenticated;
commit;
