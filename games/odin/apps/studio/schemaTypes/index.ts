import { card } from "./card"
import { color } from "./color"
import { game } from "./game"
import { specialCard } from "./special-card"
import { texts } from "./texts"

/** Odin's own types: the `color` list (the six colours), the `card` list (the 54 cards), the `specialCard` list (the card of each expansion), the `game` pictures and the `texts` with the words of the board (it replaces the shared one). `settings`, `interface` and `audio` are the shared ones of @pbgo/studio-kit. */
export const gameTypes = [game, texts, color, card, specialCard]
