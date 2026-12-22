-- 020: 가구 64종 for the showroom (2026-12-22). Run after 012, 014 and 016.
-- Eight kinds in eight styles, '<kind>_<style>' (room3d.js CATALOG, its SHOP list has the same prices). Bought with gold
-- one at a time in 배치모드 like the 가벽: game_room_item_buy (016, unchanged) adds one to game_rooms.owned, and
-- game_room_save (016, unchanged) accepts any type the room owns. Only the price list changes here.
-- Prices (G): 침대 60,000 · 의자 40,000 · 테이블 35,000 · 수납장 45,000 · 책장 45,000 · 조명 25,000 · 러그 20,000 · 소품 12,000.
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
    else null end)::bigint;
$$;

revoke execute on function public.game_room_item_price(text) from public, anon, authenticated;
commit;
