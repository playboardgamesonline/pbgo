import { readFileSync } from "node:fs"
import { join } from "node:path"
import { assertSeedId, LANGUAGE_IDS } from "@pbgo/content-kit"
import type { LanguageId } from "@pbgo/content-kit"
import type { Doc } from "@pbgo/content-kit/testing"
import { describe, expect, it } from "vitest"
import { COPIES, NUMBER_CHOICES, NUMBERS } from "../../apps/studio/schemaTypes/constants.ts"
import { DATASET, PROJECT_ID, REPO_ROOT, SLUG } from "../config.ts"
import { ART_SLOTS, ownerFaceNumber } from "./art-manifest.ts"
import { buildCards, CARD_LIST, cardId } from "./cards.ts"
import { buildGame, GAME_ID } from "./game.ts"
import { buildSeedDocs } from "./index.ts"
import { buildSettings, DESCRIPTIONS, SETTINGS_ID, TITLE } from "./settings.ts"
import { seedDocs } from "./test-fixtures.ts"
import { BOARD_WORDS, buildTexts, ENGINE_TEXTS, ERROR_MESSAGES, TEXTS_ID, VICTORY_PHRASES } from "./texts.ts"

type LocaleObject = { _type: "localeString" | "localeText" } & Partial<Record<LanguageId, string>>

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
const allLocaleObjects = () => seedDocs().flatMap((doc) => localeObjects(doc, doc._id))
/** Every single text that is written, with the document, field and language it belongs to. */
const allTexts = () =>
  allLocaleObjects().flatMap(({ path, value }) =>
    LANGUAGE_IDS.flatMap((language) => (value[language] === undefined ? [] : [{ path, where: `${path}.${language}`, kind: value._type, text: value[language] as string }])),
  )

/** The rows of the cards in the components of the rules spec (docs/games/trio/rules.md, Components): `| card | Card 7 | 3 | …`. */
const SPEC_CARDS = [...readFileSync(join(REPO_ROOT, "docs/games/trio/rules.md"), "utf8").matchAll(/^\| card \| Card (\d+) \| (\d+) \|/gm)].map(([, number, count]) => ({
  number: Number(number),
  count: Number(count),
}))

/** The cards in each hand and in the middle at three to six players (the rules spec, Setup; rulebook p. 2). */
const DEAL = [
  { players: 3, hand: 9, middle: 9 },
  { players: 4, hand: 7, middle: 8 },
  { players: 5, hand: 6, middle: 6 },
  { players: 6, hand: 5, middle: 6 },
]

/** The faces of the owner's folder (`_ASSETS/catalog/games/trio/cards`), as they are named there (each starts with a space), and the number each one shows. */
const OWNER_FACES: Record<string, string> = {
  " cartes_TOP_trio_1": "card-1",
  " cartes_TOP_trio_4": "card-2",
  " cartes_TOP_trio_7": "card-3",
  " cartes_TOP_trio_10": "card-4",
  " cartes_TOP_trio_13": "card-5",
  " cartes_TOP_trio_16": "card-6",
  " cartes_TOP_trio_19": "card-7",
  " cartes_TOP_trio_22": "card-8",
  " cartes_TOP_trio_25": "card-9",
  " cartes_TOP_trio_28": "card-10",
  " cartes_TOP_trio_31": "card-11",
  " cartes_TOP_trio_34": "card-12",
}

/** The other pictures of the owner's folders that have a slot: the back (cards/), the white logo and the two sizes of the favicon (brand/), and the slot each one fills. */
const OWNER_OTHERS: Record<string, string> = { cartes_verso: "card-back", LOGO_TRIO_WHITE: "logo", FAVICON_TRIO: "favicon", FAVICON: "favicon" }

