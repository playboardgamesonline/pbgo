import { CATALOGUE, COPIES, GAME, NUMBERS, OPTIONS, SPICY, dealOf, engineTextKeys } from "@trio/engine"
import type { CardNumber as EngineNumber } from "@trio/engine"
import { describe, expect, expectTypeOf, it } from "vitest"
import { COPIES as STUDIO_COPIES, NUMBERS as STUDIO_NUMBERS } from "../../apps/studio/schemaTypes/constants.ts"
import type { CardNumber as StudioNumber } from "../../apps/studio/schemaTypes/constants.ts"
import { CARD_LIST, cardId } from "../data/cards.ts"
import { seedDocs } from "../data/test-fixtures.ts"

// The Studio and the seed against the engine, read from the engine itself rather than copied: the twelve numbers, their order and the copies of each are a
// contract between the three ("append only, never renumber", says the engine's catalogue).
//
// This folder has its own tsconfig. The engine is a dev dependency that only Vitest reads here: the seed runs directly with Node and never imports it. The
// engine loads `@pbgo/engine-kit`, whose `EngineError` has a parameter property: not the erasable syntax the rest of `content/` keeps for Node.

const docsById = () => new Map(seedDocs().map((doc) => [doc._id, doc]))

describe("the Studio and the seed against the engine", () => {
  it("list the numbers of the engine in the Studio: every number once, in the order of the engine", () => {
    expect([...STUDIO_NUMBERS]).toEqual([...NUMBERS])
    expect(CARD_LIST.map((card) => card.number)).toEqual([...NUMBERS])
  })

  it("agree at compile time on the numbers: a number added on one side only is a type error here (`pnpm typecheck`)", () => {
    expectTypeOf<StudioNumber>().toEqualTypeOf<EngineNumber>()
  })

  it("seed each number with the copies of the engine's box", () => {
    expect(STUDIO_COPIES).toBe(COPIES)
    const byId = docsById()
    for (const number of NUMBERS) {
      const doc = byId.get(cardId(number))
      expect(doc, String(number)).toBeDefined()
      expect(doc?.quantity, String(number)).toBe(CATALOGUE.filter((card) => card === number).length)
    }
  })

  it("hold the 36 cards of the box, all of them dealt at three to six players", () => {
    const byId = docsById()
    const total = CARD_LIST.reduce((sum, { id }) => sum + (byId.get(id)?.quantity as number), 0)
    expect(total).toBe(CATALOGUE.length)
    for (const players of [3, 4, 5, 6]) expect(players * dealOf(players).hand + dealOf(players).middle).toBe(total)
  })
})

describe("the option of the engine", () => {
  it("is the mode, `spicy`, off by default: the Simple mode unless a table chooses the Spicy one", () => {
    expect(OPTIONS).toEqual({ [SPICY]: { type: "boolean", defaultValue: false } })
  })

  it("asks the game's Sanity for the words of the mode and of a trio won, which a later pass of the content writes", () => {
    expect(engineTextKeys(GAME)).toEqual({ required: ["option.spicy.label", "score.trio"], optional: ["option.spicy.help"] })
  })
})
