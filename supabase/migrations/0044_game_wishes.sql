-- What visitors look for and the platform does not have (the search of the hub, under which BoardGameGeek's games are listed). Two tables that the gamemaster's Searches page reads:
-- * `game_wishes`: the games of BoardGameGeek that somebody would like to play here ("I'm interested"), one row per person and game, a press again takes it away. A member is their account; a guest is the hash of a random key that their device
--   makes at their first press, which says nothing of who they are. The name and the figures are BoardGameGeek's, read by the server when the press comes, never what a browser says.
-- * `search_terms`: the words typed in the search, counted by day, with what they found. It names nobody: no account, no device, no address and no time of day.
-- Both go after 12 months (the nightly clean-up, `core/lib/retention.ts`). Server only, like the tables of the games: row level security is on without policy.
create table if not exists public.game_wishes (
  bgg_id integer not null check (bgg_id > 0),
  voter text not null check (voter ~ '^(member:[0-9a-f-]{36}|guest:[0-9a-f]{64})$'),
  user_id uuid references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 200),
  year integer,
  created_at timestamptz not null default now(),
  primary key (bgg_id, voter),
  check ((user_id is not null) = (voter like 'member:%'))
);

create index if not exists game_wishes_created_at on public.game_wishes (created_at);
create index if not exists game_wishes_user_id on public.game_wishes (user_id) where user_id is not null;

create table if not exists public.search_terms (
  day date not null default ((now() at time zone 'utc')::date),
  term text not null check (char_length(term) between 2 and 60),
  found text not null check (found in ('live', 'soon', 'elsewhere', 'nothing')),
  searches integer not null default 1 check (searches > 0),
  primary key (day, term)
);

alter table public.game_wishes enable row level security;
alter table public.search_terms enable row level security;

revoke all on table public.game_wishes, public.search_terms from anon, authenticated;
grant select, insert, update, delete on table public.game_wishes, public.search_terms to service_role;

-- One more search of a term today. What it found is the last answer: a game can go live during the day.
create or replace function public.count_search(p_term text, p_found text) returns void language sql security invoker set search_path = '' as $$
  insert into public.search_terms (term, found) values (p_term, p_found)
  on conflict (day, term) do update set searches = public.search_terms.searches + 1, found = excluded.found;
$$;

revoke all on function public.count_search(text, text) from public, anon, authenticated;
grant execute on function public.count_search(text, text) to service_role;