/** Pictures of the owner's folders that have no slot: the black logo, the catalog entry's pictures, the box, the banner and a square picture of a card of the press kit. */
const OWNER_WITHOUT_SLOT = ["LOGO_TRIO", "BACKGROUND_TRIO", "BOX_TRIO", "COVER_TRIO", "BOX_01", "BACKGROUND_01", "19", "Picto", "Trio_face"]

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

  it("writes the 12 cards, the game, the settings and the texts, each with an id of its own", () => {
    const docs = buildSeedDocs()
    expect(docs).toHaveLength(12 + 3)
    expect(new Set(docs.map((doc) => doc._id)).size).toBe(docs.length)
    for (const doc of docs) assertSeedId(doc._id)
    expect(docs.map((doc) => doc._type).sort()).toEqual([...Array(12).fill("card"), "game", "settings", "texts"].sort())
  })

  it("gives fresh objects on every build, so a run that completes them changes nothing for the next", () => {
    const first = buildSeedDocs()
    ;(first[0] as unknown as { quantity: number }).quantity = 99
    expect(buildSeedDocs()[0]).not.toBe(first[0])
    expect((buildSeedDocs()[0] as unknown as { quantity: number }).quantity).toBe(3)
  })

  it("never publishes: every id is a plain id the runner turns into a draft", () => {
    for (const doc of seedDocs()) expect(doc._id.startsWith("drafts.")).toBe(false)
  })

  it("writes no sounds and no visual settings: the sounds come when the owner asks for them, and the look is set in the gamemaster", () => {
    for (const type of ["audio", "interface"]) expect(seedDocs().map((doc) => doc._type), type).not.toContain(type)
  })
})

describe("the cards", () => {
  const cards = buildCards()

  it("are the 12 numbers of the rules spec, 1 to 12, in order, each under the id of its number", () => {
    expect(SPEC_CARDS.map((row) => row.number)).toEqual([...NUMBERS])
    expect(CARD_LIST.map((card) => card.number)).toEqual([...NUMBERS])
    expect(cards.map((card) => card._id)).toEqual(NUMBERS.map((number) => `card-${number}`))
    expect(cards.map((card) => card.number)).toEqual([...NUMBERS])
    expect(cardId(7)).toBe("card-7")
    expect(NUMBER_CHOICES.map((choice) => choice.title)).toEqual(NUMBERS.map(String))
  })

  it("make the 36 cards of the box: three of each number, a trio, as the rules spec counts them", () => {
    expect(COPIES).toBe(3)
    for (const card of cards) expect(card.quantity, String(card._id)).toBe(SPEC_CARDS.find((row) => row.number === card.number)?.count)
    expect(cards.reduce((sum, card) => sum + (card.quantity as number), 0)).toBe(36)
  })

  it("are all dealt at every number of players, into the hands and the middle, as the setup says", () => {
    for (const { players, hand, middle } of DEAL) expect(players * hand + middle, `${players} players`).toBe(36)
  })

  it("carry no text of their own: no name, no key, no colour, no connected numbers, no effect, no rule", () => {
    for (const card of cards) expect(Object.keys(card).sort(), String(card._id)).toEqual(["_id", "_type", "number", "quantity"])
  })
})

describe("the game", () => {
  it("is an empty singleton: its pictures, the mat and the card back, come with the art", () => {
    expect(GAME_ID).toBe("game")
    expect(buildGame()).toEqual({ _id: "game", _type: "game" })
  })
})

