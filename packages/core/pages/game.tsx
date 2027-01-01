import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { GameClient } from "../components/game/game-client"
import type { PlayableGame } from "../lib/binding"
import { gameTitleIn } from "../lib/game-name"
import { getLocale } from "../lib/locale-server"
import { tableTitle } from "../lib/settings"
import { loadSettings } from "../lib/settings-server"
import { tablePath } from "../lib/site-url"
import { loadGameData, readGame } from "../server/games"
import { readTableSettingsOf } from "../server/table-settings"
import { settleTable } from "../server/settle"

/** `generateMetadata` of `/<slug>/game/[code]`: title of the table, not indexed. */
export async function gameMetadata(game: PlayableGame, code: string): Promise<Metadata> {
  const [{ title }, locale] = await Promise.all([loadSettings(game), getLocale()])
  return { title: { absolute: tableTitle(gameTitleIn(game, title, locale), code) }, robots: { index: false, follow: true } }
}

/**
 * A table (`/<slug>/game/<code>`). The board receives the game's own data (`loadGameData` of its server binding). A table that waits for players has no screen here: it is opened, joined and started on the platform's page of the game, so its
 * link, the one that is shared to invite, leads to the page of that table on the hub (`/game/<slug>/<code>`, PLT-106). A table that was started shows its board, behind the platform's start screen while it is `starting` (PLT-107); one that does not exist is the client's to say (`GameClient`).
 */
export async function GamePage({ game, code }: { game: PlayableGame; code: string }) {
  const read = await readGame(game, code).catch(() => null)
  // A ready check that ran out of time ends here if nobody looked before: the table is back in the lobby. So does the deadline of a game that has passed
  const row = read && (await settleTable(game, read))
  if (row?.status === "lobby") redirect(tablePath(game.slug, row.code))
  // Nobody is removed from a ranked table and its game is not paused: it is asked only where there is one or the other to do
  const [data, kept] = await Promise.all([loadGameData(game, await getLocale()), row && row.status !== "over" ? readTableSettingsOf(game.slug, row.code) : null])
  return <GameClient code={code.toUpperCase()} data={data} ranked={kept?.ranked === true} />
}
