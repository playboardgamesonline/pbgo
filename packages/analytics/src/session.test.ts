import { describe, expect, it } from "vitest"
import { SESSION_HEADER, sessionIdOf } from "./session"

describe("sessionIdOf", () => {
  it("takes a PostHog session id, in lower case", () => {
    expect(sessionIdOf("019A2B3C-4D5E-7F60-8A9B-0C1D2E3F4A5B")).toBe("019a2b3c-4d5e-7f60-8a9b-0c1d2e3f4a5b")
  })

  it("drops what is not one", () => {
    for (const value of [null, undefined, "", "abc", "019a2b3c-4d5e-7f60-8a9b-0c1d2e3f4a5b ", "019a2b3c-4d5e-7f60-8a9b-0c1d2e3f4a5bz"]) expect(sessionIdOf(value)).toBeNull()
  })

  it("names a lower-case header, as the server reads it", () => {
    expect(SESSION_HEADER).toBe(SESSION_HEADER.toLowerCase())
  })
})
