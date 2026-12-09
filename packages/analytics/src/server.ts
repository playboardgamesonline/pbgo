import "server-only"
import { PostHog } from "posthog-node"
import { CONFIG } from "./config"
import { createIdentifier, createTracker, type Identifier, type Tracker } from "./tracker"

export type { CaptureClient, Identifier, PlayerPerson, Tracker } from "./tracker"
export type { ServerEvents } from "./events"

let tracker: Tracker | undefined
let identifier: Identifier | undefined
let shared: PostHog | null | undefined

/** One client for the events and the persons, built on first use. Without a key and a host there is none. */
function client(): PostHog | null {
  if (shared !== undefined) return shared
  if (!CONFIG) return (shared = null)
  shared = new PostHog(CONFIG.key, {
    // The EU ingest host directly: the server has no use for the `/ingest` proxy of the browser.
    host: CONFIG.ingestHost,
    // An event is sent at once, from `after()`, when the response has already left; nothing waits in a buffer that a frozen
    // serverless function would lose. A short timeout and a single retry keep a PostHog outage from holding the function.
    flushAt: 1,
    flushInterval: 0,
    requestTimeout: 3000,
    fetchRetryCount: 1,
    fetchRetryDelay: 500,
    disableGeoip: true,
  })
  return shared
}

function build(): Tracker {
  return createTracker(client(), CONFIG?.appEnv ?? "development")
}

/**
 * Sends a game event from the server: `after(() => track("game_created", playerId, { game, … }))` once the write is done,
 * never inside a retried modifier. Does nothing without `NEXT_PUBLIC_POSTHOG_KEY` and `NEXT_PUBLIC_POSTHOG_HOST`, and never throws.
 */
export const track: Tracker = (event, distinctId, properties, sessionId) => (tracker ??= build())(event, distinctId, properties, sessionId)

/**
 * Gives the person of a player id their name (`PlayerPerson`), so that the owner can find a player in PostHog by the name the tables show: `after(() => identifyPerson(id, person, game))` once they sat down. Counted whatever the visitor answered to the
 * banner, like the server's events (`/legal/privacy`). Does nothing without a configuration, and never throws.
 */
export const identifyPerson: Identifier = (distinctId, person, game) => (identifier ??= createIdentifier(client(), CONFIG?.appEnv ?? "development"))(distinctId, person, game)
