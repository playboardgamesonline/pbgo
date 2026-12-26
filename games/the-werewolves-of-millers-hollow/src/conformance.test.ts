import { conformanceProblems } from "@pbgo/engine-kit/testing"
import { GAME, type State, knows, knowsSecond, seesAside, seesMiddle } from "@the-werewolves-of-millers-hollow/engine"
import { expect, it } from "vitest"
import { ERROR_CODES } from "./lib/site"

// What a seat must never see: the ids of the cards it may not know (the living others; everything to the dead), the cards of the middle but to the Thief, the Actor's cards but to the Actor, the second cards of Double You
const secretsFor = (state: State, viewer: string | null) => {
  const index = viewer === null ? -1 : state.seats.indexOf(viewer)
  const seat = index < 0 ? null : index
  const hidden = state.seats.flatMap((_, other) => (knows(state, seat, other) ? [] : [state.ids[state.held[other]!]!]))
  const middle = seesMiddle(state, seat) ? [] : state.middle.map((card) => state.ids[card]!)
  const aside = seesAside(state, seat) ? [] : [...state.aside, ...(state.acting === null ? [] : [state.acting])].map((card) => state.ids[card]!)
  // Double You: the second card of each player, but to who may know it
  const duo = state.duo.flatMap((card, other) => (knowsSecond(state, seat, other) ? [] : [state.ids[card]!]))
  return [...hidden, ...middle, ...aside, ...duo]
}

// The contract of an engine, played the way the server plays it: whole games at several table sizes and for each variant of the options, with the checks of every step
it("keeps the contract of an engine", () => {
  const problems = conformanceProblems(GAME, { errorCodes: ERROR_CODES, secretsFor })
  expect(problems).toEqual([])
}, 120_000)
