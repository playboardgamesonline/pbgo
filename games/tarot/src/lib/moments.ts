import { type Card, type GameEvent, ledOf, type PlayedCard, winningPlay } from "@tarot/engine"
import type { LogLine } from "@pbgo/core/lib/game-types"

/**
 * What another player did to the viewer, from the lines of the log: a moment is rare and about the viewer, never a second history (`docs/engine/02-components/39-info-moments.md`). Null for everything else,
 * which the table shows to everyone.
 */

/**
 * The card that took the trick from the viewer, partner or opponent: the viewer's card held the trick until it was laid, and it won. `cut` when it is a trump laid on a trick led in a suit. Null when the
 * trick is the viewer's, or the viewer never held it
 */
export function takenFrom(lines: readonly LogLine<GameEvent>[], event: GameEvent, meId: string | null, players: number): { by: string; card: Card; cut: boolean } | null {
  if (event.type !== "trickWon" || !meId || event.playerId === meId) return null
  const end = lines.findLastIndex((line) => line.event === event)
  const before = lines.slice(0, end < 0 ? lines.length : end).map((line) => line.event)
  const plays = before.flatMap((line): PlayedCard[] => (line.type === "cardPlayed" ? [{ playerId: line.playerId, card: line.card }] : [])).slice(-players)
  if (plays.length !== players) return null
  const won = winningPlay(plays)
  const at = plays.indexOf(won)
  if (won.playerId !== event.playerId || at <= 0 || winningPlay(plays.slice(0, at)).playerId !== meId) return null
  return { by: won.playerId, card: won.card, cut: won.card.suit === "trump" && ledOf(plays) !== "trump" }
}

/** The taker who called the king that the viewer holds, at five players: the viewer is their secret partner from now on. Null for any other call */
export function calledBy(event: GameEvent, hand: readonly Card[] | undefined): string | null {
  return event.type === "called" && hand?.some((card) => card.id === event.king) ? event.playerId : null
}
