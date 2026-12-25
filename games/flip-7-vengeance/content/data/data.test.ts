import { existsSync, readFileSync } from "node:fs"
import { basename, join } from "node:path"
import { assertSeedId, LANGUAGE_IDS } from "@pbgo/content-kit"
import type { LanguageId } from "@pbgo/content-kit"
import { imagesOf, imageValue } from "@pbgo/content-kit/testing"
import type { Doc } from "@pbgo/content-kit/testing"
import { describe, expect, it } from "vitest"
import { CATEGORIES, CATEGORY_KEYS, engineKeyOf, NAMED_CATEGORIES, titleOf } from "../../apps/studio/schemaTypes/constants.ts"
import { CONTENT_DIR, DATASET, ENV_FILE, GAME_DIR, PROJECT_ID, REPO_ROOT, SLUG } from "../config.ts"
import { ART_SLOTS } from "./art-manifest.ts"
import { buildCards, CARD_LIST, cardId } from "./cards.ts"
import { buildGame, GAME_ID } from "./game.ts"
import { buildSettings, SETTINGS_ID } from "./settings.ts"
import { seedDocs } from "./test-fixtures.ts"
import { buildTexts, TEXTS_ID, VICTORY_PHRASES } from "./texts.ts"

type LocaleObject = { _type: "localeString" | "localeText" } & Partial<Record<LanguageId, string>>

const docs = seedDocs

/** Every localeString and localeText of a value, with the path where it sits. */
function localeObjects(value: unknown, path: string): { path: string; value: LocaleObject }[] {
  if (Array.isArray(value)) return value.flatMap((item, index) => localeObjects(item, `${path}[${index}]`))
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>
    if (record._type === "localeString" || record._type === "localeText") return [{ path, value: record as LocaleObject }]
    return Object.entries(record).flatMap(([key, child]) => localeObjects(child, `${path}.${key}`))
  }
  return []
}
const allLocaleObjects = () => docs().flatMap((doc) => localeObjects(doc, doc._id))
/** Every single text that is written, with the document, field and language it belongs to (a language left empty on purpose is no text). */
const allTexts = () =>
  allLocaleObjects().flatMap(({ path, value }) =>
    LANGUAGE_IDS.flatMap((language) => (value[language] === undefined ? [] : [{ where: `${path}.${language}`, language, kind: value._type, text: value[language] as string }])),
  )

// The keys the engine's catalogue takes on (step 8 of `/add-game` writes the engine from these): kebab-case, in this order, the order of the booklet
// (pp. 2–3). A number is `number-<figure>` there, every other card keeps its key. Once the engine exists, a parity test reads them from it.
const NUMBERS = Array.from({ length: 13 }, (_, index) => String(index + 1))
const SPECIALS = ["zero", "unlucky-7", "lucky-13"]
const ACTIONS = ["just-one-more", "flip-four", "swap", "steal", "discard"]
const MODIFIERS = ["minus-2", "minus-4", "minus-6", "minus-8", "minus-10", "divide-2"]
const ENGINE_KEYS = [...NUMBERS.map((key) => `number-${key}`), ...SPECIALS, ...ACTIONS, ...MODIFIERS]
const TYPES = { number: "numberCard", special: "specialCard", action: "actionCard", modifier: "modifierCard" }
/** The number a special number card is worth (booklet pp. 2, 8–9): it counts among the copies of that number. */
const SPECIAL_VALUES: Record<string, number> = { zero: 0, "unlucky-7": 7, "lucky-13": 13 }

