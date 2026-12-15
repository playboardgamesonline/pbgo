import { CARDS, type CardFace, type CardKey, isBust, type PlayerView } from "@flip-7-vengeance/engine"
import { type AidInfo, countCards, drawChance } from "@pbgo/core/lib/aid-info"

/** A card's name in the aids' lists: a number or a modifier by its figure, a special number or an action by its name in the game's words */
export function cardLabel(type: string, names: Record<string, string>): string {
  const card = CARDS[type as CardKey]
  if (!card) return names[type] ?? type
  if (card.kind === "number") return String(card.value)
  if (card.kind === "modifier") return card.divide > 1 ? `÷${card.divide}` : `−${card.minus}`
  return names[type] ?? (card.kind === "special" ? String(card.value) : type)
}

/**
 * What the aids tell a player of Flip 7: With a Vengeance (docs/engine/02-components/37-aids.md), all of it public: the discard pile (`discard-view`), what the draw pile still holds (`cards-left`) and, while the viewer may still draw,
 * the chance that the next card busts their line (`draw-risk`, by the engine's own `isBust`).
 */
export function aidInfoOf(view: PlayerView, names: Record<string, string>): AidInfo {
  const label = (face: CardFace) => ({ label: cardLabel(face.type, names) })
  const info: AidInfo = {
    discard: countCards(view.discard.map(label)),
    left: view.deck.counts.filter((row) => row.count > 0).map((row) => ({ label: cardLabel(row.type, names), count: row.count })),
  }
  const mine = view.players.find((player) => player.id === view.me)
  if (mine && mine.status === "active") {
    const line = mine.cards.flatMap((face) => (Object.hasOwn(CARDS, face.type) ? [CARDS[face.type as CardKey]] : []))
    const bad = view.deck.counts.reduce((n, row) => (Object.hasOwn(CARDS, row.type) && isBust([...line, CARDS[row.type as CardKey]]) ? n + row.count : n), 0)
    info.risk = drawChance(bad, view.deck.size)
  }
  return info
}
