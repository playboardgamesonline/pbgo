"use client"

import { useSyncExternalStore } from "react"
import { isTurned, turnSize } from "@pbgo/core/lib/phone-turn"
import { railWidth } from "@pbgo/core/lib/rail"
import type { Viewport } from "./fit"

/** The room the board has in a window: all of it but the column of information at its right (`lib/rail` of core) */
function boardOf(size: { width: number; height: number }): Viewport {
  const rail = railWidth(size)
  return { width: size.width - rail, height: size.height, rail }
}

/** What a window is taken to be before there is one: a laptop */
const FALLBACK: Viewport = boardOf({ width: 1280, height: 800 })

let last: Viewport = FALLBACK

const subscribe = (notify: () => void) => {
  window.addEventListener("resize", notify)
  return () => window.removeEventListener("resize", notify)
}

/** The room of the board as a value that only changes when the size does (`useSyncExternalStore` asks for the same object while nothing moved) */
function snapshot(): Viewport {
  // a phone held upright draws the board turned (`lib/phone-turn` of core): the board's window is the window turned
  const board = boardOf(turnSize({ width: window.innerWidth, height: window.innerHeight }, isTurned()))
  if (board.width !== last.width || board.height !== last.height || board.rail !== last.rail) last = board
  return last
}

/** The size of the part of the window a board is centred in, in pixels: the window, less the column of information at its right where there is one, followed as it is resized. Give it to `useDeferredValue` before fitting a camera to it, so that a window dragged to another size does not fit the camera at every step */
export const useViewport = (): Viewport => useSyncExternalStore(subscribe, snapshot, () => FALLBACK)
