import { game } from "./game"
import { level } from "./level"
import { texts } from "./texts"

/** The Mind's own types: the `level` cards, the `game` pictures and the `texts` with the words of the board (it replaces the shared one). The other documents are the shared ones of @pbgo/studio-kit */
export const gameTypes = [game, texts, level]
