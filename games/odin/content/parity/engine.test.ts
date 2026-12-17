import { CARDS, CATALOGUE, COLORS, engineTextKeys, EXPANSIONS, GAME, isSharedErrorCode, NUMBER_CARDS, NUMBERS, ODIN_ERROR_CODES, OPTIONS, SPECIALS } from "@odin/engine"
import type { CardNumber as EngineNumber, ColorKey as EngineColor } from "@odin/engine"
import { describe, expect, expectTypeOf, it } from "vitest"
import { COLOR_KEYS, NUMBERS as STUDIO_NUMBERS, SPECIAL_KEYS } from "../../apps/studio/schemaTypes/constants.ts"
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
    expect(CARD_LIST.map((card) => card.id)).toEqual([...NUMBER_CARDS])
    expect(seedDocs().filter((doc) => doc._type === "card").map((doc) => doc._id)).toEqual([...NUMBER_CARDS])
    expect(seedDocs().filter((doc) => doc._type === "specialCard").map((doc) => doc._id)).toEqual([...SPECIALS])
    expect([...SPECIAL_KEYS]).toEqual([...SPECIALS])
    expect(seedDocs().filter((doc) => doc._type === "card" || doc._type === "specialCard").map((doc) => doc._id)).toEqual([...CATALOGUE])
  })

  it("give each card the colour and the number the engine gives it", () => {
    const byId = docsById()
    for (const key of NUMBER_CARDS) {
      const doc = byId.get(key)
      expect({ color: doc?.color, number: doc?.number }, key).toEqual(CARDS[key])
    }
  })

  it("hold the 54 cards of the box, one of each number in each colour (rulebook, p. 1)", () => {
    expect(NUMBER_CARDS).toHaveLength(54)
    expect(CARD_LIST).toHaveLength(54)
  })
})

describe("the options", () => {
  it("are the two expansions, keyed by their slugs in the platform's catalog, each bringing its card of the Studio", () => {
    expect(Object.keys(OPTIONS)).toEqual(Object.keys(EXPANSIONS))
    expect(Object.values(EXPANSIONS)).toEqual([...SPECIAL_KEYS])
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
    expect(items().map((item) => item.key).filter((key) => key.startsWith("score."))).toEqual(GAME.scoreLines!.map((line) => `score.${line}`))
  })

  it("name each text once, with a key of its own to merge by", () => {
    expect(new Set(items().map((item) => item._key)).size).toBe(items().length)
    expect(new Set(items().map((item) => item.key)).size).toBe(items().length)
  })

  it("are keyed as the Copy page of the gamemaster keys them, so that a text edited there is not added a second time", () => {
    // Every character outside letters, digits, `_` and `-` becomes `_` (`core/server/settings.ts`): the items are paired by `_key` when the seed merges
    for (const item of items()) expect(item._key, item.key).toBe(item.key.replace(/[^A-Za-z0-9_-]/g, "_"))
  })

  it("leave the engine with no word of its own: an option and a line of the score are keys", () => {
    for (const def of Object.values(OPTIONS)) expect(def).not.toHaveProperty("label")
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
