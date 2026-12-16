// Plain data, no Sanity import: read by the schema, by the seed script (games/odin/content) and by its tests.

/**
 * The six colours of the 54 cards (the rules spec, docs/games/odin/rules.md). The rulebook names none: the keys are the colours of the owner's card files (`CARD_<COLOUR>_<1-9>.png`),
 * in the order the files sort in. A colour is a category players see on the table, so it is a list of its own in the Studio (`color`), and a card picks its colour by key.
 * The key is the stable id of a colour, the same in Sanity, in the art file names and in the engine: append only, never rename.
 */
export const COLOR_KEYS = ["black", "blue", "green", "orange", "pink", "red"] as const
export type ColorKey = (typeof COLOR_KEYS)[number]

/** What the Studio lists a colour under: its English name, the word of the owner's card files. */
export const COLORS: { title: string; value: ColorKey }[] = [
  { title: "Black", value: "black" },
  { title: "Blue", value: "blue" },
  { title: "Green", value: "green" },
  { title: "Orange", value: "orange" },
  { title: "Pink", value: "pink" },
  { title: "Red", value: "red" },
]

/** The numbers printed on the cards, 1 to 9: one card of each number in each colour, 54 cards (rulebook, p. 1). */
export const NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const
export type CardNumber = (typeof NUMBERS)[number]

export const titleOf = (choices: { title: string; value: string }[], value: unknown) => choices.find((choice) => choice.value === value)?.title

/**
 * The cards of the expansions, each the only card its expansion adds to the deck (its own rules sheet): Thor's Hammer (`odin-thors-hammer`) and the Grumpy Goat (`odin-grumpy-goat`). The key is the `_id` of the card's document and the engine's
 * key of the card (`SPECIALS` of `@odin/engine`); append only, never rename.
 */
export const SPECIAL_KEYS = ["card-thor", "card-goat"] as const
export type SpecialKey = (typeof SPECIAL_KEYS)[number]

/** What the Studio lists a card of an expansion under: its English name, the one of its rules sheet. */
export const SPECIALS: { title: string; value: SpecialKey }[] = [
  { title: "Thor's Hammer", value: "card-thor" },
  { title: "Grumpy Goat", value: "card-goat" },
]
