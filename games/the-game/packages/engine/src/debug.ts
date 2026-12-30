import { FLOW } from "./flow"
import { isOver, waitingFor } from "./machine"
import { type State, cardNumbered } from "./types"

const playUntil = (state: State, done: (state: State) => boolean): State => {
  let s = state
  while (!isOver(s) && !done(s)) s = FLOW.autoPlayFor(s, waitingFor(s)[0]!)
  return s
}

export const debugCommands = {
  turn: (state: State) => (isOver(state) ? state : FLOW.autoPlayFor(state, waitingFor(state)[0]!)),
  round: (state: State) => playUntil(state, (s) => s.turn !== state.turn || s.phase !== state.phase),
  // The draw pile is empty: one card a turn is enough
  deckEmpty: (state: State) => playUntil(state, (s) => s.deck.length === 0),
  // Two cards from the end, both of which fit: the way to a win, which nobody reaches by chance
  lastCards: (state: State): State => {
    const s = structuredClone(state)
    const last = [cardNumbered(98), cardNumbered(99)]
    const rest = Array.from({ length: 96 }, (_, i) => cardNumbered(i + 2))
    Object.assign(s, { phase: "playing", turn: 0, laid: 0, deck: [], piles: [rest.slice(0, 48), rest.slice(48), [], []] })
    s.players.forEach((player, i) => (player.hand = i === 0 ? last.slice(0, state.players.length === 1 ? 2 : 1) : i === 1 ? last.slice(1) : []))
    return s
  },
  // The first player holds the card that goes exactly ten back on the first pile
  jump: (state: State): State => {
    const s = structuredClone(state)
    const all = [...s.deck, ...s.piles.flat(), ...s.players.flatMap(({ hand }) => hand)]
    const [top, back] = [cardNumbered(50), cardNumbered(40)]
    const rest = all.filter((card) => card !== top && card !== back)
    s.players.forEach((player, i) => (player.hand = [...(i === 0 ? [back] : []), ...rest.splice(0, player.hand.length - (i === 0 ? 1 : 0))]))
    Object.assign(s, { phase: "playing", turn: 0, laid: 0, piles: [[top], [], [], []], deck: rest })
    return s
  },
  // Everybody but the player of the turn would like to play on the third pile, and the last one on the first pile too
  wants: (state: State): State => {
    const s = structuredClone(state)
    s.players.forEach((player, i) => (player.wants = s.piles.map((_, pile) => (pile === 2 && i !== s.turn) || (pile === 0 && i === s.players.length - 1))))
    return s
  },
  over: (state: State) => playUntil(state, () => false),
}
