import type { GameEvent } from "@tarot/engine"
import { cardName, cardNameOf, type ClientCatalog, contractName } from "./catalog"
import { fill } from "./words"

/** A line of the history: what happened, in the game's words from Sanity. A round dealt, a new deal and a round scored speak for nobody, the rest for the player who did it */
export function sentenceOf(event: GameEvent, words: ClientCatalog["words"]): string | null {
  switch (event.type) {
    case "newRound":
      return fill(words.eventRound, { number: event.round })
    case "bid":
      return event.said === "pass" ? words.eventPass : fill(words.eventBid, { contract: contractName(words, event.said) })
    case "redeal":
      return words.eventRedeal
    case "called":
      return fill(words.eventCall, { card: cardNameOf(words, event.king) })
    case "chienShown":
      return null
    case "discarded":
      return fill(words.eventDiscard, { count: event.count })
    case "cardPlayed":
      return fill(words.eventPlay, { card: cardName(words, event.card) })
    case "partnerKnown":
      return words.eventPartner
    case "trickWon":
      return words.eventTrick
    case "slamSaid":
      return event.announced ? words.eventSlam : null
    case "handfulShown":
      return fill(words.eventHandful, { count: event.cards.length })
    case "roundScored":
      return fill(words.eventScored, { points: event.points, needed: event.needed })
  }
}

/** Who did what an event says, for the history: nobody for a round dealt, a new deal, the chien shown or a score */
export const actorOf = (event: GameEvent): string | null => (event.type === "roundScored" ? null : "playerId" in event ? event.playerId : null)
