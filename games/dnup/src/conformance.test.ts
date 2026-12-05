import { conformanceProblems } from "@pbgo/engine-kit/testing"
import { GAME, type State } from "@dnup/engine"
import { expect, it } from "vitest"
import { ERROR_CODES } from "./lib/site"

// What a seat must never see of the others: the ids of the cards in their hands (an opaque id is a number, and a number is looked for as a number). The sets on the table are public, and so is the discard pile's size; a card that goes from the
// table into a hand holds a new id, so an id seen on the table is never a secret afterwards. A spectator sees no hand.
const secretsFor = (state: State, viewer: string | null) => state.seats.flatMap((id, seat) => (id === viewer ? [] : state.hands[seat]!))

// The contract of an engine, played the way the server plays it: whole games at every table size, with the checks of every step (docs/engine/04-build-a-game/07-testing.md). The sentences it fails with say which rule of the contract the engine
// breaks. One copy, here: it plays whole games, so a second one in the engine package would cost twice for nothing. The codes the engine refuses with must be the shared ones or the ones this binding lists.
it("keeps the contract of an engine", () => {
  const problems = conformanceProblems(GAME, { errorCodes: ERROR_CODES, secretsFor })
  expect(problems).toEqual([])
}, 120_000)
