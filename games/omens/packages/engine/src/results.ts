import type { Results } from "@pbgo/engine-kit"
import { isOver, winnersOf, winsOf } from "./machine"
import type { State } from "./types"

/** The lines of the score of each player on the end screen: the rounds they won for their team, the bouts they won, the cards they got rid of. */
export const SCORE_LINES = ["rounds", "bouts", "shed"] as const

/** The ranking of a finished game. A player's total is the rounds of their team, and the members of a team share its place; at six, two teams that lost with as many rounds share theirs. */
export function results(s: State): Results | null {
  if (!isOver(s)) return null
  const wins = winsOf(s)
  const total = (seat: number) => wins[s.teams[seat]!]!
  const players = s.seats
    .map((playerId, seat) => ({
      playerId,
      total: total(seat),
      rank: 1 + s.seats.filter((_, other) => total(other) > total(seat)).length,
      detail: [
        { key: "rounds", points: s.sheet.filter((row) => row.seat === seat).length },
        { key: "bouts", points: s.bouts[seat]! },
        { key: "shed", points: s.shed[seat]! },
      ],
    }))
    // Stable: the members of a team keep the order of the seats
    .sort((a, b) => a.rank - b.rank)
  return { players, winners: winnersOf(s) }
}
