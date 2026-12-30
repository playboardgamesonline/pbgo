import { type SentAction, cleanChoice, cleanNumber, nextSeat, noteEvent, refusal, seatOf } from "@pbgo/engine-kit"
import { type Ctx, discOf, discsOf, flippedOf, goalOf, isOut, movesOf, onTable, seatsOf, typeOf } from "./machine"
import { lastOneStanding, removeDisc, win } from "./round"
import type { Action, State } from "./types"

/** The next player clockwise who is still in the game and, once the bidding is open, has not passed */
const after = ({ s }: Ctx, seat: number): number => nextSeat(s.players.length, seat, (each) => isOut(s.players[each]!) || s.players[each]!.passed)!

function place(ctx: Ctx, seat: number, disc: number): void {
  const { s } = ctx
  const player = s.players[seat]!
  player.hand = player.hand.filter((id) => id !== disc)
  player.stack.push(disc)
  noteEvent(ctx, { type: "placed", playerId: player.id })
  if (s.stage.kind === "turn") s.stage = { kind: "turn", seat: after(ctx, seat) }
  else if (s.players.every((each) => isOut(each) || each.stack.length > 0)) s.stage = { kind: "turn", seat: s.first }
}

function challenge(ctx: Ctx, seat: number, bid: number): void {
  ctx.s.stage = { kind: "challenge", seat, bid }
  noteEvent(ctx, { type: "challenge", playerId: ctx.s.players[seat]!.id, amount: bid })
}

function bid(ctx: Ctx, seat: number, amount: number): void {
  const { s } = ctx
  noteEvent(ctx, { type: "bid", playerId: s.players[seat]!.id, amount })
  // Nobody can name more than the discs on the table: such a bid is the challenge
  if (amount === onTable(s)) return challenge(ctx, seat, amount)
  s.stage = { kind: "bid", seat: after(ctx, seat), bid: amount, bidder: seat }
}

function pass(ctx: Ctx, seat: number): void {
  const { s } = ctx
  if (s.stage.kind !== "bid") throw refusal("pass")
  const { bid, bidder } = s.stage
  s.players[seat]!.passed = true
  noteEvent(ctx, { type: "passed", playerId: s.players[seat]!.id })
  const next = after(ctx, seat)
  if (next === bidder) challenge(ctx, bidder, bid)
  else s.stage = { kind: "bid", seat: next, bid, bidder }
}

function flip(ctx: Ctx, seat: number, owner: number): void {
  const { s } = ctx
  if (s.stage.kind !== "challenge") throw refusal("turn a disc over")
  const challenger = s.players[seat]!
  const target = s.players[owner]!
  target.up += 1
  const disc = discOf(s, target.stack.at(-target.up)!)
  noteEvent(ctx, { type: "flipped", playerId: challenger.id, owner: target.id, disc })
  if (disc.type === "skull") return fail(ctx, seat, owner)
  if (flippedOf(s) < s.stage.bid) return
  challenger.wins += 1
  noteEvent(ctx, { type: "won", playerId: challenger.id, wins: challenger.wins })
  if (challenger.wins === goalOf(s)) win(ctx, seat)
  else s.stage = { kind: "between", challenger: seat, won: true, lost: null, next: seat }
}

function fail(ctx: Ctx, seat: number, owner: number): void {
  const { s, rng } = ctx
  const challenger = s.players[seat]!
  noteEvent(ctx, { type: "failed", playerId: challenger.id, owner: s.players[owner]!.id })
  const discs = discsOf(challenger)
  // Another player's skull: its owner takes a disc without looking. One's own: the challenger chooses, unless it is their last
  if (seat === owner && discs.length > 1) s.stage = { kind: "discard", seat }
  else lose(ctx, seat, owner, discs[Math.floor(rng() * discs.length)]!)
}

/** A challenger loses a disc; `owner` is whose skull it was, who starts the next round if the challenger is out */
function lose(ctx: Ctx, seat: number, owner: number, disc: number): void {
  const { s } = ctx
  const player = s.players[seat]!
  const lost = { type: "lost" as const, playerId: player.id, by: owner === seat ? null : s.players[owner]!.id }
  noteEvent(ctx, { ...lost, disc: typeOf(s, disc) }, { to: [player.id], masked: { ...lost, disc: null } })
  if (discsOf(player).length > 1) {
    s.stage = { kind: "between", challenger: seat, won: false, lost: disc, next: seat }
    return
  }
  removeDisc(player, disc)
  noteEvent(ctx, { type: "out", playerId: player.id })
  if (lastOneStanding(ctx)) return
  s.stage = owner === seat ? { kind: "starter", seat } : { kind: "between", challenger: seat, won: false, lost: null, next: owner }
}

export function perform(ctx: Ctx, action: SentAction<Action["type"]>): void {
  const { s } = ctx
  const seat = seatOf(seatsOf(s), action.playerId)
  const player = s.players[seat]!
  const moves = movesOf(s, seat)
  switch (action.type) {
    case "place":
      if (!moves?.place) throw refusal("lay a disc")
      return place(ctx, seat, cleanChoice(action.disc, player.hand))
    case "bid":
      if (!moves?.bid) throw refusal("bid")
      return bid(ctx, seat, cleanNumber(action.amount, moves.bid))
    case "pass":
      return pass(ctx, seat)
    case "flip":
      if (!moves?.flip.length) throw refusal("turn a disc over")
      return flip(ctx, seat, seatOf(seatsOf(s), cleanChoice(action.owner, moves.flip)))
    case "discard":
      if (!moves?.discard) throw refusal("lose a disc")
      return lose(ctx, seat, seat, cleanChoice(action.disc, discsOf(player)))
    case "starter": {
      if (!moves?.starter.length) throw refusal("choose who starts")
      const starter = cleanChoice(action.starter, moves.starter)
      noteEvent(ctx, { type: "starter", playerId: player.id, starter })
      s.stage = { kind: "between", challenger: seat, won: false, lost: null, next: seatOf(seatsOf(s), starter) }
      return
    }
  }
}

/** A disc laid face down, a number named and a pass tell nothing that their player did not know. A disc turned over, a disc lost and who starts are final */
export const takeBack = (_before: State, action: Action, _after: State): boolean => action.type === "place" || action.type === "bid" || action.type === "pass"
