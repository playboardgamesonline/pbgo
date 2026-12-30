"use client"

import { createContext, useContext } from "react"

/**
 * What "Start the game again" of the menu does: it asks the player, then opens the vote of the table (`RestartNotice`). `GameClient` gives it, since it owns the table. Null where a game cannot be started again (a ranked one, a table that is not in
 * play, one whose vote is open already, the admin's previews): the menu then has no such row.
 */
const RestartContext = createContext<(() => void) | null>(null)

export const RestartProvider = RestartContext.Provider

export function useRestart(): (() => void) | null {
  return useContext(RestartContext)
}
