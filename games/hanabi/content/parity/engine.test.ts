import { AVALANCHE, AVALANCHE_RATINGS, BASE_COLORS, BLACK_POWDER, BONUS_TILES, CATALOGUE, CLUE_NOTES, COLORS, engineTextKeys, FACES, FLAMBOYANTS, GAME, isSharedErrorCode, OPTIONS, RATINGS, VALUES, copiesOf, partsOf } from "@hanabi/engine"
import type { Color as EngineColor, RatingKey as EngineRatingKey } from "@hanabi/engine"
import { describe, expect, expectTypeOf, it } from "vitest"
import { RANKS, RATINGS as STUDIO_RATINGS, SUIT_EXTENSION, SUIT_KEYS } from "../../apps/studio/schemaTypes/constants.ts"
import type { RatingKey as StudioRatingKey, SuitKey } from "../../apps/studio/schemaTypes/constants.ts"
import { ERROR_CODES } from "../../src/lib/site.ts"
import { cardId } from "../data/cards.ts"
import { seedDocs } from "../data/test-fixtures.ts"

// The Studio and the seed against the engine, read from the engine itself rather than copied: the seven colours (the five of the base game, then the two of the
// expansions of Grands Feux), their keys and their order, the values, the copies of each card, the six bonus tiles and the points of the ratings are a contract
// between the three ("append only, never rename", says the engine's catalogue).
//
// This folder has its own tsconfig. The engine is a dev dependency that only Vitest reads: the seed runs directly with Node and never imports it. The engine
// loads `@pbgo/engine-kit`, whose `EngineError` has a parameter property: not the erasable syntax the rest of `content/` keeps for Node.

const BASE = SUIT_KEYS.filter((key) => SUIT_EXTENSION[key] === "base")
const docsById = () => new Map(seedDocs().map((doc) => [doc._id, doc]))

describe("the Studio and the seed against the engine", () => {
  it("list the colours of the engine as the Studio does: every key once, in the order of the engine, the base game first", () => {
    expect([...SUIT_KEYS]).toEqual([...COLORS])
    expect([...BASE]).toEqual([...BASE_COLORS])
  })

  it("number the bonus tiles of 5 Flamboyants in the order of the engine", () => {
    const tiles = seedDocs().filter((doc) => doc._type === "bonusTile").sort((a, b) => (a.number as number) - (b.number as number))
    expect(tiles.map((doc) => doc.key)).toEqual([...BONUS_TILES])
  })

  it("agree at compile time on the keys: a colour or a rating added on one side only is a type error here (`pnpm typecheck`)", () => {
    expectTypeOf<EngineColor>().toExtend<SuitKey>()
    expectTypeOf<EngineRatingKey>().toExtend<StudioRatingKey>()
  })

  it("give each colour the values of the engine", () => {
    expect([...RANKS]).toEqual([...VALUES])
  })

  it("seed one face of each colour and value with the copies of the engine's box", () => {
    const byId = docsById()
    for (const face of FACES) {
      const { color, value } = partsOf(face)
      const doc = byId.get(cardId(color, value))
      expect(doc, face).toBeDefined()
      expect([doc?.suit, doc?.rank, doc?.quantity], face).toEqual([color, value, copiesOf(value, color)])
      if (SUIT_EXTENSION[color] === "base") expect(CATALOGUE.filter((card) => card === face), face).toHaveLength(doc?.quantity as number)
    }
  })

  it("hold the 50 cards of the base game", () => {
    const base = seedDocs().filter((doc) => doc._type === "card" && (BASE as readonly string[]).includes(doc.suit as string))
    expect(base.reduce((sum, doc) => sum + (doc.quantity as number), 0)).toBe(50)
    expect(CATALOGUE).toHaveLength(50)
  })

  it("rate a score with the six ratings of the base game, on the same points", () => {
    const studio = STUDIO_RATINGS.filter((rating) => rating.extension === undefined).map(({ value, from, to }) => ({ key: value, from, to }))
    expect(studio).toEqual(RATINGS.map(({ key, from, to }) => ({ key, from, to })))
  })

  it("rate a score of Avalanche of Colors with the Divine rating of the Studio, on the same points", () => {
    const divine = STUDIO_RATINGS.find((rating) => rating.value === "divine")
    const engine = AVALANCHE_RATINGS.find((rating) => rating.key === "divine")
    expect([divine?.from, divine?.to]).toEqual([engine?.from, engine?.to])
  })
})

