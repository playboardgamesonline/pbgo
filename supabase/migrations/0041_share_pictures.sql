-- The pictures of finished games that a player shares on a social network (docs/routing.md, "The page of a shared game"): a network shows a picture only when the page of the link has one, so the picture is kept for 30 days behind an
-- address nobody can guess. The row says when the picture came, so that the nightly clean-up finds it, and which table it is of, as a hash, so that a table keeps a few pictures at the most; it names nobody, the nicknames are in the picture
-- alone. The file is `<game>/<id>.jpg` in the private bucket `shares`, read by the server only. Server only: row level security on, no policy.
create table if not exists public.share_pictures (
  id uuid primary key default gen_random_uuid(),
  game text not null check (game ~ '^[a-z0-9-]+$'),
  table_ref text not null check (char_length(table_ref) = 32),
  created_at timestamptz not null default now()
);

create index if not exists share_pictures_created_at_idx on public.share_pictures (created_at);
create index if not exists share_pictures_table_ref_idx on public.share_pictures (table_ref);

alter table public.share_pictures enable row level security;

revoke all on table public.share_pictures from anon, authenticated;
grant select, insert, delete on table public.share_pictures to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('shares', 'shares', false, 2097152, array['image/jpeg'])
on conflict (id) do nothing;
