import { existsSync, readFileSync } from "node:fs"
import { basename, join } from "node:path"
import { assertSeedId, LANGUAGE_IDS } from "@pbgo/content-kit"
import type { LanguageId } from "@pbgo/content-kit"
import { imagesOf, imageValue } from "@pbgo/content-kit/testing"
import type { Doc } from "@pbgo/content-kit/testing"
import { describe, expect, it } from "vitest"
import { BONUS_TILE_KEYS, BONUS_TILE_NUMBERS, BONUS_TILES, EXTENSION_KEYS, RANKS, RATING_KEYS, RATINGS, ratingField, SUIT_EXTENSION, SUIT_KEYS } from "../../apps/studio/schemaTypes/constants.ts"
import { CONTENT_DIR, DATASET, ENV_FILE, GAME_DIR, PROJECT_ID, REPO_ROOT, SLUG } from "../config.ts"
import { ART_SLOTS } from "./art-manifest.ts"
import { bonusTileId, buildBonusTiles, TILE_SPECS } from "./bonus-tiles.ts"
import { buildCards, cardId, quantityOf } from "./cards.ts"
import { buildGame, GAME_ID } from "./game.ts"
import { buildSettings, RULES_PDF, SETTINGS_ID } from "./settings.ts"
import { buildSuits, colorOf, extensionOf, suitId } from "./suits.ts"
import { seedDocs } from "./test-fixtures.ts"
import { BOARD_WORDS, buildTexts, ENGINE_TEXTS, ERROR_MESSAGES, RATING_WORDS, TEXTS_ID } from "./texts.ts"

type LocaleObject = { _type: "localeString" | "localeText" } & Record<LanguageId, string>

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

/** Every single text, with the document, field and language it belongs to. */
const allTexts = () => allLocaleObjects().flatMap(({ path, value }) => LANGUAGE_IDS.map((language) => ({ where: `${path}.${language}`, language, kind: value._type, text: value[language] })))

const COPIES = { 1: 3, 2: 2, 3: 2, 4: 2, 5: 1 }
const BASE_SUITS = ["white", "red", "blue", "yellow", "green"]

