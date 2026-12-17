import { card } from "./card"
import { game } from "./game"
import { mission } from "./mission"
import { texts } from "./texts"

/**
 * Pili Pili's own types: the `game` pictures (the two backs and the Pili counter), the `texts` with the words of the board (it replaces the shared one), and the two lists of cards the booklet names (p. 4): the
 * cards of the deck (the 55 numbered cards and the Joker) and the Mission cards. `settings`, `interface` and `audio` are the shared ones of @pbgo/studio-kit.
 */
export const gameTypes = [game, texts, card, mission]
