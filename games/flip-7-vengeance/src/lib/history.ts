import type { VengeanceEvent } from "@flip-7-vengeance/engine"
import { cardName, cardNames } from "./cards"
import type { ClientCatalog } from "./catalog"
import { fill } from "./words"

/** What the history needs of the table: the words and the card names of the catalog, and a player's nickname. */
export type HistoryContext = Pick<ClientCatalog, "words" | "names"> & { nickname: (playerId: string) => string }

/** The key of the Unlucky 7 in the engine's catalogue, whose name says what sent the other cards of a line to the discard pile */
const UNLUCKY_7 = "unlucky-7"

/**
 * What an event says, without who did it: the ticker of the HUD heads each turn with the player's name, so a sentence reads after it ("stays at 21"). The words are Sanity's (`words` of the catalog), never the code's. Flip 7's `history.ts`, with
 * this game's cards. Every kind of event has its sentence: the switch is exhaustive, so a new kind of event does not compile until it has one.
 */
export function sentenceOf(event: VengeanceEvent, { words, names, nickname }: HistoryContext): string {
  const name = (key: string) => cardName(key, names)
  switch (event.kind) {
    case "round":
      return fill(words.eventRound, { number: event.number })
    case "draw": {
      const word = event.how === "deal" ? words.eventDeal : event.how === "hit" ? words.eventHit : event.how === "more" ? words.eventMore : words.eventFlip
      return fill(word, { card: name(event.card.type) })
    }
    case "stay":
      return fill(words.eventStay, { points: event.points })
    case "play":
      // A card its holder plays on themselves: a Modifier card the only player in keeps (p. 11), an Action card played on oneself
      return event.by === event.target ? fill(words.eventKeep, { card: name(event.card.type) }) : fill(words.eventPlay, { card: name(event.card.type), target: nickname(event.target) })
    case "steal":
      return fill(words.eventSteal, { card: name(event.card.type), target: nickname(event.from) })
    case "swap":
      // the first card leaves the line of the first player for the line of the second, the second goes the other way
      return fill(words.eventSwap, { card: name(event.cards[0]?.type ?? ""), other: name(event.cards[1]?.type ?? ""), target: nickname(event.players[0] ?? ""), player: nickname(event.players[1] ?? "") })
    case "remove":
      // a Discard on the holder's own line is a card they discard
      return event.by === event.from ? fill(words.eventDiscarded, { card: name(event.card.type) }) : fill(words.eventRemove, { card: name(event.card.type), target: nickname(event.from) })
    case "unlucky":
      return fill(words.eventUnlucky, { card: cardNames(event.cards.map((card) => card.type), names), other: name(UNLUCKY_7) })
    case "bust":
      return fill(words.eventBust, { card: name(event.card.type) })
    case "discarded":
      return fill(words.eventDiscarded, { card: cardNames(event.cards.map((card) => card.type), names) })
    case "reshuffle":
      return words.eventReshuffle
    case "flip7":
      return words.eventFlip7
    case "end":
      return words.eventEnd
    case "over":
      return words.eventOver
  }
}

/**
 * Who each event of the log is the doing of, for `groupTurns` of core, which groups the history into turns by author. A round is begun by its Dealer; the other events name who made them, or whose line it is. What the table does by itself (the
 * discard pile shuffled into a new draw pile, the end of a round, the end of the game) has no author of its own and goes to the one whose move set it off: the one before it in the log.
 */
export function actorsOf(events: readonly VengeanceEvent[]): (string | null)[] {
  let previous: string | null = null
  return events.map((event) => {
    const own = event.kind === "round" ? event.dealer : "by" in event ? event.by : null
    previous = own ?? previous
    return previous
  })
}
