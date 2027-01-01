import "server-only"
import { perGame, statsOf, type Account } from "@pbgo/accounts"
import { isDemoAccount } from "@pbgo/accounts/demo"
import { expansionsOf, pictureRatio, pictureUrl } from "@pbgo/catalog"
import { getCatalog } from "@pbgo/catalog/server"
import { memberLocale } from "@/lib/i18n/member-locale"
import { careerOf } from "@pbgo/core/lib/career"
import { memberGamesOf, NO_GAMES, type MemberGames, type MemberRank } from "@pbgo/core/lib/member-games"
import { readMemberCareer, readMemberGames, readMemberTotals, type MemberCareer } from "@pbgo/core/server/standings"
import { DEMO_GAMES, demoTableSeats } from "./demo-data"

export type { MemberGames, MemberRank }

// What the pages of a signed-in member say of the games they played (their profile, their career, and the home's Your games). A member's come from the games that were recorded (PLT-13: `game_results`, `game_participants`, `player_stats`, `ratings`, read by
// `@pbgo/core/server/standings` and put together by `@pbgo/core/lib/member-games`); the development account (`@pbgo/accounts/demo`) has made-up ones, so that the pages can be seen whole where there is no database. A database that cannot be read, or
// that has not got the games yet, answers the same as a member who has played nothing, with the cause in the log: the pages draw their empty states.

/** How wide the image CDN is asked for a logo of the navigation: under 6rem, four times that for a dense screen. */
const LOGO_WIDTH = 384

// The development account rates four of the games it plays
const DEMO_RANKS: readonly MemberRank[] = [
  { slug: "skyjo", name: "Skyjo", rank: { tier: "Diamond", division: 1 }, progress: { points: 58, needed: 100 } },
  { slug: "courtisans", name: "Courtisans", rank: { tier: "Gold", division: 2 }, progress: { points: 36, needed: 100 } },
  { slug: "hanabi", name: "Hanabi", rank: { tier: "Silver", division: 3 }, progress: { points: 71, needed: 100 } },
  { slug: "love-letter", name: "Love Letter", rank: { tier: "Bronze", division: 1 }, progress: { points: 12, needed: 100 } },
]

const DEMO: MemberGames = { games: DEMO_GAMES, stats: statsOf(DEMO_GAMES), perGame: perGame(DEMO_GAMES), ranks: DEMO_RANKS }

/**
 * The games of this member, at most `limit` of them listed (`MEMBER_GAMES_MAX` of the reader is the most it answers): what the pages draw, the member's own and, by their account's id, the profile that another member opens. The games are named as the catalog
 * names them, by their slug where the catalog has no entry for it. `game` narrows the games that are listed to one game (the latest of that game); the figures, what they played of each game and their ranks stay those of every game.
 */
export async function memberGames(account: Pick<Account, "id">, limit: number, game?: string): Promise<MemberGames> {
  if (isDemoAccount(account)) return game === undefined ? DEMO : { ...DEMO, games: DEMO.games.filter((played) => played.slug === game).slice(0, limit) }
  try {
    const [rows, totals, catalog] = await Promise.all([readMemberGames(account.id, limit, game), readMemberTotals(account.id), memberLocale().then(getCatalog)])
    return memberGamesOf(
      rows,
      totals,
      (slug) => catalog.entries.find((entry) => entry.slug === slug)?.game.name ?? slug,
      // The expansions are the options that were switched on and that the game has an expansion of the same name for, as the page of a game says them
      (slug, options) => expansionsOf(catalog.expansions, slug).flatMap((expansion) => (options[expansion.slug] === true ? [expansion.name] : [])),
    )
  } catch (error) {
    console.error("The games of a member could not be read", error)
    return NO_GAMES
  }
}

/** The logo of each of these games that has one in the catalog, by slug, with its shape (width over height), sized for a row of the career's navigation. */
export async function gameLogos(slugs: readonly string[]): Promise<Record<string, { url: string; ratio: number | null }>> {
  const { entries } = await getCatalog()
  return Object.fromEntries(
    slugs.flatMap((slug) => {
      const game = entries.find((entry) => entry.slug === slug)?.game
      const logo = game ? pictureUrl(game, "logo", LOGO_WIDTH) : null
      return logo ? [[slug, { url: logo, ratio: pictureRatio(logo) }]] : []
    }),
  )
}

/**
 * What the career says beside the history: the activity of the last weeks, the average place, the longest run of wins and the people the member plays with (`readMemberCareer`), over every game or over one. The development account's is made of its made-up games, and a database that cannot
 * be read answers what a member who has played nothing has, with the cause in the log.
 */
export async function memberCareer(account: Pick<Account, "id">, game?: string): Promise<MemberCareer> {
  if (isDemoAccount(account)) {
    const { seats, others, people } = demoTableSeats(game)
    const career = careerOf(seats, others, { now: new Date(), partners: 5 })
    return { ...career, partners: career.partners.flatMap(({ userId, ...figures }) => (people.has(userId) ? [{ ...figures, ...people.get(userId)! }] : [])) }
  }
  try {
    return await readMemberCareer(account.id, game)
  } catch (error) {
    console.error("The career of a member could not be read", error)
    return { ...careerOf([], [], { now: new Date(), partners: 0 }), partners: [] }
  }
}
