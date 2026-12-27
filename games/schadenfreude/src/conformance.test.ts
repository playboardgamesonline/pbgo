import { conformanceProblems } from "@pbgo/engine-kit/testing"
import { GAME, type State } from "@schadenfreude/engine"
import { expect, it } from "vitest"
import { ERROR_CODES } from "./lib/site"

// What a seat must never see of the others: the cards in their hands. A card is in one place at a time, so none of them is on the table
const secretsFor = (state: State, viewer: string | null) => state.seats.flatMap((id, seat) => (id === viewer ? [] : state.hands[seat]!))

// The contract of an engine, played the way the server plays it: whole games at several table sizes and for each variant of the options, with the checks of every step. A game made from the template keeps
// this test and keeps it green; the sentences it fails with say which rule of the contract the engine breaks.
it("keeps the contract of an engine", () => {
  const problems = conformanceProblems(GAME, { errorCodes: ERROR_CODES, secretsFor })
  expect(problems).toEqual([])
}, 120_000)
