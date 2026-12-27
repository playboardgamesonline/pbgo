import { EngineError } from "@pbgo/engine-kit"
import { roll, score } from "./actions"
import { clocked, type Ctx, seatsOf, waitingFor } from "./machine"
import { scoreOf } from "./scoring"
import { CATEGORIES } from "./types"

/** The move of an absent player, deterministic: rolls once, then writes the dice in the free box that scores the most (the first of the sheet on a tie), never rolling again */
function play(ctx: Ctx, playerId: string): void {
  const { s } = ctx
  const seat = seatsOf(s).indexOf(playerId)
  if (s.rolls === 0) return roll(ctx, seat, undefined)
  const player = s.players[seat]!
  const free = CATEGORIES.filter((_, index) => player.scores[index] === null)
  const best = free.reduce((a, b) => (scoreOf(b, s.dice) > scoreOf(a, s.dice) ? b : a))
  score(ctx, seat, best)
}

export function autoPlay(ctx: Ctx, playerId: string, at?: number): void {
  clocked(ctx, at, () => play(ctx, playerId))
}

/** The time of a step is up: the player rolls if they have not, else the dice are written as an absent player's would be */
export function timeout(ctx: Ctx, at?: number): void {
  const { s } = ctx
  if (s.timer === null) throw new EngineError("INVALID_ACTION")
  clocked(ctx, at, () => {
    const [id] = waitingFor(s)
    if (!id) return
    play(ctx, id)
    if (s.rolls > 0 && s.players[s.activePlayer]?.id === id) play(ctx, id)
  })
}
