import { advancedCard } from "./advancedCard"
import { game } from "./game"
import { specialCard } from "./specialCard"
import { suit } from "./suit"
import { suitedCard } from "./suitedCard"
import { texts } from "./texts"

/**
 * Skull King's own types: the `game` pictures, the `texts` with the words of the board (it replaces the shared one), the `suit` list (the category of the suited cards) and the three lists of cards the booklet names (p. 3): the suited cards, the special cards
 * and the advanced cards of the optional rules. `settings`, `interface` and `audio` are the shared ones of @pbgo/studio-kit.
 */
export const gameTypes = [game, texts, suit, suitedCard, specialCard, advancedCard]
