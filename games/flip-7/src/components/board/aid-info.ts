import { CARDS, type CardFace, type CardKey, type PlayerView } from "@flip-7/engine"
import { type AidInfo, countCards, drawChance } from "@pbgo/core/lib/aid-info"

/** A card's name in the aids' lists: a number or a modifier by its figure, an action by its name in the game's words */
export function cardLabel(type: string, names: Record<string, string>): string {
  const card = CARDS[type as CardKey]
  if (!card) return names[type] ?? type
  if (card.kind === "number") return String(card.value)
  if (card.kind === "modifier") return card.times > 1 ? `×${card.times}` : `+${card.plus}`
  return names[type] ?? type
}

/**
 * What the aids tell a player of Flip 7 (docs/engine/02-components/37-aids.md), all of it public: the discard pile (`discard-view`), what the draw pile still holds (`cards-left`) and, while the viewer may still draw, the chance that
 * the next card is a number already in their line (`draw-risk`), none while a Second Chance would save them.
 */
export function aidInfoOf(view: PlayerView, names: Record<string, string>): AidInfo {
  const label = (face: CardFace) => ({ label: cardLabel(face.type, names) })
  const info: AidInfo = {
    discard: countCards(view.discard.map(label)),
    left: view.deck.counts.filter((row) => row.count > 0).map((row) => ({ label: cardLabel(row.type, names), count: row.count })),
  }
  const mine = view.players.find((player) => player.id === view.me)
  if (mine && mine.status === "active") {
    const saved = mine.cards.some((face) => face.type === "second-chance")
    const values = new Set(mine.cards.map((face) => CARDS[face.type as CardKey]).flatMap((card) => (card?.kind === "number" ? [card.value] : [])))
    const bad = view.deck.counts.reduce((n, row) => {
      const card = CARDS[row.type as CardKey]
      return card?.kind === "number" && values.has(card.value) ? n + row.count : n
    }, 0)
    info.risk = saved ? 0 : drawChance(bad, view.deck.size)
  }
  return info
}
