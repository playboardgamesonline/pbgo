import { card } from "./card"
import { game } from "./game"
import { texts } from "./texts"

/** The Game's own types: the `card` list, the `game` pictures and the `texts` with the words of the board (it replaces the shared one). The other documents are the shared ones of @pbgo/studio-kit */
export const gameTypes = [game, texts, card]
