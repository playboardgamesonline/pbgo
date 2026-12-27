-- The games that are paused and taken up again (migration 0043): that the time of a pause is no part of the game, that a paused game holds nobody, what `member_open_games` lists, and that a paused game that is given up ended when it stopped.
--
-- Run it on `pbgo-preview` once the migrations are applied (the Supabase MCP's `execute_sql`, or the SQL editor). It is one `DO` block that ends with `RAISE EXCEPTION 'RESULT …'`: everything it writes is rolled back, and the
-- message is the answer. Every check prints `ok` or `FAIL` with what it saw; read the whole line. Never on production.

DO $do$
declare
  ua uuid := '00000000-0000-4000-8000-0000000000a1';
  ub uuid := '00000000-0000-4000-8000-0000000000b2';
  members jsonb := jsonb_build_object('pa', '00000000-0000-4000-8000-0000000000a1', 'pb', '00000000-0000-4000-8000-0000000000b2');
  two jsonb := '[{"id": "pa", "nickname": "Ann"}, {"id": "pb", "nickname": "Bob"}]';
  gone jsonb := '[{"id": "pa", "nickname": "Ann", "left": true}, {"id": "pb", "nickname": "Bob"}]';
  stopped jsonb := '{"rating_kind": "none", "end_reason": "abandoned", "engine_version": "test", "participants": [{"seat": 0, "player": "pa", "name": "Ann", "rank": null, "score": 12, "outcome": "abandoned"}, {"seat": 1, "player": "pb", "name": "Bob", "rank": null, "score": 9, "outcome": "abandoned"}]}';
  t record;
  v_ok boolean;
  saw text;
  r text := '';
begin
  create function pg_temp.check_that(p_name text, p_ok boolean, p_saw text) returns text language sql as $f$
    select case when coalesce(p_ok, false) then 'ok ' || p_name || '; ' else 'FAIL ' || p_name || ' (saw ' || coalesce(p_saw, 'null') || '); ' end
  $f$;

  insert into auth.users (id) values (ua), (ub);
  insert into public.games (game, code, host_id, status, version, players, member_ids, actions, started_at, paused_at, paused_by, created_at, updated_at) values
    ('zz-p', 'PA1AAA', 'pa', 'paused', 5, two, members, '{"pa": 3}', now() - interval '3 hours', now() - interval '2 hours', 'pa', now() - interval '4 hours', now() - interval '2 hours'),
    ('zz-p', 'PA2AAA', 'pa', 'playing', 5, two, members, '{"pa": 3}', now() - interval '1 hour', null, null, now() - interval '1 hour', now() - interval '20 hours'),
    ('zz-p', 'PA3AAA', 'pa', 'paused', 5, gone, members, '{"pa": 3}', now() - interval '1 hour', now() - interval '3 days', null, now() - interval '3 days', now() - interval '3 days'),
    ('zz-p', 'PA4AAA', 'pa', 'over', 5, two, members, '{}', null, null, null, now(), now()),
    ('zz-p', 'PA5AAA', 'pa', 'lobby', 5, two, members, '{}', null, null, null, now(), now());

  -- 1. What waits for a player: in play or paused, whatever the time since, not the seat they left, the last played first
  select string_agg(code || '/' || status || '/' || seat, ',') into saw from public.member_open_games(ua);
  r := r || pg_temp.check_that('a member has the games they have not finished', saw = 'PA1AAA/paused/pa,PA2AAA/playing/pa', saw);
  select string_agg(code, ',') into saw from public.member_open_games(ub);
  r := r || pg_temp.check_that('the one who stayed still has the game that another left', saw = 'PA1AAA,PA2AAA,PA3AAA', saw);

  -- 2. A paused game holds nobody
  select string_agg(s, ',') into saw from public.busy_seats('zz-p', 'PA5AAA') s;
  r := r || pg_temp.check_that('a player of a paused game is not busy', saw is null, saw);

  -- 3. It goes on: its start moves by the two hours of the pause
  update public.games set status = 'playing', version = 6 where game = 'zz-p' and code = 'PA1AAA';
  select * into t from public.games where game = 'zz-p' and code = 'PA1AAA';
  r := r || pg_temp.check_that('the pause is over and is no part of the game', t.paused_at is null and t.paused_by is null and t.started_at = now() - interval '1 hour', t.started_at::text);
  update public.games set status = 'over' where game = 'zz-p' and code = 'PA2AAA';
  select * into t from public.games where game = 'zz-p' and code = 'PA2AAA';
  r := r || pg_temp.check_that('a game that was not paused keeps its start', t.started_at = now() - interval '1 hour', t.started_at::text);

  -- 4. Given up while it is paused: it ended when it stopped
  update public.games set status = 'paused', paused_at = now() - interval '30 minutes', updated_at = now() where game = 'zz-p' and code = 'PA1AAA';
  v_ok := public.abandon_game('zz-p', 'PA1AAA', 6, stopped);
  select string_agg(duration_s || '/' || end_reason || '/' || (finished_at = now() - interval '30 minutes')::text, ',') into saw from public.game_results where game = 'zz-p';
  r := r || pg_temp.check_that('it is written down at the time it stopped, half an hour long', v_ok and saw = '1800/abandoned/true', saw);
  r := r || pg_temp.check_that('its table is gone', not exists (select 1 from public.games where game = 'zz-p' and code = 'PA1AAA'), null);

  -- 5. Who may read it
  r := r || pg_temp.check_that('only the service role reads the games of a member',
    not has_function_privilege('anon', 'public.member_open_games(uuid)', 'execute') and not has_function_privilege('authenticated', 'public.member_open_games(uuid)', 'execute')
    and has_function_privilege('service_role', 'public.member_open_games(uuid)', 'execute'), null);

  raise exception 'RESULT %', r;
end
$do$;
