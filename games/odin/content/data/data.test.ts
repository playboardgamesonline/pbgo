import { readFileSync } from "node:fs"
import { join } from "node:path"
import { assertSeedId, LANGUAGE_IDS } from "@pbgo/content-kit"
import { type Doc, imagesOf } from "@pbgo/content-kit/testing"
import { describe, expect, it } from "vitest"
import { COLOR_KEYS, COLORS, NUMBERS } from "../../apps/studio/schemaTypes/constants.ts"
import { DATASET, PROJECT_ID, REPO_ROOT, SLUG } from "../config.ts"
import { ART_SLOTS } from "./art-manifest.ts"
import { CARD_LIST, buildCards, cardId } from "./cards.ts"
import { buildColors, colorId } from "./colors.ts"
import { buildSeedDocs } from "./index.ts"
import { AUTHORS, buildSettings, DESCRIPTIONS, TITLE } from "./settings.ts"
import { BOARD_WORDS, buildTexts, ENGINE_TEXTS, ERROR_MESSAGES, VICTORY_PHRASES } from "./texts.ts"
import { seedDocs } from "./test-fixtures.ts"

describe("the seed", () => {
  it("is the one of the game of the registry: its slug and its Sanity project", () => {
    const registry = readFileSync(join(REPO_ROOT, "packages/games/src/registry.ts"), "utf8")
    const entry = registry.slice(registry.indexOf(`slug: "${SLUG}"`))
    expect(entry.slice(0, entry.indexOf("\n  },"))).toContain(`sanityProjectId: "${PROJECT_ID}"`)
    expect(DATASET).toBe("production")
  })

  it("writes the six colours, the 54 cards, the card of each expansion, the game, the settings and the texts, each with an id of its own", () => {
    const docs = buildSeedDocs()
    expect(docs).toHaveLength(6 + 54 + 2 + 3)
    expect(new Set(docs.map((doc) => doc._id)).size).toBe(docs.length)
    for (const doc of docs) assertSeedId(doc._id)
    const count = (type: string) => docs.filter((doc) => doc._type === type).length
    expect({ color: count("color"), card: count("card"), game: count("game"), settings: count("settings"), texts: count("texts"), specialCard: count("specialCard") }).toEqual({ color: 6, card: 54, game: 1, settings: 1, texts: 1, specialCard: 2 })
  })

  it("keeps the three singletons under the name of their type, which is how the Studio addresses them", () => {
    for (const type of ["game", "settings", "texts"]) expect(seedDocs().find((doc) => doc._type === type)?._id).toBe(type)
  })

  it("gives fresh objects on every build, so a run that completes them changes nothing for the next", () => {
    const first = buildSeedDocs()
    ;(first[0] as unknown as { key: string }).key = "changed"
    expect(buildSeedDocs()[0]).not.toBe(first[0])
    expect((buildSeedDocs()[0] as unknown as { key: string }).key).toBe("black")
  })

  it("never publishes: every id is a plain id the runner turns into a draft", () => {
    for (const doc of seedDocs()) expect(doc._id.startsWith("drafts.") || doc._id.startsWith("versions.")).toBe(false)
  })

  it("seeds no rules document: the rules are the publisher's PDFs, in the settings", () => {
    expect(seedDocs().filter((doc) => doc._type === "rules" || doc._id === "rules")).toEqual([])
  })

  it("carries nothing but content: no revision, no date, no image reference, and plain JSON", () => {
    const all = seedDocs()
    for (const doc of all) {
      for (const field of ["_rev", "_createdAt", "_updatedAt"]) expect(doc, `${doc._id} ${field}`).not.toHaveProperty(field)
      expect(imagesOf(doc), doc._id).toEqual([])
    }
    expect(JSON.parse(JSON.stringify(all))).toStrictEqual(all)
  })
})

