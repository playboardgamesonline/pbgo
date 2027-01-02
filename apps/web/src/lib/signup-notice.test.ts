import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { Account } from "@pbgo/accounts"

vi.mock("server-only", () => ({}))
const auth = vi.hoisted(() => ({ metadata: {} as Record<string, unknown> }))
vi.mock("@pbgo/accounts/server", () => ({
  createAdminClient: () => ({
    auth: {
      admin: {
        getUserById: async (id: string) => ({ data: { user: { id, app_metadata: auth.metadata } }, error: null }),
        updateUserById: async (_id: string, { app_metadata }: { app_metadata: Record<string, unknown> }) => {
          auth.metadata = { ...auth.metadata, ...app_metadata }
          return { error: null }
        },
      },
    },
  }),
}))
vi.mock("@pbgo/core/server/dashboard", () => ({ hiddenMembers: () => new Set(["owner-1"]) }))
const slack = vi.hoisted(() => ({ on: true, sent: [] as string[] }))
vi.mock("@pbgo/core/server/slack", () => ({
  slackWebhook: () => (slack.on ? "https://hooks.slack.com/services/T/B/x" : null),
  sendSlack: async (_channel: string, { text }: { text: string }) => {
    slack.sent.push(text)
    return true
  },
}))

import { announceSignup, signupPage } from "./signup-notice"

const NOW = Date.parse("2026-12-30T10:00:00Z")
const account = { id: "member-1", email: "marly@example.com", provider: "google", createdAt: "2026-12-30T09:59:00Z", language: "fr", country: null } as Account

describe("signupPage", () => {
  it("keeps the page and drops the table, the member and the query", () => {
    expect(signupPage("/games?q=azul")).toBe("/games")
    expect(signupPage("/game/skyjo/ABC123")).not.toContain("ABC123")
    expect(signupPage("/player/Alex-0042")).not.toContain("Alex")
    expect(signupPage("/me/profile")).toBeNull()
  })

  it("names the game, one of six letters too, and never the code of its table", () => {
    expect(signupPage("/game/hanabi")).toBe("/game/hanabi")
    expect(signupPage("/fr/game/hanabi")).toBe("/fr/game/hanabi")
    expect(signupPage("/game/hanabi/new")).toBe("/game/hanabi/new")
    expect(signupPage("/game/hanabi/ABC123")).toBe("/game/hanabi/:code")
    expect(signupPage("/game/skull-king/ABC123")).toBe("/game/skull-king/:code")
    expect(signupPage("/hanabi/game/ABC123")).toBe("/hanabi/game/:code")
  })
})

describe("announceSignup", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: NOW })
    auth.metadata = {}
    slack.on = true
    slack.sent = []
  })
  afterEach(() => vi.useRealTimers())

  it("tells of a new member once, however many times the page is drawn", async () => {
    await announceSignup(account, { next: "/game/skyjo", name: "Marly" })
    await announceSignup(account, { next: "/game/skyjo", name: "Marly" })
    expect(slack.sent).toHaveLength(1)
    expect(slack.sent[0]).toContain("New member: Marly*\nE-mail: marly@example.com\nSigned up with: Google\nFrom the page: /game/skyjo\nLanguage: Français")
  })

  it("says nothing of an old account, of the owner's own, or without a webhook", async () => {
    await announceSignup({ ...account, createdAt: "2026-12-01T00:00:00Z" }, { next: "/", name: null })
    await announceSignup({ ...account, createdAt: null }, { next: "/", name: null })
    await announceSignup({ ...account, id: "OWNER-1" }, { next: "/", name: null })
    slack.on = false
    await announceSignup(account, { next: "/", name: null })
    expect(slack.sent).toEqual([])
    expect(auth.metadata).toEqual({})
  })
})