describe("the options", () => {
  it("are one aid, the notes of the cards in view, on by default, and the three expansions of Grands Feux, off, under the slugs of their entries in the platform's catalog", () => {
    expect(OPTIONS).toEqual({
      [CLUE_NOTES]: { type: "boolean", defaultValue: true },
      [AVALANCHE]: { type: "boolean", group: "extension", defaultValue: false },
      [BLACK_POWDER]: { type: "boolean", group: "extension", defaultValue: false },
      [FLAMBOYANTS]: { type: "boolean", group: "extension", defaultValue: false },
    })
    expect([CLUE_NOTES, AVALANCHE, BLACK_POWDER, FLAMBOYANTS]).toEqual(["clue-notes", "hanabi-avalanche-of-colors", "hanabi-black-powder", "hanabi-5-flamboyants"])
  })
})

describe("the seed's words of the engine", () => {
  const items = () => (docsById().get("texts")?.engineTexts ?? []) as { _key: string; key: string }[]
  const keysInSeed = () => items().map((item) => item.key)

  it("hold the keys the engine asks of the game's Sanity, no more and no fewer", () => {
    const { required, optional } = engineTextKeys(GAME)
    expect([...keysInSeed()].sort()).toEqual([...required, ...optional].sort())
  })

  it("are the label and the help of each option, then the lines of the score the engine lists, one for each firework, in its order", () => {
    expect(GAME.scoreLines).toEqual([...COLORS])
    const options = [CLUE_NOTES, AVALANCHE, BLACK_POWDER, FLAMBOYANTS].flatMap((key) => [`option.${key}.label`, `option.${key}.help`])
    expect(keysInSeed()).toEqual([...options, ...COLORS.map((color) => `score.${color}`)])
  })

  it("name each text once, keyed as the Copy page of the gamemaster keys them, so that a text edited there is not added a second time", () => {
    // Every character outside letters, digits, `_` and `-` becomes `_` (`core/server/settings.ts`): the items are paired by `_key` when the seed merges
    expect(new Set(items().map((item) => item._key)).size).toBe(items().length)
    for (const item of items()) expect(item._key, item.key).toBe(item.key.replace(/[^A-Za-z0-9_-]/g, "_"))
  })

  it("leave the engine with no word of its own: an option says none, and a line of the score is a key", () => {
    for (const definition of Object.values(OPTIONS)) {
      expect(definition).not.toHaveProperty("label")
      expect(definition).not.toHaveProperty("help")
    }
  })
})

describe("the seed's messages of the game's own error codes", () => {
  const messages = () => (docsById().get("texts")?.errorMessages ?? []) as { _key: string; code: string }[]

  it("word the codes the binding lists in `ERROR_CODES`, no more and no fewer: the two ends of the box lid", () => {
    expect(ERROR_CODES).toEqual(["NO_CLUE_TOKEN", "CLUE_TOKENS_FULL"])
    expect(messages().map((message) => message.code).sort()).toEqual([...ERROR_CODES].sort())
  })

  it("leave the shared codes to the platform, which words them", () => {
    for (const { code } of messages()) expect(isSharedErrorCode(code), code).toBe(false)
  })

  it("are keyed by their code, as the Copy page keys them", () => {
    for (const message of messages()) expect(message._key, message.code).toBe(message.code)
  })
})
