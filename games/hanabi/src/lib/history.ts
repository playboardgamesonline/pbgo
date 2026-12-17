import { type HanabiEvent, partsOf } from "@hanabi/engine"
import { type ClientCatalog, cardName } from "./catalog"
import { fill } from "./words"

/** What the sentences of the history are written with: the words and the colours of the catalog, and the nickname of a player */
export type HistoryContext = Pick<ClientCatalog, "words" | "suits" | "ratings"> & Partial<Pick<ClientCatalog, "tiles">> & { nickname: (id: string) => string }

/**
 * Whose line of the history each event is: the player it names (`by`, or `first` for the start), and for an event that names nobody (a firework complete, the end of the game) the player of the event before it, whose move it ended. The history of the ticker
 * gathers the lines of a player's turn under their name (`groupTurns`).
 */
export function actorsOf(events: readonly HanabiEvent[]): (string | null)[] {
  let last: string | null = null
  return events.map((event) => {
    const own = event.kind === "start" ? event.first : "by" in event ? event.by : null
    if (own) last = own
    return own ?? last
  })
}

/** The sentence of an event, in the game's words (`eventStart`…): what a player did, as the history of the ticker tells it under their name. Every event has one */
export function sentenceOf(event: HanabiEvent, { words, suits, ratings, tiles, nickname }: HistoryContext): string {
  const card = (face: Parameters<typeof partsOf>[0]) => {
    const { color, value } = partsOf(face)
    return cardName({ suits }, color, value)
  }
  switch (event.kind) {
    case "start":
      return words.eventStart
    case "clue": {
      const told = "color" in event ? suits[event.color].name : String(event.value)
      const target = nickname(event.to)
      return event.cards.length === 0 ? fill(words.eventClueNone, { target, told }) : fill(words.eventClue, { target, told, count: event.cards.length })
    }
    case "discard":
      return fill(words.eventDiscard, { card: card(event.card.type) })
    case "play":
      return fill(words.eventPlay, { card: card(event.card.type) })
    case "mistake":
      return fill(words.eventMistake, { card: card(event.card.type) })
    case "complete": {
      const complete = fill(words.eventComplete, { color: suits[event.color].name })
      return event.bonus ? `${complete} · ${words.eventBonus}` : complete
    }
    case "draw":
      return words.eventDraw
    case "lastRound":
      return words.eventLastRound
    case "tile": {
      const tile = tiles?.[event.tile].name ?? event.tile
      return fill(event.lost ? words.eventTileLost : words.eventTile, { tile })
    }
    case "recycle":
      return fill(words.eventRecycle, { card: card(event.card.type) })
    case "replay":
      return fill(words.eventReplay, { card: card(event.card.type) })
    case "end": {
      if (event.ending === "mistakes") return words.endMistakes
      const how = event.ending === "fireworks" ? words.endFireworks : words.endLastRound
      const rating = event.rating === null ? null : ratings[event.rating as keyof typeof ratings]?.label
      return rating ? `${how} · ${fill(words.eventScore, { score: event.score, rating })}` : how
    }
  }
}
