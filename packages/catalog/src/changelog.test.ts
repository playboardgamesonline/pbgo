import { describe, expect, it } from "vitest"
import { CHANGELOG_QUERY, inLanguage, parseChangelog, readChangelog } from "./changelog"
import { PLATFORM_DATASET, PLATFORM_PROJECT_ID, SANITY_API_VERSION, SanityError } from "./sanity"
import { groqSanity, sanityFailure } from "./testing"

/** A fake `fetch` that answers with `body`, and remembers what it was asked. */
function fakeFetch(answer: { status?: number; body: unknown }) {
  const calls: Array<{ url: URL; init: RequestInit }> = []
  const fetcher = (async (input: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: new URL(String(input)), init: init ?? {} })
    return new Response(JSON.stringify(answer.body), { status: answer.status ?? 200, headers: { "content-type": "application/json" } })
  }) as typeof fetch
  return { fetch: fetcher, calls }
}

/** The rows of a translated field, as the Studio stores them. */
const rows = (kind: string, texts: Record<string, string>) => Object.entries(texts).map(([language, value]) => ({ _key: language, _type: `internationalizedArray${kind}Value`, language, value }))

describe("the request", () => {
  it("is one GET of the public API of the platform's project, through its CDN, on the published documents, with the query", async () => {
    const sanity = fakeFetch({ body: { result: [] } })
    await readChangelog({ fetch: sanity.fetch, init: { method: "POST", next: { revalidate: 600, tags: ["changelog"] } } as RequestInit })
    const [call] = sanity.calls
    expect(call?.url.origin).toBe(`https://${PLATFORM_PROJECT_ID}.apicdn.sanity.io`)
    expect(call?.url.pathname).toBe(`/v${SANITY_API_VERSION}/data/query/${PLATFORM_DATASET}`)
    expect(call?.url.searchParams.get("perspective")).toBe("published")
    expect(call?.url.searchParams.get("query")).toBe(CHANGELOG_QUERY)
    expect(call?.init).toMatchObject({ method: "GET", next: { revalidate: 600, tags: ["changelog"] } })
  })

  it("throws a SanityError when Sanity cannot be reached, refuses or answers with something else", async () => {
    const unreachable = await readChangelog({ fetch: (async () => Promise.reject(new TypeError("fetch failed"))) as typeof fetch }).catch((e: unknown) => e)
    expect(unreachable).toMatchObject({ status: 0, message: "The platform's Sanity project could not be reached (TypeError)" })
    expect(await readChangelog({ fetch: fakeFetch(sanityFailure(400, "query parse error")).fetch }).catch((e: unknown) => e)).toMatchObject({ status: 400 })
    for (const body of [{ result: null }, { result: {} }, "text"]) expect(await readChangelog({ fetch: fakeFetch({ body }).fetch }).catch((e: unknown) => e)).toBeInstanceOf(SanityError)
  })
})

describe("the query, run by a real GROQ engine over documents as the Studio stores them", () => {
  const dataset = [
    { _id: "old", _type: "changelogEntry", _createdAt: "2026-12-13T20:00:00Z", date: "2026-12-13", hello: rows("String", { en: "Hi!" }), text: rows("Paragraph", { en: "We're open." }), bye: rows("String", { en: "See you." }) },
    {
      _id: "new",
      _type: "changelogEntry",
      _createdAt: "2026-12-15T20:00:00Z",
      date: "2026-12-15",
      hello: rows("String", { en: "Good evening!", fr: "Bonsoir !" }),
      text: rows("Paragraph", { en: "New transitions.\nAnd dragging.", fr: "De nouvelles transitions." }),
      bye: rows("String", { en: "See you soon!", fr: "À très vite !" }),
    },
    { _id: "drafts.next", _type: "changelogEntry", date: "2026-12-16", text: rows("Paragraph", { en: "Not yet." }) },
    { _id: "undated", _type: "changelogEntry", text: rows("Paragraph", { en: "No day." }) },
  ]
  const fetcher = ((input: string | URL | Request, init?: RequestInit) => Promise.resolve(groqSanity(dataset)(new URL(String(input)), init ?? {}))) as typeof fetch

  it("reads the published entries with a day, the newest first, each in every language it has, one paragraph each", async () => {
    const entries = await readChangelog({ fetch: fetcher })
    expect(entries).toEqual([
      { id: "2026-12-15", date: "2026-12-15", hello: { en: "Good evening!", fr: "Bonsoir !" }, text: { en: "New transitions. And dragging.", fr: "De nouvelles transitions." }, bye: { en: "See you soon!", fr: "À très vite !" } },
      { id: "2026-12-13", date: "2026-12-13", hello: { en: "Hi!" }, text: { en: "We're open." }, bye: { en: "See you." } },
    ])
  })
})

describe("parseChangelog", () => {
  it("leaves out an entry with no real day or no English text", () => {
    const parsed = parseChangelog([
      { date: "2026-12-15", text: [{ language: "en", value: "Ok" }] },
      { date: "2026-02-30", text: [{ language: "en", value: "Ok" }] },
      { date: "2026-12-14", text: [{ language: "fr", value: "Seulement en français" }] },
      { date: "2026-12-13", text: [{ language: "en", value: "   " }] },
      null,
    ])
    expect(parsed.map((e) => e.id)).toEqual(["2026-12-15"])
  })

  it("gives a second entry of a day an anchor of its own, and keeps the first row of a language", () => {
    const parsed = parseChangelog([
      { date: "2026-12-15", text: [{ language: "en", value: "One" }, { language: "en", value: "Two" }] },
      { date: "2026-12-15", text: [{ language: "en", value: "Three" }] },
    ])
    expect(parsed.map((e) => [e.id, e.text.en])).toEqual([["2026-12-15", "One"], ["2026-12-15-2", "Three"]])
  })
})

describe("inLanguage", () => {
  it("reads a language, else English", () => {
    expect(inLanguage({ en: "Hello", fr: "Bonjour" }, "fr")).toBe("Bonjour")
    expect(inLanguage({ en: "Hello" }, "ja")).toBe("Hello")
    expect(inLanguage({}, "ja")).toBe("")
  })
})
