import type { CrewEvent, Face } from "@the-crew-the-quest-for-planet-nine/engine"
import type { LogLine } from "@pbgo/core/lib/game-types"
import { PACE, type Pace, paceOf } from "@pbgo/core/lib/move-pace"
import type { Field } from "@pbgo/table"

/**
 * The pace of a move, in seconds: how long each thing that happened keeps the table busy before the next one begins. A card takes about as long as it needs to land, a word of the crew is quick, a trick that is won stays whole in the middle a while before
 * anything else of the same move happens, so that it is read. The Pace folder of the debug panel edits these (`scene.tsx` binds them with `useSettings`); nothing here moves anything, it only says when.
 */
export const PACE_SETTINGS = {
  /** An attempt dealt: the last trick of the attempt before goes back, and the cards come in to every hand */
  attempt: 1.2,
  /** A word of the commander or of the crew: JARVIS seated, a token moved, an answer, a member named, a proposal with its yes or no, a decision, the distress signal, the pink nine announced */
  quiet: PACE.quiet,
  /** A task card that goes to a member: taken, turned up, given out, handed over */
  task: PACE.card,
  /** A card communicated: it comes out of the hand onto the table, the radio token on it */
  communicate: PACE.card,
  /** The cards that change hands: the distress pass, mission 12's draws */
  give: PACE.card,
  /** A card played: it flies from the hand to the trick */
  play: PACE.card,
  /** A trick won: it stays whole in the middle this long before the next card of the same move comes */
  trick: 1.4,
  /** JARVIS's face-down cards turned up, and the tasks fulfilled, whose cards turn face down */
  turned: PACE.card,
  fulfilled: PACE.quiet,
  /** An attempt lost, and the mission completed: the last beat before the announcement */
  lost: PACE.roundEnd,
  won: PACE.over,
  /** How long a trick that lay won in the middle stays there once the next card is played, before it is gathered: a winner who leads at once still lets it be read */
  linger: 0.5,
  /** How long the cards of a trick that is gathered take to reach the tricks of its winner, before the card that leads the next one sets out */
  gather: PACE.tidy,
  /** How long a card needs to land once it has set out: a move is over when the last card has landed. The Crew's cards fly a short way */
  landing: 0.6,
}

export const PACE_FIELDS: Record<keyof typeof PACE_SETTINGS, Field> = {
  attempt: ["attempt dealt (s)", 0, 4, 0.05],
  quiet: ["a word of the crew (s)", 0, 2, 0.05],
  task: ["task card moved (s)", 0, 3, 0.05],
  communicate: ["card communicated (s)", 0, 3, 0.05],
  give: ["card given or drawn (s)", 0, 3, 0.05],
  play: ["card played (s)", 0, 3, 0.05],
  trick: ["trick won, held (s)", 0, 4, 0.05],
  turned: ["JARVIS's card turned up (s)", 0, 3, 0.05],
  fulfilled: ["tasks fulfilled (s)", 0, 2, 0.05],
  lost: ["attempt lost (s)", 0, 3, 0.05],
  won: ["mission completed (s)", 0, 2, 0.05],
  linger: ["trick won, kept once the next is led (s)", 0, 2, 0.05],
  gather: ["trick gathered in (s)", 0, 2, 0.05],
  landing: ["a card lands in (s)", 0.2, 2, 0.01],
}

/** How long each thing that happened keeps the table busy, in seconds */
function beatOf(event: CrewEvent): number {
  const P = PACE_SETTINGS
  switch (event.kind) {
    case "attempt":
      return P.attempt
    case "take":
    case "turnUp":
    case "assign":
    case "handover":
      return P.task
    case "communicate":
      return P.communicate
    case "give":
    case "draw":
      return P.give
    case "play":
      return P.play
    case "trick":
      return P.trick
    case "turned":
      return P.turned
    case "fulfilled":
      return P.fulfilled
    case "lost":
      return P.lost
    case "won":
      return P.won
    case "seat":
    case "tokens":
    case "answer":
    case "named":
    case "proposal":
    case "accepted":
    case "refused":
    case "decided":
    case "passed":
    case "distress":
    case "pinkNine":
      return P.quiet
  }
}

/** A card played to a trick, as the log names it: the member who played it and the card */
export type Played = { member: number; card: Face }

/** The last trick won, while it lies in the middle: its cards, the member who won it and the card that won it */
type Lying = { plays: Played[]; winner: number; card: number }

