-- What visitors look for (migration 0044): one wish per person and game, what the tables refuse, that a search names nobody and is counted by day, who may read them, and that a member's wishes go with the account.
--
-- Run it on `pbgo-preview` once the migrations are applied (the Supabase MCP's `execute_sql`, or the SQL editor). It is one `DO` block that ends with `RAISE EXCEPTION 'RESULT …'`: everything it writes is rolled back with the block, and the message is the answer.
-- Every check prints `ok` or `FAIL` with what it saw; read the whole line. Never on production.

DO $do$
declare
  ua uuid := '00000000-0000-4000-8000-0000000000f4';
  guest text := 'guest:' || repeat('a', 64);
  r text := '';
  n integer;
begin
  create function pg_temp.check_that(p_name text, p_ok boolean, p_saw text) returns text language sql as $f$
    select case when coalesce(p_ok, false) then 'ok ' || p_name || '; ' else 'FAIL ' || p_name || ' (saw ' || coalesce(p_saw, 'null') || '); ' end
  $f$;
  create function pg_temp.refused_with(p_sql text, p_state text) returns boolean language plpgsql as $f$
  begin
    execute p_sql;
    return false;
  exception when others then
    return sqlstate = p_state;
  end
  $f$;

  insert into auth.users (id, email, raw_user_meta_data, created_at, last_sign_in_at) values (ua, 'wish-a@example.test', '{"pbgo_nickname":"Lia"}', now(), now());

  insert into public.game_wishes (bgg_id, voter, user_id, name) values (999001, 'member:' || ua, ua, 'A'), (999001, guest, null, 'A');
  r := r || pg_temp.check_that('a person wishes a game once', pg_temp.refused_with(format('insert into public.game_wishes (bgg_id, voter, name) values (999001, %L, ''A'')', guest), '23505'), null);
  r := r || pg_temp.check_that('a guest has no account', pg_temp.refused_with(format('insert into public.game_wishes (bgg_id, voter, user_id, name) values (999002, %L, %L, ''A'')', guest, ua), '23514'), null);
  r := r || pg_temp.check_that('a voter is a member or a hash', pg_temp.refused_with('insert into public.game_wishes (bgg_id, voter, name) values (999002, ''guest:me'', ''A'')', '23514'), null);

  perform public.count_search('zz test term', 'nothing');
  perform public.count_search('zz test term', 'elsewhere');
  select t.searches into n from public.search_terms t where t.term = 'zz test term' and t.found = 'elsewhere';
  r := r || pg_temp.check_that('a term is counted by day, with its last answer', n = 2, n::text);
  select count(*) into n from information_schema.columns where table_schema = 'public' and table_name = 'search_terms' and column_name not in ('day', 'term', 'found', 'searches');
  r := r || pg_temp.check_that('a search names nobody', n = 0, n::text);

  r := r || pg_temp.check_that('row level security is on', (select bool_and(relrowsecurity) from pg_class where oid in ('public.game_wishes'::regclass, 'public.search_terms'::regclass)), null);
  r := r || pg_temp.check_that('no browser reads them', not has_table_privilege('anon', 'public.game_wishes', 'select') and not has_table_privilege('authenticated', 'public.search_terms', 'select'), null);
  r := r || pg_temp.check_that('no browser counts a search', not has_function_privilege('anon', 'public.count_search(text, text)', 'execute') and not has_function_privilege('authenticated', 'public.count_search(text, text)', 'execute'), null);

  delete from auth.users where id = ua;
  select count(*) into n from public.game_wishes where bgg_id = 999001;
  r := r || pg_temp.check_that('a wish goes with the account, a guest''s stays', n = 1, n::text);

  raise exception 'RESULT %', r;
end
$do$;
