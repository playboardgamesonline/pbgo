import { CATALOGUE, type CardType, TOP_NUMBER, TRUMP } from "./catalogue"

/**
 * What a round is worth. Pure functions of the bids, the tricks and the cards, never of a state (pp. 12–13).
 *
 * A round is scored in two parts: the bid points, which every player scores, and the bonus of the cards captured, which only a player who made their bid exactly scores. A bonus belongs to a card
 * taken in a trick, whoever played it, and some of them depend on the card that won the trick: what a card is in a trick is its `Role` (the Tigress being what its player declared).
 */

/** The rounds of a game (pp. 3, 6): one card in the first, ten in the tenth. A tie for the highest total after them plays another round, with the cards of the tenth (p. 11, reading 4). */
export const ROUNDS = 10

/** The most cards a round deals to each hand: those of the tenth round (p. 5). */
export const MOST_CARDS = 10

/**
 * The cards dealt to each hand in `round` when `hands` hands are dealt (pp. 4–5): the number of the round, never more than ten (an extra round after a tie deals those of the tenth), and never more than
 * the 70 cards allow each hand: eight at eight players, in rounds 9 and 10. At two players three hands are dealt, Graybeard's ghost's being the third (p. 15).
 */
export function cardsFor(round: number, hands: number): number {
  if (!Number.isInteger(round) || round < 1) throw new RangeError(`A round is a whole number from 1, got ${String(round)}`)
  if (!Number.isInteger(hands) || hands < 1) throw new RangeError(`A deal has one hand at least, got ${String(hands)}`)
  return Math.min(round, MOST_CARDS, Math.floor(CATALOGUE.length / hands))
}

/** What the Tigress is declared as when she is played (p. 10). */
export const DECLARATIONS = ["pirate", "escape"] as const
export type Declaration = (typeof DECLARATIONS)[number]

/**
 * What a card is in a trick: a suited card, an escape (an Escape card, or the Tigress played as one), a Mermaid, a Pirate (the Tigress played as one included) or the Skull King (pp. 8–11). The
 * character cards are the last three (p. 11).
 */
export type Role = "escape" | "suited" | "mermaid" | "pirate" | "skull-king"

/** What `card` is in a trick, the Tigress as `as` declares her: an Escape unless she is declared a Pirate, which is what Graybeard's ghost's Tigress always is (p. 15). */
export function roleOf(card: CardType, as?: Declaration): Role {
  if (card.kind === "suited") return "suited"
  if (card.role === "tigress") return as === "pirate" ? "pirate" : "escape"
  return card.role
}

/** A Mermaid, a Pirate or the Skull King: a character card that leads leaves the trick with no lead suit (p. 11). */
export const isCharacter = (role: Role): boolean => role === "mermaid" || role === "pirate" || role === "skull-king"

/** The bonus points of the cards captured (p. 13). */
export const BONUS = {
  /** Each 14 of Parrot, Pirate Map or Treasure Chest */
  standard14: 10,
  /** The 14 of Jolly Roger */
  trump14: 20,
  /** Each Mermaid taken by a Pirate */
  mermaidByPirate: 20,
  /** Each Pirate taken by the Skull King, the Tigress played as a Pirate included (reading 5) */
  pirateByKing: 30,
  /** The Skull King taken by a Mermaid */
  kingByMermaid: 40,
} as const

/**
 * The bonus that `card`, played as `role`, earns the player who took its trick, when the trick was won by a card of the role `winner` (p. 13): a 14, whoever played it and whatever won; a Mermaid taken
 * by a Pirate; a Pirate taken by the Skull King; the Skull King taken by a Mermaid. Every other capture earns nothing, the card that won the trick included (it is not captured by itself), and so does the
 * Tigress played as an Escape (the FAQ).
 */
export function bonusOf(card: CardType, role: Role, winner: Role): number {
  if (card.kind === "suited") return card.number === TOP_NUMBER ? (card.suit === TRUMP ? BONUS.trump14 : BONUS.standard14) : 0
  if (role === "mermaid" && winner === "pirate") return BONUS.mermaidByPirate
  if (role === "pirate" && winner === "skull-king") return BONUS.pirateByKing
  if (role === "skull-king" && winner === "mermaid") return BONUS.kingByMermaid
  return 0
}

/**
 * The bid points of a round (p. 12). A bid of 1 or more: +20 for each trick taken when they are exactly the bid, else −10 for each trick of difference. A bid of 0: +10 for each card dealt to each hand that
 * round when no trick is taken, else −10 for each, however many were taken.
 */
export function bidPoints(bid: number, tricks: number, cards: number): number {
  if (bid === 0) return tricks === 0 ? 10 * cards : -10 * cards
  return tricks === bid ? 20 * bid : -10 * Math.abs(tricks - bid)
}

/** The bonus a player scores for the round: the bonus of the cards they captured when they made their bid exactly, nothing otherwise (p. 13). */
export function scoredBonus(bid: number, tricks: number, captured: number): number {
  return tricks === bid ? captured : 0
}

/** The round points: the bid points and the bonus scored (p. 14). They add to a running total that can go below zero. */
export function roundPoints(bid: number, tricks: number, cards: number, captured: number): number {
  return bidPoints(bid, tricks, cards) + scoredBonus(bid, tricks, captured)
}
