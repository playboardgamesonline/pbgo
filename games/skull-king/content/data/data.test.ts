import { readFileSync } from "node:fs"
import { join } from "node:path"
import { assertSeedId, LANGUAGE_IDS } from "@pbgo/content-kit"
import type { LanguageId } from "@pbgo/content-kit"
import { imagesOf } from "@pbgo/content-kit/testing"
import type { Doc } from "@pbgo/content-kit/testing"
import { describe, expect, it } from "vitest"
import {
  ADVANCED_CARD_KEYS,
  ADVANCED_CARDS,
  ADVANCED_COPIES,
  NUMBER_CHOICES,
  NUMBERS,
  SPECIAL_CARD_KEYS,
  SPECIAL_CARDS,
  SPECIAL_COPIES,
  SUIT_KEYS,
  SUITS,
  titleOf,
} from "../../apps/studio/schemaTypes/constants.ts"
import type { AdvancedCardKey, SpecialCardKey, SuitKey } from "../../apps/studio/schemaTypes/constants.ts"
import { DATASET, PROJECT_ID, REPO_ROOT, SLUG } from "../config.ts"
import { advancedCardId, advancedNameOf, buildAdvancedCards } from "./advanced-cards.ts"
import { ART_SLOTS } from "./art-manifest.ts"
import { buildGame, GAME_ID } from "./game.ts"
import { buildSeedDocs } from "./index.ts"
import { isWord } from "./names.ts"
import { AUTHORS, buildSettings, DESCRIPTIONS, SETTINGS_ID } from "./settings.ts"
import { buildSpecialCards, specialCardId, specialNameOf } from "./special-cards.ts"
import { buildSuitedCards, SUITED_CARD_LIST, suitedCardId } from "./suited-cards.ts"
import { buildSuits, suitId, suitNameOf } from "./suits.ts"
import { BOARD_WORDS, ENGINE_TEXTS, ERROR_MESSAGES, TEXTS_ID, VICTORY_PHRASES, buildTexts } from "./texts.ts"
import { seedDocs } from "./test-fixtures.ts"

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

/** The rows of the cards in the components of the rules spec (docs/games/skull-king/rules.md, Components): `| card | Parrot card | 14 | …`. */
const SPEC_CARDS = new Map(
  [...readFileSync(join(REPO_ROOT, "docs/games/skull-king/rules.md"), "utf8").matchAll(/^\| card \| ([^|]+?) \| (\d+) \|/gm)].map(([, name, count]) => [name as string, Number(count)]),
)

/** The row of the rules spec for each suit, and for each face of the special and advanced cards (the spec writes the apostrophe of Rosie straight). */
const SPEC_SUITS: Record<SuitKey, string> = { parrot: "Parrot card", map: "Pirate Map card", chest: "Treasure Chest card", "jolly-roger": "Jolly Roger card" }
const SPEC_SPECIALS: Record<SpecialCardKey, string> = {
  "pirate-rosie": "Pirate: Rosie D' Laney",
  "pirate-bendt": "Pirate: Bendt the Bandit",
  "pirate-rascal": "Pirate: Rascal of Roatan",
  "pirate-juanita": "Pirate: Juanita Jade",
  "pirate-harry": "Pirate: Harry the Giant",
  tigress: "Tigress",
  "skull-king": "Skull King",
  "mermaid-alyra": "Mermaid: Alyra",
  "mermaid-sirena": "Mermaid: Sirena",
  escape: "Escape card",
}
const SPEC_ADVANCED: Record<AdvancedCardKey, string> = { loot: "Loot card", kraken: "Kraken", "white-whale": "White Whale" }

/** The word of each suit in the names of the owner's card files: `CARD_JOLLY_ROGER_07.png`. */
const OWNER_SUIT_WORDS: Record<SuitKey, string> = { parrot: "PARROT", map: "MAP", chest: "CHEST", "jolly-roger": "JOLLY_ROGER" }

