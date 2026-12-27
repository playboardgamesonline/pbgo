import { card } from "./card"
import { game } from "./game"
import { texts } from "./texts"

/** Belote's own types: the `game` pictures (the back of the deck), the `texts` with the words of the board (it replaces the shared one) and the 52 faces of the decks. `settings`, `interface` and `audio` are the shared ones of @pbgo/studio-kit. */
export const gameTypes = [game, texts, card]
