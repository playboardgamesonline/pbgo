import { type GameEvent, QUEEN_OF_SPADES, stepsOf } from "@hearts/engine"
import type { LogLine } from "@pbgo/core/lib/game-types"

/**
 * What another player did to the viewer, from the lines of the log: a moment is rare and about the viewer, never a second history (`docs/engine/02-components/39-info-moments.md`). Null for everything else,
 * which the table shows to everyone.
 */

/** Who laid the queen of spades in the trick the viewer just took: the thirteen points they were handed. Null when the viewer took no queen, or played it themselves */
export function queenGivenBy(lines: readonly LogLine<GameEvent>[], event: GameEvent, meId: string | null): string | null {
  if (event.type !== "trickWon" || !meId || event.playerId !== meId || !event.cards.some((card) => card.id === QUEEN_OF_SPADES)) return null
  const laid = lines.findLast(({ event: line }) => line.type === "cardPlayed" && line.card.id === QUEEN_OF_SPADES)?.event
  return laid?.type === "cardPlayed" && laid.playerId !== meId ? laid.playerId : null
}

/** Who passed the viewer their three cards, when the cards of the round went round: the player `steps` seats before them in the order of play (`seats`). Null on a round where the cards stay */
export function passedBy(event: GameEvent, meId: string | null, seats: readonly string[]): string | null {
  if (event.type !== "cardsPassed" || !meId || event.direction === "hold") return null
  const at = seats.indexOf(meId)
  if (at < 0) return null
  const steps = stepsOf(event.direction, seats.length)
  return seats[(((at - steps) % seats.length) + seats.length) % seats.length] ?? null
}
