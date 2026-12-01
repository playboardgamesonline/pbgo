import type { DnupEvent, Face } from "@dnup/engine"
import { fill, type Vocabulary } from "./words"

/** What the history needs of the table: the words of the catalog, a player's nickname, and whether the table is of two players (a player out of cards wins the round, where at three to five they win letter tokens) */
export type HistoryContext = { words: Vocabulary; nickname: (playerId: string) => string; twoPlayers: boolean }

/** The values of the cards of a set as they lay, in the order they came: the numbers at their tops, which the table shows */
const valuesOf = (cards: readonly Face[]) => cards.map((card) => card.value).join(" ")

/** A sentence and the values of the cards it is about, after a dot */
const withCards = (sentence: string, cards: readonly Face[]) => (cards.length ? `${sentence} · ${valuesOf(cards)}` : sentence)

/**
 * What an event says, without who did it: the ticker of the HUD heads each turn with the player's name, so a sentence reads after it ("plays a set of cards · 5 5"). The words are Sanity's (`words` of the catalog), never the code's, each from the rulebook of
 * its language. The cards of a set are told by their values as they lay on the table, which everybody saw (p. 1); a card that goes into a hand is never told again. Every kind of event has its sentence: the switch is exhaustive, so a new kind of event
 * does not compile until it has one.
 */
export function sentenceOf(event: DnupEvent, { words, nickname, twoPlayers }: HistoryContext): string {
  switch (event.kind) {
    case "round":
      return fill(words.eventRound, { number: event.number })
    case "discard":
      return withCards(words.eventDiscard, event.cards)
    case "play":
      return withCards(words.eventPlay, event.cards)
    case "add":
      return withCards(fill(words.eventAdd, { target: nickname(event.target) }), [event.card])
    case "take":
      return withCards(fill(words.eventTake, { target: nickname(event.target) }), event.cards)
    case "rotate":
      return words.eventRotate
    case "beaten":
      return withCards(fill(event.to === "hand" ? words.eventBack : words.eventBeaten, { player: nickname(event.owner) }), event.cards)
    case "finish":
      return twoPlayers ? words.eventRoundWon : event.place === 1 ? words.eventFirst : words.eventSecond
    case "end":
      return words.eventEnd
    case "over":
      return words.eventOver
  }
}

/**
 * Who each event of the log is the doing of, for `groupTurns` of core, which groups the history into turns by author. A round is begun by the player who holds the star card (p. 1); the set discarded as a turn begins is the doing of the player whose turn
 * it is; a set beaten and the end of a round have no author of their own and go to the one whose move set them off, the one before them in the log; the game is won by its winner.
 */
export function actorsOf(events: readonly DnupEvent[]): (string | null)[] {
  let previous: string | null = null
  return events.map((event) => {
    const own = event.kind === "round" ? event.first : event.kind === "over" ? (event.winners[0] ?? null) : "by" in event ? event.by : null
    previous = own ?? previous
    return previous
  })
}
