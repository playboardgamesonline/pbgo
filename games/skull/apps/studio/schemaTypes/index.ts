import { discSet } from "./disc-set"
import { game } from "./game"
import { texts } from "./texts"

/** Skull's own types: the pictures of the table, the `texts` with the words of the board (it replaces the shared one) and the six sets of discs. The others are the shared ones of @pbgo/studio-kit */
export const gameTypes = [game, texts, discSet]
