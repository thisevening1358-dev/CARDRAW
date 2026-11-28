-- CARDRAW accounts: nickname, ID and password only. No email or other personal data is collected.
-- Supabase Auth keeps the (hashed) passwords; the site maps an ID to an internal placeholder address
-- (<id>@users.cardraw.local) that is never mailed ("Confirm email" is off).
-- Run once in the Supabase SQL Editor. Safe to run again.

-- 1) Profiles: one row per account, created by the trigger below from the sign-up metadata
create table if not exists public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  username   text not null unique check (username ~ '^[a-z0-9_]{4,16}$'),
  nickname   text not null check (char_length(nickname) between 1 and 12),
  created_at timestamptz not null default now()
);

-- 2) Cards an account keeps: 'wish' (wishlist) now, 'own' (owned) for the collection later
create table if not exists public.user_cards (
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind       text not null check (kind in ('wish', 'own')),
  game       text not null,
  set_id     text not null default '',
  code       text not null,
  data       jsonb not null default '{}'::jsonb,   -- what the pages show: name, image, pack, grade...
  created_at timestamptz not null default now(),
  primary key (user_id, kind, game, set_id, code)
);

-- 3) Row level security: everyone reads and writes only their own rows
alter table public.profiles   enable row level security;
alter table public.user_cards enable row level security;

drop policy if exists "own profile: read"   on public.profiles;
drop policy if exists "own profile: update" on public.profiles;
create policy "own profile: read"   on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "own profile: update" on public.profiles for update to authenticated using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

drop policy if exists "own cards: read"   on public.user_cards;
drop policy if exists "own cards: add"    on public.user_cards;
drop policy if exists "own cards: change" on public.user_cards;
drop policy if exists "own cards: remove" on public.user_cards;
create policy "own cards: read"   on public.user_cards for select to authenticated using ((select auth.uid()) = user_id);
create policy "own cards: add"    on public.user_cards for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "own cards: change" on public.user_cards for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "own cards: remove" on public.user_cards for delete to authenticated using ((select auth.uid()) = user_id);

-- 4) API access: new tables are not exposed automatically on this project, so grant exactly what the site needs.
--    Signed-out visitors (anon) get nothing; the username can only be set at sign-up.
revoke all on public.profiles, public.user_cards from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (nickname) on public.profiles to authenticated;
grant select, insert, update, delete on public.user_cards to authenticated;

-- 5) Make the profile when an account is created (ID and nickname come from the sign-up form)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, username, nickname)
  values (new.id, new.raw_user_meta_data ->> 'username', new.raw_user_meta_data ->> 'nickname');
  return new;
end;
$$;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();
