import type { Card, PlayerView } from "@schadenfreude/engine"
import type { Stage } from "./pacing"

/** What the table shows of a trick that was just taken, stage by stage: the view says how it ends, and the board gets there in two steps */
export type Shown = {
  /** The cards in the middle, in the order they were played, and the one that takes the trick once it is whole */
  trick: PlayerView["trick"]
  winning: Card["id"] | null
  /** The cards in front of each player, the lowest first, by player id */
  piles: Map<string, Card[]>
  /** The cards that are about to leave together */
  leaving: ReadonlySet<Card["id"]>
}

const byValue = (a: Card, b: Card) => a.value - b.value || (a.id < b.id ? -1 : 1)

export function shownAt(view: PlayerView, stage: Stage, cardOf: (id: Card["id"]) => Card): Shown {
  const piles = new Map(view.players.map((player) => [player.id, player.pile]))
  const taken = view.lastTrick
  // A trick begun since then is what lies in the middle: the last one is put away
  if (stage === "done" || !taken || view.trick.length > 0) return { trick: view.trick, winning: null, piles, leaving: new Set() }
  // Everything the winner had and took, before the pairs leave
  const all = [...(piles.get(taken.winner) ?? []), ...taken.cancelled.map(cardOf)].sort(byValue)
  if (stage === "taken") return { trick: [], winning: null, piles: piles.set(taken.winner, all), leaving: new Set(taken.cancelled) }
  const played = new Set(taken.plays.map((play) => play.card.id))
  piles.set(taken.winner, all.filter((card) => !played.has(card.id)))
  return { trick: taken.plays, winning: taken.plays.find((play) => play.playerId === taken.winner)?.card.id ?? null, piles, leaving: new Set() }
}
