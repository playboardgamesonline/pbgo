import { EngineError, noteEvent, rerollDice, rollDice, refusal, seatAtTable, type SentAction } from "@pbgo/engine-kit"
import { clocked, type Ctx, isOver, seatsOf } from "./machine"
import { EXTRA_YAMS, isCategory, isYams, scoreOf, totalsOf, UPPER_TARGET } from "./scoring"
import { type Action, CATEGORIES, DICE, ROLLS, ROUNDS } from "./types"

/** The dice kept: indexes of the dice, each once. A roll that keeps all five, or anything else, is refused */
function keptOf(keep: unknown): number[] {
  if (keep === undefined) return []
  if (!Array.isArray(keep) || keep.length >= DICE) throw new EngineError("INVALID_KEEP")
  const seen = new Set<number>()
  for (const index of keep) {
    if (!Number.isInteger(index) || index < 0 || index >= DICE || seen.has(index)) throw new EngineError("INVALID_KEEP")
    seen.add(index)
  }
  return [...seen].sort((a, b) => a - b)
}

/** The active player rolls: the five dice the first time, then the dice they do not keep, three rolls at the most */
export function roll(ctx: Ctx, seat: number, keep: unknown): void {
  const { s } = ctx
  if (seat !== s.activePlayer) throw new EngineError("NOT_YOUR_TURN")
  if (s.rolls >= ROLLS) throw new EngineError("NO_ROLL_LEFT")
  const kept = s.rolls === 0 ? [] : keptOf(keep)
  if (s.rolls === 0 && keep !== undefined && (!Array.isArray(keep) || keep.length > 0)) throw new EngineError("INVALID_KEEP")
  s.dice = s.rolls === 0 ? rollDice(ctx.rng, DICE) : rerollDice(ctx.rng, s.dice, [0, 1, 2, 3, 4].filter((index) => !kept.includes(index)))
  s.rolls += 1
  s.thrown += 1
  noteEvent(ctx, { type: "rolled", playerId: s.players[seat]!.id, dice: [...s.dice], kept, roll: s.rolls })
}

/** The active player writes the dice in a free box of their sheet, and the turn goes to the next player */
export function score(ctx: Ctx, seat: number, category: unknown): void {
  const { s } = ctx
  if (seat !== s.activePlayer) throw new EngineError("NOT_YOUR_TURN")
  if (s.rolls === 0) throw new EngineError("ROLL_FIRST")
  if (!isCategory(category)) throw new EngineError("INVALID_CATEGORY")
  const player = s.players[seat]!
  const index = CATEGORIES.indexOf(category)
  if (player.scores[index] !== null) throw new EngineError("CATEGORY_TAKEN")
  const upperBefore = totalsOf(player.scores, player.extra).upper
  // a Yam's rolled once the Yam's box holds 50 is worth 100 more, whatever box it is written in
  const bonus = s.options.extraYams && isYams(s.dice) && player.scores[CATEGORIES.indexOf("yams")] === 50 ? EXTRA_YAMS : 0
  const points = scoreOf(category, s.dice)
  player.scores[index] = points
  player.extra += bonus
  noteEvent(ctx, { type: "scored", playerId: player.id, category, points, bonus })
  const after = totalsOf(player.scores, player.extra)
  if (upperBefore < UPPER_TARGET && after.upper >= UPPER_TARGET) noteEvent(ctx, { type: "upperBonus", playerId: player.id, points: after.bonus })
  s.dice = []
  s.rolls = 0
  const next = (seat + 1) % s.players.length
  if (next === 0) {
    if (s.round === ROUNDS) {
      s.phase = "over"
      return
    }
    s.round += 1
    noteEvent(ctx, { type: "newRound", round: s.round })
  }
  s.activePlayer = next
}

export function perform(ctx: Ctx, action: SentAction<Action["type"]>): void {
  const { s } = ctx
  if (s.phase !== "playing") throw refusal(action.type === "roll" ? "roll" : "score")
  const seat = seatAtTable(seatsOf(s), action.playerId)
  clocked(ctx, action.at, () => (action.type === "roll" ? roll(ctx, seat, action.keep) : score(ctx, seat, action.category)))
  if (isOver(s)) s.timer = null
}
