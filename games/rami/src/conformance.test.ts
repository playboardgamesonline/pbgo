import { conformanceProblems } from "@pbgo/engine-kit/testing"
import { GAME, type State } from "@rami/engine"
import { expect, it } from "vitest"
import { ERROR_CODES } from "./lib/site"

// What a seat must never see: the ids of the cards in the others' hands and in the stock. A card laid or discarded is public, and its id is dealt again in the next round: the melds and the discard pile are the ones
// the state still shows. A card taken from the discard pile and a joker taken back from a meld go to a hand in sight of all
// The step that ends a round deals the next one: the cards of the round over (in its log) are dealt again with the same ids, so the hands of a round just dealt are not looked for in the log of that step (its own event,
// the deal, names no card)
const justDealt = (state: State) => state.melds.length === 0 && state.discard.length === 1 && state.restocks === 0 && state.players.every((player) => player.hand.length === 13)
const secretsFor = (state: State, viewer: string | null) => {
  if (justDealt(state)) return []
  const played = JSON.stringify([state.melds, state.discard, state.taken, state.players.flatMap((player) => player.hand.filter((card) => card.rank === null))])
  return state.players.filter((player) => player.id !== viewer).flatMap((player) => player.hand.map((card) => card.id)).concat(state.stock.map((card) => card.id)).filter((id) => !played.includes(JSON.stringify(id)))
}

// The contract of an engine, played the way the server plays it: whole games at several table sizes and for each variant of the options, with the checks of every step. A game made from the template keeps
// this test and keeps it green; the sentences it fails with say which rule of the contract the engine breaks.
// Four games per table size instead of eight: a game to a target of points is long (several deals of every card), and eight of them at each size ran past the two minutes of a CI shard
it("keeps the contract of an engine", () => {
  const problems = conformanceProblems(GAME, { errorCodes: ERROR_CODES, secretsFor, seeds: 4 })
  expect(problems).toEqual([])
}, 120_000)
