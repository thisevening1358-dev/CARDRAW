-- Nickname changes: once every 30 days, enforced by the database (the page only explains it).
-- The nickname chosen at sign-up does not count, so the first change can happen right away.
-- Run once in the Supabase SQL Editor after schema.sql. Safe to run again.

alter table public.profiles add column if not exists nickname_changed_at timestamptz;

create or replace function public.limit_nickname_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.nickname is distinct from old.nickname then
    if old.nickname_changed_at is not null and old.nickname_changed_at > now() - interval '30 days' then
      raise exception 'nickname_cooldown' using hint = to_char(old.nickname_changed_at + interval '30 days', 'YYYY-MM-DD"T"HH24:MI:SSOF');
    end if;
    new.nickname_changed_at := now();
  else
    new.nickname_changed_at := old.nickname_changed_at;   -- only a real change moves the clock
  end if;
  return new;
end;
$$;

drop trigger if exists limit_nickname_change on public.profiles;
create trigger limit_nickname_change
  before update on public.profiles
  for each row execute function public.limit_nickname_change();