/** The 56 suited faces of the owner's folder (`_ASSETS/catalog/games/skull-king/cards`), as they are named there, and the card each one is. */
const OWNER_SUITED: Record<string, string> = Object.fromEntries(
  SUITED_CARD_LIST.map(({ suit, number, id }) => [`CARD_${OWNER_SUIT_WORDS[suit]}_${String(number).padStart(2, "0")}`, id]),
)

/** The other pictures of the owner's folders that have a slot (cards/, pictograms/, brand/), and the slot each one fills. */
const OWNER_OTHERS: Record<string, string> = {
  CARD_PIRATE_ROSIE: "special-card-pirate-rosie",
  CARD_PIRATE_BENDT: "special-card-pirate-bendt",
  CARD_PIRATE_RASCAL: "special-card-pirate-rascal",
  CARD_PIRATE_JUANITA: "special-card-pirate-juanita",
  CARD_PIRATE_HARRY: "special-card-pirate-harry",
  CARD_TIGRESS: "special-card-tigress",
  CARD_SKULL_KING: "special-card-skull-king",
  CARD_MERMAID_ALYRA: "special-card-mermaid-alyra",
  CARD_MERMAID_SIRENA: "special-card-mermaid-sirena",
  CARD_ESCAPE: "special-card-escape",
  CARD_LOOT: "advanced-card-loot",
  CARD_KRAKEN: "advanced-card-kraken",
  CARD_WHITE_WHALE: "advanced-card-white-whale",
  CARD_BACK: "card-back",
  CARD_BID_00_04: "bid-card-0-4",
  CARD_BID_05_09: "bid-card-5-9",
  CARD_BID_BACK: "bid-card-back",
  PICTOGRAM_PARROT: "pictogram-parrot",
  PICTOGRAM_MAP: "pictogram-map",
  PICTOGRAM_CHEST: "pictogram-chest",
  PICTOGRAM_JOLLY_ROGER: "pictogram-jolly-roger",
  LOGO_SKULL_KING: "logo",
  FAVICON_SKULL_KING: "favicon",
}

/**
 * Pictures of the owner's folders that have no slot: they wait for the board, which adds a field for a picture it draws (the badges of the corners of the faces, the pictograms of the characters, the bids, the
 * first player and the gems, the decorations and the backgrounds), or they are the catalog entry's (the box, the cover, the background of the brand) or the press's (the visuals).
 */
