import type { CardKey, Fate, OmensEvent, PlayerView } from "@omens/engine"
import type { LogLine } from "@pbgo/core/lib/game-types"
import { PACE, type Pace, paceOf } from "@pbgo/core/lib/move-pace"
import type { Field } from "@pbgo/table"

/** The pace of a move, in seconds: how long each thing that happened keeps the table busy before the next begins. The end of a bout is the long one: every card stays in place while the winner and the cards discarded are read */
export const PACE_SETTINGS = {
  teams: 0,
  round: 1.4,
  play: PACE.card,
  idle: PACE.quiet,
  law: PACE.quiet,
  jealousy: PACE.card,
  wrath: PACE.card,
  betrayal: PACE.card,
  placed: PACE.card,
  asked: 0,
  showed: PACE.card,
  exchange: 0,
  exchanged: PACE.card,
  bout: 3,
  luck: PACE.card,
  won: PACE.roundEnd,
  over: PACE.over,
  landing: PACE.landing,
  /** How long a card shown to the viewer alone stays in the middle of their screen */
  reveal: 4,
}

export const PACE_FIELDS: Record<keyof typeof PACE_SETTINGS, Field> = {
  teams: ["the teams (s)", 0, 4, 0.05],
  round: ["a round is dealt (s)", 0, 4, 0.05],
  play: ["a card is played (s)", 0, 3, 0.05],
  idle: ["no effect (s)", 0, 3, 0.05],
  law: ["the Law (s)", 0, 3, 0.05],
  jealousy: ["Jealousy (s)", 0, 3, 0.05],
  wrath: ["Wrath (s)", 0, 3, 0.05],
  betrayal: ["Betrayal (s)", 0, 3, 0.05],
  placed: ["a card is placed (s)", 0, 3, 0.05],
  asked: ["the Secret is asked (s)", 0, 3, 0.05],
  showed: ["the Secret is shown (s)", 0, 3, 0.05],
  exchange: ["an exchange is asked (s)", 0, 3, 0.05],
  exchanged: ["the cards are exchanged (s)", 0, 3, 0.05],
  bout: ["the end of a bout, to be read (s)", 0, 6, 0.05],
  luck: ["Luck (s)", 0, 3, 0.05],
  won: ["a round is won (s)", 0, 3, 0.05],
  over: ["the game is over (s)", 0, 3, 0.05],
  landing: ["a card lands in (s)", 0.2, 2, 0.01],
  reveal: ["a card shown to the viewer (s)", 1, 10, 0.1],
}

/** The end of a bout in the last move: when it begins to be read and when the cards leave, and what it did */
export type BoutEnd = { at: number; until: number; event: Extract<OmensEvent, { kind: "bout" }> }

export type Timeline = Pace & {
  /** The players a card of the last move comes out of the hand of, by card: played, placed or given to the viewer */
  origins: ReadonlyMap<CardKey, string>
  bout: BoutEnd | null
  /** A round was dealt with the last move */
  dealt: boolean
}

/** When each thing of the last move happens, from the lines of the log. With `instant` (less motion) nothing waits */
export function timelineOf(lines: readonly LogLine<OmensEvent>[], meId: string | null, instant = false): Timeline {
  const origins = new Map<CardKey, string>()
  let bout: BoutEnd | null = null
  let dealt = false
  const pace = paceOf(lines, { beat: (event: OmensEvent) => (shownTo(event, meId) ? PACE_SETTINGS.reveal : PACE_SETTINGS[event.kind]), landing: PACE_SETTINGS.landing, instant }, (event, cursor) => {
    switch (event.kind) {
      case "round":
        dealt = true
        cursor.land()
        break
      case "play":
      case "placed":
      case "luck":
        origins.set(event.card, event.by)
        cursor.land()
        break
      case "exchanged": {
        const given = givenTo(event, meId)
        if (given) origins.set(given.card, given.by)
        cursor.land()
        break
      }
      case "bout":
        bout = { at: cursor.at, until: cursor.at + PACE_SETTINGS.bout, event }
        cursor.land(cursor.at + PACE_SETTINGS.bout)
        break
    }
  })
  return { ...pace, origins, bout, dealt }
}

/** The card an exchange gave the viewer, and who gave it, when they are one of the two */
export function givenTo(event: Extract<OmensEvent, { kind: "exchanged" }>, meId: string | null): { by: string; card: CardKey } | null {
  const mine = event.players.indexOf(meId ?? "")
  if (mine < 0 || !event.cards) return null
  return { by: event.players[1 - mine]!, card: event.cards[1 - mine]! }
}

/** The card that an event shows to the viewer alone: by the Secret, or given by an exchange */
export function shownTo(event: OmensEvent, meId: string | null): CardKey | null {
  if (!meId) return null
  if (event.kind === "showed") return event.to === meId ? (event.card ?? null) : null
  return event.kind === "exchanged" ? (givenTo(event, meId)?.card ?? null) : null
}

/** What the table shows, by the keys of the cards: the view, or the table of a bout that is over while its end is read, with what each card in front of a player comes to */
export type Shown = {
  /** The card in front of each player */
  fronts: ReadonlyMap<string, CardKey>
  /** The viewer's hand */
  hand: CardKey[]
  /** How many cards each player holds */
  counts: ReadonlyMap<string, number>
  discard: CardKey[]
  /** The cards discarded by the bout that is read, by player */
  fates: ReadonlyMap<string, Fate>
}

/** The table while the end of a bout plays out (`bout`), before its cards go back to the hands and to the discard, or the table of the view. `read`: the winner and the cards discarded are told */
export function shownOf(view: PlayerView, bout: BoutEnd["event"] | null, read: boolean): Shown {
  const counts = new Map(view.players.map(({ id, cards }) => [id, cards]))
  const hand = view.me?.hand.map(({ type }) => type) ?? []
  const discard = view.discard.map(({ type }) => type)
  if (!bout) return { fronts: new Map(view.players.flatMap(({ id, front }) => (front ? [[id, front.type] as const] : []))), hand, counts, discard, fates: new Map() }
  const gone = new Set(bout.discarded.map(({ card }) => card))
  const back = new Set(bout.back.map(({ card }) => card))
  for (const { player } of bout.back) counts.set(player, (counts.get(player) ?? 1) - 1)
  return {
    fronts: new Map([...bout.discarded, ...bout.back].map(({ player, card }) => [player, card])),
    hand: hand.filter((card) => !back.has(card)),
    counts,
    discard: discard.filter((card) => !gone.has(card)),
    fates: new Map(read ? bout.discarded.map((fate) => [fate.player, fate]) : []),
  }
}
