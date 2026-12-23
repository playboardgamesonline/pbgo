import type { PostHog } from "posthog-js"
import { isExcludedPath, type AnalyticsConfig } from "./config"
import type { Consent } from "./consent"
import type { ClientEvents } from "./events"
import { buildOptions } from "./options"
import { surveyCapture, type SurveyEvents } from "./survey"

/**
 * What the browser SDK is allowed to do right now: nothing is kept on the device ("anonymous", the state of a visitor who has
 * not answered or who refused), or it may keep its identifier and record the session ("accepted").
 */
type Mode = "anonymous" | "accepted"

/** Events asked for while the SDK is still loading are kept for it (a click right after the page opened); more is a page gone wrong. */
const MAX_QUEUED = 20

/** What the driver needs from the page, so a test hands in fakes instead of a window and a real SDK. */
export type DriverEnv = {
  /** Null without a valid key and host: the driver then does nothing at all. */
  config: AnalyticsConfig | null
  /** The address of the page, null on the server. */
  pathname(): string | null
  /** Loads the SDK. Rejects when it cannot (blocked, offline): analytics are then off for this page view, the page is unaffected. */
  load(): Promise<PostHog>
  /** Removes what the SDK left on the device (storage and cookies of this project). */
  forget(config: AnalyticsConfig): void
  warn(error: unknown): void
}

export type TrackOptions = {
  /** Sends at once instead of batching: for an event right before a full page load (a link to another root layout). */
  instant?: boolean
}

/**
 * Drives the browser SDK from the visitor's answer to the banner. Nothing here throws: the SDK, a blocked script or a refused
 * storage must never break a page.
 *
 * - The SDK is loaded (once, lazily) as soon as the answer is known to the page, on the pages that report (never the gamemaster
 *   or a preview). It starts in the mode the answer asks for, so an accepted visitor is recognised from the first event.
 * - Accepting later switches the SDK to its persistent storage and lets it record. Withdrawing switches it back to memory, drops
 *   its identifier and removes what it left on the device. A refusal never lets it store anything.
 * - Events asked for before the SDK is ready wait for it.
 */
