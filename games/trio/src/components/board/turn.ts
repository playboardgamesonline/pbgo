import type { End, PlayerView } from "@trio/engine"
import { fill, type Vocabulary } from "../../lib/words"

/**
 * What the viewer does with the mouse, as plain data, so that the rules of it are tested without a browser. The engine decides and the board offers: a card is revealed one at a time, from a face-down place of the middle or from an end of a hand that holds a
 * card, the viewer's own included (leaflet pp. 3–4), and the board offers nothing else, so it never sends a card the engine would refuse. There is no button: every choice is an object of the table, pressed.
 */

/** What the viewer sends, by the engine's action, the id of the player left out (the platform puts the player in) */
export type ClientAction = { type: "reveal"; place: number } | { type: "reveal"; target: string; end: End }

/** The card of the middle at `place` */
export const placeAction = (place: number): ClientAction => ({ type: "reveal", place })

/** The lowest or the highest card of the hand of `target` */
export const handAction = (target: string, end: End): ClientAction => ({ type: "reveal", target, end })

/** Whether the viewer reveals now: their turn, a game under way, and nothing on its way to the server or still playing out on the table (`busy`) */
export function revealing(view: PlayerView, busy = false): boolean {
  return !busy && view.me !== null && view.turn === view.me && view.results === null
}

/** The places of the middle the viewer can reveal now: every one that holds a card face down. None when it is not their turn */
export function pressablePlaces(view: PlayerView, busy = false): number[] {
  if (!revealing(view, busy)) return []
  return view.middle.flatMap((slot, place) => (slot !== null && slot.face === null ? [place] : []))
}

/** The players whose hands the viewer can reveal an end of now: every one that holds a card, the viewer included. None when it is not their turn */
export function pressableHands(view: PlayerView, busy = false): string[] {
  if (!revealing(view, busy)) return []
  return view.players.filter((player) => player.cards > 0).map((player) => player.id)
}

/**
 * What the viewer is told to do, in the game's words, for the ticker: reveal a first card, then find another of the number on show, then the last one. Nothing when it is not their turn. The number of a card on show is public (it lies face up), so the
 * prompt can say it
 */
export function promptOf(view: PlayerView, words: Vocabulary, busy = false): string | null {
  if (!revealing(view, busy)) return null
  const [first] = view.shown
  if (!first) return words.pickFirst
  return fill(view.shown.length === 1 ? words.pickSecond : words.pickThird, { number: first.card.number })
}

/** The words of the mode of the table and its goal, for the ticker's status line */
export const modeWords = (view: PlayerView, words: Vocabulary) => (view.mode === "spicy" ? words.modeSpicy : words.modeSimple)
