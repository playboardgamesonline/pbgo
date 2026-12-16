import { createHmac } from "node:crypto"
import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
vi.mock("../../../../server/rate-limit", () => ({ rateLimit: async () => {} }))
vi.mock("@pbgo/analytics/server", () => ({ track: () => {} }))

import type { MailMessage } from "../../../../lib/mail-layout"
import { authMailRoute } from "./route"

const SITE = { siteName: "PBGO", contact: "hey@x.app", origin: "https://x.app", from: "PBGO <no-reply@x.app>", supabaseUrl: "https://ref.supabase.co" }
const KEY = Buffer.from("a secret of thirty-two bytes!!!!").toString("base64")
const SECRET = `v1,whsec_${KEY}`

const signed = (body: string, key = KEY, timestamp = Math.floor(Date.now() / 1000), url = "https://x.app/api/hub/auth-mail") => {
  const signature = createHmac("sha256", Buffer.from(key, "base64")).update(`msg_1.${timestamp}.${body}`).digest("base64")
  return new Request(url, { method: "POST", body, headers: { "webhook-id": "msg_1", "webhook-timestamp": String(timestamp), "webhook-signature": `v1,${signature}` } })
}
const SIGNUP = JSON.stringify({ user: { email: "a@b.co", user_metadata: { pbgo_locale: "de" } }, email_data: { token: "654321", token_hash: "h", email_action_type: "signup", site_url: "https://x.app" } })

describe("POST /api/hub/auth-mail", () => {
  it("sends the e-mail Supabase asks for when the call is signed with the hook's secret", async () => {
    const sent: MailMessage[] = []
    const route = authMailRoute(SITE, { env: { SUPABASE_AUTH_HOOK_SECRET: SECRET }, send: async (mail) => (sent.push(mail), "sent") })
    const response = await route(signed(SIGNUP))
    expect(response.status).toBe(200)
    expect(sent.map((m) => [m.to, m.template, m.variables.code])).toEqual([["a@b.co", "confirm-signup", "654321"]])
    expect(sent[0]!.variables.title).toBe("Bestätige deine E-Mail-Adresse")
  })

  it("refuses a call that is not signed with the secret, or too old, and sends nothing", async () => {
    const send = vi.fn()
    const route = authMailRoute(SITE, { env: { SUPABASE_AUTH_HOOK_SECRET: SECRET }, send })
    expect((await route(signed(SIGNUP, Buffer.from("another key").toString("base64")))).status).toBe(401)
    expect((await route(signed(SIGNUP, KEY, Math.floor(Date.now() / 1000) - 3600))).status).toBe(401)
    expect(send).not.toHaveBeenCalled()
  })

  it("answers the preview project, signed with its own secret, with the links of that project", async () => {
    const PREVIEW = Buffer.from("the preview project's secret!!!!").toString("base64")
    const sent: MailMessage[] = []
    const route = authMailRoute(SITE, { env: { SUPABASE_AUTH_HOOK_SECRET: SECRET, SUPABASE_PREVIEW_AUTH_HOOK_SECRET: `v1,whsec_${PREVIEW}` }, send: async (mail) => (sent.push(mail), "sent") })
    const change = JSON.stringify({ user: { email: "a@b.co", new_email: "c@d.co" }, email_data: { token_hash: "h", email_action_type: "email_change" } })
    const now = Math.floor(Date.now() / 1000)
    expect((await route(signed(change, PREVIEW, now, "https://x.app/api/hub/auth-mail?project=abcdefghijklmnopqrst"))).status).toBe(200)
    expect(sent[0]!.variables.link).toContain("https://abcdefghijklmnopqrst.supabase.co/auth/v1/verify?token=h")
    // Its secret without a project, or with something that is not one, is refused
    expect((await route(signed(change, PREVIEW))).status).toBe(401)
    expect((await route(signed(change, PREVIEW, now, "https://x.app/api/hub/auth-mail?project=evil.example.com/x"))).status).toBe(401)
  })

  it("is unavailable without the secret, and says so when Loops refuses the e-mail", async () => {
    expect((await authMailRoute(SITE, { env: {}, send: vi.fn() })(signed(SIGNUP))).status).toBe(503)
    expect((await authMailRoute(SITE, { env: { SUPABASE_AUTH_HOOK_SECRET: SECRET }, send: async () => "failed" })(signed(SIGNUP))).status).toBe(502)
  })

  it("answers a kind of e-mail the site does not use without sending it", async () => {
    const send = vi.fn()
    const body = JSON.stringify({ user: { email: "a@b.co" }, email_data: { email_action_type: "recovery", token_hash: "h" } })
    expect((await authMailRoute(SITE, { env: { SUPABASE_AUTH_HOOK_SECRET: SECRET }, send })(signed(body))).status).toBe(200)
    expect(send).not.toHaveBeenCalled()
  })
})
