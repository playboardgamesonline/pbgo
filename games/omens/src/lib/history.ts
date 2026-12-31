import type { CardKey, OmensEvent } from "@omens/engine"
import { symbolOf } from "./teams"
import { cardWords, fill, teamNames, type Words } from "./words"

export type HistoryContext = { words: Words; players: number; nickname: (id: string) => string }

/** The player a line of the history is about, null for one that is the table's */
export function actorOf(event: OmensEvent): string | null {
  if (event.kind === "bout") return event.winner
  return "by" in event ? event.by : null
}

/** A line of the history: what happened, in the game's words; null for what the next line says again (a card that a player will show, then shows) */
export function sentenceOf(event: OmensEvent, { words, players, nickname }: HistoryContext): string | null {
  const card = (key: CardKey) => cardWords(key, words).name
  const cards = (keys: readonly CardKey[]) => keys.map(card).join(", ")
  switch (event.kind) {
    case "teams":
      return words.logTeams
    case "round":
      return fill(words.logRound, { round: event.number })
    case "play":
      return fill(event.front === event.by ? words.logPlay : words.logPlayBefore, { card: card(event.card), name: nickname(event.front) })
    case "idle":
      return fill(words.logIdle, { card: card(event.card) })
    case "law":
      return event.side === "lower" ? words.logLawLower : words.logLawHigher
    case "jealousy":
      return fill(words.logJealousy, { card: card(event.card), name: nickname(event.with) })
    case "wrath":
      return fill(words.logWrath, { card: card(event.card), name: nickname(event.to) })
    case "betrayal":
      return fill(words.logBetrayal, { card: card(event.card), name: nickname(event.from) })
    case "placed":
      return fill(words.logPlaced, { card: card(event.card), name: nickname(event.front) })
    case "asked":
      return event.way === "show" ? null : fill(words.logAskedAsk, { name: nickname(event.to) })
    case "showed":
      return event.card ? fill(words.logShowedCard, { card: card(event.card), name: nickname(event.to) }) : fill(words.logShowed, { name: nickname(event.to) })
    case "exchange":
      return fill(words.logExchange, { name: nickname(event.with) })
    case "exchanged":
      return event.cards ? fill(words.logExchangedCards, { cards: cards(event.cards) }) : words.logExchanged
    case "bout": {
      const won = event.discarded.find(({ wins }) => wins)
      const others = event.discarded.filter(({ wins }) => !wins).map((fate) => fate.card)
      return fill(others.length ? words.logBoutOthers : words.logBout, { card: won ? card(won.card) : "", cards: cards(others) })
    }
    case "luck":
      return fill(words.logLuck, { card: card(event.card) })
    case "won":
      return fill(words.logWon, { team: teamNames(words)[symbolOf(event.team, players)]! })
    case "over":
      return words.logOver
  }
}
