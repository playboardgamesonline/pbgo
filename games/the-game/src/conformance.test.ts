import { conformanceProblems } from "@pbgo/engine-kit/testing"
import { GAME, type State } from "@the-game/engine"
import { expect, it } from "vitest"
import { ERROR_CODES } from "./lib/site"

// The hands of the others and the draw pile
const secretsFor = (state: State, viewer: string | null) => [...state.players.flatMap(({ id, hand }) => (id === viewer ? [] : hand)), ...state.deck]

// The contract of an engine, played the way the server plays it: whole games at several table sizes, with the checks of every step. The sentences it fails with say which rule of the contract the engine breaks.
it("keeps the contract of an engine", () => {
  const problems = conformanceProblems(GAME, { errorCodes: ERROR_CODES, secretsFor })
  expect(problems).toEqual([])
}, 120_000)
