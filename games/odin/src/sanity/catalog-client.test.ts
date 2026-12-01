import { CATALOGUE, COLORS } from "@odin/engine"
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

// What a player sees of Odin on the table comes from the game's Sanity project: the face of each card, the back of the cards, the mat, the names of the colours, the words of the board. A picture it does not have is null, a text it does not have in the
// language asked reads in English, and one that English does not have either reads [missing: <key>]: never another language.

const words = (values: Record<string, string>) => ({ _type: "localeString", ...values })
const picture = (seed: string, size = "338x676") => ({ _type: "image", asset: { _type: "reference", _ref: `image-${seed.padEnd(40, "0")}-${size}-webp` } })

/** A project that holds the 54 cards with a picture each, the six colours with their names, the back and the mat, and every word of the board in French and English. */
function project() {
  return {
    game: { cardBack: picture("ba"), mat: picture("ma", "1980x1114") },
    texts: Object.fromEntries(WORD_FIELDS.map((field) => [field, words({ fr: `${field} (fr)`, en: `${field} (en)` })])),
    colors: COLORS.map((key) => ({ key, name: words({ fr: `${key} fr`, en: `${key} en` }) })),
    cards: CATALOGUE.map((key): { key: string; image: ReturnType<typeof picture> | null } => ({ key, image: picture(key.replace(/-/g, "")) })),
  }
}

const load = (locale: Locale, context: Partial<LoaderContext> = {}) => getClientCatalog({ game: { slug: "odin", sanityProjectId: "xkfqz8gl" }, locale, sanity: {}, ...context } as unknown as LoaderContext)

const errors = vi.spyOn(console, "error").mockImplementation(() => {})

beforeEach(() => {
  sanity.catalog = project()
  sanity.down = false
  errors.mockClear()
})

afterEach(() => errors.mockClear())

describe("the pictures", () => {
  it("are the face of each of the 54 cards, by the key of the engine, served as the file is", async () => {
    const { faces } = await load("en")
    expect(Object.keys(faces)).toEqual([...CATALOGUE])
    for (const [key, url] of Object.entries(faces)) {
      expect(url, key).toMatch(/^https:\/\/cdn\.sanity\.io\/images\/xkfqz8gl\/production\/[0-9a-z]+-338x676\.webp$/)
      expect(url, key).not.toContain("?")
    }
    expect(faces["card-red-3"]).toContain("cardred3")
  })

  it("are null for a card whose document has no picture yet or is not there at all, and no card is lost", async () => {
    const holding = project()
    holding.cards = holding.cards.filter((card) => card.key !== "card-blue-9").map((card) => (card.key === "card-red-3" ? { ...card, image: null } : card))
    sanity.catalog = holding
    const { faces } = await load("en")
    expect(faces["card-red-3"]).toBeNull()
    expect(faces["card-blue-9"]).toBeNull()
    expect(faces["card-red-4"]).not.toBeNull()
    expect(Object.keys(faces)).toHaveLength(CATALOGUE.length)
  })

  it("ignore a document whose id is no card of the engine (a draft read by mistake, an expansion's card)", async () => {
    const holding = project()
    holding.cards = [...holding.cards, { key: "drafts.card-red-3", image: picture("zz") }, { key: "card-gold-0", image: picture("yy") }]
    sanity.catalog = holding
    const { faces } = await load("en")
    expect(Object.keys(faces)).toEqual([...CATALOGUE])
    expect(faces["card-red-3"]).toContain("cardred3")
  })

  it("are the back of the cards and the mat of the game document, null while it has none", async () => {
    const catalog = await load("en")
    expect(catalog.backUrl).toMatch(/cdn\.sanity\.io\/images\/xkfqz8gl\/production\/ba0+-338x676\.webp$/)
    expect(catalog.matUrl).toMatch(/cdn\.sanity\.io\/images\/xkfqz8gl\/production\/ma0+-1980x1114\.webp$/)
    sanity.catalog = { ...project(), game: null }
    expect((await load("en")).backUrl).toBeNull()
    expect((await load("en")).matUrl).toBeNull()
  })
})

describe("the names of the colours", () => {
  it("are read in the language asked, else English", async () => {
    expect((await load("fr")).colors.red).toBe("red fr")
    expect((await load("es")).colors.red).toBe("red en")
  })

  it("read [missing: colors.<key>.name] when neither the language asked nor English has one", async () => {
    const holding = project()
    holding.colors = holding.colors.filter((color) => color.key !== "pink").map((color) => (color.key === "red" ? { ...color, name: words({ fr: "Rouge" }) } : color))
    sanity.catalog = holding
    expect((await load("en")).colors.red).toBe("[missing: colors.red.name]")
    expect((await load("fr")).colors.red).toBe("Rouge")
    expect((await load("en")).colors.pink).toBe("[missing: colors.pink.name]")
  })
})

describe("the words of the board", () => {
  it("are read in the language asked, else English", async () => {
    const fr = await load("fr")
    const es = await load("es")
    expect(fr.words.dealNumber).toBe("dealNumber (fr)")
    expect(es.words.dealNumber).toBe("dealNumber (en)")
    expect(Object.keys(fr.words).sort()).toEqual([...WORD_FIELDS].sort())
  })

  it("read [missing: <key>] when English has none either, for the language that has none of its own: never French", async () => {
    sanity.catalog = { ...project(), texts: { passed: words({ fr: "A passé" }), dealNumber: words({ en: "Hand {number}" }) } }
    const es = await load("es")
    expect(es.words.passed).toBe("[missing: passed]")
    expect(es.words.dealNumber).toBe("Hand {number}")
    expect(es.words.start).toBe("[missing: start]")
    expect((await load("fr")).words.passed).toBe("A passé")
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
    const ask = () => fresh({ game: { slug: "odin", sanityProjectId: "xkfqz8gl" }, locale: "en", sanity: {} } as unknown as LoaderContext)
    await ask()
    await ask()
    const lines = errors.mock.calls.map((call) => String(call[0]))
    expect(lines.filter((line) => line.includes("dealPoints"))).toHaveLength(1)
    expect(lines.find((line) => line.includes("dealPoints"))).toBe("[missing] odin (en): dealPoints is not in Sanity")
  })
})

describe("when Sanity is not there", () => {
  it("is the catalog of markers and no picture for a game with no Sanity client", async () => {
    expect(await load("en", { sanity: null })).toEqual(MISSING_CATALOG)
    expect(MISSING_CATALOG.backUrl).toBeNull()
    expect(MISSING_CATALOG.matUrl).toBeNull()
    expect(Object.values(MISSING_CATALOG.faces).every((url) => url === null)).toBe(true)
    expect(MISSING_CATALOG.words.dealNumber).toBe("[missing: dealNumber]")
    expect(MISSING_CATALOG.colors.red).toBe("[missing: colors.red.name]")
  })

  it("is the same catalog when Sanity does not answer, and the error is logged", async () => {
    sanity.down = true
    expect(await load("en")).toEqual(MISSING_CATALOG)
    expect(errors).toHaveBeenCalledWith("Sanity catalog unavailable", expect.any(Error))
  })
})
