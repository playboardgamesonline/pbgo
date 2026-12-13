-- The newsletter: whether a member agreed to receive it, the e-mails of news that Loops sends to its mailing list "Newsletter" (docs/accounts.md, "The newsletter"). An opt-in only: a member who never ticked the box at sign-up or turned the
-- switch on in the settings has no row and gets nothing. The row keeps the consent (when, where, the words agreed to) and the day it was taken back, from the settings or from the link at the foot of a newsletter (Loops tells us through its
-- webhook), so that the consent and its withdrawal can both be shown; a new consent clears the withdrawal. Shaped like `game_alerts` (migration 0030). One row per member, deleted with the account. Server only: row level security on, no policy.
create table if not exists public.marketing_consents (
  user_id uuid primary key references auth.users (id) on delete cascade,
  consented_at timestamptz not null default now(),
  source text not null check (source in ('signup', 'settings')),
  consent_text text not null check (char_length(consent_text) between 1 and 300),
  withdrawn_at timestamptz,
  withdrawn_from text check (withdrawn_from in ('settings', 'email', 'account'))
);

alter table public.marketing_consents enable row level security;

revoke all on table public.marketing_consents from anon, authenticated;
grant select, insert, update, delete on table public.marketing_consents to service_role;
