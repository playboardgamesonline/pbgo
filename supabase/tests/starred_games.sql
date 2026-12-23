-- The favourite games of a member (migration 0035): what the table accepts and refuses, that a game is starred once, that the stars and the games of a profile do not touch each other, who may read it, and that it goes with the account.
--
-- Run it on `pbgo-preview` once the migrations are applied (the Supabase MCP's `execute_sql`, or the SQL editor). It is one `DO` block that ends with `RAISE EXCEPTION 'RESULT …'`: everything it writes is rolled back with the block, and the message is the answer. Every check prints `ok` or `FAIL` with what it saw;
-- read the whole line. Never on production. It makes a fixture row in `auth.users` that the rollback takes back: it creates no account that stays.

DO $do$
declare
  ua uuid := '00000000-0000-4000-8000-0000000000f3';
  t0 timestamptz := '2026-11-01 10:00:00+00';
  r text := '';
  n integer;
begin
  create function pg_temp.check_that(p_name text, p_ok boolean, p_saw text) returns text language sql as $f$
    select case when coalesce(p_ok, false) then 'ok ' || p_name || '; ' else 'FAIL ' || p_name || ' (saw ' || coalesce(p_saw, 'null') || '); ' end
  $f$;
  -- Whether a statement is refused with this state (23514 a check, 23505 a key that is taken)
  create function pg_temp.refused_with(p_sql text, p_state text) returns boolean language plpgsql as $f$
  begin
    execute p_sql;
    return false;
  exception when others then
    return sqlstate = p_state;
  end
  $f$;

  insert into auth.users (id, email, raw_user_meta_data, created_at, last_sign_in_at) values (ua, 'star-a@example.test', '{"pbgo_nickname":"Lia"}', t0, t0);

  -- 1. As many as they like, each once
  insert into public.starred_games (user_id, game) select ua, 'game-' || i from generate_series(1, 12) as i;
  select count(*) into n from public.starred_games where user_id = ua;
  r := r || pg_temp.check_that('a member stars more than five games', n = 12, n::text);
  r := r || pg_temp.check_that('a game is starred once', pg_temp.refused_with(format('insert into public.starred_games (user_id, game) values (%L, ''game-1'')', ua), '23505'), null);
  r := r || pg_temp.check_that('a game is a slug', pg_temp.refused_with(format('insert into public.starred_games (user_id, game) values (%L, ''Not A Slug'')', ua), '23514'), null);

  -- 2. Apart from the profile
  r := r || pg_temp.check_that('a star puts nothing on the profile', (select favorite_games = '{}' from public.profiles where user_id = ua), null);
  perform public.set_profile(ua, '{"favorite_games":["skyjo"]}'::jsonb);
  r := r || pg_temp.check_that('a game of the profile stars nothing', not exists (select 1 from public.starred_games where user_id = ua and game = 'skyjo'), null);

  -- 3. The server only
  r := r || pg_temp.check_that('row level security is on', (select relrowsecurity from pg_class where oid = 'public.starred_games'::regclass), null);
  r := r || pg_temp.check_that('no browser reads it', not has_table_privilege('anon', 'public.starred_games', 'select') and not has_table_privilege('authenticated', 'public.starred_games', 'select'), null);
  r := r || pg_temp.check_that('the server writes it', has_table_privilege('service_role', 'public.starred_games', 'select, insert, delete'), null);

  -- 4. It goes with the account
  delete from auth.users where id = ua;
  select count(*) into n from public.starred_games where user_id = ua;
  r := r || pg_temp.check_that('the stars go with the account', n = 0, n::text);

  raise exception 'RESULT %', r;
end
$do$;
