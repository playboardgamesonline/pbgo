import { CARDS, CATALOGUE, COLORS, engineTextKeys, GAME, isSharedErrorCode, NUMBERS, ODIN_ERROR_CODES, OPTIONS } from "@odin/engine"
import type { CardNumber as EngineNumber, ColorKey as EngineColor } from "@odin/engine"
import { describe, expect, expectTypeOf, it } from "vitest"
import { COLOR_KEYS, NUMBERS as STUDIO_NUMBERS } from "../../apps/studio/schemaTypes/constants.ts"
import type { CardNumber as StudioNumber, ColorKey as StudioColor } from "../../apps/studio/schemaTypes/constants.ts"
import { ERROR_CODES } from "../../src/lib/site.ts"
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

describe("the seed's words of the engine", () => {
  const items = () => (docsById().get("texts")?.engineTexts ?? []) as { _key: string; key: string }[]

  it("hold the keys the engine asks of the game's Sanity, no more and no fewer", () => {
    const { required, optional } = engineTextKeys(GAME)
    expect(items().map((item) => item.key).sort()).toEqual([...required, ...optional].sort())
  })

  it("are the lines of the score the engine lists, in its order: the hands played and the hands finished first", () => {
    expect(GAME.scoreLines).toEqual(["hands", "ended"])
    expect(items().map((item) => item.key)).toEqual(GAME.scoreLines!.map((line) => `score.${line}`))
  })

  it("name each text once, with a key of its own to merge by", () => {
    expect(new Set(items().map((item) => item._key)).size).toBe(items().length)
    expect(new Set(items().map((item) => item.key)).size).toBe(items().length)
  })

  it("are keyed as the Copy page of the gamemaster keys them, so that a text edited there is not added a second time", () => {
    // Every character outside letters, digits, `_` and `-` becomes `_` (`core/server/settings.ts`): the items are paired by `_key` when the seed merges
    for (const item of items()) expect(item._key, item.key).toBe(item.key.replace(/[^A-Za-z0-9_-]/g, "_"))
  })

  it("leave the engine with no word of its own: no option, and a line of the score is a key", () => {
    expect(Object.keys(OPTIONS)).toEqual([])
    const finished = GAME.view(GAME.debug!.over!(GAME.setup({ players: [{ id: "a", nickname: "A" }, { id: "b", nickname: "B" }], options: {}, seed: 7 })), null)
    for (const line of finished.results!.players.flatMap((player) => player.detail)) expect(line).not.toHaveProperty("label")
  })
})

describe("the seed's messages of the game's own error codes", () => {
  const messages = () => (docsById().get("texts")?.errorMessages ?? []) as { _key: string; code: string }[]

  it("word the codes the binding lists in `ERROR_CODES`, no more and no fewer", () => {
    expect(messages().map((message) => message.code).sort()).toEqual([...ERROR_CODES].sort())
  })

  it("are the codes the engine refuses with that are its own: what it throws, but the shared ones", () => {
    expect([...ERROR_CODES].sort()).toEqual(ODIN_ERROR_CODES.filter((code) => !isSharedErrorCode(code)).sort())
  })

  it("leave the shared codes to the platform, which words them", () => {
    for (const { code } of messages()) expect(isSharedErrorCode(code), code).toBe(false)
  })

  it("are keyed by their code, as the Copy page keys them", () => {
    for (const message of messages()) expect(message._key, message.code).toBe(message.code)
  })
})
