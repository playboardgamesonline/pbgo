import { cardOf, type CardId, type GameEvent } from "@schadenfreude/engine"
import { fill, nameOf, signed, type Words } from "./words"

/** A line of the history: what happened, in the words of the game. The deal says nothing, the cards show it */
export function sentenceOf(event: GameEvent, { words, names }: { words: Words; names: readonly string[] }): string | null {
  const list = (cards: readonly CardId[]) => cards.map((id) => nameOf(cardOf(id), words)).join(", ")
  switch (event.type) {
    case "play":
      return fill(words.plays, { card: nameOf(cardOf(event.card), words) })
    case "trick": {
      const takes = fill(words.takes, { cards: list(event.kept) })
      return event.cancelled.length > 0 ? `${takes}. ${fill(words.cancels, { cards: list(event.cancelled) })}` : takes
    }
    case "scored":
      return fill(words.scores, { scores: event.points.map((points, seat) => `${names[seat] ?? ""} ${signed(points)}`).join(", ") })
    default:
      return null
  }
}
