import { playerKey } from "./game-compare"
import { isTestTable } from "./gamemaster-stats"

/** How much a game has been played since it opened: the games played to their end and the different people who finished one. */
export type PlayCount = { games: number; players: number }

/** A game that was played to its end, and who sat at it. */
export type CountedGame = { game: string; seats: readonly { userId: string | null; name: string | null }[] }

/**
 * How much each game has been played, in all: what its page tells every visitor. Pure, so that it is tested without a database. A person is told apart as on the dashboard of the gamemaster (`playerKey`): a member by their account, a guest by their nickname.
 * The tables the owner tried alone (`isTestTable`) are left out, and so is a game nobody finished.
 */
export function playCounts(played: readonly CountedGame[], hidden: ReadonlySet<string>): Record<string, PlayCount> {
  const by = new Map<string, { games: number; people: Set<string> }>()
  for (const { game, seats } of played) {
    if (isTestTable(seats.map((seat) => seat.userId), hidden)) continue
    const count = by.get(game) ?? { games: 0, people: new Set<string>() }
    by.set(game, count)
    count.games++
    for (const seat of seats) {
      const who = playerKey(seat.userId, seat.name)
      if (who) count.people.add(who)
    }
  }
  return Object.fromEntries([...by].map(([game, { games, people }]) => [game, { games, players: people.size }]))
}
