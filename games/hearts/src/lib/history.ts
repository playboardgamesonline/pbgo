import type { GameEvent } from "@hearts/engine"
import { cardName, type ClientCatalog } from "./catalog"
import { fill } from "./words"

/** A line of the history: what happened, in the game's words from Sanity. The pass and the round scored speak for nobody, the rest for the player who did it */
export function sentenceOf(event: GameEvent, words: ClientCatalog["words"]): string | null {
  switch (event.type) {
    case "newRound":
      return fill(words.eventRound, { number: event.round })
    case "cardsPassed":
      return words.eventPassed
    case "cardPlayed":
      return fill(words.eventPlay, { card: cardName(words, event.card) })
    case "heartsBroken":
      return words.eventHearts
    case "trickWon":
      return fill(words.eventTrick, { points: event.points })
    case "moonShot":
      return words.eventMoon
    case "roundScored":
      return null
  }
}

/** Who did what an event says, for the history: nobody for a round dealt, a pass or a score */
export const actorOf = (event: GameEvent): string | null => ("playerId" in event ? event.playerId : null)
