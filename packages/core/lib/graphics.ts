import { useSyncExternalStore } from "react"

/**
 * Whether the browser can draw a board. The boards are drawn in 3D (WebGL 2), which a browser refuses when its hardware acceleration is off, when it does not trust the graphics card, or once its graphics have crashed too often. The board then stops
 * as soon as it is drawn, however many times it is drawn again, so it is asked first.
 */

/** Asks for a context the way three.js does, and gives it back at once: a browser holds a few of them only */
export function givesGraphics(canvas: Pick<HTMLCanvasElement, "getContext">): boolean {
  try {
    const gl = canvas.getContext("webgl2") as WebGL2RenderingContext | null
    if (!gl) return false
    gl.getExtension("WEBGL_lose_context")?.loseContext()
    return true
  } catch {
    return false
  }
}

let known: boolean | null = null
const listeners = new Set<() => void>()

const graphics = (): boolean => (known ??= givesGraphics(document.createElement("canvas")))

/** Asks the browser again, after a board has stopped, and tells the screen that draws it. */
export function askGraphicsAgain(): boolean {
  known = givesGraphics(document.createElement("canvas"))
  for (const listener of listeners) listener()
  return known
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}

/** Whether the browser can draw a board; true on the server, which cannot know. */
export const useGraphics = () => useSyncExternalStore(subscribe, graphics, () => true)
