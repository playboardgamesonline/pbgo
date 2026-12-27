import { type CardId, cardOf, type GameEvent } from "@schadenfreude/engine"
import type { LogLine } from "@pbgo/core/lib/game-types"

/** What another player did to the viewer: they played, after them, a card of the same value, which cancels the viewer's. Null for everything else, which the table shows to everyone */
export function cancelledBy(lines: readonly LogLine<GameEvent>[], event: GameEvent, meId: string | null): { by: string; card: CardId } | null {
  if (event.type !== "trick" || !meId) return null
  const cards = event.cancelled
  const plays = lines.flatMap(({ event: line }) => (line.type === "play" && cards.includes(line.card) ? [line] : [])).slice(-cards.length)
  const mine = plays.findIndex(({ playerId }) => playerId === meId)
  if (mine < 0) return null
  const other = plays.slice(mine + 1).find(({ card }) => cardOf(card).value === cardOf(plays[mine]!.card).value)
  return other ? { by: other.playerId, card: other.card } : null
}
