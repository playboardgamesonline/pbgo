-- The games a member asked to be told about by e-mail when they go live: the "Notify me when it's live" button of a game to come, on its page, and the Notifications section of the settings, which lists them and takes one off.
-- A request of the member, for one game, never a newsletter: the row keeps what they agreed to and when (the source, the words of the button), so that the consent can be shown, and the day it was sent, so that nobody gets the e-mail
-- twice. Taking it off keeps the row with `withdrawn_at` (the proof of the consent and of its withdrawal), and a new request clears it. Shaped like the marketing consents of the newsletter (date, source, text, withdrawal) so that both can be
-- read the same way. One row per member and game, deleted with the account. Server only, like the tables of the games: row level security is on without policy.
create table if not exists public.game_alerts (
  user_id uuid not null references auth.users (id) on delete cascade,
  game text not null check (game ~ '^[a-z0-9][a-z0-9-]{0,62}$'),
  consented_at timestamptz not null default now(),
  source text not null check (source in ('game-page', 'settings')),
  consent_text text not null check (char_length(consent_text) between 1 and 300),
  withdrawn_at timestamptz,
  notified_at timestamptz,
  primary key (user_id, game)
);

-- The e-mail of a launch reads the requests of one game that wait
create index if not exists game_alerts_waiting on public.game_alerts (game) where withdrawn_at is null and notified_at is null;

alter table public.game_alerts enable row level security;

revoke all on table public.game_alerts from anon, authenticated;
grant select, insert, update, delete on table public.game_alerts to service_role;
