import { playerAt } from "@pbgo/engine-kit"
import { dealerOf, facesOf, isOver, isRoundOver, targetOfState } from "./machine"
import { movesOf } from "./moves"
import { results } from "./results"
import type { PlayerView, PublicPhase, State } from "./types"

function publicPhase(s: State): PublicPhase {
  if (isOver(s)) return { kind: "over" }
  if (isRoundOver(s)) return { kind: "between", dealer: playerAt(s.seats, dealerOf(s)), finishers: s.finishers.map((seat) => playerAt(s.seats, seat)), clock: !!s.break }
  return { kind: "turn", player: playerAt(s.seats, s.turn.seat), area: s.turn.area }
}

/**
 * What `viewer` sees of the game: everything but the hands of the others and the discard pile, face down. A hand is shown to its owner, faces with their way
 * up; to everybody else it is a number of cards. The sets on the table are shown whole, each card with both its values and its way up.
 *
 * A spectator, or a player who is not at the table, gets the same view with `me: null`.
 */
export function playerView(s: State, viewer: string | null): PlayerView {
  const seat = viewer === null ? -1 : s.seats.indexOf(viewer)
  const phase = publicPhase(s)
  return {
    options: { ...s.options },
    me: seat < 0 ? null : { id: s.seats[seat]!, hand: facesOf(s, s.hands[seat]!), moves: phase.kind === "turn" && s.turn.seat === seat ? movesOf(s, seat) : null },
    players: s.seats.map((id, at) => {
      const finished = s.finishers.indexOf(at)
      return { id, hand: s.hands[at]!.length, sets: s.areas[at]!.map((set) => facesOf(s, set)), won: s.won[at]!, finished: finished < 0 ? null : finished + 1 }
    }),
    standings: s.seats.map((playerId, at) => ({ playerId, score: s.won[at]! })),
    discard: s.discard.length,
    round: s.round,
    areas: s.seats.length === 2 ? 2 : 1,
    target: targetOfState(s),
    phase,
    results: results(s),
  }
}