export function createDriver(env: DriverEnv) {
  let client: PostHog | undefined
  let booting: Promise<void> | undefined
  let failed = false
  /** What the answer asks for. */
  let desired: Mode = "anonymous"
  /** What the SDK is set to. */
  let applied: Mode | undefined
  /** The player of the table on screen, identified once the SDK may keep an identity. */
  let pendingId: string | null = null
  /** What the person of `pendingId` says of itself (`$set`), also given to the feature flags at once: a signed-in member's `member_id`. */
  let pendingPerson: Record<string, string> | undefined
  let identified: string | null = null
  let queued: Array<(posthog: PostHog) => void> = []
  /** Who waits for the feature flags (`flag`): told once PostHog has answered, and each time it answers again. */
  const flagListeners = new Set<() => void>()
  const notifyFlags = () => flagListeners.forEach((listener) => listener())

  /** Sends an event now, or once the SDK is ready. Never throws. */
  function capture(event: string, properties: Record<string, unknown>, options: TrackOptions = {}): void {
    if (failed || !active()) return
    const send = (posthog: PostHog) => {
      try {
        posthog.capture(event, properties, options.instant ? { send_instantly: true } : undefined)
      } catch (error) {
        env.warn(error)
      }
    }
    if (client) send(client)
    else if (queued.length < MAX_QUEUED) queued.push(send)
  }

  /** The settings when this page reports, null when it does not (no configuration, the server, the gamemaster, a preview). */
  function active(): AnalyticsConfig | null {
    const pathname = env.pathname()
    if (!env.config || pathname === null || isExcludedPath(pathname)) return null
    return env.config
  }

  function boot(config: AnalyticsConfig): Promise<void> {
    return env
      .load()
      .then((posthog) => {
        // The visitor may have answered while the SDK was loading: the answer of now decides, not the one the load started with.
        const accepted = desired === "accepted"
        posthog.init(config.key, buildOptions(config, accepted))
        client = posthog
        applied = desired
        // What an earlier acceptance left on this device (it expired, or it was withdrawn in another tab) goes unless this one allows it.
        if (!accepted) env.forget(config)
        const waiting = queued
        queued = []
        for (const send of waiting) send(posthog)
        identifyIfReady()
        try {
          posthog.onFeatureFlags(notifyFlags)
        } catch (error) {
          env.warn(error)
        }
      })
      .catch((error: unknown) => {
        failed = true
        queued = []
        env.warn(error)
        // The SDK will not come: the flags are known to be off, and whoever waited for them hears it
        notifyFlags()
      })
  }

  function grant(posthog: PostHog): void {
    try {
      posthog.set_config({ persistence: "localStorage+cookie", disable_session_recording: false })
    } catch (error) {
      env.warn(error)
    }
    identifyIfReady()
  }

  /**
   * In this order: the recording stops, then the identifier moves to memory (which removes its stored copies), then `reset(true)`
   * draws a new anonymous one in memory and drops the device id too. The sweep is for what the SDK did not clean up itself.
   */
  function withdraw(posthog: PostHog, config: AnalyticsConfig): void {
    try {
      posthog.set_config({ disable_session_recording: true })
      posthog.set_config({ persistence: "memory" })
      posthog.reset(true)
    } catch (error) {
      env.warn(error)
    }
    identified = null
    env.forget(config)
  }

  function apply(): void {
    const config = active()
    if (!client || !config || applied === desired) return
    applied = desired
    if (desired === "accepted") grant(client)
    else withdraw(client, config)
  }

  function identifyIfReady(): void {
    if (!client || applied !== "accepted" || pendingId === null || identified === pendingId) return
    try {
      if (pendingPerson) {
        client.identify(pendingId, pendingPerson)
        // A new person's properties reach PostHog's flags only once its events are processed: given here, a flag that targets them answers on this page
        client.setPersonPropertiesForFlags(pendingPerson)
      } else client.identify(pendingId)
      identified = pendingId
    } catch (error) {
      env.warn(error)
    }
  }

  return {
    /** Follows the answer of the banner (null: not answered yet). Starts the SDK the first time; safe to call again and again. */
    sync(consent: Consent | null): void {
      desired = consent?.choice === "accepted" ? "accepted" : "anonymous"
      const config = active()
      if (!config) return
      booting ??= boot(config)
      apply()
    },

    track<E extends keyof ClientEvents>(event: E, properties: ClientEvents[E], options: TrackOptions = {}): void {
      capture(event, properties, options)
    },

    /**
     * Sends an answer to one of the site's surveys (`survey.ts`), in the shape PostHog Surveys reads (`surveyCapture`). Apart from `track` because an answer may hold a sentence the player chose to write us, which no event may: the
     * same consent applies, and the same pages stay out.
     */
    survey<E extends keyof SurveyEvents>(event: E, properties: SurveyEvents[E]): void {
      capture(event, surveyCapture(event, properties))
    },

    /**
     * The PostHog session of this page (`get_session_id()`), for the server to tie its events to the replay: only once the visitor accepted, since a visitor who did not is never recorded. Null before the SDK is ready, without consent, or when
     * the SDK has none.
     */
    sessionId(): string | null {
      if (!client || applied !== "accepted" || !active()) return null
      try {
        const id = client.get_session_id()
        return typeof id === "string" && id !== "" ? id : null
      } catch (error) {
        env.warn(error)
        return null
      }
    },

    /**
     * Whether a feature flag of PostHog (`flags.ts`) is on for this visitor: null while PostHog has not answered (the SDK is loading, or its request is on its way), then true or false. Off (false) where the page does not report (no
     * configuration, the gamemaster, a preview) and where the SDK cannot load (blocked): a feature behind a flag never shows by default. Flags are asked for whatever the visitor answered to the banner, under the
     * anonymous identifier of the page when they did not accept (nothing is kept on the device for it).
     */
    flag(key: string): boolean | null {
      if (failed || !active()) return false
      if (!client) return null
      try {
        const value = client.isFeatureEnabled(key)
        return value === undefined ? null : value
      } catch (error) {
        env.warn(error)
        return false
      }
    },

    /** Calls `listener` whenever the answer of `flag` may have changed; the return stops it. */
    onFlags(listener: () => void): () => void {
      flagListeners.add(listener)
      return () => flagListeners.delete(listener)
    },

    /**
     * Ties the events of a visitor who accepted to the player they are at this table. The id is the one the server already uses
     * for its own events (the player id of the game, which the table gives as `meId`), so the two sides line up. Held until the
     * visitor accepts. On the hub, a signed-in member is identified by their account's id, with `person` saying it (`member_id`), so that a
     * feature flag that targets their account answers on every page, not only once they sat at a table.
     */
    identify(id: string, person?: Record<string, string>): void {
      pendingId = id
      pendingPerson = person
      identifyIfReady()
    },
  }
}

export type Driver = ReturnType<typeof createDriver>
