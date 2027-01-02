import { countedTerm, isSearchFind } from "../../../../lib/game-wishes"
import { ApiError, assertSameOrigin, handle, readJson } from "../../../../server/api"
import { isMissingFunction, isMissingTable } from "../../../../server/db-error"
import { countSearch } from "../../../../server/game-wishes"
import { rateLimit } from "../../../../server/rate-limit"

/**
 * `POST /api/hub/search-terms`, `{ "text": "dune", "found": "elsewhere" }`: counts the words of a search of the hub, once the visitor is done with them, for the gamemaster's Searches page. Only the words, the day and what they found are kept: nothing says who searched, and words
 * that look like an address or a phone number are dropped (`countedTerm`). The answer says nothing of it. The request must come from this site, and is rate limited per IP.
 */
export const POST = handle(async (request: Request) => {
  assertSameOrigin(request)
  await rateLimit(null, request, "searchTerm")
  const { text, found } = await readJson<{ text?: unknown; found?: unknown }>(request)
  if (!isSearchFind(found)) throw new ApiError("INVALID_REQUEST")
  const term = countedTerm(text)
  if (term) {
    await countSearch(term, found).catch((error: { code?: string }) => {
      // Where migration 0044 is not applied yet, nothing is counted
      if (!isMissingFunction(error) && !isMissingTable(error)) throw error
    })
  }
  return { ok: true }
})
