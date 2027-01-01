import { isDemoAccount } from "@pbgo/accounts/demo"
import { getAccount } from "@pbgo/accounts/server"
import { LiveRefresh } from "@/components/live-refresh"
import { PublicTables } from "@/components/public-tables"
import { SiteFooter } from "@/components/site-footer"
import { accountOffer } from "@/lib/account-offer"
import { demoTableRows } from "@/lib/demo-data"
import { gameThumb } from "@/lib/game-thumb"
import type { SiteLocale } from "@/lib/i18n/locales"
import { uiWordsOf } from "@/lib/i18n/ui-words"
import { publicTableRows } from "@/lib/public-table-rows"
import { getTrendingCatalog } from "@/lib/trending-catalog"

/**
 * The tables open to everyone (PLT-21), in a language of the hub (`/tables`, `/fr/tables`): the lobbies whose hosts made them public, of every game, the newest first (`publicTableRows`), which the page asks for again now and then while it is in view (`LiveRefresh`). Searching narrows them by game and by
 * host. A press on a table leads to its page; its Join button and the plus of its free seats sit the visitor down at it; one that asks for a rank or a language says so on its row and refuses whoever does not meet it there. The words are the page's
 * language (`PublicTables` reads it in the browser); the games' names and the hosts' are their own.
 */
export async function TablesView({ locale }: { locale: SiteLocale }) {
  const [account, { entries }] = await Promise.all([getAccount(), getTrendingCatalog(locale)])
  const games = entries.filter((entry) => entry.live).map((entry) => ({ slug: entry.slug, name: entry.game.name, ...gameThumb(entry.game) }))
  // The demo account of development has the made-up tables of its home, so that the page can be looked at with something in it
  const rows =
    account && isDemoAccount(account)
      ? demoTableRows(games, uiWordsOf(locale))
      : await publicTableRows({ locale })
  return (
    <div className="flex min-h-svh flex-col">
      <main className="flex-1">
        <PublicTables rows={rows} games={games.map(({ slug, name, picture, logo }) => ({ value: slug, label: name, cover: { picture, logo } }))} signedIn={account !== null} providers={await accountOffer(account)} />
      </main>
      <LiveRefresh />
      <SiteFooter locale={locale} />
    </div>
  )
}
