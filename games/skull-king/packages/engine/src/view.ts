import { facesOfIds, playerAt, seatOf, submittedFlags } from "@pbgo/engine-kit"
import { CATALOGUE } from "./catalogue"
import { capturedOf, cardsOf, faceOf, firstLeaderOf, ghostTricksOf, handCount, hasGhost, ledOf, nextToPlayOf, playableOf, roundsOf, rowPoints, stageOf, totalsOf, tricksOf, winnerOf } from "./machine"
import { bidPoints, cardsFor } from "./scoring"
import { results } from "./results"
import type { Me, Play, PlayerView, PublicPhase, PublicPlay, PublicSeat, SheetRow, State } from "./types"

/** A card played, as everybody sees it: face up, with who played it (`null`: Graybeard's ghost) and what the Tigress was declared as. */
function publicPlay(s: State, play: Play): PublicPlay {
  const playerId = play.seat === null ? null : playerAt(s.seats, play.seat)
  return play.as === undefined ? { playerId, card: faceOf(s, play.card) } : { playerId, card: faceOf(s, play.card), as: play.as }
}

function publicPhase(s: State): PublicPhase {
  switch (stageOf(s)) {
    case "bid":
      return { kind: "bid" }
    case "play": {
      const seat = nextToPlayOf(s)
      if (seat === null || seat === undefined) throw new RangeError("The tricks wait for a player")
      return { kind: "play", player: playerAt(s.seats, seat), led: ledOf(s) }
    }
    case "between":
      return { kind: "between", dealer: playerAt(s.seats, firstLeaderOf(s)), clock: !!s.break }
    case "over":
      return { kind: "over" }
  }
}

/** The score sheet as everybody reads it (p. 14): the cards dealt, then by seat the bids, the tricks, the bid points, the bonus, the round points and the running totals. */
function publicSheet(s: State): SheetRow[] {
  const hands = handCount(s)
  const running = s.seats.map(() => 0)
  return s.sheet.map((row, index) => {
    const cards = cardsFor(index + 1, hands)
    const points = rowPoints(s, row, index)
    points.forEach((value, seat) => (running[seat] = running[seat]! + value))
    return {
      round: index + 1,
      cards,
      bids: [...row.bids],
      tricks: [...row.tricks],
      bidPoints: row.bids.map((bid, seat) => bidPoints(bid, row.tricks[seat]!, cards)),
      bonus: [...row.bonus],
      points,
      totals: [...running],
    }
  })
}

/**
 * What `viewer` sees of the game: their own hand and nobody else's, the cards in the trick going on, how many tricks each player has, the bids once the last one is in and their own before, the score sheet.
 * Never the cards not dealt, nor another hand, nor a bid before they are all in, nor the cards of a trick taken once the next one has begun (reading 6).
 *
 * The viewer only decides `me`: a spectator, or a player who is not at the table, gets the same view with `me: null`.
 */
export function playerView(state: State, viewer: string | null): PlayerView {
  const s = state
  const stage = stageOf(s)
  const totals = totalsOf(s)
  const tricks = tricksOf(s)
  const flags = submittedFlags(s.bids)
  const shown = stage !== "bid"
  // the cards that earn a bonus are shown once the round is scored (reading 6): between two rounds, and once the game is over
  const captured = stage === "between" || stage === "over" ? capturedOf(s) : null
  const players: PublicSeat[] = s.seats.map((id, seat) => ({
    id,
    cards: s.hands[seat]!.length,
    hasBid: flags[id] ?? false,
    bid: shown ? (s.bids[id] ?? null) : null,
    tricks: tricks[seat]!,
    captured: captured === null ? null : facesOfIds(s.ids, CATALOGUE, captured[seat]!),
    total: totals[seat]!,
  }))
  const mine = viewer === null ? -1 : seatOf(s.seats, viewer)
  const me: Me | null =
    mine < 0
      ? null
      : {
          id: s.seats[mine]!,
          hand: facesOfIds(s.ids, CATALOGUE, s.hands[mine]!),
          bid: s.bids[s.seats[mine]!] ?? null,
          playable: stage === "play" && nextToPlayOf(s) === mine ? playableOf(s, mine) : [],
        }
  const last = s.trick.length === 0 ? s.taken.at(-1) : undefined
  const lastWinner = last === undefined ? undefined : winnerOf(s, last)
  return {
    options: { ...s.options },
    me,
    players,
    standings: s.seats.map((playerId, seat) => ({ playerId, score: totals[seat]! })),
    round: s.round,
    rounds: roundsOf(s),
    cards: cardsOf(s),
    dealer: playerAt(s.seats, s.dealer),
    firstLeader: playerAt(s.seats, firstLeaderOf(s)),
    trick: s.trick.map((play) => publicPlay(s, play)),
    lastTrick:
      last === undefined || lastWinner === undefined
        ? null
        : { plays: last.map((play) => publicPlay(s, play)), winner: lastWinner.seat === null ? null : playerAt(s.seats, lastWinner.seat) },
    ghost: hasGhost(s) ? { cards: s.ghost.length, tricks: ghostTricksOf(s) } : null,
    sheet: publicSheet(s),
    phase: publicPhase(s),
    results: results(s),
  }
}
