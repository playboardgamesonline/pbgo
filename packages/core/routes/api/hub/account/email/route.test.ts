import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  account: null as { id: string; email: string | null; nickname: string } | null,
  jar: new Map<string, { value: string; options?: Record<string, unknown> }>(),
  available: true,
  sent: "sent" as "sent" | "logged" | "unavailable" | "failed",
  sendMail: vi.fn(),
  update: vi.fn(),
}))

vi.mock("server-only", () => ({}))
vi.mock("next/server", () => ({ after: () => {} }))
vi.mock("@pbgo/analytics/server", () => ({ track: async () => {} }))
vi.mock("../../../../../server/player", () => ({ getPlayerId: async () => null }))
vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (mocks.jar.has(name) ? { name, value: mocks.jar.get(name)!.value } : undefined),
    set: (name: string, value: string, options?: Record<string, unknown>) => void mocks.jar.set(name, { value, options }),
    delete: (cookie: string | { name: string }) => void mocks.jar.delete(typeof cookie === "string" ? cookie : cookie.name),
  }),
}))
vi.mock("@pbgo/accounts/server", () => ({
  getAccount: async () => mocks.account,
  createAdminClient: () => ({ auth: { admin: { updateUserById: mocks.update } } }),
}))
vi.mock("../../../../../server/mail", () => ({ mailAvailable: () => mocks.available, sendMail: mocks.sendMail }))

import { setRateLimitStore } from "../../../../../server/rate-limit"
import { MemoryRateLimitStore } from "../../../../../server/rate-limiter"
import { EMAIL_CODE_COOKIE } from "../../../../../server/email-code"
import { addEmailRoute } from "./route"

const USER = "3f2b8c1e-5a47-4d0e-9b6a-1c2d3e4f5a6b"
const compose = vi.fn((input: { to: string; name: string; code: string }) => ({ to: input.to, template: "email-code" as const, variables: { greeting: input.name, code: input.code }, subject: input.code, text: input.code, html: input.code }))
const POST = addEmailRoute(compose)
const FIELDS = { email: "Ore@Example.com", password: "correct horse", confirm: "correct horse" }

const call = async (body: unknown, { origin, ip = "1.1.1.1" }: { origin?: string; ip?: string } = {}) => {
  const response = await POST(new Request("https://pbgo.test/api/hub/account/email", { method: "POST", headers: { "x-forwarded-for": ip, "content-type": "application/json", ...(origin ? { origin } : {}) }, body: JSON.stringify(body) }))
  return { status: response.status, body: (await response.json()) as { ok?: boolean; error?: string } }
}
/** The code of the last e-mail */
const lastCode = () => compose.mock.calls.at(-1)![0].code

