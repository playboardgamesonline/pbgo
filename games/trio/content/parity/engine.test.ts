import { CATALOGUE, COPIES, GAME, NUMBERS, OPTIONS, SCORE_LINES, SPICY, TRIO_ERROR_CODES, dealOf, engineTextKeys, isSharedErrorCode } from "@trio/engine"
import type { CardNumber as EngineNumber } from "@trio/engine"
import { describe, expect, expectTypeOf, it } from "vitest"
import { COPIES as STUDIO_COPIES, NUMBERS as STUDIO_NUMBERS } from "../../apps/studio/schemaTypes/constants.ts"
import type { CardNumber as StudioNumber } from "../../apps/studio/schemaTypes/constants.ts"
import { CARD_LIST, cardId } from "../data/cards.ts"
import { seedDocs } from "../data/test-fixtures.ts"
import { ERROR_CODES } from "../../src/lib/site.ts"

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

  it("asks the game's Sanity for the words of the mode and of a trio won", () => {
    expect(engineTextKeys(GAME)).toEqual({ required: ["option.spicy.label", "score.trio"], optional: ["option.spicy.help"] })
  })

  it("leaves the engine with no word of its own: an option says none, and a line of the score is a key", () => {
    for (const definition of Object.values(OPTIONS)) {
      expect(definition).not.toHaveProperty("label")
      expect(definition).not.toHaveProperty("help")
    }
    expect(SCORE_LINES).toEqual(["trio"])
  })
})

describe("the seed's words of the engine", () => {
  const items = () => (docsById().get("texts")?.engineTexts ?? []) as { _key: string; key: string }[]
  const keysInSeed = () => items().map((item) => item.key)

  it("hold the keys the engine asks of the game's Sanity, no more and no fewer", () => {
    const { required, optional } = engineTextKeys(GAME)
    expect([...keysInSeed()].sort()).toEqual([...required, ...optional].sort())
  })

  it("are the label and the help of the mode, then the line of the score of a trio", () => {
    expect(keysInSeed()).toEqual([`option.${SPICY}.label`, `option.${SPICY}.help`, ...SCORE_LINES.map((line) => `score.${line}`)])
  })

  it("name each text once, keyed as the Copy page of the gamemaster keys them, so that a text edited there is not added a second time", () => {
    // Every character outside letters, digits, `_` and `-` becomes `_` (`core/server/settings.ts`): the items are paired by `_key` when the seed merges
    expect(new Set(items().map((item) => item._key)).size).toBe(items().length)
    for (const item of items()) expect(item._key, item.key).toBe(item.key.replace(/[^A-Za-z0-9_-]/g, "_"))
  })
})

describe("the seed's messages of the game's own error codes", () => {
  const messages = () => (docsById().get("texts")?.errorMessages ?? []) as { _key: string; code: string }[]

  it("word the codes the binding lists in `ERROR_CODES`, no more and no fewer: the places and the hands a card cannot be revealed from", () => {
    expect(ERROR_CODES).toEqual(["EMPTY_PLACE", "FACE_UP", "EMPTY_HAND"])
    expect(messages().map((message) => message.code).sort()).toEqual([...ERROR_CODES].sort())
  })

  it("are the codes the engine refuses with that are its own: what it throws, but the shared ones", () => {
    expect([...ERROR_CODES].sort()).toEqual(TRIO_ERROR_CODES.filter((code) => !isSharedErrorCode(code)).sort())
  })

  it("leave the shared codes to the platform, which words them", () => {
    for (const { code } of messages()) expect(isSharedErrorCode(code), code).toBe(false)
  })

  it("are keyed by their code, as the Copy page keys them", () => {
    for (const message of messages()) expect(message._key, message.code).toBe(message.code)
  })
})
