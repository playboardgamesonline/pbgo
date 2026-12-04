import { readFileSync } from "node:fs"
import { join } from "node:path"
import { assertSeedId, LANGUAGE_IDS } from "@pbgo/content-kit"
import type { Doc } from "@pbgo/content-kit/testing"
import { describe, expect, it } from "vitest"
import { ACTION_KEYS, CARD_CHOICES, CARD_KEYS, faceOf } from "../../apps/studio/schemaTypes/constants.ts"
import type { CardKey, SetupSymbol } from "../../apps/studio/schemaTypes/constants.ts"
import { DATASET, PROJECT_ID, REPO_ROOT, SLUG } from "../config.ts"
import { ART_SLOTS } from "./art-manifest.ts"
import { CARD_LIST, TWICE, buildCards, cardId } from "./cards.ts"
import { buildSeedDocs } from "./index.ts"
import { DESCRIPTIONS, TITLE, buildSettings } from "./settings.ts"
import { seedDocs } from "./test-fixtures.ts"
import { BOARD_WORDS, ENGINE_TEXTS, ERROR_MESSAGES, VICTORY_PHRASES, buildTexts } from "./texts.ts"

/** The 36 rows of the components of the rules spec (docs/games/dnup/rules.md), in its order, which is the order of the owner's card sheet: the values as the sheet draws them, the setup symbol, the ★. */
const SPEC_ROWS = [
  "2/4",
  "3/4 · 4 dots",
  "3/4",
  "1/5 ★",
  "2/5",
  "3/5 · 4 dots",
  "3/5",
  "4/5 · 2 dots",
  "1/6",
  "2/6 · 4 dots",
  "2/6",
  "3/6 · 2 dots",
  "3/6",
  "4/6",
  "1/7",
  "2/7 · 4 dots",
  "3/7",
  "4/7",
  "5/7",
  "7/6 · 5 dots",
  "7/6",
  "1/8 · 4 dots",
  "1/8",
  "2/8 · 2 dots",
  "3/8",
  "4/8",
  "5/8 · 5 dots",
  "5/8",
  "1/9 · 4 dots",
  "1/9",
  "2/9",
  "3/9",
  "4/9 · 5 dots",
  "1/10 · 2 dots",
  "2/10",
  "3/10 · 5 dots",
]

/** The faces of the owner's folder (`_ASSETS/catalog/games/dnup/cards`), as they are named there. */
const OWNER_FACES = [
  "CARD_1_10_D2",
  "CARD_1_5_STAR",
  "CARD_1_6",
  "CARD_1_7",
  "CARD_1_8",
  "CARD_1_8_D4",
  "CARD_1_9",
  "CARD_1_9_D4",
  "CARD_2_10",
  "CARD_2_4",
  "CARD_2_5",
  "CARD_2_6",
  "CARD_2_6_D4",
  "CARD_2_7_D4",
  "CARD_2_8_D2",
  "CARD_2_9",
  "CARD_3_10_D5",
  "CARD_3_4",
  "CARD_3_4_D4",
  "CARD_3_5",
  "CARD_3_5_D4",
  "CARD_3_6",
  "CARD_3_6_D2",
  "CARD_3_7",
  "CARD_3_8",
  "CARD_3_9",
  "CARD_4_5_D2",
  "CARD_4_6",
  "CARD_4_7",
  "CARD_4_8",
  "CARD_4_9_D5",
  "CARD_5_7",
  "CARD_5_8",
  "CARD_5_8_D5",
  "CARD_7_6",
  "CARD_7_6_D5",
]

/** The other pictures of the owner's folders that have a slot: the back (cards/), the four pictograms and the favicon (icons/) and the logo (brand/). */
const OWNER_OTHERS = ["CARD_BACK", "ICON_ACTION_A", "ICON_ACTION_B", "ICON_ACTION_C", "ICON_ACTION_D", "ICON_01", "LOGO_DNUP_1080"]

/** How the seed reads a file name: case does not matter, and spaces and underscores count as hyphens (`stemOf` of the content kit). */
const stem = (name: string) => name.toLowerCase().replace(/[\s_]+/g, "-")
const slotsOf = (file: string) => ART_SLOTS.filter((slot) => [slot.name, ...(slot.aliases ?? [])].some((name) => stem(name) === stem(file)))

