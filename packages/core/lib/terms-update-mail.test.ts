import { PLATFORM_LANGUAGES } from "@pbgo/accounts"
import { describe, expect, it } from "vitest"
import { MAIL_LANGUAGES } from "./mail-language"
import { composeTermsUpdateMail, TERMS_CHANGES, TERMS_UPDATE_WORDS } from "./terms-update-mail"

const site = { siteName: "Play Board Games Online", contact: "hey@playboardgamesonline.app", from: "Play Board Games Online <no-reply@mail.playboardgamesonline.app>", origin: "https://playboardgamesonline.app" }
type Language = (typeof PLATFORM_LANGUAGES)[number]["id"]
const mail = (language: Language = "en") => composeTermsUpdateMail(site, { to: "marly@example.com", name: "Marly", language })

describe("the e-mail of new terms", () => {
  it("says the day they apply, what changes and where to read them, in the recipient's language", () => {
    const en = mail()
    expect(en).toMatchObject({ to: "marly@example.com", template: "terms-update", subject: "Terms of Use update: what changes on 11 January 2027" })
    expect(en.text).toContain(TERMS_CHANGES.en.emails)
    expect(en.text).toContain("https://playboardgamesonline.app/terms")
    const fr = mail("fr")
    expect(fr.subject).toBe("Mise à jour des conditions d'utilisation : ce qui change le 11 janvier 2027")
    expect(fr.variables).toMatchObject({ greeting: "Salut @Marly,", link: "https://playboardgamesonline.app/fr/terms" })
    expect(mail("ar").html).toContain('<html lang="ar" dir="rtl">')
    expect(mail("en-GB").subject).toBe(en.subject)
  })

  it("has every line in every language, with nothing left to fill in", () => {
    expect(Object.keys(TERMS_UPDATE_WORDS).sort()).toEqual([...MAIL_LANGUAGES].sort())
    expect(Object.keys(TERMS_CHANGES).sort()).toEqual([...MAIL_LANGUAGES].sort())
    for (const language of MAIL_LANGUAGES) {
      for (const [name, line] of Object.entries(mail(language).variables)) {
        expect(line.trim().length, `${language} ${name}`).toBeGreaterThan(0)
        expect(line, `${language} ${name}`).not.toMatch(/\{\w+\}/)
      }
    }
  })
})
