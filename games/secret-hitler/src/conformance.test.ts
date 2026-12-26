import { conformanceProblems } from "@pbgo/engine-kit/testing"
import { GAME, HITLER_KNOWS_FASCISTS_UP_TO, keyOfId, PEEK_COUNT, ROLE_CARDS, type RoleKey, type State } from "@secret-hitler/engine"
import { expect, it } from "vitest"
import { ERROR_CODES } from "./lib/site"

// The contract of an engine, played the way the server plays it: whole games at every table size, with the checks of every step (docs/engine/04-build-a-game/07-testing.md). The sentences it fails with say which rule of the contract the engine
// breaks. It ran from the engine package until the binding came, which took it over (it plays whole games, so two copies would cost twice for nothing).
//
// What a viewer must never see (an opaque id is a number, and a number is looked for as a number), written again from the rules spec (Who sees what): the role cards the table did not deal; every role but
// their own and the ones the night shows them (p. 3), until the game is over; the order of the deck, but the top three to the President using the Policy Peek (p. 5); the Policies in the government's
// hands, to everybody outside it; and the discard, to a spectator, who never held a Policy. The codes the engine refuses with must be the shared ones or the ones this binding lists.

const roleOf = (state: State, seat: number): RoleKey => keyOfId(state.roleIds, ROLE_CARDS, state.roles[seat]!)

/** The seats whose roles the night shows to `seat` (p. 3): a Fascist sees the Fascist team, Hitler sees it at 5 and 6 players, a Liberal sees no one */
function nightOf(state: State, seat: number): number[] {
  const role = roleOf(state, seat)
  if (role === "liberal" || (role === "hitler" && state.seats.length > HITLER_KNOWS_FASCISTS_UP_TO)) return []
  return state.seats.flatMap((_, other) => (other !== seat && roleOf(state, other) !== "liberal" ? [other] : []))
}

function secretsFor(state: State, viewer: string | null): number[] {
  const seat = viewer === null ? -1 : state.seats.indexOf(viewer)
  const over = state.phase === "over"
  const undealt = state.roleIds.filter((id) => !state.roles.includes(id))
  const roles = over ? [] : state.roles.filter((_, i) => i !== seat && !(seat >= 0 && nightOf(state, seat).includes(i)))
  const deck = state.phase === "peek" && seat === state.president ? state.deck.slice(PEEK_COUNT) : state.deck
  const holds = (state.phase === "president" && seat === state.president) || ((state.phase === "chancellor" || state.phase === "veto") && (seat === state.president || seat === state.chancellor))
  const hand = holds ? [] : state.hand
  const discard = seat < 0 ? state.discard : []
  return [...undealt, ...roles, ...deck, ...hand, ...discard]
}

it("keeps the contract of an engine", () => {
  expect(conformanceProblems(GAME, { errorCodes: ERROR_CODES, secretsFor })).toEqual([])
}, 180_000)
