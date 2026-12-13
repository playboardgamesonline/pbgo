import { isAlertSlug, isEmailAddress } from "../../../../../lib/game-alerts"
import { ApiError, assertSameOrigin, handle, readJson } from "../../../../../server/api"
import { requestGuestLaunchAlert } from "../../../../../server/guest-game-alerts"
import { rateLimit } from "../../../../../server/rate-limit"
import type { GameNames } from "../route"

/**
 * `POST /api/hub/game-alerts/guest`: a guest asks for the e-mail of a game to come, `{ "game": "root", "email": "…" }`. Nothing is kept here: the request goes to the form of Loops, which e-mails the address a link to confirm it first
 * (`server/guest-game-alerts.ts`). The request must come from this site. 400 `INVALID_EMAIL` or `GAME_ALERT_INVALID`, 404 `GAME_ALERT_UNKNOWN`, 409 `GAME_ALREADY_LIVE`, 429 when Loops is busy, 503 `GAME_ALERTS_UNAVAILABLE` when Loops
 * does not take it. The answer is `{ "on": true }`.
 */
export const postGuestGameAlert = (names: GameNames) =>
  handle(async (request: Request) => {
    assertSameOrigin(request)
    await rateLimit(null, request, "gameAlertGuest")
    const { game, email } = await readJson<{ game?: unknown; email?: unknown }>(request)
    if (!isAlertSlug(game)) throw new ApiError("GAME_ALERT_INVALID")
    const address = typeof email === "string" ? email.trim() : email
    if (!isEmailAddress(address)) throw new ApiError("INVALID_EMAIL")
    const entry = (await names([game])).get(game)
    if (!entry) throw new ApiError("GAME_ALERT_UNKNOWN", 404)
    if (entry.live) throw new ApiError("GAME_ALREADY_LIVE", 409)
    const result = await requestGuestLaunchAlert(address, game)
    if (result === "busy") throw new ApiError("TOO_MANY_REQUESTS", 429)
    if (result === "failed") throw new ApiError("GAME_ALERTS_UNAVAILABLE", 503)
    return { on: true }
  })
