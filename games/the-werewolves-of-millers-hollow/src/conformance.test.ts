import { conformanceProblems } from "@pbgo/engine-kit/testing"
import { GAME, type State, knows, seesMiddle } from "@the-werewolves-of-millers-hollow/engine"
import { expect, it } from "vitest"
import { ERROR_CODES } from "./lib/site"

// What a seat must never see: the ids of the cards it may not know (the living others, but the Werewolves to one another; everything to the dead), and the cards of the middle but to the Thief
const secretsFor = (state: State, viewer: string | null) => {
  const index = viewer === null ? -1 : state.seats.indexOf(viewer)
  const seat = index < 0 ? null : index
  const hidden = state.seats.flatMap((_, other) => (knows(state, seat, other) ? [] : [state.ids[state.held[other]!]!]))
  return seesMiddle(state, seat) ? hidden : [...hidden, ...state.middle.map((card) => state.ids[card]!)]
}

// The contract of an engine, played the way the server plays it: whole games at several table sizes and for each variant of the options, with the checks of every step
it("keeps the contract of an engine", () => {
  const problems = conformanceProblems(GAME, { errorCodes: ERROR_CODES, secretsFor })
  expect(problems).toEqual([])
}, 120_000)
