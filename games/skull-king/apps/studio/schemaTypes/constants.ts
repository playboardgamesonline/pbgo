// Plain data, no Sanity import: read by the schema, by the seed script (games/skull-king/content) and by its tests.

/**
 * The four suits of the suited cards, in the order of the booklet's contents (p. 3): Parrot (green), Pirate Map (purple), Treasure Chest (yellow) and Jolly Roger (black), the trump suit (p. 8). A suit is a
 * category players see on the table, so it is a list of its own in the Studio (`suit`), and a suited card picks its suit by key. The key is the word of the owner's file names (`CARD_PARROT_01.png`,
 * `PICTOGRAM_JOLLY_ROGER.png`), the same in Sanity, in the art and in the engine: append only, never rename. Which suit is trump is a rule, the engine's.
 */
export const SUIT_KEYS = ["parrot", "map", "chest", "jolly-roger"] as const
export type SuitKey = (typeof SUIT_KEYS)[number]

/** What the Studio lists a suit under: its English name, the booklet's (p. 3). */
export const SUITS: { title: string; value: SuitKey }[] = [
  { title: "Parrot", value: "parrot" },
  { title: "Pirate Map", value: "map" },
  { title: "Treasure Chest", value: "chest" },
  { title: "Jolly Roger", value: "jolly-roger" },
]

/** The numbers printed on the suited cards, 1 to 14: one card of each number in each suit, 56 cards (p. 3). */
export const NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14] as const
export type CardNumber = (typeof NUMBERS)[number]

/** What the Studio lists a number under: the figure printed on the card. */
export const NUMBER_CHOICES: { title: string; value: CardNumber }[] = NUMBERS.map((number) => ({ title: String(number), value: number }))

/**
 * The special cards of the base game (p. 3: 5 Pirates, the Tigress, the Skull King, 2 Mermaids and 5 Escapes), one document per face: the five Pirates and the two Mermaids each have a picture and a name of
 * their own (the Pirates are named on p. 18, the Mermaids on the banners of their faces), and the five Escapes share one face. The key is the owner's file name without its `CARD_` (`CARD_PIRATE_ROSIE.png`
 * is `pirate-rosie`), the same in Sanity, in the art and in the engine: append only, never rename. The title is how the Studio lists a card, its role in front of its own name; what a card does is the engine's.
 */
export const SPECIAL_CARD_KEYS = ["pirate-rosie", "pirate-bendt", "pirate-rascal", "pirate-juanita", "pirate-harry", "tigress", "skull-king", "mermaid-alyra", "mermaid-sirena", "escape"] as const
export type SpecialCardKey = (typeof SPECIAL_CARD_KEYS)[number]

export const SPECIAL_CARDS: { title: string; value: SpecialCardKey }[] = [
  { title: "Pirate: Rosie D’ Laney", value: "pirate-rosie" },
  { title: "Pirate: Bendt the Bandit", value: "pirate-bendt" },
  { title: "Pirate: Rascal of Roatan", value: "pirate-rascal" },
  { title: "Pirate: Juanita Jade", value: "pirate-juanita" },
  { title: "Pirate: Harry the Giant", value: "pirate-harry" },
  { title: "Tigress", value: "tigress" },
  { title: "Skull King", value: "skull-king" },
  { title: "Mermaid: Alyra", value: "mermaid-alyra" },
  { title: "Mermaid: Sirena", value: "mermaid-sirena" },
  { title: "Escape", value: "escape" },
]

/** The copies of each special card in the box (p. 3): one of each face, but the Escape, whose five cards share one. */
export const SPECIAL_COPIES: Record<SpecialCardKey, number> = {
  "pirate-rosie": 1,
  "pirate-bendt": 1,
  "pirate-rascal": 1,
  "pirate-juanita": 1,
  "pirate-harry": 1,
  tigress: 1,
  "skull-king": 1,
  "mermaid-alyra": 1,
  "mermaid-sirena": 1,
  escape: 5,
}

/**
 * The advanced cards of the optional rules (p. 3, pp. 16–17), in the order of the booklet's contents: they are taken out of the deck at setup (p. 5), and the rules spec leaves them out, so the engine does not
 * read them for now. They are a list of their own, kept with the owner's art for the day the advanced rules come. Keys as for the special cards: append only, never rename.
 */
export const ADVANCED_CARD_KEYS = ["loot", "kraken", "white-whale"] as const
export type AdvancedCardKey = (typeof ADVANCED_CARD_KEYS)[number]

export const ADVANCED_CARDS: { title: string; value: AdvancedCardKey }[] = [
  { title: "Loot", value: "loot" },
  { title: "Kraken", value: "kraken" },
  { title: "White Whale", value: "white-whale" },
]

/** The copies of each advanced card in the box (p. 3): two Loot cards, which share one face, one Kraken and one White Whale. */
export const ADVANCED_COPIES: Record<AdvancedCardKey, number> = { loot: 2, kraken: 1, "white-whale": 1 }

export const titleOf = (choices: { title: string; value: string | number }[], value: unknown) => choices.find((choice) => choice.value === value)?.title
