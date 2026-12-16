/**
 * A phone held upright plays a board turned sideways: the screen of the game (its table and its HUD) is drawn a quarter turn clockwise, so that it is already the right way up for a player who turns their phone to the left, and
 * nothing changes when they do (the window is then sideways and the turn is dropped). No screen asks them to turn it first.
 *
 * The turn is a CSS transform of the game's `<main>`, which a pointer does not know about: a place on the page (`clientX`, `clientY`) or a slide of the finger is brought into the frame of the turned screen with the helpers below. Pure
 * but for `isTurned`, which reads the mark the screen puts on the document while it is turned.
 */

/** The attribute the turned screen puts on `<html>` while it is turned: what `isTurned` reads, for the code that is not under the screen in React (the table's pointer, the size of the window) */
export const TURNED_DOCUMENT = "data-phone-turned"

/** The media query of a window that is turned: a finger, a narrow window, held upright */
export const TURN_QUERY = "(pointer: coarse) and (orientation: portrait) and (max-width: 899px)"

/** Whether the game's screen is drawn turned right now */
export function isTurned(doc: Document | undefined = typeof document === "undefined" ? undefined : document): boolean {
  return !!doc?.documentElement.hasAttribute(TURNED_DOCUMENT)
}

export type Box = { left: number; top: number; width: number; height: number }

/**
 * Where a place of the page falls in a box of the screen, as fractions of the box's own width and height from its top left (0 to 1), whether the box is turned or not. `box` is what `getBoundingClientRect()` gives, which is the box
 * as the page shows it: turned a quarter clockwise, the box's own top runs down the right of that box, and its own left along its top.
 */
export function placeIn(box: Box, clientX: number, clientY: number, turned: boolean): { u: number; v: number } {
  if (!turned) return { u: (clientX - box.left) / box.width, v: (clientY - box.top) / box.height }
  return { u: (clientY - box.top) / box.height, v: (box.left + box.width - clientX) / box.width }
}

/** A move of the finger on the page, in the frame of the screen (turned a quarter clockwise, the page's down is the screen's right) */
export function turnMove(dx: number, dy: number, turned: boolean): { dx: number; dy: number } {
  return turned ? { dx: dy, dy: -dx } : { dx, dy }
}

/** The size of the window as the screen sees it: turned, its width and height are swapped */
export function turnSize<T extends { width: number; height: number }>(size: T, turned: boolean): T {
  return turned ? { ...size, width: size.height, height: size.width } : size
}
