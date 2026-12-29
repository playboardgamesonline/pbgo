import { perform } from "./actions"
import { type Ctx, discsOf, movesOf, seatsOf, typeOf } from "./machine"

/**
 * Plays for an absent player, from what they know alone. How bold they are is drawn from the stream of the game: a replay stays exact, and nothing the others see, such as the id of the disc laid, tells them what it is.
 */
export function autoPlay(ctx: Ctx, playerId: string): void {
  const { s } = ctx
  const seat = seatsOf(s).indexOf(playerId)
  const player = s.players[seat]!
  const moves = movesOf(s, seat)!
  const whim = Math.floor(ctx.rng() * 12)
  const isSkull = (id: number) => typeOf(s, id) === "skull"
  const flower = player.hand.find((id) => !isSkull(id))
  const skull = player.hand.find(isSkull)
  const trapped = player.stack.some(isSkull)

  if (moves.starter.length) return perform(ctx, { type: "starter", playerId, starter: moves.starter[0]! })
  if (moves.discard) return perform(ctx, { type: "discard", playerId, disc: discsOf(player).find((id) => !isSkull(id)) ?? discsOf(player)[0]! })
  if (moves.flip.length) return perform(ctx, { type: "flip", playerId, owner: moves.flip[whim % moves.flip.length]! })
  if (s.stage.kind === "place") return perform(ctx, { type: "place", playerId, disc: (whim % 4 === 0 ? skull : flower) ?? player.hand[0]! })
  if (moves.place && player.stack.length < 1 + (whim % 3)) return perform(ctx, { type: "place", playerId, disc: flower ?? skull! })

  // A player with their skull out bids low, to draw the others on; one with flowers alone goes a little over what they laid
  const { min, max } = moves.bid!
  const limit = trapped ? 1 + (whim % 2) : player.stack.length + (whim % 3)
  if (moves.pass && min > limit) return perform(ctx, { type: "pass", playerId })
  perform(ctx, { type: "bid", playerId, amount: moves.pass ? min : Math.min(max, trapped ? 1 : player.stack.length) })
}
