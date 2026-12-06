import { GAME, type State } from "@the-crew-the-quest-for-planet-nine/engine"
import { conformanceProblems } from "@pbgo/engine-kit/testing"
import { expect, it } from "vitest"
import { ERROR_CODES } from "./lib/site"

// The contract of an engine, played the way the server plays it: whole games at every table size, with the checks of every step (docs/engine/04-build-a-game/07-testing.md). The sentences it fails with say which rule of the contract the engine
// breaks.
//
// What a viewer must never see: the ids of the cards in the other hands, but a card communicated by radio, which lies face up on the table (p. 6), and JARVIS's face-down cards (pp. 19–20), seen by nobody (an opaque id is a number, and a
// number is looked for as a number). The trick going on and the tricks won were seen face up as they were played; every attempt deals new ids, so an id seen in one attempt is never a secret in the next. A spectator sees no hand. The task cards
// that lie face down are keys, which a view also holds for the cards played: `view.test.ts` of the engine checks them by hand. The codes the engine refuses with must be the shared ones or the ones this binding lists.
//
// The default mission only (`variantSeeds: 0`): the suite plays every variant of every option to its end with `autoPlayFor`, which plays a plain legal move with no strategy, and a mission such as 44 or 50 is never completed that way. The
// engine's own simulation plays every mission at every table size for a few attempts.
const secretsFor = (state: State, viewer: string | null) => {
  const told = state.radio.flatMap((radio) => (radio ? [radio.card] : []))
  const hands = state.seats.flatMap((id, seat) => (id === viewer ? [] : state.hands[seat]!.filter((card) => !told.includes(card))))
  const down = state.jarvis ? state.jarvis.down.filter((card): card is number => card !== null) : []
  return [...hands, ...down]
}

it("keeps the contract of an engine", () => {
  expect(conformanceProblems(GAME, { errorCodes: ERROR_CODES, secretsFor, variantSeeds: 0 })).toEqual([])
}, 120_000)
