import { CARDS, CATALOGUE, COLORS, NUMBERS, OPTIONS } from "@odin/engine"
import type { CardNumber as EngineNumber, ColorKey as EngineColor } from "@odin/engine"
import { describe, expect, expectTypeOf, it } from "vitest"
import { COLOR_KEYS, NUMBERS as STUDIO_NUMBERS } from "../../apps/studio/schemaTypes/constants.ts"
import type { CardNumber as StudioNumber, ColorKey as StudioColor } from "../../apps/studio/schemaTypes/constants.ts"
import { CARD_LIST } from "../data/cards.ts"
import { seedDocs } from "../data/test-fixtures.ts"

// The Studio and the seed against the engine, read from the engine itself rather than copied: the six colours, the nine numbers and the 54 cards, with their keys
// and their order, are a contract between the three ("append only, never rename", says the engine's catalogue).
//
// This folder has its own tsconfig. The engine is a dev dependency that only Vitest reads: the seed runs directly with Node and never imports it. The engine loads
// `@pbgo/engine-kit`, whose `EngineError` has a parameter property: not the erasable syntax the rest of `content/` keeps for Node.

const docsById = () => new Map(seedDocs().map((doc) => [doc._id, doc]))

describe("the Studio and the seed against the engine", () => {
  it("list the colours of the engine in the Studio: every key once, in the order of the engine", () => {
    expect([...COLOR_KEYS]).toEqual([...COLORS])
  })

  it("offer the numbers of the engine, 1 to 9", () => {
    expect([...STUDIO_NUMBERS]).toEqual([...NUMBERS])
  })

  it("agree at compile time on the colours and the numbers: a key added on one side only is a type error here (`pnpm typecheck`)", () => {
    expectTypeOf<StudioColor>().toEqualTypeOf<EngineColor>()
    expectTypeOf<StudioNumber>().toEqualTypeOf<EngineNumber>()
  })

  it("seed the cards of the engine catalogue: each under the key of the engine as its id, in the order of the engine", () => {
    expect(CARD_LIST.map((card) => card.id)).toEqual([...CATALOGUE])
    expect(seedDocs().filter((doc) => doc._type === "card").map((doc) => doc._id)).toEqual([...CATALOGUE])
  })

  it("give each card the colour and the number the engine gives it", () => {
    const byId = docsById()
    for (const key of CATALOGUE) {
      const doc = byId.get(key)
      expect({ color: doc?.color, number: doc?.number }, key).toEqual(CARDS[key])
    }
  })

  it("hold the 54 cards of the box, one of each number in each colour (rulebook, p. 1)", () => {
    expect(CATALOGUE).toHaveLength(54)
    expect(CARD_LIST).toHaveLength(54)
  })
})

describe("the options", () => {
  it("are none: the 15 points that end a game are the rules', and no setting moves them", () => {
    expect(OPTIONS).toEqual({})
  })
})
