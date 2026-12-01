// Plain data, no Sanity import: read by the schema, by the seed script (games/flip-7-vengeance/content) and by its tests.

/**
 * The 27 cards of the game come in four categories, and each category is a document type of its own: an editor looks for a 7 among the 13
 * numbers, not among 27 faces. Three are Flip 7's (number, action, modifier); the special number cards (The Zero, the Unlucky 7, the Lucky 13)
 * are a fourth, the only number cards named by words. The order is the one of the lists in the Studio.
 */
export const CATEGORY_KEYS = ["number", "special", "action", "modifier"] as const
export type CategoryKey = (typeof CATEGORY_KEYS)[number]

// The key of a card is the simplest name it has within its category, in the order of the booklet (pp. 2–3): a number is its figure, every
// other card a word. The key is the stable id of the card, the same in Sanity, in the art file names and in the engine's catalogue, which
// takes these keys on (a number is `number-<figure>` there, `engineKeyOf`). Append only, never rename. Every copy of a card shares one picture.

export const NUMBER_KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "10", "11", "12", "13"] as const
export const SPECIAL_KEYS = ["zero", "unlucky-7", "lucky-13"] as const
export const ACTION_KEYS = ["just-one-more", "flip-four", "swap", "steal", "discard"] as const
export const MODIFIER_KEYS = ["minus-2", "minus-4", "minus-6", "minus-8", "minus-10", "divide-2"] as const

export type NumberKey = (typeof NUMBER_KEYS)[number]
export type SpecialKey = (typeof SPECIAL_KEYS)[number]
export type ActionKey = (typeof ACTION_KEYS)[number]
export type ModifierKey = (typeof MODIFIER_KEYS)[number]
/** The keys of each category. */
export type KeyOf = { number: NumberKey; special: SpecialKey; action: ActionKey; modifier: ModifierKey }

type Choice<Key extends string> = { title: string; value: Key }

/**
 * What the Studio calls a category of cards: the name of its document type and the cards it lists, as titles and keys. The title of a card named
 * by words is its English name, as the booklet prints it; a number or a modifier is listed under the figure printed on it.
 */
export const CATEGORIES: { [C in CategoryKey]: { type: string; title: string; choices: Choice<KeyOf[C]>[] } } = {
  number: {
    type: "numberCard",
    title: "Number card",
    choices: NUMBER_KEYS.map((key) => ({ title: key, value: key })),
  },
  special: {
    type: "specialCard",
    title: "Special number card",
    choices: [
      { title: "The Zero", value: "zero" },
      { title: "Unlucky 7", value: "unlucky-7" },
      { title: "Lucky 13", value: "lucky-13" },
    ],
  },
  action: {
    type: "actionCard",
    title: "Action card",
    choices: [
      { title: "Just One More", value: "just-one-more" },
      { title: "Flip Four", value: "flip-four" },
      { title: "Swap", value: "swap" },
      { title: "Steal", value: "steal" },
      { title: "Discard", value: "discard" },
    ],
  },
  modifier: {
    type: "modifierCard",
    title: "Modifier card",
    choices: [
      { title: "−2", value: "minus-2" },
      { title: "−4", value: "minus-4" },
      { title: "−6", value: "minus-6" },
      { title: "−8", value: "minus-8" },
      { title: "−10", value: "minus-10" },
      { title: "÷2", value: "divide-2" },
    ],
  },
}

/** The categories whose cards are named by words, and so carry a name in the four languages: a number or a modifier is named by its figure, which its key says. */
export const NAMED_CATEGORIES: readonly CategoryKey[] = ["special", "action"]

/** The key the engine's catalogue uses for a card: it names the numbers `number-<figure>` and keeps the others as they are, as Flip 7's does. */
export const engineKeyOf = (category: CategoryKey, key: string) => (category === "number" ? `number-${key}` : key)

export const titleOf = (choices: { title: string; value: string }[], value: unknown) => choices.find((choice) => choice.value === value)?.title
