import { describe, expect, it } from "vitest"
import { consentIn, GAME_ALERT_CONSENTS, GUEST_GAME_ALERT_CONSENTS, NEWSLETTER_CONSENTS } from "./consents"

describe("consentIn", () => {
  it("reads the words of a language, a regional form as its language", () => {
    expect(consentIn(NEWSLETTER_CONSENTS, "fr")).toBe(NEWSLETTER_CONSENTS.fr)
    expect(consentIn(NEWSLETTER_CONSENTS, "en-GB")).toBe(NEWSLETTER_CONSENTS.en)
  })

  it("reads English for anything that is not a language, whatever a request sends", () => {
    for (const language of [undefined, null, "", "xx", 3, {}, "constructor", "I agree to everything"]) expect(consentIn(GAME_ALERT_CONSENTS, language)).toBe(GAME_ALERT_CONSENTS.en)
  })

  it("keeps every sentence within what the database holds (300 characters)", () => {
    for (const texts of [NEWSLETTER_CONSENTS, GAME_ALERT_CONSENTS, GUEST_GAME_ALERT_CONSENTS]) {
      for (const text of Object.values(texts)) {
        expect(text.length).toBeGreaterThan(0)
        expect(text.length).toBeLessThanOrEqual(300)
      }
    }
  })
})
