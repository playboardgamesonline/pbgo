-- Taking a move back: in a normal game, the player who has just moved has a few seconds to undo it, while nobody has moved since and only for a move that told nobody anything (the engine says which: `takeBack` of @pbgo/engine-kit).
-- The server keeps the state from before the last such move beside the table (`core/server/take-back.ts`), and puts it back when it is asked to.
--
-- One row a table at most, the last move's: the next move writes over it. `version` is the version of the table that the move produced (`games.version`), so that a row whose version is not the table's is worth nothing: somebody has moved, voted
-- or left since. `state` is the engine's, in full, hidden cards included: like `games.state` it never leaves the server, row level security being on without policy. Once the move is taken back `state` is null, `taken` is true and `version` is
-- that of the table with the move undone, which is how the others are told, and how the move that follows is known to be final (`offer_take_back`): a move is taken back once.
--
-- A row goes with its table (`on delete cascade`) and as soon as the game is not being played any more (the trigger below).

create table if not exists public.game_take_back (
  game text not null,
  code text not null,
  version integer not null check (version > 0),
  player text not null,
  state jsonb,
  taken boolean not null default false,
  made_at timestamptz not null default now(),
  primary key (game, code),
  foreign key (game, code) references public.games (game, code) on delete cascade
);

alter table public.game_take_back enable row level security;

revoke all on table public.game_take_back from anon, authenticated;
grant select, insert, update, delete on table public.game_take_back to service_role;

-- The move that made `p_version` may be taken back by `p_player`, to `p_state`. Answers false, and keeps nothing, for a table that counts for the ratings, for a table that is not at that version any more, and for the move that a player makes right
-- after taking one back.
create or replace function public.offer_take_back(p_game text, p_code text, p_version integer, p_player text, p_state jsonb)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.games g where g.game = p_game and g.code = p_code and g.version = p_version and g.status = 'playing' and not g.ranked) then
    return false;
  end if;
  if exists (select 1 from public.game_take_back t where t.game = p_game and t.code = p_code and t.taken and t.player = p_player and t.version = p_version - 1) then
    return false;
  end if;

  insert into public.game_take_back as t (game, code, version, player, state, taken, made_at)
  values (p_game, p_code, p_version, p_player, p_state, false, now())
  on conflict (game, code) do update
  set version = excluded.version, player = excluded.player, state = excluded.state, taken = false, made_at = excluded.made_at
  where t.version < excluded.version;
  return found;
end;
$$;

-- The move was taken back, which made `p_version`. The action it counted for the experience of its player (`games.actions`, migration 0026) is taken off, so that playing a move and taking it back earns nothing.
create or replace function public.mark_taken_back(p_game text, p_code text, p_version integer, p_player text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.game_take_back
  set version = p_version, state = null, taken = true, made_at = now()
  where game = p_game and code = p_code and player = p_player and not taken and version = p_version - 1;
  if not found then
    return;
  end if;

  update public.games
  set actions = jsonb_set(actions, array[p_player], to_jsonb(greatest(coalesce((actions ->> p_player)::integer, 0) - 1, 0)))
  where game = p_game and code = p_code;
end;
$$;

-- A game that is over, or a table that starts another one, has nothing to take back: the copy of the state goes at once, whichever way the game ended
create or replace function public.drop_take_back()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.game_take_back where game = new.game and code = new.code;
  return null;
end;
$$;

drop trigger if exists drop_take_back on public.games;
create trigger drop_take_back
  after update of status on public.games
  for each row
  when (new.status <> 'playing')
  execute function public.drop_take_back();

revoke all on function public.offer_take_back(text, text, integer, text, jsonb) from public, anon, authenticated;
revoke all on function public.mark_taken_back(text, text, integer, text) from public, anon, authenticated;
revoke all on function public.drop_take_back() from public, anon, authenticated;
grant execute on function public.offer_take_back(text, text, integer, text, jsonb) to service_role;
grant execute on function public.mark_taken_back(text, text, integer, text) to service_role;
