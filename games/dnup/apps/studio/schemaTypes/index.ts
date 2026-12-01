import { card } from "./card"
import { game } from "./game"
import { texts } from "./texts"

/** dnup's own types: the `card` list (one document per different card), the `game` pictures and the `texts` with the words of the board (it replaces the shared one). `settings`, `interface` and `audio` are the shared ones of @pbgo/studio-kit. */
export const gameTypes = [game, texts, card]
