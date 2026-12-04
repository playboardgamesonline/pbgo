import { CARD_KEYS, NUMBERS, SPECIAL_KEYS, SUITS } from "@skull-king/engine"
import type { LoaderContext } from "@pbgo/core/lib/binding"
import type { Locale } from "@pbgo/core/lib/i18n"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))

const sanity = vi.hoisted(() => ({ catalog: null as unknown, down: false }))
vi.mock("./catalog", () => ({
  getCatalog: async () => {
    if (sanity.down) throw new Error("Sanity is down")
    return sanity.catalog
  },
}))

import { MISSING_CATALOG } from "../lib/catalog"
import { WORD_FIELDS } from "../lib/words"
import { getClientCatalog } from "./catalog-client"

// What a player sees of Skull King on the table comes from the game's Sanity project: the face of each card, the back of the deck, the bid cards, the suits with their names and pictograms, the names of the special faces, the words of the board. A picture
// it does not have is null, a text it does not have in the language asked reads in English, and one that English does not have either reads [missing: <key>]: never another language.

const words = (values: Record<string, string>) => ({ _type: "localeString", ...values })
const picture = (seed: string, size = "500x700") => ({ _type: "image", asset: { _type: "reference", _ref: `image-${seed.padEnd(40, "0")}-${size}-webp` } })

/** A project that holds every face with a picture, the four suits and the ten special faces with their names, the back and the bid cards, and every word of the board in French and English. */
function project() {
  return {
    game: { cardBack: picture("ba"), bidCardLow: picture("lo"), bidCardHigh: picture("hi"), bidCardBack: picture("bb", "700x500") },
    texts: Object.fromEntries(WORD_FIELDS.map((field) => [field, words({ fr: `${field} (fr)`, en: `${field} (en)` })])),
    suits: SUITS.map((key): { key: string; name: ReturnType<typeof words>; pictogram: ReturnType<typeof picture> | null } => ({ key, name: words({ fr: `${key} fr`, en: `${key} en` }), pictogram: picture(`pi${key.replace(/-/g, "")}`, "100x100") })),
    suited: SUITS.flatMap((suit) => NUMBERS.map((number): { suit: string; number: number; image: ReturnType<typeof picture> | null } => ({ suit, number, image: picture(`${suit.replace(/-/g, "")}${number}`) }))),
    specials: SPECIAL_KEYS.map((key): { key: string; name: ReturnType<typeof words>; image: ReturnType<typeof picture> | null } => ({ key, name: words({ fr: `${key} fr`, en: `${key} en` }), image: picture(key.replace(/-/g, "")) })),
  }
}

const load = (locale: Locale, context: Partial<LoaderContext> = {}) => getClientCatalog({ game: { slug: "skull-king", sanityProjectId: "k6kmi323" }, locale, sanity: {}, ...context } as unknown as LoaderContext)

const errors = vi.spyOn(console, "error").mockImplementation(() => {})

beforeEach(() => {
  sanity.catalog = project()
  sanity.down = false
  errors.mockClear()
})

afterEach(() => errors.mockClear())

describe("the pictures", () => {
  it("are the face of each of the 66 faces, by the key of the engine, served as the file is", async () => {
    const { faces } = await load("en")
    expect(Object.keys(faces)).toEqual([...CARD_KEYS])
    for (const [key, url] of Object.entries(faces)) {
      expect(url, key).toMatch(/^https:\/\/cdn\.sanity\.io\/images\/k6kmi323\/production\/[0-9a-z]+-500x700\.webp$/)
      expect(url, key).not.toContain("?")
    }
    expect(faces["parrot-7"]).toContain("parrot7")
    expect(faces["jolly-roger-14"]).toContain("jollyroger14")
    expect(faces["skull-king"]).toContain("skullking")
  })

  it("are null for a card whose document has no picture yet or is not there at all, and no card is lost", async () => {
    const holding = project()
    holding.suited = holding.suited.filter((card) => !(card.suit === "map" && card.number === 9)).map((card) => (card.suit === "parrot" && card.number === 3 ? { ...card, image: null } : card))
    holding.specials = holding.specials.map((card) => (card.key === "tigress" ? { ...card, image: null } : card))
    sanity.catalog = holding
    const { faces } = await load("en")
    expect(faces["parrot-3"]).toBeNull()
    expect(faces["map-9"]).toBeNull()
    expect(faces.tigress).toBeNull()
    expect(faces["parrot-4"]).not.toBeNull()
    expect(Object.keys(faces)).toHaveLength(CARD_KEYS.length)
  })

  it("ignore a document that is no card of the engine (an advanced card, a number off the deck)", async () => {
    const holding = project()
    holding.suited = [...holding.suited, { suit: "parrot", number: 15, image: picture("zz") }, { suit: "gold", number: 3, image: picture("yy") }]
    holding.specials = [...holding.specials, { key: "kraken", name: words({ en: "Kraken" }), image: picture("kr") }]
    sanity.catalog = holding
    const { faces, specials } = await load("en")
    expect(Object.keys(faces)).toEqual([...CARD_KEYS])
    expect(Object.keys(specials)).toEqual([...SPECIAL_KEYS])
  })

  it("are the back of the deck and the three pictures of the bid cards, null while the game document has none", async () => {
    const catalog = await load("en")
    expect(catalog.backUrl).toMatch(/production\/ba0+-500x700\.webp$/)
    expect(catalog.bids.low).toMatch(/production\/lo0+-500x700\.webp$/)
    expect(catalog.bids.high).toMatch(/production\/hi0+-500x700\.webp$/)
    expect(catalog.bids.back).toMatch(/production\/bb0+-700x500\.webp$/)
    sanity.catalog = { ...project(), game: null }
    const empty = await load("en")
    expect([empty.backUrl, empty.bids.low, empty.bids.high, empty.bids.back]).toEqual([null, null, null, null])
  })

  it("are the pictogram of each suit, null while it has none", async () => {
    const { suits } = await load("en")
    expect(suits.parrot.pictogram).toMatch(/production\/piparrot0+-100x100\.webp$/)
    sanity.catalog = { ...project(), suits: [] }
    expect((await load("en")).suits.parrot.pictogram).toBeNull()
  })
})