describe("the seed", () => {
  it("is the one of the game of the registry: its slug and its Sanity project", () => {
    const registry = readFileSync(join(REPO_ROOT, "packages/games/src/registry.ts"), "utf8")
    const entry = registry.slice(registry.indexOf(`slug: "${SLUG}"`))
    expect(entry.slice(0, entry.indexOf("\n  },"))).toContain(`sanityProjectId: "${PROJECT_ID}"`)
    expect(DATASET).toBe("production")
  })

  it("writes the 36 cards, the game, the settings and the texts, each with an id of its own", () => {
    const docs = buildSeedDocs()
    expect(docs).toHaveLength(36 + 3)
    expect(new Set(docs.map((doc) => doc._id)).size).toBe(docs.length)
    for (const doc of docs) assertSeedId(doc._id)
    expect(docs.map((doc) => doc._type).sort()).toEqual([...Array(36).fill("card"), "game", "settings", "texts"].sort())
  })

  it("gives fresh objects on every build, so a run that completes them changes nothing for the next", () => {
    const first = buildSeedDocs()
    ;(first[0] as unknown as { quantity: number }).quantity = 99
    expect(buildSeedDocs()[0]).not.toBe(first[0])
    expect((buildSeedDocs()[0] as unknown as { quantity: number }).quantity).toBe(2)
  })

  it("never publishes: every id is a plain id the runner turns into a draft", () => {
    for (const doc of seedDocs()) expect(doc._id.startsWith("drafts.")).toBe(false)
  })

  it("writes the victory phrases, the engine's words, the messages of its own codes and the words of the board in the texts, and nothing else there; no sounds", () => {
    const texts = seedDocs().find((doc) => doc._type === "texts")
    expect(Object.keys(texts ?? {}).sort()).toEqual(["_id", "_type", "engineTexts", "errorMessages", "victoryPhrases", ...BOARD_WORDS.map((word) => word.key)].sort())
    expect(seedDocs().map((doc) => doc._type)).not.toContain("audio")
  })
})

describe("the cards", () => {
  const cards = buildCards()
  const copies = (setup: SetupSymbol[]) => cards.filter((card) => setup.includes(faceOf(card.key as string).setup)).reduce((sum, card) => sum + (card.quantity as number), 0)

  it("are the 36 rows of the rules spec, in the order of the owner's card sheet, each under the id of its key", () => {
    expect(CARD_CHOICES.map((choice) => choice.title)).toEqual(SPEC_ROWS)
    expect(CARD_LIST.map((card) => card.key)).toEqual([...CARD_KEYS])
    expect(cards.map((card) => card._id)).toEqual(CARD_KEYS.map((key) => `card-${key}`))
    expect(cardId("1-5-star")).toBe("card-1-5-star")
    expect(cards.map((card) => card.order)).toEqual(Array.from({ length: 36 }, (_, index) => index))
  })

  it("read their key as the sheet draws the card: the top value, the bottom value, then the setup symbol or the star", () => {
    expect(faceOf("2-4")).toEqual({ top: 2, bottom: 4, setup: "none", star: false })
    expect(faceOf("3-4-d4")).toEqual({ top: 3, bottom: 4, setup: "d4", star: false })
    expect(faceOf("1-5-star")).toEqual({ top: 1, bottom: 5, setup: "none", star: true })
    expect(faceOf("7-6-d5")).toEqual({ top: 7, bottom: 6, setup: "d5", star: false })
    expect(faceOf("1-10-d2")).toEqual({ top: 1, bottom: 10, setup: "d2", star: false })
    for (const bad of ["2/4", "2-4-d3", "2-4-STAR", "card-2-4", "2-4-"]) expect(() => faceOf(bad), bad).toThrow()
  })

  it("hold two values from 1 to 10, never twice the same, and no two cards share their values and their setup symbol", () => {
    for (const key of CARD_KEYS) {
      const { top, bottom } = faceOf(key)
      for (const value of [top, bottom]) expect(Number.isInteger(value) && value >= 1 && value <= 10, key).toBe(true)
      expect(top, key).not.toBe(bottom)
    }
    const identities = CARD_KEYS.map((key) => {
      const { top, bottom, setup } = faceOf(key)
      return `${Math.min(top, bottom)}-${Math.max(top, bottom)}-${setup}`
    })
    expect(new Set(identities).size).toBe(36)
  })

  it("make the 40 cards of the box: 2/4, 2/5, 1/6 and 1/7 twice, with no setup symbol, every other card once", () => {
    expect(TWICE).toEqual(["2-4", "2-5", "1-6", "1-7"])
    for (const card of cards) expect(card.quantity, String(card._id)).toBe(TWICE.includes(card.key as CardKey) ? 2 : 1)
    for (const key of TWICE) expect(faceOf(key).setup, key).toBe("none")
    expect(cards.reduce((sum, card) => sum + (card.quantity as number), 0)).toBe(40)
  })

  it("count 26 cards with no setup symbol, 4 with 2 dots, 6 with 4 dots and 4 with 5 dots", () => {
    expect([copies(["none"]), copies(["d2"]), copies(["d4"]), copies(["d5"])]).toEqual([26, 4, 6, 4])
  })

  it("leave a deck of 26, 30, 36 and 40 cards at two, three, four and five players, which deals 13, 10, 9 and 8 to each", () => {
    const decks = [
      { players: 2, deck: copies(["none"]) },
      { players: 3, deck: copies(["none", "d2"]) },
      { players: 4, deck: copies(["none", "d2", "d4"]) },
      { players: 5, deck: copies(["none", "d2", "d4", "d5"]) },
    ]
    expect(decks.map(({ deck }) => deck)).toEqual([26, 30, 36, 40])
    expect(decks.map(({ players, deck }) => deck / players)).toEqual([13, 10, 9, 8])
  })

  it("put the ★ on the 1/5 alone, which has no setup symbol: the rules for two players still use it", () => {
    expect(CARD_KEYS.filter((key) => faceOf(key).star)).toEqual(["1-5-star"])
    expect(faceOf("1-5-star").setup).toBe("none")
  })

  it("carry no text of their own: no name, no effect, no rule", () => {
    for (const card of cards) {
      expect(Object.keys(card).sort(), String(card._id)).toEqual(["_id", "_type", "key", "order", "quantity"])
    }
  })
})

