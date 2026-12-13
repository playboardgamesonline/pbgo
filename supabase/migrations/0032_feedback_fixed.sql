-- "Tell me when it's fixed" (docs/accounts.md, "The e-mails"): a player who reports a bug with their e-mail address may tick a box, and the gamemaster's "Mark fixed" then sends them one e-mail.
-- A new status, `fixed`, between `read` and `archived`; whether the player asked; when the e-mail left (never twice).

alter table public.feedback drop constraint if exists feedback_status_check;
alter table public.feedback add constraint feedback_status_check check (status in ('new', 'read', 'fixed', 'archived'));

alter table public.feedback add column if not exists notify_fixed boolean not null default false;
alter table public.feedback add column if not exists fixed_mail_at timestamptz;
