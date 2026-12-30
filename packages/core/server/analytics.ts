import "server-only"
import { createHash, randomUUID } from "node:crypto"
import { ANALYTICS_ENABLED, errorCodeOf, groupIdOf, type GroupId, SESSION_HEADER, sessionIdOf, type GameRoute, type ServerEvents } from "@pbgo/analytics"
import { identifyPerson, track, type PlayerPerson } from "@pbgo/analytics/server"
import { handleText, profilePath } from "@pbgo/accounts"
import { headers } from "next/headers"
import { after } from "next/server"
import type { GameRow } from "./games"
import { SITE_URL } from "../lib/site-url"

/** How an event is tied to the browser's PostHog session: `own` (the default) when the player it names is the one whose request caused it, `none` when it names somebody else or nobody. */
export type SessionLink = "own" | "none"

/**
 * The PostHog session of the browser whose request is being answered (`SESSION_HEADER`, which `apiRequest` sends once the visitor accepted), or null. Read while the request is in scope; outside one (a job with no request) it is null. Never
 * throws.
 */
function requestSession(): Promise<string | null> {
  try {
    return headers().then((list) => sessionIdOf(list.get(SESSION_HEADER)), () => null)
  } catch {
    return Promise.resolve(null)
  }
}

/**
 * Sends a game event from the server once the response has left (`after`), so statistics never slow a request down. Call it
 * after the write the event describes, never from the modifier of `updateGame`, which runs again when it loses a race.
 *
 * - `distinctId` is the player's id of this game: a hash of the secret in their `<slug>_player` cookie (`player-id.ts`), never the
 *   secret itself. Nothing more is stored on their device for it, and the events carry no name, no chat text and no table code.
 *   Without a player, nothing is sent.
 * - Never throws: a callback that cannot be scheduled is logged and the game goes on. Without a PostHog configuration `track`
 *   does nothing.
 * - The event carries the PostHog session of the request's browser (`$session_id`), when it sent one, so it shows in that session's replay. `session: "none"` leaves it out: for an event that names another player than the one who asked (the
 *   host's `game_started`, sent from the last player's "ready"), or nobody.
 */
export function trackAfter<E extends keyof ServerEvents>(event: E, distinctId: string | null, properties: ServerEvents[E], { session = "own" }: { session?: SessionLink } = {}): void {
  if (!distinctId) return
  try {
    if (session === "none") after(() => track(event, distinctId, properties, null))
    else {
      // Asked for now, while the request is in scope, and awaited once the response has left
      const sessionId = requestSession()
      after(async () => track(event, distinctId, properties, await sessionId))
    }
  } catch (error) {
    console.error(`[analytics] could not schedule ${event}`, error instanceof Error ? error.message : error)
  }
}

/**
 * Sends an event that no player carries (a sign-in, a table that went, feedback): its identifier is made for it and used once, so nothing in PostHog ties it to another event, a device or a person. Same rules as `trackAfter`: it
 * leaves once the response has, and it never throws.
 */
export function trackAnonymously<E extends keyof ServerEvents>(event: E, properties: ServerEvents[E]): void {
  trackAfter(event, randomUUID(), properties, { session: "none" })
}

/** Who sits at a seat, for their person in PostHog: a member by their handle (`Alex#0042`), their account and their profile, a guest by the nickname they typed. A member's seat without a tag (no profile in the database yet) is named like a guest's, with their account. */
export function personOf(sitter: { profile: { nickname: string; tag?: number }; memberId: string | null }): PlayerPerson {
  const { nickname, tag } = sitter.profile
  if (sitter.memberId && tag) {
    const handle = { nickname, tag }
    return { player_type: "member", username: handleText(handle), nickname, tag, member_id: sitter.memberId, profile_url: `${SITE_URL}${profilePath(handle)}` }
  }
  return { player_type: "guest", username: nickname, nickname }
}

/**
 * Names the person of a seat in PostHog (`personOf`) once the response has left, so that the owner can browse the players by the name the tables show. Sent whatever the visitor answered to the banner, like the server's events; the events
 * themselves still carry no name. Never throws.
 */
export function identifyAfter(slug: string, sitter: { id: string; profile: { nickname: string; tag?: number }; memberId: string | null }): void {
  if (!ANALYTICS_ENABLED) return
  try {
    const person = personOf(sitter)
    after(() => identifyPerson(sitter.id, person, slug))
  } catch (error) {
    console.error("[analytics] could not schedule the name of a player", error instanceof Error ? error.message : error)
  }
}

/** The routes a request is told apart by, apart from creating a table, reading one and the feedback; the others are the ones a game adds. */
const NAMED_ROUTES: readonly GameRoute[] = ["join", "leave", "action", "chat", "options", "pause", "ready", "replay", "restart", "resume", "settings", "start", "takeover"]

