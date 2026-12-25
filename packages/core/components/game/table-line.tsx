"use client"

import { createContext, useContext } from "react"
import type { PublicGame } from "../../lib/game-types"

/** How the screen around a board changes the table it shows, for the parts of the HUD that every game has and no board hands anything to: `onUpdate` takes the table that a call of the API answered, `receivedAt` is when the table shown arrived (`performance.now()`) */
export type TableLine = { onUpdate: (game: PublicGame) => void; receivedAt: number }

const TableLineContext = createContext<TableLine | null>(null)

/** Given by `BoardEntry`, around every board */
export const TableLineProvider = TableLineContext.Provider

/** Null where a board is drawn with no table behind it (the docs, a still preview) */
export const useTableLine = () => useContext(TableLineContext)
