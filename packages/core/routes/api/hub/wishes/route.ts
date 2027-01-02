import { isDemoAccount } from "@pbgo/accounts/demo"
import { getAccount } from "@pbgo/accounts/server"
import { isBggId, isWishKey } from "../../../../lib/game-wishes"
import { ApiError, assertSameOrigin, handle, readJson } from "../../../../server/api"
import { bggEntry, BggUnavailable } from "../../../../server/bgg"
import { isMissingTable } from "../../../../server/db-error"
import { addWish, readWishes, removeWish } from "../../../../server/game-wishes"
import { rateLimit } from "../../../../server/rate-limit"

/** The table is missing where migration 0044 is not applied yet. */
async function unlessMissing<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work()
  } catch (error) {
    if (isMissingTable(error as { code?: string })) throw new ApiError("WISHES_UNAVAILABLE", 503)
    throw error
  }
}

/** `GET /api/hub/wishes`: the games of BoardGameGeek that a signed-in member would like to play here, `{ "member": true, "games": [316554] }`. A visitor who is not signed in has `member: false`: what they pressed is on their device. Rate limited per IP. */
export const GET = handle(async (request: Request) => {
  await rateLimit(null, request, "wishRead")
  const account = await getAccount()
  if (!account) return { member: false, games: [] }
  return { member: true, games: isDemoAccount(account) ? [] : await unlessMissing(() => readWishes(account.id)) }
})

/**
 * `POST /api/hub/wishes`, `{ "game": 316554, "on": true, "key": "<uuid>" }` (the key: a guest's, or what the device of a member had before they signed in): a visitor says they would like to play a game of BoardGameGeek here, or takes it back. One wish a person: a member is their account, a guest the random key of their device. The request must
 * come from this site, the game must be a board game there (404 `WISH_UNKNOWN`), whose name is read from BoardGameGeek, never from the browser. 503 `WISHES_UNAVAILABLE` where migration 0044 is not applied, `BGG_UNAVAILABLE` when BoardGameGeek does not answer. The demo account
 * writes nothing. Rate limited per IP.
 */
export const POST = handle(async (request: Request) => {
  assertSameOrigin(request)
  await rateLimit(null, request, "wish")
  const { game, on, key } = await readJson<{ game?: unknown; on?: unknown; key?: unknown }>(request)
  if (!isBggId(game) || typeof on !== "boolean" || (key !== undefined && !isWishKey(key))) throw new ApiError("INVALID_REQUEST")
  const account = await getAccount()
  if (account && isDemoAccount(account)) return { on }
  if (!account && !key) throw new ApiError("INVALID_REQUEST")
  const guest = key ? { key } : null
  const wisher = account ? { userId: account.id } : guest!
  if (!on) {
    await unlessMissing(async () => {
      await removeWish(wisher, game)
      // What they pressed on this device before they signed in goes too
      if (account && guest) await removeWish(guest, game)
    })
    return { on }
  }
  const entry = await bggEntry(game).catch((error: unknown) => {
    if (error instanceof BggUnavailable) throw new ApiError("BGG_UNAVAILABLE", 503)
    throw error
  })
  if (!entry) throw new ApiError("WISH_UNKNOWN", 404)
  await unlessMissing(() => addWish(wisher, entry, key))
  return { on }
})
