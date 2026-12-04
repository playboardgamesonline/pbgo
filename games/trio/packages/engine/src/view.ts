import { playerAt, seatOf } from "@pbgo/engine-kit"
import { afterPutBack, failed, faceOf, isOver, triosOf } from "./machine"
import { modeOf } from "./options"
import { results } from "./results"
import type { MiddleSlot, PlayerView, PublicSeat, Shown, ShownCard, State } from "./types"

/** A card on show as every viewer reads it: its face, and where it came from, a place of the middle or the end of the hand of a player. */
function shownCard(s: State, shown: Shown): ShownCard {
  return { card: faceOf(s, shown.card), from: "place" in shown ? { place: shown.place } : { player: playerAt(s.seats, shown.seat), end: shown.end } }
}

/**
 * What `viewer` sees of the game (leaflet pp. 2–5; the spec, Who sees what): their own hand with its numbers and every other hand as a count; the middle by
 * place, face down but for the cards turned up in the turn in progress; the cards revealed in that turn, face up for everybody; the trios won, face up; the mode
 * and whose turn it is.
 *
 * The table is shown as the next card revealed finds it: after a turn that ended on two different numbers, its cards are back in their places, and shown apart
 * under `missed` until the next player begins (reading 6). Nothing says the number of a card once it is back.
 *
 * A spectator, or a viewer who is not at the table, sees what a player sees of the others' hands (reading 8): the platform serves that view to anybody who
 * asks. Once the game is over every card left is face up for everybody, the hands and the middle (reading 9).
 */
export function playerView(state: State, viewer: string | null): PlayerView {
  const s = state
  const over = isOver(s)
  const seat = viewer === null ? -1 : seatOf(s.seats, viewer)
  const missed = failed(s)
  const table = afterPutBack(s)
  const players: PublicSeat[] = s.seats.map((id, i) => {
    const hand = table.hands[i] ?? []
    return {
      id,
      cards: hand.length,
      hand: over || i === seat ? hand.map((card) => faceOf(s, card)) : null,
      trios: triosOf(s, i).map((trio) => trio.map((card) => faceOf(s, card))),
    }
  })
  const middle: MiddleSlot[] = table.middle.map((card, place) => {
    if (card !== null) return { face: over ? faceOf(s, card) : null }
    const up = table.shown.find((shown) => "place" in shown && shown.place === place)
    return up === undefined ? null : { face: faceOf(s, up.card) }
  })
  return {
    options: { ...s.options },
    mode: modeOf(s.options),
    me: seat >= 0 ? viewer : null,
    turn: over ? null : playerAt(s.seats, s.turn),
    players,
    middle,
    shown: table.shown.map((shown) => shownCard(s, shown)),
    missed: missed ? s.shown.map((shown) => shownCard(s, shown)) : [],
    // The trios won, beside every player: what the leaflet shows during the game and what decides nothing at the end (reading 5)
    standings: s.seats.map((playerId, i) => ({ playerId, score: triosOf(s, i).length })),
    results: results(s),
  }
}
