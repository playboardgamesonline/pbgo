import { isGameSlug } from "@pbgo/accounts"
import { DEMO_STARRED, isDemoAccount } from "@pbgo/accounts/demo"
import { getAccount } from "@pbgo/accounts/server"
import { ApiError, assertSameOrigin, handle, readJson } from "../../../../server/api"
import { isMissingTable } from "../../../../server/db-error"
import { rateLimit } from "../../../../server/rate-limit"
import { readStarredGames, starGame, unstarGame } from "../../../../server/starred-games"
import type { CatalogCheck } from "../profile/route"

/** The table is missing where migration 0035 is not applied yet: the routes say so with a 503, and the pages draw no star. */
async function unlessMissing<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work()
  } catch (error) {
    if (isMissingTable(error as { code?: string })) throw new ApiError("FAVORITES_UNAVAILABLE", 503)
    throw error
  }
}

/** `GET /api/hub/favorites`: the games a signed-in member starred, `{ "favorites": ["hanabi", "flip-7"] }`, the latest first, for the stars of the games' cards and pages. 401 `NOT_SIGNED_IN`; the demo account has made-up ones. Never cached. */
export const GET = handle(async (request: Request) => {
  await rateLimit(null, request, "favoriteRead")
  const account = await getAccount()
  if (!account) throw new ApiError("NOT_SIGNED_IN", 401)
  if (isDemoAccount(account)) return { favorites: DEMO_STARRED }
  return { favorites: await unlessMissing(() => readStarredGames(account.id)) }
})

/**
 * `POST /api/hub/favorites`: a signed-in member stars a game (`{ "game": "hanabi", "on": true }`) or takes the star back (`"on": false`). There is no limit to how many, and the games of their profile do not change. The request must come from this site.
 * A game the catalog does not list is 404 `FAVORITE_UNKNOWN` (503 `FAVORITES_UNAVAILABLE` while the catalog cannot be read in full and cannot say, and where migration 0035 is not applied); a star is taken back whatever the catalog says. The demo
 * account writes nothing. The answer is `{ "on": true | false }`.
 */
export const postFavorite = (catalog: CatalogCheck) =>
  handle(async (request: Request) => {
    assertSameOrigin(request)
    await rateLimit(null, request, "favorite")
    const account = await getAccount()
    if (!account) throw new ApiError("NOT_SIGNED_IN", 401)
    const { game, on } = await readJson<{ game?: unknown; on?: unknown }>(request)
    if (!isGameSlug(game) || typeof on !== "boolean") throw new ApiError("FAVORITE_INVALID")
    if (isDemoAccount(account)) return { on }
    if (!on) {
      await unlessMissing(() => unstarGame(account.id, game))
      return { on }
    }
    const { unknown, complete } = await catalog([game])
    if (unknown.length > 0) throw complete ? new ApiError("FAVORITE_UNKNOWN", 404) : new ApiError("FAVORITES_UNAVAILABLE", 503)
    await unlessMissing(() => starGame(account.id, game))
    return { on }
  })
