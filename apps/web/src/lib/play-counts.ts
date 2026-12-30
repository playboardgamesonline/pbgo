import "server-only"
import { unstable_cache } from "next/cache"
import type { PlayCount } from "@pbgo/core/lib/play-counts"
import { loadPlayCounts } from "@pbgo/core/server/play-counts"

/** How long the counts are kept, in seconds: every game is read to make them, and an hour late is close enough for a total. */
const COUNT_SECONDS = 3600

const counted = unstable_cache(() => loadPlayCounts(), ["hub-play-counts"], { revalidate: COUNT_SECONDS, tags: ["hub-play-counts"] })

/** How much a game has been played since it opened, for its page: null while nobody has finished one, or when the database cannot be read (the page leaves the line out, and makes up nothing). */
export async function getPlayCount(slug: string): Promise<PlayCount | null> {
  try {
    return (await counted())[slug] ?? null
  } catch (error) {
    console.warn("[hub] the games played could not be counted, the page leaves them out:", error instanceof Error ? error.message : error)
    return null
  }
}
