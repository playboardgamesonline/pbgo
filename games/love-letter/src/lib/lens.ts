import type { CharacterKey } from "@love-letter/engine"
import { useSyncExternalStore } from "react"

/**
 * The card the player zoomed on to read it (`Lens` of `components/game`): a card of the table or of the hand that does nothing when pressed is zoomed by a click, out of the place it lies, and a click on it or anywhere else lays it back there. Nothing comes up on
 * hover (the owner's call, 2026-11-28: no preview of a card under the pointer, in any game). The text of a face is about 4 % of its width tall and cannot be read at the size a card has on the table, so a face is read here. A store of its own, so that a zoom never
 * draws the whole board again. No three.js in here: the face is the canvas the table painted it on.
 */
export type LensCard = {
  id: number
  type: CharacterKey
  source: HTMLCanvasElement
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

/** The card zoomed is no longer on the table (a card that is played, a reveal that ends): it is laid back, unless it is one of the cards `ids` that are */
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
