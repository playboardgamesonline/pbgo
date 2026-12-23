import { describe, expect, it } from "vitest"
import { FEATURE_FLAGS, flagFallback } from "./flags"

describe("feature flags", () => {
  it("ask PostHog on production only, and are on in development and on a preview", () => {
    expect(flagFallback("production")).toBe("ask")
    expect(flagFallback("preview")).toBe(true)
    expect(flagFallback("development")).toBe(true)
    expect(flagFallback(null)).toBe(true)
  })

  it("are keys of the PostHog project in kebab case", () => {
    for (const key of Object.values(FEATURE_FLAGS)) expect(key).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  })
})
