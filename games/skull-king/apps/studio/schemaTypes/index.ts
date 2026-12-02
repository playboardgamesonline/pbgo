import { advancedCard } from "./advancedCard"
import { game } from "./game"
import { specialCard } from "./specialCard"
import { suit } from "./suit"
import { suitedCard } from "./suitedCard"

/**
 * Skull King's own types: the `game` pictures, the `suit` list (the category of the suited cards) and the three lists of cards the booklet names (p. 3): the suited cards, the special cards and the advanced
 * cards of the optional rules. `settings`, `interface`, `audio` and `texts` are the shared ones of @pbgo/studio-kit.
 */
export const gameTypes = [game, suit, suitedCard, specialCard, advancedCard]
