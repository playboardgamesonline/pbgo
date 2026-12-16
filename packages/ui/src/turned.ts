"use client"

import { type CSSProperties, useSyncExternalStore } from "react"

/**
 * A game's screen held on a phone upright is drawn a quarter turn clockwise (`@pbgo/core/lib/phone-turn`), and the document carries this mark while it is. What is portaled out of that screen (a menu, a card that opens on a
 * picture) is laid out by the browser the way the glass stands, so it is turned here too: these helpers say where it stands and how it turns.
 */
export const TURNED_DOCUMENT = "data-phone-turned"

type Side = "top" | "right" | "bottom" | "left"
type Align = "start" | "center" | "end"

function subscribe(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange)
  observer.observe(document.documentElement, { attributes: true, attributeFilter: [TURNED_DOCUMENT] })
  return () => observer.disconnect()
}

/** Whether the game's screen is drawn turned right now */
export function useScreenTurned(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => document.documentElement.hasAttribute(TURNED_DOCUMENT),
    () => false
  )
}

/** The side of the trigger, on the glass, that a side of the turned screen is: its bottom is the glass's left, its right the glass's bottom */
const GLASS_SIDE: Record<Side, Side> = { bottom: "left", top: "right", left: "top", right: "bottom" }

/**
 * Where a popper (menu, hover card, tooltip) asked for at `side` and `align` of its trigger on the turned screen is placed on the glass, and the style that turns it a quarter clockwise round the corner that touches its trigger, so
 * that it reads the right way up and stays where it was asked for. The browser's collision handling measures the box before it turns, so it is off: the menus of a game open toward the middle of its screen already.
 */
export function turnedPopper(side: Side, align: Align): { side: Side; align: Align; style: CSSProperties } {
  const glassSide = GLASS_SIDE[side]
  // Along the top and bottom of the turned screen, its start (left) is the glass's top: the order holds. Along its sides, its start (top) is the glass's right: the order flips
  const glassAlign: Align = side === "top" || side === "bottom" ? align : align === "start" ? "end" : align === "end" ? "start" : "center"
  // The corner that stays put: its edge across (the one facing the trigger) and its edge along (the alignment), as -1 (left or top), 0 (middle) or 1 (right or bottom)
  const towardEnd = glassAlign === "start" ? -1 : glassAlign === "end" ? 1 : 0
  const sx = glassSide === "left" ? 1 : glassSide === "right" ? -1 : towardEnd
  const sy = glassSide === "top" ? 1 : glassSide === "bottom" ? -1 : towardEnd
  // Turned round its middle, the box is as wide as it was tall: the `translate` (in the glass's frame, a share of its own width and height) and the `transform` after the turn (in the box's frame, whose axes swapped) put that corner back
  return {
    side: glassSide,
    align: glassAlign,
    style: {
      transformOrigin: "center",
      translate: `${sx * 50}% ${sy * 50}%`,
      rotate: "90deg",
      transform: `translate(${-sy * 50}%, ${sx * 50}%)`,
      animation: "none",
    },
  }
}
