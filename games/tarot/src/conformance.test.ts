import { conformanceProblems } from "@pbgo/engine-kit/testing"
import { callable, GAME, type State } from "@tarot/engine"
import { expect, it } from "vitest"
import { ERROR_CODES } from "./lib/site"

// What a seat must never see: the ids of the cards in the others' hands, of the chien while it is face down, and of the cards the taker put aside (to all but the taker). A card played is public, the chien turned up
// for the taker too, and so is the card called at 5 (the taker knows the kings they may call, not who holds them); every id is dealt again in the next round, so a table that was just dealt keeps no secret from the step that dealt it (the cards of the round before were all public)
const secretsFor = (state: State, viewer: string | null) => {
  const justDealt = state.phase === "bidding" && state.said.every((said) => said === null)
  if (justDealt) return []
  // every string the trick and the last trick hold, quoted as JSON: a set, so a check costs nothing on a whole game of 78 cards
  const played = new Set(JSON.stringify([state.trick, state.lastTrick]).match(/"(?:[^"\\]|\\.)*"/g) ?? [])
  // a poignée is shown to the whole table
  const shown = new Set([...(state.phase === "discarding" ? state.chien.map((card) => card.id) : []), ...(state.called ? [state.called] : []), ...(state.handfuls ?? []).flatMap((each) => each.cards.map((card) => card.id))])
  const takerId = state.taker === null ? null : state.players[state.taker]!.id
  // the kings the taker may call at 5 are the ones they do not hold: they know them, not who holds them
  if (state.phase === "calling" && viewer === takerId) for (const id of callable(state, state.taker!)) shown.add(id)
  return state.players
    .filter((player) => player.id !== viewer)
    .flatMap((player) => player.hand.map((card) => card.id))
    .concat(state.phase === "discarding" ? [] : state.chien.map((card) => card.id))
    .concat(viewer === takerId ? [] : state.aside.map((card) => card.id))
    .filter((id) => !shown.has(id) && !played.has(JSON.stringify(id)))
}

// The contract of an engine, played the way the server plays it: whole games at several table sizes and for each variant of the options, with the checks of every step. A game made from the template keeps
// this test and keeps it green; the sentences it fails with say which rule of the contract the engine breaks.
it("keeps the contract of an engine", () => {
  const problems = conformanceProblems(GAME, { errorCodes: ERROR_CODES, secretsFor })
  expect(problems).toEqual([])
}, 240_000) // 78 cards and five table sizes: a whole run takes 70 s on a laptop, more on a busy runner
