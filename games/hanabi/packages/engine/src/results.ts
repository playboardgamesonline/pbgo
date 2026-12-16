import { ratingOf } from "./catalogue"
import { endingOf, pointsOf, scoreOf } from "./machine"
import { colorsInPlay, playsAvalanche } from "./options"
import type { HanabiResults, State } from "./types"

/**
 * The end of a finished game, played together (`coop`, 2019 rulebook, pp. 1, 6): every player at rank 1 with the table's score as `total`. The table wins
 * unless the third red token went into the lid (the reading validated for p. 6): then nobody wins and the score is 0, with no rating and no line. A game won
 * has a line for each colour of the table, the points of its firework (its height; the black one a point off for each card it lacks) (`scoreLines`: the words of each line are `score.<colour>` in the game's Sanity), and the rating of
 * its score on the scale of pp. 6–7. Gives `null` while the game goes on.
 */
export function results(s: State): HanabiResults | null {
  const ending = endingOf(s)
  if (ending === null) return null
  const won = ending !== "mistakes"
  const score = scoreOf(s)
  return {
    players: s.seats.map((playerId) => ({
      playerId,
      total: score,
      rank: 1,
      detail: won ? colorsInPlay(s.options).map((color) => ({ key: color, points: pointsOf(s, color) })) : [],
    })),
    winners: won ? [...s.seats] : [],
    coop: won ? "won" : "lost",
    score,
    rating: won ? ratingOf(score, playsAvalanche(s.options)) : null,
    ending,
  }
}
