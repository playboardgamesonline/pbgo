import { createContext, useContext } from "react"

/** The round the table is in (`round` of `Table`), undefined for a game that gives none */
export const RoundContext = createContext<string | number | undefined>(undefined)

/** The round of the table around: a hand whose cards have no name of their own knows by it that they are not the cards of the last round */
export const useTableRound = () => useContext(RoundContext)
