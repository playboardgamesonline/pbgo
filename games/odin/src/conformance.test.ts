import { GAME, type State } from "@odin/engine"
import { conformanceProblems } from "@pbgo/engine-kit/testing"
import { expect, it } from "vitest"
import { ERROR_CODES } from "./lib/site"

// The contract of an engine, played the way the server plays it: whole games at every table size, with the checks of every step (docs/engine/04-build-a-game/07-testing.md). The sentences it fails with say which rule of the contract the engine
// breaks. It ran from the engine package until the binding came, which took it over (it plays whole games, so two copies would cost twice for nothing).
//
// What a viewer must never see: the cards set aside at the deal (nobody sees them) and the hands of the other players (an opaque id is a number, and a number is looked for as a number). The end of a deal shows no hand, so the hands stay
// hidden between two deals too. The set in the middle and the discard are not secrets: every card of the discard lay face up in the middle first. The codes the engine refuses with must be the shared ones or the ones this binding lists.
const secretsFor = (state: State, viewer: string | null) => [...state.aside, ...state.seats.flatMap((id, seat) => (id === viewer ? [] : state.hands[seat]!))]

it("keeps the contract of an engine", () => {
  expect(conformanceProblems(GAME, { errorCodes: ERROR_CODES, secretsFor })).toEqual([])
}, 120_000)
