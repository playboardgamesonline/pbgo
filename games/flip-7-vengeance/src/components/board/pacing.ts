import type { VengeanceEvent } from "@flip-7-vengeance/engine"
import type { LogLine } from "@pbgo/core/lib/game-types"
import { PACE, type Pace, paceOf } from "@pbgo/core/lib/move-pace"
import type { Field } from "@pbgo/table"

/**
 * The pace of a move, in seconds: how long each thing that happened keeps the table busy before the next one begins. Flip 7's (`games/flip-7/src/components/board/pacing.ts`), with this game's events, on the beats every board shares (`PACE` of core, `docs/engine/02-components/33-pace.md`): only the card played on a player and the start of a round keep values of their own, as in Flip 7. A card turned over takes about as long as it
 * needs to land, so the four cards of a Flip Four come one after the other, and a stay or a bust is quick. The Pace folder of the debug panel edits these (`scene.tsx` binds them with `useSettings`); nothing here moves anything, it only says when.
 */
export const PACE_SETTINGS = {
  /** The opening deal: a card goes out this soon after the one before it, so that the cards go round the table with the first ones still in the air */
  deal: PACE.dealSeat,
  /** A card turned over by a hit */
  hit: PACE.card,
  /** Each of the four cards of a Flip Four, and the card of a Just One More: the next is turned over when this one is about to land */
  flip: PACE.card,
  /** A card played on a player: what it makes them do starts when it has arrived */
  play: 0.5,
  /** A card that changes line (a Steal, a Swap) or leaves one (a Discard, the Unlucky 7): it flies from where it lay, and the next thing waits for it */
  move: PACE.card,
  /** A bust, a card nobody can get, the discard pile shuffled into a new draw pile, a stay, a Flip 7, the end of a round and of the game, and the start of a round */
  bust: PACE.quiet,
  discarded: PACE.quiet,
  reshuffle: PACE.card,
  stay: PACE.quiet,
  flip7: PACE.quiet,
  end: PACE.roundEnd,
  over: PACE.over,
  round: 0.15,
  /** How long a card needs to land once it has set out: a move is over when the last card has landed */
  landing: PACE.landing,
}

export const PACE_FIELDS: Record<keyof typeof PACE_SETTINGS, Field> = {
  deal: ["deal (s)", 0, 1, 0.01],
  hit: ["hit (s)", 0.1, 2, 0.01],
  flip: ["flip (s)", 0.1, 2, 0.01],
  play: ["card played (s)", 0, 2, 0.01],
  move: ["card moved (s)", 0, 2, 0.01],
  bust: ["bust (s)", 0, 2, 0.01],
  discarded: ["card discarded (s)", 0, 2, 0.01],
  reshuffle: ["deck reshuffled (s)", 0, 2, 0.01],
  stay: ["stay (s)", 0, 2, 0.01],
  flip7: ["flip 7 (s)", 0, 2, 0.01],
  end: ["end of a round (s)", 0, 2, 0.01],
  over: ["end of the game (s)", 0, 2, 0.01],
  round: ["start of a round (s)", 0, 1, 0.01],
  landing: ["a card lands in (s)", 0.2, 2, 0.01],
}

/** How long each thing that happened keeps the table busy, in seconds */
function beatOf(event: VengeanceEvent): number {
  const P = PACE_SETTINGS
  switch (event.kind) {
    case "draw":
      return event.how === "deal" ? P.deal : event.how === "hit" ? P.hit : P.flip
    case "play":
      return P.play
    case "steal":
    case "swap":
    case "remove":
    case "unlucky":
      return P.move
    case "bust":
      return P.bust
    case "discarded":
      return P.discarded
    case "reshuffle":
      return P.reshuffle
    case "stay":
      return P.stay
    case "flip7":
      return P.flip7
    case "end":
      return P.end
    case "over":
      return P.over
    case "round":
      return P.round
  }
}

export type Timeline = Pace & {
  /** Seconds that each card that was turned over by that move waits before it comes in, by id: one after the other, in the order the engine said */
  entrances: Map<number, number>
}

/**
 * When each thing of the last move happens, from the lines of the log (`useGameLog`): the log says what happened and in what order, the board decides how long each takes (`paceOf`). The view is drawn at once and is what is there; this is what
 * the board waits with: the cards come in one after the other, and the words that say how the move ended wait for it to end. With `instant` (the visitor asks for less motion) nothing waits.
 */
export function timelineOf(lines: readonly LogLine<VengeanceEvent>[], instant = false): Timeline {
  const entrances = new Map<number, number>()
  const pace = paceOf(lines, { beat: beatOf, landing: PACE_SETTINGS.landing, instant }, (event, cursor) => {
    if (event.kind === "draw") entrances.set(event.card.id, cursor.land())
  })
  return { ...pace, entrances }
}
