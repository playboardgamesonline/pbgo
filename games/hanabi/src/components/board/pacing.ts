import type { Color, HanabiEvent } from "@hanabi/engine"
import type { LogLine } from "@pbgo/core/lib/game-types"
import { PACE, type Pace, paceOf } from "@pbgo/core/lib/move-pace"
import type { Field } from "@pbgo/table"

/**
 * The pace of a move, in seconds: how long each thing that happened keeps the table busy before the next one begins. A card takes about as long as it needs to land, a piece of information as long as it takes to see which cards it points at. The Pace folder
 * of the debug panel edits these (`scene.tsx` binds them with `useSettings`); nothing here moves anything, it only says when. Slow on purpose (the owner's word for every board: what happens must be read, the opening deal above all).
 */
export const PACE_SETTINGS = {
  /** The opening deal: the seconds between two cards dealt, one card to each player in turn, round after round */
  deal: PACE.dealSeat,
  /** A piece of information: how long the cards it points at stand out of their hand */
  clue: PACE.read,
  /** A card discarded or played, and what it brings: the firework complete (its burst laid), a mistake (the Error tiles turned) */
  discard: PACE.card,
  play: PACE.card,
  complete: PACE.card + 0.3,
  mistake: PACE.card + 0.5,
  /** A card drawn, from the draw pile to the left end of a hand */
  draw: PACE.card,
  /** The last card drawn, and the end of the game */
  lastRound: PACE.quiet,
  end: PACE.over,
  /** A bonus tile of 5 Flamboyants turned over, so that its picture is read */
  tile: PACE.card + 0.3,
  /** How long a card needs to land once it has set out: a move is over when the last card has landed */
  landing: PACE.landing,
}

export const PACE_FIELDS: Record<keyof typeof PACE_SETTINGS, Field> = {
  deal: ["deal: between two cards (s)", 0, 1, 0.01],
  clue: ["information shown (s)", 0.5, 6, 0.05],
  discard: ["card discarded (s)", 0, 2, 0.01],
  play: ["card played (s)", 0, 2, 0.01],
  complete: ["firework complete (s)", 0, 3, 0.01],
  mistake: ["mistake (s)", 0, 3, 0.01],
  draw: ["card drawn (s)", 0, 2, 0.01],
  lastRound: ["last round (s)", 0, 2, 0.01],
  end: ["end of the game (s)", 0, 2, 0.01],
  tile: ["bonus tile turned (s)", 0, 3, 0.01],
  landing: ["a card lands in (s)", 0.2, 2, 0.01],
}

/** How long each thing that happened keeps the table busy, in seconds (the opening deal holds the move by itself, `dealSeconds`) */
function beatOf(event: HanabiEvent): number {
  const P = PACE_SETTINGS
  switch (event.kind) {
    case "start":
      return 0
    case "clue":
      return P.clue
    case "discard":
      return P.discard
    case "play":
      return P.play
    case "complete":
      return P.complete
    case "mistake":
      return P.mistake
    case "draw":
      return P.draw
    case "lastRound":
      return P.lastRound
    case "end":
      return P.end
    case "tile":
      return P.tile
    case "recycle":
      return P.discard
    case "replay":
      return P.play
  }
}

/** How long the opening deal of `cards` cards takes: one after the other, a `deal` apart */
export const dealSeconds = (cards: number) => Math.max(0, cards - 1) * PACE_SETTINGS.deal

/** A piece of information of the last move, while the cards it points at stand out: when it begins and how long it lasts */
export type Pointed = { ids: readonly number[]; at: number; duration: number }

export type Timeline = Pace & {
  /** When each card drawn with that move comes in from the draw pile, by card id: a card drawn goes to the left end of a hand, from above the pile */
  drawn: Map<number, number>
  /** The pieces of information of that move, while the cards they point at stand out */
  pointed: Pointed[]
  /** When each firework completed with that move gets its burst */
  bursts: Map<Color, number>
  /** When the Error tiles turn, after a mistake of that move */
  mistakeAt: number | null
  /** The move is the opening deal: the cards of the hands come in from the draw pile, one after the other */
  opening: boolean
}

/**
 * When each thing of the last move happens, from the lines of the log (`useGameLog`): the log says what happened and in what order, the board decides how long each takes (`paceOf`). The view is drawn at once and is what is there; this is what the board waits
 * with: the cards come in one after the other, the cards a piece of information points at stand out, and the words that say how the move ended wait for it to end. `dealt` is how many cards the opening deal gives (the players times the size of a hand). With
 * `instant` (the visitor asks for less motion) nothing waits and nothing stands out.
 */
export function timelineOf(lines: readonly LogLine<HanabiEvent>[], dealt: number, instant = false): Timeline {
  const drawn = new Map<number, number>()
  const pointed: Pointed[] = []
  const bursts = new Map<Color, number>()
  let mistakeAt: number | null = null
  let opening = false
  const pace = paceOf(lines, { beat: beatOf, landing: PACE_SETTINGS.landing, instant }, (event, cursor) => {
    switch (event.kind) {
      case "start":
        opening = true
        // the deal goes round the table before the first player plays: the last card dealt sets out after all the others
        cursor.land(cursor.at + dealSeconds(dealt))
        cursor.hold(dealSeconds(dealt))
        break
      case "clue":
        pointed.push({ ids: [...event.cards], at: cursor.at, duration: PACE_SETTINGS.clue })
        break
      case "discard":
      case "play":
        cursor.land()
        break
      case "mistake":
        cursor.land()
        mistakeAt = cursor.at + PACE_SETTINGS.landing * 0.6
        break
      case "complete":
        bursts.set(event.color, cursor.at)
        break
      case "draw":
        drawn.set(event.card, cursor.land())
        break
      default:
        break
    }
  })
  return { ...pace, drawn, pointed, bursts, mistakeAt, opening }
}
