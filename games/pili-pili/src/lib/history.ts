import { type CardKey, numberOf, type PiliPiliEvent } from "@pili-pili/engine"
import type { ClientCatalog } from "./catalog"
import { fill } from "./words"

/** What the history needs of the table: the words and the names of the missions of the catalog, a player's nickname, and the players in seat order (what a round gave is by seat). */
export type HistoryContext = Pick<ClientCatalog, "words" | "missions"> & { nickname: (playerId: string) => string; seats: readonly string[] }

/** A card named in a sentence: its number, in the game's words (`cardName`), or the Joker's name */
export function nameOf(key: CardKey, words: ClientCatalog["words"]): string {
  const number = numberOf(key)
  return number === null ? words.joker : fill(words.cardName, { number })
}

/** The players of the table with a number each, by seat: "Ada +2, Ben 0" */
const bySeat = (values: readonly number[], { seats, nickname }: Pick<HistoryContext, "seats" | "nickname">) =>
  seats.map((id, seat) => `${nickname(id)} ${(values[seat] ?? 0) > 0 ? `+${values[seat]}` : String(values[seat] ?? 0)}`).join(", ")

/**
 * What an event says, without who did it: the ticker heads each turn with the player's name, so a sentence reads after it ("Bets 2"). The words are Sanity's, never the code's. A card passed, drawn or swapped is named
 * for the two players who see it only: the others read the line that says that it happened. Every kind of event has its sentence: the switch is exhaustive, so a new kind does not compile until it has one.
 */
export function sentenceOf(event: PiliPiliEvent, context: HistoryContext): string {
  const { words, nickname } = context
  switch (event.kind) {
    case "round":
      return event.mission === null ? fill(words.eventRoundPlain, { number: event.number, count: event.cards }) : fill(words.eventRound, { number: event.number, count: event.cards, mission: context.missions[event.mission].name })
    case "hidden":
      return words.eventHidden
    case "bet":
      return fill(words.eventBet, { count: event.amount })
    case "passed":
      return fill(words.eventPassed, { count: event.count, player: nickname(event.to), cards: event.cards ? event.cards.map((key) => nameOf(key, words)).join(", ") : "" })
    case "drawn":
      return fill(words.eventDrawn, { card: event.card ? nameOf(event.card, words) : "" })
    case "chose":
      return words.eventChose
    case "partners":
      return context.seats.map((id, seat) => fill(words.eventPartner, { player: nickname(id), partner: nickname(event.partners[seat] ?? id) })).join(" · ")
    case "play":
      return event.value === undefined ? fill(words.eventPlay, { card: nameOf(event.card.type, words) }) : fill(words.eventPlayJoker, { card: nameOf(event.card.type, words), value: event.value })
    case "trick":
      return event.hot ? fill(words.eventHot, { card: nameOf(event.card.type, words) }) : fill(words.eventTrick, { card: nameOf(event.card.type, words) })
    case "swap":
      return fill(words.eventSwap, { player: nickname(event.with) })
    case "swapped":
      return fill(words.eventSwapped, { players: event.players.map(nickname).join(", "), cards: event.cards ? `(${event.cards.map((key) => nameOf(key, words)).join(", ")})` : "" })
    case "scored":
      return fill(words.eventScored, { number: event.round, pilis: bySeat(event.pilis, context) })
    case "over":
      return fill(words.eventOver, { winners: event.winners.map(nickname).join(", ") })
  }
}

/**
 * Who each event of the log is the doing of, for `groupTurns` of core: a round its dealer, a bet, a pass, a draw, a choice and a card who made them, a trick its winner, a swap its picker. What the table does by itself
 * (the look over, the partners shown, the cards swapped, the round scored, the end) goes to the one whose move set it off: the one before it in the log.
 */
export function actorsOf(events: readonly PiliPiliEvent[]): (string | null)[] {
  let previous: string | null = null
  return events.map((event) => {
    const own =
      event.kind === "round"
        ? event.dealer
        : event.kind === "bet" || event.kind === "passed" || event.kind === "drawn" || event.kind === "chose" || event.kind === "play" || event.kind === "swap"
          ? event.by
          : event.kind === "trick"
            ? event.winner
            : null
    previous = own ?? previous
    return previous
  })
}
