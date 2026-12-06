import type { TimeBombEvent } from "@timebomb/engine"
import type { LogLine } from "@pbgo/core/lib/game-types"
import { PACE, type Pace, paceOf } from "@pbgo/core/lib/move-pace"
import type { Field } from "@pbgo/table"

/**
 * The pace of a move, in seconds: how long each thing that happened keeps the table busy before the next one begins. A wire that is cut flies from its place to the middle and turns over as it goes; a deal sends the cards out one after the other, round
 * the table; the end turns everything face up. The Pace folder of the debug panel edits these (`scene.tsx` binds them with `useSettings`); nothing here moves anything, it only says when.
 */
export const PACE_SETTINGS = {
  /** A role card dealt at the start of the game: the next goes out this soon after it */
  role: 0.14,
  /** A wire card dealt: the next goes out this soon after it, so that the cards go round the table with the first ones still in the air */
  deal: PACE.dealCard,
  /** The start of a round, before its first card goes out: the wire just cut has landed */
  round: 0.25,
  /** A player looks at their wires, which takes no time of the table */
  look: 0,
  /** A wire cut: it flies from its place to the middle, turning over, and what comes after waits for it to land */
  cut: PACE.card,
  /** The end: every role and every wire still face down is turned over, then the game is over */
  reveal: PACE.card,
  over: PACE.over,
  /** How long a card needs to land once it has set out: a move is over when the last card has landed */
  landing: PACE.landing,
}

export const PACE_FIELDS: Record<keyof typeof PACE_SETTINGS, Field> = {
  role: ["role card dealt (s)", 0, 1, 0.01],
  deal: ["wire dealt (s)", 0, 1, 0.01],
  round: ["start of a round (s)", 0, 2, 0.01],
  look: ["a player looks (s)", 0, 1, 0.01],
  cut: ["a wire cut (s)", 0.1, 3, 0.01],
  reveal: ["everything turned over (s)", 0, 3, 0.01],
  over: ["end of the game (s)", 0, 2, 0.01],
  landing: ["a card lands in (s)", 0.2, 2, 0.01],
}

/** How long each thing that happened keeps the table busy, in seconds */
function beatOf(event: TimeBombEvent): number {
  const P = PACE_SETTINGS
  switch (event.kind) {
    case "role":
      return P.role
    case "round":
      return P.round
    case "look":
      return P.look
    case "cut":
      return P.cut
    case "reveal":
      return P.reveal
    case "over":
      return P.over
  }
}

/** The key of a place of a row in a round: a card of a row is drawn under it, so that a new deal brings new cards and a cut empties a place */
export const placeKey = (round: number, player: string, position: number) => `${round}:${player}:${position}`

/** A wire cut by the last move: whose row it lay in, at which place, and when it sets out for the middle */
export type CutFlight = { from: string; position: number; delay: number }

export type Timeline = Pace & {
  /** Each wire cut by that move, by the id of the wire: where it lay and when it sets out */
  cuts: Map<number, CutFlight>
  /** When each role card dealt by that move sets out, by player: the opening deal */
  roles: Map<string, number>
  /** When each wire dealt by that move sets out from the middle, by its place (`placeKey`): one card to each player in turn, from the first player of the round */
  dealt: Map<string, number>
  /** When everything is turned face up, at the end of the game: the second of the move, or null when that move does not end it */
  revealAt: number | null
}

/**
 * When each thing of the last move happens, from the lines of the log (`useGameLog`): the log says what happened and in what order, the board decides how long each takes (`paceOf`). The view is drawn at once and is what is there; this is what the
 * board waits with: the wire cut flies to the middle, the next round is dealt round the table once it has landed, and the end is turned face up last. With `instant` (the visitor asks for less motion) nothing waits.
 */
export function timelineOf(lines: readonly LogLine<TimeBombEvent>[], instant = false): Timeline {
  const cuts = new Map<number, CutFlight>()
  const roles = new Map<string, number>()
  const dealt = new Map<string, number>()
  let revealAt: number | null = null
  const P = PACE_SETTINGS
  const last = lines.reduce((greatest, line) => Math.max(greatest, line.v), 0)
  // The players a round is dealt to, in the order of the lines of the move that say they looked: the seat order
  const lookers = lines.filter((line) => line.v === last && line.event.kind === "look").map((line) => (line.event as Extract<TimeBombEvent, { kind: "look" }>).player)
  const pace = paceOf(lines, { beat: beatOf, landing: P.landing, instant }, (event, cursor) => {
    switch (event.kind) {
      case "role":
        roles.set(event.player, cursor.land())
        break
      case "cut":
        cuts.set(event.wire.id, { from: event.from, position: event.position, delay: cursor.land() })
        break
      case "round": {
        // one card to each player in turn, from the first player of the round, until each has `wires`: the deal holds the table for as long as it takes
        const start = lookers.indexOf(event.holder)
        const order = start < 0 ? lookers : [...lookers.slice(start), ...lookers.slice(0, start)]
        let k = 0
        for (let card = 0; card < event.wires; card++) for (const player of order) dealt.set(placeKey(event.number, player, card), cursor.land(cursor.at + P.round + k++ * P.deal))
        cursor.hold(k * P.deal)
        break
      }
      case "reveal":
        revealAt = cursor.at
        cursor.land()
        break
      default:
        break
    }
  })
  return { ...pace, cuts, roles, dealt, revealAt }
}