const OWNER_WITHOUT_SLOT = [
  "PICTOGRAM_BADGE_PARROT_01",
  "PICTOGRAM_BADGE_JOLLY_ROGER_14",
  "PICTOGRAM_BADGE_PIRATE",
  "PICTOGRAM_BADGE_SKULL_KING",
  "PICTOGRAM_PIRATE",
  "PICTOGRAM_TIGRESS",
  "PICTOGRAM_SKULL_KING",
  "PICTOGRAM_MERMAID",
  "PICTOGRAM_ESCAPE",
  "PICTOGRAM_KRAKEN",
  "PICTOGRAM_WHITE_WHALE",
  "PICTOGRAM_LOOT",
  "PICTOGRAM_BID_00",
  "PICTOGRAM_BID_10",
  "PICTOGRAM_BID_20",
  "PICTOGRAM_FIRST_PLAYER",
  "PICTOGRAM_GEM_GOLD",
  "PICTOGRAM_GEM_GOLD_CROSSED",
  "PICTOGRAM_GEM_GREY",
  "DECORATION_CORNER_TOP_LEFT",
  "DECORATION_SPARKLE",
  "DECORATION_YO_HO",
  "BACKGROUND_BANNER",
  "BACKGROUND_LEATHER",
  "BACKGROUND_PARCHMENT",
  "BACKGROUND_SKULL_KING",
  "COVER_SKULL_KING",
  "BOX_01",
  "VISUAL_ALYRA",
  "VISUEL_CARDS_SHEET",
]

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

  it("writes the 4 suits, the 56 suited cards, the 10 special and the 3 advanced faces, the game, the settings and the texts, each with an id of its own", () => {
    const docs = buildSeedDocs()
    expect(docs).toHaveLength(4 + 56 + 10 + 3 + 3)
    expect(new Set(docs.map((doc) => doc._id)).size).toBe(docs.length)
    for (const doc of docs) assertSeedId(doc._id)
    const count = (type: string) => docs.filter((doc) => doc._type === type).length
    expect({ suit: count("suit"), suitedCard: count("suitedCard"), specialCard: count("specialCard"), advancedCard: count("advancedCard"), game: count("game"), settings: count("settings"), texts: count("texts") }).toEqual({
      suit: 4,
      suitedCard: 56,
      specialCard: 10,
      advancedCard: 3,
      game: 1,
      settings: 1,
      texts: 1,
    })
  })

  it("keeps the three singletons under the name of their type, which is how the Studio addresses them", () => {
    for (const type of ["game", "settings", "texts"]) expect(seedDocs().find((doc) => doc._type === type)?._id).toBe(type)
  })

  it("gives fresh objects on every build, so a run that completes them changes nothing for the next", () => {
    const first = buildSeedDocs()
    ;(first[0] as unknown as { key: string }).key = "changed"
    expect(buildSeedDocs()[0]).not.toBe(first[0])
    expect((buildSeedDocs()[0] as unknown as { key: string }).key).toBe("parrot")
  })

  it("never publishes: every id is a plain id the runner turns into a draft", () => {
    for (const doc of seedDocs()) expect(doc._id.startsWith("drafts.") || doc._id.startsWith("versions."), doc._id).toBe(false)
  })

  it("seeds no rules document, no sounds and no visual settings: the rules are the publisher's PDF, and the words of the board come with it", () => {
    for (const type of ["rules", "audio", "interface"]) expect(seedDocs().map((doc) => doc._type), type).not.toContain(type)
  })

  it("writes in the texts the words of the engine, the messages of its own codes, the words of the board and the victory phrase, and nothing else", () => {
    const texts = buildTexts()
    expect(texts._id).toBe(TEXTS_ID)
    expect(Object.keys(texts).sort()).toEqual(["_id", "_type", "engineTexts", "errorMessages", "victoryPhrases", ...BOARD_WORDS.map(({ key }) => key)].sort())
    expect(ENGINE_TEXTS.map((text) => text.key)).toEqual(["score.bids", "score.bonus", "score.made"])
    expect(ERROR_MESSAGES.map((message) => message.code)).toEqual(["MUST_FOLLOW_SUIT"])
  })

  it("writes the victory phrase as a localeStringList in English and in French, which names the winner and their points, and leaves Spanish and German empty: the English is shown", () => {
    const phrases = buildTexts().victoryPhrases as { _type: string } & Record<string, string[]>
    expect(phrases._type).toBe("localeStringList")
    expect(Object.keys(phrases).sort()).toEqual(["_type", "en", "fr"])
    for (const language of ["en", "fr"] as const) {
      expect(phrases[language]).toEqual(VICTORY_PHRASES[language])
      for (const phrase of phrases[language]!) expect(phrase, language).toMatch(/\{pseudo\}.*\{points\}/)
    }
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

describe("the suits", () => {
  const suits = buildSuits()

  it("are the four of the booklet, in the order of its contents, each under the id of its key", () => {
    expect(suits.map((doc) => doc.key)).toEqual([...SUIT_KEYS])
    expect(suits.map((doc) => doc._id)).toEqual(SUIT_KEYS.map((key) => `suit-${key}`))
    expect(suitId("jolly-roger")).toBe("suit-jolly-roger")
    expect(SUITS.map((choice) => choice.value)).toEqual([...SUIT_KEYS])
  })

  it("are each a suit of 14 cards in the rules spec", () => {
    for (const key of SUIT_KEYS) expect(SPEC_CARDS.get(SPEC_SUITS[key]), key).toBe(NUMBERS.length)
  })

  it("are named as the booklet names them, the title of the Studio's list, with a French draft, and the Jolly Roger the same in every language", () => {
    for (const key of SUIT_KEYS) {
      const name = suitNameOf(key)
      expect(isWord(name) ? name.en : name, key).toBe(titleOf(SUITS, key))
    }
    expect(suits.find((doc) => doc.key === "parrot")?.name).toEqual({ _type: "localeString", en: "Parrot", fr: "Perroquet" })
    expect(suits.find((doc) => doc.key === "jolly-roger")?.name).toEqual({ _type: "localeString", fr: "Jolly Roger", en: "Jolly Roger", es: "Jolly Roger", de: "Jolly Roger" })
  })

  it("hold the key and the name, and nothing else: no colour, no trump, which are the faces' and the engine's", () => {
    for (const suit of suits) expect(Object.keys(suit).sort(), String(suit._id)).toEqual(["_id", "_type", "key", "name"])
  })
})

describe("the suited cards", () => {
  const cards = buildSuitedCards()

  it("are the 56 of the booklet, 1 to 14 in each of the four suits, suit by suit, each under the id of its suit and number", () => {
    expect(cards).toHaveLength(56)
    expect(cards.map((card) => card._id)).toEqual(SUIT_KEYS.flatMap((suit) => NUMBERS.map((number) => `suited-card-${suit}-${number}`)))
    expect(cards.map((card) => [card.suit, card.number])).toEqual(SUIT_KEYS.flatMap((suit) => NUMBERS.map((number) => [suit, number])))
    expect(suitedCardId("map", 14)).toBe("suited-card-map-14")
    expect(NUMBER_CHOICES.map((choice) => choice.title)).toEqual(NUMBERS.map(String))
  })

  it("carry no text of their own: no name, no key, no quantity, no bonus, no effect, no rule", () => {
    for (const card of cards) expect(Object.keys(card).sort(), String(card._id)).toEqual(["_id", "_type", "number", "suit"])
  })
})

describe("the special cards", () => {
  const cards = buildSpecialCards()

  it("are the ten faces of the booklet, in the order of its contents, each under the id of its key", () => {
    expect(cards.map((card) => card.key)).toEqual([...SPECIAL_CARD_KEYS])
    expect(cards.map((card) => card._id)).toEqual(SPECIAL_CARD_KEYS.map((key) => `special-card-${key}`))
    expect(specialCardId("skull-king")).toBe("special-card-skull-king")
    expect(SPECIAL_CARDS.map((choice) => choice.value)).toEqual([...SPECIAL_CARD_KEYS])
  })

  it("have the copies of the rules spec: one of each face but the five Escapes, the 14 special cards of the booklet (p. 3)", () => {
    for (const card of cards) expect(card.quantity, String(card.key)).toBe(SPEC_CARDS.get(SPEC_SPECIALS[card.key as SpecialCardKey]))
    expect(cards.map((card) => card.quantity)).toEqual(SPECIAL_CARD_KEYS.map((key) => SPECIAL_COPIES[key]))
    expect(cards.reduce((sum, card) => sum + (card.quantity as number), 0)).toBe(5 + 1 + 1 + 2 + 5)
  })

  it("are named as the booklet and the faces name them: the title of the Studio's list without the role in front of it", () => {
    for (const key of SPECIAL_CARD_KEYS) {
      const name = specialNameOf(key)
      expect(isWord(name) ? name.en : name, key).toBe(titleOf(SPECIAL_CARDS, key)?.replace(/^(Pirate|Mermaid): /, ""))
    }
    // Rosie as the booklet writes her (p. 18), the typographic apostrophe of the written texts; her banner reads "Rosie de Laney"
    expect(specialNameOf("pirate-rosie")).toBe("Rosie D’ Laney")
  })

  it("keep the names printed on the faces the same in every language, and give the Tigress and the Escape a French draft", () => {
    const proper: SpecialCardKey[] = ["pirate-rosie", "pirate-bendt", "pirate-rascal", "pirate-juanita", "pirate-harry", "skull-king", "mermaid-alyra", "mermaid-sirena"]
    expect(SPECIAL_CARD_KEYS.filter((key) => !isWord(specialNameOf(key)))).toEqual(proper)
    expect(cards.find((card) => card.key === "tigress")?.name).toEqual({ _type: "localeString", en: "Tigress", fr: "Tigresse" })
    expect(cards.find((card) => card.key === "escape")?.name).toEqual({ _type: "localeString", en: "Escape", fr: "Fuite" })
  })

  it("hold the key, the name, the effect and the copies, and nothing else: no Rule field", () => {
    for (const card of cards) expect(Object.keys(card).sort(), String(card._id)).toEqual(["_id", "_type", "effect", "key", "name", "quantity"])
  })

  it("give every card of one role the same effect, in the four languages", () => {
    expect(cards.find((card) => card.key === "pirate-rosie")?.effect).toEqual(cards.find((card) => card.key === "pirate-harry")?.effect)
    for (const card of cards) expect(Object.keys(card.effect as object).sort(), String(card._id)).toEqual(["_type", "de", "en", "es", "fr"])
  })
})

describe("the advanced cards", () => {
  const cards = buildAdvancedCards()

  it("are the three faces of the booklet's advanced cards, in the order of its contents, each under the id of its key", () => {
    expect(cards.map((card) => card.key)).toEqual([...ADVANCED_CARD_KEYS])
    expect(cards.map((card) => card._id)).toEqual(ADVANCED_CARD_KEYS.map((key) => `advanced-card-${key}`))
    expect(advancedCardId("white-whale")).toBe("advanced-card-white-whale")
    expect(ADVANCED_CARDS.map((choice) => choice.value)).toEqual([...ADVANCED_CARD_KEYS])
  })

  it("have the copies of the rules spec: two Loot cards, one Kraken and one White Whale", () => {
    for (const card of cards) expect(card.quantity, String(card.key)).toBe(SPEC_CARDS.get(SPEC_ADVANCED[card.key as AdvancedCardKey]))
    expect(cards.map((card) => card.quantity)).toEqual(ADVANCED_CARD_KEYS.map((key) => ADVANCED_COPIES[key]))
  })

  it("are named as the booklet names them, the title of the Studio's list, with a French draft", () => {
    for (const key of ADVANCED_CARD_KEYS) {
      const name = advancedNameOf(key)
      expect(isWord(name), key).toBe(true)
      expect(isWord(name) ? name.en : name, key).toBe(titleOf(ADVANCED_CARDS, key))
    }
    expect(cards.map((card) => (card.name as { fr: string }).fr)).toEqual(["Butin", "Kraken", "Baleine blanche"])
  })

  it("hold the key, the name and the copies, and nothing else", () => {
    for (const card of cards) expect(Object.keys(card).sort(), String(card._id)).toEqual(["_id", "_type", "key", "name", "quantity"])
  })
})

describe("the deck", () => {
  it("is the 70 cards of the rules spec: the 56 suited cards and the 14 special cards, the advanced cards taken out", () => {
    const special = buildSpecialCards().reduce((sum, card) => sum + (card.quantity as number), 0)
    expect(buildSuitedCards().length + special).toBe(70)
  })

  it("deals ten cards to each of seven players, and eight to each of eight players, as the booklet says (p. 5)", () => {
    expect(7 * 10).toBe(70)
    expect(Math.floor(70 / 8)).toBe(8)
  })

  it("leaves to the rules spec the cards that have no list: the player aids, the bid reminder cards (pictures of the game document) and the blank cards", () => {
    expect(SPEC_CARDS.get("Player aid card")).toBe(16)
    expect(SPEC_CARDS.get("Bid reminder card 0–4")).toBe(8)
    expect(SPEC_CARDS.get("Bid reminder card 5–9")).toBe(8)
    expect(SPEC_CARDS.get("Blank card")).toBe(4)
  })
})

describe("the game", () => {
  it("is an empty singleton: its pictures, the mat, the card back and the bid cards, come with the art", () => {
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
    expect(settings().descriptionI18n).toEqual({ _type: "localeText", ...DESCRIPTIONS })
    for (const language of LANGUAGE_IDS) {
      const text = settings().descriptionI18n[language] as string
      expect(text.length, language).toBeGreaterThanOrEqual(80)
      expect(text.length, language).toBeLessThanOrEqual(400)
    }
    // The localized description is read first and holds every language, so the single-language one stays empty
    expect(settings()).not.toHaveProperty("description")
  })

  it("credit the three designers as the booklet lists them (p. 20), the same in every language, and no illustrator, which `settings` has no field for", () => {
    expect(AUTHORS).toBe("Brent Beck, Tauni Beck, Jeff Beck")
    expect(settings().creditsAuthorsI18n).toEqual({ _type: "localeString", fr: AUTHORS, en: AUTHORS, es: AUTHORS, de: AUTHORS })
    // The footer falls back to the French field when the localized one is empty, so both are filled
    expect(settings().creditsAuthors).toBe(settings().creditsAuthorsI18n.fr)
    expect(settings()).not.toHaveProperty("creditsIllustrators")
  })

  it("name the publisher of the edition, Grandpa Beck’s Games, and link to it as the platform's catalog does", () => {
    expect(settings().publisher).toBe("Grandpa Beck’s Games")
    const url = new URL(settings().publisherUrl)
    expect(url.protocol).toBe("https:")
    expect(url.hostname).toBe("www.grandpabecksgames.com")
  })

  it("leave the rulebooks alone: `pnpm game-rules` put the English one in the draft, and the seed only fills gaps", () => {
    for (const field of ["rulesPdfFr", "rulesPdfEn", "rulesPdfEs", "rulesPdfDe", "rulesPdfFrFile", "rulesPdfEnFile", "rulesPdfEsFile", "rulesPdfDeFile"]) {
      expect(settings(), field).not.toHaveProperty(field)
    }
  })
})

describe("every text", () => {
  /** The names that are words of the game: English and a French draft, Spanish and German left empty on purpose. */
  const WORD_PATHS = [
    ...SUIT_KEYS.filter((key) => isWord(suitNameOf(key))).map((key) => `${suitId(key)}.name`),
    ...SPECIAL_CARD_KEYS.filter((key) => isWord(specialNameOf(key))).map((key) => `${specialCardId(key)}.name`),
    ...ADVANCED_CARD_KEYS.map((key) => `${advancedCardId(key)}.name`),
  ]

  /** The words of the engine, the message of its own code and the words of the board: English and a French draft, like the words of the game. */
  const TEXT_PATHS = [...ENGINE_TEXTS.map((_, i) => `texts.engineTexts[${i}].text`), ...ERROR_MESSAGES.map((_, i) => `texts.errorMessages[${i}].message`), ...BOARD_WORDS.map(({ key }) => `texts.${key}`)]

  it("is a name of a suit or a card, the description, the credits, a word of the engine, a message or a word of the board", () => {
    const paths = allLocaleObjects().map(({ path }) => path)
    expect([...paths].sort()).toEqual(
      [
        ...SUIT_KEYS.map((key) => `${suitId(key)}.name`),
        ...SPECIAL_CARD_KEYS.flatMap((key) => [`${specialCardId(key)}.name`, `${specialCardId(key)}.effect`]),
        ...ADVANCED_CARD_KEYS.map((key) => `${advancedCardId(key)}.name`),
        "settings.creditsAuthorsI18n",
        "settings.descriptionI18n",
        ...TEXT_PATHS,
      ].sort(),
    )
  })

  it("is in the four languages, but the eight words of the game and the texts of the engine, which have English and a French draft and nothing else", () => {
    expect(WORD_PATHS).toEqual([
      "suit-parrot.name",
      "suit-map.name",
      "suit-chest.name",
      "special-card-tigress.name",
      "special-card-escape.name",
      "advanced-card-loot.name",
      "advanced-card-kraken.name",
      "advanced-card-white-whale.name",
    ])
    for (const { path, value } of allLocaleObjects()) {
      const languages = WORD_PATHS.includes(path) || TEXT_PATHS.includes(path) ? ["en", "fr"] : LANGUAGE_IDS
      expect(Object.keys(value).sort(), path).toEqual(["_type", ...languages].sort())
    }
  })

  it("has no space around it, no double space, no tab, and keeps a name on one line", () => {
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

  it("is written in its own language: no long text is the same in two languages, but the designers' names, the same in every language", () => {
    for (const { path, value } of allLocaleObjects()) {
      if (path === "settings.creditsAuthorsI18n") continue
      const longOnes = LANGUAGE_IDS.map((language) => value[language]).filter((text): text is string => typeof text === "string" && text.length >= 30)
      expect(new Set(longOnes).size, path).toBe(longOnes.length)
    }
  })
})

describe("the art slots", () => {
  it("are the 4 pictograms of the suits, the 56 suited faces, the 10 special and the 3 advanced faces, the card back, the bid cards and their back, the mat, the logo and the favicon", () => {
    expect(ART_SLOTS.map((slot) => slot.name)).toEqual([
      ...SUIT_KEYS.map((key) => `pictogram-${key}`),
      ...SUITED_CARD_LIST.map(({ id }) => id),
      ...SPECIAL_CARD_KEYS.map((key) => `special-card-${key}`),
      ...ADVANCED_CARD_KEYS.map((key) => `advanced-card-${key}`),
      "card-back",
      "bid-card-0-4",
      "bid-card-5-9",
      "bid-card-back",
      "mat",
      "logo",
      "favicon",
    ])
    expect(ART_SLOTS).toHaveLength(80)
  })

  it("give the faces, the back and the bid cards the proportions of the owner's card files, 500 by 700, and the back of the bid cards, which reads crosswise, 700 by 500", () => {
    const cards = ART_SLOTS.filter((slot) => /card/.test(slot.name))
    expect(cards).toHaveLength(56 + 10 + 3 + 4)
    for (const slot of cards) expect(slot.ratio, slot.name).toEqual(slot.name === "bid-card-back" ? [7, 5] : [5, 7])
  })

  it("answer to the names of the owner's files, as they are: each file fills one slot, and each card the document of its face", () => {
    expect(Object.keys(OWNER_SUITED)).toHaveLength(56)
    expect(OWNER_SUITED.CARD_JOLLY_ROGER_07).toBe("suited-card-jolly-roger-7")
    for (const [file, id] of Object.entries(OWNER_SUITED)) expect(slotsOf(file).map((slot) => slot.docId), file).toEqual([id])
    for (const [file, name] of Object.entries(OWNER_OTHERS)) expect(slotsOf(file).map((slot) => slot.name), file).toEqual([name])
    // A suited face also answers to its number without the leading zero
    expect(slotsOf("card-parrot-7").map((slot) => slot.name)).toEqual(["suited-card-parrot-7"])
  })

  it("leave the other pictures of the owner's folders without a slot", () => {
    for (const file of OWNER_WITHOUT_SLOT) expect(slotsOf(file), file).toEqual([])
  })

  it("aim at documents of the seed", () => {
    const ids = new Set(seedDocs().map((doc) => doc._id))
    for (const slot of ART_SLOTS) expect(ids.has(slot.docId), slot.name).toBe(true)
  })
})
