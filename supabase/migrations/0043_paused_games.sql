-- Games that are paused and taken up again later.
--
-- A game in play can be `paused`: by one of its players, or by the server when everybody has gone (`core/server/pause.ts`). Its table keeps the state of the game and its seats, no move is taken, no clock runs, and it holds nobody: `busy_seats` and
-- `member_tables` (0013) read the tables that are `starting` or `playing`, so its players are free to play something else meanwhile. Its players are told of it when they come back and take it up again, or give it up, which writes it down like
-- any other game that was given up (0040). A game that nobody takes up again is written down by the nightly clean-up, `TABLE_RETENTION_DAYS` after its table was last written.
--
-- `paused_at`: when the play stopped, null outside a pause. `paused_by`: the seat that paused it, null when the server did because nobody was there any more.

alter table public.games drop constraint if exists games_status_check;
alter table public.games add constraint games_status_check check (status in ('lobby', 'starting', 'playing', 'paused', 'over'));

alter table public.games add column if not exists paused_at timestamptz;
alter table public.games add column if not exists paused_by text;

-- A game that is taken up again: the time it was paused is no part of how long it lasted, so its start moves by as much, and the pause is over
create or replace function public.end_game_pause()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.started_at is not null and old.paused_at is not null then
    new.started_at := new.started_at + greatest(now() - old.paused_at, interval '0');
  end if;
  new.paused_at := null;
  new.paused_by := null;
  return new;
end;
$$;

drop trigger if exists games_end_pause on public.games;
create trigger games_end_pause
  before update of status on public.games
  for each row
  when (old.status = 'paused' and new.status <> 'paused')
  execute function public.end_game_pause();

-- Ends a game that nobody will finish, as in 0040, for a game that is paused as well: that one ended when its play stopped, not at the last write of its table
create or replace function public.abandon_game(p_game text, p_code text, p_version integer, p_result jsonb)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_table public.games%rowtype;
begin
  select * into v_table
  from public.games g
  where g.game = p_game and g.code = p_code and g.version = p_version and g.status in ('playing', 'paused')
  for update;
  if not found then
    return false;
  end if;

  if coalesce(v_table.actions, '{}'::jsonb) <> '{}'::jsonb
    and exists (select 1 from jsonb_to_recordset(p_result -> 'participants') as x (player text) where coalesce(v_table.member_ids, '{}'::jsonb) ? x.player)
  then
    perform public.record_game_result(p_game, p_code, v_table.created_at, coalesce(v_table.paused_at, v_table.updated_at), p_result);
  end if;

  delete from public.games g where g.game = p_game and g.code = p_code;
  return true;
end;
$$;

-- The games that are not finished and that wait for the account: in play or paused, whatever the time since their last write, the last one played first. A seat that left is not at the table. `seat` is the seat the account holds there, and `seen` when each
-- player was last seen at the table (who is there now). The server only: it reads the account of each seat.
create or replace function public.member_open_games(p_user uuid)
returns table (game text, code text, status text, version integer, players jsonb, seen jsonb, ranked boolean, paused_at timestamptz, updated_at timestamptz, seat text)
language sql
stable
security definer
set search_path = ''
as $$
  select g.game, g.code, g.status, g.version, g.players, g.seen, g.ranked, g.paused_at, g.updated_at, mine.seat
  from public.games g
  cross join lateral (
    select p ->> 'id' as seat
    from jsonb_each_text(g.member_ids) m
    join lateral jsonb_array_elements(g.players) p on p ->> 'id' = m.key
    where m.value = p_user::text and not (p @> '{"left": true}'::jsonb)
    limit 1
  ) mine
  where g.status in ('playing', 'paused')
  order by coalesce(g.paused_at, g.updated_at) desc
  limit 20;
$$;

-- Server only (service role), like the tables themselves
revoke all on function public.end_game_pause() from public, anon, authenticated;
revoke all on function public.abandon_game(text, text, integer, jsonb) from public, anon, authenticated;
revoke all on function public.member_open_games(uuid) from public, anon, authenticated;
grant execute on function public.abandon_game(text, text, integer, jsonb) to service_role;
grant execute on function public.member_open_games(uuid) to service_role;
