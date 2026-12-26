import type { CardKey, OmensEvent } from "@omens/engine"
import { symbolOf } from "./teams"
import { cardWords, fill, type Words } from "./words"

export type HistoryContext = { words: Words; players: number; nickname: (id: string) => string }

/** The player a line of the history is about, null for one that is the table's */
export function actorOf(event: OmensEvent): string | null {
  if (event.kind === "bout") return event.winner
  return "by" in event ? event.by : null
}

/** A line of the history: what happened, in the game's words */
export function sentenceOf(event: OmensEvent, { words, players, nickname }: HistoryContext): string {
  const { log } = words
  const card = (key: CardKey) => cardWords(key, words).name
  const cards = (keys: readonly CardKey[]) => keys.map(card).join(", ")
  switch (event.kind) {
    case "teams":
      return log.teams
    case "round":
      return fill(log.round, { round: event.number })
    case "play":
      return fill(event.front === event.by ? log.play : log.playBefore, { card: card(event.card), name: nickname(event.front) })
    case "idle":
      return fill(log.idle, { card: card(event.card) })
    case "law":
      return event.side === "lower" ? log.lawLower : log.lawHigher
    case "jealousy":
      return fill(log.jealousy, { card: card(event.card), name: nickname(event.with) })
    case "wrath":
      return fill(log.wrath, { card: card(event.card), name: nickname(event.to) })
    case "betrayal":
      return fill(log.betrayal, { card: card(event.card), name: nickname(event.from) })
    case "placed":
      return fill(log.placed, { card: card(event.card), name: nickname(event.front) })
    case "asked":
      return fill(event.way === "show" ? log.askedShow : log.askedAsk, { name: nickname(event.to) })
    case "showed":
      return event.card ? fill(log.showedCard, { card: card(event.card), name: nickname(event.to) }) : fill(log.showed, { name: nickname(event.to) })
    case "exchange":
      return fill(log.exchange, { name: nickname(event.with) })
    case "exchanged":
      return event.cards ? fill(log.exchangedCards, { cards: cards(event.cards) }) : log.exchanged
    case "bout": {
      const won = event.discarded.find(({ wins }) => wins)
      const others = event.discarded.filter(({ wins }) => !wins).map((fate) => fate.card)
      return fill(others.length ? log.boutOthers : log.bout, { card: won ? card(won.card) : "", cards: cards(others) })
    }
    case "luck":
      return fill(log.luck, { card: card(event.card) })
    case "won":
      return fill(log.won, { team: words.teams[symbolOf(event.team, players)]! })
    case "over":
      return log.over
  }
}
