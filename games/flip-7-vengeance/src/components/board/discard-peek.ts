import { CARDS, type CardFace, type CardKey } from "@flip-7-vengeance/engine"
import type { PeekCard } from "@pbgo/table"

/** A card's name in the window over the discard pile: a number or a modifier by its figure, a special number or an action by its name in the game's words */
export function cardLabel(type: string, names: Record<string, string>): string {
  const card = CARDS[type as CardKey]
  if (!card) return names[type] ?? type
  if (card.kind === "number") return String(card.value)
  if (card.kind === "modifier") return card.divide > 1 ? `÷${card.divide}` : `−${card.minus}`
  return names[type] ?? (card.kind === "special" ? String(card.value) : type)
}

/** Where a card stands in the window, as a player sorts them: the numbers from 0 up, a special number just after the number it counts as, then the modifiers from −2 up and the ÷2, then the actions */
export function cardOrder(type: string): number {
  const card = CARDS[type as CardKey]
  if (!card) return 1000
  if (card.kind === "number") return card.value
  if (card.kind === "special") return card.value + 0.5
  if (card.kind === "modifier") return 100 + card.minus + (card.divide > 1 ? 100 : 0)
  return 300 + Object.keys(CARDS).indexOf(type)
}

/** The cards of the discard pile as its window shows them (`DiscardPeek`, the aid `discard-view`): each with its picture, its name and its place in the game's order */
export const peekCards = (discard: readonly CardFace[], names: Record<string, string>, faces: Record<string, string | null>): PeekCard[] =>
  discard.map((face) => ({ label: cardLabel(face.type, names), image: faces[face.type] ?? null, order: cardOrder(face.type) }))
