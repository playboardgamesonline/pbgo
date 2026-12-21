import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { isDemoAccount } from "@pbgo/accounts/demo"
import { getSessionState } from "@pbgo/accounts/server"
import { inLanguage, summaryOfArticle } from "@pbgo/catalog/articles"
import { getArticles, getCatalog } from "@pbgo/catalog/server"
import { NO_AGE_STATES } from "@pbgo/core/lib/age-rules"
import { playerRange } from "@pbgo/ui/tables"
import { HomeAside } from "@/components/home-aside"
import { HomePlay, type PlayGame } from "@/components/home-play"
import { ageStatesOf, lockedExpansions } from "@/lib/age-state"
import { lockUnplayed } from "@/lib/expansion-locks"
import { engineOptionKeys, getExpansions, getTournaments } from "@/lib/game-activity"
import { expansionOption } from "@/lib/game-activity-props"
import { gamePicture } from "@/lib/game-card-props"
import { gameThumb } from "@/lib/game-thumb"
import { getHubFigures } from "@/lib/hub-stats"
import { demoTables } from "@/lib/demo-data"
import { DEMO_ARTICLE, demoTournaments, HOME_TABLES, openTournaments, type AsideGame, type HomeTable } from "@/lib/home-aside"
import { memberGames } from "@/lib/member-games"
import { publicTableRows } from "@/lib/public-table-rows"
import { ShareHomeTables } from "@/components/home-open-tables"
import { HOME_TEXTS } from "@/lib/i18n/home"
import { hrefIn } from "@/lib/i18n/locales"
import { MemberLocale, memberLocale } from "@/lib/i18n/member-locale"

// The home of a signed-in member. The proxy sends a visitor who has a session from `/` to it, instead of leaving them on the public home (`apps/web/src/proxy.ts`), and a visitor
// who is not signed in who asks for `/home` is sent to `/`, and one who has signed in but not passed the second step of their account (PLT-129) to the sign-in, which asks for the code and brings them back here: the proxy
// sees a session at `/` and would send that visitor straight back. It is read per request, since the session decides who sees it, and it is never indexed.
// Its words are the member's language, the one of their settings (the owner's call, 2026-12-16: a member's pages have no `/<lang>` address)
export async function generateMetadata(): Promise<Metadata> {
  return { title: HOME_TEXTS[await memberLocale()].title, robots: { index: false, follow: false } }
}
export const dynamic = "force-dynamic"

/**
 * What a member opens the hub on: what to play now, in two spaces side by side. The larger, on the left, is the play zone, one central interface with no title and no surface (`HomePlay`: a switch of Normal, Ranked and Custom, the games as tiles with their settings, the row of players with the
 * member in the middle, and the button; the games that can be played, each with its cover, the member's rank in it, how many may play and its expansions, which the game's page offers the same way). The smaller, on the right, is `HomeAside`: what's new and the open tournaments, which stack under
 * the zone on a screen too narrow for two spaces. Nothing else is on it: the announcements, the tables, the member's games and ranks and the footer are not here, they are the pages of their own tabs, a game's page and the member's profile (docs/accounts.md, PLT-21). It has no title and no search bar:
 * the title and the figures are the public home's, but for the players online and the members, at the foot of the play zone while no search runs (`OnlineCount`).
 */
