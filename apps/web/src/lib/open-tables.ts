import { getCatalog } from "@pbgo/catalog/server"
import { gameThumb } from "@/lib/game-thumb"
import type { AsideGame, HomeTable } from "@/lib/home-aside"
import type { SiteLocale } from "@/lib/i18n/locales"
import { publicTableRows } from "@/lib/public-table-rows"

/**
 * The open tables as the hub draws them in a short list (the home's column and its top row on a phone, the row of `/games`): the public lobbies of every game, the newest first (`publicTableRows`), `limit` at the most,
 * each with its game's picture (`games`, else the catalog's), how it counts, who sits at it and whether the visitor may sit down. The names of the games and the words are in `locale`.
 */
export async function openTables(limit: number, locale: SiteLocale, games?: readonly AsideGame[]): Promise<HomeTable[]> {
  const known = games ?? (await getCatalog(locale)).entries.map((entry) => ({ slug: entry.slug, name: entry.game.name, ...gameThumb(entry.game) }))
  return (await publicTableRows({ limit, locale })).map((row) => ({
    id: row.id,
    code: row.code,
    game: known.find((game) => game.slug === row.game) ?? { slug: row.game, name: row.gameName },
    games: row.games,
    host: row.host,
    mode: row.entry.mode ?? "normal",
    seated: row.entry.seats.flatMap((seat) => (seat ? [{ name: seat.name, avatarUrl: seat.avatarUrl }] : [])),
    seats: row.entry.seats.length,
    pace: row.pace,
    expansions: row.expansions,
    joinable: !row.entry.mine && row.entry.action === "join",
  }))
}
