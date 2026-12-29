import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

const table = vi.hoisted(() => ({ member_ids: {} as Record<string, string>, settings: {} as Record<string, unknown>, reads: 0 }))
vi.mock("./supabase", () => ({
  supabaseAdmin: () => {
    table.reads += 1
    const query = { select: () => query, eq: () => query, maybeSingle: async () => ({ data: { member_ids: table.member_ids }, error: null }) }
    return { from: () => query }
  },
}))
vi.mock("./table-settings", () => ({ readTableSettingsOf: async () => table.settings }))

import { announceGame, sendSlack, slackWebhook } from "./slack"

const HOOK = "https://hooks.slack.com/services/T000/B000/abc123"
const env = { SLACK_GAMES_WEBHOOK_URL: HOOK }
const game = { slug: "skyjo", name: "Skyjo" }
const row = { code: "ABC123", players: [{ id: "a", nickname: "Marly" }, { id: "b", nickname: "Sam" }] }

describe("slackWebhook", () => {
  it("takes an address of Slack's webhooks and nothing else", () => {
    expect(slackWebhook("games", env)).toBe(HOOK)
    expect(slackWebhook("signups", env)).toBeNull()
    expect(slackWebhook("games", { SLACK_GAMES_WEBHOOK_URL: "https://evil.test/services/T/B/x" })).toBeNull()
    expect(slackWebhook("games", { SLACK_GAMES_WEBHOOK_URL: "https://hooks.slack.com.evil.test/services/T/B/x" })).toBeNull()
  })
})

describe("sendSlack", () => {
  it("posts the text to the channel's webhook", async () => {
    const fetcher = vi.fn(async () => new Response("ok"))
    expect(await sendSlack("games", { text: "Hello" }, { fetcher: fetcher as unknown as typeof fetch, env })).toBe(true)
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe(HOOK)
    expect(JSON.parse(init.body as string)).toEqual({ text: "Hello", unfurl_links: false, unfurl_media: false })
  })

  it("sends nothing without a webhook", async () => {
    const fetcher = vi.fn()
    expect(await sendSlack("signups", { text: "Hello" }, { fetcher: fetcher as unknown as typeof fetch, env })).toBe(false)
    expect(fetcher).not.toHaveBeenCalled()
  })

  it("never throws, and logs neither the address nor the message", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {})
    const refused = vi.fn(async () => new Response("no", { status: 404 }))
    const broken = vi.fn(async () => { throw new TypeError(`fetch failed ${HOOK}`) })
    expect(await sendSlack("games", { text: "marly@example.com" }, { fetcher: refused as unknown as typeof fetch, env })).toBe(false)
    expect(await sendSlack("games", { text: "marly@example.com" }, { fetcher: broken as unknown as typeof fetch, env })).toBe(false)
    const said = JSON.stringify(log.mock.calls)
    expect(said).toContain("404")
    expect(said).not.toContain("hooks.slack.com")
    expect(said).not.toContain("marly")
    log.mockRestore()
  })
})

describe("announceGame", () => {
  const fetcher = vi.fn(async (_url: string, _init: RequestInit) => new Response("ok"))
  beforeEach(() => {
    fetcher.mockClear()
    table.member_ids = {}
    table.settings = {}
    table.reads = 0
    vi.stubGlobal("fetch", fetcher)
    vi.stubEnv("SLACK_GAMES_WEBHOOK_URL", HOOK)
    vi.stubEnv("GAMEMASTER_HIDDEN_MEMBERS", "owner-1")
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.unstubAllEnvs()
  })
  const sent = () => (JSON.parse(fetcher.mock.calls[0]![1].body as string) as { text: string }).text

  it("tells the game, who plays and where to watch, and names nobody", async () => {
    // "gone" left the table: the account is remembered and does not count
    table.member_ids = { a: "member-1", gone: "member-2" }
    table.settings = { ranked: true, visibility: "public" }
    await announceGame(game, row as never)
    expect(sent()).toContain("*Skyjo*: game started\n2 players (1 member, 1 guest)\nRanked, public table")
    expect(sent()).toContain("/gamemaster/skyjo/watch/ABC123|")
    expect(sent()).not.toContain("Marly")
  })

  it("says nothing of a table of the owner's own accounts", async () => {
    table.member_ids = { a: "owner-1" }
    await announceGame(game, row as never)
    expect(fetcher).not.toHaveBeenCalled()
  })

  it("reads nothing without a webhook", async () => {
    vi.stubEnv("SLACK_GAMES_WEBHOOK_URL", "")
    await announceGame(game, row as never)
    expect(table.reads).toBe(0)
    expect(fetcher).not.toHaveBeenCalled()
  })
})
