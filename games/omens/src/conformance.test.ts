import { conformanceProblems } from "@pbgo/engine-kit/testing"
import { GAME, type State } from "@omens/engine"
import { expect, it } from "vitest"
import { ERROR_CODES } from "./lib/site"

// The hands of the others, and the cards nobody was dealt
const secretsFor = (state: State, viewer: string | null) => [...state.hands.flatMap((hand, seat) => (state.seats[seat] === viewer ? [] : hand)), ...state.rest]

// The contract of an engine, played the way the server plays it: whole games at several table sizes, with the checks of every step. The sentences it fails with say which rule of the contract the engine breaks.
it("keeps the contract of an engine", () => {
  expect(conformanceProblems(GAME, { errorCodes: ERROR_CODES, secretsFor })).toEqual([])
}, 120_000)
