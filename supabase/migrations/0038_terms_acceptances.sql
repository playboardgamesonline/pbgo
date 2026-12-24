-- Which version of the Terms of Use a member accepted, and when (docs/accounts.md, "New terms"): the window of the hub asks a member whose account is older than the version in force (`TERMS_VERSION`, `packages/core/lib/terms.ts`). One row per
-- member and version, so that an earlier acceptance is never written over. An account made after a version came out accepted it at sign-up and has no row. Deleted with the account. Server only: row level security on, no policy.
create table if not exists public.terms_acceptances (
  user_id uuid not null references auth.users (id) on delete cascade,
  version text not null check (version ~ '^\d{4}-\d{2}-\d{2}$'),
  accepted_at timestamptz not null default now(),
  locale text not null check (char_length(locale) between 2 and 10),
  primary key (user_id, version)
);

alter table public.terms_acceptances enable row level security;

revoke all on table public.terms_acceptances from anon, authenticated;
grant select, insert, update, delete on table public.terms_acceptances to service_role;

-- The same window has a box of its own for the newsletter, never ticked for the member: a consent given there says so
alter table public.marketing_consents drop constraint if exists marketing_consents_source_check;
alter table public.marketing_consents add constraint marketing_consents_source_check check (source in ('signup', 'settings', 'terms'));
