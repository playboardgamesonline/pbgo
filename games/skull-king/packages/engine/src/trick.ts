import { type TrickPlay, type TrickRules, ledSuit, playableCards, trickWinner } from "@pbgo/engine-kit"
import { type CardType, type Suit, TRUMP } from "./catalogue"
import { type Declaration, type Role, bonusOf, roleOf } from "./scoring"

/**
 * The rules of a trick (booklet, pp. 4, 7–11), on the kit's tricks: pure functions of the cards played, never of a state. A card played is read as what it is (`CardType`) and, for the Tigress, what her
 * player declared (`as`).
 *
 * The kit's helpers name a player by id and carry a card; here the "card" the kit is given is the play itself, and the player its index in the trick, so that Graybeard's ghost, who is no player, and the
 * Tigress's declaration ride along (see Friction in the game's notes).
 */

/** A card played, as the rules of a trick read it. */
export type Played = { type: CardType; as?: Declaration }

/** What a card played is in its trick. */
export const playedRole = (played: Played): Role => roleOf(played.type, played.as)

/** The suit of a card played, `null` for a special card: it belongs to no suit (p. 10). */
const suitOf = (played: Played): Suit | null => (played.type.kind === "suited" ? played.type.suit : null)

/** The rank of a card played in its suit: its number. */
const rankOf = (played: Played): number => (played.type.kind === "suited" ? played.type.number : 0)

/**
 * How the special cards rank against each other and against the suited cards (pp. 10–11): an escape loses to every card, a suited card to every character card, a Mermaid to a Pirate, a Pirate to the
 * Skull King. Two cards of one rank keep the first played (two Pirates, two Mermaids, two escapes). Two suited cards are left to the kit's usual rules: the trump beats the other suits, a card of the lead
 * suit is beaten by a higher one of it, and a card of another standard suit never wins (pp. 8–9).
 */
const ORDER: Readonly<Record<Role, number>> = { escape: 0, suited: 1, mermaid: 2, pirate: 3, "skull-king": 4 }

/**
 * The rules of a trick for the kit's `trickWinner`. The order above holds between any two cards but one pair: the Mermaid takes the Skull King, who takes the Pirates, who take the Mermaid. A trick that
 * holds the Skull King and a Mermaid therefore goes to its first Mermaid whatever else it holds and whatever the order of play (p. 10, the note), which no comparison of two cards can say: `decide`.
 */
export const TRICK_RULES: TrickRules<Played> = {
  suitOf,
  rankOf,
  trump: TRUMP,
  beats: (card, winning) => {
    const [mine, theirs] = [playedRole(card), playedRole(winning)]
    if (mine === "suited" && theirs === "suited") return undefined
    return ORDER[mine] > ORDER[theirs]
  },
  decide: (plays) => {
    const mermaid = plays.find((play) => playedRole(play.card) === "mermaid")
    return mermaid !== undefined && plays.some((play) => playedRole(play.card) === "skull-king") ? mermaid : undefined
  },
}

/** The plays as the kit's helpers take them: each tagged with its index in the trick. */
const tagged = (plays: readonly Played[]): TrickPlay<Played>[] => plays.map((card, index) => ({ playerId: String(index), card }))

/**
 * The index of the card that wins `plays` (pp. 8–11): the first Mermaid when the trick holds the Skull King and a Mermaid; else the Skull King; else the first Pirate, the Tigress played as a Pirate
 * included; else the first Mermaid; else the highest Jolly Roger; else the highest card of the lead suit; and the first card when every card is an escape. Throws a `RangeError` for a trick with no card.
 */
export function winnerIndex(plays: readonly Played[]): number {
  return Number(trickWinner(tagged(plays), TRICK_RULES).playerId)
}

/**
 * The lead suit of a trick (pp. 4, 11): the first card that is not an escape plays the part of the lead. A suited card sets its suit; a character card leaves the trick with no lead suit, whether it leads
 * or comes first after escapes (reading 2); while every card is an escape the lead is still to be set. The kit's `ledSuit` would read a character card as it reads an escape, a card with no suit that leaves
 * the lead to the next one, so it is given the plays up to the first card that is not an escape.
 */
export function leadOf(plays: readonly Played[]): Suit | null {
  const first = plays.findIndex((played) => playedRole(played) !== "escape")
  if (first < 0) return null
  return ledSuit(tagged(plays.slice(0, first + 1)), suitOf) as Suit | null
}

/**
 * The cards of `hand` a player may play to a trick whose lead suit is `led` (pp. 7–8, 10): a player who plays a suited card plays the lead suit when they hold one, the Jolly Roger included when it is led; a
 * special card may be played on any turn; a hand with none of the lead suit, or a trick with no lead suit, may play any card. `typeOf` reads a card of the hand.
 */
export function playable<Card>(hand: readonly Card[], led: Suit | null, typeOf: (card: Card) => CardType): Card[] {
  return playableCards(hand, led, {
    suitOf: (card) => {
      const type = typeOf(card)
      return type.kind === "suited" ? type.suit : null
    },
    free: (card) => typeOf(card).kind === "special",
  })
}

/**
 * The cards of a complete trick that earn its taker a bonus (p. 13), as indexes of `plays`: the 14s, whoever played them, and the character cards captured by the card that won (a Mermaid by a Pirate, a Pirate
 * by the Skull King, the Skull King by a Mermaid). The card that won is not captured by itself.
 */
export function capturesOf(plays: readonly Played[]): number[] {
  const winner = playedRole(plays[winnerIndex(plays)]!)
  return plays.flatMap((played, index) => (bonusOf(played.type, playedRole(played), winner) > 0 ? [index] : []))
}

/** The bonus of the cards a trick captures, which its taker scores when they made their bid exactly (p. 13). */
export function bonusOfTrick(plays: readonly Played[]): number {
  const winner = playedRole(plays[winnerIndex(plays)]!)
  return plays.reduce((sum, played) => sum + bonusOf(played.type, playedRole(played), winner), 0)
}
