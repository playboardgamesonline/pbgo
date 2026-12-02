import { GAME, type State } from "@trio/engine"
import { conformanceProblems } from "@pbgo/engine-kit/testing"
import { expect, it } from "vitest"
import { ERROR_CODES } from "./lib/site"

// The contract of an engine, played the way the server plays it: whole games at every table size and for each option, with the checks of every step
// (docs/engine/04-build-a-game/06-testing.md). The sentences it fails with say which rule of the contract the engine breaks. It ran from the engine package until
// the binding came, which took it over (it plays whole games, so two copies would cost twice for nothing). The codes the engine refuses with must be the shared
// ones or the ones this binding lists.
//
// What a viewer must never see: every face-down card of the middle and the hands of the other players (every hand for anybody outside the table), as ids (an
// opaque id is a number, and a number is looked for as a number). The cards on show are public, those of a turn that failed included, until the next reveal puts
// them back; once the game is over everything is face up (reading 9). The other secret, the number of a face-down card of the middle, is keyed by its place,
// which is public: the engine's `view.test.ts` proves by hand that no face-down card carries a number.
const secretsFor = (state: State, viewer: string | null) => {
  if (GAME.isOver(state)) return []
  const middle = state.middle.filter((id): id is number => id !== null)
  const hands = state.seats.flatMap((id, seat) => (id === viewer ? [] : state.hands[seat]!))
  return [...middle, ...hands]
}

it("keeps the contract of an engine", () => {
  expect(conformanceProblems(GAME, { errorCodes: ERROR_CODES, secretsFor })).toEqual([])
}, 180_000)
