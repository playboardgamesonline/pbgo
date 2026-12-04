// Plain data, no Sanity import: read by the schema, by the seed script (games/trio/content) and by its tests.

/**
 * The numbers printed on the 36 cards, 1 to 12, three cards of each (the rules spec, docs/games/trio/rules.md, Components). One kind of card, so one document type and one list in the Studio (`card`):
 * one document per number, its three copies sharing one face. The number is the identity of a card, the same in Sanity, in the art and in the engine: append only, never renumber.
 */
export const NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const
export type CardNumber = (typeof NUMBERS)[number]

/** The copies of each number in the box: three, a trio (rulebook p. 1: 36 cards, a trio being three identical cards). */
export const COPIES = 3

/** What the Studio lists a number under: the figure printed on the card. */
export const NUMBER_CHOICES: { title: string; value: CardNumber }[] = NUMBERS.map((number) => ({ title: String(number), value: number }))
