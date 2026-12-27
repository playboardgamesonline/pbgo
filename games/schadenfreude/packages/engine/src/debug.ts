import type { CardId } from "./catalogue"
import { FLOW } from "./flow"
import { isBetween, isOver, waitingFor } from "./machine"
import type { State } from "./types"

/** The debug panel (`GAME.debug`), for development only. */

/** Plays on, a move for whoever is waited for, until `done` or the end of the game */
function playUntil(state: State, done: (state: State) => boolean): State {
  let s = state
  while (!isOver(s) && !done(s)) s = FLOW.autoPlayFor(s, waitingFor(s)[0]!)
  return s
}

/** Hands `card` to `seat`, for the card they hold at `place`, wherever it is now */
function give(s: State, seat: number, place: number, card: CardId): void {
  const mine = s.hands[seat]![place]!
  s.hands = s.hands.map((hand, other) => hand.map((held, i) => (other === seat && i === place ? card : held === card ? mine : held)))
}

export const debugCommands = {
  turn: (state: State) => (isOver(state) || isBetween(state) ? state : FLOW.autoPlayFor(state, waitingFor(state)[0]!)),
  // To the end of the trick going on
  trick: (state: State) => playUntil(state, (s) => s !== state && s.trick.length === 0),
  // To the first trick of the next round
  round: (state: State) => playUntil(state, (s) => s.round > state.round),
  // To the last card of the round
  lastCard: (state: State) => playUntil(state, (s) => s.hands.reduce((n, hand) => n + hand.length, 0) === 1),
  over: (state: State) => playUntil(state, () => false),
  // The first two seats and the last stand near 40, two of them tied
  nearForty: (state: State): State => {
    const points = state.seats.map((_, seat) => [34, 34, 27, 38, 12][seat]!)
    return { ...state, scores: [points], round: 2 }
  },
  // The first seat leads and holds both Jesters and a card of each kind
  jesters: (state: State): State => {
    const s = structuredClone(state)
    give(s, 0, 0, "jester:0")
    give(s, 0, 1, "jester:10")
    return { ...s, leader: 0, trick: [] }
  },
}
