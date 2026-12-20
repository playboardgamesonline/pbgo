import { COLORS, FACES, partsOf, RATING_KEYS } from "@hanabi/engine"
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

// What a player sees of Hanabi on the table comes from the game's Sanity project: the faces of the cards, the back, the mat, the tokens and the Error tiles, the colours with their pictograms and bursts, the words of the ratings and of the board. A
// picture it does not have is null, a text it does not have in the language asked reads in English, and one that English does not have either reads [missing: <key>]: never another language.

const words = (values: Record<string, string>) => ({ _type: "localeString", ...values })
const picture = (seed: string, ext = "svg") => ({ _type: "image", asset: { _type: "reference", _ref: `image-${seed.padEnd(40, "0")}-350x1000-${ext}` } })

/** A project that holds everything the board reads, in French and English */
function project() {
  return {
    game: { cardBack: picture("ba"), mat: picture("ma"), clueToken: picture("c1", "webp"), mistakes: picture("e1", "webp") },
    texts: {
      ...Object.fromEntries(WORD_FIELDS.map((field) => [field, words({ fr: `${field} (fr)`, en: `${field} (en)` })])),
      ...Object.fromEntries(RATING_KEYS.map((key) => [`rating${key.charAt(0).toUpperCase()}${key.slice(1)}`, { label: words({ fr: `${key} fr`, en: `${key} en` }), line: words({ en: `${key} line` }) }])),
    },
    suits: [...COLORS, "multi"].map((key) => ({ key, name: words({ fr: `${key} fr`, en: `${key} en` }), color: key === "red" ? "#E40137" : key === "blue" ? "blue" : "#FFFFFF", pictogram: picture(`p${key}`), firework: picture(`f${key}`) })),
    cards: FACES.map((face) => ({ suit: partsOf(face).color, rank: partsOf(face).value, card: picture(face.replace("-", "")) })),
  }
}

const load = (locale: Locale) => getClientCatalog({ game: { slug: "hanabi", sanityProjectId: "ho5ap9a6" }, locale, sanity: {} } as unknown as LoaderContext)

const errors = vi.spyOn(console, "error").mockImplementation(() => {})

beforeEach(() => {
  sanity.catalog = project()
  sanity.down = false
  errors.mockClear()
})

afterEach(() => errors.mockClear())

describe("the catalog of the board", () => {
  it("gives the picture of each of the 25 faces by its key in the engine, served as the file is", async () => {
    const { faces } = await load("en")
    expect(Object.keys(faces)).toEqual([...FACES])
    for (const [face, url] of Object.entries(faces)) expect(url, face).toMatch(/^https:\/\/cdn\.sanity\.io\/images\/ho5ap9a6\/production\/[0-9a-z]+-350x1000\.svg$/)
    expect(faces["red-3"]).toContain("red3")
  })

  it("gives the back, the mat, the blue token and the Error tiles of the `game` document", async () => {
    const catalog = await load("en")
    expect(catalog.back).toContain("ba000")
    expect(catalog.mat).toContain("ma000")
    expect(catalog.clueToken).toMatch(/c1000.*\.webp$/)
    expect(catalog.mistakes).toMatch(/e1000.*\.webp$/)
  })

  it("gives each colour of the base game its name, its hex code when it is one, its pictogram and its burst, and leaves out the colours of the expansions", async () => {
    const { suits } = await load("fr")
    expect(Object.keys(suits)).toEqual([...COLORS])
    expect(suits.red).toMatchObject({ name: "red fr", color: "#E40137" })
    // a hex code that is not #RRGGBB is none
    expect(suits.blue.color).toBeNull()
    expect(suits.green.pictogram).toContain("pgreen")
    expect(suits.green.firework).toContain("fgreen")
  })

  it("reads the words in the language asked, else in English, else as a marker of what is missing", async () => {
    const french = await load("fr")
    expect(french.words.yourMove).toBe("yourMove (fr)")
    expect(french.ratings.legendary).toEqual({ label: "legendary fr", line: "legendary line" })
    const german = await load("de")
    expect(german.words.play).toBe("play (en)")
    const holding = project()
    delete (holding.texts as Record<string, unknown>).teammate
    sanity.catalog = holding
    expect((await load("en")).words.teammate).toBe("[missing: teammate]")
    expect(errors).toHaveBeenCalled()
  })

  it("is the catalog of what is missing when Sanity cannot answer, or holds nothing yet: every picture is null and every word a marker", async () => {
    sanity.down = true
    expect(await load("en")).toEqual(MISSING_CATALOG)
    sanity.down = false
    sanity.catalog = { game: null, texts: null, suits: [], cards: [] }
    const empty = await load("en")
    expect(Object.values(empty.faces).every((url) => url === null)).toBe(true)
    expect(empty.back).toBeNull()
    expect(empty.words.start).toBe("[missing: start]")
    expect(empty.suits.red.name).toBe("[missing: suits.red.name]")
  })
})
