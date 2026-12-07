import { CATALOGUE, COLORS, ROCKET_VALUES, TASK_KEYS, TOKENS, VALUES } from "@the-crew-the-quest-for-planet-nine/engine"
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

// What a player sees of The Crew on the table comes from the game's Sanity project: the face of each card and of each task card, their backs, the tokens, the colors with their names and colours, the words of the board. A picture or a colour it does not have
// is null, a text it does not have in the language asked reads in English, and one that English does not have either reads [missing: <key>]: never another language.

const words = (values: Record<string, string>) => ({ _type: "localeString", ...values })
const picture = (seed: string, size = "500x765") => ({ _type: "image", asset: { _type: "reference", _ref: `image-${seed.padEnd(40, "0")}-${size}-webp` } })
type Picture = ReturnType<typeof picture> | null

/** A project that holds every card, task card and token with a picture, the four colors with their names, colours and pictograms, the backs and the radio token, and every word of the board in French and English. */
function project() {
  return {
    game: { cardBack: picture("ba"), taskCardBack: picture("tb", "380x540"), radioTokenGreen: picture("rg", "200x200"), radioTokenRed: picture("rr", "200x200") },
    texts: Object.fromEntries(WORD_FIELDS.map((field) => [field, words({ fr: `${field} (fr)`, en: `${field} (en)` })])) as Record<string, ReturnType<typeof words>> | null,
    colors: COLORS.map((key, i): { key: string; name: ReturnType<typeof words>; color: string | null; pictogram: Picture } => ({ key, name: words({ fr: `${key} fr`, en: `${key} en` }), color: `#0${i}0${i}0${i}`, pictogram: picture(`pi${key}`, "100x100") })),
    colorCards: COLORS.flatMap((color) => VALUES.map((value): { color: string; value: number; image: Picture } => ({ color, value, image: picture(`${color}${value}`) }))),
    rocketCards: ROCKET_VALUES.map((value): { value: number; color: string | null; image: Picture } => ({ value, color: "#000000", image: picture(`rocket${value}`) })),
    taskCards: COLORS.flatMap((color) => VALUES.map((value): { color: string; value: number; image: Picture } => ({ color, value, image: picture(`task${color}${value}`, "380x540") }))),
    taskTokens: TOKENS.map((key): { key: string; image: Picture } => ({ key, image: picture(`tok${key.replace(/-/g, "")}`, "200x200") })),
  }
}

const load = (locale: Locale, context: Partial<LoaderContext> = {}) => getClientCatalog({ game: { slug: "the-crew-the-quest-for-planet-nine", sanityProjectId: "x7wvowjt" }, locale, sanity: {}, ...context } as unknown as LoaderContext)

const errors = vi.spyOn(console, "error").mockImplementation(() => {})

beforeEach(() => {
  sanity.catalog = project()
  sanity.down = false
  errors.mockClear()
})

afterEach(() => errors.mockClear())

describe("the pictures", () => {
  it("are the face of each of the 40 playing cards and of the 36 task cards, by the keys of the engine, served as the file is", async () => {
    const { faces, tasks } = await load("en")
    expect(Object.keys(faces)).toEqual([...CATALOGUE])
    expect(Object.keys(tasks)).toEqual([...TASK_KEYS])
    for (const [key, url] of [...Object.entries(faces), ...Object.entries(tasks)]) {
      expect(url, key).toMatch(/^https:\/\/cdn\.sanity\.io\/images\/x7wvowjt\/production\/[0-9a-z]+-\d+x\d+\.webp$/)
      expect(url, key).not.toContain("?")
    }
    expect(faces["pink-7"]).toContain("pink7")
    expect(faces["rocket-4"]).toContain("rocket4")
    expect(tasks["yellow-2"]).toContain("taskyellow2")
  })

  it("are null for a card whose document has no picture yet or is not there at all, and no card is lost", async () => {
    const holding = project()
    holding.colorCards = holding.colorCards.filter((card) => !(card.color === "blue" && card.value === 9)).map((card) => (card.color === "pink" && card.value === 3 ? { ...card, image: null } : card))
    holding.rocketCards = holding.rocketCards.map((card) => (card.value === 2 ? { ...card, image: null } : card))
    sanity.catalog = holding
    const { faces } = await load("en")
    expect(faces["pink-3"]).toBeNull()
    expect(faces["blue-9"]).toBeNull()
    expect(faces["rocket-2"]).toBeNull()
    expect(faces["pink-4"]).not.toBeNull()
    expect(Object.keys(faces)).toHaveLength(CATALOGUE.length)
  })

  it("ignore a document that is no card of the engine (a value off the deck, a color that is none)", async () => {
    const holding = project()
    holding.colorCards = [...holding.colorCards, { color: "pink", value: 15, image: picture("zz") }, { color: "red", value: 3, image: picture("yy") }]
    holding.rocketCards = [...holding.rocketCards, { value: 5, color: "#000000", image: picture("r5") }]
    holding.taskTokens = [...holding.taskTokens, { key: "number-9", image: picture("n9") }]
    sanity.catalog = holding
    const { faces, tokens } = await load("en")
    expect(Object.keys(faces)).toEqual([...CATALOGUE])
    expect(Object.keys(tokens)).toEqual([...TOKENS])
  })

  it("are the backs of the playing cards and of the task cards and the two sides of the radio token, null while the game document has none", async () => {
    const catalog = await load("en")
    expect(catalog.backUrl).toMatch(/production\/ba0+-500x765\.webp$/)
    expect(catalog.taskBackUrl).toMatch(/production\/tb0+-380x540\.webp$/)
    expect(catalog.radio.green).toMatch(/production\/rg0+-200x200\.webp$/)
    expect(catalog.radio.red).toMatch(/production\/rr0+-200x200\.webp$/)
    sanity.catalog = { ...project(), game: null }
    const empty = await load("en")
    expect([empty.backUrl, empty.taskBackUrl, empty.radio.green, empty.radio.red]).toEqual([null, null, null, null])
  })

  it("are the picture of each task token and the pictogram of each color, null while it has none", async () => {
    const catalog = await load("en")
    expect(catalog.tokens.omega).toMatch(/production\/tokomega0+-200x200\.webp$/)
    expect(catalog.colors.green.pictogram).toMatch(/production\/pigreen0+-100x100\.webp$/)
    sanity.catalog = { ...project(), colors: [], taskTokens: [] }
    const empty = await load("en")
    expect(empty.colors.green.pictogram).toBeNull()
    expect(empty.tokens.omega).toBeNull()
  })
})

