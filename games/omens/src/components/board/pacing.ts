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
  showed: 2,
  exchange: 0,
  exchanged: 1.4,
  bout: 3,
  luck: PACE.card,
  won: PACE.roundEnd,
  over: PACE.over,
  landing: PACE.landing,
  /** How long a card that another player shows or gives the viewer stays in the middle of their screen before it goes into their hand, or back (the owner, 2026-12-29) */
  reveal: 2.6,
  /** How long a card shown to the viewer takes to go back to the player who showed it */
  back: 0.9,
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
  back: ["a card shown goes back (s)", 0, 3, 0.05],
}

/** The end of a bout in the last move: when it begins to be read and when the cards leave, and what it did */
export type BoutEnd = { at: number; until: number; event: Extract<OmensEvent, { kind: "bout" }> }

/**
 * A card that goes from the hand of one player to the hand of another, face down on the table for whoever may not read it: given by an exchange (`home` is who gets it) or shown by the Secret (`home` is who shows it, and it goes back). `card` is
 * null for a card the viewer may not know
 */
export type Travel = { from: string; to: string; home: string; card: CardKey | null }

export type Timeline = Pace & {
  /** The cards the last move sends from one hand to another, without the one the viewer reads in the middle of their screen (`shownTo`), and the second they are there */
  travels: Travel[]
  settled: number
  /** Where a card that the last move put in the hand of a player comes from: the hand or the card in front of another player */
  arrivals: ReadonlyMap<string, { place: "hand" | "front"; of: string }>
  /** The players a card of the last move comes out of the hand of, by card: played, placed or given to the viewer */
  origins: ReadonlyMap<CardKey, string>
  bout: BoutEnd | null
  /** A round was dealt with the last move */
  dealt: boolean
}

/** When each thing of the last move happens, from the lines of the log. With `instant` (less motion) nothing waits */
export function timelineOf(lines: readonly LogLine<OmensEvent>[], meId: string | null, instant = false): Timeline {
  const origins = new Map<CardKey, string>()
  const travels: Travel[] = []
  const arrivals = new Map<string, { place: "hand" | "front"; of: string }>()
  let settled = 0
  let bout: BoutEnd | null = null
  let dealt = false
  const pace = paceOf(lines, { beat: (event: OmensEvent) => beatOf(event, meId), landing: PACE_SETTINGS.landing, instant }, (event, cursor) => {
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
        const [a, b] = event.players as [string, string]
        for (const [from, to, card] of [
          [a, b, event.cards?.[0]],
          [b, a, event.cards?.[1]],
        ] as const) {
          if (to !== meId) travels.push({ from, to, home: to, card: card ?? null })
          arrivals.set(to, { place: "hand", of: from })
        }
        settled = cursor.at + beatOf(event, meId)
        break
      }
      case "showed":
        if (event.to !== meId) travels.push({ from: event.by, to: event.to, home: event.by, card: event.card ?? null })
        arrivals.set(event.by, { place: "hand", of: event.to })
        settled = cursor.at + beatOf(event, meId)
        break
      case "betrayal":
        arrivals.set(event.by, { place: "front", of: event.from })
        cursor.land()
        break
      case "bout":
        bout = { at: cursor.at, until: cursor.at + PACE_SETTINGS.bout, event }
        cursor.land(cursor.at + PACE_SETTINGS.bout)
        break
    }
  })
  return { ...pace, travels: instant ? [] : travels, settled: instant ? 0 : settled, arrivals, origins, bout, dealt }
}

/** The card an exchange gave the viewer, and who gave it, when they are one of the two */
export function givenTo(event: Extract<OmensEvent, { kind: "exchanged" }>, meId: string | null): { by: string; card: CardKey } | null {
  const mine = event.players.indexOf(meId ?? "")
  if (mine < 0 || !event.cards) return null
  return { by: event.players[1 - mine]!, card: event.cards[1 - mine]! }
}

/** A card held in the middle of the viewer's screen: who it comes from, from their hand or from in front of them, and whether the viewer keeps it */
export type Reveal = { card: CardKey; by: string; place: "hand" | "front"; kept: boolean }

/** The card that an event brings to the viewer: shown by the Secret, given by an exchange, or taken by their Betrayal */
export function shownTo(event: OmensEvent, meId: string | null): Reveal | null {
  if (!meId) return null
  if (event.kind === "showed") return event.to === meId && event.card ? { card: event.card, by: event.by, place: "hand", kept: false } : null
  if (event.kind === "betrayal") return event.by === meId ? { card: event.card, by: event.from, place: "front", kept: true } : null
  const given = event.kind === "exchanged" ? givenTo(event, meId) : null
  return given && { ...given, place: "hand", kept: true }
}

/** How long an event keeps the table busy: a card that comes to the viewer is read for longer, and goes back when it was only shown */
function beatOf(event: OmensEvent, meId: string | null): number {
  const reveal = shownTo(event, meId)
  if (!reveal) return PACE_SETTINGS[event.kind]
  return PACE_SETTINGS.reveal + (reveal.kept ? 0 : PACE_SETTINGS.back)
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
  /** The teams that have won a round, whose cards lie on their laurels: one that wins it with the bout that is read turns its cards once the bout is over */
  laurels: ReadonlySet<number>
}

/** The table while the end of a bout plays out (`bout`), before its cards go back to the hands and to the discard, or the table of the view. `read`: the winner and the cards discarded are told */
export function shownOf(view: PlayerView, bout: BoutEnd["event"] | null, read: boolean): Shown {
  const counts = new Map(view.players.map(({ id, cards }) => [id, cards]))
  const hand = view.me?.hand.map(({ type }) => type) ?? []
  const discard = view.discard.map(({ type }) => type)
  const closing = bout && (view.phase.kind === "between" || view.phase.kind === "over") ? view.sheet.at(-1)?.team : undefined
  const laurels = new Set(view.sharedScores.flatMap(({ score }, team) => (score - (team === closing ? 1 : 0) > 0 ? [team] : [])))
  if (!bout) return { fronts: new Map(view.players.flatMap(({ id, front }) => (front ? [[id, front.type] as const] : []))), hand, counts, discard, fates: new Map(), laurels }
  const gone = new Set(bout.discarded.map(({ card }) => card))
  const back = new Set(bout.back.map(({ card }) => card))
  for (const { player } of bout.back) counts.set(player, (counts.get(player) ?? 1) - 1)
  return {
    fronts: new Map([...bout.discarded, ...bout.back].map(({ player, card }) => [player, card])),
    hand: hand.filter((card) => !back.has(card)),
    counts,
    discard: discard.filter((card) => !gone.has(card)),
    fates: new Map(read ? bout.discarded.map((fate) => [fate.player, fate]) : []),
    laurels,
  }
}
