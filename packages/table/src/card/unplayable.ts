import { useAid } from "@pbgo/core/lib/aids-store"
import type { CardState } from "./states"

/** A card of the hand as the player sees it when the rules forbid it now: greyed (`disabled`) while the aid `unplayable-cards` is on, else like the others that can be pressed (a press on it plays nothing). */
export function unplayableState(state: CardState, aidOn: boolean): CardState {
  return state === "disabled" && !aidOn ? "interactive" : state
}

/**
 * The state of a card of the viewer's hand, with the greying of the cards that cannot be played now left to the player (the aid `unplayable-cards`, docs/engine/02-components/37-aids.md). A board passes every state of its hand through it:
 * switched off, a card the rules forbid looks like the others, and the board's own press of it does nothing, as before.
 */
export function useUnplayable(): (state: CardState) => CardState {
  const on = useAid("unplayable-cards")
  return (state) => unplayableState(state, on)
}
