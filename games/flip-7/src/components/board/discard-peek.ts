import { CARDS, type CardFace, type CardKey } from "@flip-7/engine"
import type { PeekCard } from "@pbgo/table"

/** A card's name in the window over the discard pile: a number or a modifier by its figure, an action by its name in the game's words */
export function cardLabel(type: string, names: Record<string, string>): string {
  const card = CARDS[type as CardKey]
  if (!card) return names[type] ?? type
  if (card.kind === "number") return String(card.value)
  if (card.kind === "modifier") return card.times > 1 ? `×${card.times}` : `+${card.plus}`
  return names[type] ?? type
}

/** Where a card stands in the window, as a player sorts them: the numbers from 0 up, then the modifiers from +2 up and the ×2, then the actions */
export function cardOrder(type: string): number {
  const card = CARDS[type as CardKey]
  if (!card) return 1000
  if (card.kind === "number") return card.value
  if (card.kind === "modifier") return 100 + card.plus + (card.times > 1 ? 100 : 0)
  return 300 + Object.keys(CARDS).indexOf(type)
}

/** The cards of the discard pile as its window shows them (`DiscardPeek`, the aid `discard-view`): each with its picture, its name and its place in the game's order */
export const peekCards = (discard: readonly CardFace[], names: Record<string, string>, faces: Record<string, string | null>): PeekCard[] =>
  discard.map((face) => ({ label: cardLabel(face.type, names), image: faces[face.type] ?? null, order: cardOrder(face.type) }))
