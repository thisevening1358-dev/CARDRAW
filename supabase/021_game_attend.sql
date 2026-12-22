-- 출석 체크 (owner 2026-12-22): checked automatically the first time a player opens the showroom each KST day.
-- The streak counts consecutive days inside one calendar month: a missed day starts it again at 1, and so does the 1st
-- of every month (a streak running from the 15th to the 31st is at 1 again on the next 1st).
-- Bonus random packs: streak 5 gives 1, 15 gives 5, 30 gives 10 (in a month shorter than 30 days, its last day gives
-- the 10). Packs earned and not opened yet wait in att_packs and are opened one at a time with game_open_bonus.
-- Checking in also pays the daily 3,000 G when it hasn't been taken today (the old 출석 골드 button then reads taken).
-- Safe to run again.

begin;
alter table public.game_state add column if not exists att_day    date;
alter table public.game_state add column if not exists att_streak int not null default 0;
alter table public.game_state add column if not exists att_packs  int not null default 0;
alter table public.game_state drop constraint if exists game_state_att_packs_check;
alter table public.game_state add constraint game_state_att_packs_check check (att_packs >= 0);

-- the attendance card the popup draws: today's streak, the month's length and the packs still to open
create or replace function public.game_attend_info(st public.game_state, t date) returns jsonb
language sql stable set search_path = public as $$
  select jsonb_build_object(
    'today', t,
    'streak', case when st.att_day = t or (st.att_day = t - 1 and date_trunc('month', st.att_day) = date_trunc('month', t))
                   then st.att_streak else 0 end,
    'checked', st.att_day is not distinct from t,
    'monthDays', extract(day from date_trunc('month', t) + interval '1 month - 1 day')::int,
    'packsLeft', st.att_packs)
$$;
revoke execute on function public.game_attend_info(public.game_state, date) from public, anon, authenticated;

create or replace function public.game_attend() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := auth.uid(); t date := public.game_today(); st public.game_state;
  v_streak int; v_last int; v_bonus int := 0; v_paid boolean := false;
begin
  if uid is null then raise exception 'GAME_LOGIN_REQUIRED'; end if;
  perform public.game_status();
  select * into st from public.game_state where user_id = uid for update;
  if st.att_day = t then   -- already checked today (another tab, a reload): nothing new, no popup
    return public.game_attend_info(st, t) || jsonb_build_object('fresh', false, 'gold', false, 'bonus', 0,
      'status', public.game_status());
  end if;

  v_streak := case when st.att_day = t - 1 and date_trunc('month', st.att_day) = date_trunc('month', t)
                   then st.att_streak + 1 else 1 end;
  v_last := least(30, extract(day from date_trunc('month', t) + interval '1 month - 1 day')::int);
  v_bonus := case when v_streak = 5 then 1 when v_streak = 15 then 5 when v_streak = v_last then 10 else 0 end;
  v_paid := st.daily_day is distinct from t;

  update public.game_state s set
    att_day = t, att_streak = v_streak, att_packs = s.att_packs + v_bonus,
    gold = s.gold + case when v_paid then 3000 else 0 end,
    daily_day = t
  where s.user_id = uid
  returning * into st;

  return public.game_attend_info(st, t) || jsonb_build_object('fresh', true, 'gold', v_paid, 'bonus', v_bonus,
    'status', public.game_status());
end $$;

-- open one waiting bonus pack: the pack is picked here, at random among every released pack
create or replace function public.game_open_bonus() returns jsonb
language plpgsql volatile security definer set search_path = public as $$
declare
  uid uuid := auth.uid(); t date := public.game_today(); st public.game_state;
  pk record; v_packs jsonb; v_gods int;
begin
  if uid is null then raise exception 'GAME_LOGIN_REQUIRED'; end if;
  perform public.game_status();
  select * into st from public.game_state where user_id = uid for update;
  if st.att_packs < 1 then raise exception 'GAME_NO_BONUS_PACKS'; end if;

  select p.id, p.data->>'name' as name, p.data->>'date' as dt into pk
  from public.game_packs p where (p.data->>'date')::date <= t order by random() limit 1;
  if pk.id is null then raise exception 'GAME_UNKNOWN_PACK'; end if;

  select coalesce(jsonb_agg(s.x), '[]'::jsonb) into v_packs
  from (select x from jsonb_array_elements(public.game_open_box(pk.id)) x order by random() limit 1) s;
  select count(*) into v_gods from jsonb_array_elements(v_packs) x where (x->>'god')::boolean;

  update public.game_state s set att_packs = s.att_packs - 1 where s.user_id = uid returning * into st;
  insert into public.game_cards (user_id, set_id, n, source)
    select uid, pk.id, c2::int, 'attend' from jsonb_array_elements(v_packs) p2, jsonb_array_elements_text(p2->'cards') c2;
  insert into public.game_opens (user_id, day, spot, pack_id, unit, cost, god_packs)
    values (uid, t, 'attend', pk.id, 'pack', 0, v_gods);

  return jsonb_build_object('status', public.game_status(), 'pack', pk.id, 'name', pk.name, 'date', pk.dt,
    'packs', v_packs, 'count', 1, 'packsLeft', st.att_packs);
end $$;

revoke execute on function public.game_attend() from public, anon, authenticated;
grant execute on function public.game_attend() to authenticated;
revoke execute on function public.game_open_bonus() from public, anon, authenticated;
grant execute on function public.game_open_bonus() to authenticated;
commit;
