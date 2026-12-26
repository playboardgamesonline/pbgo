import type { GameEvent } from "@belote/engine"
import { cardName, type ClientCatalog, suitName } from "./catalog"
import { fill } from "./words"

/** A line of the history: what happened, in the game's words from Sanity. A round dealt, a new deal and a round scored speak for nobody, the rest for the player who did it */
export function sentenceOf(event: GameEvent, words: ClientCatalog["words"]): string | null {
  switch (event.type) {
    case "newRound":
      return fill(words.eventRound, { number: event.round })
    case "bid":
      return event.said === "pass" ? words.eventPass : fill(words.eventTake, { suit: suitName(words, event.said) })
    case "redeal":
      return words.eventRedeal
    case "contract":
      return null
    case "cardPlayed":
      return fill(words.eventPlay, { card: cardName(words, event.card) })
    case "belote":
      return fill(words.eventBelote, { word: event.word === "belote" ? words.belote : words.rebelote })
    case "trickWon":
      return fill(words.eventTrick, { points: event.points })
    case "roundScored":
      return fill(words.eventScored, { a: event.points[0], b: event.points[1] })
  }
}

/** Who did what an event says, for the history: nobody for a round dealt, a new deal or a score */
export const actorOf = (event: GameEvent): string | null => (event.type === "roundScored" ? null : "playerId" in event ? event.playerId : null)
