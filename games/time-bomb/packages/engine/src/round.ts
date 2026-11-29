import { deal, noteEvent, playerAt, shuffle } from "@pbgo/engine-kit"
import { type Ctx, countKinds, endingOf, faceDownOf, holderOf, roleFace, roundOf, teamOf, winnerOf, wireFace } from "./machine"

/** How a round is dealt, and how the game ends. */

/**
 * A round is dealt (rulebook, p. 9 for the first, p. 11 for the next ones): `wires` are shuffled unseen and dealt face down, the same number to each player, who looks at theirs and lays them in front
 * of them in an order nobody knows, their own included. One shuffle stands for both: the deal is in a random order, so the rows are. The player who holds the wire cutters cuts first. Only they read
 * what they were dealt; everybody reads that the round was dealt and that each player looked.
 */
export function dealRound(ctx: Ctx, wires: readonly number[]): void {
  const { s } = ctx
  const n = s.seats.length
  const each = wires.length / n
  if (!Number.isInteger(each) || each < 1) throw new RangeError(`${wires.length} wire cards cannot be dealt evenly to ${n} players`)
  const { hands } = deal(shuffle(wires, ctx.rng), n, each)
  s.wires = hands
  noteEvent(ctx, { kind: "round", number: roundOf(s), wires: each, holder: playerAt(s.seats, holderOf(s)) })
  hands.forEach((hand, seat) => {
    const player = playerAt(s.seats, seat)
    noteEvent(ctx, { kind: "look", player, dealt: countKinds(s, hand) }, { to: [player], masked: { kind: "look", player } })
  })
}

/**
 * A round is over once as many wires were cut in it as there are players, whatever they were (p. 11): the wires still face down in front of every player are gathered, shuffled without anyone looking at
 * them and dealt again, so that every player has the same number, one fewer than in the round before. A player who had none left gets theirs too.
 */
export function nextRound(ctx: Ctx): void {
  const { s } = ctx
  dealRound(ctx, s.seats.flatMap((_, seat) => faceDownOf(s, seat)))
}

/**
 * The game is over (p. 12): everything is turned face up for everybody, every player's role, the role card set aside and every wire still face down (the reading validated for p. 12), then the team that
 * won, how, and its players, who all win whoever made the deciding cut.
 */
export function endGame(ctx: Ctx): void {
  const { s } = ctx
  const how = endingOf(s)
  const winner = winnerOf(s)
  if (how === null || winner === null) throw new RangeError("The game ends with a winning team")
  noteEvent(ctx, {
    kind: "reveal",
    roles: s.roles.map((role, seat) => ({ player: playerAt(s.seats, seat), role: roleFace(s, role) })),
    aside: s.aside === null ? null : roleFace(s, s.aside),
    wires: s.wires.map((row, seat) => ({ player: playerAt(s.seats, seat), places: row.map((wire) => (wire === null ? null : wireFace(s, wire))) })),
  })
  noteEvent(ctx, { kind: "over", winner, how, winners: s.seats.filter((_, seat) => teamOf(s, seat) === winner) })
}
