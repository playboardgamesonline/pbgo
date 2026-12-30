import { autoPlayFor } from "./flow"
import { CARDS, CATALOGUE } from "./catalogue"
import { isOver, waitingFor } from "./machine"
import type { State } from "./types"

/** The debug panel (`GAME.debug`), for development only. `turn` plays the turn that is going on, and `over` plays the game to the end, as an absent player would be, and `guardInHand` gives the player whose turn it is a Guard. */

/** Guards against a loop that does not end; a game is a hundred cards at the most. */
const GAME_STEPS = 400

/** The turn that is going on is played out. */
function finishTurn(state: State): State {
  const [active] = waitingFor(state)
  return active === undefined ? state : autoPlayFor(state, active)
}

function finishGame(state: State): State {
  let s = state
  for (let i = 0; i < GAME_STEPS && !isOver(s); i++) s = finishTurn(s)
  return s
}

/** A Guard takes the place of the first card of the active player's hand, which goes where the Guard was: the deck, the cards set aside or the hand of another player. Nothing changes for a player who holds one */
function guardInHand(state: State): State {
  const isGuard = (id: number) => CARDS[CATALOGUE[state.ids.indexOf(id)]!].role === "guard"
  const hand = state.hands[state.active]!
  const guard = [...state.deck, ...state.setAside, ...state.hands.flat()].find(isGuard)
  const given = hand[0]
  if (hand.some(isGuard) || guard === undefined || given === undefined) return state
  const swap = (pile: number[]) => pile.map((id) => (id === guard ? given : id === given ? guard : id))
  return { ...state, deck: swap(state.deck), setAside: swap(state.setAside), hands: state.hands.map(swap) }
}

export const debugCommands: Record<string, (state: State) => State> = {
  turn: finishTurn,
  over: finishGame,
  guardInHand,
}
