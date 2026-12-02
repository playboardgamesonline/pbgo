/**
 * The cards of Trio, as data (Cocktail Games' 2023 leaflet, p. 1, and the faces of the cards; the rules spec, `docs/games/trio/rules.md`, Components).
 *
 * - `NUMBERS` and `COPIES`: the twelve numbers printed on the cards, three cards of each, a trio being three identical cards. The number is the identity of a card,
 *   the same in the engine, in the Studio (`NUMBERS` of `apps/studio/schemaTypes/constants.ts`, the documents `card-1` to `card-12`) and in the art: append
 *   only, never renumber. `content/parity/engine.test.ts` of the binding keeps both sides equal.
 * - `CATALOGUE`: the 36 cards of the box, number by number. A card is its index here; it is never stored (lean state): the state holds the opaque id each
 *   index holds.
 * - `CONNECTED`: the eight pairs of numbers the bottom corners of the cards print, which the Spicy mode reads.
 * - `dealOf`: how many cards each hand and the middle get, by number of players (p. 2).
 *
 * The rules read the number of a card, never its index.
 */

/** The numbers 1 to 12 (p. 1). */
export const NUMBERS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const
export type CardNumber = (typeof NUMBERS)[number]

/** The copies of each number: three, a trio (p. 1). */
export const COPIES = 3

/** The number whose trio wins the game in either mode, whatever the others hold (pp. 1, 5). */
export const SEVEN: CardNumber = 7

/** The trios that win the Simple mode (p. 1). */
export const TRIOS_TO_WIN = 3

/** The 36 cards of the box, number by number, each number its three copies: a card is its index here. */
export const CATALOGUE: readonly CardNumber[] = NUMBERS.flatMap((number) => Array.from({ length: COPIES }, () => number))

/**
 * The connected numbers, as the bottom corners of the cards print them (p. 1: "the 2 and 5 trios, or the 2 and 9 trios"): each pair is printed on both of its
 * cards, so a link goes both ways. The 7 is connected to none.
 */
export const CONNECTED: readonly (readonly [CardNumber, CardNumber])[] = [
  [1, 6],
  [1, 8],
  [2, 5],
  [2, 9],
  [3, 4],
  [3, 10],
  [4, 11],
  [5, 12],
]

/** The numbers connected to `number`, lowest first. */
export function connectedTo(number: CardNumber): CardNumber[] {
  return CONNECTED.flatMap(([a, b]) => (a === number ? [b] : b === number ? [a] : [])).sort((x, y) => x - y)
}

/** Whether two numbers are connected (p. 1). A number is not connected to itself. */
export function areConnected(a: CardNumber, b: CardNumber): boolean {
  return CONNECTED.some(([x, y]) => (x === a && y === b) || (x === b && y === a))
}

/** The cards of each hand and of the middle at 3 to 6 players (p. 2): every card of the box is in play at every table. */
const DEALS: readonly { players: number; hand: number; middle: number }[] = [
  { players: 3, hand: 9, middle: 9 },
  { players: 4, hand: 7, middle: 8 },
  { players: 5, hand: 6, middle: 6 },
  { players: 6, hand: 5, middle: 6 },
]

/** The deal of a table: the cards of each hand and of the middle. A table the leaflet does not seat is a bug of the caller (`setup` refuses it first). */
export function dealOf(players: number): { hand: number; middle: number } {
  const found = DEALS.find((row) => row.players === players)
  if (found === undefined) throw new RangeError(`The leaflet deals no table of ${players} players`)
  return { hand: found.hand, middle: found.middle }
}
