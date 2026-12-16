import { conformanceProblems } from "@pbgo/engine-kit/testing"
import { CATALOGUE, GAME, MISSIONS, MISSION_KEYS, type State } from "@pili-pili/engine"
import { expect, it } from "vitest"
import { ERROR_CODES } from "./lib/site"

// The contract of an engine, played the way the server plays it: whole games at every table size and with each set of missions, with the checks of every step (docs/engine/04-build-a-game/07-testing.md).
// The sentences it fails with say which rule of the contract the engine breaks.
//
// What a viewer must never see, written again from the rules spec ("Who sees what"): the ids of the cards set aside, and of the other hands but where a mission shows them (Forehead while the bets are made, to
// the players; Cards face up once they are in, to everybody); and the faces of their own hand while a mission hides it (Forehead while the bets are made, Three seconds once the look is over and until the bets
// are in, Blind once the look is over). A card played is public, and every deal issues new ids.
const secretsFor = (state: State, viewer: string | null): (string | number)[] => {
  const seat = viewer === null ? -1 : state.seats.indexOf(viewer)
  const kind = state.mission === null ? null : MISSIONS[MISSION_KEYS[state.mission]!].kind
  const betting = state.stage === "bet"
  const othersShown = (kind === "face-up" && !betting) || (kind === "forehead" && betting && seat >= 0)
  const ownHidden = (kind === "forehead" && betting) || (kind === "three-seconds" && betting && !state.look) || (kind === "blind" && !state.look)
  const others = othersShown ? [] : state.hands.flatMap((hand, other) => (other === seat ? [] : hand))
  const own = seat >= 0 && ownHidden ? state.hands[seat]!.map((id) => CATALOGUE[state.ids.indexOf(id)]!) : []
  return [...state.deck, ...others, ...own]
}

it("keeps the contract of an engine", () => {
  expect(conformanceProblems(GAME, { errorCodes: ERROR_CODES, secretsFor })).toEqual([])
}, 240_000)
