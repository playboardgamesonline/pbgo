import { PLATFORM_LANGUAGES } from "@pbgo/accounts"
import { describe, expect, it } from "vitest"
import { CHANGE_EMAIL_WORDS, CONFIRM_SIGNUP_WORDS, SIGN_IN_CODE_WORDS } from "./auth-mail-templates"
import { DELETION_WORDS } from "./deletion-mail"
import { EMAIL_CODE_WORDS } from "./email-code-mail"
import { FEEDBACK_FIXED_WORDS } from "./feedback-fixed-mail"
import { FRIEND_REQUEST_WORDS } from "./friend-request-mail"
import { LAUNCH_WORDS } from "./launch-mail"
import { MAIL_COMMON, MAIL_LANGUAGES, mailDate, mailGreeting, mailLanguageOf, requestMailLanguage } from "./mail-language"

const ALL = { MAIL_COMMON, DELETION_WORDS, EMAIL_CODE_WORDS, LAUNCH_WORDS, FEEDBACK_FIXED_WORDS, FRIEND_REQUEST_WORDS, CONFIRM_SIGNUP_WORDS, SIGN_IN_CODE_WORDS, CHANGE_EMAIL_WORDS }

describe("the languages of the e-mails", () => {
  it("are the platform's, English (UK) reading English, and English for anything else", () => {
    expect([...MAIL_LANGUAGES, "en-GB"].sort()).toEqual(PLATFORM_LANGUAGES.map((language) => language.id).sort())
    expect(mailLanguageOf("en-GB")).toBe("en")
    expect(mailLanguageOf("ja")).toBe("ja")
    expect(mailLanguageOf("xx")).toBe("en")
    expect(mailLanguageOf(null)).toBe("en")
  })

  it("give every e-mail every line in every language, with the same values to fill as the English", () => {
    const keysOf = (text: string) => [...text.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort()
    for (const [name, words] of Object.entries(ALL))
      for (const language of MAIL_LANGUAGES) {
        expect(Object.keys(words[language]).sort(), `${name} ${language}`).toEqual(Object.keys(words.en).sort())
        for (const [line, text] of Object.entries<string>(words[language])) {
          expect(text.trim().length, `${name} ${language} ${line}`).toBeGreaterThan(0)
          expect(keysOf(text), `${name} ${language} ${line}`).toEqual(keysOf((words.en as Record<string, string>)[line]!))
          expect(text, `${name} ${language} ${line}`).not.toMatch(/[<&]/)
        }
      }
  })

  it("greet by the username with no markup, and plainly when there is none", () => {
    expect(mailGreeting("fr", "@Marly")).toBe("Salut @Marly,")
    expect(mailGreeting("ja", "")).toBe("こんにちは。")
    expect(mailGreeting("en", "<b>x</b>")).toBe("Hi @bx/b,")
  })

  it("write a day as the language does, in UTC", () => {
    expect(mailDate("2026-11-16T23:30:00Z", "en")).toBe("16 November 2026")
    expect(mailDate("2026-11-16T23:30:00Z", "fr")).toBe("16 novembre 2026")
  })

  it("follow the account, else the device, else English", () => {
    const request = (cookie: string) => new Request("https://x.test", { headers: { cookie } })
    expect(requestMailLanguage({ language: "de" }, request("pbgo-locale=fr"))).toBe("de")
    expect(requestMailLanguage({ language: null }, request("pbgo-locale=fr"))).toBe("fr")
    expect(requestMailLanguage(null, request(""))).toBe("en")
  })
})
