import { currentSessionId } from "./browser"
import { SESSION_HEADER } from "./session"

/**
 * The header that tells the server which PostHog session sent a request (`SESSION_HEADER`), to spread into a `fetch` of the site's own API. Empty when there is none to tell: on the server, before the SDK is ready, or for a visitor who did not
 * accept.
 */
export function sessionHeaders(): Record<string, string> {
  if (typeof window === "undefined") return {}
  const id = currentSessionId()
  return id ? { [SESSION_HEADER]: id } : {}
}
