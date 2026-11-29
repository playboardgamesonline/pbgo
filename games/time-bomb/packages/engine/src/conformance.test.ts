import { isSharedErrorCode } from "@pbgo/engine-kit"
import { conformanceProblems } from "@pbgo/engine-kit/testing"
import { expect, it } from "vitest"
import { GAME } from "./game"
import { isOver } from "./machine"
import { type State, TIME_BOMB_ERROR_CODES } from "./types"

// The contract of an engine, played the way the server plays it: whole games at every table size, with the checks of every step (docs/engine/04-build-a-game/06-testing.md). The sentences it fails with say which rule of the contract the engine
// breaks. It is run from the engine package until the binding exists, which takes the file over (`engine-board` moves it, it does not copy it).
//
// What a viewer must never see (an opaque id is a number, and a number is looked for as a number): every face-down wire, whoever looks, its owner included, since nobody knows which wire lies where (p. 9);
// every role but the viewer's own, and the role card set aside (p. 8); and the cards the table does not use, which stay in the box. Once the game is over everything in play is turned face up (the reading
// validated for p. 12), and only the box stays out of sight. The codes the engine refuses with must be the shared ones or the ones it lists as its own, and it lists none.
const secretsFor = (state: State, viewer: string | null) => {
  const aside = state.aside === null ? [] : [state.aside]
  const faceDown = state.wires.flat().filter((id): id is number => id !== null)
  const used = new Set<number>([...state.roles, ...aside, ...faceDown, ...state.cuts.map((cut) => cut.wire)])
  const box = [...state.roleIds, ...state.wireIds].filter((id) => !used.has(id))
  if (isOver(state)) return box
  return [...box, ...faceDown, ...state.roles.filter((_, seat) => state.seats[seat] !== viewer), ...aside]
}

it("keeps the contract of an engine", () => {
  const errorCodes = TIME_BOMB_ERROR_CODES.filter((code) => !isSharedErrorCode(code))
  expect(errorCodes).toEqual([])
  expect(conformanceProblems(GAME, { errorCodes, secretsFor })).toEqual([])
}, 120_000)
