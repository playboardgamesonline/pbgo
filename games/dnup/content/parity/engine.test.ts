import { CARDS, CATALOGUE, DECK, DNUP_ERROR_CODES, GAME, OPTIONS, cardsInPlay, engineTextKeys, isSharedErrorCode } from "@dnup/engine"
import type { CardKey as EngineKey } from "@dnup/engine"
import { describe, expect, expectTypeOf, it } from "vitest"
import { CARD_KEYS, faceOf } from "../../apps/studio/schemaTypes/constants.ts"
import type { CardKey as StudioKey } from "../../apps/studio/schemaTypes/constants.ts"
import { ERROR_CODES } from "../../src/lib/site.ts"
import { CARD_LIST } from "../data/cards.ts"
import { seedDocs } from "../data/test-fixtures.ts"

// The Studio and the seed against the engine, read from the engine itself rather than copied: the 36 faces, their keys, their order, their two values, their
// setup symbols and their copies are a contract between the three ("append only, never rename", says the engine's catalogue).
//
// This folder has its own tsconfig. The engine is a dependency that only Vitest reads here: the seed runs directly with Node and never imports it. The
// engine loads `@pbgo/engine-kit`, whose `EngineError` has a parameter property: not the erasable syntax the rest of `content/` keeps for Node.

const engineKeys = Object.keys(CARDS)
const docsById = () => new Map(seedDocs().map((doc) => [doc._id, doc]))

describe("the Studio and the seed against the engine", () => {
  it("list the faces of the engine catalogue in the Studio: every key once, in the order of the engine", () => {
    expect([...CARD_KEYS]).toEqual(engineKeys)
  })

  it("agree at compile time on the keys: a key added on one side only is a type error here (`pnpm typecheck`)", () => {
    expectTypeOf<StudioKey>().toEqualTypeOf<EngineKey>()
  })

  it("read each key as the engine does: its two values as the sheet draws them, its setup symbol and its star", () => {
    for (const key of CARD_KEYS) expect(faceOf(key), key).toEqual(CARDS[key])
  })

  it("seed the faces of the engine catalogue: every key once, in the order of the engine", () => {
    expect(CARD_LIST.map((card) => card.key)).toEqual(engineKeys)
    expect(seedDocs().filter((doc) => doc._type === "card")).toHaveLength(engineKeys.length)
  })

  it("give each face the copies of the engine deck", () => {
    expect(DECK.map(({ type }) => type)).toEqual(engineKeys)
    const byId = docsById()
    for (const { key, id } of CARD_LIST) {
      const entry = DECK.find(({ type }) => type === key)
      expect(entry, `the engine deck has no ${key}`).toBeDefined()
      expect(byId.get(id)?.quantity, key).toBe(entry?.copies)
    }
  })

  it("hold the 40 cards of the box, and the 26, 30, 36 and 40 of two to five players", () => {
    const byId = docsById()
    const total = CARD_LIST.reduce((sum, { id }) => sum + (byId.get(id)?.quantity as number), 0)
    expect(total).toBe(40)
    expect(total).toBe(CATALOGUE.length)
    expect([2, 3, 4, 5].map((players) => cardsInPlay(players).length)).toEqual([26, 30, 36, 40])
  })
})

describe("the options", () => {
  it("are none: what wins is the rules' and no setting moves it", () => {
    expect(OPTIONS).toEqual({})
  })
})

describe("the seed's words of the engine", () => {
  const items = () => (docsById().get("texts")?.engineTexts ?? []) as { _key: string; key: string }[]

  it("hold the keys the engine asks of the game's Sanity, no more and no fewer, in the order of its score lines", () => {
    const { required, optional } = engineTextKeys(GAME)
    expect(items().map((item) => item.key)).toEqual([...required, ...optional])
  })

  it("are keyed as the Copy page of the gamemaster keys them, so that a text edited there is not added a second time", () => {
    // Every character outside letters, digits, `_` and `-` becomes `_` (`core/server/settings.ts`): the items are paired by `_key` when the seed merges
    for (const item of items()) expect(item._key, item.key).toBe(item.key.replace(/[^A-Za-z0-9_-]/g, "_"))
    expect(new Set(items().map((item) => item._key)).size).toBe(items().length)
  })
})

describe("the seed's messages of the game's own error codes", () => {
  const messages = () => (docsById().get("texts")?.errorMessages ?? []) as { _key: string; code: string }[]

  it("word the codes the binding lists in `ERROR_CODES`, no more and no fewer", () => {
    expect(messages().map((message) => message.code).sort()).toEqual([...ERROR_CODES].sort())
  })

  it("leave the shared codes to the platform, which words them, and word every own code the engine refuses with", () => {
    for (const { code } of messages()) expect(isSharedErrorCode(code), code).toBe(false)
    expect([...ERROR_CODES].sort()).toEqual(DNUP_ERROR_CODES.filter((code) => !isSharedErrorCode(code)).sort())
  })

  it("are keyed by their code, as the Copy page keys them", () => {
    for (const message of messages()) expect(message._key, message.code).toBe(message.code)
  })
})
