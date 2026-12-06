import type { Face, SkullKingEvent } from "@skull-king/engine"
import type { LogLine } from "@pbgo/core/lib/game-types"
import { PACE, type Pace, paceOf } from "@pbgo/core/lib/move-pace"
import type { Field } from "@pbgo/table"

/**
 * The pace of a move, in seconds: how long each thing that happened keeps the table busy before the next one begins. A card takes about as long as it needs to land, a bid is quick, a trick that is won stays whole in the middle a while before anything else
 * of the same move happens, so that it is read (the owner's rule: transitions slow enough to read). The Pace folder of the debug panel edits these (`scene.tsx` binds them with `useSettings`); nothing here moves anything, it only says when.
 */
export const PACE_SETTINGS = {
  /** A round dealt: what lay on the table goes back, and the cards come in to every hand */
  round: 1.2,
  /** A bid made: the bid card, face down, comes to the player's seat */
  bid: PACE.quiet,
  /** The bids shown together: the bid cards turn over */
  bids: PACE.card,
  /** A card played: it flies from the hand to the trick */
  play: PACE.card,
  /** A trick won: it stays whole in the middle this long before the next card of the same move comes (Graybeard's ghost, who leads at once when he wins) */
  trick: 1.4,
  /** The round scored: the cards that earned a bonus come up on the tricks of their players, the points on the plates */
  scored: PACE.roundEnd,
  /** A tie for the highest total, and the end of the game */
  tie: PACE.quiet,
  over: PACE.over,
  /** How long a trick that lay won in the middle stays there once the next card is played, before it is gathered: a winner who leads at once (a quick player, a fallback, Graybeard's ghost) still lets it be read */
  linger: 0.5,
  /** How long the cards of a trick that is gathered take to reach the tricks of its winner, before the card that leads the next one sets out */
  gather: PACE.tidy,
  /** How long a card needs to land once it has set out: a move is over when the last card has landed */
  /** Skull King's own: a card flies a short way to the trick */
  landing: 0.6,
}

export const PACE_FIELDS: Record<keyof typeof PACE_SETTINGS, Field> = {
  round: ["round dealt (s)", 0, 4, 0.05],
  bid: ["bid made (s)", 0, 2, 0.05],
  bids: ["bids shown (s)", 0, 3, 0.05],
  play: ["card played (s)", 0, 3, 0.05],
  trick: ["trick won, held (s)", 0, 4, 0.05],
  scored: ["round scored (s)", 0, 3, 0.05],
  tie: ["tie (s)", 0, 2, 0.05],
  over: ["game over (s)", 0, 2, 0.05],
  linger: ["trick won, kept once the next is led (s)", 0, 2, 0.05],
  gather: ["trick gathered in (s)", 0, 2, 0.05],
  landing: ["a card lands in (s)", 0.2, 2, 0.01],
}

/** How long each thing that happened keeps the table busy, in seconds */
function beatOf(event: SkullKingEvent): number {
  return PACE_SETTINGS[event.kind]
}

/** A card played to a trick, as the log names it: who played it (`null`: Graybeard's ghost) and the card */
export type Played = { by: string | null; card: Face }

/** The last trick won, while it lies in the middle: its cards, its winner (`null`: the ghost) and the card that won it */
type Lying = { plays: Played[]; winner: string | null; card: number }

/** A card that came into the trick with the last move: who played it, and when it sets out of their hand (or of the ghost's pile) */
export type Arrival = { by: string | null; delay: number }

/** A trick gathered with the last move: its cards, where they lay, go to the tricks of its winner (`null`: the ghost) `at` seconds into the move */
export type Gather = { plays: Played[]; winner: string | null; at: number }

export type Timeline = Pace & {
  /** Where each card that came into the trick with the last move comes from, and when, by card id */
  entrances: Map<number, Arrival>
  /** The players whose bid card came to their seat with the last move, and when */
  bids: Map<string, number>
  /** The tricks gathered with the last move: a trick that lay in the middle when the next one began, or one won and gathered in the same move */
  gathers: Gather[]
  /** The last move dealt a round: the cards of the hands come in from where they are dealt, and what lay on the table goes back first */
  dealt: boolean
  /** The trick that lay in the middle when the round was dealt (the last of the round before), which goes back with the rest */
  cleared: Played[]
  /** The last move scored a round, and when: the cards that earned a bonus come up then */
  scoredAt: number | null
  /** The card that won the trick that lies won in the middle now, by id, from the whole log: it is lit there until the trick is gathered. `null` while none lies there */
  lastWinner: number | null
}

/**
 * When each thing of the last move happens, from the lines of the log (`useGameLog`): the log says what happened and in what order, the board decides how long each takes (`paceOf`). The view is drawn at once and is what is there; this is what the board waits
 * with: the cards fly from the hands to the trick one after the other, a trick won stays whole a while, the trick that lay in the middle is gathered to its winner before the next one is led, and the words that say how the move ended wait for it to end. With
 * `instant` (the visitor asks for less motion) nothing waits and nothing flies.
 *
 * What lay in the middle before a move is read from the log too: the cards of the trick going on and the last trick won, which stays in the middle until the next card is played (reading 11), or until the deal at the end of a round.
 */
export function timelineOf(lines: readonly LogLine<SkullKingEvent>[], instant = false): Timeline {
  const entrances = new Map<number, Arrival>()
  const bids = new Map<string, number>()
  const gathers: Gather[] = []
  const cleared: Played[] = []
  let dealt = false
  let scoredAt: number | null = null
  const P = PACE_SETTINGS
  // The trick going on and the trick that lies won in the middle, before each event, from the start of the log: only what was there before the last move is used
  let current: Played[] = []
  let lying: Lying | null = null
  const before = new Map<SkullKingEvent, { current: Played[]; lying: Lying | null }>()
  for (const { event } of lines) {
    before.set(event, { current, lying })
    if (event.kind === "round") {
      current = []
      lying = null
    } else if (event.kind === "play") {
      if (current.length === 0) lying = null
      current = [...current, { by: event.by, card: event.card }]
    } else if (event.kind === "trick") {
      lying = { plays: current, winner: event.winner, card: event.card.id }
      current = []
    }
  }
  const pace = paceOf(lines, { beat: beatOf, landing: P.landing, instant }, (event, cursor) => {
    const was = before.get(event)
    switch (event.kind) {
      case "round":
        dealt = true
        // the last trick of the round before goes back with every other card to be shuffled, and the hands come in
        cleared.push(...(was?.lying?.plays ?? []))
        cursor.land()
        break
      case "bid":
        bids.set(event.by, cursor.land())
        break
      case "play": {
        // the first card of a trick: the trick that lay won in the middle is gathered to its winner first
        if (was && was.current.length === 0 && was.lying) {
          gathers.push({ plays: was.lying.plays, winner: was.lying.winner, at: cursor.land(cursor.at + P.linger) })
          cursor.hold(P.linger + P.gather)
        }
        entrances.set(event.card.id, { by: event.by, delay: cursor.land() })
        break
      }
      case "scored":
        scoredAt = cursor.land()
        break
      default:
        break
    }
  })
  return { ...pace, entrances, bids, gathers, dealt, cleared, scoredAt, lastWinner: lying?.card ?? null }
}
