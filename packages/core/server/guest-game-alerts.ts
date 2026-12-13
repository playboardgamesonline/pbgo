import "server-only"
import { LAUNCH_ALERTS_PROPERTY, LOOPS_LAUNCH_FORM, withLaunchAlert } from "../lib/game-alerts"
import { LOOPS_LISTS } from "../lib/newsletter"
import type { LoopsDeps } from "./loops-contacts"

// A guest (not signed in) asks for the e-mail of a game's launch (docs/accounts.md, "Notifications"). We keep nothing: the request goes to the public form of Loops, which puts the address on the list "Game launches" only once its owner
// pressed the link of the e-mail Loops sends them (double opt-in), then the game is added to the contact's `launchAlerts`. The day the game is live, the gamemaster sends a campaign of Loops to the contacts of that list whose property
// holds the game. A member's request is our own table's (`server/game-alerts.ts`).

const FORM = `https://app.loops.so/api/newsletter-form/${LOOPS_LAUNCH_FORM}`
const API = "https://app.loops.so/api/v1"
const TIMEOUT_MS = 10_000

/** What came of it: sent to Loops, Loops busy (its own limit per address: try again in a minute), or failed. */
export type GuestAlertResult = "done" | "busy" | "failed"

/**
 * The guest's request: the form of Loops first (the address, the list, where it came from, and the game, which the property of a new contact takes), then, with our key, the game added to the property of a contact that was there already
 * (the form changes nothing of an existing contact but its lists). The address is never logged.
 */
export async function requestGuestLaunchAlert(email: string, game: string, { fetcher = fetch, env = process.env, log = console }: LoopsDeps = {}): Promise<GuestAlertResult> {
  try {
    const form = new URLSearchParams({ email, source: `launch:${game}`, mailingLists: LOOPS_LISTS.gameLaunches, [LAUNCH_ALERTS_PROPERTY]: game })
    const response = await fetcher(FORM, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": "pbgo-web" },
      body: form.toString(),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
    if (response.status === 429) return "busy"
    if (!response.ok) {
      log.error(`Loops' form refused a launch request: ${response.status}`)
      return "failed"
    }
  } catch (error) {
    log.error(`Loops' form not reached: ${error instanceof Error ? error.name : "unknown error"}`)
    return "failed"
  }
  // The game added to the property of a contact that had one already (a guest who asked for another game before); without a key, the form's value stands
  const key = env.LOOPS_API_KEY?.trim()
  if (!key) return "done"
  const headers = { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "User-Agent": "pbgo-web" }
  try {
    const found = await fetcher(`${API}/contacts/find?email=${encodeURIComponent(email)}`, { headers, signal: AbortSignal.timeout(TIMEOUT_MS) })
    const [contact] = found.ok ? ((await found.json()) as Record<string, unknown>[]) : []
    const next = withLaunchAlert(contact?.[LAUNCH_ALERTS_PROPERTY], game)
    if (contact && next !== contact[LAUNCH_ALERTS_PROPERTY]) {
      const updated = await fetcher(`${API}/contacts/update`, { method: "PUT", headers, body: JSON.stringify({ email, [LAUNCH_ALERTS_PROPERTY]: next }), signal: AbortSignal.timeout(TIMEOUT_MS) })
      if (!updated.ok) log.error(`Loops refused the games of a launch request: ${updated.status}`)
    }
  } catch (error) {
    // The form kept the request: only the list of games of an older contact may lack this one
    log.error(`Loops not reached for the games of a launch request: ${error instanceof Error ? error.name : "unknown error"}`)
  }
  return "done"
}