describe("the seed documents", () => {
  const count = (type: string) => docs().filter((doc) => doc._type === type).length

  it("are the 30 documents of the seed: 27 cards in four categories, the game, the settings and the texts", () => {
    expect(docs()).toHaveLength(30)
    expect({
      numberCard: count("numberCard"),
      specialCard: count("specialCard"),
      actionCard: count("actionCard"),
      modifierCard: count("modifierCard"),
      game: count("game"),
      settings: count("settings"),
      texts: count("texts"),
    }).toEqual({ numberCard: 13, specialCard: 3, actionCard: 5, modifierCard: 6, game: 1, settings: 1, texts: 1 })
    expect(docs().map((doc) => doc._id)).toEqual([
      ...NUMBERS.map((key) => `number-card-${key}`),
      ...SPECIALS.map((key) => `special-card-${key}`),
      ...ACTIONS.map((key) => `action-card-${key}`),
      ...MODIFIERS.map((key) => `modifier-card-${key}`),
      "game",
      "settings",
      "texts",
    ])
  })

  it("write to `texts` the words of the board, the engine's words, the messages of the game's own codes and the victory phrases, and nothing to `audio` or `interface`", () => {
    expect(docs().filter((doc) => ["audio", "interface"].includes(doc._type))).toEqual([])
    const texts = docs().find((doc) => doc._id === TEXTS_ID) as Doc
    for (const field of ["engineTexts", "errorMessages", "victoryPhrases"]) expect(texts, field).toHaveProperty(field)
    for (const field of ["tagline", "homeTitle", "homeIntro"]) expect(texts, field).not.toHaveProperty(field)
  })

  it("have unique ids", () => {
    const ids = docs().map((doc) => doc._id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it("have plain published ids: the runner makes the drafts", () => {
    for (const { _id } of docs()) {
      expect(() => assertSeedId(_id), _id).not.toThrow()
      expect(_id.startsWith("drafts.") || _id.startsWith("versions."), _id).toBe(false)
    }
  })

  it("keep the game, the settings and the texts as singletons under the id of their type", () => {
    for (const type of ["game", "settings", "texts"]) expect(docs().find((doc) => doc._type === type)?._id).toBe(type)
    expect([GAME_ID, SETTINGS_ID, TEXTS_ID]).toEqual(["game", "settings", "texts"])
  })

  it("hold content only: no system field, no image (the art comes with the files)", () => {
    for (const doc of docs()) {
      for (const field of ["_rev", "_createdAt", "_updatedAt"]) expect(doc, `${doc._id} ${field}`).not.toHaveProperty(field)
      expect(imagesOf(doc), doc._id).toEqual([])
    }
  })

  it("are plain JSON", () => {
    const all = docs()
    expect(JSON.parse(JSON.stringify(all))).toStrictEqual(all)
  })

  it("are built afresh each time, so that a run can never alter the next one", () => {
    const first = docs()
    const second = docs()
    expect(second).toStrictEqual(first)

    // Changing a card of a run must touch neither another card of that run nor the data the next run is built from
    const steal = first.find((doc) => doc._id === cardId("action", "steal")) as Doc
    const swap = first.find((doc) => doc._id === cardId("action", "swap")) as Doc
    steal.name.fr = "changed"
    steal.extra = true

    expect(swap.name.fr).toBe("Échange")
    const untouched = second.find((doc) => doc._id === cardId("action", "steal")) as Doc
    expect(untouched.name.fr).toBe("Vol")
    expect(untouched).not.toHaveProperty("extra")
    expect(docs()).toStrictEqual(second)
  })
})

describe("the cards", () => {
  const cards = () => buildCards() as Doc[]
  const ofType = (type: string) => cards().filter((doc) => doc._type === type)
  const cardOf = (type: string, key: string) => ofType(type).find((doc) => doc.key === key) as Doc
  const label = (doc: Doc) => `${doc._type} ${doc.key}`

  it("come in four categories, one document type each, listed in this order in the Studio: number, special number, action, modifier", () => {
    expect([...CATEGORY_KEYS]).toEqual(["number", "special", "action", "modifier"])
    expect(CATEGORY_KEYS.map((category) => CATEGORIES[category].type)).toEqual(Object.values(TYPES))
    expect(cards().map((doc) => doc._type)).toEqual([
      ...NUMBERS.map(() => "numberCard"),
      ...SPECIALS.map(() => "specialCard"),
      ...ACTIONS.map(() => "actionCard"),
      ...MODIFIERS.map(() => "modifierCard"),
    ])
  })

  it("are the 27 faces of the deck: 13 numbers, 3 special numbers, 5 action cards and 6 modifiers", () => {
    expect({ numberCard: ofType("numberCard").length, specialCard: ofType("specialCard").length, actionCard: ofType("actionCard").length, modifierCard: ofType("modifierCard").length }).toEqual({
      numberCard: 13,
      specialCard: 3,
      actionCard: 5,
      modifierCard: 6,
    })
    // Every key the engine takes on is there once, whatever the category it sits in
    expect(CARD_LIST.map((card) => card.engineKey).sort()).toEqual([...ENGINE_KEYS].sort())
  })

  it("are listed under the simplest key of their category: the figure of a number, a word for the other cards", () => {
    expect(ofType("numberCard").map((doc) => doc.key)).toEqual(NUMBERS)
    expect(ofType("specialCard").map((doc) => doc.key)).toEqual(SPECIALS)
    expect(ofType("actionCard").map((doc) => doc.key)).toEqual(ACTIONS)
    expect(ofType("modifierCard").map((doc) => doc.key)).toEqual(MODIFIERS)
    for (const doc of ofType("numberCard")) expect(doc.key, label(doc)).toMatch(/^[1-9]\d*$/)
    for (const doc of [...ofType("specialCard"), ...ofType("actionCard"), ...ofType("modifierCard")]) expect(doc.key, label(doc)).toMatch(/^[a-z]+(-[a-z0-9]+)*$/)
  })

  it("map back to the key of the engine's catalogue, and keep the order of the booklet within their category", () => {
    expect(engineKeyOf("number", "7")).toBe("number-7")
    expect(engineKeyOf("special", "lucky-13")).toBe("lucky-13")
    expect(engineKeyOf("action", "steal")).toBe("steal")
    expect(engineKeyOf("modifier", "divide-2")).toBe("divide-2")
    const engineKeys = (category: string) => CARD_LIST.filter((card) => card.category === category).map((card) => card.engineKey)
    expect(engineKeys("number")).toEqual(ENGINE_KEYS.filter((key) => key.startsWith("number-")))
    expect(engineKeys("special")).toEqual(ENGINE_KEYS.filter((key) => SPECIALS.includes(key)))
    expect(engineKeys("action")).toEqual(ENGINE_KEYS.filter((key) => ACTIONS.includes(key)))
    expect(engineKeys("modifier")).toEqual(ENGINE_KEYS.filter((key) => MODIFIERS.includes(key)))
  })

  it("get the id <category>-card-<key>", () => {
    expect(cards().map((doc) => doc._id)).toEqual([
      ...NUMBERS.map((key) => `number-card-${key}`),
      ...SPECIALS.map((key) => `special-card-${key}`),
      ...ACTIONS.map((key) => `action-card-${key}`),
      ...MODIFIERS.map((key) => `modifier-card-${key}`),
    ])
    expect(cardId("number", "7")).toBe("number-card-7")
    expect(cardId("special", "unlucky-7")).toBe("special-card-unlucky-7")
    expect(cardId("action", "flip-four")).toBe("action-card-flip-four")
    expect(cardId("modifier", "minus-4")).toBe("modifier-card-minus-4")
    expect(CARD_LIST.map((card) => card.id)).toEqual(cards().map((doc) => doc._id))
  })

  it("have no kind: the category says it", () => {
    for (const doc of cards()) expect(doc, label(doc)).not.toHaveProperty("kind")
  })

  it("have no rule text, and an effect on the cards named by words alone: what the card does, told above the hand while it is looked at", () => {
    for (const doc of cards()) {
      expect(doc, label(doc)).not.toHaveProperty("rule")
      if (["specialCard", "actionCard"].includes(doc._type)) {
        expect(doc.effect?._type, label(doc)).toBe("localeText")
        expect(doc.effect?.en, label(doc)).toBeTruthy()
        expect(doc.effect?.fr, label(doc)).toBeTruthy()
        expect(`${doc.effect.en}${doc.effect.fr}`, label(doc)).not.toContain("'")
      } else expect(doc, label(doc)).not.toHaveProperty("effect")
    }
  })

  it("hold the fields of the Studio form and nothing else: a name on the special numbers and the action cards alone", () => {
    for (const doc of cards()) {
      const fields = ["_id", "_type", "key", "order", "quantity", ...(["specialCard", "actionCard"].includes(doc._type) ? ["name", "effect"] : [])]
      expect(Object.keys(doc).sort(), label(doc)).toEqual(fields.sort())
    }
  })

  it("carry their place in their category, from 0, so that the Studio lists them in the order of the deck", () => {
    for (const type of Object.values(TYPES)) {
      const orders = ofType(type).map((doc) => doc.order)
      expect(orders, type).toEqual(orders.map((_, index) => index))
    }
  })

  it("carry the copies of the box: as many of a number as its value but six 7s and twelve 13s, one of each special number and each modifier, two of each action card", () => {
    for (let value = 1; value <= 13; value++) {
      const expected = value === 7 ? 6 : value === 13 ? 12 : value
      expect(cardOf("numberCard", String(value)).quantity, `number ${value}`).toBe(expected)
    }
    for (const key of SPECIALS) expect(cardOf("specialCard", key).quantity, key).toBe(1)
    for (const key of ACTIONS) expect(cardOf("actionCard", key).quantity, key).toBe(2)
    for (const key of MODIFIERS) expect(cardOf("modifierCard", key).quantity, key).toBe(1)
  })

  it("count, special numbers included, thirteen 13s, twelve 12s and so on down to one 1, and one 0 (booklet p. 2)", () => {
    const copiesOf = (value: number) =>
      ofType("numberCard")
        .filter((doc) => Number(doc.key) === value)
        .reduce((total, doc) => total + (doc.quantity as number), 0) +
      ofType("specialCard")
        .filter((doc) => SPECIAL_VALUES[doc.key as string] === value)
        .reduce((total, doc) => total + (doc.quantity as number), 0)
    expect(copiesOf(0)).toBe(1)
    for (let value = 1; value <= 13; value++) expect(copiesOf(value), `value ${value}`).toBe(value)
    expect(Object.keys(SPECIAL_VALUES)).toEqual(SPECIALS)
  })

  it("make the 108 cards of the box: 92 Number cards (89 plain, 3 special), 10 action cards and 6 modifiers (booklet pp. 2–3)", () => {
    const copies = (type: string) => ofType(type).reduce((total, doc) => total + (doc.quantity as number), 0)
    expect({ numberCard: copies("numberCard"), specialCard: copies("specialCard"), actionCard: copies("actionCard"), modifierCard: copies("modifierCard") }).toEqual({
      numberCard: 89,
      specialCard: 3,
      actionCard: 10,
      modifierCard: 6,
    })
    expect(cards().reduce((total, doc) => total + (doc.quantity as number), 0)).toBe(108)
  })

  describe("names", () => {
    const named = () => [...ofType("specialCard"), ...ofType("actionCard")]

    it("belong to the cards named by words alone: a number or a modifier is the figure printed on it, which its key already says", () => {
      expect([...NAMED_CATEGORIES]).toEqual(["special", "action"])
      for (const doc of [...ofType("numberCard"), ...ofType("modifierCard")]) expect(doc, label(doc)).not.toHaveProperty("name")
      for (const doc of named()) expect(doc, label(doc)).toHaveProperty("name")
    })

    it("are a localeString in the four languages", () => {
      for (const doc of named()) {
        expect(doc.name._type, label(doc)).toBe("localeString")
        expect(Object.keys(doc.name).sort(), label(doc)).toEqual(["_type", ...LANGUAGE_IDS].sort())
      }
    })

    it("are the names the English booklet prints, as the faces print the action cards: no exclamation mark", () => {
      expect(named().map((doc) => doc.name.en)).toEqual(["The Zero", "Unlucky 7", "Lucky 13", "Just One More", "Flip Four", "Swap", "Steal", "Discard"])
      for (const doc of named()) expect(doc.name.en, label(doc)).not.toContain("!")
    })

    it("are the names the French booklet prints", () => {
      expect(named().map((doc) => doc.name.fr)).toEqual(["Le Zéro", "7 Porte-malheur", "13 Porte-bonheur", "Juste une dernière", "Quatre à la suite", "Échange", "Vol", "Défausse"])
    })

    it("are the names the German booklet prints (KOSMOS, \"Flip 7: Voll Fies!\"), and the Spanish ones, three of them the Mercurio edition's: Cambio, Robo, Descarte", () => {
      expect(named().map((doc) => doc.name.de)).toEqual(["Die Null", "Unlucky 7", "Lucky 13", "Just 1 More & Freeze", "Flip Four", "Switch", "Steal", "Burn"])
      expect(named().map((doc) => doc.name.es)).toEqual(["El Cero", "7 de la mala suerte", "13 de la suerte", "Solo una más", "Cuatro seguidas", "Cambio", "Robo", "Descarte"])
    })

    it("are the titles the Studio lists for the key of the card, in English", () => {
      for (const doc of ofType("specialCard")) expect(doc.name.en, label(doc)).toBe(titleOf(CATEGORIES.special.choices, doc.key))
      for (const doc of ofType("actionCard")) expect(doc.name.en, label(doc)).toBe(titleOf(CATEGORIES.action.choices, doc.key))
    })

    it("are unique within a language", () => {
      for (const language of LANGUAGE_IDS) {
        const names = named().map((doc) => doc.name[language] as string)
        expect(new Set(names).size, language).toBe(names.length)
      }
    })

    it("are not needed on the figure cards: the Studio lists a number or a modifier under the figure printed on it", () => {
      for (const doc of ofType("numberCard")) expect(titleOf(CATEGORIES.number.choices, doc.key), label(doc)).toBe(String(doc.key))
      for (const points of [2, 4, 6, 8, 10]) expect(titleOf(CATEGORIES.modifier.choices, `minus-${points}`), `minus-${points}`).toBe(`−${points}`)
      expect(titleOf(CATEGORIES.modifier.choices, "divide-2")).toBe("÷2")
    })
  })
})

describe("the game", () => {
  it("is an empty singleton: its images (card back, stickers, box, mat) come with the art", () => {
    expect(GAME_ID).toBe("game")
    expect(buildGame()).toEqual({ _id: "game", _type: "game" })
  })
})

describe("the settings", () => {
  const settings = () => buildSettings() as Doc

  it("hold the description, the credits and the publisher, and nothing else", () => {
    expect(Object.keys(settings()).sort()).toEqual(["_id", "_type", "creditsAuthors", "creditsAuthorsI18n", "descriptionI18n", "publisher", "publisherUrl"])
    expect(settings()._id).toBe(SETTINGS_ID)
    expect(settings()._type).toBe("settings")
  })

  it("describe the game in every language, in at least the 80 characters the Launch list asks for and at most the 400 the gamemaster keeps", () => {
    expect(settings().descriptionI18n._type).toBe("localeText")
    for (const language of LANGUAGE_IDS) {
      const text = settings().descriptionI18n[language] as string
      expect(text.length, language).toBeGreaterThanOrEqual(80)
      expect(text.length, language).toBeLessThanOrEqual(400)
    }
    // The localized description is read first and holds every language, so the single-language one stays empty
    expect(settings()).not.toHaveProperty("description")
  })

  it("credit the two designers the booklets name, Eric Olsen and Alyssa Swatek, in every language", () => {
    expect(settings().creditsAuthorsI18n._type).toBe("localeString")
    expect(settings().creditsAuthorsI18n).toEqual({
      _type: "localeString",
      fr: "Eric Olsen et Alyssa Swatek",
      en: "Eric Olsen and Alyssa Swatek",
      es: "Eric Olsen y Alyssa Swatek",
      de: "Eric Olsen und Alyssa Swatek",
    })
    // The footer falls back to the French field when the localized one is empty, so both are filled
    expect(settings().creditsAuthors).toBe(settings().creditsAuthorsI18n.fr)
  })

  it("name the publisher of the English edition and link to it, as the platform's catalog does", () => {
    expect(settings().publisher).toBe("The Op Games")
    const url = new URL(settings().publisherUrl)
    expect(url.protocol).toBe("https:")
    expect(url.hostname).toBe("theop.games")
  })

  it("leave the rulebooks alone: `pnpm game-rules` put them in the draft, and the seed only fills gaps", () => {
    for (const field of ["rulesPdfFr", "rulesPdfEn", "rulesPdfEs", "rulesPdfDe", "rulesPdfFrFile", "rulesPdfEnFile", "rulesPdfEsFile", "rulesPdfDeFile"]) {
      expect(settings(), field).not.toHaveProperty(field)
    }
  })

  it("hold short strings only", () => {
    for (const [field, value] of Object.entries(settings())) {
      if (typeof value === "string") expect(value.length, field).toBeLessThan(200)
    }
  })
})

describe("the victory phrases", () => {
  const phrases = () => (buildTexts() as Doc).victoryPhrases as { _type: string } & Record<LanguageId, string[]>
  const every = (check: (phrase: string, where: string) => void) => {
    for (const language of LANGUAGE_IDS) for (const phrase of phrases()[language]) check(phrase, `${language}: ${phrase}`)
  }

  it("are a localeStringList: the four languages and nothing else, each the list of the seed's data", () => {
    expect(phrases()._type).toBe("localeStringList")
    expect(Object.keys(phrases()).sort()).toEqual(["_type", ...LANGUAGE_IDS].sort())
    for (const language of LANGUAGE_IDS) expect(phrases()[language], language).toEqual(VICTORY_PHRASES[language])
  })

  it("are five in every language, as Flip 7's are", () => {
    for (const language of LANGUAGE_IDS) expect(phrases()[language], language).toHaveLength(5)
  })

  it("name the winner and their points once each, and hold no other braces", () => {
    every((phrase, where) => {
      expect(phrase.match(/\{pseudo\}/g), where).toHaveLength(1)
      expect(phrase.match(/\{points\}/g), where).toHaveLength(1)
      expect(phrase.replace(/\{(pseudo|points)\}/g, ""), where).not.toMatch(/[{}]/)
    })
  })

  it("lead into the winner: the announcement of the end shows the words before `{pseudo}` and writes the winner and their points under them, so none starts with it and `{points}` comes after it", () => {
    every((phrase, where) => {
      const [before = ""] = phrase.split("{pseudo}")
      // what core's `winnerAnnouncement` keeps of a phrase as the head of the announcement
      expect(before.replace(/[\s:,–-]+$/, "").trim(), where).not.toBe("")
      expect(before, where).not.toContain("{points}")
    })
  })

  it("follow the typography of the other texts: trimmed, one line, one space at a time, the typographic apostrophe, no marker", () => {
    every((phrase, where) => {
      expect(phrase, where).toBe(phrase.trim())
      expect(phrase, where).not.toMatch(/ {2}|\t|[\r\n]/)
      expect(phrase, where).not.toContain("'")
      expect(phrase, where).not.toMatch(/\bTODO\b|\b(tbd|fixme|lorem|ipsum|placeholder|xxx)\b|\?\?|<\/?[a-z]|https?:\/\//i)
    })
  })

  it("put a space before a colon, an exclamation mark or a question mark in French, and none in the other languages", () => {
    for (const phrase of phrases().fr) expect(phrase, phrase).not.toMatch(/[^ ][!?:]/)
    for (const language of ["en", "es", "de"] as const) for (const phrase of phrases()[language]) expect(phrase, phrase).not.toMatch(/ [!?:]/)
  })

  it("never put the winner after a French «de», which a name beginning with a vowel would want as «d’»", () => {
    for (const phrase of phrases().fr) expect(phrase, phrase).not.toMatch(/\bde \{pseudo\}/)
  })

  it("differ from one another, in a language and from a language to the next", () => {
    const all = LANGUAGE_IDS.flatMap((language) => phrases()[language])
    expect(new Set(all).size).toBe(all.length)
  })

  it("stay inside what a screen of the game over can hold", () => {
    every((phrase, where) => expect(phrase.length, where).toBeLessThanOrEqual(120))
  })
})

describe("every text", () => {
  it("is in the four languages", () => {
    const objects = allLocaleObjects()
    // the names and the effects of the 3 special numbers and of the 5 action cards, the description and the credits, the 40 words of the board, the 6 words of the engine and the messages of its 2 own codes
    expect(objects).toHaveLength(66)
    for (const { path, value } of objects) expect(Object.keys(value).sort(), path).toEqual(["_type", ...LANGUAGE_IDS].sort())
  })

  it("has no space around it, no double space, no tab", () => {
    for (const { where, text } of allTexts()) {
      expect(text, where).toBe(text.trim())
      expect(text, where).not.toMatch(/ {2}|\t/)
    }
  })

  it("uses the typographic apostrophe, never the straight one", () => {
    for (const { where, text } of allTexts()) expect(text, where).not.toContain("'")
  })

  it("keeps a title on one line", () => {
    for (const { where, kind, text } of allTexts()) if (kind === "localeString") expect(text, where).not.toMatch(/[\r\n]/)
  })

  it("has no placeholder, no markup, no address", () => {
    for (const { where, text } of allTexts()) {
      // `todo` is also a Spanish word ("sobre todo"): only the capitalised marker counts
      expect(text, where).not.toMatch(/\bTODO\b/)
      expect(text, where).not.toMatch(/\b(tbd|fixme|lorem|ipsum|placeholder|xxx)\b/i)
      expect(text, where).not.toMatch(/\?\?|…\s*$|<\/?[a-z]|https?:\/\//i)
    }
  })

  it("is written in its own language: no long text is the same in two languages", () => {
    for (const { path, value } of allLocaleObjects()) {
      const longOnes = LANGUAGE_IDS.map((language) => value[language]).filter((text): text is string => typeof text === "string" && text.length >= 30)
      expect(new Set(longOnes).size, path).toBe(longOnes.length)
    }
  })

  it("is at most 4 000 characters, so that a Studio text field stays readable", () => {
    for (const { where, text } of allTexts()) expect(text.length, where).toBeLessThan(4000)
  })
})

describe("the configuration", () => {
  it("points at the project of the registry, the single source of project ids", async () => {
    // Loaded by its path, as scripts/lib.sh does: a static import would pull all of @pbgo/core into the typecheck of this folder
    const { GAMES } = (await import(/* @vite-ignore */ join(REPO_ROOT, "packages/games/src/registry.ts"))) as { GAMES: { slug: string; sanityProjectId: string }[] }
    const entries = GAMES.filter((game) => game.slug === SLUG)
    expect(entries).toHaveLength(1)
    expect(entries[0]?.sanityProjectId).toBe(PROJECT_ID)
    expect(PROJECT_ID).toBe("ztuwgkfd")
  })

  it("points at the same project as the studio", () => {
    for (const file of ["sanity.config.ts", "sanity.cli.ts"]) expect(readFileSync(join(GAME_DIR, "apps/studio", file), "utf8"), file).toContain(PROJECT_ID)
  })

  it("writes to the production dataset of the game it lives in", () => {
    expect(DATASET).toBe("production")
    expect(SLUG).toBe("flip-7-vengeance")
    expect(basename(GAME_DIR)).toBe(SLUG)
    expect(basename(CONTENT_DIR)).toBe("content")
  })

  it("finds the repository root, and the env file where the web app keeps it", () => {
    expect(existsSync(join(REPO_ROOT, "pnpm-workspace.yaml"))).toBe(true)
    expect(ENV_FILE).toBe(join(REPO_ROOT, "apps/web/.env.local"))
  })
})

describe("the art slots", () => {
  const image = imageValue
  const isFace = (slot: (typeof ART_SLOTS)[number]) => slot.docId.includes("-card-")
  const faces = ART_SLOTS.filter((slot) => isFace(slot) && !slot.name.endsWith("-en"))
  const englishFaces = ART_SLOTS.filter((slot) => isFace(slot) && slot.name.endsWith("-en"))
  const docOf = (slot: (typeof ART_SLOTS)[number]) => docs().find((candidate) => candidate._id === slot.docId) as Doc

  it("are 61: two per card (27 French faces and 27 English ones), the card back, the bust sticker and the bonus badge, the box (front and back), the mat and the logo", () => {
    expect(ART_SLOTS).toHaveLength(61)
    expect(faces).toHaveLength(27)
    expect(englishFaces).toHaveLength(27)
    expect(ART_SLOTS.filter((slot) => slot.docId === GAME_ID).map((slot) => slot.name)).toEqual(["card-back", "bust", "bonus", "box-front", "box-back", "mat"])
    expect(ART_SLOTS.filter((slot) => slot.docId === SETTINGS_ID).map((slot) => slot.name)).toEqual(["logo"])
  })

  it("name each face after the key of the engine's catalogue (number-7, lucky-13, steal, minus-4…), category by category as the Studio lists them", () => {
    expect(faces.map((slot) => slot.name)).toEqual(ENGINE_KEYS)
    expect(faces.map((slot) => slot.docId)).toEqual([
      ...NUMBERS.map((key) => `number-card-${key}`),
      ...SPECIALS.map((key) => `special-card-${key}`),
      ...ACTIONS.map((key) => `action-card-${key}`),
      ...MODIFIERS.map((key) => `modifier-card-${key}`),
    ])
  })

  it("name each English face after the French one, with `-en`, and place it in the English visual of the same card", () => {
    expect(englishFaces.map((slot) => slot.name)).toEqual(faces.map((slot) => `${slot.name}-en`))
    expect(englishFaces.map((slot) => slot.docId)).toEqual(faces.map((slot) => slot.docId))
    for (const slot of englishFaces) {
      const doc = docOf(slot)
      slot.place(doc, image(slot.name))
      expect(imagesOf(doc).map(({ path }) => path), slot.name).toEqual(["$.imageEn"])
    }
  })

  it("also accept the figure printed on a number, the names of the owner's files (CARD_NUMBER_07.svg…) and `back` for the card back", () => {
    const aliases = Object.fromEntries(ART_SLOTS.filter((slot) => slot.aliases?.length).map((slot) => [slot.name, slot.aliases]))
    expect(aliases).toEqual({
      ...Object.fromEntries(NUMBERS.map((key) => [`number-${key}`, [key, `card-number-${key.padStart(2, "0")}`]])),
      zero: ["card-special-zero"],
      "unlucky-7": ["card-special-unlucky-seven"],
      "lucky-13": ["card-special-lucky-thirteen"],
      ...Object.fromEntries(ACTIONS.map((key) => [key, [`card-action-${key}`]])),
      ...Object.fromEntries(MODIFIERS.map((key) => [key, [`card-modifier-${key}`]])),
      "card-back": ["back"],
    })
  })

  it("are named in lower-case words joined by hyphens, a figure included", () => {
    for (const slot of ART_SLOTS) for (const name of [slot.name, ...(slot.aliases ?? [])]) expect(name, name).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
  })

  it("share no name, aliases included", () => {
    const names = ART_SLOTS.flatMap((slot) => [slot.name, ...(slot.aliases ?? [])])
    expect(new Set(names).size).toBe(names.length)
  })

  it("have a label and a sensible size", () => {
    for (const slot of ART_SLOTS) {
      expect(slot.label.length, slot.name).toBeGreaterThan(3)
      expect(slot.maxSize, slot.name).toBeGreaterThanOrEqual(256)
      expect(slot.maxSize, slot.name).toBeLessThanOrEqual(2400)
    }
    const labels = ART_SLOTS.map((slot) => slot.label)
    expect(new Set(labels).size).toBe(labels.length)
  })

  it("ask for the proportions of a card (5:7) on the faces and the back, and for none on the rest", () => {
    for (const slot of ART_SLOTS) {
      if (isFace(slot) || slot.name === "card-back") expect(slot.ratio, slot.name).toEqual([5, 7])
      else expect(slot.ratio, slot.name).toBeUndefined()
    }
  })

  it("all aim at a document of the seed", () => {
    const ids = new Set(docs().map((doc) => doc._id))
    for (const slot of ART_SLOTS) expect(ids.has(slot.docId), slot.name).toBe(true)
  })

  it("put the image in one field of their document, and nowhere else", () => {
    for (const slot of ART_SLOTS) {
      const doc = docOf(slot)
      const before = JSON.parse(JSON.stringify(doc))
      slot.place(doc, image(slot.name))
      expect(imagesOf(before), slot.name).toEqual([])
      expect(imagesOf(doc), slot.name).toHaveLength(1)
      // everything but that field is as it was
      const copy = JSON.parse(JSON.stringify(doc))
      const path = imagesOf(doc)[0]!.path
      const segments = path.replace(/^\$\./, "").split(".")
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      let holder: any = copy
      for (const segment of segments.slice(0, -1)) holder = holder[segment]
      delete holder[segments.at(-1) as string]
      expect(copy, slot.name).toEqual(before)
    }
  })

  describe("aim at", () => {
    const where = (name: string) => {
      const slot = ART_SLOTS.find((candidate) => candidate.name === name)
      if (!slot) throw new Error(`no slot ${name}`)
      const doc = docOf(slot)
      slot.place(doc, image(name))
      return `${doc._type}:${imagesOf(doc)[0]?.path}`
    }

    it("the image of the card face that carries its key, in the document type of its category", () => {
      for (const name of ["number-1", "number-7", "number-13"]) expect(where(name)).toBe("numberCard:$.image")
      for (const name of SPECIALS) expect(where(name)).toBe("specialCard:$.image")
      for (const name of ACTIONS) expect(where(name)).toBe("actionCard:$.image")
      for (const name of MODIFIERS) expect(where(name)).toBe("modifierCard:$.image")
    })

    it("the images of the game singleton and the shared logo of the settings", () => {
      expect(where("card-back")).toBe("game:$.cardBack")
      expect(where("bust")).toBe("game:$.bust")
      expect(where("bonus")).toBe("game:$.bonus")
      expect(where("box-front")).toBe("game:$.boxFront")
      expect(where("box-back")).toBe("game:$.boxBack")
      expect(where("mat")).toBe("game:$.mat")
      expect(where("logo")).toBe("settings:$.logo")
    })

    it("a field of its own: no two slots aim at the same one", () => {
      const targets = ART_SLOTS.map((slot) => {
        const doc = docOf(slot)
        slot.place(doc, image(slot.name))
        return `${doc._id}${imagesOf(doc)[0]?.path}`
      })
      expect(new Set(targets).size).toBe(targets.length)
    })
  })
})