describe("the settings", () => {
  const settings = () => buildSettings() as Doc

  it("hold the title, the description, the credits and the publisher, and nothing else", () => {
    expect(Object.keys(settings()).sort()).toEqual(["_id", "_type", "creditsAuthors", "creditsAuthorsI18n", "descriptionI18n", "publisher", "publisherUrl", "title"])
    expect(settings()._id).toBe(SETTINGS_ID)
    expect(settings()._type).toBe("settings")
  })

  it("name the game as its entry of the catalog and the registry do, the title the Launch list asks for", () => {
    expect(TITLE).toBe("Trio")
    expect(settings().title).toBe(TITLE)
    const registry = readFileSync(join(REPO_ROOT, "packages/games/src/registry.ts"), "utf8")
    const entry = registry.slice(registry.indexOf(`slug: "${SLUG}"`))
    expect(entry.slice(0, entry.indexOf("\n  },"))).toContain(`name: "${TITLE}"`)
  })

  it("describe the game in every language, in at least the 80 characters the Launch list asks for and at most the 400 the gamemaster keeps", () => {
    expect(settings().descriptionI18n).toEqual({ _type: "localeText", ...DESCRIPTIONS })
    for (const language of LANGUAGE_IDS) {
      const text = settings().descriptionI18n[language] as string
      expect(text.length, language).toBeGreaterThanOrEqual(80)
      expect(text.length, language).toBeLessThanOrEqual(400)
    }
    // The localized description is read first and holds every language, so the single-language one stays empty
    expect(settings()).not.toHaveProperty("description")
  })

  it("credit Kaya Miyano, the author the three rulebooks name, the same in every language, and no illustrator, which `settings` has no field for", () => {
    expect(settings().creditsAuthorsI18n).toEqual({ _type: "localeString", fr: "Kaya Miyano", en: "Kaya Miyano", es: "Kaya Miyano", de: "Kaya Miyano" })
    // The footer falls back to the French field when the localized one is empty, so both are filled
    expect(settings().creditsAuthors).toBe(settings().creditsAuthorsI18n.fr)
    expect(settings()).not.toHaveProperty("creditsIllustrators")
  })

  it("name the publisher of the edition, Cocktail Games, and link to it as the platform's catalog does", () => {
    expect(settings().publisher).toBe("Cocktail Games")
    const url = new URL(settings().publisherUrl)
    expect(url.protocol).toBe("https:")
    expect(url.hostname).toBe("www.cocktailgames.com")
  })

  it("leave the rulebooks alone: `pnpm game-rules` put them in the draft, and the seed only fills gaps", () => {
    for (const field of ["rulesPdfFr", "rulesPdfEn", "rulesPdfEs", "rulesPdfDe", "rulesPdfFrFile", "rulesPdfEnFile", "rulesPdfEsFile", "rulesPdfDeFile"]) {
      expect(settings(), field).not.toHaveProperty(field)
    }
  })
})

describe("the texts", () => {
  const texts = () => buildTexts() as Doc

  it("are the shared `texts` singleton, under its own id", () => {
    expect(TEXTS_ID).toBe("texts")
    expect([texts()._id, texts()._type]).toEqual(["texts", "texts"])
  })

  it("hold the victory phrases, the words of the engine, the messages of the game's own refusals and the words of the board, and leave the rest of Copy to the Studio", () => {
    expect(Object.keys(texts()).filter((key) => !key.startsWith("_")).sort()).toEqual(["engineTexts", "errorMessages", "victoryPhrases", ...BOARD_WORDS.map((word) => word.key)].sort())
    expect(texts().engineTexts.map((item: { key: string }) => item.key)).toEqual(ENGINE_TEXTS.map((text) => text.key))
    expect(texts().errorMessages.map((item: { code: string }) => item.code)).toEqual(ERROR_MESSAGES.map((message) => message.code))
  })

  it("write a trio's line of the score with the number it is filled with, in every language", () => {
    const line = ENGINE_TEXTS.find((text) => text.key === "score.trio")!
    for (const language of LANGUAGE_IDS) expect(line[language], language).toContain("{number}")
  })
})

