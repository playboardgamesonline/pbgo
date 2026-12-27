import { type Card, type GameEvent, type PlayedCard, winningPlay } from "@belote/engine"
import type { LogLine } from "@pbgo/core/lib/game-types"

/**
 * What another player did to the viewer, from the lines of the log: a moment is rare and about the viewer, never a second history (`docs/engine/02-components/39-info-moments.md`). Null for everything else,
 * which the table shows to everyone.
 */

/**
 * The card that took the trick from the viewer, partner or opponent: the viewer's card held the trick until it was laid, and it won. `cut` when it is a trump laid on a trick led in another suit. Null when the
 * trick is the viewer's, or the viewer never held it
 */
export function takenFrom(lines: readonly LogLine<GameEvent>[], event: GameEvent, meId: string | null, players: number): { by: string; card: Card; cut: boolean } | null {
  if (event.type !== "trickWon" || !meId || event.playerId === meId) return null
  const end = lines.findLastIndex((line) => line.event === event)
  const before = lines.slice(0, end < 0 ? lines.length : end).map((line) => line.event)
  const plays = before.flatMap((line): PlayedCard[] => (line.type === "cardPlayed" ? [{ playerId: line.playerId, card: line.card }] : [])).slice(-players)
  const contract = before.findLast((line) => line.type === "contract")
  const trump = contract?.type === "contract" ? contract.trump : null
  if (plays.length !== players) return null
  const won = winningPlay(plays, trump)
  const at = plays.indexOf(won)
  if (won.playerId !== event.playerId || at <= 0 || winningPlay(plays.slice(0, at), trump).playerId !== meId) return null
  return { by: won.playerId, card: won.card, cut: won.card.suit === trump && plays[0]!.card.suit !== trump }
}
