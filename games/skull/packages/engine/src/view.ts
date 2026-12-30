import { discOf, discsOf, flippedOf, goalOf, isOut, isOver, movesOf, onTable, typeOf } from "./machine"
import { results } from "./results"
import type { PlayerState, PlayerView, State } from "./types"

/** The highest number named: it stays on the table during the challenge */
function bidOf({ stage, players }: State): PlayerView["bid"] {
  if (stage.kind === "bid") return { playerId: players[stage.bidder]!.id, amount: stage.bid }
  if (stage.kind === "challenge") return { playerId: players[stage.seat]!.id, amount: stage.bid }
  return null
}

/** Secret: the discs of the others in hand and face down, and what a challenger loses */
export function playerView(state: State, playerId: string | null): PlayerView {
  const { stage, players } = state
  const lost = stage.kind === "between" ? stage.lost : null
  const seat = players.findIndex(({ id }) => id === playerId)
  const me = players[seat]
  const faces = (ids: number[]) => ids.map((id) => discOf(state, id))
  const isUp = ({ stack, up }: PlayerState, at: number) => at >= stack.length - up
  return {
    stage: stage.kind,
    round: state.round,
    goal: goalOf(state),
    first: players[state.first]!.id,
    me: me
      ? {
          id: me.id,
          // The flowers first and the skull last, whatever the order they were taken back in
          hand: faces(me.hand).sort((a, b) => Number(a.type === "skull") - Number(b.type === "skull")),
          stack: faces(me.stack),
          lost: lost !== null && discsOf(me).includes(lost) ? discOf(state, lost) : null,
        }
      : null,
    players: players.map((player, at) => ({
      id: player.id,
      discs: discsOf(player).length - (lost !== null && stage.kind === "between" && stage.challenger === at ? 1 : 0),
      inHand: player.hand.length,
      stack: player.stack.map((id, i) => ({ id, type: isUp(player, i) ? typeOf(state, id) : null })),
      wins: player.wins,
      passed: player.passed,
      out: isOut(player),
    })),
    activeId: "seat" in stage ? players[stage.seat]!.id : null,
    bid: bidOf(state),
    flipped: flippedOf(state),
    onTable: onTable(state),
    moves: me ? movesOf(state, seat) : null,
    standings: players.map(({ id, wins }) => ({ playerId: id, score: wins })),
    results: isOver(state) ? results(state) : null,
  }
}
