import { CARDS, type Face, type SkullKingEvent, type Suit } from "@skull-king/engine"
import type { ClientCatalog } from "./catalog"
import { fill } from "./words"

/** What the history needs of the table: the words, the names of the suits and of the special faces of the catalog, a player's nickname, and the players in seat order (the bids and the points of a round are by seat). */
export type HistoryContext = Pick<ClientCatalog, "words" | "suits" | "specials"> & { nickname: (playerId: string) => string; seats: readonly string[] }

/** A number of points with its sign, as a score sheet writes it: +40, −10, 0 */
export const signed = (points: number) => (points > 0 ? `+${points}` : points < 0 ? `−${-points}` : "0")

/** A card named in a sentence: a suited card by its suit and its number, in the game's words; a special face by its own name */
export function nameOf(face: Pick<Face, "type">, { words, suits, specials }: Pick<HistoryContext, "words" | "suits" | "specials">): string {
  const card = CARDS[face.type]
  if (card.kind === "suited") return fill(words.cardName, { suit: suits[card.suit as Suit].name, number: card.number })
  return specials[face.type as keyof typeof specials]
}

/** The players of the table with a number each, by seat: "Ada 2, Ben 1" */
const bySeat = (values: readonly number[], { seats, nickname }: Pick<HistoryContext, "seats" | "nickname">, show: (value: number) => string = String) =>
  seats.map((id, seat) => `${nickname(id)} ${show(values[seat] ?? 0)}`).join(", ")

/**
 * What an event says, without who did it: the ticker of the HUD heads each turn with the player's name, so a sentence reads after it ("Plays Parrot 7"). The words are Sanity's (`words` of the catalog), never the code's. A bid is a private line: the bidder
 * reads their amount, the others the masked line that says only that they bid (`eventBidHidden`). What Graybeard's ghost does names him, since he is no player of the HUD. Every kind of event has its sentence: the switch is exhaustive, so a new kind of event does
 * not compile until it has one.
 */
export function sentenceOf(event: SkullKingEvent, context: HistoryContext): string {
  const { words, nickname } = context
  switch (event.kind) {
    case "round":
      return fill(words.eventRound, { number: event.number, count: event.cards })
    case "bid":
      return event.amount === undefined ? words.eventBidHidden : fill(words.eventBid, { count: event.amount })
    case "bids":
      return fill(words.eventBids, { bids: bySeat(event.bids, context) })
    case "play": {
      const card = nameOf(event.card, context)
      if (event.by === null) return fill(words.eventGhostPlay, { player: words.ghost, card })
      if (event.as === "pirate") return fill(words.eventTigressPirate, { card })
      if (event.as === "escape") return fill(words.eventTigressEscape, { card })
      return fill(words.eventPlay, { card })
    }
    case "trick": {
      const card = nameOf(event.card, context)
      return event.winner === null ? fill(words.eventGhostTrick, { player: words.ghost, card }) : fill(words.eventTrick, { card })
    }
    case "scored":
      return fill(words.eventScored, { number: event.round, scores: bySeat(event.points, context, signed) })
    case "tie":
      return fill(words.eventTie, { players: event.players.map(nickname).join(", ") })
    case "over":
      return fill(words.eventOver, { winners: event.winners.map(nickname).join(", ") })
  }
}

/**
 * Who each event of the log is the doing of, for `groupTurns` of core, which groups the history into turns by author. A round is dealt by its dealer; a bid and a card name who made them, and a trick its winner. What the table does by itself (the bids shown, the
 * round scored, a tie, the end of the game) and what Graybeard's ghost does (he is no player) go to the one whose move set it off: the one before it in the log.
 */
export function actorsOf(events: readonly SkullKingEvent[]): (string | null)[] {
  let previous: string | null = null
  return events.map((event) => {
    const own = event.kind === "round" ? event.dealer : event.kind === "bid" ? event.by : event.kind === "play" ? event.by : event.kind === "trick" ? event.winner : null
    previous = own ?? previous
    return previous
  })
}