/**
 * A card that came onto the table with the last move: the member it comes from, when it sets out, and where from: their hand (a card of another player's hand, which the board brings from their held fan), or the table (a card communicated before, which the
 * table flies from where it lay by itself)
 */
export type Arrival = { member: number; delay: number; from: "hand" | "table" }

/** A trick gathered with the last move: its cards, where they lay, go to the tricks of the member who won it `at` seconds into the move */
export type Gather = { plays: Played[]; winner: number; at: number }

export type Timeline = Pace & {
  /** Where each card that came onto the table with the last move comes from, and when, by card id: the cards played to the trick, and a communicated card */
  entrances: Map<number, Arrival>
  /** JARVIS's face-down cards turned up with the last move, by card id, and when they turn */
  turned: Map<number, number>
  /** The tricks gathered with the last move: the trick that lay won in the middle when the next one began */
  gathers: Gather[]
  /** The last move dealt an attempt: the cards of the hands come in from where they are dealt, and what lay on the table goes back first */
  dealt: boolean
  /** The trick that lay in the middle when the attempt was dealt (the last of the attempt before), which goes back with the rest */
  cleared: Played[]
}

/**
 * When each thing of the last move happens, from the lines of the log (`useGameLog`): the log says what happened and in what order, the board decides how long each takes (`paceOf`). The view is drawn at once and is what is there; this is what the board waits
 * with: the cards fly from the hands to the trick one after the other, a trick won stays whole a while, the trick that lay in the middle is gathered to its winner before the next one is led, and the words that say how the move ended wait for it to end. With
 * `instant` (the visitor asks for less motion) nothing waits and nothing flies.
 *
 * What lay on the table before a move is read from the log too: the trick going on and the last trick won, which lies in the middle until the next card is played (open point "which won trick"), and the cards communicated in the attempt going on.
 */
export function timelineOf(lines: readonly LogLine<CrewEvent>[], instant = false): Timeline {
  const entrances = new Map<number, Arrival>()
  const turned = new Map<number, number>()
  const gathers: Gather[] = []
  const cleared: Played[] = []
  let dealt = false
  const P = PACE_SETTINGS
  // The trick going on, the trick that lies won in the middle and the cards communicated in the attempt, before each event, from the start of the log: only what was there before the last move is used
  let current: Played[] = []
  let lying: Lying | null = null
  let radios = new Set<number>()
  const before = new Map<CrewEvent, { current: Played[]; lying: Lying | null; radios: Set<number> }>()
  for (const { event } of lines) {
    before.set(event, { current, lying, radios })
    if (event.kind === "attempt") {
      current = []
      lying = null
      radios = new Set()
    } else if (event.kind === "communicate") radios = new Set([...radios, event.card.id])
    else if (event.kind === "play") {
      if (current.length === 0) lying = null
      current = [...current, { member: event.member, card: event.card }]
    } else if (event.kind === "trick") {
      lying = { plays: current, winner: event.winner, card: event.card.id }
      current = []
    }
  }
  const pace = paceOf(lines, { beat: beatOf, landing: P.landing, instant }, (event, cursor) => {
    const was = before.get(event)
    switch (event.kind) {
      case "attempt":
        dealt = true
        // the last trick of the attempt before goes back with every other card, and the hands come in
        cleared.push(...(was?.lying?.plays ?? []))
        cursor.land()
        break
      case "communicate":
        entrances.set(event.card.id, { member: event.member, delay: cursor.land(), from: "hand" })
        break
      case "play": {
        // the first card of a trick: the trick that lay won in the middle is gathered to its winner first
        if (was && was.current.length === 0 && was.lying) {
          gathers.push({ plays: was.lying.plays, winner: was.lying.winner, at: cursor.land(cursor.at + P.linger) })
          cursor.hold(P.linger + P.gather)
        }
        // a communicated card flies from where it lay on the table; another from the hand of its member (JARVIS's face-up cards lie on the table too: the board knows its member)
        entrances.set(event.card.id, { member: event.member, delay: cursor.land(), from: was?.radios.has(event.card.id) ? "table" : "hand" })
        break
      }
      case "turned": {
        const at = cursor.land()
        for (const card of event.cards) turned.set(card.id, at)
        break
      }
      default:
        break
    }
  })
  return { ...pace, entrances, turned, gathers, dealt, cleared }
}
