import { NextRequest, NextResponse } from "next/server"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { PREFIXED_LOCALES } from "@/lib/i18n/locales"

const session = vi.hoisted(() => ({ signedIn: true }))
vi.mock("@pbgo/accounts/demo", () => ({ DEMO_COOKIE: "pbgo-demo", demoAllowed: () => false }))
vi.mock("@pbgo/accounts/proxy", () => ({
  hasSessionCookie: (names: string[]) => names.includes("sb-session"),
  updateSession: async () => ({ response: NextResponse.next(), signedIn: session.signedIn }),
}))

const { config, proxy } = await import("./proxy")

const request = (path: string, cookie = true) =>
  new NextRequest(new URL(path, "https://playboardgamesonline.app"), { headers: cookie ? { cookie: "sb-session=1" } : {} })

describe("the front page of a member", () => {
  beforeEach(() => {
    session.signedIn = true
  })

  it("sends a member from the front page in any language to /home", async () => {
    for (const path of ["/", ...PREFIXED_LOCALES.map((locale) => `/${locale}`)]) {
      const response = await proxy(request(path))
      expect(response.headers.get("location"), path).toBe("https://playboardgamesonline.app/home")
    }
  })

  it("leaves a visitor with no session on the public front page of their language", async () => {
    expect((await proxy(request("/fr", false))).headers.get("location")).toBeNull()
    session.signedIn = false
    expect((await proxy(request("/fr"))).headers.get("location")).toBeNull()
  })

  it("does not take the other pages of a language for the front page", async () => {
    expect((await proxy(request("/fr/login"))).headers.get("location")).toBeNull()
  })

  it("runs on the front page of every prefixed language", () => {
    const front = config.matcher.find((entry) => /^\/:lang\([a-z|]+\)$/.test(entry))
    expect(front?.slice("/:lang(".length, -1).split("|").sort()).toEqual([...PREFIXED_LOCALES].sort())
  })
})
