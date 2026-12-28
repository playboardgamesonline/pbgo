import { CATALOGUE } from "@schadenfreude/engine"
import { expect, it } from "vitest"
import { CARD_LIST } from "../data/cards.ts"

it("has the cards of the engine, each once", () => {
  expect(CARD_LIST.map((card) => card.engine).sort()).toEqual(CATALOGUE.map((card) => card.id).sort())
})
