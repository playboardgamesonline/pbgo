/**
 * The size of the window a board is drawn in, in CSS pixels. Safari on an iPhone counts a pinch zoom in `window.innerWidth` and `innerHeight`: zoomed in, they are the part of the page that is seen, and a board fitted to them is drawn far too
 * small and stays so until the next resize. While the page is zoomed the size is read from the document instead, which a zoom does not change.
 */
export function windowSize(win: Pick<Window, "innerWidth" | "innerHeight" | "document"> & { visualViewport?: { scale: number } | null } = window): { width: number; height: number } {
  const page = win.document?.documentElement
  if ((win.visualViewport?.scale ?? 1) > ZOOMED && page?.clientWidth && page.clientHeight) return { width: page.clientWidth, height: page.clientHeight }
  return { width: win.innerWidth, height: win.innerHeight }
}

/** From this scale the page is zoomed: a hair over 1, which browsers round around */
const ZOOMED = 1.01
