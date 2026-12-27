import type { Card, GameEvent, Meld } from "@rami/engine"

/**
 * What another player did to the viewer, from the lines of the log: a moment is rare and about the viewer, never a second history (`docs/engine/02-components/39-info-moments.md`). Null for everything else,
 * which the table shows to everyone.
 */

/** Another player laid a card on one of the viewer's melds (`melds`, the melds of the table): `joker` when the card took the place of the viewer's joker, which went to their hand */
export function laidOnMine(event: GameEvent, meId: string | null, melds: readonly Meld[]): { by: string; card: Card; joker: boolean } | null {
  if (event.type !== "laidOff" || !meId || event.playerId === meId || melds[event.meld]?.ownerId !== meId) return null
  return { by: event.playerId, card: event.card, joker: event.joker !== null }
}
