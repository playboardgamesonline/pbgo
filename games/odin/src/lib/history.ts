import type { Face, OdinEvent } from "@odin/engine"
import { cardName } from "./card-name"
import type { ClientCatalog } from "./catalog"
import { fill } from "./words"

/** What the history needs of the table: the words and the names of the colours of the catalog, a player's nickname, and the players in seat order (the points of a hand are by seat). */
export type HistoryContext = Pick<ClientCatalog, "words" | "colors" | "specials"> & { nickname: (playerId: string) => string; seats: readonly string[] }

/** A card named in a sentence: its colour (the name of its `color` document) and its number, in the game's words, or the name of the card of an expansion */
const nameOf = (type: Face["type"], { words, colors, specials }: Pick<HistoryContext, "words" | "colors" | "specials">) => cardName({ id: 0, type }, words, colors, specials)

/** Cards named in a sentence, one after the other */
const namesOf = (faces: readonly Face[], context: HistoryContext) => faces.map((face) => nameOf(face.type, context)).join(", ")

/**
 * What an event says, without who did it: the ticker of the HUD heads each turn with the player's name, so a sentence reads after it ("Leads Red 7 (7)"). The words are Sanity's (`words` of the catalog), never the code's. Every event of Odin is public (the card
 * taken back is named by its key). Every kind of event has its sentence: the switch is exhaustive, so a new kind of event does not compile until it has one.
 */
export function sentenceOf(event: OdinEvent, context: HistoryContext): string {
  const { words, colors, nickname, seats } = context
  switch (event.kind) {
    case "out":
      return fill(words.eventOut, { colors: event.colors.map((color) => colors[color]).join(", ") })
    case "deal":
      return fill(words.eventDeal, { number: event.number })
    case "lead":
      return fill(words.eventLead, { cards: namesOf(event.cards, context), value: event.value })
    case "play":
      return event.picked === null
        ? fill(words.eventPlayLast, { cards: namesOf(event.cards, context), value: event.value, over: event.over })
        : fill(words.eventPlay, { cards: namesOf(event.cards, context), value: event.value, over: event.over, card: nameOf(event.picked, context) })
    case "pass":
      return words.eventPass
    case "cleared":
      return fill(words.eventCleared, { player: nickname(event.next) })
    case "end":
      return fill(words.eventEnd, {
        scores: seats
          .map((id, seat) => [id, event.scores[seat]] as const)
          .filter(([id]) => id !== event.by)
          .map(([id, points]) => `${nickname(id)} +${points ?? 0}`)
          .join(", "),
      })
    case "over":
      return fill(words.eventOver, { winners: event.winners.map(nickname).join(", ") })
  }
}

/**
 * Who each event of the log is the doing of, for `groupTurns` of core, which groups the history into turns by author. A hand is dealt by the player who starts it; a round started, a set played and a pass name who made them, and a hand that ends the player who
 * emptied their hand. What the table does by itself (the colours out, the round cleared, the end of the game) has no author of its own and goes to the one whose move set it off: the one before it in the log.
 */
export function actorsOf(events: readonly OdinEvent[]): (string | null)[] {
  let previous: string | null = null
  return events.map((event) => {
    const own = event.kind === "deal" ? event.starter : "by" in event ? event.by : null
    previous = own ?? previous
    return previous
  })
}
