import { bonusTile } from "./bonusTile"
import { card } from "./card"
import { game } from "./game"
import { suit } from "./suit"
import { texts } from "./texts"

/** Hanabi's own types: the `game` pictures, the `texts` with the words of the score ratings (it replaces the shared one), and the lists. `settings`, `audio` and `interface` are the shared ones of @pbgo/studio-kit. */
export const gameTypes = [game, texts, suit, card, bonusTile]
