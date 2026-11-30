import { EngineError } from "@pbgo/engine-kit"
import { dealRound, play, rotate } from "./actions"
import { type Ctx, close, handOf, isRoundOver, open, setAt, waitingFor } from "./machine"
import { byValue, playsOf, standing } from "./moves"
import type { DnupStep, State } from "./types"

/**
 * Playing for an absent player: legal, deterministic and complete (a whole turn, never a click), with the plainest strategy that keeps the table moving and
 * empties the hand. It plays the set that sheds the most cards from the hand, net of an own set it would send back into it (at two players), then the larger
 * set, then the higher value; when no set sheds a card it rotates the hand. It never takes a set. Between two rounds it deals.
 */

/** The set `seat` plays for an absent player, as the ids of its cards, or `null` when no set sheds a card. */
function bestPlay(s: State, seat: number): number[] | null {
  const place = { seat, area: s.turn.area }
  const groups = byValue(s, handOf(s, seat))
  let best: { cards: number[]; net: number; size: number; value: number } | null = null
  for (const { value, sizes } of playsOf(s, seat)) {
    const cards = groups.find((group) => group.value === value)!.cards
    for (const size of sizes) {
      const stands = standing(s, size, value, place)
      const back = stands && stands.beats !== null && stands.beats.seat === seat ? setAt(s, stands.beats).length : 0
      const net = size - back
      if (net <= 0) continue
      if (best === null || net > best.net || (net === best.net && (size > best.size || (size === best.size && value > best.value)))) best = { cards: cards.slice(0, size), net, size, value }
    }
  }
  return best?.cards ?? null
}

/**
 * Plays the current step for `playerId`, who is absent. Legal and complete: the step is over when this returns. `NOT_WAITING` when the game is not waiting
 * for them.
 */
export function autoPlay(ctx: Ctx, playerId: string): void {
  const { s } = ctx
  if (!waitingFor(s).includes(playerId)) throw new EngineError("NOT_WAITING", "The game is not waiting for this player")
  if (isRoundOver(s)) return dealRound(ctx, playerId)
  const cards = bestPlay(s, s.turn.seat)
  if (cards !== null) return play(ctx, playerId, { cards })
  rotate(ctx, playerId)
}

/** `GAME.autoPlayStep`: the state once `playerId` has been played for, and what happened. */
export function autoPlayStep(state: State, playerId: string): DnupStep {
  const ctx = open(state)
  autoPlay(ctx, playerId)
  return close(ctx)
}

/** `GAME.autoPlayFor`: the state once `playerId` has been played for. */
export function autoPlayFor(state: State, playerId: string): State {
  return autoPlayStep(state, playerId).state
}
