import { useSyncExternalStore } from "react"

/**
 * The card the player zoomed on to read it (`Lens` of `components/game`): a card of the table that does nothing when pressed (a card of another player's hand while no information can be given them, a card of a firework or of the discard pile) is zoomed by a
 * click, out of the place it lies, and a click on it or anywhere else lays it back there. Nothing comes up on hover (the owner's call, 2026-11-28: no preview of a card under the pointer, in any game). The notes of a card are a band of small marks on a narrow
 * card, read here at the size of the page. A store of its own, so that a zoom never draws the whole board again. No three.js in here: the face and its notes are the canvases the table painted them on.
 */
export type LensCard = {
  id: number
  /** The canvas the face (or the back) is painted on */
  face: HTMLCanvasElement
  /** The canvas the notes of the card are painted on, where they lie on it (`top`: the upper part of a back, `bottom`: the lower part of a face) and the share of the card's height they take; none when nothing was told about it */
  notes: { canvas: HTMLCanvasElement; at: "top" | "bottom"; height: number } | null
  /** Where the card was clicked, in pixels of the window: the zoom comes out of there and goes back to it */
  from: { x: number; y: number }
}

let zoomed: LensCard | null = null
const listeners = new Set<() => void>()

function set(next: LensCard | null) {
  if (next === zoomed) return
  zoomed = next
  for (const listener of listeners) listener()
}

// Where the pointer last went down, which a card's press does not say: the zoom comes out of the card from there
let pointer = { x: 0, y: 0 }
if (typeof window !== "undefined") window.addEventListener("pointerdown", (e) => void (pointer = { x: e.clientX, y: e.clientY }), { capture: true, passive: true })

/** The card `id` was clicked: it is zoomed, or laid back when it is the one zoomed already */
export function toggleZoom(card: Omit<LensCard, "from">) {
  set(zoomed?.id === card.id ? null : { ...card, from: pointer })
}

/** Lay the card zoomed back on the table */
export const closeZoom = () => set(null)

/** The card zoomed is no longer where it was zoomed from (a card played, discarded, or a hand that can now be pressed): it is laid back, unless it is one of the cards `ids` that still can be */
export const closeZoomUnless = (ids: ReadonlySet<number>) => {
  if (zoomed && !ids.has(zoomed.id)) set(null)
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useLens = (): LensCard | null => useSyncExternalStore(subscribe, () => zoomed, () => null)
