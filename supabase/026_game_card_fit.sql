-- 026: 슬리브와 탑로더 (2026-12-24). Run after 025.
-- Every copy of a card remembers what it wears: nothing, a sleeve, or a toploader (always over a sleeve). Free, on and
-- off, as often as one likes (owner 2026-12-24).
-- * game_card_fit(p_ids, p_fit): p_fit 'sleeve' | 'loader' | null (bare). All of them or none.
-- Safe to run again, also over an earlier version of this file.

begin;

alter table public.game_cards add column if not exists fit text;
alter table public.game_cards drop constraint if exists game_cards_fit_check;
alter table public.game_cards add constraint game_cards_fit_check check (fit in ('sleeve', 'loader'));

create or replace function public.game_card_fit(p_ids uuid[], p_fit text) returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare uid uuid := auth.uid(); ids uuid[]; mine int;
begin
  if uid is null then raise exception 'GAME_LOGIN_REQUIRED'; end if;
  if p_fit is not null and p_fit not in ('sleeve', 'loader') then raise exception 'GAME_FIT_BAD'; end if;
  select array_agg(distinct x) into ids from unnest(p_ids) x where x is not null;
  if coalesce(cardinality(ids), 0) = 0 or cardinality(ids) > 1000 then raise exception 'GAME_FIT_BAD'; end if;
  perform 1 from public.game_cards c where c.user_id = uid and c.id = any (ids) order by c.id for update;
  select count(*) into mine from public.game_cards c where c.user_id = uid and c.id = any (ids);
  if mine <> cardinality(ids) then raise exception 'GAME_ROOM_NO_CARD'; end if;
  update public.game_cards c set fit = p_fit where c.user_id = uid and c.id = any (ids) and c.fit is distinct from p_fit;
  return jsonb_build_object('fit', p_fit, 'count', mine);
end $$;

revoke execute on function public.game_card_fit(uuid[], text) from public, anon, authenticated;
grant execute on function public.game_card_fit(uuid[], text) to authenticated;
commit;
