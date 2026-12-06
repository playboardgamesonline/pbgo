import type { DnupEvent, Face } from "@dnup/engine"
import type { LogLine } from "@pbgo/core/lib/game-types"
import { PACE, type Pace, paceOf } from "@pbgo/core/lib/move-pace"
import type { Field } from "@pbgo/table"

/**
 * The pace of a move, in seconds: how long each thing that happened keeps the table busy before the next one begins. A card takes about as long as it needs to land, a deal as long as it takes to go round the table. The Pace folder of the debug panel edits
 * these (`scene.tsx` binds them with `useSettings`); nothing here moves anything, it only says when.
 */
export const PACE_SETTINGS = {
  /** A round dealt: the seconds before the first card sets out, then between two cards of one hand, and between two hands round the table */
  round: PACE.quiet,
  dealCard: PACE.dealCard,
  dealSeat: PACE.dealSeat,
  /** A set discarded as a turn begins, a set played, a card added, a set taken, a hand rotated, a set beaten off the table */
  discard: PACE.card,
  play: PACE.card,
  add: PACE.card,
  take: PACE.card,
  rotate: PACE.card,
  beaten: PACE.card,
  /** What is quick: a player out of cards, the end of a round and of the game */
  finish: PACE.quiet,
  end: PACE.roundEnd,
  over: PACE.over,
  /** How long a card needs to land once it has set out: a move is over when the last card has landed */
  landing: PACE.landing,
}

export const PACE_FIELDS: Record<keyof typeof PACE_SETTINGS, Field> = {
  round: ["deal: first card (s)", 0, 2, 0.01],
  dealCard: ["deal: between two cards (s)", 0, 0.3, 0.005],
  dealSeat: ["deal: between two hands (s)", 0, 1, 0.01],
  discard: ["set discarded (s)", 0, 2, 0.01],
  play: ["set played (s)", 0, 2, 0.01],
  add: ["card added (s)", 0, 2, 0.01],
  take: ["set taken (s)", 0, 2, 0.01],
  rotate: ["hand rotated (s)", 0, 2, 0.01],
  beaten: ["set beaten (s)", 0, 2, 0.01],
  finish: ["out of cards (s)", 0, 2, 0.01],
  end: ["end of a round (s)", 0, 2, 0.01],
  over: ["end of the game (s)", 0, 2, 0.01],
  landing: ["a card lands in (s)", 0.2, 2, 0.01],
}

/** The most cards a hand is dealt, at two players (p. 2): how long a deal holds the table */
const DEALT_MOST = 13

/** How long each thing that happened keeps the table busy, in seconds */
function beatOf(event: DnupEvent): number {
  const P = PACE_SETTINGS
  switch (event.kind) {
    case "round":
      return P.round + DEALT_MOST * P.dealCard
    case "discard":
      return P.discard
    case "play":
      return P.play
    case "add":
      return P.add
    case "take":
      return P.take
    case "rotate":
      return P.rotate
    case "beaten":
      return P.beaten
    case "finish":
      return P.finish
    case "end":
      return P.end
    case "over":
      return P.over
  }
}

/** Where a card that lay in a set came from: the player it lay in front of, the area, its place in the set and the size of the set, and the way up it lay */
export type FromSet = { kind: "set"; owner: string; area: number; index: number; size: number; turned: boolean; delay: number }

/** Where a card comes from: the hand of a player (`by`, who held one card more than now for each card they played), a set on the table, or the deal */
export type From = { kind: "hand"; by: string; played: number; delay: number } | FromSet | { kind: "deal"; delay: number }

export type Timeline = Pace & {
  /** Where each card that came onto the table or into the viewer's hand with that move comes from, and when it sets out, by the id it holds now (a card that went from the table into the viewer's hand holds a new id: its owner's log says it) */
  entrances: Map<number, From>
  /** The cards that went to the discard pile with that move, where they lay and when they set out: they fly to the pile, which then holds them */
  discards: { face: Face; from: FromSet }[]
  /** A hand of another player that grew with cards from the table (a set taken, a set sent back), by player: where its new backs come in from, and when */
  backs: Map<string, FromSet>
  /** When the round that move dealt begins to be dealt, null when it dealt none */
  dealAt: number | null
}

/**
 * When each thing of the last move happens, from the lines of the log (`useGameLog`): the log says what happened and in what order, the board decides how long each takes (`paceOf`). The view is drawn at once and is what is there; this is what the board
 * waits with: the cards fly one thing after the other, and the words that say how the move ended wait for it to end. With `instant` (the visitor asks for less motion) nothing waits.
 */
export function timelineOf(lines: readonly LogLine<DnupEvent>[], instant = false): Timeline {
  const entrances = new Map<number, From>()
  const discards: Timeline["discards"] = []
  const backs = new Map<string, FromSet>()
  let dealAt: number | null = null
  const fromSet = (owner: string, area: number, cards: readonly Face[], i: number, delay: number): FromSet => ({ kind: "set", owner, area, index: i, size: cards.length, turned: cards[i]!.turned, delay })
  const pace = paceOf(lines, { beat: beatOf, landing: PACE_SETTINGS.landing, instant }, (event, cursor) => {
    switch (event.kind) {
      case "round":
        dealAt = cursor.at + PACE_SETTINGS.round
        cursor.land(dealAt + DEALT_MOST * PACE_SETTINGS.dealCard)
        // the hands are dealt one after the other round the table, five at the most
        cursor.hold(4 * PACE_SETTINGS.dealSeat)
        break
      case "discard":
        event.cards.forEach((card, i) => discards.push({ face: card, from: fromSet(event.by, event.area, event.cards, i, cursor.land()) }))
        break
      case "play":
        for (const card of event.cards) entrances.set(card.id, { kind: "hand", by: event.by, played: event.cards.length, delay: cursor.land() })
        break
      case "add":
        entrances.set(event.card.id, { kind: "hand", by: event.by, played: 1, delay: cursor.land() })
        break
      case "take":
      case "beaten": {
        const owner = event.kind === "take" ? event.target : event.owner
        const to = event.kind === "take" ? event.by : event.owner
        const delay = cursor.land()
        if (event.kind === "beaten" && event.to === "discard") {
          event.cards.forEach((card, i) => discards.push({ face: card, from: fromSet(owner, event.area, event.cards, i, delay) }))
          break
        }
        // the new ids of the cards that went into the hand: told to their new owner alone (an entry addressed to them); the others see the backs of that hand grow
        if (event.fresh) event.fresh.forEach((id, i) => entrances.set(id, fromSet(owner, event.area, event.cards, i, delay)))
        backs.set(to, fromSet(owner, event.area, event.cards, 0, delay))
        break
      }
      default:
        break
    }
  })
  return { ...pace, entrances, discards, backs, dealAt }
}
