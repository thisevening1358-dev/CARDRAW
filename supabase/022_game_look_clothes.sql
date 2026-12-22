-- 022: the wardrobe's first clothes to buy (2026-12-22): top_01 to top_03, bottom_01 to bottom_05, shoes_01 to shoes_03,
-- 8,000 G each, bought once and kept. Only the price list grows; buying, saving and what everyone owns stay as 017 has them.
-- 017 carries the same list, so a fresh setup needs only 017. The ids and prices must match chibi-look.js.
-- Needs 017. Safe to run again.

begin;

create or replace function public.game_look_item_price(p_slot text, p_id text) returns bigint
language sql immutable set search_path = public as $$
  select (case p_slot
    when 'top'    then case when p_id = 'outfit_00' then 0 when p_id in ('top_01', 'top_02', 'top_03') then 8000 end
    when 'bottom' then case when p_id in ('bottom_01', 'bottom_02', 'bottom_03', 'bottom_04', 'bottom_05') then 8000 end
    when 'shoes'  then case when p_id = 'shoes_00' then 0 when p_id in ('shoes_01', 'shoes_02', 'shoes_03') then 8000 end
    when 'acc'    then case p_id when 'prop_heart' then 0 else null end
    else null end)::bigint;
$$;

revoke execute on function public.game_look_item_price(text, text) from public, anon, authenticated;
commit;
