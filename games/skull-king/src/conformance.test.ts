import { GAME, type State } from "@skull-king/engine"
import { conformanceProblems } from "@pbgo/engine-kit/testing"
import { expect, it } from "vitest"
import { ERROR_CODES } from "./lib/site"

// The contract of an engine, played the way the server plays it: whole games at every table size, with the checks of every step (docs/engine/04-build-a-game/06-testing.md). The sentences it fails with say which rule of the contract the engine
// breaks. It ran from the engine package until the binding came, which took it over (it plays whole games, so two copies would cost twice for nothing).
//
// What a viewer must never see: the ids of the cards in the other hands, of the cards not dealt and of Graybeard's ghost's pile (an opaque id is a number, and a number is looked for as a number). The trick going on and the tricks taken were seen face
// up as they were played; every deal issues new ids, so an id seen in one round is never a secret in the next. A spectator sees no hand. The codes the engine refuses with must be the shared ones or the ones this binding lists.
const secretsFor = (state: State, viewer: string | null) => [...state.seats.flatMap((id, seat) => (id === viewer ? [] : state.hands[seat]!)), ...state.deck, ...state.ghost]

it("keeps the contract of an engine", () => {
  expect(conformanceProblems(GAME, { errorCodes: ERROR_CODES, secretsFor })).toEqual([])
}, 120_000)
