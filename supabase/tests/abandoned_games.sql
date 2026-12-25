-- The games that were given up before their end (migration 0040): what `abandon_game` writes down, what it leaves out of the totals, the ratings and the experience, that the table goes with it, and the tables it does not touch.
--
-- Run it on `pbgo-preview` once the migrations are applied (the Supabase MCP's `execute_sql`, or the SQL editor). It is one `DO` block that ends with `RAISE EXCEPTION 'RESULT …'`: everything it writes is rolled back, and the
-- message is the answer. Every check prints `ok` or `FAIL` with what it saw; read the whole line. Never on production.

DO $do$
declare
  ua uuid := '00000000-0000-4000-8000-0000000000a1';
  ub uuid := '00000000-0000-4000-8000-0000000000b2';
  t0 timestamptz := '2026-11-08 09:00:00+00';
  t1 timestamptz := '2026-11-08 09:20:00+00';
  members jsonb;
  stopped jsonb;
  v_ok boolean;
  v_id uuid;
  n bigint;
  r text := '';
begin
  create function pg_temp.check_that(p_name text, p_ok boolean, p_saw text) returns text language sql as $f$
    select case when coalesce(p_ok, false) then 'ok ' || p_name || '; ' else 'FAIL ' || p_name || ' (saw ' || coalesce(p_saw, 'null') || '); ' end
  $f$;

  insert into auth.users (id) values (ua), (ub);
  members := jsonb_build_object('pa', ua::text, 'pb', ub::text);
  stopped := jsonb_build_object('rating_kind', 'none', 'end_reason', 'abandoned', 'engine_version', 'test',
    'participants', jsonb_build_array(
      jsonb_build_object('seat', 0, 'player', 'pa', 'name', 'Ann', 'rank', null, 'score', 142, 'outcome', 'abandoned'),
      jsonb_build_object('seat', 1, 'player', 'pb', 'name', 'Bob', 'rank', null, 'score', 118, 'outcome', 'abandoned'),
      jsonb_build_object('seat', 2, 'player', 'pg', 'name', 'Guest', 'rank', null, 'score', null, 'outcome', 'abandoned')));

  insert into public.games (game, code, host_id, status, version, member_ids, actions, ranked, started_at, created_at, updated_at) values
    ('zz-a', 'AB1AAA', 'pa', 'playing', 7, members, '{"pa": 3, "pb": 2}', true, '2026-11-08 09:10:00+00', t0, t1),
    ('zz-a', 'AB2AAA', 'pa', 'playing', 1, members, '{}', false, '2026-11-08 09:10:00+00', t0, t1),
    ('zz-a', 'AB3AAA', 'pa', 'playing', 4, '{}', '{"pa": 3}', false, '2026-11-08 09:10:00+00', t0 + interval '1 second', t1),
    ('zz-a', 'AB4AAA', 'pa', 'over', 9, members, '{"pa": 3}', false, null, t0 + interval '2 seconds', t1);

  -- 1. A table that was written since it was read is not touched
  v_ok := public.abandon_game('zz-a', 'AB1AAA', 6, stopped);
  select count(*) into n from public.game_results where game = 'zz-a';
  r := r || pg_temp.check_that('a table that moved on keeps its game', not v_ok and n = 0 and exists (select 1 from public.games where game = 'zz-a' and code = 'AB1AAA'), n::text);

  -- 2. The game is written down with the scores of the moment, and its table goes
  v_ok := public.abandon_game('zz-a', 'AB1AAA', 7, stopped);
  select id into v_id from public.game_results where game = 'zz-a' and end_reason = 'abandoned' and not ranked and rating_kind = 'none' and duration_s = 600 and finished_at = t1 and player_count = 3;
  r := r || pg_temp.check_that('the game is written down as given up, ten minutes long', v_ok and v_id is not null, v_ok::text);
  r := r || pg_temp.check_that('the table is gone', not exists (select 1 from public.games where game = 'zz-a' and code = 'AB1AAA'), null);
  r := r || pg_temp.check_that('each seat has its score and no place, the members their account',
    (select string_agg(coalesce(score::text, '-') || '/' || coalesce(rank::text, '-') || '/' || outcome || '/' || (user_id is not null)::text || '/' || counted_ranked::text, ',' order by seat) from public.game_participants where game_result_id = v_id)
      = '142/-/abandoned/true/false,118/-/abandoned/true/false,-/-/abandoned/false/false', null);

  -- 3. It is in the history and in nothing else
  select count(*) into n from public.player_history(ua, 'zz-a', 10) h where h.outcome = 'abandoned' and h.score = 142 and h.place is null;
  r := r || pg_temp.check_that('it is in the history of a player', n = 1, n::text);
  r := r || pg_temp.check_that('it is in no total, no rating and gives no experience',
    not exists (select 1 from public.player_stats where user_id in (ua, ub)) and not exists (select 1 from public.ratings where user_id in (ua, ub)) and (select coalesce(sum(xp), 0) from public.profiles where user_id in (ua, ub)) = 0, null);
  r := r || pg_temp.check_that('a second call finds no table', not public.abandon_game('zz-a', 'AB1AAA', 7, stopped), null);

  -- 4. A game nobody played a move of, and one with no member, leave nothing; a table that is over is not touched
  v_ok := public.abandon_game('zz-a', 'AB2AAA', 1, stopped) and public.abandon_game('zz-a', 'AB3AAA', 4, stopped);
  select count(*) into n from public.game_results where game = 'zz-a';
  r := r || pg_temp.check_that('a game with no move and one with no member are deleted and not written', v_ok and n = 1 and not exists (select 1 from public.games where game = 'zz-a' and code in ('AB2AAA', 'AB3AAA')), n::text);
  v_ok := public.abandon_game('zz-a', 'AB4AAA', 9, stopped);
  r := r || pg_temp.check_that('a table that is over is not touched', not v_ok and exists (select 1 from public.games where game = 'zz-a' and code = 'AB4AAA'), v_ok::text);

  -- 5. A game that is finished still counts
  perform public.record_game_result('zz-a', 'AB4AAA', t0 + interval '2 seconds', t1, stopped || '{"rating_kind": "elo", "end_reason": "finished"}'::jsonb);
  r := r || pg_temp.check_that('a finished game is counted', (select games_played from public.player_stats where user_id = ua and game = 'zz-a') = 1, null);

  -- 6. Who may call it
  r := r || pg_temp.check_that('only the service role ends a game',
    not has_function_privilege('anon', 'public.abandon_game(text,text,integer,jsonb)', 'execute') and not has_function_privilege('authenticated', 'public.abandon_game(text,text,integer,jsonb)', 'execute')
    and has_function_privilege('service_role', 'public.abandon_game(text,text,integer,jsonb)', 'execute'), null);

  raise exception 'RESULT %', r;
end
$do$;
