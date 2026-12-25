import { existsSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { SURVEY_TEXTS } from "./survey"
import { PLATFORM_LANGUAGES } from "@pbgo/accounts"
import { RESERVED_SLUGS } from "@pbgo/games/slug"
import { ABOUT_TEXTS } from "./about"
import { CHANGELOG_PAGE } from "./changelog"
import { CHROME_TEXTS } from "./chrome"
import { playLine, playTitle } from "@pbgo/catalog/seo"
import { AUTH_TEXTS, LIST_TEXTS } from "./auth"
import { GAME_PAGE_TEXTS } from "./game-page"
import { categoryName, HUB_TEXTS } from "./hub"
import { uiWordsOf } from "./ui-words"
import { hrefIn, INTL_FOLDER, localeOfPath, localizedPath, PREFIXED_LOCALES, SITE_LOCALES, translatedPath } from "./locales"
import { WELCOME_TEXTS } from "./welcome"

const HUB = join(__dirname, "../../app/(hub)")

describe("the languages of the hub's pages", () => {
  it("are the platform's languages but its regional forms", () => {
    expect([...SITE_LOCALES].sort()).toEqual(PLATFORM_LANGUAGES.map((l) => l.id).filter((id) => !id.includes("-")).sort())
  })

  it("are routes no game can take", () => {
    for (const locale of PREFIXED_LOCALES) expect(RESERVED_SLUGS).toContain(locale)
    expect(RESERVED_SLUGS).toContain("changelog")
    expect(RESERVED_SLUGS).toContain(INTL_FOLDER)
  })

  it("have one page file each for every language, in the folder their addresses are served from", () => {
    for (const page of ["page.tsx", "games/page.tsx", "games/[theme]/page.tsx", "about/page.tsx", "changelog/page.tsx"]) {
      expect(existsSync(join(HUB, INTL_FOLDER, "[lang]", page)), page).toBe(true)
    }
    // No folder of its own per language any more: a `(hub)/fr` would answer before the rewrite
    for (const locale of PREFIXED_LOCALES) expect(existsSync(join(HUB, locale)), locale).toBe(false)
  })

  it("read and write an address", () => {
    expect(localeOfPath("/fr/about")).toEqual({ locale: "fr", path: "/about" })
    expect(localeOfPath("/ja")).toEqual({ locale: "ja", path: "/" })
    expect(localeOfPath("/about")).toEqual({ locale: "en", path: "/about" })
    expect(localeOfPath("/fruits")).toEqual({ locale: "en", path: "/fruits" })
    expect(localeOfPath("/en/about")).toEqual({ locale: "en", path: "/en/about" })
    expect(localeOfPath("/intl/fr/games")).toEqual({ locale: "fr", path: "/games" })
    expect(localizedPath("/about", "en")).toBe("/about")
    expect(localizedPath("/about", "ko")).toBe("/ko/about")
    expect(localizedPath("/", "de")).toBe("/de")
    expect(translatedPath("/about", "ja")).toBe("/ja/about")
    expect(translatedPath("/game/skyjo", "fr")).toBe("/fr/game/skyjo")
    expect(translatedPath("/game/skyjo", "de")).toBe("/de/game/skyjo")
    expect(translatedPath("/game/skyjo/ABCD", "de")).toBeNull()
    expect(translatedPath("/games", "fr")).toBe("/fr/games")
    expect(translatedPath("/", "ar")).toBe("/ar")
    expect(translatedPath("/games/cooperative", "ko")).toBe("/ko/games/cooperative")
    expect(translatedPath("/tables", "fr")).toBe("/fr/tables")
    expect(translatedPath("/login", "ja")).toBe("/ja/login")
    expect(translatedPath("/news", "fr")).toBe("/fr/news")
    expect(translatedPath("/career", "fr")).toBeNull()
    expect(translatedPath("/games", "en")).toBe("/games")
    expect(hrefIn("/games?players=4", "fr")).toBe("/fr/games?players=4")
    expect(hrefIn("/tables", "fr")).toBe("/fr/tables")
    expect(hrefIn("/game/skyjo", "fr")).toBe("/fr/game/skyjo")
    expect(hrefIn("/game/skyjo", "ja")).toBe("/ja/game/skyjo")
    expect(hrefIn("/news", "ja")).toBe("/ja/news")
    expect(hrefIn("/career", "ja")).toBe("/career")
    expect(hrefIn("https://example.com", "fr")).toBe("https://example.com")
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

  it("give the front page a title of two lines, its pieces only where it has a letter for them", () => {
    for (const locale of SITE_LOCALES) {
      const title = HUB_TEXTS[locale].home.title.join(" ")
      expect(title.match(/\{cards\}/g), locale).toHaveLength(1)
      for (const piece of ["coin", "suits", "die"]) expect((title.match(new RegExp(`\\{${piece}\\}`, "g")) ?? []).length, `${locale} ${piece}`).toBeLessThanOrEqual(1)
      expect(title, locale).not.toMatch(/\{(?!coin|suits|die|cards)/)
    }
  })

  it("count in each language", () => {
    expect(HUB_TEXTS.en.list.games(1)).toBe("1 game")
    expect(HUB_TEXTS.ru.list.games(3)).toBe("3 игры")
    expect(HUB_TEXTS.ru.list.games(5)).toBe("5 игр")
    expect(HUB_TEXTS.ru.figures.online(21)).toBe("игрок онлайн")
    expect(HUB_TEXTS.fr.card.players(2, 5)).toBe("2–5 joueurs")
    expect(HUB_TEXTS.ja.card.players(2, null)).toBe("2人以上")
  })

  it("name the categories of the Studio, or keep its name", () => {
    expect(categoryName("Hidden role", "fr")).toBe("Rôle caché")
    expect(categoryName("Hidden role", "en")).toBe("Hidden role")
    expect(categoryName("Something new", "de")).toBe("Something new")
  })

  it("keep About to four paragraphs", () => {
    expect(ABOUT_TEXTS.en.paragraphs).toHaveLength(4)
  })

  it("never speak of the beta on the About page", () => {
    for (const locale of SITE_LOCALES) expect(JSON.stringify(ABOUT_TEXTS[locale]).toLowerCase(), locale).not.toMatch(/beta|bêta/)
  })
})

describe("the platform's survey", () => {
  it("asks in every language, a name for each of its five faces, and keeps the site's name", () => {
    for (const locale of SITE_LOCALES) {
      const texts = SURVEY_TEXTS[locale]
      expect(texts.faces, locale).toHaveLength(5)
      expect(new Set(texts.faces).size, locale).toBe(5)
      expect(texts.question, locale).toContain("Play Board Games Online")
      for (const words of [texts.comment, texts.send, texts.close, texts.thanks]) expect(words.trim(), locale).not.toBe("")
    }
  })
})

describe("a game's page in every language", () => {
  it("has its words, and the words of the components, in every language", () => {
    for (const locale of SITE_LOCALES) {
      expect(GAME_PAGE_TEXTS[locale].play).not.toBe("")
      expect(uiWordsOf(locale).lobby.createdBy).toContain("{name}")
      expect(uiWordsOf(locale).record(3, 5)).toMatch(/3/)
    }
  })

  it("is found by a phrase that names the game in every language", () => {
    for (const locale of SITE_LOCALES) {
      expect(playTitle("Skyjo", locale)).toContain("Skyjo")
      expect(playLine({ name: "Skyjo", players: { min: 2, max: 8 }, locale })).toContain("Skyjo")
      expect(playLine({ name: "Skyjo", players: null, locale })).toContain("Skyjo")
    }
    expect(playTitle("Skyjo", "de")).toBe("Skyjo online spielen")
  })
})

describe("the tabs and the sign-in in every language", () => {
  it("has its words in each language, filled", () => {
    for (const locale of SITE_LOCALES) {
      const auth = AUTH_TEXTS[locale]
      expect(auth.signIn.title, locale).not.toBe("")
      expect(auth.accept, locale).toHaveLength(3)
      expect(auth.code.sent(6).join(""), locale).toMatch(/6/)
      expect(LIST_TEXTS[locale].tables.pickGame, locale).not.toBe("")
      expect(WELCOME_TEXTS[locale].optional, locale).not.toBe("")
      expect(auth.signUp.age, locale).toMatch(/13|১৩/)
      if (locale !== "en") expect(auth.byEmail.submit, locale).not.toBe(AUTH_TEXTS.en.byEmail.submit)
    }
  })

  it("has a page for each language under the folder of the translations", () => {
    for (const page of ["tables", "tournaments", "login", "signup"]) expect(existsSync(join(__dirname, "../../app/(hub)", INTL_FOLDER, "[lang]", page, "page.tsx")), page).toBe(true)
  })
})

describe("the legal pages in other languages", () => {
  it("are written in every language of the hub", async () => {
    const { LEGAL_LOCALES } = await import("@/lib/legal-pages")
    const { LEGAL_PAGE_LOCALES, SITE_LOCALES, translatedPath } = await import("./locales")
    expect([...LEGAL_PAGE_LOCALES]).toEqual([...LEGAL_LOCALES])
    expect(translatedPath("/privacy", "fr")).toBe("/fr/privacy")
    expect(translatedPath("/terms", "ja")).toBe("/ja/terms")
    expect([...LEGAL_LOCALES]).toEqual([...SITE_LOCALES])
    expect(translatedPath("/legal", "fr")).toBeNull()
  })
})
