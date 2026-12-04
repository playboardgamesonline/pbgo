import type { Goal, TrioEvent } from "@trio/engine"
import type { ClientCatalog } from "./catalog"
import { fill, type Vocabulary } from "./words"

/** What the sentences of the history are written with: the words of the catalog and the nickname of a player */
export type HistoryContext = Pick<ClientCatalog, "words"> & { nickname: (playerId: string) => string }

/** The words of a goal a winner reached: three trios, two connected trios, the 7 trio */
export function goalWords(goal: Goal, words: Vocabulary): string {
  switch (goal) {
    case "trios":
      return words.goalTrios
    case "connected":
      return words.goalConnected
    case "sevens":
      return words.goalSevens
  }
}

/**
 * What an event says, without who did it: the ticker of the HUD heads each turn with the player's name, so a sentence reads after it ("Asks Ben for their lowest card"). The words are Sanity's (`words` of the catalog), never the code's. Nothing in the log says the
 * number of a card that may go back into hiding (reading 4), so no sentence does either: a card revealed is told by where it came from, and only a trio, which lies face up for good, says its number. Every kind of event has its sentence: the switch is exhaustive,
 * so a new kind of event does not compile until it has one.
 */
export function sentenceOf(event: TrioEvent, { words, nickname }: HistoryContext): string {
  switch (event.kind) {
    case "start":
      return words.eventStart
    case "reveal": {
      const { from } = event
      if ("place" in from) return words.eventMiddle
      if (from.player === event.by) return from.end === "lowest" ? words.eventOwnLowest : words.eventOwnHighest
      return fill(from.end === "lowest" ? words.eventLowest : words.eventHighest, { player: nickname(from.player) })
    }
    case "miss":
      return words.eventMiss
    case "trio":
      return fill(words.eventTrio, { number: event.number })
    case "end":
      return `${words.eventEnd} · ${goalWords(event.goal, words)}`
  }
}

/**
 * Who each event of the log is the doing of, for `groupTurns` of core, which groups the history into turns by author: the player it names (`by`, `first` for the start, the `winner` for the end), so the lines of a turn gather under the name of the player who
 * revealed its cards.
 */
export function actorsOf(events: readonly TrioEvent[]): (string | null)[] {
  return events.map((event) => {
    switch (event.kind) {
      case "start":
        return event.first
      case "end":
        return event.winner
      default:
        return event.by
    }
  })
}
