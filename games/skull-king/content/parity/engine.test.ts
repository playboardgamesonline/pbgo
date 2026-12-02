import { CARDS, CATALOGUE, DECK, NUMBERS, OPTIONS, SPECIALS, SPECIAL_KEYS, SUITED_KEYS, SUITS, suitedKey } from "@skull-king/engine"
import type { CardNumber as EngineNumber, SpecialKey as EngineSpecialKey, Suit as EngineSuit } from "@skull-king/engine"
import { describe, expect, expectTypeOf, it } from "vitest"
import { ADVANCED_CARD_KEYS, NUMBERS as STUDIO_NUMBERS, SPECIAL_CARD_KEYS, SPECIAL_COPIES, SUIT_KEYS } from "../../apps/studio/schemaTypes/constants.ts"
import type { CardNumber as StudioNumber, SpecialCardKey as StudioSpecialKey, SuitKey as StudioSuit } from "../../apps/studio/schemaTypes/constants.ts"
import { SUITED_CARD_LIST } from "../data/suited-cards.ts"
import { seedDocs } from "../data/test-fixtures.ts"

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
