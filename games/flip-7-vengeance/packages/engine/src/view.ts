import { playerAt } from "@pbgo/engine-kit"
import { CARDS } from "./catalogue"
import { canStay, choiceOf, faceOf, facesOf, isOver, keyOf, lineOf, roundScore, stealable, takeableNow, targetOf, totalsOf } from "./machine"
import { results } from "./results"
import type { PlayerView, PublicPhase, PublicSeat, State } from "./types"

function publicPhase(s: State): PublicPhase {
  const top = s.stack.at(-1)
  if (top?.kind === "turn") return { kind: "turn", player: playerAt(s.seats, top.seat), canStay: canStay(s, top.seat) }
  if (top?.kind === "resolve") {
    const player = playerAt(s.seats, top.seat)
    const card = faceOf(s, top.card)
    const choice = choiceOf(s, top)
    switch (choice.kind) {
      case "target":
        return { kind: "target", player, card, targets: choice.seats.map((seat) => playerAt(s.seats, seat)), cards: takeableNow(s, top) }
      case "swap":
        return { kind: "swap", player, card, cards: [...choice.cards] }
      case "discard":
        return { kind: "discard", player, card, cards: [...choice.cards] }
    }
  }
  if (top?.kind === "steal") return { kind: "steal", player: playerAt(s.seats, top.seat), card: faceOf(s, top.card), cards: stealable(s, top.seat) }
  return isOver(s) ? { kind: "over" } : { kind: "between", dealer: playerAt(s.seats, s.dealer), clock: !!s.break }
}

/** The faces the draw pile still holds, in the order of `CARDS`: public, since it is what is neither in front of anyone, nor held, nor on the discard pile (Flip 7's). */
function deckCounts(s: State): { type: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const id of s.deck) {
    const face = keyOf(s, id)
    counts.set(face, (counts.get(face) ?? 0) + 1)
  }
  return Object.keys(CARDS).map((type) => ({ type, count: counts.get(type) ?? 0 }))
}

/**
 * What `viewer` sees of the game, as Flip 7's: everything but the draw pile. Every card is turned face up as it is drawn, so the lines, the cards
 * set aside in a Flip Four, the card a player holds and the discard pile are shown whole, a busted line too (the board turns it face down: open
 * point 20), and the draw pile as its size and the faces it still holds.
 *
 * The viewer only decides `me`: a spectator, or a player who is not at the table, gets the same view with `me: null`.
 */
export function playerView(state: State, viewer: string | null): PlayerView {
  const s = state
  const totals = totalsOf(s)
  const phase = publicPhase(s)
  const players: PublicSeat[] = s.seats.map((id, seat) => ({
    id,
    cards: facesOf(s, lineOf(s, seat)),
    held: facesOf(
      s,
      s.stack.flatMap((frame) => (frame.kind === "flip" && frame.seat === seat ? frame.held : [])),
    ),
    status: s.status[seat]!,
    score: roundScore(s, seat),
    total: totals[seat]!,
  }))
  return {
    options: { ...s.options },
    me: viewer !== null && s.seats.includes(viewer) ? viewer : null,
    players,
    standings: s.seats.map((playerId, seat) => ({ playerId, score: totals[seat]! })),
    dealer: playerAt(s.seats, s.dealer),
    deck: { size: s.deck.length, counts: deckCounts(s) },
    discard: facesOf(s, s.discard),
    round: phase.kind === "between" || phase.kind === "over" ? s.rounds.length : s.rounds.length + 1,
    rounds: s.rounds.map((scores) => [...scores]),
    target: targetOf(s),
    phase,
    results: results(s),
  }
}