describe("the credits", () => {
  const settings = () => buildSettings() as Doc

  it("name the author and the publisher that the four rulebooks print, and no illustrator, which `settings` has no field for", () => {
    expect(settings().creditsAuthors).toBe("Kei Kajino")
    expect(settings().publisher).toBe("Asmodee")
    expect(settings().publisherUrl).toBe("https://www.asmodee.com")
    expect(settings()).not.toHaveProperty("creditsIllustrators")
  })

  it("give the author the same name in every language", () => {
    expect(settings().creditsAuthorsI18n._type).toBe("localeString")
    for (const language of LANGUAGE_IDS) expect(settings().creditsAuthorsI18n[language], language).toBe("Kei Kajino")
  })

  it("are, with the title and the description, all the seed writes of the settings: no rulebook, no picture", () => {
    expect(Object.keys(settings()).sort()).toEqual(["_id", "_type", "creditsAuthors", "creditsAuthorsI18n", "descriptionI18n", "publisher", "publisherUrl", "title"])
  })
})

describe("the title and the description", () => {
  const settings = () => buildSettings() as Doc
  const described = () => settings().descriptionI18n as { _type: string } & Record<string, string>

  it("name the game as its entry of the catalog and the registry do: dnup, in lower case", () => {
    expect(TITLE).toBe("dnup")
    expect(settings().title).toBe(TITLE)
    const registry = readFileSync(join(REPO_ROOT, "packages/games/src/registry.ts"), "utf8")
    const entry = registry.slice(registry.indexOf(`slug: "${SLUG}"`))
    expect(entry.slice(0, entry.indexOf("\n  },"))).toContain(`name: "${TITLE}"`)
  })

  it("describe the game in English and in French, as a localeText, and leave Spanish and German empty: the English is shown", () => {
    expect(described()._type).toBe("localeText")
    expect(Object.keys(described()).sort()).toEqual(["_type", "en", "fr"])
    expect(described().en).toBe(DESCRIPTIONS.en)
    expect(described().fr).toBe(DESCRIPTIONS.fr)
  })

  it("are each a paragraph of 80 characters or more, as the Launch list of the gamemaster asks, and of 400 at most, as the Identity page keeps", () => {
    for (const [language, text] of Object.entries(DESCRIPTIONS)) {
      expect(text.length, language).toBeGreaterThanOrEqual(80)
      expect(text.length, language).toBeLessThanOrEqual(400)
      expect(text[0], language).toBe(text[0]!.toLocaleUpperCase(language))
      expect(text.endsWith("."), language).toBe(true)
    }
  })

  it("follow the typography of the other texts: trimmed, one line, one space at a time, the typographic apostrophe, French and English apart", () => {
    for (const [language, text] of Object.entries(DESCRIPTIONS)) {
      expect(text, language).toBe(text.trim())
      expect(text, language).not.toMatch(/ {2}|\t|[\r\n]|'/)
    }
    expect(DESCRIPTIONS.fr).not.toBe(DESCRIPTIONS.en)
  })
})

describe("the victory phrases", () => {
  const phrases = () => (buildTexts() as Doc).victoryPhrases as { _type: string } & Record<string, string[]>
  const every = (check: (phrase: string, where: string) => void) => {
    for (const [language, list] of Object.entries(VICTORY_PHRASES)) for (const phrase of list) check(phrase, `${language}: ${phrase}`)
  }

  it("are a localeStringList in English and in French, and leave Spanish and German empty: the English is shown", () => {
    expect(phrases()._type).toBe("localeStringList")
    expect(Object.keys(phrases()).sort()).toEqual(["_type", "en", "fr"])
    expect(phrases().en).toEqual(VICTORY_PHRASES.en)
    expect(phrases().fr).toEqual(VICTORY_PHRASES.fr)
  })

  it("are a few, as many in each language: three", () => {
    expect(VICTORY_PHRASES.en).toHaveLength(3)
    expect(VICTORY_PHRASES.fr).toHaveLength(3)
  })

  it("end with the winner, named once, after the words the announcement shows; no `{points}`, which would be a bare number, and no other braces", () => {
    every((phrase, where) => {
      expect(phrase.endsWith("{pseudo}"), where).toBe(true)
      expect(phrase.match(/\{pseudo\}/g), where).toHaveLength(1)
      expect(phrase, where).not.toContain("{points}")
      expect(phrase.replace("{pseudo}", ""), where).not.toMatch(/[{}]/)
      expect(phrase.split("{pseudo}")[0]!.trim().length, where).toBeGreaterThan(10)
    })
  })

  it("follow the typography of the other texts: trimmed, one line, one space at a time, the typographic apostrophe, a space before the French ! ? and : and none before the English", () => {
    every((phrase, where) => {
      expect(phrase, where).toBe(phrase.trim())
      expect(phrase, where).not.toMatch(/ {2}|\t|[\r\n]|'/)
    })
    for (const phrase of VICTORY_PHRASES.fr) expect(phrase, phrase).not.toMatch(/[^ ][!?:]/)
    for (const phrase of VICTORY_PHRASES.en) expect(phrase, phrase).not.toMatch(/ [!?:]/)
  })

  it("differ from one another, in a language and from a language to the other", () => {
    const all = [...VICTORY_PHRASES.en, ...VICTORY_PHRASES.fr]
    expect(new Set(all).size).toBe(all.length)
  })
})

describe("the art slots", () => {
  it("are the 36 faces, the back of the cards, the mat, the pictograms of the four actions, the logo and the favicon", () => {
    expect(ART_SLOTS.map((slot) => slot.name)).toEqual([
      ...CARD_KEYS.map((key) => `card-${key}`),
      "card-back",
      "mat",
      ...ACTION_KEYS.map((key) => `action-${key}`),
      "logo",
      "favicon",
    ])
    expect(ART_SLOTS).toHaveLength(44)
  })

  it("give the faces and the back the proportions of a card of the owner's sheet, 192 by 296", () => {
    const cards = ART_SLOTS.filter((slot) => slot.name.startsWith("card-"))
    expect(cards).toHaveLength(37)
    for (const slot of cards) expect(slot.ratio, slot.name).toEqual([192, 296])
  })

  it("answer to the names of the owner's files, as they are: one face for each card, and each file fills one slot", () => {
    expect(OWNER_FACES).toHaveLength(36)
    for (const file of [...OWNER_FACES, ...OWNER_OTHERS]) expect(slotsOf(file).map((slot) => slot.name), file).toHaveLength(1)
    const faces = OWNER_FACES.map((file) => slotsOf(file)[0]?.docId)
    expect([...faces].sort()).toEqual(CARD_KEYS.map((key) => `card-${key}`).sort())
  })

  it("take each pictogram by the letter the rulebook gives its action: A play, B add, C take, D rotate", () => {
    expect(["ICON_ACTION_A", "ICON_ACTION_B", "ICON_ACTION_C", "ICON_ACTION_D"].map((file) => slotsOf(file)[0]?.name)).toEqual(["action-play", "action-add", "action-take", "action-rotate"])
  })

  it("aim at documents of the seed", () => {
    const ids = new Set(seedDocs().map((doc) => doc._id))
    for (const slot of ART_SLOTS) expect(ids.has(slot.docId), slot.name).toBe(true)
  })
})

describe("the texts", () => {
  const languages = ["en", "fr", "es", "de"] as const

  it("say every word of the engine and every message in the four languages of the game, from the four rulebooks: no gap", () => {
    for (const item of [...ENGINE_TEXTS, ...ERROR_MESSAGES]) for (const language of languages) expect(item[language].trim().length, `${"key" in item ? item.key : item.code} ${language}`).toBeGreaterThan(0)
  })

  it("give each message as a sentence of its rulebook: a capital first, a full stop last", () => {
    for (const message of ERROR_MESSAGES) {
      for (const language of languages) {
        const text = message[language]
        expect(text[0], `${message.code} ${language}`).toBe(text[0]!.toLocaleUpperCase(language))
        expect(text.endsWith("."), `${message.code} ${language}`).toBe(true)
      }
    }
  })

  it("name the two lines of the score in a few words, as a label reads", () => {
    for (const item of ENGINE_TEXTS) for (const language of languages) expect(item[language].split(" ").length, `${item.key} ${language}`).toBeLessThanOrEqual(3)
  })

  it("are the texts singleton, as the Studio opens it", () => {
    expect(buildTexts()._id).toBe("texts")
    expect(buildTexts()._type).toBe("texts")
  })
})
