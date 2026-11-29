import { actionCard, modifierCard, numberCard, specialCard } from "./cards"
import { game } from "./game"
import { texts } from "./texts"

/**
 * The game's own types: one document type per category of cards, the `game` pictures and the `texts` with the words of the board (it replaces the shared one, as Flip 7's does). `settings`, `interface` and `audio` are the shared ones of
 * @pbgo/studio-kit.
 */
export const gameTypes = [game, texts, numberCard, specialCard, actionCard, modifierCard]
