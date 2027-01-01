import "server-only"
import { getCatalog } from "@pbgo/catalog/server"
import { getPlayableGame } from "@pbgo/games"
import type { TableEntryProps } from "@pbgo/ui/platform/table-entry"
import { playerRange } from "@pbgo/ui/tables"
import { getExpansions, getPublicTables } from "./game-activity"
import { tableEntryProps } from "./game-activity-props"
import { gameThumb } from "./game-thumb"
import type { SiteLocale } from "./i18n/locales"
import { groupTables, type TableGame } from "./table-games"

/** A public table as a row of a list that spans games (the Tables tab, the home): which game it is, who hosts it, and the row that draws it, leading to the table's page. */
export type PublicTableRow = {
  /** `<slug>:<code>`: the same table has the same id wherever it is listed. */
  id: string
  game: string
  /** The table's code, which the Join button of its row sits the visitor down at. */
  code: string
  gameName: string
  /** The picture of the game, for the filter of the games: its cover, else its logo (`gameThumb`). */
  picture?: string
  logo?: string
  /** The name of the host, for a search to look at. */
  host: string
  /** How fast it is played (`turnTimer`: "slow", "normal", "fast", "none", "async"). */
  pace: string
  /** The names of the expansions it is played with. */
  expansions: readonly string[]
  /** The games of the table, its own first: several when a search of several games opened it (`groupTables`), each with its lobby. */
  games: readonly TableGame[]
  entry: Omit<TableEntryProps, "selected" | "onSelect" | "controls">
}

/**
 * The public tables of every game that can be played, the newest first, as rows (PLT-21). A row says which game it is before anything else, then what the table asks and is played with, and leads to the table's page (`/game/<slug>/<code>`), where the
 * table is picked in the game's list and the visitor sits down. `exclude` leaves out tables by their id (`<slug>:<code>`): the home lists the member's own apart. A game can be played where its page lets a table be opened: a live game, and, outside production,
 * any game that has an engine. The lobbies that one search of several games opened are one row (`groupTables`), and `limit` counts the rows. The words of a row (its game, its age, its speed) are in `locale`. A project where migration 0014 is not applied yet has none.
 */
export async function publicTableRows({ limit, exclude = new Set<string>(), locale = "en" }: { limit?: number; exclude?: ReadonlySet<string>; locale?: SiteLocale } = {}): Promise<PublicTableRow[]> {
  const { entries } = await getCatalog(locale)
  const playable = new Map<string, (typeof entries)[number]>()
  for (const entry of entries) {
    if (entry.live || (process.env.VERCEL_ENV !== "production" && (await getPlayableGame(entry.slug)) !== null)) playable.set(entry.slug, entry)
  }
  const tables = await getPublicTables((slug) => {
    const entry = playable.get(slug)
    return entry ? playerRange(entry.game.players?.min ?? null, entry.game.players?.max ?? null).max : null
  })
  const expansions = new Map(await Promise.all([...new Set(tables.map((table) => table.game))].map(async (slug) => [slug, await getExpansions(slug)] as const)))
  const rows = tables.flatMap((table): Array<PublicTableRow & { search?: string }> => {
    const id = `${table.game}:${table.code}`
    const entry = playable.get(table.game)
    if (!entry || exclude.has(id)) return []
    const row = tableEntryProps(table, table.game, undefined, expansions.get(table.game) ?? [], false, null, locale)
    const host = table.players.find((player) => player.playerId === table.hostId)?.name ?? ""
    const names = table.expansions.flatMap((expansion) => expansions.get(table.game)?.find((known) => known.id === expansion)?.name ?? [])
    return [{ id, search: table.search, games: [], game: table.game, code: table.code, gameName: entry.game.name, ...gameThumb(entry.game), host, pace: table.turnTimer, expansions: names, entry: { ...row, facts: [entry.game.name, ...(row.facts ?? [])], to: `/game/${table.game}/${table.code}` } }]
  })
  const joinable = (row: PublicTableRow) => !row.entry.mine && row.entry.action === "join"
  return groupTables(rows, { searchOf: (row) => row.search, joinable })
    .slice(0, limit)
    .map(({ table: { search: _search, ...row }, all }) => ({ ...row, games: all.map((one) => ({ game: one.game, code: one.code, name: one.gameName, picture: one.picture, logo: one.logo, joinable: joinable(one) })) }))
}
