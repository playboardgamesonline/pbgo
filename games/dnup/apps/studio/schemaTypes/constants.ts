// Plain data, no Sanity import: read by the schema, by the seed script (games/dnup/content) and by its tests.

/**
 * The 36 different cards of the 40, in the order of the owner's official card sheet (the rules spec, docs/games/dnup/rules.md, Components and its open point "The 40 cards"): one kind of card, so one
 * document type and one list in the Studio (`card`). Four of them come twice (`content/data/cards.ts`), and every copy shares its face.
 * The key is the simplest name a card has: its two values as the sheet draws them, the top one first, then its mark when it has one: `d2`, `d4` or `d5` for the setup symbol of 2, 4 or 5 dots, `star` for
 * the ★ (`2-4`, `3-4-d4`, `1-5-star`). It is the stable id of the card, the same in Sanity and in the names of the owner's files (`CARD_3_4_D4.svg` is the face of `3-4-d4`). Append only, never rename.
 */
export const CARD_KEYS = [
  "2-4",
  "3-4-d4",
  "3-4",
  "1-5-star",
  "2-5",
  "3-5-d4",
  "3-5",
  "4-5-d2",
  "1-6",
  "2-6-d4",
  "2-6",
  "3-6-d2",
  "3-6",
  "4-6",
  "1-7",
  "2-7-d4",
  "3-7",
  "4-7",
  "5-7",
  "7-6-d5",
  "7-6",
  "1-8-d4",
  "1-8",
  "2-8-d2",
  "3-8",
  "4-8",
  "5-8-d5",
  "5-8",
  "1-9-d4",
  "1-9",
  "2-9",
  "3-9",
  "4-9-d5",
  "1-10-d2",
  "2-10",
  "3-10-d5",
] as const
export type CardKey = (typeof CARD_KEYS)[number]

/** The setup symbol on the long sides of a card: none, or the 2, 4 or 5 dots that take the card out of the game at some numbers of players. */
export type SetupSymbol = "none" | "d2" | "d4" | "d5"

/** What the key of a card says: the value printed at the top of its face, the one at the bottom (upside down), its setup symbol and whether it carries the ★. */
export type CardFace = { top: number; bottom: number; setup: SetupSymbol; star: boolean }

export function faceOf(key: string): CardFace {
  const match = /^(\d+)-(\d+)(?:-(d2|d4|d5|star))?$/.exec(key)
  if (!match) throw new Error(`"${key}" is not the key of a card`)
  const [, top, bottom, mark] = match
  return { top: Number(top), bottom: Number(bottom), setup: mark === "d2" || mark === "d4" || mark === "d5" ? mark : "none", star: mark === "star" }
}

const DOTS: Record<SetupSymbol, string> = { none: "", d2: " · 2 dots", d4: " · 4 dots", d5: " · 5 dots" }

/** What the Studio lists a card under: its two values as the sheet draws them, its setup symbol and its star (`3/4 · 4 dots`, `1/5 ★`). */
export const CARD_CHOICES: { title: string; value: CardKey }[] = CARD_KEYS.map((key) => {
  const { top, bottom, setup, star } = faceOf(key)
  return { title: `${top}/${bottom}${DOTS[setup]}${star ? " ★" : ""}`, value: key }
})

/**
 * The four actions of a turn, in the order of the rulebook (p. 1), which letters them A to D: play a set, add 1 card to an opponent's set, take an opponent's set, rotate the hand. The key is the English
 * name the engine will give the action; the `game` document holds their pictograms, one field each.
 */
export const ACTION_KEYS = ["play", "add", "take", "rotate"] as const
export type ActionKey = (typeof ACTION_KEYS)[number]

export const titleOf = (choices: { title: string; value: string }[], value: unknown) => choices.find((choice) => choice.value === value)?.title
