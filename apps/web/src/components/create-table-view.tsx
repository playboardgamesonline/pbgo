import { notFound, redirect } from "next/navigation"
import { getAccount } from "@pbgo/accounts/server"
import type { PageLocale } from "@pbgo/catalog/seo"
import { getPlayableGame } from "@pbgo/games"
import { playerRange } from "@pbgo/ui/tables"
import { GameBackBar } from "@/components/game-phone-bar"
import { TableCreator } from "@/components/table-creator"
import { ageStatesOfGame, lockedExpansions } from "@/lib/age-state"
import { lobbyPath } from "@/lib/create-anchor"
import { lockUnplayed } from "@/lib/expansion-locks"
import { engineOptionKeys, getExpansions, getViewerTable } from "@/lib/game-activity"
import { expansionOption, languageOptions } from "@/lib/game-activity-props"
import { getGamePage } from "@/lib/game-page"
import { GAME_PAGE_TEXTS } from "@/lib/i18n/game-page"
import { localizedPath } from "@/lib/i18n/locales"

/**
 * The page that opens a table of a game (`/game/<slug>/new`), where the button under the tables of the game's page leads on a narrow screen: the space of that page to open one (`TableCreator`), alone, with every setting and the button that opens the table at the foot of the window, and the way back to the game at the top.
 * Once the table is open the visitor is at their lobby, on the game's page; one who sits at a table already is sent there, and so is anybody for a game where no table can be opened. 404 for a game the catalog does not list.
 */
export async function CreateTableView({ slug, locale = "en" }: { slug: string; locale?: PageLocale }) {
  const game = await getGamePage(slug, locale)
  if (!game) notFound()
  const page = localizedPath(`/game/${game.slug}`, locale)
  // As on the game's page: a live game and, outside production, any game that has an engine
  if (!game.live && (process.env.VERCEL_ENV === "production" || (await getPlayableGame(game.slug)) === null)) redirect(page)
  const account = await getAccount()
  const range = playerRange(game.minPlayers, game.maxPlayers)
  const [viewerTable, offered, ages, played] = await Promise.all([getViewerTable(game.slug, range.max, null), getExpansions(game.slug), ageStatesOfGame(game.slug, account), engineOptionKeys(game.slug)])
  if (viewerTable) redirect(lobbyPath(game.slug, locale))
  const expansions = lockUnplayed(lockedExpansions(offered, ages), played)

  return (
    <div className="flex min-h-svh flex-col">
      <GameBackBar href={page} label={`${GAME_PAGE_TEXTS[locale].back}: ${game.name}`} />
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col sm:pt-navbar">
        <p className="px-6 pt-4 text-muted-foreground">{game.name}</p>
        <TableCreator
          slug={game.slug}
          live
          range={range}
          expansions={expansions.map((expansion) => expansionOption(expansion, locale))}
          helpers={game.helpers}
          modes={game.modes}
          languages={languageOptions(locale)}
          signedIn={account !== null}
          flat
          doneHref={lobbyPath(game.slug, locale)}
          className="flex-1 overflow-visible pt-2 [--card-spacing:--spacing(6)]"
        />
      </main>
    </div>
  )
}
