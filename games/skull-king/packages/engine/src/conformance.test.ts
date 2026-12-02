import { conformanceProblems } from "@pbgo/engine-kit/testing"
import { expect, it } from "vitest"
import { GAME } from "./game"
import type { State } from "./types"
import { SKULL_KING_ERROR_CODES } from "./types"
import { isSharedErrorCode } from "@pbgo/engine-kit"

// What a viewer must never see: the ids of the cards in the other hands, of the cards not dealt and of Graybeard's ghost's pile (an opaque id is a number, and a number is looked for as a number). The trick
// going on and the tricks taken were seen face up as they were played; every deal issues new ids, so an id seen in one round is never a secret in the next. A spectator sees no hand.
const secretsFor = (state: State, viewer: string | null) => [...state.seats.flatMap((id, seat) => (id === viewer ? [] : state.hands[seat]!)), ...state.deck, ...state.ghost]

// The codes of the game's own, which the binding will list in `ERROR_CODES`: every other code it refuses with is a shared one
const ERROR_CODES = SKULL_KING_ERROR_CODES.filter((code) => !isSharedErrorCode(code))

// The contract of an engine, played the way the server plays it: whole games at every table size, with the checks of every step (docs/engine/04-build-a-game/06-testing.md). It runs from the engine package
// until the binding exists, which takes the file over (`engine-board` moves it, it does not copy it).
it("keeps the contract of an engine", () => {
  const problems = conformanceProblems(GAME, { errorCodes: ERROR_CODES, secretsFor })
  expect(problems).toEqual([])
}, 120_000)
