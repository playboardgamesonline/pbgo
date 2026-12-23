-- A profile that is private: the member's choice (`pbgo_private_profile`, a key of their account, like `pbgo_hide_history`) that only their friends see what their page says. The others see who they are (nickname, tag, picture, level) and nothing else, which is for the server
-- to do (`profilePage` of the hub): the database only keeps the choice beside the profile, where the page of another visitor can read it. Off until the member switches it on.
--
-- It follows the account as the picture and `hide_history` do (0015): `profile_follow_user` copies it each time the account changes, and a profile that is made, by whichever way (the trigger on a new account, the healing of a missing one), starts with what the account says
-- (`profile_private_on_insert`), so that a private member is never public because their profile was made again. `profile_by_handle` answers with the column (a function's result cannot change in place: it is dropped and made again, then its privileges are given again).
-- A server that has not caught up with this migration ignores the column. Every statement can run again.

alter table public.profiles add column if not exists private_profile boolean not null default false;

-- What an account says of it: `true` as a boolean, and nothing else
create or replace function public.profile_private_of(p_meta jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(p_meta -> 'pbgo_private_profile' = 'true'::jsonb, false)
$$;

create or replace function public.profile_private_on_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.private_profile := coalesce((select public.profile_private_of(u.raw_user_meta_data) from auth.users u where u.id = new.user_id), false);
  return new;
end;
$$;

drop trigger if exists profile_private_on_insert on public.profiles;
create trigger profile_private_on_insert before insert on public.profiles for each row execute function public.profile_private_on_insert();

-- As in 0015, with the choice that the profile is private
create or replace function public.profile_follow_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_avatar text := public.profile_picture_of(new.raw_user_meta_data);
  v_hide boolean := coalesce(new.raw_user_meta_data -> 'pbgo_hide_history' = 'true'::jsonb, false);
  v_private boolean := public.profile_private_of(new.raw_user_meta_data);
begin
  if coalesce(new.is_anonymous, false) or new.raw_user_meta_data is not distinct from old.raw_user_meta_data then
    return new;
  end if;
  begin
    perform public.make_profile(new.id, public.profile_nickname_of(new.raw_user_meta_data, new.email::text), v_avatar, v_hide, new.created_at);
    update public.profiles p set avatar_url = v_avatar, hide_history = v_hide, private_profile = v_private
    where p.user_id = new.id and (p.avatar_url is distinct from v_avatar or p.hide_history is distinct from v_hide or p.private_profile is distinct from v_private);
  exception when others then
    raise warning 'the profile of account % could not be kept up to date: %', new.id, sqlerrm;
  end;
  return new;
end;
$$;

-- The members who made the choice before this migration was applied
update public.profiles p set private_profile = true
from auth.users u
where u.id = p.user_id and public.profile_private_of(u.raw_user_meta_data) and not p.private_profile;

-- The lookup of the page, as in 0028 with the column: only an account that signed in has a page, and a closed account has none
drop function if exists public.profile_by_handle(text, integer);
create function public.profile_by_handle(p_nickname text, p_tag integer)
returns table (user_id uuid, nickname text, tag integer, avatar_url text, hide_history boolean, created_at timestamptz, pronouns text, country text, favorite_games text[], bio text, city_name text, city_country text, languages text[], private_profile boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select p.user_id, p.nickname, p.tag::integer, p.avatar_url, p.hide_history, p.created_at, p.pronouns, p.country, p.favorite_games, p.bio, p.city_name, p.city_country, p.languages, p.private_profile
  from public.profiles p
  where lower(p.nickname) = lower(p_nickname) and p.tag = p_tag
    and exists (select 1 from auth.users u where u.id = p.user_id and u.last_sign_in_at is not null)
    and not exists (select 1 from public.account_deletions d where d.user_id = p.user_id)
$$;

revoke all on function public.profile_by_handle(text, integer) from public, anon, authenticated;
revoke all on function public.profile_private_of(jsonb) from public, anon, authenticated;
revoke all on function public.profile_private_on_insert() from public, anon, authenticated;
grant execute on function public.profile_by_handle(text, integer) to service_role;
