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

/** The cards of the discard pile, top first, as its window lists them (`DiscardPeek`, the aid `discard-view`) */
export const peekCards = (discard: readonly CardFace[], names: Record<string, string>): PeekCard[] => discard.map((face) => ({ label: cardLabel(face.type, names) }))