describe("the colours", () => {
  it("of a color card are its color's, and of a rocket card its own, as Sanity holds them", async () => {
    const { inks } = await load("en")
    expect(inks["pink-1"]).toBe("#000000")
    expect(inks["blue-9"]).toBe("#010101")
    expect(inks["yellow-5"]).toBe("#030303")
    expect(inks["rocket-3"]).toBe("#000000")
    expect(Object.keys(inks)).toEqual([...CATALOGUE])
  })

  it("are null while Sanity has none, or one that is not a colour #RRGGBB: the stand-in is then the kit's paper", async () => {
    const holding = project()
    holding.colors = holding.colors.map((color) => (color.key === "green" ? { ...color, color: null } : color.key === "pink" ? { ...color, color: "pink" } : color))
    holding.rocketCards = holding.rocketCards.map((card) => ({ ...card, color: null }))
    sanity.catalog = holding
    const { inks } = await load("en")
    expect(inks["green-4"]).toBeNull()
    expect(inks["pink-4"]).toBeNull()
    expect(inks["rocket-1"]).toBeNull()
    expect(inks["blue-4"]).toBe("#010101")
  })
})

describe("the names", () => {
  it("of the colors are read in the language asked, else English", async () => {
    expect((await load("fr")).colors.pink.name).toBe("pink fr")
    expect((await load("es")).colors.pink.name).toBe("pink en")
  })

  it("read [missing: …] when neither the language asked nor English has one", async () => {
    const holding = project()
    holding.colors = holding.colors.filter((color) => color.key !== "yellow").map((color) => (color.key === "blue" ? { ...color, name: words({ fr: "Bleu" }) } : color))
    sanity.catalog = holding
    expect((await load("en")).colors.blue.name).toBe("[missing: colors.blue.name]")
    expect((await load("fr")).colors.blue.name).toBe("Bleu")
    expect((await load("en")).colors.yellow.name).toBe("[missing: colors.yellow.name]")
  })
})

describe("the words of the board", () => {
  it("are read in the language asked, else English", async () => {
    const fr = await load("fr")
    const es = await load("es")
    expect(fr.words.commander).toBe("commander (fr)")
    expect(es.words.commander).toBe("commander (en)")
    expect(Object.keys(fr.words).sort()).toEqual([...WORD_FIELDS].sort())
  })

  it("read [missing: <key>] when English has none either, for the language that has none of its own: never French", async () => {
    sanity.catalog = { ...project(), texts: { commander: words({ fr: "Commandant" }), missionStatus: words({ en: "Mission {number}" }) } }
    const es = await load("es")
    expect(es.words.commander).toBe("[missing: commander]")
    expect(es.words.missionStatus).toBe("Mission {number}")
    expect(es.words.jarvis).toBe("[missing: jarvis]")
    expect((await load("fr")).words.commander).toBe("Commandant")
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
    const ask = () => fresh({ game: { slug: "the-crew-the-quest-for-planet-nine", sanityProjectId: "x7wvowjt" }, locale: "en", sanity: {} } as unknown as LoaderContext)
    await ask()
    await ask()
    const lines = errors.mock.calls.map((call) => String(call[0]))
    expect(lines.filter((line) => line.includes("commander"))).toHaveLength(1)
    expect(lines.find((line) => line.includes("commander"))).toBe("[missing] the-crew-the-quest-for-planet-nine (en): commander is not in Sanity")
  })
})

describe("when Sanity is not there", () => {
  it("is the catalog of markers, with no picture and no colour, for a game with no Sanity client", async () => {
    expect(await load("en", { sanity: null })).toEqual(MISSING_CATALOG)
    expect(MISSING_CATALOG.backUrl).toBeNull()
    expect(Object.values(MISSING_CATALOG.faces).every((url) => url === null)).toBe(true)
    expect(Object.values(MISSING_CATALOG.inks).every((ink) => ink === null)).toBe(true)
    expect(MISSING_CATALOG.words.commander).toBe("[missing: commander]")
    expect(MISSING_CATALOG.colors.pink.name).toBe("[missing: colors.pink.name]")
  })

  it("is the same catalog when Sanity does not answer, and the error is logged", async () => {
    sanity.down = true
    expect(await load("en")).toEqual(MISSING_CATALOG)
    expect(errors).toHaveBeenCalledWith("Sanity catalog unavailable", expect.any(Error))
  })
})
