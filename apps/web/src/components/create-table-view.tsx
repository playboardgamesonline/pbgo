import { notFound } from "next/navigation"
import { getAccount } from "@pbgo/accounts/server"
import type { PageLocale } from "@pbgo/catalog/seo"
import { getPlayableGame } from "@pbgo/games"
import { playerRange } from "@pbgo/ui/tables"
import { LeaveCreate } from "@/components/create-sheet"
import { TableCreator } from "@/components/table-creator"
import { accountOffer } from "@/lib/account-offer"
import { ageStatesOfGame, lockedExpansions } from "@/lib/age-state"
import { lockUnplayed } from "@/lib/expansion-locks"
import { engineOptionKeys, getExpansions, getViewerTable } from "@/lib/game-activity"
import { expansionOption, languageOptions } from "@/lib/game-activity-props"
import { getGamePage } from "@/lib/game-page"

/**
 * What opens a table of a game on a phone (`/game/<slug>/new`), inside its sheet (`CreateSheet`), where the button under the tables of the game's page leads: the space of that page to open one (`TableCreator`), with every setting, and the button that opens the table at the foot of the sheet.
 * Once the table is open the visitor is at their lobby, on the game's page; one who sits at a table already is taken there, and so is anybody for a game where no table can be opened. 404 for a game the catalog does not list.
 * It takes them from the browser (`LeaveCreate`) and not with a `redirect`: a slot keeps its page after the address has changed and draws it again with every refresh, so a redirect would take the visitor back there from wherever they are.
 */
export async function CreateTableView({ slug, locale = "en" }: { slug: string; locale?: PageLocale }) {
  const game = await getGamePage(slug, locale)
  if (!game) notFound()
  // As on the game's page: a live game and, outside production, any game that has an engine
  if (!game.live && (process.env.VERCEL_ENV === "production" || (await getPlayableGame(game.slug)) === null)) return <LeaveCreate />
  const account = await getAccount()
  const range = playerRange(game.minPlayers, game.maxPlayers)
  const [viewerTable, offered, ages, played, providers] = await Promise.all([getViewerTable(game.slug, range.max, null), getExpansions(game.slug), ageStatesOfGame(game.slug, account), engineOptionKeys(game.slug), accountOffer(account)])
  if (viewerTable) return <LeaveCreate />
  const expansions = lockUnplayed(lockedExpansions(offered, ages), played)

  return (
    <TableCreator
      slug={game.slug}
      live
      range={range}
      expansions={expansions.map((expansion) => expansionOption(expansion, locale))}
      helpers={game.helpers}
      modes={game.modes}
      languages={languageOptions(locale)}
      signedIn={account !== null}
      providers={providers}
      flat
      sheet
      className="h-auto flex-1 overflow-visible pt-2 pb-0 [--card-spacing:--spacing(6)]"
    />
  )
}
