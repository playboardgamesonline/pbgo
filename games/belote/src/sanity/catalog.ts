import "server-only"
import type { LoaderContext } from "@pbgo/core/lib/binding"
import { CATALOG_QUERY } from "./queries"
import type { CATALOG_QUERY_RESULT } from "./types"

/** What the game's Sanity project holds that the board shows, cached 60 s. */
export async function getCatalog(sanity: LoaderContext["sanity"]): Promise<CATALOG_QUERY_RESULT> {
  if (!sanity) throw new Error("Sanity is not configured")
  return sanity.fetch<CATALOG_QUERY_RESULT>(CATALOG_QUERY, {}, { next: { revalidate: 60, tags: ["belote:catalog"] } })
}
