// The reader of the platform's editorial for the signed-in home: the announcements of the platform's Sanity project (docs/platform-sanity.md), as `Announcement`s. The changelog is `changelog.ts`.
// Like `sanity.ts` it is a plain `fetch` of the project's public API, through its CDN: the dataset is public, so there is no token and nothing secret to read. What a document says is cleaned before the hub
// uses it (one line of printable text, a link that is http(s), a picture that is in the project's image CDN), and a document that cannot be used is left out: the editorial never breaks a page.

import { PLATFORM_DATASET, PLATFORM_PROJECT_ID, SANITY_API_VERSION, SanityError, isRecord, linkOf, nameOf, textOf, type SanityReadOptions } from "./sanity"

/** The tones of an announcement, as the Studio stores them (`platform/apps/studio/schemaTypes/constants.ts`). */
export const ANNOUNCEMENT_TONES = ["info", "success", "alert"] as const
export type AnnouncementTone = (typeof ANNOUNCEMENT_TONES)[number]

/** A message the hub shows for a while: a new game, a maintenance, a contest. */
export type Announcement = {
  id: string
  title: string
  message: string
  tone: AnnouncementTone
  /** Where "Read more" leads: an http(s) address with its label, or null. */
  link: { url: string; label: string } | null
  /** The slug of the game it is about, or null. */
  game: string | null
  dismissible: boolean
  /** When it is shown from and until (ISO), null when the Studio sets none. */
  startsAt: string | null
  endsAt: string | null
}

export type Editorial = { announcements: Announcement[] }

/** How many announcements the query asks for: the newest (the active ones are picked among them). */
const ANNOUNCEMENTS_ASKED = 20

/**
 * The published announcements, the newest first, with the slug of the game they point at. Which are shown now is decided by `activeAnnouncements` when the page is served, so that the answer of the CDN does not depend on the time.
 */
export const EDITORIAL_QUERY = `{
  "announcements": *[_type == "announcement"] | order(coalesce(startsAt, _createdAt) desc) [0...${ANNOUNCEMENTS_ASKED}] {
    _id, title, message, tone, startsAt, endsAt, dismissible,
    "link": link{ "url": url, label },
    "game": game->slug.current
  }
}`

/** A date and time (ISO) that exists, or null. */
const momentOf = (raw: unknown): string | null => (typeof raw === "string" && Number.isFinite(Date.parse(raw)) ? raw : null)

function announcementOf(raw: unknown): Announcement | null {
  if (!isRecord(raw)) return null
  const id = typeof raw._id === "string" ? raw._id : ""
  const title = nameOf(raw.title)
  const message = textOf(raw.message)
  if (!id || !title || !message) return null
  const url = isRecord(raw.link) ? linkOf(raw.link.url) : null
  const label = isRecord(raw.link) ? nameOf(raw.link.label) : ""
  return {
    id,
    title,
    message,
    tone: ANNOUNCEMENT_TONES.find((tone) => tone === raw.tone) ?? "info",
    link: url ? { url, label: label || "Read more" } : null,
    game: typeof raw.game === "string" && raw.game ? raw.game : null,
    dismissible: raw.dismissible !== false,
    startsAt: momentOf(raw.startsAt),
    endsAt: momentOf(raw.endsAt),
  }
}

/** What a read makes of the answer's `result`: the announcements that can be used, in the order the query gave them. */
export function parseEditorial(result: unknown): Editorial {
  if (!isRecord(result) || !Array.isArray(result.announcements)) throw new SanityError("Sanity answered with something that is not a list of announcements", 200)
  return { announcements: result.announcements.flatMap((raw) => announcementOf(raw) ?? []) }
}

const DEFAULT_TIMEOUT_MS = 5000
const MAX_MESSAGE_LENGTH = 200

/** One GET of the project's public API, through its CDN, on the published documents. Throws a `SanityError` when Sanity cannot be reached, refuses or answers with something else. */
export async function readEditorial(options: Pick<SanityReadOptions, "fetch" | "init" | "timeoutMs" | "projectId" | "dataset"> = {}): Promise<Editorial> {
  const projectId = options.projectId ?? PLATFORM_PROJECT_ID
  const dataset = options.dataset ?? PLATFORM_DATASET
  const doFetch = options.fetch ?? fetch
  const url = `https://${projectId}.apicdn.sanity.io/v${SANITY_API_VERSION}/data/query/${dataset}?perspective=published&query=${encodeURIComponent(EDITORIAL_QUERY)}`

  let response: Response
  try {
    response = await doFetch(url, { ...options.init, method: "GET", headers: { Accept: "application/json" }, signal: AbortSignal.timeout(options.timeoutMs ?? DEFAULT_TIMEOUT_MS) })
  } catch (error) {
    // Only the kind of failure (TimeoutError, TypeError…): nothing of the request is repeated
    throw new SanityError(`The platform's Sanity project could not be reached (${error instanceof Error ? error.name : "unknown error"})`, 0)
  }
  const payload: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const detail = isRecord(payload) && isRecord(payload.error) && typeof payload.error.description === "string" ? payload.error.description.slice(0, MAX_MESSAGE_LENGTH) : ""
    throw new SanityError(`Sanity answered ${response.status}${detail ? `: ${detail}` : ""}`, response.status)
  }
  return parseEditorial(isRecord(payload) ? payload.result : null)
}

/** The announcements to show at `now`: those whose time has come and not gone, in the order given (the newest first). One with no time is always shown. */
export function activeAnnouncements(announcements: readonly Announcement[], now: Date): Announcement[] {
  const moment = now.getTime()
  return announcements.filter((announcement) => (announcement.startsAt === null || Date.parse(announcement.startsAt) <= moment) && (announcement.endsAt === null || moment <= Date.parse(announcement.endsAt)))
}
