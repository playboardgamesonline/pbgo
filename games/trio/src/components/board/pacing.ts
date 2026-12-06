import type { CardNumber, Source, TrioEvent } from "@trio/engine"
import type { LogLine } from "@pbgo/core/lib/game-types"
import { PACE, type Pace, paceOf } from "@pbgo/core/lib/move-pace"
import type { Field } from "@pbgo/table"

/**
 * The pace of a move, in seconds: how long each thing that happened keeps the table busy before the next one begins. A card revealed takes about as long as it needs to land face up; a turn that fails keeps its cards on show long enough to be remembered (the
 * owner's word, and reading 6 of the plan: about two seconds, the same for every player), then sends them back; a trio stays on show a moment, then goes to the player who won it. The Pace folder of the debug panel edits these (`scene.tsx` binds them with
 * `useSettings`); nothing here moves anything, it only says when. Slow on purpose: what happens must be read (the owner's word for every board).
 */
export const PACE_SETTINGS = {
  /** The opening deal: the seconds between two cards dealt, the middle first, then the hands */
  deal: PACE.dealCard,
  /** A card revealed: from the middle, turned face up in its place, or from a hand, laid face up in front of its player */
  reveal: PACE.card,
  /** A turn that failed: how long its cards stay face up once the last one has landed, before they go back */
  missHold: PACE.read,
  /** A trio won: how long its three cards stay where they were revealed, face up, before they go to the player who won it */
  trioHold: 1.1,
  /** The end of the game, after the trio that won it */
  end: PACE.over,
  /** How long a card needs to land once it has set out: a move is over when the last card has landed */
  /** Trio's own: a card is turned over where it lies or laid just in front of its player */
  landing: 0.7,
}

export const PACE_FIELDS: Record<keyof typeof PACE_SETTINGS, Field> = {
  deal: ["deal: between two cards (s)", 0, 0.3, 0.005],
  reveal: ["card revealed (s)", 0, 3, 0.05],
  missHold: ["failed turn on show (s)", 0, 6, 0.05],
  trioHold: ["trio on show (s)", 0, 4, 0.05],
  end: ["end of the game (s)", 0, 3, 0.05],
  landing: ["a card lands in (s)", 0.2, 2, 0.01],
}

/** How long the opening deal of `cards` cards takes: one after the other, a `deal` apart */
export const dealSeconds = (cards: number) => Math.max(0, cards - 1) * PACE_SETTINGS.deal

/** How long each thing that happened keeps the table busy, in seconds (the opening deal and the moments of a turn that ended hold the move by themselves) */
function beatOf(event: TrioEvent): number {
  switch (event.kind) {
    case "reveal":
      return PACE_SETTINGS.reveal
    case "end":
      return PACE_SETTINGS.end
    default:
      return 0
  }
}

/** The cards of the turn the last move ended, while they are still on show: a turn that failed (its cards are the view's `missed`) or a trio, with where each of its three cards was revealed from, in the order revealed (the log's reveals of the turn) */
export type Ending = { kind: "miss" } | { kind: "trio"; by: string; number: CardNumber; sources: Source[] }

export type Timeline = Pace & {
  /** The last move is the start of the game: the opening deal */
  opening: boolean
  /** Where the card the last move revealed came from, and who revealed it: it flies from there. None for a move that revealed nothing (the start) */
  revealed: { by: string; from: Source } | null
  /** How the turn of the last move ended, if it did: its cards stay on show while the move plays out (`busy` of `useMoveClock`), then go back to the hands and the middle, or to the trios of the player who won them */
  ending: Ending | null
}

/** The reveals of the turn that the last `trio` of the log ended, in the order revealed: back from that trio to the end of the turn before (a turn that failed, a trio, the start) */
function turnSources(lines: readonly LogLine<TrioEvent>[], at: number): Source[] {
  const sources: Source[] = []
  for (let i = at - 1; i >= 0; i--) {
    const event = lines[i]!.event
    if (event.kind === "reveal") sources.unshift(event.from)
    else break
  }
  return sources
}

/**
 * When each thing of the last move happens, from the lines of the log (`useGameLog`): the log says what happened and in what order, the board decides how long each takes (`paceOf`). The view is drawn at once and is what is there; this is what the board waits
 * with: the card revealed flies or turns over, then a turn that failed keeps its cards on show for `missHold`, and a trio keeps its three for `trioHold`, and the move is over when that time is up (`settle`): the board draws the cards of the turn where they were
 * revealed for as long as the move plays out (`busy` of core's `useMoveClock`, the one clock of the board), and they go back, or to the player who won them, when it is over, as the words that say how the move ended come. `dealt` is how many cards the opening
 * deal gives (every card of the box). With `instant` (the visitor asks for less motion) nothing is dealt, nothing flies and nothing waits but what is read: the cards of a turn that ended still stay on show for `missHold` or `trioHold`, where they lie,
 * since a card that is not seen is not remembered, and the log never says its number (reading 4). Holding a card still is no motion, as the announcements stay up the same time for that visitor (`docs/design/01-guidelines/04-in-game-rules.md`)
 */
export function timelineOf(lines: readonly LogLine<TrioEvent>[], dealt: number, instant = false): Timeline {
  const P = PACE_SETTINGS
  let opening = false
  let revealed: Timeline["revealed"] = null
  let ending: Ending | null = null
  const v = lines.reduce((greatest, line) => Math.max(greatest, line.v), 0)
  // With less motion the beats and the landings take no time (core's `instant` would hold nothing at all): only the holds of what is read are kept
  const pace = paceOf(lines, { beat: instant ? () => 0 : beatOf, landing: instant ? 0 : P.landing }, (event, cursor) => {
    switch (event.kind) {
      case "start":
        if (instant) break
        opening = true
        // the deal: the middle, then the hands, a card after the other; the last card sets out after all the others
        cursor.land(cursor.at + dealSeconds(dealt))
        cursor.hold(dealSeconds(dealt))
        break
      case "reveal":
        if (instant) break
        revealed = { by: event.by, from: event.from }
        cursor.land()
        break
      case "miss":
        // the cards stay face up once the last one has landed, then go back when the move is over
        ending = { kind: "miss" }
        cursor.hold(P.missHold)
        break
      case "trio": {
        // the three cards stay where they were revealed, then go to the player who won them when the move is over
        const at = lines.findIndex((line) => line.v === v && line.event === event)
        ending = { kind: "trio", by: event.by, number: event.number, sources: turnSources(lines, at) }
        cursor.hold(P.trioHold)
        break
      }
      default:
        break
    }
  })
  return { ...pace, opening, revealed, ending }
}
