import type { OptionDefinitions, OptionValues } from "@pbgo/engine-kit"

/** The key of the one aid: the notes of the cards in view (the reading validated for p. 3). A helper of the lobby switches it under the same key. */
export const CLUE_NOTES = "clue-notes"

/**
 * The options of a table. They name no text: the words of an option, `option.<key>.label` and `option.<key>.help`, are written in the game's Sanity (Copy,
 * Options and scores).
 *
 * `clue-notes` is the one option, the aid of the reading validated for p. 3: each card in a hand shows, in view of every player, what the information told
 * about it. On by default, as validated; a table may switch it off, and then the log of the table alone keeps the information. The lobby offers it as a
 * helper of the same key in Hanabi's game of the platform's Sanity project (a helper's key is lowercase words joined by dashes). The expert variant (p. 8)
 * and the expansions of Grands Feux are out of the engine.
 */
export const OPTIONS: OptionDefinitions = {
  [CLUE_NOTES]: { type: "boolean", defaultValue: true },
}

/** Whether the table shows the notes of the cards: the option, on unless a table switched it off. */
export function notesShown(options: OptionValues): boolean {
  return options[CLUE_NOTES] !== false
}
