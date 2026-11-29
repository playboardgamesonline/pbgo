import { CATALOGUE, CLUE_NOTES, COLORS, FACES, OPTIONS, RATINGS, VALUES, copiesOf, partsOf } from "@hanabi/engine"
import type { Color as EngineColor, RatingKey as EngineRatingKey } from "@hanabi/engine"
import { describe, expect, expectTypeOf, it } from "vitest"
import { RANKS, RATINGS as STUDIO_RATINGS, SUIT_EXTENSION, SUIT_KEYS } from "../../apps/studio/schemaTypes/constants.ts"
import type { RatingKey as StudioRatingKey, SuitKey } from "../../apps/studio/schemaTypes/constants.ts"
import { cardId } from "../data/cards.ts"
import { seedDocs } from "../data/test-fixtures.ts"

// The Studio and the seed against the engine, read from the engine itself rather than copied: the five colours of the base game, their keys and their order,
// the values, the copies of each card and the points of the ratings are a contract between the three ("append only, never rename", says the engine's catalogue).
// The Studio holds more (the two colours, the bonus tiles and the Divine rating of the expansions of Grands Feux), which the engine does not play: each is
// marked with its box, and only the base game is compared.
//
// This folder has its own tsconfig. The engine is a dev dependency that only Vitest reads: the seed runs directly with Node and never imports it. The engine
// loads `@pbgo/engine-kit`, whose `EngineError` has a parameter property: not the erasable syntax the rest of `content/` keeps for Node.

const BASE = SUIT_KEYS.filter((key) => SUIT_EXTENSION[key] === "base")
const docsById = () => new Map(seedDocs().map((doc) => [doc._id, doc]))

describe("the Studio and the seed against the engine", () => {
  it("list the colours of the engine as the base game of the Studio: every key once, in the order of the engine", () => {
    expect([...BASE]).toEqual([...COLORS])
  })

  it("agree at compile time on the keys: a colour or a rating added on one side only is a type error here (`pnpm typecheck`)", () => {
    expectTypeOf<EngineColor>().toExtend<SuitKey>()
    expectTypeOf<EngineRatingKey>().toExtend<StudioRatingKey>()
  })

  it("give each colour the values of the engine", () => {
    expect([...RANKS]).toEqual([...VALUES])
  })

  it("seed one face of each colour and value of the base game with the copies of the engine's box", () => {
    const byId = docsById()
    for (const face of FACES) {
      const { color, value } = partsOf(face)
      const doc = byId.get(cardId(color, value))
      expect(doc, face).toBeDefined()
      expect([doc?.suit, doc?.rank, doc?.quantity], face).toEqual([color, value, copiesOf(value)])
      expect(CATALOGUE.filter((card) => card === face), face).toHaveLength(doc?.quantity as number)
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
})

describe("the options", () => {
  it("are one aid, the notes of the cards in view, on by default: a helper of the lobby carries it under the same key", () => {
    expect(OPTIONS).toEqual({ [CLUE_NOTES]: { type: "boolean", defaultValue: true } })
    expect(CLUE_NOTES).toBe("clue-notes")
  })
})
