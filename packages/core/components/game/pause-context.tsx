"use client"

import { createContext, useContext } from "react"

/**
 * What "Pause the game" of the menu does: it stops the game for the whole table until its players take it up again. `GameClient` gives it, since it owns the table. Null where a game cannot be paused (a ranked one, a table that is not in play, the
 * admin's previews): the menu then has no such row.
 */
const PauseContext = createContext<(() => void) | null>(null)

export const PauseProvider = PauseContext.Provider

export function usePause(): (() => void) | null {
  return useContext(PauseContext)
}
