import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

import { checkPendingCode, newEmailCode, pendingCode } from "./email-code"

const USER = "3f2b8c1e-5a47-4d0e-9b6a-1c2d3e4f5a6b"
const env = { SUPABASE_SECRET_KEY: "sb_secret_test" }
const now = Date.UTC(2026, 11, 6, 6, 0, 0)

describe("the code sent to a new address", () => {
  it("is six digits", () => {
    for (let i = 0; i < 50; i++) expect(newEmailCode()).toMatch(/^[0-9]{6}$/)
  })

  it("is proven by the cookie for the same account, address and code, in time", () => {
    const cookie = pendingCode(USER, "Ore@Example.com", "012345", { now, env })!
    expect(cookie).not.toContain("012345")
    expect(checkPendingCode(cookie, USER, "012345", { now: now + 60_000, env })).toEqual({ status: "ok", email: "ore@example.com" })
  })

  it("is wrong for another code, another account, a cookie that was changed, or no cookie", () => {
    const cookie = pendingCode(USER, "ore@example.com", "012345", { now, env })!
    expect(checkPendingCode(cookie, USER, "012346", { now, env }).status).toBe("wrong")
    expect(checkPendingCode(cookie, "00000000-0000-0000-0000-000000000000", "012345", { now, env }).status).toBe("wrong")
    const [, expires, signature] = cookie.split(".")
    expect(checkPendingCode(`${Buffer.from("other@example.com").toString("base64url")}.${expires}.${signature}`, USER, "012345", { now, env }).status).toBe("wrong")
    expect(checkPendingCode(cookie.replace(`.${expires}.`, `.${Number(expires) + 3600}.`), USER, "012345", { now, env }).status).toBe("wrong")
    expect(checkPendingCode(undefined, USER, "012345", { now, env }).status).toBe("wrong")
    expect(checkPendingCode("garbage", USER, "012345", { now, env }).status).toBe("wrong")
    expect(checkPendingCode(cookie, USER, "012345", { now, env: { SUPABASE_SECRET_KEY: "another key" } }).status).toBe("wrong")
  })

  it("expires after ten minutes", () => {
    const cookie = pendingCode(USER, "ore@example.com", "012345", { now, env })!
    expect(checkPendingCode(cookie, USER, "012345", { now: now + 10 * 60_000, env })).toEqual({ status: "expired" })
  })

  it("cannot be made on a server with no key", () => {
    expect(pendingCode(USER, "ore@example.com", "012345", { now, env: {} })).toBeNull()
    expect(checkPendingCode("a.1.b", USER, "012345", { now, env: {} }).status).toBe("wrong")
  })
})
