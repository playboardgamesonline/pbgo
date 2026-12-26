import { engineTextKeys, FULL_DECK, GAME, SUITS } from "@belote/engine"
import { describe, expect, it } from "vitest"
import { SUIT_KEYS } from "../../apps/studio/schemaTypes/constants.ts"
import { CARD_LIST } from "../data/cards.ts"
import { ENGINE_TEXTS, ERROR_MESSAGES } from "../data/texts.ts"
import { ERROR_CODES } from "../../src/lib/site.ts"

// The Studio and the seed against the engine, read from the engine itself: the suits, the 32 cards and the words it names by key. This folder has its own tsconfig: the engine is a dependency only Vitest reads here.
describe("the Studio and the seed against the engine", () => {
  it("list the suits of the engine, in its order", () => {
    expect([...SUIT_KEYS]).toEqual([...SUITS])
  })

  it("seed the 32 cards of the engine's deck, `card-` before the engine's id", () => {
    expect(CARD_LIST.map((card) => card.id)).toEqual(FULL_DECK.map((card) => `card-${card.id}`))
  })

  it("write every word the engine names by key", () => {
    const { required, optional } = engineTextKeys(GAME)
    expect(ENGINE_TEXTS.map((text) => text.key).sort()).toEqual([...required, ...optional].sort())
  })

  it("word every error code of the binding", () => {
    expect(ERROR_MESSAGES.map((message) => message.code)).toEqual(ERROR_CODES)
  })
})