beforeEach(() => {
  process.env.SUPABASE_SECRET_KEY = "sb_secret_test"
  mocks.account = { id: USER, email: null, nickname: "Oré" }
  mocks.jar.clear()
  mocks.available = true
  mocks.sent = "sent"
  mocks.sendMail.mockReset().mockImplementation(async () => mocks.sent)
  mocks.update.mockReset().mockResolvedValue({ data: {}, error: null })
  compose.mockClear()
  setRateLimitStore(new MemoryRateLimitStore())
  vi.spyOn(console, "warn").mockImplementation(() => {})
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe("adding an address to an account that has none", () => {
  it("sends a code to the address, keeps a signed cookie of it, and writes nothing", async () => {
    expect(await call({ intent: "send", ...FIELDS })).toEqual({ status: 200, body: { ok: true } })
    expect(compose).toHaveBeenCalledWith({ to: "Ore@Example.com", name: "Oré", language: "en", code: expect.stringMatching(/^[0-9]{6}$/) })
    const cookie = mocks.jar.get(EMAIL_CODE_COOKIE)!
    expect(cookie.value).not.toContain(lastCode())
    expect(cookie.options).toMatchObject({ httpOnly: true, secure: true, sameSite: "strict", path: "/api/hub/account/email", maxAge: 600 })
    expect(mocks.update).not.toHaveBeenCalled()
  })

  it("writes the address, confirmed, and the password once the code is right, and drops the cookie", async () => {
    await call({ intent: "send", ...FIELDS })
    expect(await call({ intent: "verify", ...FIELDS, code: lastCode() })).toEqual({ status: 200, body: { ok: true } })
    expect(mocks.update).toHaveBeenCalledWith(USER, { email: "ore@example.com", email_confirm: true, password: "correct horse" })
    expect(mocks.jar.has(EMAIL_CODE_COOKIE)).toBe(false)
  })

  it("refuses a wrong code, a code for another address, and no code sent", async () => {
    await call({ intent: "send", ...FIELDS })
    const code = lastCode()
    const other = code === "000000" ? "111111" : "000000"
    expect(await call({ intent: "verify", ...FIELDS, code: other })).toEqual({ status: 400, body: { error: "CODE_WRONG" } })
    expect(await call({ intent: "verify", ...FIELDS, email: "else@example.com", code })).toEqual({ status: 400, body: { error: "CODE_WRONG" } })
    expect(await call({ intent: "verify", ...FIELDS, code: "12" })).toEqual({ status: 400, body: { error: "CODE_WRONG" } })
    mocks.jar.clear()
    expect(await call({ intent: "verify", ...FIELDS, code })).toEqual({ status: 400, body: { error: "CODE_WRONG" } })
    expect(mocks.update).not.toHaveBeenCalled()
  })

  it("refuses a code whose ten minutes have passed", async () => {
    vi.useFakeTimers({ toFake: ["Date"] })
    vi.setSystemTime(new Date("2026-12-06T06:00:00Z"))
    await call({ intent: "send", ...FIELDS })
    vi.setSystemTime(new Date("2026-12-06T06:10:01Z"))
    expect(await call({ intent: "verify", ...FIELDS, code: lastCode() })).toEqual({ status: 410, body: { error: "CODE_EXPIRED" } })
    vi.useRealTimers()
  })

  it("says the address cannot be added when Supabase Auth refuses it (another account holds it)", async () => {
    await call({ intent: "send", ...FIELDS })
    mocks.update.mockResolvedValue({ data: null, error: { status: 500, message: "Error updating user" } })
    expect(await call({ intent: "verify", ...FIELDS, code: lastCode() })).toEqual({ status: 409, body: { error: "EMAIL_UNAVAILABLE" } })
  })

  it("refuses an account that has an address, a visitor who is not signed in, and another site", async () => {
    mocks.account = { id: USER, email: "ore@example.com", nickname: "Oré" }
    expect(await call({ intent: "send", ...FIELDS })).toEqual({ status: 409, body: { error: "HAS_EMAIL" } })
    mocks.account = null
    expect(await call({ intent: "send", ...FIELDS })).toEqual({ status: 401, body: { error: "NOT_SIGNED_IN" } })
    mocks.account = { id: USER, email: null, nickname: "Oré" }
    expect(await call({ intent: "send", ...FIELDS }, { origin: "https://evil.example" })).toEqual({ status: 403, body: { error: "CROSS_ORIGIN" } })
    expect(compose).not.toHaveBeenCalled()
  })

  it("judges the fields on the server", async () => {
    expect(await call({ intent: "send", ...FIELDS, email: "nope" })).toEqual({ status: 400, body: { error: "INVALID_EMAIL" } })
    expect(await call({ intent: "send", ...FIELDS, password: "short", confirm: "short" })).toEqual({ status: 400, body: { error: "INVALID_PASSWORD" } })
    expect(await call({ intent: "other", ...FIELDS })).toEqual({ status: 400, body: { error: "INVALID_REQUEST" } })
  })

  it("says when the e-mail cannot leave, and keeps no cookie", async () => {
    mocks.sent = "failed"
    expect(await call({ intent: "send", ...FIELDS })).toEqual({ status: 502, body: { error: "MAIL_FAILED" } })
    mocks.available = false
    expect(await call({ intent: "send", ...FIELDS })).toEqual({ status: 503, body: { error: "MAIL_UNAVAILABLE" } })
    expect(mocks.jar.has(EMAIL_CODE_COOKIE)).toBe(false)
  })

  it("sends five codes an hour from one address at most", async () => {
    for (let i = 0; i < 5; i++) expect((await call({ intent: "send", ...FIELDS })).status).toBe(200)
    expect(await call({ intent: "send", ...FIELDS })).toMatchObject({ status: 429 })
  })
})
