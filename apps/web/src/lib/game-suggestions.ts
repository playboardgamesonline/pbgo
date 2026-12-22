import "server-only"
import { suggestedGames, type Account } from "@pbgo/accounts"
import { DEMO_STARRED, isDemoAccount } from "@pbgo/accounts/demo"
import { readMemberRecentPlays, readMemberTotals } from "@pbgo/core/server/standings"
import { readStarredGames } from "@pbgo/core/server/starred-games"
import { memberGames } from "./member-games"

/** How far back "what they play lately" goes. */
const RECENT_DAYS = 30

/** What cannot be read is nothing to suggest: the window works without it, and the cause is in the log. */
const orNone = async <T>(read: Promise<T[]>): Promise<T[]> => {
  try {
    return await read
  } catch (error) {
    console.error("What to suggest for a member's profile could not be read", error)
    return []
  }
}

/** A game to suggest for the profile, and whether the member starred it. */
export type GameSuggestion = { slug: string; starred: boolean }

/** The games to suggest to a member who picks the ones their profile shows, the best first (`suggestedGames`): the ones they starred, then the ones they play, by how often lately and then in all. The demo account's are made up. */
export async function gameSuggestions(account: Account): Promise<GameSuggestion[]> {
  const since = new Date(Date.now() - RECENT_DAYS * 24 * 60 * 60_000).toISOString()
  const [starred, totals, recentPlays] = isDemoAccount(account)
    ? [DEMO_STARRED, (await memberGames(account, 0)).perGame, []]
    : await Promise.all([
        orNone(readStarredGames(account.id)),
        orNone(readMemberTotals(account.id).then((rows) => rows.map((row) => ({ slug: row.game, played: row.gamesPlayed })))),
        orNone(readMemberRecentPlays(account.id, since)),
      ])
  return suggestedGames({ starred, totals, recentPlays }).map((slug) => ({ slug, starred: starred.includes(slug) }))
}
