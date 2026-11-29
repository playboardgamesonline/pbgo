import { facesOfIds, playerAt, seatOf } from "@pbgo/engine-kit"
import { CATALOGUE, COLORS } from "./catalogue"
import { canClue, canDiscard, faceOf, handOf, isOver, scoreOf } from "./machine"
import { notesShown } from "./options"
import { results } from "./results"
import type { HandCard, HeldCard, PlayerView, PublicHand, State } from "./types"

/** A card of a hand as `seesFace` allows: its face or none, its notes when the table shows them, and its shift, which every viewer reads. */
function handCard(s: State, card: HeldCard, seesFace: boolean, notes: boolean): HandCard {
  return {
    id: card.id,
    face: seesFace ? faceOf(s, card.id) : null,
    notes: notes ? { color: card.color, value: card.value, notColors: [...card.notColors], notValues: [...card.notValues] } : null,
    shifted: card.shifted,
  }
}

/**
 * What `viewer` sees of the game (2019 rulebook, pp. 2–5): every hand but their own with its faces, their own as ids, with the notes of every card (unless the
 * table switched them off: the option `clue-notes`) and the shifts; the fireworks, the discard pile, the tokens, the count of the draw pile, whose turn it is
 * and the last round. The draw pile is never shown.
 *
 * A spectator, or a viewer who is not at the table, sees no face of any hand (the reading validated with the plan): the platform serves that view to anybody
 * who asks, a seated player without their cookie included, so a face shown to them would be shown to its holder. Once the game is over every hand lies face
 * up for everybody.
 */
export function playerView(state: State, viewer: string | null): PlayerView {
  const s = state
  const over = isOver(s)
  const seat = viewer === null ? -1 : seatOf(s.seats, viewer)
  const notes = notesShown(s.options)
  const hands: PublicHand[] = s.seats.map((playerId, i) => ({
    playerId,
    cards: handOf(s, i).map((card) => handCard(s, card, over || (seat >= 0 && seat !== i), notes)),
  }))
  const score = scoreOf(s)
  return {
    options: { ...s.options },
    me: seat >= 0 ? viewer : null,
    turn: over ? null : playerAt(s.seats, s.turn),
    can: { clue: !over && canClue(s), discard: !over && canDiscard(s) },
    hands,
    fireworks: COLORS.map((color, i) => ({ color, cards: facesOfIds(s.ids, CATALOGUE, s.fireworks[i] ?? []) })),
    discard: facesOfIds(s.ids, CATALOGUE, s.discard),
    deck: s.deck.length,
    clues: s.clues,
    mistakes: s.mistakes,
    turnsLeft: s.turnsLeft,
    score,
    // The players share one score: the table's, beside every player (the owner's choice for the list of the players)
    standings: s.seats.map((playerId) => ({ playerId, score })),
    results: results(s),
  }
}
