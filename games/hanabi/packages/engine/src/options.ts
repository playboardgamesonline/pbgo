import type { OptionDefinitions, OptionValues } from "@pbgo/engine-kit"
import { BASE_COLORS, type Color } from "./catalogue"

/** The key of the one aid: the notes of the cards in view (the reading validated for p. 3). A helper of the lobby switches it under the same key. */
export const CLUE_NOTES = "clue-notes"

/**
 * The keys of the three expansions of Hanabi Grands Feux (its rulebook, pp. 9–11): the slugs of their `expansion` documents in the platform's Sanity project,
 * so that the lobby offers each as a card to tick and the table keeps it as an option of the same key (`engineOptionsOf`).
 */
export const AVALANCHE = "hanabi-avalanche-of-colors"
export const BLACK_POWDER = "hanabi-black-powder"
export const FLAMBOYANTS = "hanabi-5-flamboyants"

/**
 * The options of a table. They name no text: the words of an option, `option.<key>.label` and `option.<key>.help`, are written in the game's Sanity (Copy,
 * Options and scores); the words of an expansion are its card in the platform's catalog.
 *
 * - `clue-notes`, the aid of the reading validated for p. 3: each card in a hand shows, in view of every player, what the information told about it. On by
 *   default, as validated; a table may switch it off, and then the log of the table alone keeps the information. The lobby offers it as a helper of the
 *   same key in Hanabi's game of the platform's Sanity project.
 * - The three expansions, each a module of the game (`extension`), off by default. They combine freely (Grands Feux, p. 11: "vous pouvez éventuellement
 *   combiner les trois extensions"): Avalanche of Colors adds the multicolor firework, Black Powder the black one, 5 Flamboyants the bonus tiles.
 *
 * The expert variant (p. 8) is out of the engine: the platform's catalog has no card for it.
 */
export const OPTIONS: OptionDefinitions = {
  [CLUE_NOTES]: { type: "boolean", defaultValue: true },
  [AVALANCHE]: { type: "boolean", group: "extension", defaultValue: false },
  [BLACK_POWDER]: { type: "boolean", group: "extension", defaultValue: false },
  [FLAMBOYANTS]: { type: "boolean", group: "extension", defaultValue: false },
}

/** Whether the table shows the notes of the cards: the option, on unless a table switched it off. */
export function notesShown(options: OptionValues): boolean {
  return options[CLUE_NOTES] !== false
}

/** Whether the table plays Avalanche of Colors: the multicolor cards and their firework (Grands Feux, p. 9). */
export const playsAvalanche = (options: OptionValues): boolean => options[AVALANCHE] === true

/** Whether the table plays Black Powder: the black cards and their firework, built from 5 down to 1 (Grands Feux, p. 10). */
export const playsBlackPowder = (options: OptionValues): boolean => options[BLACK_POWDER] === true

/** Whether the table plays 5 Flamboyants: a bonus tile turned in place of the blue token of a complete firework (Grands Feux, p. 11). */
export const playsFlamboyants = (options: OptionValues): boolean => options[FLAMBOYANTS] === true

/** The colours of a table, in the order of `COLORS`: the five of the base game, then the multicolor one and the black one when it plays their expansion. */
export function colorsInPlay(options: OptionValues): Color[] {
  return [...BASE_COLORS, ...(playsAvalanche(options) ? (["multi"] as const) : []), ...(playsBlackPowder(options) ? (["black"] as const) : [])]
}
