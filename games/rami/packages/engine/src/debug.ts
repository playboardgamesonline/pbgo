import { FLOW } from "./flow"
import { isOver, sortHand, waitingFor } from "./machine"
import type { State } from "./types"

function playUntil(state: State, done: (state: State) => boolean): State {
  let s = state
  for (let guard = 0; guard < 20000 && !isOver(s) && !done(s); guard++) s = FLOW.autoPlayFor(s, waitingFor(s)[0]!)
  return s
}

/** The first player's hand with these cards in it, each swapped with a card of theirs from wherever it lies: to try the melds on the table */
function handWith(state: State, ids: readonly string[]): State {
  const s = structuredClone(state)
  const first = s.players[0]!
  ids.forEach((id, k) => {
    if (first.hand.some((card) => card.id === id)) return
    const piles = [...s.players.slice(1).map((player) => player.hand), s.stock, s.discard]
    for (const pile of piles) {
      const at = pile.findIndex((card) => card.id === id)
      if (at < 0) continue
      const given = first.hand[k]!
      first.hand[k] = pile[at]!
      pile[at] = given
      break
    }
  })
  first.hand = sortHand(first.hand)
  return s
}

export const debugCommands = {
  // The first player holds an opening (a run of hearts from the 10 to the king and three nines: 67 points), the ace of hearts to lay off and a joker
  opening: (state: State) => handWith(state, ["hearts-10-a", "hearts-11-a", "hearts-12-a", "hearts-13-a", "clubs-9-a", "spades-9-a", "diamonds-9-a", "joker-1", "hearts-14-a"]),
  // Plays on until the turn comes back to the same player
  turn: (state: State) => playUntil(state, (s) => s.activePlayer === state.activePlayer && s.turnStep === "draw" && s !== state && s.discard.length !== state.discard.length),
  // Plays on until the stock is shuffled again from the discard pile
  lowStock: (state: State) => playUntil(state, (s) => s.stock.length < 5),
  round: (state: State) => playUntil(state, (s) => s.round > state.round),
  over: (state: State) => playUntil(state, () => false),
}
