-- 023: 창문 11종 for the showroom (2026-12-23). Run after 020.
-- 'window_<style>' (room3d.js CATALOG, its SHOP list has the same price): bought and saved like the other furniture
-- (game_room_item_buy and game_room_save from 016, unchanged). Only the price list changes; the rest of it is as in 020.
-- Price (G): 창문 30,000.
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
    else null end)::bigint;
$$;

revoke execute on function public.game_room_item_price(text) from public, anon, authenticated;
commit;
