import type { Card, GameEvent } from "@template/engine"
import type { LogLine } from "@pbgo/core/lib/game-types"

/**
 * What another player did to the viewer, from the lines of the log: the card that takes the trick from the viewer's, when the last player lays it (before that the trick is anybody's). Null for everything else, which the
 * table shows to everyone. A moment is rare and about the viewer: it is never a second history (`docs/engine/02-components/39-info-moments.md`)
 */
export function beatenBy(lines: readonly LogLine<GameEvent>[], event: GameEvent, meId: string | null, inverse: boolean): { by: string; card: Card } | null {
  if (event.type !== "trickWon" || !meId || event.playerId === meId) return null
  const played = lines.flatMap(({ event: line }) => (line.type === "cardPlayed" && event.cards.some((card) => card.id === line.card.id) ? [line] : [])).slice(-event.cards.length)
  const last = played.at(-1)
  if (last?.playerId !== event.playerId) return null
  const held = played.slice(0, -1).reduce((best, line) => ((inverse ? line.card.value < best.card.value : line.card.value > best.card.value) ? line : best))
  return held.playerId === meId ? { by: event.playerId, card: last.card } : null
}