export default async function MemberHome() {
  const { account, secondStep } = await getSessionState()
  if (!account) redirect(secondStep ? `/login?next=${encodeURIComponent("/home")}` : "/")
  const [catalog, figures] = await Promise.all([getCatalog(), getHubFigures()])

  // The games the hub has, the ones that can be played now being those a search looks for and a table can be opened on
  const live = catalog.entries.filter((entry) => entry.live)
  // What each game asks of the member for their age (PLT-125): a game they are too young for is not offered, one that needs their date of birth asks for it when they use it, and an expansion for adults they cannot choose carries a lock
  const ages = await ageStatesOf(
    live.map((entry) => entry.slug),
    account,
  )
  const playable = live.filter((entry) => ages.get(entry.slug)?.game?.refusal !== "too-young")
  // The rank they have in each game they rated, which a card says in a ranked search; their games are the career page's, so none is listed here
  const member = await memberGames(account, 0)
  const rankOf = new Map(member.ranks.map((entry) => [entry.slug, entry.rank]))
  // What a search and a table of one's own offer is per game, and the catalog (read once, cached) has all of it: the number of players and the expansions of the platform's Sanity project, an expansion that the game's engine does not play
  // being locked, "Coming soon", as on the game's page
  const games: PlayGame[] = await Promise.all(
    playable.map(async (entry) => ({
      slug: entry.slug,
      name: entry.game.name,
      ...gamePicture(entry.game),
      rank: rankOf.get(entry.slug) ?? null,
      refusal: ages.get(entry.slug)?.game?.refusal ?? null,
      range: playerRange(entry.game.players?.min ?? null, entry.game.players?.max ?? null),
      expansions: lockUnplayed(lockedExpansions(await getExpansions(entry.slug), ages.get(entry.slug) ?? NO_AGE_STATES), await engineOptionKeys(entry.slug)).map((expansion) => expansionOption(expansion)),
    })),
  )

  // The right column: the latest article of the news (`getArticles`), the open tables (the public lobbies of every game, the newest first: `publicTableRows`) and the tournaments that are open. No tournament is recorded yet (`getTournaments` lists none), so a member's column says so; the demo account of development has some made up (and an article while there is none), to look at it with something in it
  const asideGames: AsideGame[] = playable.map((entry) => ({ slug: entry.slug, name: entry.game.name, ...gameThumb(entry.game) }))
  const demo = isDemoAccount(account)
  const locale = await memberLocale()
  const latest = (await getArticles())[0]
  const article = latest
    ? { id: latest.id, title: inLanguage(latest.title, locale), summary: summaryOfArticle(latest, locale), date: latest.publishedAt.slice(0, 10), picture: `${inLanguage(latest.cover, locale)}?w=640&h=360&fit=crop&auto=format`, href: hrefIn(`/news/${latest.slug}`, locale) }
    : demo
      ? DEMO_ARTICLE
      : null
  const tables: HomeTable[] = demo
    ? demoTables(asideGames)
    : (await publicTableRows({ limit: HOME_TABLES })).map((row) => ({
        id: row.id,
        code: row.code,
        game: asideGames.find((game) => game.slug === row.game) ?? { slug: row.game, name: row.gameName },
        host: row.host,
        mode: row.entry.mode ?? "normal",
        seated: row.entry.seats.flatMap((seat) => (seat ? [{ name: seat.name, avatarUrl: seat.avatarUrl }] : [])),
        seats: row.entry.seats.length,
        pace: row.pace,
        expansions: row.expansions,
        joinable: !row.entry.mine && row.entry.action === "join",
      }))
  const tournaments = demo ? demoTournaments(asideGames, new Date()) : openTournaments(await Promise.all(asideGames.map(async (game) => ({ game, tournaments: await getTournaments(game.slug) }))))

  // The consent banner floats over the page, the play zone and the social panel included, and takes no room from it (the owner's call, 2026-12-10), and starts under the fixed navbar (`pt-navbar`). The two spaces are side by side from `xl`, with the same margin at the two sides of the page and between them, and a little more under them (`mb-4`: 80px on a desktop, the gutter and 1rem, which the zone's `min-h` takes off), the zone, a card as tall as what is left of the screen, taking what the column leaves, so that its button is at the foot of the card and of the screen, and the column as tall as the card, its last block ending where the card does
  const t = HOME_TEXTS[locale]
  return (
    <MemberLocale>
      {/* On a phone with the tab bar of a member (`webAppInstall`, `data-tab-bar`), the page ends above the bar, the play zone takes the whole height under the navbar, and the column is not drawn: its news and its tables are the pages of their tabs */}
      <div data-home-page="" className="flex min-h-svh flex-col max-md:[html[data-tab-bar]_&]:min-h-[calc(100svh-var(--spacing-tab-bar))]">
        <main className="flex flex-1 flex-col pt-navbar">
          <h1 className="sr-only">{t.title}</h1>
          {/* The row at the top of a phone's screen offers these tables when none of the member's friends is connected */}
          <ShareHomeTables tables={tables} />
          <div className="mb-4 flex flex-1 flex-col gap-6 px-6 pt-4 pb-gutter md:px-8 xl:flex-row xl:gap-x-gutter max-md:[html[data-tab-bar]_&]:my-0 max-md:[html[data-tab-bar]_&]:py-0">
            <HomePlay className="flex-1" figures={figures} games={games} account={{ id: account.id, nickname: account.nickname, avatarUrl: account.avatarUrl }} />
            <HomeAside className="w-full xl:w-80 xl:shrink-0 2xl:w-96 max-md:[html[data-tab-bar]_&]:hidden" article={article} tables={tables} tournaments={tournaments} timeFormat={account.preferences.timeFormat} />
          </div>
        </main>
      </div>
    </MemberLocale>
  )
}
