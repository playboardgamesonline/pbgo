import { describe, expect, it } from "vitest"
import { EDITORIAL_QUERY, activeAnnouncements, parseEditorial, readEditorial, type Announcement } from "./editorial"
import { PLATFORM_DATASET, PLATFORM_PROJECT_ID, SANITY_API_VERSION, SanityError } from "./sanity"
import { groqSanity, sanityFailure } from "./testing"

const announcement = (overrides: Partial<Announcement> = {}): Announcement => ({
  id: "a",
  title: "A title",
  message: "A message",
  tone: "info",
  link: null,
  game: null,
  dismissible: true,
  startsAt: null,
  endsAt: null,
  ...overrides,
})

/** A fake `fetch` that answers with `body` (or with a failure), and remembers what it was asked. */
function fakeFetch(answer: { status?: number; body: unknown }) {
  const calls: Array<{ url: URL; init: RequestInit }> = []
  const fetcher = (async (input: string | URL | Request, init?: RequestInit) => {
    calls.push({ url: new URL(String(input)), init: init ?? {} })
    return new Response(JSON.stringify(answer.body), { status: answer.status ?? 200, headers: { "content-type": "application/json" } })
  }) as typeof fetch
  return { fetch: fetcher, calls }
}

describe("the request", () => {
  it("is one GET of the public API of the platform's project, through its CDN, on the published documents, with the query", async () => {
    const sanity = fakeFetch({ body: { result: { announcements: [] } } })
    await readEditorial({ fetch: sanity.fetch })
    expect(sanity.calls).toHaveLength(1)
    const [call] = sanity.calls
    expect(call?.url.origin).toBe(`https://${PLATFORM_PROJECT_ID}.apicdn.sanity.io`)
    expect(call?.url.pathname).toBe(`/v${SANITY_API_VERSION}/data/query/${PLATFORM_DATASET}`)
    expect(call?.url.searchParams.get("perspective")).toBe("published")
    expect(call?.url.searchParams.get("query")).toBe(EDITORIAL_QUERY)
    expect(call?.init.method).toBe("GET")
    expect(call?.init.headers).toEqual({ Accept: "application/json" })
    expect(call?.init.signal).toBeInstanceOf(AbortSignal)
  })

  it("carries the options of the caller (Next's cache) without letting them change the method", async () => {
    const sanity = fakeFetch({ body: { result: { announcements: [] } } })
    await readEditorial({ fetch: sanity.fetch, init: { method: "POST", next: { revalidate: 600, tags: ["editorial"] } } as RequestInit })
    expect(sanity.calls[0]?.init).toMatchObject({ method: "GET", next: { revalidate: 600, tags: ["editorial"] } })
  })

  it("throws a SanityError, with no address in it, when Sanity cannot be reached", async () => {
    const error = await readEditorial({
      fetch: (async () => {
        throw new TypeError("fetch failed https://secret.example/x")
      }) as typeof fetch,
    }).catch((e: unknown) => e)
    expect(error).toBeInstanceOf(SanityError)
    expect(error).toMatchObject({ status: 0, message: "The platform's Sanity project could not be reached (TypeError)" })
    expect(String((error as Error).message)).not.toContain("secret.example")
  })

  it("throws what Sanity says when it refuses, and when it answers with something else", async () => {
    const refused = await readEditorial({ fetch: fakeFetch(sanityFailure(400, "query parse error")).fetch }).catch((e: unknown) => e)
    expect(refused).toMatchObject({ status: 400, message: "Sanity answered 400: query parse error" })
    for (const body of [{ result: null }, { result: {} }, { result: { announcements: {} } }, "text"]) {
      const odd = await readEditorial({ fetch: fakeFetch({ body }).fetch }).catch((e: unknown) => e)
      expect(odd, JSON.stringify(body)).toBeInstanceOf(SanityError)
    }
  })
})

