import { CARDS, CATALOGUE, DECK, GAME, NUMBERS, OPTIONS, SKULL_KING_ERROR_CODES, SPECIALS, SPECIAL_KEYS, SUITED_KEYS, SUITS, engineTextKeys, isSharedErrorCode, suitedKey } from "@skull-king/engine"
import type { CardNumber as EngineNumber, SpecialKey as EngineSpecialKey, Suit as EngineSuit } from "@skull-king/engine"
import { describe, expect, expectTypeOf, it } from "vitest"
import { ADVANCED_CARD_KEYS, NUMBERS as STUDIO_NUMBERS, SPECIAL_CARD_KEYS, SPECIAL_COPIES, SUIT_KEYS } from "../../apps/studio/schemaTypes/constants.ts"
import type { CardNumber as StudioNumber, SpecialCardKey as StudioSpecialKey, SuitKey as StudioSuit } from "../../apps/studio/schemaTypes/constants.ts"
import { specialEffectOf } from "../data/special-cards.ts"
import { SUITED_CARD_LIST } from "../data/suited-cards.ts"
import { seedDocs } from "../data/test-fixtures.ts"
import { ERROR_CODES } from "../../src/lib/site.ts"

// The Studio and the seed against the engine, read from the engine itself rather than copied: the four suits, the fourteen numbers, the ten special faces and the copies of each are a contract
// between the three ("append only, never rename", says the engine's catalogue). The advanced cards are the Studio's and the seed's only, until the advanced rules come.
//
// This folder has its own tsconfig. The engine is a dependency that only Vitest reads here: the seed runs directly with Node and never imports it. The engine loads `@pbgo/engine-kit`, whose
// `EngineError` has a parameter property: not the erasable syntax the rest of `content/` keeps for Node.

const docs = () => seedDocs()
const docsOfType = (type: string) => docs().filter((doc) => doc._type === type)

describe("the Studio and the seed against the engine", () => {
  it("list the suits of the engine, in its order", () => {
    expect([...SUIT_KEYS]).toEqual([...SUITS])
    expect(docsOfType("suit").map((doc) => doc.key)).toEqual([...SUITS])
  })

  it("number the suited cards as the engine does, 1 to 14", () => {
    expect([...STUDIO_NUMBERS]).toEqual([...NUMBERS])
  })

  it("seed the 56 suited cards of the engine catalogue, suit by suit and number by number, each once", () => {
    expect(SUITED_CARD_LIST.map(({ suit, number }) => suitedKey(suit, number))).toEqual([...SUITED_KEYS])
    const suited = docsOfType("suitedCard")
    expect(suited.map((doc) => suitedKey(doc.suit as EngineSuit, doc.number as EngineNumber))).toEqual([...SUITED_KEYS])
    for (const key of SUITED_KEYS) expect(CATALOGUE.filter((face) => face === key), key).toHaveLength(1)
  })

  it("list the special faces of the engine, in its order, with their copies", () => {
    expect([...SPECIAL_CARD_KEYS]).toEqual([...SPECIAL_KEYS])
    for (const key of SPECIAL_KEYS) {
      const entry = DECK.find(({ type }) => type === key)
      expect(entry?.copies, key).toBe(SPECIAL_COPIES[key])
    }
    const special = docsOfType("specialCard")
    expect(special.map((doc) => doc.key)).toEqual([...SPECIAL_KEYS])
    for (const doc of special) expect(doc.quantity, String(doc.key)).toBe(DECK.find(({ type }) => type === doc.key)?.copies)
  })

  it("hold the 70 cards of the engine's deck: 56 suited cards and 14 special cards", () => {
    const special = docsOfType("specialCard").reduce((sum, doc) => sum + (doc.quantity as number), 0)
    expect(docsOfType("suitedCard").length + special).toBe(70)
    expect(CATALOGUE).toHaveLength(70)
  })

  it("keep the advanced cards out of the engine, which does not play them yet", () => {
    for (const key of ADVANCED_CARD_KEYS) {
      expect(Object.hasOwn(CARDS, key), key).toBe(false)
      expect(Object.hasOwn(SPECIALS, key), key).toBe(false)
    }
  })

  it("agree at compile time on the suits, the numbers and the special keys: a key added on one side only is a type error here (`pnpm typecheck`)", () => {
    expectTypeOf<StudioSuit>().toEqualTypeOf<EngineSuit>()
    expectTypeOf<StudioNumber>().toEqualTypeOf<EngineNumber>()
    expectTypeOf<StudioSpecialKey>().toEqualTypeOf<EngineSpecialKey>()
  })
})

describe("the options", () => {
  it("are none: the base game has no setting", () => {
    expect(OPTIONS).toEqual({})
  })
})

describe("the seed's words of the engine", () => {
  const items = () => (docs().find((doc) => doc._type === "texts")?.engineTexts ?? []) as { _key: string; key: string }[]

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
  const messages = () => (docs().find((doc) => doc._type === "texts")?.errorMessages ?? []) as { _key: string; code: string }[]

  it("word the codes the binding lists in `ERROR_CODES`, no more and no fewer", () => {
    expect(messages().map((message) => message.code).sort()).toEqual([...ERROR_CODES].sort())
  })

  it("are the codes the engine refuses with that are its own: what it throws, but the shared ones", () => {
    expect([...ERROR_CODES].sort()).toEqual(SKULL_KING_ERROR_CODES.filter((code) => !isSharedErrorCode(code)).sort())
  })

  it("leave the shared codes to the platform, which words them", () => {
    for (const { code } of messages()) expect(isSharedErrorCode(code), code).toBe(false)
  })

  it("are keyed by their code, as the Copy page keys them", () => {
    for (const message of messages()) expect(message._key, message.code).toBe(message.code)
  })
})

describe("the effects of the special cards", () => {
  it("are told by role as the engine reads the roles", () => {
    for (const key of SPECIAL_CARD_KEYS) {
      const sameRole = SPECIAL_CARD_KEYS.filter((other) => SPECIALS[other as EngineSpecialKey] === SPECIALS[key as EngineSpecialKey])
      for (const other of sameRole) expect(specialEffectOf(other), `${key} / ${other}`).toEqual(specialEffectOf(key))
    }
    expect(specialEffectOf("tigress")).not.toEqual(specialEffectOf("escape"))
  })
})
