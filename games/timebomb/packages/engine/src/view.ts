import { playerAt, seatOf } from "@pbgo/engine-kit"
import { rolesAt, wiresAt } from "./catalogue"
import { countKinds, dealtOf, defusedOf, endingOf, faceDownOf, holderOf, isOver, roleFace, rowOf, roundOf, targetsOf, winnerOf, wireFace } from "./machine"
import { results } from "./results"
import type { CutView, Me, PlayerView, PublicPhase, PublicSeat, State } from "./types"

function publicPhase(s: State): PublicPhase {
  const how = endingOf(s)
  const winner = winnerOf(s)
  if (how !== null && winner !== null) return { kind: "over", winner, how }
  return { kind: "cut", targets: targetsOf(s, holderOf(s)).map((seat) => playerAt(s.seats, seat)) }
}

/**
 * What `viewer` sees of the game (rulebook, pp. 8-11): the places of every row and which still hold a wire, the wires cut face up, who holds the wire cutters, the round and the cuts made in it, the counts
 * of the role cards and of the wire cards of the table; their own role card, and what they were dealt this round and what of it is still face down, by kind (the reading validated for p. 9). Never another
 * player's role, the card set aside, nor what lies in a place: a face-down wire is not shown at all, by its id or by its kind, to anybody, its owner included. Once the game is over, all of it is shown to
 * everybody (the reading validated for p. 12).
 *
 * The viewer only decides `me`: a spectator, or a player who is not at the table, gets `me: null` and the same view of everything else.
 */
export function playerView(state: State, viewer: string | null): PlayerView {
  const s = state
  const n = s.seats.length
  const seat = viewer === null ? -1 : seatOf(s.seats, viewer)
  // once the game is over everything is turned face up, for everybody (the reading validated for p. 12)
  const over = isOver(s)
  const players: PublicSeat[] = s.seats.map((id, i) => ({
    id,
    wires: rowOf(s, i).map((wire) => ({ cut: wire === null, wire: over && wire !== null ? wireFace(s, wire) : null })),
    role: over ? roleFace(s, s.roles[i]!) : null,
  }))
  const me: Me | null =
    viewer !== null && seat >= 0 ? { id: viewer, role: roleFace(s, s.roles[seat]!), dealt: dealtOf(s, seat), left: countKinds(s, faceDownOf(s, seat)) } : null
  const round = roundOf(s)
  const cuts: CutView[] = s.cuts.map((cut, i) => ({
    round: 1 + Math.floor(i / n),
    // the wire cutters go to the player whose wire was cut, who cuts next (p. 11): the first cut is the first player's
    by: playerAt(s.seats, i === 0 ? s.first : s.cuts[i - 1]!.seat),
    from: playerAt(s.seats, cut.seat),
    wire: wireFace(s, cut.wire),
  }))
  return {
    options: { ...s.options },
    me,
    players,
    holder: playerAt(s.seats, holderOf(s)),
    round,
    cutThisRound: s.cuts.length - (round - 1) * n,
    cuts,
    defused: defusedOf(s),
    inPlay: { ...wiresAt(n) },
    // No points for a player or a team, and who is on which team is secret until the end: what the whole table follows is the defusing wires found
    sharedScores: [{ players: [...s.seats], score: defusedOf(s), of: wiresAt(n).defusing }],
    roleCards: { ...rolesAt(n) },
    aside: s.aside === null ? null : { role: over ? roleFace(s, s.aside) : null },
    phase: publicPhase(s),
    results: results(s),
  }
}