describe("the colours", () => {
  const colors = () => seedDocs().filter((doc) => doc._type === "color")

  it("are the six of the owner's card files, in the order of their keys, each under the id of its key", () => {
    expect(colors().map((color) => color.key)).toEqual([...COLOR_KEYS])
    expect(colors().map((color) => color._id)).toEqual(["color-black", "color-blue", "color-green", "color-orange", "color-pink", "color-red"])
    expect(colorId("red")).toBe("color-red")
    expect(buildColors()).toHaveLength(6)
  })

  it("are named in English with the word of the card files, and in French with the draft the agent chose for the owner to read", () => {
    expect(colors().map((color) => color.name.en)).toEqual(["Black", "Blue", "Green", "Orange", "Pink", "Red"])
    expect(colors().map((color) => color.name.en)).toEqual(COLORS.map((choice) => choice.title))
    expect(colors().map((color) => color.name.fr)).toEqual(["Noir", "Bleu", "Vert", "Orange", "Rose", "Rouge"])
  })

  it("leave Spanish and German empty: nothing is translated that has no source, and the Studio shows the gap", () => {
    for (const color of colors()) expect(Object.keys(color.name).sort(), color._id).toEqual(["_type", "en", "fr"])
  })

  it("carry nothing but their key and their name", () => {
    for (const color of colors()) expect(Object.keys(color).sort(), color._id).toEqual(["_id", "_type", "key", "name"])
  })

  it("are written as the other seeds write: trimmed, one space at a time, no straight apostrophe", () => {
    for (const color of colors()) {
      for (const language of ["en", "fr"]) {
        const name = color.name[language] as string
        expect(name, `${color._id} ${language}`).toBe(name.trim())
        expect(name, `${color._id} ${language}`).not.toMatch(/ {2}|\t|[\r\n]|'/)
        expect(name.length, `${color._id} ${language}`).toBeGreaterThan(0)
      }
    }
  })
})

describe("the cards", () => {
  const cards = () => seedDocs().filter((doc) => doc._type === "card")

  it("are the 54 of the box: one card of each number from 1 to 9 in each of the six colours (rulebook, p. 1)", () => {
    expect(cards()).toHaveLength(54)
    const pairs = cards().map((card) => `${card.color} ${card.number}`)
    expect(new Set(pairs).size).toBe(54)
    for (const color of COLOR_KEYS) expect(cards().filter((card) => card.color === color).map((card) => card.number), color).toEqual([...NUMBERS])
    for (const number of NUMBERS) expect(cards().filter((card) => card.number === number), String(number)).toHaveLength(6)
  })

  it("are filed colour by colour, 1 to 9 in each, under the id of the owner's file name (`CARD_RED_3.png` is `card-red-3`)", () => {
    expect(cards().map((card) => card._id)).toEqual(COLOR_KEYS.flatMap((color) => NUMBERS.map((number) => `card-${color}-${number}`)))
    expect(cardId("red", 3)).toBe("card-red-3")
    expect(CARD_LIST.map((card) => card.id)).toEqual(cards().map((card) => card._id))
    expect(buildCards()).toHaveLength(54)
  })

  it("carry their number and their colour only: no name, no quantity, no effect and no rule", () => {
    for (const card of cards()) expect(Object.keys(card).sort(), card._id).toEqual(["_id", "_type", "color", "number"])
  })

  it("pick their colour among the colours of the seed, by key", () => {
    const keys = new Set(seedDocs().filter((doc) => doc._type === "color").map((color) => color.key))
    for (const card of cards()) expect(keys.has(card.color), card._id).toBe(true)
  })
})

describe("the settings", () => {
  const settings = () => buildSettings() as Doc

  it("hold the title and the description, the credits and the publisher, and nothing else: the logo, the colours and the rulebooks are the Studio's", () => {
    expect(Object.keys(settings()).sort()).toEqual(["_id", "_type", "creditsAuthors", "creditsAuthorsI18n", "descriptionI18n", "publisher", "publisherUrl", "title"])
  })

  it("name the game as the platform's catalog does", () => {
    expect(TITLE).toBe("Odin")
    expect(settings().title).toBe(TITLE)
  })

  it("describe the game in every language, in at least the 80 characters the Launch list asks for and at most the 400 the gamemaster keeps", () => {
    const description = settings().descriptionI18n as Record<string, string>
    expect(Object.keys(description).sort()).toEqual(["_type", ...LANGUAGE_IDS].sort())
    expect(description._type).toBe("localeText")
    for (const language of LANGUAGE_IDS) {
      expect(description[language], language).toBe(DESCRIPTIONS[language])
      expect(description[language]!.length, language).toBeGreaterThanOrEqual(80)
      expect(description[language]!.length, language).toBeLessThanOrEqual(400)
    }
    // The localized description is read first and holds every language, so the single-language one stays empty
    expect(settings()).not.toHaveProperty("description")
  })

  it("write the description as the other texts: trimmed, one line, one space at a time, no straight apostrophe, no marker, each language its own", () => {
    for (const [language, text] of Object.entries(DESCRIPTIONS)) {
      expect(text, language).toBe(text.trim())
      expect(text, language).not.toMatch(/ {2}|\t|[\r\n]|'/)
      expect(text, language).not.toMatch(/\bTODO\b|\b(tbd|fixme|lorem|ipsum|placeholder|xxx)\b|\?\?|<\/?[a-z]|https?:\/\/|[{}]/i)
    }
    expect(new Set(Object.values(DESCRIPTIONS)).size).toBe(LANGUAGE_IDS.length)
  })
})

describe("the credits", () => {
  it("name the three designers as each rulebook writes them, the publisher and the website it prints, and no illustrator, which `settings` has no field for", () => {
    const settings = buildSettings()
    expect(settings.creditsAuthors).toBe("Gary Kim, Hope S. Hwang et Yohan Goh")
    expect(settings.creditsAuthorsI18n).toEqual({ _type: "localeString", fr: "Gary Kim, Hope S. Hwang et Yohan Goh", en: "Gary Kim, Hope S. Hwang and Yohan Goh" })
    expect(AUTHORS.fr).toBe(settings.creditsAuthors)
    expect(settings.publisher).toBe("Helvetiq")
    expect(settings.publisherUrl).toBe("https://helvetiq.com")
  })
})

describe("the art slots", () => {
  it("are the 54 faces, the faces of the two cards of the expansions, the back of the cards, the mat, the logo and the favicon", () => {
    expect(ART_SLOTS.map((slot) => slot.name)).toEqual([...CARD_LIST.map((card) => card.id), "card-thor", "card-goat", "card-back", "mat", "logo", "favicon"])
    expect(ART_SLOTS).toHaveLength(60)
  })

  it("give the faces and the back the proportions of the owner's card files, 338 by 676", () => {
    const cards = ART_SLOTS.filter((slot) => slot.name.startsWith("card-"))
    expect(cards).toHaveLength(57)
    for (const slot of cards) expect(slot.ratio, slot.name).toEqual([338, 676])
  })

  it("answer to the names of the owner's files, as they are", () => {
    const files = [...COLOR_KEYS.flatMap((color) => NUMBERS.map((number) => `CARD_${color.toUpperCase()}_${number}`)), "CARD_THOR_10", "CARD_GOAT", "CARD_BACK", "LOGO_ODIN", "FAVICON_ODIN"].map((name) => name.toLowerCase().replaceAll("_", "-"))
    expect(files).toHaveLength(59)
    for (const name of files) expect(ART_SLOTS.filter((slot) => slot.name === name || slot.aliases?.includes(name)), name).toHaveLength(1)
  })

  it("aim at documents of the seed", () => {
    const ids = new Set(seedDocs().map((doc) => doc._id))
    for (const slot of ART_SLOTS) expect(ids.has(slot.docId), slot.name).toBe(true)
  })
})

describe("the texts", () => {
  const texts = () => buildTexts() as Doc

  it("are the one `texts` document of the Studio, with the messages of the game's own refusals, the engine's words, the words of the board and the victory phrase", () => {
    expect(texts()._id).toBe("texts")
    expect(Object.keys(texts()).sort()).toEqual(["_id", "_type", "engineTexts", "errorMessages", "victoryPhrases", ...BOARD_WORDS.map(({ key }) => key)].sort())
  })

  it("word the five refusals of the rules of a play once each, keyed by their code, in English and in French", () => {
    expect(ERROR_MESSAGES.map(({ code }) => code)).toEqual(["LEAD_ONE_CARD", "CANNOT_PASS", "WRONG_COUNT", "NOT_A_SET", "TOO_LOW"])
    const items = texts().errorMessages as { _key: string; _type: string; code: string; message: object }[]
    expect(items.map((item) => [item._key, item._type, item.code])).toEqual(ERROR_MESSAGES.map(({ code }) => [code, "errorMessage", code]))
    for (const item of items) expect(Object.keys(item.message).sort(), item.code).toEqual(["_type", "en", "fr"])
  })

  it("write the messages as sentences of the rulebooks: trimmed, one line, the typographic apostrophe, a full stop, French and English apart", () => {
    for (const { code, ...said } of ERROR_MESSAGES) {
      for (const [language, text] of Object.entries(said)) {
        expect(text, `${code}.${language}`).toBe(text.trim())
        expect(text, `${code}.${language}`).not.toMatch(/ {2}|\t|[\r\n]|'/)
        expect(text, `${code}.${language}`).toMatch(/\.$/)
        expect(text.length, `${code}.${language}`).toBeLessThanOrEqual(140)
        expect(text, `${code}.${language}`).not.toMatch(/\bTODO\b|\b(tbd|fixme|lorem|ipsum|placeholder|xxx)\b|\?\?|<\/?[a-z]|https?:\/\/|[{}]/i)
      }
      expect(said.fr, code).not.toBe(said.en)
    }
  })

  it("name each expansion and say what it does, then the two lines of the score once each: the hands played and the hands finished first", () => {
    const keys = ["option.odin-thors-hammer.label", "option.odin-thors-hammer.help", "option.odin-grumpy-goat.label", "option.odin-grumpy-goat.help", "score.hands", "score.ended"]
    expect(ENGINE_TEXTS.map(({ key }) => key)).toEqual(keys)
    expect((texts().engineTexts as { _type: string; key: string }[]).map((item) => [item._type, item.key])).toEqual(keys.map((key) => ["engineText", key]))
  })

  it("name the expansions as their rules sheets do", () => {
    const said = (key: string) => ENGINE_TEXTS.find((text) => text.key === key)
    expect(said("option.odin-thors-hammer.label")).toMatchObject({ en: "Thor’s Hammer", fr: "Le Marteau de Thor" })
    expect(said("option.odin-grumpy-goat.label")).toMatchObject({ en: "Grumpy Goat", fr: "La chèvre ronchon" })
  })

  it("use the words of each rulebook: a hand in English, une manche in French", () => {
    for (const { key, en, fr } of ENGINE_TEXTS.filter((text) => text.key.startsWith("score."))) {
      expect(en, key).toMatch(/^Hands /)
      expect(fr, key).toMatch(/^Manches /)
    }
  })

  it("are written in English and in French, and leave Spanish and German empty: nothing is translated that has no source, and the board shows the English", () => {
    for (const item of texts().engineTexts as { key: string; text: object }[]) expect(Object.keys(item.text).sort(), item.key).toEqual(["_type", "en", "fr"])
  })

  it("follow the typography of the other texts: trimmed, one line, one space at a time, no straight apostrophe, no marker, a label short enough for a chip of the end screen", () => {
    for (const { key, ...said } of ENGINE_TEXTS) {
      for (const [language, text] of Object.entries(said)) {
        expect(text, `${key}.${language}`).toBe(text.trim())
        expect(text.length, `${key}.${language}`).toBeGreaterThan(0)
        expect(text.length, `${key}.${language}`).toBeLessThanOrEqual(key.endsWith(".help") ? 200 : 32)
        expect(text, `${key}.${language}`).not.toMatch(/ {2}|\t|[\r\n]|'/)
        expect(text, `${key}.${language}`).not.toMatch(/\bTODO\b|\b(tbd|fixme|lorem|ipsum|placeholder|xxx)\b|\?\?|<\/?[a-z]|https?:\/\/|[{}]/i)
      }
      expect(said.fr, key).not.toBe(said.en)
    }
  })
})

describe("the victory phrase", () => {
  const phrases = () => (buildTexts() as Doc).victoryPhrases as { _type: string } & Record<string, string[]>

  it("is a localeStringList in English and in French, and leaves Spanish and German empty: the English is shown", () => {
    expect(phrases()._type).toBe("localeStringList")
    expect(Object.keys(phrases()).sort()).toEqual(["_type", "en", "fr"])
  })

  it("is one phrase in each language: the game over reads the same sentence", () => {
    expect(VICTORY_PHRASES.en).toHaveLength(1)
    expect(VICTORY_PHRASES.fr).toHaveLength(1)
  })

  it("names the winner and their points once each, the winner after the words the announcement shows, and holds no other braces", () => {
    for (const [language, list] of Object.entries(VICTORY_PHRASES)) {
      for (const phrase of list) {
        expect(phrase.match(/\{pseudo\}/g), language).toHaveLength(1)
        expect(phrase.match(/\{points\}/g), language).toHaveLength(1)
        expect(phrase.replace(/\{pseudo\}|\{points\}/g, ""), language).not.toMatch(/[{}]/)
        expect(phrase.split("{pseudo}")[0]!.trim().length, language).toBeGreaterThan(10)
      }
    }
  })

  it("follows the typography of the other texts: trimmed, one line, one space at a time, no straight apostrophe, French and English apart", () => {
    for (const [language, list] of Object.entries(VICTORY_PHRASES)) {
      for (const phrase of list) {
        expect(phrase, language).toBe(phrase.trim())
        expect(phrase, language).not.toMatch(/ {2}|\t|[\r\n]|'/)
      }
    }
    expect(VICTORY_PHRASES.fr[0]).not.toBe(VICTORY_PHRASES.en[0])
  })
})
