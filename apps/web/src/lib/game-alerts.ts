import { gameRequest } from "@pbgo/core/lib/api"

// The browser's side of the e-mail of a launch (`/api/hub/game-alerts`): the games a member asked to be told about, and the switch of one. The button of a game to come and the Notifications section of the settings use it.

/** A game the member asked for, as the route lists it. */
export type GameAlertRow = { game: string; name: string; since: string }

/** The games the member asked for and that wait, the latest first. Throws `ApiClientError` with the platform's sentence. */
export async function readGameAlerts(): Promise<GameAlertRow[]> {
  const { alerts } = await gameRequest<{ alerts: GameAlertRow[] }>("/api/hub/game-alerts")
  return alerts
}

/** Asks for the e-mail of a game to come, or takes it back; `locale` is the language of the words the member read. Throws `ApiClientError` with the platform's sentence. */
export async function setGameAlert(game: string, on: boolean, source: "game-page" | "settings", locale?: string): Promise<void> {
  await gameRequest("/api/hub/game-alerts", { method: "POST", body: JSON.stringify({ game, on, source, locale }) })
}

/** A guest asks for the e-mail of a game to come with their address (Loops e-mails them a link to confirm it first). Throws `ApiClientError` with the platform's sentence. */
export async function setGuestGameAlert(game: string, email: string): Promise<void> {
  await gameRequest("/api/hub/game-alerts/guest", { method: "POST", body: JSON.stringify({ game, email }) })
}
