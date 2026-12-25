import { describe, expect, it } from "vitest"
import { TERMS_FROM, TERMS_REQUIRED_FROM, TERMS_VERSION, termsAsk } from "./terms"

const from = Date.parse(TERMS_FROM)
const required = Date.parse(TERMS_REQUIRED_FROM)
const old = { createdAt: "2026-12-01T10:00:00Z", accepted: false }

describe("who is asked to accept the terms", () => {
  it("asks nobody before the version comes out, then leaves two weeks to answer", () => {
    expect(termsAsk(old, from - 1)).toEqual({ due: false, required: false })
    expect(termsAsk(old, from)).toEqual({ due: true, required: false })
    expect(termsAsk(old, required - 1)).toEqual({ due: true, required: false })
    expect(termsAsk(old, required)).toEqual({ due: true, required: true })
    expect(required - from).toBe(14 * 24 * 60 * 60_000)
  })

  it("does not ask a member who accepted, or whose account was made with this version", () => {
    expect(termsAsk({ ...old, accepted: true }, required)).toEqual({ due: false, required: false })
    expect(termsAsk({ createdAt: TERMS_FROM, accepted: false }, required)).toEqual({ due: false, required: false })
    expect(termsAsk({ createdAt: null, accepted: false }, required).due).toBe(true)
  })

  it("names the version by its day", () => expect(TERMS_FROM.startsWith(TERMS_VERSION)).toBe(true))
})
