import { CARDS, type Declaration, type Face, type PlayerView, type Suit } from "@skull-king/engine"
import type { CardState } from "@pbgo/table"
import { fill, type Vocabulary } from "../../lib/words"
import type { BidKind } from "./layout"

/**
 * What the viewer does with the mouse, as plain data, so that the rules of it are tested without a browser. The engine decides and the board offers: the view says which cards of the hand may be played now (`me.playable`, so that following suit lives in the
 * engine only) and how many tricks may be bid (`cards`, the cards dealt this round), and the board never sends a move the engine would refuse. A choice between objects is made by pressing the objects: a number of the bid cards across the middle of the table
 * is pressed to bid it (p. 6), and a card of the hand to play it (p. 7). The Tigress is the one card that asks more: pressed, she is picked, and the two buttons beside the hand say what she is played as, a Pirate or an Escape (p. 10). Nobody presses the deal: the
 * board of the next dealer sends it by itself once the round that ended has been seen (`game.tsx`).
 */

/** What the viewer has picked: the Tigress, by her id, while they say what she is played as; nothing otherwise */
export type Choice = { tigress: number | null }

export const NO_CHOICE: Choice = { tigress: null }

/**
 * What the board offers now.
 * - `none`: nothing to do (not the viewer's move, a spectator, the game over).
 * - `bid`: the bids are open and the viewer may bid, or bid again, any number from 0 to `max` (the cards dealt: reading 3); `bid` is the one they made, `null` before.
 * - `play`: it is the viewer's turn in a trick: `playable` are the ids of the cards they may play, `led` the lead suit (`null`: none yet, escapes only, or a character card that leads).
 * - `ahead`: another player plays, in a trick the viewer has not played to yet: a card can be picked now, and is played when their turn comes (`usePlayAhead`). `cards` are the ones that can be: not the Tigress, who asks what she is played as.
 * - `deal`: the round is scored and the viewer deals the next one, which the board does by itself.
 */
export type Step = { kind: "none" } | { kind: "bid"; max: number; bid: number | null } | { kind: "play"; playable: readonly number[]; led: Suit | null } | { kind: "ahead"; cards: readonly number[] } | { kind: "deal" }

/** What the board offers the viewer, in the view as it is */
export function stepOf(view: PlayerView): Step {
  const { me, phase } = view
  if (!me) return { kind: "none" }
  switch (phase.kind) {
    case "bid":
      return { kind: "bid", max: view.cards, bid: me.bid }
    case "play":
      if (phase.player === me.id) return { kind: "play", playable: me.playable, led: phase.led }
      if (view.trick.some((play) => play.playerId === me.id)) return { kind: "none" }
      return { kind: "ahead", cards: me.hand.filter((face) => !isTigress(face)).map((face) => face.id) }
    case "between":
      // the next round is dealt by the clock of the break; only a round that ended with no clock is still dealt by the next dealer's board
      return !phase.clock && phase.dealer === me.id ? { kind: "deal" } : { kind: "none" }
    case "over":
      return { kind: "none" }
  }
}

/** Whether a card is the Tigress, who is played as a Pirate or as an Escape */
export const isTigress = (face: Face) => face.type === "tigress"

/** The choice the view allows: the Tigress picked while she is still in the hand and may be played; nothing otherwise. A turn that passed ends what was picked */
export function validChoice(view: PlayerView, choice: Choice): Choice {
  if (choice.tigress === null) return choice
  const step = stepOf(view)
  return step.kind === "play" && step.playable.includes(choice.tigress) ? choice : NO_CHOICE
}

/** How a card of the viewer's hand stands: one they may play now can be pressed, one they may not is dark (it does not follow the lead suit), the Tigress picked stands lifted; nothing to do with it off their turn */
export function handState(step: Step, choice: Choice, face: Face, busy = false): CardState {
  if (busy || step.kind !== "play") return "base"
  if (choice.tigress === face.id) return "selected"
  return step.playable.includes(face.id) ? "interactive" : "disabled"
}

/** What the viewer sends, by the engine's actions, the id of the player left out (the platform puts the player in) */
export type ClientAction = { type: "bid"; amount: number } | { type: "play"; card: number; as?: Declaration } | { type: "deal" }

/** What pressing something does: it changes what is picked (`choose`), or it sends a move (`send`) */
export type Press = { kind: "choose"; choice: Choice } | { kind: "send"; action: ClientAction }

/** What pressing a card of the hand does on the viewer's turn: a card they may play is played; the Tigress is picked, or put back when she was; nothing for a card they may not play */
export function pressHand(step: Step, choice: Choice, face: Face): Press | null {
  if (step.kind !== "play" || !step.playable.includes(face.id)) return null
  if (isTigress(face)) return { kind: "choose", choice: { tigress: choice.tigress === face.id ? null : face.id } }
  return { kind: "send", action: { type: "play", card: face.id } }
}

/** What pressing one of the two buttons of the Tigress does: she is played as it says. Nothing while she is not picked */
export function pressDeclaration(step: Step, choice: Choice, as: Declaration): Press | null {
  if (step.kind !== "play" || choice.tigress === null) return null
  return { kind: "send", action: { type: "play", card: choice.tigress, as } }
}

/** What pressing a number of the bid cards does: it bids that number, or nothing when it is out of the range of the round or already the viewer's bid */
export function pressBid(step: Step, amount: number): Press | null {
  if (step.kind !== "bid" || amount < 0 || amount > step.max || amount === step.bid) return null
  return { kind: "send", action: { type: "bid", amount } }
}

/** The bid cards the viewer is given while they bid: the one that prints 0 to 4, the one that prints 5 to 9 once five can be bid, and the two face down that say ten once ten can (p. 6) */
export type BidCard = { kind: BidKind; first: number; count: number }

export function bidCardsOf(max: number): BidCard[] {
  return [
    { kind: "low" as const, first: 0, count: 5 },
    ...(max >= 5 ? [{ kind: "high" as const, first: 5, count: 5 }] : []),
    ...(max >= 10 ? [{ kind: "ten" as const, first: 10, count: 1 }] : []),
  ]
}

/** Which bid card and which band of it a bid is printed on: ten is the card face down, its one band */
export function bandOfBid(amount: number): { kind: BidCard["kind"]; band: number } {
  if (amount >= 10) return { kind: "ten", band: 0 }
  return amount >= 5 ? { kind: "high", band: amount - 5 } : { kind: "low", band: amount }
}

/** The name of a suited card or of a special face, spoken: a suited card by its suit and its number (`cardName`), a special face by its own name */
export function cardName(face: Face, words: Vocabulary, suits: Record<Suit, { name: string }>, specials: Record<string, string>): string {
  const card = CARDS[face.type]
  return card.kind === "suited" ? fill(words.cardName, { suit: suits[card.suit].name, number: card.number }) : (specials[face.type] ?? face.type)
}

/** What the viewer is told to do, in the game's words, for the ticker: nothing when there is nothing to do */
export function promptOf(step: Step, choice: Choice, words: Vocabulary, suits: Record<Suit, { name: string }>): string | null {
  switch (step.kind) {
    case "bid":
      return step.bid === null ? fill(words.bidPick, { count: step.max }) : fill(words.bidChange, { count: step.bid })
    case "play":
      if (choice.tigress !== null) return words.tigressHint
      return step.led === null ? words.playCard : fill(words.followSuit, { suit: suits[step.led].name })
    default:
      return null
  }
}
