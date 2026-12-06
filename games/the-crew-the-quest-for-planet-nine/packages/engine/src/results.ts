import type { Results, Standing } from "@pbgo/engine-kit"
import { isOver } from "./turns"
import type { State } from "./types"

/** The lines of the score on the end screen, in this order: their words are `score.<line>` in the game's Sanity. */
export const SCORE_LINES = ["attempts", "distress"] as const

/** The crew's score for the mission: the attempts it took, one more when the distress signal was sent (pp. 10, 13). Handing a task over at five players adds nothing (p. 19). */
export const scoreOf = (s: Pick<State, "attempt" | "distress">): number => s.attempt + (s.distress ? 1 : 0)

/** The score so far, the same for every seat, in seat order: the crew plays as one (p. 3). */
export const standingsOf = (s: State): Standing[] => s.seats.map((playerId) => ({ playerId, score: scoreOf(s) }))

/**
 * The end of a completed mission, played together (`coop`, p. 3): every player wins at rank 1, with the crew's score as `total` and its two lines, the attempts and the distress signal, which add up to it.
 * The game ends only when the mission is completed, so there is no lost game. Gives `null` while it goes on.
 */
export function results(s: State): Results | null {
  if (!isOver(s)) return null
  return {
    players: s.seats.map((playerId) => ({
      playerId,
      total: scoreOf(s),
      rank: 1,
      // The words of each line are `score.<key>` in the game's Sanity; `scoreLines` of the definition lists the keys
      detail: [
        { key: "attempts", points: s.attempt },
        { key: "distress", points: s.distress ? 1 : 0 },
      ],
    })),
    winners: [...s.seats],
    coop: "won",
  }
}
