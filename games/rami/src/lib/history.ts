import type { GameEvent } from "@rami/engine"
import { cardName, type ClientCatalog } from "./catalog"
import { fill } from "./words"

/** A line of the history: what happened, in the game's words from Sanity. A round dealt, a new stock, a stock run out and a round scored speak for nobody, the rest for the player who did it */
export function sentenceOf(event: GameEvent, words: ClientCatalog["words"]): string | null {
  switch (event.type) {
    case "newRound":
      return fill(words.eventRound, { number: event.round })
    case "drew":
      return event.from === "stock" || !event.card ? words.eventDrawStock : fill(words.eventDrawDiscard, { card: cardName(words, event.card) })
    case "melded":
      return event.opening === null ? fill(words.eventMeld, { count: event.melds.length }) : fill(words.eventOpening, { count: event.melds.length, points: event.opening })
    case "laidOff":
      return fill(event.joker ? words.eventJoker : words.eventLayOff, { card: cardName(words, event.card) })
    case "discarded":
      return fill(words.eventDiscard, { card: cardName(words, event.card) })
    case "reshuffled":
      return words.eventReshuffle
    case "stockOut":
      return words.eventStockOut
    case "wentOut":
      return words.eventOut
    case "roundScored":
      return words.eventScored
  }
}

/** Who did what an event says, for the history: nobody for a round dealt, a new stock or a score */
export const actorOf = (event: GameEvent): string | null => ("playerId" in event ? event.playerId : null)
