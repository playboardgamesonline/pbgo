import { noteEvent, playerAt, reissueIds, removeFrom } from "@pbgo/engine-kit"
import { type Ctx, aliveSeats, discsOf, seatsOf, typeOf } from "./machine"
import { COUNT_SECONDS, type PlayerState, type State } from "./types"

/** Takes a disc out of the game, wherever its player has it */
export function removeDisc(player: PlayerState, id: number): void {
  if (player.hand.includes(id)) return removeFrom(player.hand, id)
  // The discs turned over are the last ones of the stack: one that goes was counted among them, or was not
  if (player.stack.indexOf(id) >= player.stack.length - player.up) player.up -= 1
  removeFrom(player.stack, id)
}

/** Everybody takes their discs back, under new ids so that nobody follows one they saw, and a round begins */
export function beginRound(ctx: Ctx, first: number): void {
  const { s, rng } = ctx
  for (const player of s.players) {
    const { ids, fresh } = reissueIds(s.ids, discsOf(player), rng)
    s.ids = ids
    Object.assign(player, { hand: fresh, stack: [], up: 0, passed: false })
  }
  s.round += 1
  s.first = first
  s.stage = { kind: "place" }
  noteEvent(ctx, { type: "round", round: s.round, first: playerAt(seatsOf(s), first) })
}

/** How long the board takes to show how the challenge ended */
export function countSecondsOf(s: State): number {
  if (s.stage.kind !== "between") return 0
  const { challenger, won } = s.stage
  if (won) return COUNT_SECONDS.won
  const othersSkull = s.players.some(({ stack, up }, seat) => seat !== challenger && stack.slice(stack.length - up).some((disc) => typeOf(s, disc) === "skull"))
  return othersSkull ? COUNT_SECONDS.taken : COUNT_SECONDS.chosen
}

/** The break is over: the disc lost leaves the table and the next round begins */
export function nextRound(ctx: Ctx): void {
  const { s } = ctx
  if (s.stage.kind !== "between") return
  const { challenger, lost, next } = s.stage
  if (lost !== null) removeDisc(s.players[challenger]!, lost)
  beginRound(ctx, next)
}

/** The game ends as soon as one player is left */
export function lastOneStanding(ctx: Ctx): boolean {
  const alive = aliveSeats(ctx.s)
  if (alive.length > 1) return false
  win(ctx, alive[0]!)
  return true
}

export function win(ctx: Ctx, winner: number): void {
  ctx.s.stage = { kind: "over", winner }
  noteEvent(ctx, { type: "over", winner: playerAt(seatsOf(ctx.s), winner) })
}
