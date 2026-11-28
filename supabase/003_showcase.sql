-- My page showcase: up to five owned cards an account puts on show, kept on the profile.
-- Each item is what the page draws: { game, set, code, name, image, cat }.
-- Run once in the Supabase SQL Editor after 002_nickname_cooldown.sql. Safe to run again.

alter table public.profiles add column if not exists showcase jsonb not null default '[]'::jsonb;

alter table public.profiles drop constraint if exists showcase_shape;
alter table public.profiles add constraint showcase_shape
  check (jsonb_typeof(showcase) = 'array' and jsonb_array_length(showcase) <= 5);

-- the nickname and the showcase are the only things an account changes on its profile
revoke update on public.profiles from authenticated;
grant update (nickname, showcase) on public.profiles to authenticated;
