import { isDemoAccount } from "@pbgo/accounts/demo"
import { getAccount } from "@pbgo/accounts/server"
import { isMissingTable } from "../../../../server/db-error"
import { consentIn, GAME_ALERT_CONSENTS } from "../../../../lib/consents"
import { isAlertSlug, type GameAlert } from "../../../../lib/game-alerts"
import { ApiError, assertSameOrigin, handle, readJson } from "../../../../server/api"
import { readGameAlerts, requestGameAlert, withdrawGameAlert } from "../../../../server/game-alerts"
import { rateLimit } from "../../../../server/rate-limit"

/** The name of each slug that is a game of the hub's catalog, and whether it is live. The app hands it in (`catalogGameNames` of `@pbgo/catalog/server`): core cannot read the hub's catalog, which depends on core. */
export type GameNames = (slugs: readonly string[]) => Promise<Map<string, { name: string; live: boolean }>>

/** The table is missing where migration 0030 is not applied yet: the routes say so with a 503, and the button and the settings say the requests cannot be kept for now. */
async function unlessMissing<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work()
  } catch (error) {
    if (isMissingTable(error as { code?: string })) throw new ApiError("GAME_ALERTS_UNAVAILABLE", 503)
    throw error
  }
}

/**
 * `GET /api/hub/game-alerts`: the games a signed-in member asked to be told about by e-mail when they go live, `{ "alerts": [{ "game": "root", "name": "Root", "since": "…" }] }`, the latest first (the settings list them, and the button of a game's page
 * reads whether its game is one). A game the catalog no longer lists keeps its slug as its name. 401 `NOT_SIGNED_IN`; the demo account has none.
 */
export const getGameAlerts = (names: GameNames) =>
  handle(async (request: Request) => {
    await rateLimit(null, request, "gameAlertRead")
    const account = await getAccount()
    if (!account) throw new ApiError("NOT_SIGNED_IN", 401)
    if (isDemoAccount(account)) return { alerts: [] }
    const alerts: GameAlert[] = await unlessMissing(() => readGameAlerts(account.id))
    const known = await names(alerts.map(({ game }) => game))
    return { alerts: alerts.map((alert) => ({ ...alert, name: known.get(alert.game)?.name ?? alert.game })) }
  })

/**
 * `POST /api/hub/game-alerts`: a signed-in member asks for the e-mail of a game to come (`{ "game": "root", "on": true }`, from its page) or takes the request back (`"on": false`, from its page or the settings). The request must come from this site.
 * The words the member agrees to are the ones the button shows (`GAME_ALERT_CONSENTS`, in the language of the page: `locale`), kept with the request from here: never what the browser says. A game the catalog does not list is 404 `GAME_ALERT_UNKNOWN`, a game that is live
 * already 409 `GAME_ALREADY_LIVE` (there is nothing to wait for). 401 `NOT_SIGNED_IN`, 503 `GAME_ALERTS_UNAVAILABLE` where migration 0030 is not applied; the demo account writes nothing. The answer is `{ "on": true | false }`.
 */
export const postGameAlert = (names: GameNames) =>
  handle(async (request: Request) => {
    assertSameOrigin(request)
    await rateLimit(null, request, "gameAlert")
    const account = await getAccount()
    if (!account) throw new ApiError("NOT_SIGNED_IN", 401)
    const { game, on, source, locale } = await readJson<{ game?: unknown; on?: unknown; source?: unknown; locale?: unknown }>(request)
    if (!isAlertSlug(game) || typeof on !== "boolean") throw new ApiError("GAME_ALERT_INVALID")
    if (!on) {
      if (!isDemoAccount(account)) await unlessMissing(() => withdrawGameAlert(account.id, game))
      return { on: false }
    }
    const entry = (await names([game])).get(game)
    if (!entry) throw new ApiError("GAME_ALERT_UNKNOWN", 404)
    if (entry.live) throw new ApiError("GAME_ALREADY_LIVE", 409)
    if (!isDemoAccount(account)) await unlessMissing(() => requestGameAlert(account.id, game, source === "settings" ? "settings" : "game-page", consentIn(GAME_ALERT_CONSENTS, locale)))
    return { on: true }
  })
