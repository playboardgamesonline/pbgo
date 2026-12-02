import { GAME, type State } from "@hanabi/engine"
import { conformanceProblems } from "@pbgo/engine-kit/testing"
import { expect, it } from "vitest"
import { ERROR_CODES } from "./lib/site"

// The contract of an engine, played the way the server plays it: whole games at every table size and for each option, with the checks of every step (docs/engine/04-build-a-game/06-testing.md). The sentences it fails with say which rule of
// the contract the engine breaks. It ran from the engine package until the binding came, which took it over (it plays whole games, so two copies would cost twice for nothing). The codes the engine refuses with must be the shared ones or the
// ones this binding lists.
//
// What no viewer may ever see is the draw pile: no view and no line of the log may hold the id of a card that is in it (an opaque id is a number, and a number is looked for as a number). The other secret of the game, the faces of a hand to its
// own holder, is a pairing the suite cannot look for (its ids are the holder's to see): the engine's `view.test.ts` proves it.
const secretsFor = (state: State) => state.deck

it("keeps the contract of an engine", () => {
  expect(conformanceProblems(GAME, { errorCodes: ERROR_CODES, secretsFor })).toEqual([])
}, 120_000)
