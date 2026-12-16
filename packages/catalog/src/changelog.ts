// The reader of the hub's changelog: the `changelogEntry` documents of the platform's Sanity project (docs/platform-sanity.md), the one source of `/changelog` and of the latest entries that About shows.
// Like `sanity.ts` it is a plain `fetch` of the project's public API, through its CDN: the dataset is public, so there is no token. Every language comes in one read, and the page picks its own (`inLanguage`).
// What a document says is cleaned before the hub uses it (one paragraph of printable text), and an entry that cannot be used (no real day, no English text) is left out: the changelog never breaks a page.

import { PLATFORM_DATASET, PLATFORM_PROJECT_ID, SANITY_API_VERSION, SanityError, dayOf, isRecord, nameOf, textOf, type SanityReadOptions } from "./sanity"

/** A text in each language it is written in, by the id of the language (`en`, `fr`, `en-GB`…); English is always there. */
export type ChangelogTexts = Readonly<Record<string, string>>

/** One day of the changelog: its greeting, what changed and its sign-off, each in the languages the Studio has them in. */
export type ChangelogEntry = {
  /** The anchor of the entry on `/changelog`: its day, followed by a number for a second entry of the same day (`2026-12-15-2`). */
  id: string
  /** The day, `YYYY-MM-DD`. */
  date: string
  hello: ChangelogTexts
  text: ChangelogTexts
  bye: ChangelogTexts
}

/** The published entries, the newest first, with every row of their translated fields. */
export const CHANGELOG_QUERY = `*[_type == "changelogEntry" && defined(date)] | order(date desc, _createdAt desc) {
  _id, date,
  "hello": hello[]{ language, value },
  "text": text[]{ language, value },
  "bye": bye[]{ language, value }
}`

/** The rows of a translated field as texts by language: one line of printable text each (`line`), an empty row and a second row of one language left out. */
function textsOf(raw: unknown, line: (value: unknown) => string): Record<string, string> {
  const texts: Record<string, string> = {}
  if (!Array.isArray(raw)) return texts
  for (const row of raw) {
    if (!isRecord(row) || typeof row.language !== "string" || row.language in texts) continue
    const value = line(row.value)
    if (value) texts[row.language] = value
  }
  return texts
}

/** A paragraph: printable text, every white space (a line break included) made one space, since an entry is one paragraph. */
const paragraphOf = (raw: unknown): string => textOf(raw).replace(/\s+/g, " ")

/** What a read makes of the answer's `result`: the entries that can be used, in the order the query gave them. */
export function parseChangelog(result: unknown): ChangelogEntry[] {
  if (!Array.isArray(result)) throw new SanityError("Sanity answered with something that is not a list of changelog entries", 200)
  const seen = new Map<string, number>()
  return result.flatMap((raw): ChangelogEntry[] => {
    if (!isRecord(raw)) return []
    const date = dayOf(raw.date)
    const text = textsOf(raw.text, paragraphOf)
    if (!date || !text.en) return []
    const count = (seen.get(date) ?? 0) + 1
    seen.set(date, count)
    return [{ id: count === 1 ? date : `${date}-${count}`, date, hello: textsOf(raw.hello, nameOf), text, bye: textsOf(raw.bye, nameOf) }]
  })
}

/** A text in a language: its own, else English (a language the Studio left empty reads English), else nothing. */
export const inLanguage = (texts: ChangelogTexts, language: string): string => texts[language] ?? texts.en ?? ""

const DEFAULT_TIMEOUT_MS = 5000
const MAX_MESSAGE_LENGTH = 200

/** One GET of the project's public API, through its CDN, on the published documents. Throws a `SanityError` when Sanity cannot be reached, refuses or answers with something else. */
export async function readChangelog(options: Pick<SanityReadOptions, "fetch" | "init" | "timeoutMs" | "projectId" | "dataset"> = {}): Promise<ChangelogEntry[]> {
  const projectId = options.projectId ?? PLATFORM_PROJECT_ID
  const dataset = options.dataset ?? PLATFORM_DATASET
  const doFetch = options.fetch ?? fetch
  const url = `https://${projectId}.apicdn.sanity.io/v${SANITY_API_VERSION}/data/query/${dataset}?perspective=published&query=${encodeURIComponent(CHANGELOG_QUERY)}`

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
  return parseChangelog(isRecord(payload) ? payload.result : null)
}
