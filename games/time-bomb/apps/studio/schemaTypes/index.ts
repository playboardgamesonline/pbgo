import { game } from "./game"
import { roleCard } from "./roleCard"
import { team } from "./team"
import { texts } from "./texts"
import { wireCard } from "./wireCard"

/**
 * TimeBomb's own types: the `team` list (the category of the role cards), the `roleCard` and `wireCard` lists (one document per face), the `game` pictures and the `texts` with the words of the board (it replaces the shared one). `settings`,
 * `interface` and `audio` are the shared ones of @pbgo/studio-kit.
 */
export const gameTypes = [game, texts, team, roleCard, wireCard]
