import { playerAt, seatOf } from "@pbgo/engine-kit"
import { type CardId, cardOf } from "./catalogue"
import { cardsOf, isBetween, isOver, lastTaken, targetOf, totalsOf, turnOf } from "./machine"
import { results } from "./results"
import { nextLeaderOf, pileValue, trackOf } from "./scoring"
import { ledOf, playable } from "./trick"
import type { PlayerView, Play, PublicPhase, State } from "./types"

function phaseOf(s: State): PublicPhase {
  if (isOver(s)) return { kind: "over" }
  if (isBetween(s)) {
    // Null when every total is shared: the leader is then drawn with the deal
    const next = nextLeaderOf(totalsOf(s))
    return { kind: "between", next: next === null ? null : playerAt(s.seats, next) }
  }
  return { kind: "play", player: playerAt(s.seats, turnOf(s)), led: ledOf(cardsOf(s.trick)) }
}

/** What `viewer` sees (`null` for a spectator): everything on the table, and their own hand */
export function playerView(s: State, viewer: string | null): PlayerView {
  const totals = totalsOf(s)
  const phase = phaseOf(s)
  const seat = viewer === null ? -1 : seatOf(s.seats, viewer)
  const shown = ({ seat: by, card }: Play) => ({ playerId: playerAt(s.seats, by), card: cardOf(card) })
  const taken = lastTaken(s)
  const track = trackOf(s.scores, s.seats.length)
  const byValue = (a: CardId, b: CardId) => cardOf(a).value - cardOf(b).value
  return {
    round: s.round,
    target: targetOf(s),
    phase,
    me: viewer !== null && seat >= 0 ? { id: viewer, hand: s.hands[seat]!.map(cardOf), playable: phase.kind === "play" && phase.player === viewer ? playable(s.hands[seat]!, phase.led) : [] } : null,
    players: s.seats.map((id, i) => ({ id, cards: s.hands[i]!.length, pile: [...s.piles[i]!].sort(byValue).map(cardOf), pending: pileValue(s.piles[i]!), total: totals[i]! })),
    trick: s.trick.map(shown),
    lastTrick: taken && { plays: s.lastTrick.map(shown), winner: playerAt(s.seats, taken.seat), kept: taken.kept, cancelled: [...s.cancelled] },
    sheet: s.scores.map((points, round) => ({ points: [...points], totals: track[round]! })),
    standings: s.seats.map((playerId, i) => ({ playerId, score: totals[i]! })),
    results: results(s),
  }
}
