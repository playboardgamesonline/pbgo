import { building } from "./building"
import { game } from "./game"
import { role } from "./role"

/** The game's own types: the characters, the buildings and the `game` pictures. `settings`, `audio`, `texts` and `interface` are the shared ones of @pbgo/studio-kit. */
export const gameTypes = [game, role, building]
