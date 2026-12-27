import { engineTextKeys, GAME } from "@skull/engine"
import { expect, it } from "vitest"
import { ERROR_CODES } from "../../src/lib/site.ts"
import { SETS } from "../../src/lib/sets.ts"

it("asks the game's Sanity for no word of the engine and no message of a code, so the seed writes none", () => {
  const { required, optional } = engineTextKeys(GAME)
  expect([...required, ...optional]).toEqual([])
  expect(ERROR_CODES).toEqual([])
})

it("has a set of discs for every seat of the largest table", () => {
  expect(SETS).toHaveLength(GAME.maxPlayers)
})
