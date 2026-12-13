-- What the gamemaster's Usage page (`/gamemaster/usage`) reads of the Supabase project, to set it beside the limits of the free plan:
-- the size of the database, the bytes of Storage, and the members who signed in during the last 30 days (Auth's monthly active users).
-- Counts only, never a row. The service role alone may call it.
create or replace function public.gamemaster_usage()
returns table (database_bytes bigint, storage_bytes bigint, storage_objects bigint, monthly_active_users bigint, users bigint)
language sql
stable
security definer
set search_path = ''
as $$
  select
    pg_catalog.pg_database_size(pg_catalog.current_database()),
    (select coalesce(sum((o.metadata ->> 'size')::bigint), 0) from storage.objects o),
    (select count(*) from storage.objects),
    (select count(*) from auth.users u where u.last_sign_in_at > now() - interval '30 days'),
    (select count(*) from auth.users);
$$;

revoke all on function public.gamemaster_usage() from public, anon, authenticated;
grant execute on function public.gamemaster_usage() to service_role;
