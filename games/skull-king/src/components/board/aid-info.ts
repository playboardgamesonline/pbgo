import { bidPoints, type PlayerView } from "@skull-king/engine"
import type { AidInfo } from "@pbgo/core/lib/aid-info"

/**
 * What the aids tell a player of Skull King (docs/engine/02-components/37-aids.md), while the tricks of a round are played and their bid is in: the tricks they took against their bid (`round-goal`), and the points of their bid if the
 * round ended now (`live-score`, the bonuses left out: they are counted once the round is scored).
 */
export function aidInfoOf(view: PlayerView): AidInfo {
  const bid = view.me?.bid ?? null
  const mine = view.players.find((player) => player.id === view.me?.id)
  if (view.phase.kind !== "play" || bid === null || !mine) return {}
  return { goal: { done: mine.tricks, goal: bid }, score: bidPoints(bid, mine.tricks, view.cards) }
}
