-- The games that were given up before their end, kept in the history of their players with the scores of the moment they stopped.
--
-- Until now such a game left nothing: the last player who leaves a game in progress deletes its table, and the nightly clean-up deletes the tables that everybody walked away from. `abandon_game` writes the game down first, in the same transaction as the delete:
-- one row of `game_results` with `end_reason = 'abandoned'` and one of `game_participants` for each seat, with no place, the outcome `abandoned` and the score the player had (null for a game whose scores are secret until its end).
-- It is a line of the history and nothing else: it is rated `none`, so it counts for no rank, and it is in no total and gives no experience (`after_game_result`, below), so that a win rate stays the share of the games that were finished.
-- Its seats go after a year with the ones of the other unranked games (`fold_old_results`, 0008) and lose their name and picture with the account (`erase_member_from_results`, 0006).

-- What follows a recorded game, as in 0008, for a game that was played to its end only
create or replace function public.after_game_result(p_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.game_results r where r.id = p_id and r.end_reason = 'abandoned') then
    return;
  end if;
  perform public.rate_game(p_id);
  perform public.count_game(p_id);
end;
$$;

-- Ends a game that nobody will finish: writes it down (`p_result`, as `record_game_result` takes it) and deletes its table, or does nothing and answers false when the table is gone, is not in play, or was written since it was read (`p_version`): a move made in
-- between keeps its table. The game ended at the last write of its table. Nothing is written for a game that nobody played a move of, nor for one with no member at the table, whose history nobody could read: the table goes all the same.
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
  where g.game = p_game and g.code = p_code and g.version = p_version and g.status = 'playing'
  for update;
  if not found then
    return false;
  end if;

  if coalesce(v_table.actions, '{}'::jsonb) <> '{}'::jsonb
    and exists (select 1 from jsonb_to_recordset(p_result -> 'participants') as x (player text) where coalesce(v_table.member_ids, '{}'::jsonb) ? x.player)
  then
    perform public.record_game_result(p_game, p_code, v_table.created_at, v_table.updated_at, p_result);
  end if;

  delete from public.games g where g.game = p_game and g.code = p_code;
  return true;
end;
$$;

-- Server only (service role), like the rest of the recorder
revoke all on function public.after_game_result(uuid) from public, anon, authenticated;
revoke all on function public.abandon_game(text, text, integer, jsonb) from public, anon, authenticated;
grant execute on function public.after_game_result(uuid) to service_role;
grant execute on function public.abandon_game(text, text, integer, jsonb) to service_role;
