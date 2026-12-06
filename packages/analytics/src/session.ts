/**
 * The PostHog session of the browser that sent a request (`posthog.get_session_id()`), so that the server's events land in that session's replay (`$session_id`). Only a visitor who accepted has one to send: before that the browser sends
 * none and the server's events stay unlinked. Isomorphic: the browser writes the header, the server reads it.
 */
export const SESSION_HEADER = "x-posthog-session-id"

/** PostHog's session ids are UUIDs (v7). Anything else is dropped: the value comes from the browser and goes on to PostHog as is. */
const SESSION_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

/** The session id a request carries, or null when it carries none or one that is not a session id. */
export function sessionIdOf(value: string | null | undefined): string | null {
  return typeof value === "string" && SESSION_ID.test(value) ? value.toLowerCase() : null
}