describe("the names", () => {
  it("of the suits and of the special faces are read in the language asked, else English", async () => {
    expect((await load("fr")).suits.map.name).toBe("map fr")
    expect((await load("es")).suits.map.name).toBe("map en")
    expect((await load("fr")).specials.tigress).toBe("tigress fr")
    expect((await load("de")).specials.escape).toBe("escape en")
  })

  it("read [missing: …] when neither the language asked nor English has one", async () => {
    const holding = project()
    holding.suits = holding.suits.filter((suit) => suit.key !== "chest").map((suit) => (suit.key === "parrot" ? { ...suit, name: words({ fr: "Perroquet" }) } : suit))
    holding.specials = holding.specials.filter((card) => card.key !== "escape")
    sanity.catalog = holding
    expect((await load("en")).suits.parrot.name).toBe("[missing: suits.parrot.name]")
    expect((await load("fr")).suits.parrot.name).toBe("Perroquet")
    expect((await load("en")).suits.chest.name).toBe("[missing: suits.chest.name]")
    expect((await load("en")).specials.escape).toBe("[missing: specials.escape.name]")
  })
})

describe("the words of the board", () => {
  it("are read in the language asked, else English", async () => {
    const fr = await load("fr")
    const es = await load("es")
    expect(fr.words.roundNumber).toBe("roundNumber (fr)")
    expect(es.words.roundNumber).toBe("roundNumber (en)")
    expect(Object.keys(fr.words).sort()).toEqual([...WORD_FIELDS].sort())
  })

  it("read [missing: <key>] when English has none either, for the language that has none of its own: never French", async () => {
    sanity.catalog = { ...project(), texts: { playCard: words({ fr: "Joue une carte" }), roundNumber: words({ en: "Round {number}" }) } }
    const es = await load("es")
    expect(es.words.playCard).toBe("[missing: playCard]")
    expect(es.words.roundNumber).toBe("Round {number}")
    expect(es.words.start).toBe("[missing: start]")
    expect((await load("fr")).words.playCard).toBe("Joue une carte")
  })

  it("read [missing: <key>] for all of them while the `texts` document is not in Sanity", async () => {
    sanity.catalog = { ...project(), texts: null }
    const { words: vocabulary } = await load("en")
    for (const field of WORD_FIELDS) expect(vocabulary[field]).toBe(`[missing: ${field}]`)
  })

  it("are reported once in the server log, with the key of the text", async () => {
    sanity.catalog = { ...project(), texts: null }
    // a fresh copy of the loader: it remembers what it has reported
    vi.resetModules()
    const { getClientCatalog: fresh } = await import("./catalog-client")
    const ask = () => fresh({ game: { slug: "skull-king", sanityProjectId: "k6kmi323" }, locale: "en", sanity: {} } as unknown as LoaderContext)
    await ask()
    await ask()
    const lines = errors.mock.calls.map((call) => String(call[0]))
    expect(lines.filter((line) => line.includes("bidStatus"))).toHaveLength(1)
    expect(lines.find((line) => line.includes("bidStatus"))).toBe("[missing] skull-king (en): bidStatus is not in Sanity")
  })
})

describe("when Sanity is not there", () => {
  it("is the catalog of markers and no picture for a game with no Sanity client", async () => {
    expect(await load("en", { sanity: null })).toEqual(MISSING_CATALOG)
    expect(MISSING_CATALOG.backUrl).toBeNull()
    expect(Object.values(MISSING_CATALOG.faces).every((url) => url === null)).toBe(true)
    expect(MISSING_CATALOG.words.playCard).toBe("[missing: playCard]")
    expect(MISSING_CATALOG.suits.parrot.name).toBe("[missing: suits.parrot.name]")
  })

  it("is the same catalog when Sanity does not answer, and the error is logged", async () => {
    sanity.down = true
    expect(await load("en")).toEqual(MISSING_CATALOG)
    expect(errors).toHaveBeenCalledWith("Sanity catalog unavailable", expect.any(Error))
  })
})
