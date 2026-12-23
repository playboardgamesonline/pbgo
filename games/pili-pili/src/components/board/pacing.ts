import type { Face, PiliPiliEvent } from "@pili-pili/engine"
import type { LogLine } from "@pbgo/core/lib/game-types"
import { PACE, type Pace, paceOf } from "@pbgo/core/lib/move-pace"
import type { Field } from "@pbgo/table"

/**
 * The pace of a move, in seconds: how long each thing that happened keeps the table busy before the next one begins. A card takes about as long as it needs to land, a bet is quick, a trick won stays whole in the
 * middle a while so that it is read. The Pace folder of the debug panel edits these (`scene.tsx` binds them with `useSettings`); nothing here moves anything, it only says when.
 */
export const PACE_SETTINGS = {
  /** A round dealt: the trick that lay in the middle goes back, and the cards come in to every hand */
  round: 1.2,
  /** The look of Three seconds or Blind is over: the hands turn face down */
  hidden: PACE.quiet,
  /** A bet made: the plate says it */
  bet: PACE.quiet,
  /** Cards passed, a card drawn, a choice made at once with the others, the partners shown, a player picked to swap with, the cards swapped */
  passed: PACE.card,
  drawn: PACE.card,
  chose: PACE.quiet,
  partners: PACE.quiet,
  swap: PACE.quiet,
  swapped: PACE.card,
  /** A card played: it flies from the hand to the trick */
  play: PACE.card,
  /** A trick won: it stays whole in the middle this long before the next thing of the same move */
  trick: 1.2,
  /** The round scored: the Pilis on the plates; the end of the game */
  scored: PACE.roundEnd,
  over: PACE.over,
  /** How long a trick that lay won in the middle stays there once the next card is played, before it is gathered */
  linger: 0.4,
  /** How long the cards of a trick that is gathered take to reach their winner */
  gather: PACE.tidy,
  /** How long a card needs to land once it has set out */
  landing: 0.6,
}

export const PACE_FIELDS: Record<keyof typeof PACE_SETTINGS, Field> = {
  round: ["round dealt (s)", 0, 4, 0.05],
  hidden: ["hands hidden (s)", 0, 2, 0.05],
  bet: ["bet made (s)", 0, 2, 0.05],
  passed: ["cards passed (s)", 0, 3, 0.05],
  drawn: ["card drawn (s)", 0, 3, 0.05],
  chose: ["choice made (s)", 0, 2, 0.05],
  partners: ["partners shown (s)", 0, 2, 0.05],
  swap: ["player picked to swap (s)", 0, 2, 0.05],
  swapped: ["cards swapped (s)", 0, 3, 0.05],
  play: ["card played (s)", 0, 3, 0.05],
  trick: ["trick won, held (s)", 0, 4, 0.05],
  scored: ["round scored (s)", 0, 3, 0.05],
  over: ["game over (s)", 0, 2, 0.05],
  linger: ["trick won, kept once the next is led (s)", 0, 2, 0.05],
  gather: ["trick gathered in (s)", 0, 2, 0.05],
  landing: ["a card lands in (s)", 0.2, 2, 0.01],
}

/** How long each thing that happened keeps the table busy */
const beatOf = (event: PiliPiliEvent): number => PACE_SETTINGS[event.kind]

/** A card played to a trick, as the log names it: who played it, the card and the Joker's value */
export type Played = { by: string; card: Face; value?: number }

/** A card that came into the trick with the last move: who played it, and when it sets out of their hand */
export type Arrival = { by: string; delay: number }

/** A trick gathered with the last move: its cards go to its winner `at` seconds into the move */
export type Gather = { plays: Played[]; winner: string; at: number }

export type Timeline = Pace & {
  /** Where each card that came into the trick with the last move comes from, and when, by card id */
  entrances: Map<number, Arrival>
  /** The tricks gathered with the last move: the one that lay in the middle when the next one began */
  gathers: Gather[]
  /** The last move dealt a round: the cards of the hands come in from where they are dealt */
  dealt: boolean
  /** The trick that lay in the middle when the round was dealt, which goes back with the rest */
  cleared: Played[]
  /** The card that won the trick lying in the middle now, by id: it is lit there until the trick is gathered */
  lastWinner: number | null
}

/**
 * When each thing of the last move happens, from the lines of the log (`useGameLog`): the cards fly from the hands to the trick one after the other (with Together, all at once), a trick won
 * stays whole a while, the trick that lay in the middle is gathered to its winner before the next one is led, and the words that say how the move ended wait for it to end. With `instant` (less motion) nothing waits.
 */
export function timelineOf(lines: readonly LogLine<PiliPiliEvent>[], instant = false): Timeline {
  const entrances = new Map<number, Arrival>()
  const gathers: Gather[] = []
  const cleared: Played[] = []
  let dealt = false
  const P = PACE_SETTINGS
  // the trick going on and the trick that lies won in the middle before each event, from the start of the log
  let current: Played[] = []
  type Lying = { plays: Played[]; winner: string; card: number } | null
  let lying: Lying = null as Lying
  const before = new Map<PiliPiliEvent, { current: Played[]; lying: Lying }>()
  for (const { event } of lines) {
    before.set(event, { current, lying })
    if (event.kind === "round") {
      current = []
      lying = null
    } else if (event.kind === "play") {
      if (current.length === 0) lying = null
      current = [...current, { by: event.by, card: event.card, ...(event.value === undefined ? {} : { value: event.value }) }]
    } else if (event.kind === "trick") {
      lying = { plays: current, winner: event.winner, card: event.card.id }
      current = []
    }
  }
  // With Together the cards of a trick are played in one move: they set out side by side, the viewer's own with the others, instead of one after the other
  const beside = new Set(lines.filter(({ v, event }, i) => event.kind === "play" && lines[i + 1]?.v === v && lines[i + 1]?.event.kind === "play").map(({ event }) => event))
  const beat = (event: PiliPiliEvent) => (beside.has(event) ? 0 : beatOf(event))
  const pace = paceOf(lines, { beat, landing: P.landing, instant }, (event, cursor) => {
    const was = before.get(event)
    switch (event.kind) {
      case "round":
        dealt = true
        cleared.push(...(was?.lying?.plays ?? []))
        cursor.land()
        break
      case "play":
        // the first card of a trick: the trick that lay won in the middle is gathered to its winner first
        if (was && was.current.length === 0 && was.lying) {
          // (with Together it has lain there while everybody chose: it leaves at once, and the new cards come as it goes)
          const linger = beside.has(event) ? 0 : P.linger
          gathers.push({ plays: was.lying.plays, winner: was.lying.winner, at: cursor.land(cursor.at + linger) })
          cursor.hold(linger + (beside.has(event) ? P.gather / 2 : P.gather))
        }
        entrances.set(event.card.id, { by: event.by, delay: cursor.land() })
        break
      default:
        break
    }
  })
  return { ...pace, entrances, gathers, dealt, cleared, lastWinner: lying?.card ?? null }
}
