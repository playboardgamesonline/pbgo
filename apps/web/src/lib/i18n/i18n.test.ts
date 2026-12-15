import { existsSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { PLATFORM_LANGUAGES } from "@pbgo/accounts"
import { RESERVED_SLUGS } from "@pbgo/games/slug"
import { ABOUT_TEXTS } from "./about"
import { CHANGELOG, CHANGELOG_PAGE } from "./changelog"
import { CHROME_TEXTS } from "./chrome"
import { localeOfPath, localizedPath, PREFIXED_LOCALES, SITE_LOCALES, translatedPath } from "./locales"

const HUB = join(__dirname, "../../app/(hub)")

describe("the languages of the hub's pages", () => {
  it("are the platform's languages but its regional forms", () => {
    expect([...SITE_LOCALES].sort()).toEqual(PLATFORM_LANGUAGES.map((l) => l.id).filter((id) => !id.includes("-")).sort())
  })

  it("are routes no game can take", () => {
    for (const locale of PREFIXED_LOCALES) expect(RESERVED_SLUGS).toContain(locale)
    expect(RESERVED_SLUGS).toContain("changelog")
  })

  it("have their About page and their changelog", () => {
    for (const locale of PREFIXED_LOCALES) {
      expect(existsSync(join(HUB, locale, "about/page.tsx")), `${locale}/about`).toBe(true)
      expect(existsSync(join(HUB, locale, "changelog/page.tsx")), `${locale}/changelog`).toBe(true)
    }
  })

  it("read and write an address", () => {
    expect(localeOfPath("/fr/about")).toEqual({ locale: "fr", path: "/about" })
    expect(localeOfPath("/ja")).toEqual({ locale: "ja", path: "/" })
    expect(localeOfPath("/about")).toEqual({ locale: "en", path: "/about" })
    expect(localeOfPath("/fruits")).toEqual({ locale: "en", path: "/fruits" })
    expect(localeOfPath("/en/about")).toEqual({ locale: "en", path: "/en/about" })
    expect(localizedPath("/about", "en")).toBe("/about")
    expect(localizedPath("/about", "ko")).toBe("/ko/about")
    expect(localizedPath("/", "de")).toBe("/de")
    expect(translatedPath("/about", "ja")).toBe("/ja/about")
    expect(translatedPath("/game/skyjo", "fr")).toBe("/fr/game/skyjo")
    expect(translatedPath("/game/skyjo", "de")).toBeNull()
    expect(translatedPath("/games", "fr")).toBeNull()
    expect(translatedPath("/games", "en")).toBe("/games")
  })
})

describe("the words of the pages", () => {
  it("are written in every language", () => {
    for (const locale of SITE_LOCALES) {
      expect(CHROME_TEXTS[locale], locale).toBeDefined()
      expect(ABOUT_TEXTS[locale].paragraphs, locale).toHaveLength(ABOUT_TEXTS.en.paragraphs.length)
      expect(CHANGELOG_PAGE[locale].title, locale).toBeTruthy()
    }
  })

  it("keep About to three paragraphs", () => {
    expect(ABOUT_TEXTS.en.paragraphs).toHaveLength(3)
  })

  it("never speak of the beta on the About page", () => {
    for (const locale of SITE_LOCALES) expect(JSON.stringify(ABOUT_TEXTS[locale]).toLowerCase(), locale).not.toMatch(/beta|bêta/)
  })
})

describe("the changelog", () => {
  it("has its entries in every language, the same list in each", () => {
    for (const entry of CHANGELOG) {
      for (const locale of SITE_LOCALES) {
        for (const part of [entry.hello, entry.texts, entry.bye]) expect(part[locale].trim(), `${entry.id} ${locale}`).toBeTruthy()
      }
    }
  })

  it("is dated, the newest first, each entry with an anchor of its own", () => {
    const dates = CHANGELOG.map((entry) => entry.date)
    for (const date of dates) expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/)
    expect(dates).toEqual([...dates].sort().reverse())
    expect(new Set(CHANGELOG.map((entry) => entry.id)).size).toBe(CHANGELOG.length)
  })
})