describe("the victory phrases", () => {
  const phrases = () => (buildTexts() as Doc).victoryPhrases as { _type: string } & Record<string, string[]>
  const every = (check: (phrase: string, where: string) => void) => {
    for (const [language, list] of Object.entries(VICTORY_PHRASES)) for (const phrase of list) check(phrase, `${language}: ${phrase}`)
  }

  it("are a localeStringList in the four languages, as every other text of the game", () => {
    expect(phrases()._type).toBe("localeStringList")
    expect(Object.keys(phrases()).sort()).toEqual(["_type", ...LANGUAGE_IDS].sort())
    for (const language of LANGUAGE_IDS) expect(phrases()[language], language).toEqual(VICTORY_PHRASES[language])
  })

  it("are a few, as many in each language: three", () => {
    for (const language of LANGUAGE_IDS) expect(VICTORY_PHRASES[language], language).toHaveLength(3)
  })

  it("end with the winner, named once, after the words the announcement shows; no `{points}`, since Trio counts none, and no other braces", () => {
    every((phrase, where) => {
      expect(phrase.endsWith("{pseudo}"), where).toBe(true)
      expect(phrase.match(/\{pseudo\}/g), where).toHaveLength(1)
      expect(phrase, where).not.toContain("{points}")
      expect(phrase.replace("{pseudo}", ""), where).not.toMatch(/[{}]/)
      expect(phrase.split("{pseudo}")[0]!.trim().length, where).toBeGreaterThan(10)
    })
  })

  it("follow the typography of the other texts: trimmed, one line, one space at a time, the typographic apostrophe, a space before the French ! ? and : and none before the others", () => {
    every((phrase, where) => {
      expect(phrase, where).toBe(phrase.trim())
      expect(phrase, where).not.toMatch(/ {2}|\t|[\r\n]|'/)
    })
    for (const phrase of VICTORY_PHRASES.fr) expect(phrase, phrase).not.toMatch(/[^ ][!?:]/)
    for (const language of ["en", "es", "de"] as const) for (const phrase of VICTORY_PHRASES[language]) expect(phrase, phrase).not.toMatch(/ [!?:]/)
  })

  it("differ from one another, in a language and from a language to the other", () => {
    const all = LANGUAGE_IDS.flatMap((language) => VICTORY_PHRASES[language])
    expect(new Set(all).size).toBe(all.length)
  })
})

describe("every text", () => {
  it("is in the four languages: the description, the credits, the words of the engine and the messages of the refusals", () => {
    const objects = allLocaleObjects()
    const paths = objects.map(({ path }) => path)
    expect(paths.filter((path) => path.startsWith("settings.")).sort()).toEqual(["settings.creditsAuthorsI18n", "settings.descriptionI18n"])
    expect(paths.filter((path) => path.startsWith("texts.engineTexts"))).toHaveLength(ENGINE_TEXTS.length)
    expect(paths.filter((path) => path.startsWith("texts.errorMessages"))).toHaveLength(ERROR_MESSAGES.length)
    for (const { path, value } of objects) expect(Object.keys(value).sort(), path).toEqual(["_type", ...LANGUAGE_IDS].sort())
  })

  it("has no space around it, no double space, no tab, and keeps a title on one line", () => {
    for (const { where, kind, text } of allTexts()) {
      expect(text, where).toBe(text.trim())
      expect(text, where).not.toMatch(/ {2}|\t/)
      if (kind === "localeString") expect(text, where).not.toMatch(/[\r\n]/)
    }
  })

  it("uses the typographic apostrophe, but in the catalog's description, which is copied word for word", () => {
    for (const { path, where, text } of allTexts()) if (path !== "settings.descriptionI18n") expect(text, where).not.toContain("'")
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
})

describe("the art slots", () => {
  it("are the 12 faces, the back of the cards, the mat, the logo and the favicon", () => {
    expect(ART_SLOTS.map((slot) => slot.name)).toEqual([...NUMBERS.map((number) => `card-${number}`), "card-back", "mat", "logo", "favicon"])
    expect(ART_SLOTS).toHaveLength(16)
  })

  it("give the faces and the back the proportions of the owner's card files, 378 by 591", () => {
    const cards = ART_SLOTS.filter((slot) => slot.name.startsWith("card-"))
    expect(cards).toHaveLength(13)
    for (const slot of cards) expect(slot.ratio, slot.name).toEqual([378, 591])
  })

  it("find the owner's file of a face one number in three, as the press kit names them: 1, 4, 7 … 34", () => {
    expect(NUMBERS.map(ownerFaceNumber)).toEqual([1, 4, 7, 10, 13, 16, 19, 22, 25, 28, 31, 34])
  })

  it("answer to the names of the owner's files, as they are: each face fills the card of the number it shows, and each file one slot", () => {
    expect(Object.keys(OWNER_FACES)).toHaveLength(12)
    for (const [file, id] of Object.entries(OWNER_FACES)) expect(slotsOf(file).map((slot) => slot.docId), file).toEqual([id])
    // The same names without their leading space, should a copy lose it
    for (const [file, id] of Object.entries(OWNER_FACES)) expect(slotsOf(file.trim()).map((slot) => slot.docId), file.trim()).toEqual([id])
    for (const [file, name] of Object.entries(OWNER_OTHERS)) expect(slotsOf(file).map((slot) => slot.name), file).toEqual([name])
  })

  it("leave the black logo and the other pictures of the owner's folders without a slot", () => {
    for (const file of OWNER_WITHOUT_SLOT) expect(slotsOf(file), file).toEqual([])
  })

  it("aim at documents of the seed", () => {
    const ids = new Set(seedDocs().map((doc) => doc._id))
    for (const slot of ART_SLOTS) expect(ids.has(slot.docId), slot.name).toBe(true)
  })
})
