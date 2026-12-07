import { color } from "./color"
import { colorCard } from "./colorCard"
import { game } from "./game"
import { rocketCard } from "./rocketCard"
import { taskCard } from "./taskCard"
import { taskToken } from "./taskToken"
import { texts } from "./texts"

/**
 * The Crew's own types: the `game` pictures, the `texts` with the words of the board (it replaces the shared one: `texts.ts`), the `color` list (the category of the color cards and of the task cards) and the lists of the pieces the box names (p. 2): the color
 * cards, the rocket cards, the task cards and the task tokens. `settings`, `interface` and `audio` are the shared ones of @pbgo/studio-kit.
 */
export const gameTypes = [game, texts, color, colorCard, rocketCard, taskCard, taskToken]
