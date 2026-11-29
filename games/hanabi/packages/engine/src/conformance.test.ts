import { isSharedErrorCode } from "@pbgo/engine-kit"
import { conformanceProblems } from "@pbgo/engine-kit/testing"
import { expect, it } from "vitest"
import { GAME } from "./game"
import { HANABI_ERROR_CODES, type State } from "./types"

// The contract of an engine, played the way the server plays it: whole games at every table size and for each option, with the checks of every step
// (docs/engine/04-build-a-game/06-testing.md). It runs here until the binding exists, which takes it over (`engine-board` moves this file to `src/`). The codes
// the engine refuses with must be the shared ones or the game's own, which the binding will list in `ERROR_CODES`.
//
// What no viewer may ever see is the draw pile: no view and no line of the log may hold the id of a card that is in it (an opaque id is a number, and a number
// is looked for as a number). The other secret of the game, the faces of a hand to its own holder, is a pairing the suite cannot look for (its ids are the
// holder's to see): `view.test.ts` proves it.
const secretsFor = (state: State) => state.deck

it("keeps the contract of an engine", () => {
  const errorCodes = HANABI_ERROR_CODES.filter((code) => !isSharedErrorCode(code))
  expect(conformanceProblems(GAME, { errorCodes, secretsFor })).toEqual([])
}, 120_000)
