import { playerAt, seatOf } from "@pbgo/engine-kit"
import { colorsOut, dealNumber, enderOf, facesOf, handOf, keysOf, passedSeats, phaseOf, placerOf, totalsOf } from "./machine"
import { TARGET_SCORE } from "./options"
import { results } from "./results"
import { canLeadWhole, legalPlays, setValue } from "./sets"
import type { Me, PlayerView, PublicMiddle, PublicPhase, PublicSeat, State } from "./types"

function publicPhase(s: State): PublicPhase {
  const phase = phaseOf(s)
  const player = playerAt(s.seats, s.turn)
  switch (phase) {
    case "lead":
      return { kind: "lead", player }
    case "follow":
      return { kind: "follow", player, passes: s.passes }
    case "between":
      return { kind: "between", ended: playerAt(s.seats, enderOf(s)!), next: player }
    case "over":
      return { kind: "over" }
  }
}

function publicMiddle(s: State): PublicMiddle | null {
  const placer = placerOf(s)
  if (placer === null) return null
  return { cards: facesOf(s, s.middle), value: setValue(keysOf(s, s.middle)), by: playerAt(s.seats, placer) }
}

/** What the viewer holds and may do: on their turn, whether some play is allowed and whether the whole hand may be led at once. */
function meOf(s: State, seat: number, viewer: string): Me {
  const hand = keysOf(s, handOf(s, seat))
  const phase = phaseOf(s)
  const onTurn = s.turn === seat && (phase === "lead" || phase === "follow")
  return {
    id: viewer,
    hand: facesOf(s, handOf(s, seat)),
    canPlay: onTurn && legalPlays(hand, keysOf(s, s.middle)).length > 0,
    wholeHand: onTurn && phase === "lead" && canLeadWhole(hand),
  }
}

/**
 * What `viewer` sees of the game (rulebook, p. 1): the set in the middle, face up, with its value and who placed it; how many cards each player holds and who passed
 * since that set was placed; the points of every finished deal; the colours out at two players; the counts of the discard and of the cards set aside; and the viewer's
 * own hand, face up. Never another player's hand, never a card of the discard or of the cards set aside: the end of a deal shows no hand, the points being the counts.
 *
 * The viewer only decides `me`: a spectator, or a player who is not at the table, gets `me: null` and the same view of everything else.
 */
export function playerView(state: State, viewer: string | null): PlayerView {
  const s = state
  const totals = totalsOf(s)
  const seat = viewer === null ? -1 : seatOf(s.seats, viewer)
  const passed = passedSeats(s)
  const players: PublicSeat[] = s.seats.map((id, i) => ({ id, cards: handOf(s, i).length, passed: passed.includes(i), total: totals[i] ?? 0 }))
  return {
    options: { ...s.options },
    me: viewer !== null && seat >= 0 ? meOf(s, seat, viewer) : null,
    players,
    standings: s.seats.map((playerId, i) => ({ playerId, score: totals[i] ?? 0 })),
    middle: publicMiddle(s),
    deal: dealNumber(s),
    starter: playerAt(s.seats, s.starter),
    target: TARGET_SCORE,
    out: colorsOut(s),
    aside: s.aside.length,
    discard: s.discard.length,
    scores: s.scores.map((points) => [...points]),
    phase: publicPhase(s),
    results: results(s),
  }
}