/**
 * Which game route a request is for, from its address: `/api/<game>/games` (`create`), `/api/<game>/games/<code>` (`read`), `/api/<game>/games/<code>/<route>` and `/api/<game>/feedback`. Null for any other address. Only the name of the route is taken, never the code of the table.
 */
export function gameRouteOf(url: string): GameRoute | null {
  let segments: string[]
  try {
    segments = new URL(url).pathname.split("/").filter(Boolean)
  } catch {
    return null
  }
  if (segments[0] !== "api" || segments.length < 3) return null
  if (segments[2] === "feedback") return segments.length === 3 ? "feedback" : null
  if (segments[2] !== "games") return null
  if (segments.length === 3) return "create"
  if (segments.length === 4) return "read"
  if (segments.length !== 5) return null
  return NAMED_ROUTES.find((route) => route === segments[4]) ?? "other"
}

/** The codes of requests that no player really made, or that are noise: a table that is not there, a player who is not known, a body that is not one, the rate limit. They are bots and stale tabs, not what the event is for. */
const QUIET_CODES: ReadonlySet<string> = new Set(["TOO_MANY_REQUESTS", "GAME_NOT_FOUND", "UNKNOWN_PLAYER", "INVALID_REQUEST", "FORBIDDEN", "CROSS_ORIGIN"])

/** No more than this many refusals leave a server instance in a minute, so that a flood of bad requests cannot fill the plan with errors. */
export const REFUSALS_PER_MINUTE = 6

const refusals = { minute: -1, count: 0 }

function underTheCap(now: number): boolean {
  const minute = Math.floor(now / 60_000)
  if (refusals.minute !== minute) {
    refusals.minute = minute
    refusals.count = 0
  }
  refusals.count += 1
  return refusals.count <= REFUSALS_PER_MINUTE
}

/**
 * Tells PostHog that a game route refused a request or failed (`game_route_error`): which route, the error code and the HTTP status, never what was sent. `args` are the arguments the route was called with (the request and the game it is for): a route that
 * is not a game's says nothing. Called by `handle`, for every error it answers. Never throws.
 */
export function reportRefusal(args: readonly unknown[], code: string, status: number, { enabled = ANALYTICS_ENABLED, now = Date.now() }: { enabled?: boolean; now?: number } = {}): void {
  if (!enabled || QUIET_CODES.has(code)) return
  try {
    const [request, context] = args
    if (!(request instanceof Request)) return
    const slug = (context as { game?: { slug?: unknown } } | null | undefined)?.game?.slug
    const route = gameRouteOf(request.url)
    if (typeof slug !== "string" || route === null || !underTheCap(now)) return
    trackAnonymously("game_route_error", { game: slug, route, code: errorCodeOf(code), status })
  } catch (error) {
    console.error("[analytics] could not report a refusal", error instanceof Error ? error.message : error)
  }
}

/**
 * The group a table is played by: a hash of the player ids seated at it, sorted, so that the same people at another table of the same game (a new table, the same devices) are the same group. The ids are already the events' distinct ids, hashes
 * of a random cookie, so the group says nothing more about anyone; it is never the table's code. Lets the project count the groups that play and see which of them come back. Absent for a table of one.
 */
export function groupOf(slug: string, players: readonly { id: string }[]): GroupId | undefined {
  if (players.length < 2) return undefined
  const ids = players.map((player) => player.id).sort()
  return groupIdOf(createHash("sha256").update(`${slug}:${ids.join(",")}`).digest("hex").slice(0, 16)) ?? undefined
}

/**
 * What `game_finished` says about a table that has just reached `over`. Both numbers are approximations, flagged as such: a table
 * stores no start date and no move counter, so the duration is the time since the table was created (`created_at` survives the
 * rematches, so it also counts the lobby and the earlier rounds) and the moves are `version`, which every write bumps (joins,
 * options and votes too). A precise value needs columns. The duration is left out when the row has no usable dates.
 */
export function gameFinishedProperties(
  slug: string,
  row: Pick<GameRow, "players" | "version" | "created_at" | "updated_at">,
): ServerEvents["game_finished"] {
  const seconds = Math.round((Date.parse(row.updated_at ?? "") - Date.parse(row.created_at ?? "")) / 1000)
  const group = groupOf(slug, row.players)
  return {
    game: slug,
    ...(group ? { group } : {}),
    ...(Number.isFinite(seconds) && seconds >= 0 ? { duration_s: seconds } : {}),
    players: row.players.length,
    moves_count: row.version,
    ended_by: "natural",
    approximate: true,
  }
}

/** `game_finished` for the player whose request ended the game (a move, or a takeover that played the last turn); `session: "none"` when the player it names is not the one who asked (a clock that ran out, played by whoever looked at the table). */
export function trackGameFinished(slug: string, row: Parameters<typeof gameFinishedProperties>[1], distinctId: string | null, options: { session?: SessionLink } = {}): void {
  trackAfter("game_finished", distinctId, gameFinishedProperties(slug, row), options)
}