describe("the query, run by a real GROQ engine over documents as the Studio stores them", () => {
  const dataset = [
    { _id: "game-courtisans", _type: "game", slug: { _type: "slug", current: "courtisans" } },
    {
      _id: "announcement-1",
      _type: "announcement",
      title: "Maintenance",
      message: "A short break tonight.",
      tone: "alert",
      startsAt: "2026-11-07T10:00:00Z",
      endsAt: "2026-11-08T10:00:00Z",
      link: { url: "https://example.com/status", label: "Status" },
      dismissible: false,
      game: { _type: "reference", _ref: "game-courtisans" },
    },
    { _id: "drafts.announcement-2", _type: "announcement", title: "A draft", message: "Not published", tone: "info" },
  ]
  const fetcher = ((input: string | URL | Request, init?: RequestInit) => Promise.resolve(groqSanity(dataset)(new URL(String(input)), init ?? {}))) as typeof fetch

  it("reads the published announcements with their link and the slug of their game, and leaves a draft out", async () => {
    const { announcements } = await readEditorial({ fetch: fetcher })
    expect(announcements).toEqual([
      {
        id: "announcement-1",
        title: "Maintenance",
        message: "A short break tonight.",
        tone: "alert",
        link: { url: "https://example.com/status", label: "Status" },
        game: "courtisans",
        dismissible: false,
        startsAt: "2026-11-07T10:00:00Z",
        endsAt: "2026-11-08T10:00:00Z",
      },
    ])
  })
})

describe("parseEditorial", () => {
  const parse = (announcements: unknown[]) => parseEditorial({ announcements })

  it("leaves out an announcement with no title or no message, or that is not a document", () => {
    const parsed = parse([{ _id: "1", title: "Ok", message: "Ok" }, { _id: "2", title: "", message: "x" }, { _id: "3", title: "x", message: "  " }, { title: "x", message: "x" }, null, "text"])
    expect(parsed.announcements.map((a) => a.id)).toEqual(["1"])
  })

  it("takes the tone info for a tone it does not know, and keeps a link only when it is http(s)", () => {
    const [a, b, c] = parse(
      [
        { _id: "1", title: "t", message: "m", tone: "bright", link: { url: "javascript:alert(1)", label: "x" } },
        { _id: "2", title: "t", message: "m", tone: "success", link: { url: "https://example.com", label: "  Go  there " } },
        { _id: "3", title: "t", message: "m", link: { url: "https://example.com" } },
      ]
    ).announcements
    expect(a).toMatchObject({ tone: "info", link: null })
    expect(b).toMatchObject({ tone: "success", link: { url: "https://example.com", label: "Go there" } })
    expect(c?.link).toEqual({ url: "https://example.com", label: "Read more" })
  })

  it("can be dismissed unless the Studio says it cannot, and keeps only dates that exist", () => {
    const [a, b] = parse(
      [
        { _id: "1", title: "t", message: "m" },
        { _id: "2", title: "t", message: "m", dismissible: false, startsAt: "2026-11-07T10:00:00Z", endsAt: "not a date" },
      ]
    ).announcements
    expect(a).toMatchObject({ dismissible: true, startsAt: null, endsAt: null })
    expect(b).toMatchObject({ dismissible: false, startsAt: "2026-11-07T10:00:00Z", endsAt: null })
  })

})

describe("what the home shows", () => {
  const now = new Date("2026-11-07T12:00:00Z")

  it("shows an announcement whose time has come and not gone, and one with no time", () => {
    const list = [
      announcement({ id: "none" }),
      announcement({ id: "now", startsAt: "2026-11-07T10:00:00Z", endsAt: "2026-11-08T10:00:00Z" }),
      announcement({ id: "later", startsAt: "2026-11-07T13:00:00Z" }),
      announcement({ id: "gone", startsAt: "2026-11-01T00:00:00Z", endsAt: "2026-11-07T11:59:59Z" }),
      announcement({ id: "open-start", endsAt: "2026-11-07T12:00:00Z" }),
    ]
    expect(activeAnnouncements(list, now).map((a) => a.id)).toEqual(["none", "now", "open-start"])
  })

})
