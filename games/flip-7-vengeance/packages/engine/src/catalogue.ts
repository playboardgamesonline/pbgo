/**
 * The cards of Flip 7: With a Vengeance, as data. The shape is Flip 7's (`games/flip-7/packages/engine/src/catalogue.ts`), the cards are this
 * game's (booklet pp. 2–3).
 *
 * - `CARDS`: every face of the game, by key. The keys are a contract: they are also the keys of the cards in the Studio (`number-7` is the card
 *   `7` of its Number list, `engineKeyOf` of `apps/studio/schemaTypes/constants.ts`), what a `CardFace` says and what the art files are named
 *   after. Append only, never rename.
 * - `DECK`: the box, how many copies of each face: 108 cards.
 * - `CATALOGUE`: every card of the box, one after the other, by face. A card is its index in it; it is never stored (lean state, PLT-45): the
 *   state holds the opaque id each index holds.
 *
 * The rules read the `kind` of a card, its `value` and its `effect`, never its key. The kinds are the Studio's four categories of cards.
 */

/** What an Action card does once it is played (p. 10). */
export type ActionEffect = "just-one-more" | "flip-four" | "swap" | "steal" | "discard"

/** What a Special Number card does while it is in a line (pp. 8–9). */
export type SpecialEffect = "zero" | "unlucky-7" | "lucky-13"

/**
 * What a card is, for the rules.
 * - `number`: worth its value. A second one of the same value in a line is a bust; seven in a line are a Flip 7.
 * - `special`: a Number card worth its value, for the bust, the Flip 7 and the score, with an effect of its own (The Zero, the Unlucky 7, the Lucky 13).
 * - `modifier`: the sum of the Number cards of the line it is in is divided by `divide`, rounded down, then lowered by `minus`. No Number card:
 *   it counts for no Flip 7 and nobody busts on it.
 * - `action`: Just One More!, Flip Four!, Swap, Steal or Discard (see `ActionEffect`), used once.
 */
export type CardType =
  | { kind: "number"; value: number }
  | { kind: "special"; value: number; effect: SpecialEffect }
  | { kind: "modifier"; minus: number; divide: number }
  | { kind: "action"; effect: ActionEffect }

/** Every face of the game. The order is the one of the Studio's lists: the numbers, the special numbers, the action cards, the modifiers. */
export const CARDS = {
  "number-1": { kind: "number", value: 1 },
  "number-2": { kind: "number", value: 2 },
  "number-3": { kind: "number", value: 3 },
  "number-4": { kind: "number", value: 4 },
  "number-5": { kind: "number", value: 5 },
  "number-6": { kind: "number", value: 6 },
  "number-7": { kind: "number", value: 7 },
  "number-8": { kind: "number", value: 8 },
  "number-9": { kind: "number", value: 9 },
  "number-10": { kind: "number", value: 10 },
  "number-11": { kind: "number", value: 11 },
  "number-12": { kind: "number", value: 12 },
  "number-13": { kind: "number", value: 13 },
  zero: { kind: "special", value: 0, effect: "zero" },
  "unlucky-7": { kind: "special", value: 7, effect: "unlucky-7" },
  "lucky-13": { kind: "special", value: 13, effect: "lucky-13" },
  "just-one-more": { kind: "action", effect: "just-one-more" },
  "flip-four": { kind: "action", effect: "flip-four" },
  swap: { kind: "action", effect: "swap" },
  steal: { kind: "action", effect: "steal" },
  discard: { kind: "action", effect: "discard" },
  "minus-2": { kind: "modifier", minus: 2, divide: 1 },
  "minus-4": { kind: "modifier", minus: 4, divide: 1 },
  "minus-6": { kind: "modifier", minus: 6, divide: 1 },
  "minus-8": { kind: "modifier", minus: 8, divide: 1 },
  "minus-10": { kind: "modifier", minus: 10, divide: 1 },
  "divide-2": { kind: "modifier", minus: 0, divide: 2 },
} as const satisfies Record<string, CardType>

export type CardKey = keyof typeof CARDS
export type CardKind = CardType["kind"]

/** `copies` cards of the face `type`. */
export type DeckEntry = { type: CardKey; copies: number }

/** Copies of a plain Number card: as many as its value, but six 7s and twelve 13s, the Unlucky 7 and the Lucky 13 being the seventh 7 and the thirteenth 13 (p. 2). */
const numberCopies = (value: number) => (value === 7 ? 6 : value === 13 ? 12 : value)

/**
 * The 108 cards of the box (pp. 2–3): 89 plain Number cards from 1 to 13, the three Special Number cards once each, the five Action cards twice
 * each, and the six Modifier cards once each.
 */
export const DECK = [
  ...Array.from({ length: 13 }, (_, i) => ({ type: `number-${i + 1}` as CardKey, copies: numberCopies(i + 1) })),
  { type: "zero", copies: 1 },
  { type: "unlucky-7", copies: 1 },
  { type: "lucky-13", copies: 1 },
  { type: "just-one-more", copies: 2 },
  { type: "flip-four", copies: 2 },
  { type: "swap", copies: 2 },
  { type: "steal", copies: 2 },
  { type: "discard", copies: 2 },
  { type: "minus-2", copies: 1 },
  { type: "minus-4", copies: 1 },
  { type: "minus-6", copies: 1 },
  { type: "minus-8", copies: 1 },
  { type: "minus-10", copies: 1 },
  { type: "divide-2", copies: 1 },
] as const satisfies readonly DeckEntry[]

/** The face of each card of the box, by catalogue index: the entries of `DECK`, each `copies` times. */
export const CATALOGUE: readonly CardKey[] = DECK.flatMap(({ type, copies }) => Array.from({ length: copies }, () => type))

/** The rules of a face. A key that is not one is a mistake of the caller, not of a player. */
export function cardType(key: string): CardType {
  const type: CardType | undefined = Object.hasOwn(CARDS, key) ? CARDS[key as CardKey] : undefined
  if (type === undefined) throw new RangeError(`Unknown card face "${key}"`)
  return type
}

/** The value of a Number card, a Special Number card included; `null` for a Modifier or an Action card. */
export function numberValue(card: CardType): number | null {
  return card.kind === "number" || card.kind === "special" ? card.value : null
}

/** Whether a card is the Special Number card of that effect. */
export function isSpecial(card: CardType, effect: SpecialEffect): boolean {
  return card.kind === "special" && card.effect === effect
}
