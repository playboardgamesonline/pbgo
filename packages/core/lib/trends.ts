import { playerKey } from "./game-compare"

/**
 * What is played the most lately, worked out from the games that ended: the trend that orders the live games of the hub (docs/catalog.md, "The trend"). Pure, so that it is tested without a database.
 */

const DAY = 24 * 3600_000

/** The games that ended longer ago than this are not in the trend. */
export const TREND_DAYS = 30

/** After this many days a game that ended counts half as much: a week ago is worth half of today, two weeks ago a quarter. */
export const TREND_HALF_LIFE_DAYS = 7

/** A game that was played to its end: which one, when it ended and how many sat at it. */
export type PlayedGame = { game: string; finishedAt: string; players: number }

/** How much each game is played now: the players of each game that ended in the last `TREND_DAYS`, the recent ones weighing more (`TREND_HALF_LIFE_DAYS`). A game nobody finished lately is not in it. */
export function trendScores(played: readonly PlayedGame[], now: Date): Record<string, number> {
  const scores: Record<string, number> = {}
  for (const { game, finishedAt, players } of played) {
    const days = Math.max(0, (now.getTime() - Date.parse(finishedAt)) / DAY)
    if (!(days <= TREND_DAYS)) continue
    scores[game] = (scores[game] ?? 0) + players * 0.5 ** (days / TREND_HALF_LIFE_DAYS)
  }
  return scores
}

/** A game that was played to its end, and who sat at it. */
export type SeatedGame = { game: string; finishedAt: string; seats: readonly { userId: string | null; name: string | null }[] }

/** How many different people finished each game in the last `TREND_DAYS`: what the Top 10 of `/games` tells. A person is told apart as in the counts of a game's page (`playerKey`): a member by their account, a guest by their nickname. A game nobody finished lately is not in it. */
export function recentPlayers(played: readonly SeatedGame[], now: Date): Record<string, number> {
  const people = new Map<string, Set<string>>()
  for (const { game, finishedAt, seats } of played) {
    const days = (now.getTime() - Date.parse(finishedAt)) / DAY
    if (!(days <= TREND_DAYS)) continue
    for (const seat of seats) {
      const who = playerKey(seat.userId, seat.name)
      if (who) people.set(game, (people.get(game) ?? new Set()).add(who))
    }
  }
  return Object.fromEntries([...people].map(([game, who]) => [game, who.size]))
}
