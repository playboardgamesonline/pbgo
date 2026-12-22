-- The favourite games of a member: the ones they starred, on the card of a game or on its page, as many as they like. They are the member's alone, and another thing than the five games a profile shows (`profiles.favorite_games`), which the
-- member picks one by one in the Edit profile window: the starred games are only suggested to them there. One row per member and game, deleted with the account. Server only, like the other tables of the hub: row level security is on without policy.
create table if not exists public.starred_games (
  user_id uuid not null references auth.users (id) on delete cascade,
  game text not null check (game ~ '^[a-z0-9][a-z0-9-]{0,62}$'),
  starred_at timestamptz not null default now(),
  primary key (user_id, game)
);

alter table public.starred_games enable row level security;

revoke all on table public.starred_games from anon, authenticated;
grant select, insert, delete on table public.starred_games to service_role;

-- Until now the star of a card changed the games of the profile: what a member had there is starred to begin with, so that no star goes out
insert into public.starred_games (user_id, game)
select p.user_id, picked.game
from public.profiles p
cross join lateral unnest(p.favorite_games) as picked (game)
on conflict do nothing;
