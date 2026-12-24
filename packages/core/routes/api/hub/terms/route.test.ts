import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const mocks = vi.hoisted(() => ({
  account: null as { id: string; email: string | null; createdAt: string | null } | null,
  hasAcceptedTerms: vi.fn(),
  acceptTerms: vi.fn(),
}))

vi.mock("server-only", () => ({}))
vi.mock("@pbgo/accounts/server", () => ({ getAccount: async () => mocks.account }))
vi.mock("../../../../server/terms", () => ({ hasAcceptedTerms: mocks.hasAcceptedTerms, acceptTerms: mocks.acceptTerms }))

import { TERMS_FROM, TERMS_REQUIRED_FROM, TERMS_VERSION } from "../../../../lib/terms"
import { setRateLimitStore } from "../../../../server/rate-limit"
import { MemoryRateLimitStore } from "../../../../server/rate-limiter"
import { GET, POST } from "./route"

const ANN = { id: "0b9f6a52-8c0e-4d6e-9d53-4a1d2f6a7c11", email: "ann@example.com", createdAt: "2026-12-01T10:00:00Z" }
const headers = { "x-forwarded-for": "1.1.1.1" }
const get = async () => {
  const response = await GET(new Request("http://localhost/api/hub/terms", { headers }))
  return { status: response.status, body: await response.json() }
}
const post = async (body: unknown, extra: Record<string, string> = {}) => {
  const response = await POST(new Request("http://localhost/api/hub/terms", { method: "POST", headers: { ...headers, ...extra }, body: JSON.stringify(body) }))
  return { status: response.status, body: await response.json() }
}
const YES = { version: TERMS_VERSION, locale: "fr" }

beforeEach(() => {
  vi.useFakeTimers({ now: Date.parse(TERMS_FROM) + 1000, toFake: ["Date"] })
  mocks.account = ANN
  mocks.hasAcceptedTerms.mockReset().mockResolvedValue(false)
  mocks.acceptTerms.mockReset().mockResolvedValue(undefined)
  setRateLimitStore(new MemoryRateLimitStore())
  vi.spyOn(console, "error").mockImplementation(() => {})
})
afterEach(() => vi.useRealTimers())

describe("GET /api/hub/terms", () => {
  it("asks a member who did not accept, who can answer later until the version applies", async () => {
    expect((await get()).body).toEqual({ version: TERMS_VERSION, due: true, required: false })
    vi.setSystemTime(Date.parse(TERMS_REQUIRED_FROM))
    expect((await get()).body).toMatchObject({ due: true, required: true })
  })

  it("asks nothing of a member who accepted, of a new account, or before the day, and reads nothing for the last two", async () => {
    mocks.hasAcceptedTerms.mockResolvedValue(true)
    expect((await get()).body.due).toBe(false)
    mocks.hasAcceptedTerms.mockClear()
    mocks.account = { ...ANN, createdAt: TERMS_FROM }
    expect((await get()).body.due).toBe(false)
    mocks.account = ANN
    vi.setSystemTime(Date.parse(TERMS_FROM) - 1000)
    expect((await get()).body.due).toBe(false)
    expect(mocks.hasAcceptedTerms).not.toHaveBeenCalled()
  })

  it("asks nothing where the migration is not applied, and refuses a guest", async () => {
    mocks.hasAcceptedTerms.mockRejectedValue({ code: "PGRST205" })
    expect((await get()).body.due).toBe(false)
    mocks.account = null
    expect((await get()).status).toBe(401)
  })
})

describe("POST /api/hub/terms", () => {
  it("keeps the acceptance, in the language it was read in", async () => {
    expect(await post(YES)).toEqual({ status: 200, body: { accepted: true } })
    expect(mocks.acceptTerms).toHaveBeenCalledExactlyOnceWith(ANN.id, "fr")
  })

  it("refuses another version, a body that is no answer, another site and a guest", async () => {
    expect(await post({ ...YES, version: "2026-12-17" })).toMatchObject({ status: 409, body: { error: "TERMS_OUTDATED" } })
    expect(await post({ locale: "fr" })).toMatchObject({ status: 400, body: { error: "TERMS_INVALID" } })
    expect((await post(YES, { origin: "https://elsewhere.example" })).status).toBe(403)
    mocks.account = null
    expect((await post(YES)).status).toBe(401)
    expect(mocks.acceptTerms).not.toHaveBeenCalled()
  })

  it("says the answer cannot be kept where the migration is not applied", async () => {
    mocks.acceptTerms.mockRejectedValue({ code: "42P01" })
    expect(await post(YES)).toMatchObject({ status: 503, body: { error: "TERMS_UNAVAILABLE" } })
  })
})
