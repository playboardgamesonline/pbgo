import { seatOf } from "@pbgo/engine-kit"
import { choosable, faceOf, frontOf, goalOf, idOf, isOver, nextDealerOf, targetsOf, winsOf } from "./machine"
import { results } from "./results"
import type { PlayerView, PublicPhase, State } from "./types"

function publicPhase(s: State): PublicPhase {
  const { stage } = s
  switch (stage.kind) {
    case "play":
      return { kind: "play", player: idOf(s, stage.seat), front: idOf(s, stage.front) }
    case "betrayal-give":
      return { kind: "betrayal-give", player: idOf(s, stage.seat), target: idOf(s, stage.target) }
    case "secret-show":
      return { kind: "secret-show", player: idOf(s, stage.seat), to: idOf(s, stage.to) }
    case "exchange":
      return { kind: "exchange", players: [idOf(s, stage.seat), idOf(s, stage.with)] }
    case "scored":
      return isOver(s) ? { kind: "over" } : { kind: "between", dealer: idOf(s, nextDealerOf(s)), clock: !!s.break }
    default:
      return { kind: stage.kind, player: idOf(s, stage.seat) }
  }
}

/** What `viewer` sees: their hand, the cards in play, the discard pile, the size of the other hands. Never the cards left over by the deal, nor the card chosen in an exchange. */
export function playerView(s: State, viewer: string | null): PlayerView {
  const mine = viewer === null ? -1 : seatOf(s.seats, viewer)
  const gives = s.stage.kind === "exchange" ? s.stage.gives : {}
  const wins = winsOf(s)
  const teams = wins.map((_, team) => s.seats.filter((_, seat) => s.teams[seat] === team))
  return {
    options: { ...s.options },
    me:
      mine < 0
        ? null
        : {
            id: s.seats[mine]!,
            team: s.teams[mine]!,
            hand: s.hands[mine]!.map((card) => faceOf(s, card)),
            playable: choosable(s, mine),
            targets: targetsOf(s, mine).map((seat) => idOf(s, seat)),
            giving: gives[s.seats[mine]!] ?? null,
          },
    players: s.seats.map((id, seat) => {
      const front = frontOf(s, seat)
      return { id, team: s.teams[seat]!, cards: s.hands[seat]!.length, front: front ? faceOf(s, front.card) : null, ready: (gives[id] ?? null) !== null }
    }),
    standings: s.seats.map((playerId, seat) => ({ playerId, score: wins[s.teams[seat]!]! })),
    sharedScores: teams.map((players, team) => ({ players, score: wins[team]! })),
    teams,
    round: s.round,
    goal: goalOf(s),
    bout: s.bout,
    starter: idOf(s, s.starter),
    table: s.table.map(({ seat, card }) => ({ player: idOf(s, seat), card: faceOf(s, card) })),
    law: s.law,
    discard: s.discard.map((card) => faceOf(s, card)),
    sheet: s.sheet.map(({ team, seat }, index) => ({ round: index + 1, team, player: idOf(s, seat) })),
    phase: publicPhase(s),
    results: results(s),
  }
}
