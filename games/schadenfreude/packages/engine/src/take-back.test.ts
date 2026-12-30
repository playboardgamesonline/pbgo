import { simulate, takeBackProblems } from "@pbgo/engine-kit/testing"
import { describe, expect, it } from "vitest"
import { cardOf } from "./catalogue"
import { GAME } from "./game"
import { cardsOf } from "./machine"
import { ledOf, playable } from "./trick"
import type { Action, State } from "./types"

// A move that its player may take back (`GAME.takeBack`) must have told nobody anything: whole games are played at random and the hands of the others are looked for in what each such move shows.

describe("a move taken back", () => {
  it("never shows a card that is still in a hand, nor one of the deck", () => {
    let allowed = 0
    for (let players = GAME.minPlayers; players <= GAME.maxPlayers; players++) {
      for (let seed = 0; seed < 5; seed++) {
        const run = simulate<State, Action, unknown>(GAME, {
          state: GAME.setup({ players: Array.from({ length: players }, (_, i) => ({ id: `p${i}`, nickname: `P${i}` })), options: {}, seed }),
          seed,
          randomAction: (state, rng, playerId) => {
            const cards = playable(state.hands[state.seats.indexOf(playerId)]!, ledOf(cardsOf(state.trick)))
            return { type: "play", playerId, card: cards[Math.floor(rng() * cards.length)]! }
          },
          clock: { start: 1_700_000_000_000, perMove: 2_000 },
          onMove: ({ at, before, action, after, how }) => {
            if (how !== "action" || !action || !GAME.takeBack!(before, action, after)) return
            allowed++
            expect(takeBackProblems(GAME, { before, action, after, players: before.seats }), at).toEqual([])
            // A spectator sees the table alone: nothing more on it than before but the card played
            const table = (state: State) => {
              const view = GAME.view(state, null)
              return [...view.trick, ...(view.lastTrick?.plays ?? [])].map(({ card }) => card.id).concat(view.players.flatMap(({ pile }) => pile.map(({ id }) => id)))
            }
            const seen = [...table(before), ...(action.type === "play" ? [cardOf(action.card).id] : [])]
            expect(table(after).filter((card) => !seen.includes(card)), at).toEqual([])
          },
        })
        expect(run.problems).toEqual([])
      }
    }
    expect(allowed).toBeGreaterThan(100)
  }, 60_000)
})
