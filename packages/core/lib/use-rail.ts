"use client"

import { createContext, useSyncExternalStore } from "react"
import { isTurned, turnSize } from "./phone-turn"
import { railWidth } from "./rail"

const subscribe = (notify: () => void) => {
  window.addEventListener("resize", notify)
  return () => window.removeEventListener("resize", notify)
}

const read = () => railWidth(turnSize({ width: window.innerWidth, height: window.innerHeight }, isTurned()))

/** How much of the right of the window the column of information takes (`railWidth`), in pixels, followed as the window is resized. On the server, a laptop's */
export const useRail = (): number => useSyncExternalStore(subscribe, read, () => railWidth({ width: 1280, height: 800 }))

/** The width of the column beside the board, given by `GameHud` to the table in it: 0 for a table that is in no game's screen (the docs, a specimen) */
export const RailContext = createContext(0)
