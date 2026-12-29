import { card } from "./card"
import { game } from "./game"
import { texts } from "./texts"

/** The game's own types: the cards, the `game` pictures and the `texts` with the words of the board. `settings`, `audio` and `interface` are the shared ones of @pbgo/studio-kit. */
export const gameTypes = [game, texts, card]
