import { isOver } from "./machine"
import { results } from "./results"
import { scoreOf, totalsOf } from "./scoring"
import { CATEGORIES, type PlayerView, type State } from "./types"

/** What a player may see: everything. The dice and every sheet are public in Yam's */
export function playerView(state: State, playerId: string | null): PlayerView {
  const active = state.players[state.activePlayer]
  return {
    phase: state.phase,
    options: state.options,
    round: state.round,
    meId: state.players.some((player) => player.id === playerId) ? playerId : null,
    activePlayerId: isOver(state) ? null : (active?.id ?? null),
    dice: state.dice,
    rolls: state.rolls,
    thrown: state.thrown,
    potential: CATEGORIES.map((category, index) => (!isOver(state) && state.rolls > 0 && active?.scores[index] === null ? scoreOf(category, state.dice) : null)),
    players: state.players.map((player) => ({ id: player.id, scores: player.scores, extra: player.extra, ...totalsOf(player.scores, player.extra) })),
    timer: state.timer === null ? null : { seconds: state.timer.seconds },
    standings: state.players.map((player) => ({ playerId: player.id, score: totalsOf(player.scores, player.extra).total })),
    results: isOver(state) ? results(state) : null,
  }
}
