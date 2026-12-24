import { playerAt } from "@pbgo/engine-kit"
import { bonus, bonusChoices, clue, discard, pendingTile, play } from "./actions"
import { CLUE_COLORS } from "./catalogue"
import { type Ctx, canDiscard, colorOf, handOf, isTouched, provenPlayable, valueOf } from "./machine"

/**
 * Plays the turn of `playerId`, who is away: legal, complete, never a mistake, and deterministic, with no random number. It is a fallback that keeps the
 * table moving, not a player: it reads only what the information told of their cards (the notes, whether the table shows them or not), as its player would.
 * - A card of their hand that the notes prove playable (every face it can still be fits its firework), the leftmost: they play it.
 * - Else, while the lid has room, they discard the rightmost card of their hand that no information pointed out, else the rightmost card.
 * - Else, the 8 blue tokens being in the lid, they tell the next player the value of the rightmost card of that player's hand.
 * - A bonus tile of 5 Flamboyants that waits for their choice: the information of the tile to the next player, about the rightmost card of their hand (its
 *   value; its colour when a colour may be named, else white); the first card of the discard pile the tile may take.
 *
 */
export function autoPlay(ctx: Ctx, playerId: string): void {
  const { s } = ctx
  const next = (s.turn + 1) % s.seats.length
  const tile = pendingTile(s)
  if (tile !== null) {
    const card = handOf(s, next).at(-1)
    const target = playerAt(s.seats, next)
    if (tile === "colorClue") {
      const color = card === undefined ? null : colorOf(s, card.id)
      return bonus(ctx, playerId, { target, color: color !== null && CLUE_COLORS.includes(color) ? color : CLUE_COLORS[0] })
    }
    if (tile === "numberClue") return bonus(ctx, playerId, { target, value: card === undefined ? 1 : valueOf(s, card.id) })
    return bonus(ctx, playerId, { card: bonusChoices(ctx)[0] })
  }
  const hand = handOf(s, s.turn)
  const proven = hand.find((card) => provenPlayable(s, card))
  if (proven !== undefined) return play(ctx, playerId, { card: proven.id })
  if (canDiscard(s)) {
    const untouched = hand.filter((card) => !isTouched(card))
    return discard(ctx, playerId, { card: (untouched.at(-1) ?? hand.at(-1)!).id })
  }
  clue(ctx, playerId, { target: playerAt(s.seats, next), value: valueOf(s, handOf(s, next).at(-1)!.id) })
}
