import { isDemoAccount } from "@pbgo/accounts/demo"
import { getAccount } from "@pbgo/accounts/server"
import { getCatalog } from "@pbgo/catalog/server"
import { demoTables } from "@/lib/demo-data"
import { gameThumb } from "@/lib/game-thumb"
import { isSiteLocale } from "@/lib/i18n/locales"
import { openTables } from "@/lib/open-tables"

/** How many open tables the row of `/games` shows, the newest first. */
const ROW_TABLES = 12

// The open tables for the row of `/games` (`GamesOpenTables`), which is a static page: its browser asks here. The public lobbies of every game, as `/tables` lists them to anybody (their game, how they count, who sits
// at them), so the edge may keep the answer a few seconds, one for each language (`?lang=`, the page's: the names of the games and the words). The demo account of development gets the made-up tables of its home. Read per request, so never static.
export const dynamic = "force-dynamic"

export async function GET(request: Request) {
  const asked = new URL(request.url).searchParams.get("lang") ?? "en"
  const locale = isSiteLocale(asked) ? asked : "en"
  const account = await getAccount()
  if (account && isDemoAccount(account)) {
    const games = (await getCatalog(locale)).entries.filter((entry) => entry.live).map((entry) => ({ slug: entry.slug, name: entry.game.name, ...gameThumb(entry.game) }))
    return Response.json({ tables: demoTables(games) }, { headers: { "Cache-Control": "private, no-store" } })
  }
  return Response.json({ tables: await openTables(ROW_TABLES, locale) }, { headers: { "Cache-Control": "public, s-maxage=15, stale-while-revalidate=30" } })
}
