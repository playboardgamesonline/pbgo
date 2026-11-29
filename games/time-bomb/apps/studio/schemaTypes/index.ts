import { game } from "./game"
import { roleCard } from "./roleCard"
import { team } from "./team"
import { wireCard } from "./wireCard"

/** TimeBomb's own types: the `team` list (the category of the role cards), the `roleCard` and `wireCard` lists (one document per face) and the `game` pictures. `settings`, `interface`, `audio` and `texts` are the shared ones of @pbgo/studio-kit. */
export const gameTypes = [game, team, roleCard, wireCard]
