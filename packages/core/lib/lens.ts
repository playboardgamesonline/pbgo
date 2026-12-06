import { useSyncExternalStore } from "react"

/**
 * The card the player zoomed on to read it (`Lens` of `components/game/lens`): a card that does nothing when pressed is zoomed by a click, out of the place it lies, and a click on it or anywhere else lays it back there. Nothing comes up on hover (the owner's
 * call, 2026-11-28: no preview of a card under the pointer, in any game). What is printed small on a face cannot be read at the size a card has on the table, so a face is read here, at the size of the page. One store for the page, the same in every game, so that
 * a zoom never draws the whole board again. No three.js in here: the face is the canvas the table painted it on.
 */
export type LensCard = {
  /** The card zoomed: the id of a card of the view, or a name of the board's own for a card that has none (a bid card) */
  id: number | string
  /** The canvas the face (or the back) is painted on: the lens is drawn in its proportions */
  face: HTMLCanvasElement
  /** A canvas drawn over the face, with where it lies on it (`top` or `bottom`) and the share of the card's height it takes: the notes of a card of Hanabi. None for a card that has none */
  notes?: { canvas: HTMLCanvasElement; at: "top" | "bottom"; height: number } | null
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

/** The card zoomed is no longer where it was zoomed from (a card that is played, a reveal that ends, a card that can now be pressed): it is laid back, unless it is one of the cards `ids` that still lie there with nothing else to do */
export const closeZoomUnless = (ids: ReadonlySet<number | string>) => {
  if (zoomed && !ids.has(zoomed.id)) set(null)
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export const useLens = (): LensCard | null =>
  useSyncExternalStore(
    subscribe,
    () => zoomed,
    () => null,
  )
