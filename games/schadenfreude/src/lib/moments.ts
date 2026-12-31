import { type CardId, cardOf, type GameEvent } from "@schadenfreude/engine"
import type { LogLine } from "@pbgo/core/lib/game-types"

/**
 * What another player did to the viewer: in a trick that the viewer took, a card of the same value as one of theirs (of their pile, or the one they took the trick with), which leaves with it. Null for everything else, which the table shows to everyone: a card
 * that goes to somebody else's pile is no longer the business of who played it
 */
export function cancelledBy(lines: readonly LogLine<GameEvent>[], event: GameEvent, meId: string | null): { by: string; card: CardId } | null {
  if (event.type !== "trick" || !meId || event.playerId !== meId) return null
  const plays = lines.flatMap(({ event: line }) => (line.type === "play" ? [line] : []))
  // The cards that leave go by two, the one that was there first
  for (let i = 0; i + 1 < event.cancelled.length; i += 2) {
    const [mine, other] = [event.cancelled[i]!, event.cancelled[i + 1]!]
    const by = plays.findLast(({ card }) => card === other)?.playerId
    // Two cards of one value that came in the same trick, from others, cost the viewer nothing they held
    const held = !event.kept.includes(mine) || mine === event.kept[0]
    if (held && by && by !== meId && cardOf(mine).value === cardOf(other).value) return { by, card: mine }
  }
  return null
}
