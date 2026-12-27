import type { GameEvent } from "@yams/engine"
import { boxName, type ClientCatalog } from "./catalog"
import { fill } from "./words"

/** A line of the history: what happened, in the game's words from Sanity. A new round speaks for nobody, the rest for the player who did it */
export function sentenceOf(event: GameEvent, words: ClientCatalog["words"]): string | null {
  switch (event.type) {
    case "newRound":
      return fill(words.eventRound, { number: event.round })
    case "rolled":
      return fill(words.eventRoll, { dice: event.dice.join(" ") })
    case "scored":
      return event.bonus > 0 ? `${fill(words.eventScore, { points: event.points, box: boxName(words, event.category) })} · ${fill(words.eventExtra, { points: event.bonus })}` : fill(words.eventScore, { points: event.points, box: boxName(words, event.category) })
    case "upperBonus":
      return fill(words.eventBonus, { points: event.points })
  }
}

/** Who did what an event says, for the history: nobody for a new round */
export const actorOf = (event: GameEvent): string | null => ("playerId" in event ? event.playerId : null)
