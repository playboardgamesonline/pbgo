import { game } from "./game"
import { texts } from "./texts"

/** Yam's own types: the `game` picture (a mat, optional) and the `texts` with the words of the board (it replaces the shared one). `settings`, `interface` and `audio` are the shared ones of @pbgo/studio-kit. The dice are the kit's, drawn with their pips */
export const gameTypes = [game, texts]
