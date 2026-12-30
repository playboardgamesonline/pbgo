import type { Card, GameEvent } from "@tarot/engine"
import type { LogLine } from "@pbgo/core/lib/game-types"
import { PACE, type Pace, paceOf } from "@pbgo/core/lib/move-pace"
import type { Field } from "@pbgo/table"

/**
 * The pace of a move, in seconds: how long each thing that happened keeps the table busy before the next one begins. A card takes about as long as it needs to land, a trick won stays whole in the middle a while so
 * that it is read. The Pace folder of the debug panel edits these (`scene.tsx` binds them with `useSettings`); nothing here moves anything, it only says when. Every board paces its moves from the lines of the log
 * this way, never with a clock of its own (`docs/engine/02-components/33-pace.md`).
 */
export const PACE_SETTINGS = {
  /** A round dealt: the cards come in to every hand */
  newRound: 1.4,
  /** A player bids: nothing moves, the word under their name says it */
  bid: 0.3,
  /** Nobody took: the cards are dealt again */
  redeal: 0.6,
  /** The taker at 5 calls a king */
  called: 0.4,
  /** The chien is turned up for all to see */
  chienShown: 0.9,
  /** The taker puts cards aside */
  discarded: 0.6,
  /** A card played: it flies from the hand to the trick */
  cardPlayed: PACE.card,
  /** The called king is played: its player is the partner */
  partnerKnown: 0.6,
  handfulShown: 1.2,
  slamSaid: 0.6,
  /** A trick won: it stays whole in the middle this long before the next thing of the same move */
  trickWon: 1.2,
  /** A round is scored: the points go under the names */
  roundScored: 0.8,
  /** How long a trick that lay won in the middle stays there once the next card is played, before it is gathered */
  linger: 0.4,
  /** How long the cards of a trick that is gathered take to reach their winner */
  gather: PACE.tidy,
  /** How long a card needs to land once it has set out */
  landing: 0.6,
}

export const PACE_FIELDS: Record<keyof typeof PACE_SETTINGS, Field> = {
  newRound: ["round dealt (s)", 0, 4, 0.05],
  bid: ["bid (s)", 0, 2, 0.05],
  redeal: ["new deal (s)", 0, 3, 0.05],
  called: ["king called (s)", 0, 3, 0.05],
  chienShown: ["chien shown (s)", 0, 3, 0.05],
  discarded: ["cards put aside (s)", 0, 3, 0.05],
  cardPlayed: ["card played (s)", 0, 3, 0.05],
  partnerKnown: ["partner known (s)", 0, 2, 0.05],
  handfulShown: ["poignée shown (s)", 0, 3, 0.05],
  slamSaid: ["chelem said (s)", 0, 2, 0.05],
  trickWon: ["trick won, held (s)", 0, 4, 0.05],
  roundScored: ["round scored (s)", 0, 3, 0.05],
  linger: ["trick won, kept once the next is led (s)", 0, 2, 0.05],
  gather: ["trick gathered in (s)", 0, 2, 0.05],
  landing: ["a card lands in (s)", 0.2, 2, 0.01],
}

/** A card played to a trick, as the log names it: who played it and the card */
export type Played = { by: string; card: Card }

/** A card that came into the trick with the last move: who played it, and when it sets out of their hand */
export type Arrival = { by: string; delay: number }

/** A trick gathered with the last move: its cards go to its winner `at` seconds into the move */
export type Gather = { plays: Played[]; winner: string; at: number }

export type Timeline = Pace & {
  /** Where each card that came into the trick with the last move comes from, and when, by card id */
  entrances: Map<string, Arrival>
  /** The tricks gathered with the last move */
  gathers: Gather[]
  /** The last move dealt a round: the cards of the hands come in from where they are dealt */
  dealt: boolean
}

/**
 * When each thing of the last move happens, from the lines of the log (`useGameLog`): the cards fly from the hands to the trick one after the other, a trick won stays whole a while, then it is gathered to its winner,
 * and the words that say how the move ended wait for it to end. With `instant` (less motion) nothing waits.
 */
export function timelineOf(lines: readonly LogLine<GameEvent>[], instant = false): Timeline {
  const entrances = new Map<string, Arrival>()
  const gathers: Gather[] = []
  let dealt = false
  const P = PACE_SETTINGS
  // the trick going on before each event, from the start of the log
  let current: Played[] = []
  const before = new Map<GameEvent, Played[]>()
  for (const { event } of lines) {
    before.set(event, current)
    if (event.type === "cardPlayed") current = [...current, { by: event.playerId, card: event.card }]
    else if (event.type === "trickWon" || event.type === "newRound") current = []
  }
  const pace = paceOf(lines, { beat: (event: GameEvent) => P[event.type], landing: P.landing, instant }, (event, cursor) => {
    switch (event.type) {
      case "newRound":
        dealt = true
        cursor.land()
        break
      case "cardPlayed":
        entrances.set(event.card.id, { by: event.playerId, delay: cursor.land() })
        break
      case "trickWon":
        gathers.push({ plays: before.get(event) ?? [], winner: event.playerId, at: cursor.land(cursor.at + P.linger) })
        cursor.hold(P.linger + P.gather)
        break
    }
  })
  return { ...pace, entrances, gathers, dealt }
}
