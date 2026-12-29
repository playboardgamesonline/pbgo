import type { DiscType } from "@skull/engine"
import type { Vocabulary } from "./words"

/** A disc in a sentence */
export const discName = (words: Vocabulary, type: DiscType): string => (type === "skull" ? words.discSkull : words.discFlower)