describe("the seed documents", () => {
  it("are 51: 7 colours, 35 card faces, 6 bonus tiles, and the game, texts and settings singletons", () => {
    const all = docs()
    expect(all).toHaveLength(51)
    const count = (type: string) => all.filter((doc) => doc._type === type).length
    expect({ suit: count("suit"), card: count("card"), bonusTile: count("bonusTile"), game: count("game"), texts: count("texts"), settings: count("settings") }).toEqual({
      suit: 7,
      card: 35,
      bonusTile: 6,
      game: 1,
      texts: 1,
      settings: 1,
    })
  })

  it("have unique ids", () => {
    const ids = docs().map((doc) => doc._id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it("have plain published ids: the writer adds the draft prefix, nothing here is a draft or a version", () => {
    for (const { _id } of docs()) {
      expect(() => assertSeedId(_id), _id).not.toThrow()
      expect(_id.startsWith("drafts.") || _id.startsWith("versions.")).toBe(false)
    }
  })

  it("keep the three singletons under the name of their type, which is how the Studio addresses them", () => {
    expect({ [GAME_ID]: "game", [TEXTS_ID]: "texts", [SETTINGS_ID]: "settings" }).toEqual({ game: "game", texts: "texts", settings: "settings" })
    for (const type of ["game", "texts", "settings"]) expect(docs().find((doc) => doc._type === type)?._id).toBe(type)
  })

  it("seed no rules document: the rules are a link to the publisher's PDF, in the settings", () => {
    expect(docs().filter((doc) => doc._type === "rules" || doc._id === "rules")).toEqual([])
  })

  it("carry nothing but content: no revision, no date, no image reference", () => {
    for (const doc of docs()) {
      for (const field of ["_rev", "_createdAt", "_updatedAt"]) expect(doc, `${doc._id} ${field}`).not.toHaveProperty(field)
      expect(imagesOf(doc), doc._id).toEqual([])
    }
  })

  it("are plain JSON: nothing is lost on its way to the API", () => {
    const all = docs()
    expect(JSON.parse(JSON.stringify(all))).toStrictEqual(all)
  })

  it("are built afresh each time, so that placing an image in one run cannot leak into the next", () => {
    const first = docs()
    const second = docs()
    expect(second).toStrictEqual(first)
    const texts = first.find((doc) => doc._type === "texts") as Doc
    texts.ratingRisible.label.fr = "changed"
    texts.extra = true
    expect((second.find((doc) => doc._type === "texts") as Doc).ratingRisible.label.fr).toBe("Risible")
    expect(second.find((doc) => doc._type === "texts")).not.toHaveProperty("extra")
    expect(docs().find((doc) => doc._type === "texts")).not.toHaveProperty("extra")
  })

  it("hold no list but the two of the shared texts, the engine's words and the messages of the error codes, whose items are keyed: every other value is a field of its own", () => {
    for (const doc of docs())
      for (const [field, value] of Object.entries(doc)) {
        const where = `${doc._id}.${field}`
        if (doc._id === TEXTS_ID && (field === "engineTexts" || field === "errorMessages")) {
          const items = value as { _key: string }[]
          expect(Array.isArray(items), where).toBe(true)
          expect(new Set(items.map((item) => item._key)).size, where).toBe(items.length)
        } else expect(Array.isArray(value), where).toBe(false)
      }
  })
})

describe("the colours", () => {
  const suits = () => buildSuits() as Doc[]
  const by = (key: string) => suits().find((suit) => suit.key === key) as Doc

  it("are the seven of the schema, in its order: the five of the base game, then the two of the card expansions", () => {
    expect(suits().map((suit) => suit.key)).toEqual([...SUIT_KEYS])
    expect(suits().map((suit) => suit._id)).toEqual(SUIT_KEYS.map(suitId))
    expect(SUIT_KEYS.map(suitId)).toEqual(["suit-white", "suit-red", "suit-blue", "suit-yellow", "suit-green", "suit-multi", "suit-black"])
  })

  it("say the box they come from: the base game, Avalanche of Colors for the multicolor cards, Black Powder for the black ones", () => {
    for (const key of BASE_SUITS) expect(by(key).extension, key).toBe("base")
    expect(by("multi").extension).toBe("avalanche")
    expect(by("black").extension).toBe("blackPowder")
    for (const suit of suits()) {
      expect(EXTENSION_KEYS).toContain(suit.extension)
      expect(extensionOf(suit.key), suit.key).toBe(suit.extension)
      expect(SUIT_EXTENSION[suit.key as keyof typeof SUIT_EXTENSION], suit.key).toBe(suit.extension)
    }
  })

  it("take their hex code from the numbers printed on the owner's cards, and the multicolor one has none: its numbers are a gradient", () => {
    expect(Object.fromEntries(suits().map((suit) => [suit.key, suit.color ?? null]))).toEqual({
      white: "#FFFFFF",
      red: "#E40137",
      blue: "#1AABE3",
      yellow: "#F9F06B",
      green: "#28B886",
      multi: null,
      black: "#000000",
    })
    expect(by("multi")).not.toHaveProperty("color")
    for (const suit of suits()) expect(colorOf(suit.key), suit.key).toBe(suit.color)
  })

  it("hold their identity, their name, their box and their colour, and nothing PBGO made up: no shape, letter, pattern or order of the firework", () => {
    for (const suit of suits()) {
      const expected = suit.key === "multi" ? ["_id", "_type", "extension", "key", "name"] : ["_id", "_type", "color", "extension", "key", "name"]
      expect(Object.keys(suit).sort(), suit.key).toEqual(expected)
    }
  })

  it("have a name in each language, different from one colour to the next", () => {
    for (const language of LANGUAGE_IDS) {
      const names = suits().map((suit) => suit.name[language])
      expect(new Set(names).size, language).toBe(7)
    }
  })
})

describe("the cards", () => {
  const cards = () => buildCards() as Doc[]
  const copies = (suit: string) => cards().filter((card) => card.suit === suit).reduce((total, card) => total + card.quantity, 0)

  it("are one document per colour and value: 7 × 5", () => {
    expect(cards().map((card) => [card.suit, card.rank])).toEqual(SUIT_KEYS.flatMap((suit) => RANKS.map((rank) => [suit, rank])))
    expect(cards().map((card) => card._id)).toEqual(SUIT_KEYS.flatMap((suit) => RANKS.map((rank) => cardId(suit, rank))))
    expect(cardId("red", 3)).toBe("card-red-3")
  })

  it("count three 1s, two 2s, 3s and 4s and one 5 in each colour but black", () => {
    for (const suit of SUIT_KEYS.filter((key) => key !== "black")) {
      expect(Object.fromEntries(cards().filter((card) => card.suit === suit).map((card) => [card.rank, card.quantity])), suit).toEqual(COPIES)
    }
  })

  it("count the black cards the other way round, as their firework is built from 5 down to 1: the 5 is the common card and the 1 the scarce one", () => {
    expect(Object.fromEntries(cards().filter((card) => card.suit === "black").map((card) => [card.rank, card.quantity]))).toEqual({ 1: 1, 2: 2, 3: 2, 4: 2, 5: 3 })
    for (const rank of RANKS) expect(quantityOf("black", rank)).toBe(COPIES[(6 - rank) as 1 | 2 | 3 | 4 | 5])
  })

  it("make ten cards a colour", () => {
    for (const suit of SUIT_KEYS) expect(copies(suit), suit).toBe(10)
  })

  it("make the decks of the rulebooks: the 50 cards of the base game, 60 with either card expansion, 70 with both", () => {
    const base = BASE_SUITS.reduce((total, suit) => total + copies(suit), 0)
    expect(base).toBe(50)
    expect(base + copies("multi")).toBe(60)
    expect(base + copies("black")).toBe(60)
    expect(base + copies("multi") + copies("black")).toBe(70)
    expect(cards().reduce((total, card) => total + card.quantity, 0)).toBe(70)
  })

  it("have whole quantities, at least one", () => {
    for (const card of cards()) expect(Number.isInteger(card.quantity) && card.quantity >= 1, card._id).toBe(true)
  })

  it("answer quantityOf as their document says", () => {
    for (const card of cards()) expect(quantityOf(card.suit, card.rank)).toBe(card.quantity)
  })

  it("hold no name, no effect and no rule: a card is its value and its colour", () => {
    for (const card of cards()) expect(Object.keys(card).sort(), card._id).toEqual(["_id", "_type", "quantity", "rank", "suit"])
  })
})

describe("the bonus tiles", () => {
  const tiles = () => buildBonusTiles() as Doc[]

  it("are the six of the 5 Flamboyants expansion, numbered from 1", () => {
    expect(tiles().map((tile) => tile.number)).toEqual([...BONUS_TILE_NUMBERS])
    expect(tiles().map((tile) => tile._id)).toEqual(BONUS_TILE_NUMBERS.map(bonusTileId))
    expect(BONUS_TILE_NUMBERS).toEqual([1, 2, 3, 4, 5, 6])
    expect(Object.keys(TILE_SPECS).map(Number)).toEqual([...BONUS_TILE_NUMBERS])
  })

  it("have a name in each language", () => {
    for (const tile of tiles()) {
      expect(tile.name._type).toBe("localeString")
      for (const language of LANGUAGE_IDS) expect(tile.name[language].length, `${tile._id} name ${language}`).toBeGreaterThan(2)
    }
  })

  it("differ from one another", () => {
    for (const language of LANGUAGE_IDS) expect(new Set(tiles().map((tile) => tile.name[language])).size, `names ${language}`).toBe(6)
  })

  it("each have an English game key, the stable id of the tile, listed by the Studio in the order of the numbers", () => {
    expect(tiles().map((tile) => tile.key)).toEqual([...BONUS_TILE_KEYS])
    expect(BONUS_TILES.map((entry) => entry.value)).toEqual([...BONUS_TILE_KEYS])
    for (const tile of tiles()) {
      expect(tile.key, tile._id).toBe(TILE_SPECS[tile.number as keyof typeof TILE_SPECS].key)
      expect(tile.key, tile._id).toMatch(/^[a-z][A-Za-z]+$/)
      // the Studio shows the key as the title of the tile in the English of its name
      expect(BONUS_TILES.find((entry) => entry.value === tile.key)?.title, tile._id).toBe(tile.name.en)
    }
  })

  it("hold no effect text: the rules are the rulebook's PDF links", () => {
    for (const tile of tiles()) expect(Object.keys(tile).sort(), tile._id).toEqual(["_id", "_type", "key", "name", "number"])
  })
})

describe("the game", () => {
  it("is the singleton, empty: it holds pictures and 3D models only, which the art brings", () => {
    expect(buildGame()).toEqual({ _id: "game", _type: "game" })
  })
})

describe("the score ratings", () => {
  const texts = () => buildTexts() as Doc

  it("are the seven of the schema, lowest first, one field of texts each", () => {
    expect(RATINGS.map((rating) => rating.value)).toEqual([...RATING_KEYS])
    expect(Object.keys(RATING_WORDS)).toEqual([...RATING_KEYS])
    expect(Object.keys(texts()).filter((key) => key.startsWith("rating"))).toEqual(RATING_KEYS.map(ratingField))
    expect(Object.keys(texts()).sort()).toEqual(["_id", "_type", ...RATING_KEYS.map(ratingField), "engineTexts", "errorMessages", ...BOARD_WORDS.map((word) => word.key)].sort())
    expect(ratingField("risible")).toBe("ratingRisible")
    expect(ratingField("extraordinary")).toBe("ratingExtraordinary")
  })

  it("give each rating a label and a sentence in each language", () => {
    for (const key of RATING_KEYS) {
      const rating = texts()[ratingField(key)]
      expect(Object.keys(rating).sort(), key).toEqual(["label", "line"])
      expect(rating.label._type).toBe("localeString")
      expect(rating.line._type).toBe("localeString")
      for (const language of LANGUAGE_IDS) {
        expect(rating.label[language].length, `${key} label ${language}`).toBeGreaterThan(3)
        expect(rating.line[language].length, `${key} line ${language}`).toBeGreaterThan(15)
      }
    }
  })

  it("follow the scale of the 2019 booklet, every score from 0 to 25 once, and Divine for the 30 of Avalanche of Colors", () => {
    const base = RATINGS.filter((rating) => !rating.extension)
    expect(base.map((rating) => [rating.from, rating.to])).toEqual([[0, 5], [6, 10], [11, 15], [16, 20], [21, 24], [25, 25]])
    base.forEach((rating, index) => {
      expect(rating.to).toBeGreaterThanOrEqual(rating.from)
      if (index > 0) expect(rating.from).toBe((base[index - 1] as (typeof base)[number]).to + 1)
    })
    expect(RATINGS.filter((rating) => rating.extension)).toEqual([{ value: "divine", title: "Divine", from: 30, to: 30, extension: "avalanche" }])
  })

  it("keep the rulebooks' French names of the ratings, and the English titles of the Studio as the English labels", () => {
    expect(RATING_KEYS.map((key) => RATING_WORDS[key].label.fr)).toEqual(["Risible", "Médiocre", "Honorable", "Excellente", "Extraordinaire", "Légendaire", "Divine"])
    for (const rating of RATINGS) expect(RATING_WORDS[rating.value].label.en, rating.value).toBe(rating.title)
  })
})

describe("the settings", () => {
  const settings = () => buildSettings() as Doc

  it("hold the credits and the rulebook links, and leave the rest of the document to the Studio", () => {
    expect(Object.keys(settings()).sort()).toEqual(["_id", "_type", "creditsAuthors", "creditsAuthorsI18n", "publisher", "publisherUrl", "rulesPdfEn", "rulesPdfFr"])
    expect(settings()._id).toBe("settings")
    expect(settings()._type).toBe("settings")
  })

  it("credit the author in every language, the French footer falling back to the plain field", () => {
    expect(settings().creditsAuthors).toBe("Antoine Bauza")
    expect(settings().creditsAuthorsI18n._type).toBe("localeString")
    for (const language of LANGUAGE_IDS) expect(settings().creditsAuthorsI18n[language]).toBe("Antoine Bauza")
  })

  it("link the publisher", () => {
    expect(settings().publisher).toBe("Cocktail Games")
    const url = new URL(settings().publisherUrl)
    expect(url.protocol).toBe("https:")
    expect(url.hostname).toBe("www.cocktailgames.com")
  })

  it("link the French and English rulebooks of the base game, and no other language", () => {
    expect(settings().rulesPdfFr).toBe(RULES_PDF.fr)
    expect(settings().rulesPdfEn).toBe(RULES_PDF.en)
    // the 2019 booklet of the rules spec, the edition the engine plays
    expect(basename(new URL(RULES_PDF.fr).pathname)).toBe("Hanabi_regles_0519_BD.pdf")
    expect(Object.keys(RULES_PDF).sort()).toEqual(["en", "fr"])
    expect(settings()).not.toHaveProperty("rulesPdfEs")
    expect(settings()).not.toHaveProperty("rulesPdfDe")
    for (const link of [settings().rulesPdfFr, settings().rulesPdfEn]) {
      const url = new URL(link)
      expect(url.protocol).toBe("https:")
      expect(url.pathname.toLowerCase()).toMatch(/\.pdf$/)
    }
  })

  it("do not hold the rulebook text, only its address", () => {
    for (const value of Object.values(settings())) expect(typeof value === "string" ? value.length : 0).toBeLessThan(200)
  })
})

describe("every text", () => {
  it("is in the four languages, for every localeString and localeText of every document", () => {
    const objects = allLocaleObjects()
    // 7 colour names, 6 tile names, 7 ratings (label, line), the credits, the engine's words (the label and the help of the aid, the five lines of the score), the two messages of the error codes and the words of the board
    expect(objects).toHaveLength(28 + ENGINE_TEXTS.length + ERROR_MESSAGES.length + BOARD_WORDS.length)
    for (const { path, value } of objects) {
      expect(Object.keys(value).sort(), path).toEqual(["_type", ...LANGUAGE_IDS].sort())
    }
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

  it("keeps a title on one line, and its paragraphs apart by one blank line", () => {
    for (const { where, kind, text } of allTexts()) {
      if (kind === "localeString") expect(text, where).not.toMatch(/[\r\n]/)
      else expect(text, where).not.toMatch(/\r|\n{3}|\n[ \t]+\n/)
    }
  })

  it("has no placeholder, no markup, no address", () => {
    for (const { where, text } of allTexts()) {
      expect(text, where).not.toMatch(/\b(todo|tbd|fixme|lorem|ipsum|placeholder|xxx)\b/i)
      expect(text, where).not.toMatch(/\?\?|…\s*$|<\/?[a-z]|https?:\/\//i)
    }
  })

  it("closes every bold mark", () => {
    for (const { where, text } of allTexts()) expect((text.match(/\*\*/g) ?? []).length % 2, where).toBe(0)
  })

  it("is written in its own language: no long text is the same in two languages", () => {
    for (const { path, value } of allLocaleObjects()) {
      const longOnes = LANGUAGE_IDS.map((language) => value[language]).filter((text) => text.length >= 30)
      expect(new Set(longOnes).size, path).toBe(longOnes.length)
    }
  })

  it("is at most 4 000 characters, so that a Studio text field stays readable", () => {
    for (const { where, text } of allTexts()) expect(text.length, where).toBeLessThan(4000)
  })
})

describe("the configuration", () => {
  it("points at the Hanabi project of the registry, the single source of project ids", async () => {
    // Loaded by its path, as scripts/lib.sh does: a static import would pull all of @pbgo/core into the typecheck of this folder
    const { GAMES } = (await import(/* @vite-ignore */ join(REPO_ROOT, "packages/games/src/registry.ts"))) as { GAMES: { slug: string; sanityProjectId: string }[] }
    const entries = GAMES.filter((game) => game.slug === SLUG)
    expect(entries).toHaveLength(1)
    expect(entries[0]?.sanityProjectId).toBe(PROJECT_ID)
    expect(PROJECT_ID).toBe("ho5ap9a6")
  })

  it("points at the same project as the studio", () => {
    for (const file of ["sanity.config.ts", "sanity.cli.ts"]) expect(readFileSync(join(GAME_DIR, "apps/studio", file), "utf8"), file).toContain(PROJECT_ID)
  })

  it("writes to the production dataset of the game it lives in", () => {
    expect(DATASET).toBe("production")
    expect(SLUG).toBe("hanabi")
    expect(basename(GAME_DIR)).toBe(SLUG)
    expect(basename(CONTENT_DIR)).toBe("content")
  })

  it("finds the repository root, and the env file where the web app keeps it", () => {
    expect(existsSync(join(REPO_ROOT, "pnpm-workspace.yaml"))).toBe(true)
    expect(ENV_FILE).toBe(join(REPO_ROOT, "apps/web/.env.local"))
  })
})

describe("the art slots", () => {
  const family = (slot: { name: string }) => slot.name.replace(/-.*/, "")
  const counts = () => {
    const result: Record<string, number> = {}
    for (const slot of ART_SLOTS) result[family(slot)] = (result[family(slot)] ?? 0) + 1
    return result
  }
  const image = imageValue
  const slotNamed = (name: string) => {
    const slot = ART_SLOTS.find((candidate) => candidate.name === name)
    if (!slot) throw new Error(`no slot ${name}`)
    return slot
  }

  it("are 59: 7 pictograms, 5 firework bursts, 35 card faces, 6 game pictures, 6 bonus tiles", () => {
    expect(ART_SLOTS).toHaveLength(59)
    // the card back shares the first word with the card faces: "card-back" is a "card"
    expect(counts()).toEqual({ pictogram: 7, firework: 5, card: 36, mat: 2, torii: 1, clue: 1, mistakes: 1, bonus: 6 })
  })

  it("are named after what they hold, in lower case with dashes", () => {
    for (const slot of ART_SLOTS) {
      for (const name of [slot.name, ...(slot.aliases ?? [])]) expect(name, name).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
    }
    for (const name of ["card-red-3", "card-back", "pictogram-blue", "firework-green", "mat", "mat-fireworks", "torii", "clue-token", "mistakes"]) expect(ART_SLOTS.map((slot) => slot.name)).toContain(name)
  })

  it("never share a name, aliases included: a file would fill two slots", () => {
    const names = ART_SLOTS.flatMap((slot) => [slot.name, ...(slot.aliases ?? [])])
    expect(new Set(names).size).toBe(names.length)
  })

  it("answer to the names of the owner's own files, so that they are copied as they are", () => {
    const owner = (file: string) => file.toLowerCase().replace(/[\s_]+/g, "-").replace(/\.[a-z]+$/, "")
    const fills = (file: string) => ART_SLOTS.find((slot) => [slot.name, ...(slot.aliases ?? [])].includes(owner(file)))?.name
    expect(
      Object.fromEntries(
        [
          "CARD_RED_3.svg",
          "CARD_BACK.svg",
          "PICTOGRAM_CLOUD.svg",
          "PICTOGRAM_DRAGONFLY.svg",
          "PICTOGRAM_SNOWFLAKE.svg",
          "PICTOGRAM_SAKURA.svg",
          "PICTOGRAM_FAN.svg",
          "DECORATION_FIREWORK_YELLOW.svg",
          "DECORATION_TORII.svg",
          "BACKGROUND_HANABI.svg",
          "BACKGROUND_HANABI_FIREWORKS.svg",
          "TOKEN_CLUE_TOP.png",
          "TOKEN_MISTAKES.jpg",
          "CARD_MULTICOLOR_2.svg",
          "CARD_BLACK_5.svg",
          "TOKEN_MULTICOLOR.png",
          "TOKEN_BLACK.png",
          "CARD_BONUS_MISTAKE_CLUE.svg",
          "CARD_BONUS_DISCARD_TO_PLAY.png",
        ].map((file) => [file, fills(file)]),
      ),
    ).toEqual({
      "CARD_RED_3.svg": "card-red-3",
      "CARD_BACK.svg": "card-back",
      "PICTOGRAM_CLOUD.svg": "pictogram-white",
      "PICTOGRAM_DRAGONFLY.svg": "pictogram-red",
      "PICTOGRAM_SNOWFLAKE.svg": "pictogram-blue",
      "PICTOGRAM_SAKURA.svg": "pictogram-yellow",
      "PICTOGRAM_FAN.svg": "pictogram-green",
      "DECORATION_FIREWORK_YELLOW.svg": "firework-yellow",
      "DECORATION_TORII.svg": "torii",
      "BACKGROUND_HANABI.svg": "mat",
      "BACKGROUND_HANABI_FIREWORKS.svg": "mat-fireworks",
      "TOKEN_CLUE_TOP.png": "clue-token",
      "TOKEN_MISTAKES.jpg": "mistakes",
      "CARD_MULTICOLOR_2.svg": "card-multi-2",
      "CARD_BLACK_5.svg": "card-black-5",
      "TOKEN_MULTICOLOR.png": "pictogram-multi",
      "TOKEN_BLACK.png": "pictogram-black",
      "CARD_BONUS_MISTAKE_CLUE.svg": "bonus-2",
      "CARD_BONUS_DISCARD_TO_PLAY.png": "bonus-6",
    })
    // the small copies of the owner's material fill nothing: the pictograms as 100 px PNGs, the clue token at 55 px
    for (const file of ["TOKEN_RED.png", "TOKEN_WHITE.png", "TOKEN_CLUE.png"]) expect(fills(file), file).toBeUndefined()
  })

  it("have a label and a size limit", () => {
    for (const slot of ART_SLOTS) {
      expect(slot.label.length, slot.name).toBeGreaterThan(5)
      expect(slot.maxSize, slot.name).toBeGreaterThanOrEqual(256)
      expect(slot.maxSize, slot.name).toBeLessThanOrEqual(2400)
    }
    expect(new Set(ART_SLOTS.map((slot) => slot.label)).size).toBe(ART_SLOTS.length)
  })

  it("expect a card in the proportions of the owner's faces, 350 by 1000, and leave the other pictures free", () => {
    for (const slot of ART_SLOTS) {
      if (slot.name === "card-back" || /^card-(white|red|blue|yellow|green|multi|black)-\d$/.test(slot.name)) expect(slot.ratio, slot.name).toEqual([7, 20])
      else expect(slot.ratio, slot.name).toBeUndefined()
    }
  })

  it("keep every picture the owner's material gives at its size: the clue token's 1024 px and the mistakes' 1248 px are not reduced", () => {
    expect(slotNamed("clue-token").maxSize).toBeGreaterThanOrEqual(1024)
    expect(slotNamed("mistakes").maxSize).toBeGreaterThanOrEqual(1248)
    for (const number of BONUS_TILE_NUMBERS) expect(slotNamed(`bonus-${number}`).maxSize, `bonus-${number}`).toBeGreaterThanOrEqual(712)
  })

  it("give a firework burst to the colours of the base game only: the owner's material has none for the expansions", () => {
    expect(ART_SLOTS.filter((slot) => family(slot) === "firework").map((slot) => slot.docId)).toEqual(BASE_SUITS.map((suit) => suitId(suit as (typeof SUIT_KEYS)[number])))
  })

  it("belong to a document of the seed", () => {
    const ids = new Set(docs().map((doc) => doc._id))
    for (const slot of ART_SLOTS) expect(ids.has(slot.docId), `${slot.name} → ${slot.docId}`).toBe(true)
  })

  it("put the image in one field of its document, and change nothing else", () => {
    for (const slot of ART_SLOTS) {
      const all = docs()
      const doc = all.find((candidate) => candidate._id === slot.docId) as Doc
      const before = JSON.parse(JSON.stringify(doc))
      slot.place(doc, image(slot.name))
      expect(imagesOf(before), slot.name).toEqual([])
      const placed = imagesOf(doc)
      expect(placed, slot.name).toHaveLength(1)
      expect(placed[0]?.image, slot.name).toEqual(image(slot.name))
      // taking the image out gives the document back as it was
      const copy = JSON.parse(JSON.stringify(doc))
      delete copy[(placed[0]?.path as string).replace(/^\$\./, "")]
      expect(copy, slot.name).toEqual(before)
    }
  })

  it("put each family where the Studio schema keeps its image", () => {
    const where = (name: string) => {
      const slot = slotNamed(name)
      const doc = docs().find((candidate) => candidate._id === slot.docId) as Doc
      slot.place(doc, image(name))
      return `${doc._type}:${doc._id}:${imagesOf(doc)[0]?.path}`
    }
    expect(where("pictogram-red")).toBe("suit:suit-red:$.pictogram")
    expect(where("firework-red")).toBe("suit:suit-red:$.firework")
    expect(where("card-red-3")).toBe("card:card-red-3:$.card")
    expect(where("card-black-1")).toBe("card:card-black-1:$.card")
    expect(where("card-back")).toBe("game:game:$.cardBack")
    expect(where("mat")).toBe("game:game:$.mat")
    expect(where("mat-fireworks")).toBe("game:game:$.matFireworks")
    expect(where("torii")).toBe("game:game:$.torii")
    expect(where("clue-token")).toBe("game:game:$.clueToken")
    expect(where("mistakes")).toBe("game:game:$.mistakes")
    expect(where("bonus-2")).toBe(`bonusTile:${bonusTileId(2)}:$.icon`)
  })

  it("never aim two slots at the same field", () => {
    const targets = ART_SLOTS.map((slot) => {
      const doc = docs().find((candidate) => candidate._id === slot.docId) as Doc
      slot.place(doc, image(slot.name))
      return `${doc._id}${imagesOf(doc)[0]?.path}`
    })
    expect(new Set(targets).size).toBe(targets.length)
  })
})
