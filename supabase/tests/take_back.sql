-- Taking a move back (migration 0036): what may be offered back, that it is offered once, what taking it back leaves, and the clean-up of the copy of the state when the game ends.
--
-- Run it on `pbgo-preview` once the migrations are applied (the Supabase MCP's `execute_sql`, or the SQL editor). It is one `DO` block that ends with `RAISE EXCEPTION 'RESULT …'`: everything it writes is rolled back, and the error's
-- message is the answer. Every check prints `ok` or `FAIL` with what it saw; read the whole line. Never on production.
-- (To try the migration itself without applying it: put the statements of the migration right after the `begin` below, in this same block, each function's body between `$f$`.)

DO $do$
declare
  t public.game_take_back;
  n integer;
  b boolean;
  r text := '';
begin
  insert into public.games (game, code, host_id, status, state, version, ranked, actions) values
    ('zz-test', 'BACK01', 'h', 'playing', '{"a":2}', 5, false, '{"p1":3}'),
    ('zz-test', 'RANK01', 'h', 'playing', '{"a":2}', 5, true, '{}');

  b := public.offer_take_back('zz-test', 'RANK01', 5, 'p1', '{"a":1}');
  r := r || case when not b then 'ok ' else 'FAIL ' end || 'a ranked table offers nothing; ';
  b := public.offer_take_back('zz-test', 'BACK01', 4, 'p1', '{"a":1}');
  r := r || case when not b then 'ok ' else 'FAIL ' end || 'a move that is not the last offers nothing; ';
  b := public.offer_take_back('zz-test', 'BACK01', 5, 'p1', '{"a":1}');
  r := r || case when b then 'ok ' else 'FAIL ' end || 'the last move of a normal table is offered; ';

  perform public.mark_taken_back('zz-test', 'BACK01', 6, 'p2');
  select * into t from public.game_take_back where code = 'BACK01';
  r := r || case when not t.taken and t.state = '{"a":1}' then 'ok ' else 'FAIL ' end || 'nobody takes back the move of another; ';
  perform public.mark_taken_back('zz-test', 'BACK01', 6, 'p1');
  select * into t from public.game_take_back where code = 'BACK01';
  r := r || case when t.taken and t.state is null and t.version = 6 then 'ok ' else 'FAIL ' end || 'taken back: the state is gone, version ' || t.version || '; ';
  select (actions ->> 'p1')::integer into n from public.games where code = 'BACK01';
  r := r || case when n = 2 then 'ok ' else 'FAIL ' end || 'the action no longer counts: ' || n || ' (expected 2); ';

  update public.games set version = 7 where code = 'BACK01';
  b := public.offer_take_back('zz-test', 'BACK01', 7, 'p1', '{"a":1}');
  r := r || case when not b then 'ok ' else 'FAIL ' end || 'the move after one taken back is final; ';
  update public.games set version = 8 where code = 'BACK01';
  b := public.offer_take_back('zz-test', 'BACK01', 8, 'p1', '{"a":3}');
  r := r || case when b then 'ok ' else 'FAIL ' end || 'the one after it is offered again; ';

  update public.games set status = 'over' where code = 'BACK01';
  select count(*) into n from public.game_take_back where code = 'BACK01';
  r := r || case when n = 0 then 'ok ' else 'FAIL ' end || 'a game that is over keeps nothing: ' || n || ' left; ';

  r := r || case when has_table_privilege('anon', 'public.game_take_back', 'select') or has_table_privilege('authenticated', 'public.game_take_back', 'select') then 'FAIL ' else 'ok ' end || 'the public roles cannot read it; ';
  r := r || case when has_function_privilege('anon', 'public.offer_take_back(text, text, integer, text, jsonb)', 'execute') then 'FAIL ' else 'ok ' end || 'nor call it; ';
  raise exception 'RESULT %', r;
end;
$do$;
