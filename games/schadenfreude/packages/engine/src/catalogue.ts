/** The box as data (docs/games/schadenfreude/rules.md): 48 number cards in four suits and the two Jesters, which are wild. */

export const SUITS = ["dagger", "potion", "axe", "helm"] as const
export type Suit = (typeof SUITS)[number]

/** The values of a suit, the lowest first: there is no zero */
export const VALUES = [-3, -2, -1, 1, 2, 3, 4, 5, 6, 7, 8, 9] as const
export type SuitValue = (typeof VALUES)[number]

/** The two Jesters: the 0 and the 10. They follow any suit */
export const JESTERS = [0, 10] as const
export type JesterValue = (typeof JESTERS)[number]

/** A card is named by what it is: no two are the same, and a card is only ever shown with its face, so its name is its id. `dagger:-3`, `jester:10` */
export type CardId = `${Suit}:${SuitValue}` | `jester:${JesterValue}`

/** A card as the rules and the views read it; `suit` is null for a Jester */
export type Card = { id: CardId; suit: Suit | null; value: number }

export const CATALOGUE: readonly Card[] = [
  ...SUITS.flatMap((suit) => VALUES.map((value): Card => ({ id: `${suit}:${value}`, suit, value }))),
  ...JESTERS.map((value): Card => ({ id: `jester:${value}`, suit: null, value })),
]

const BY_ID = new Map<string, Card>(CATALOGUE.map((card) => [card.id, card]))

/** The card an id names. An id that names none is a bug of the engine: what a client sends is looked for in the hand first */
export function cardOf(id: CardId): Card {
  const card = BY_ID.get(id)
  if (card === undefined) throw new RangeError(`There is no card ${id}`)
  return card
}

export const isJester = (id: CardId): boolean => cardOf(id).suit === null

/** At three players the -2, the -1 and the 9 of each suit stay in the box: 38 cards */
const OUT_AT_THREE: readonly number[] = [-2, -1, 9]

/** The cards a table of `players` plays with, in the order of the catalogue */
export const deckFor = (players: number): CardId[] => CATALOGUE.filter((card) => players > 3 || card.suit === null || !OUT_AT_THREE.includes(card.value)).map((card) => card.id)

/** The cards dealt to each player: 12 at three and four players (two are set aside), 10 at five */
export const handSizeFor = (players: number): number => (players === 5 ? 10 : 12)
