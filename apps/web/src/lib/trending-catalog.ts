import "server-only"
import { cache } from "react"
import { unstable_cache } from "next/cache"
import { withTrends, type Catalog } from "@pbgo/catalog"
import { getCatalog } from "@pbgo/catalog/server"
import { loadTrends } from "@pbgo/core/server/trends"

/** How long the trend is kept, in seconds: it moves by the day, so it is counted once an hour. */
const TREND_SECONDS = 3600

const trends = unstable_cache(() => loadTrends(), ["hub-trends-players"], { revalidate: TREND_SECONDS, tags: ["hub-trends"] })

/**
 * The catalog with its live games in the order of what is played now (`withTrends`): what every list of the hub that starts on Trending reads (the home, `/games`, the shelves, the window of the search, the games of the member's home), so that they all show one trend. While the database
 * cannot be read the order is the Studio's. `recentPlayers` is how many different people finished each game in the last month, by slug (none while nobody has, or while it cannot be read). The games' names are in `locale`.
 */
export const getTrendingCatalog = cache(async (locale: string = "en"): Promise<Catalog & { recentPlayers: Readonly<Record<string, number>> }> => {
  const [catalog, { scores, players }] = await Promise.all([
    getCatalog(locale),
    trends().catch((error: unknown) => {
      console.warn("[hub] the trend could not be counted, the games keep the Studio's order:", error instanceof Error ? error.message : error)
      return { scores: {}, players: {} }
    }),
  ])
  return { ...catalog, entries: withTrends(catalog.entries, scores), recentPlayers: players }
})
