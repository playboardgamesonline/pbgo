import type { Face, PlayerView, ShownCard, Source } from "@trio/engine"
import type { Ending } from "./pacing"

/**
 * What the table draws, from the view and from how the last move ended, as plain data, so that it is tested without a browser. The view is the table as the next card revealed finds it (the engine's `afterPutBack`): after a turn that failed its cards are back in
 * their places already, and after a trio its cards are in the trios of the player who won it. While that move plays out, the board draws the cards of the turn where they were revealed, face up (reading 6 of the plan: about two seconds, the same for every
 * player), and lets them go back, or go to the player who won them, when it is over.
 */

/** The cards of the turn that the last move ended, while they are on show: the cards of a turn that failed (the view's `missed`), or the three of a trio with where each was revealed from */
export type Moment = { kind: "miss"; cards: readonly ShownCard[] } | { kind: "trio"; by: string; cards: readonly ShownCard[] }

/** A place of the middle as it is drawn: empty (its card was won), face down (with its face when it is a card of a turn that just failed, which turns back down), or face up */
export type DrawnPlace = { kind: "empty" } | { kind: "down"; known: Face | null } | { kind: "up"; face: Face }

/** A player's hand as it is drawn: how many cards it holds, and how many of its cards lie face up in front of the player, out of its lowest end and out of its highest */
export type DrawnHand = { count: number; low: number; high: number }

export type Drawn = {
  /** The places of the middle */
  middle: DrawnPlace[]
  /** By player: the cards revealed from their hand that lie face up in front of them, in the order revealed */
  shown: Map<string, ShownCard[]>
  /** By player: their hand */
  hands: Map<string, DrawnHand>
  /** The viewer's own hand as drawn, lowest first: their faces, but for a card that lies face up in front of them */
  mine: Face[]
  /** By player: the trios won, as drawn: a trio of the last move is not among them until it has been seen where it was revealed */
  trios: Map<string, Face[][]>
}

/** The moment of the last move, from how it ended: the cards of a turn that failed are the view's; the three cards of a trio are the last trio of the player who won it, each with where the log says it was revealed from. Null when the cards cannot be told */
export function momentOf(view: PlayerView, ending: Ending | null): Moment | null {
  if (!ending) return null
  if (ending.kind === "miss") return view.missed.length > 0 ? { kind: "miss", cards: view.missed } : null
  const trio = view.players.find((player) => player.id === ending.by)?.trios.at(-1)
  if (!trio || trio.length !== ending.sources.length || trio[0]?.number !== ending.number) return null
  return { kind: "trio", by: ending.by, cards: trio.map((card, i) => ({ card, from: ending.sources[i]! })) }
}

const fromHand = (from: Source): from is { player: string; end: "lowest" | "highest" } => "player" in from

/** The table as it is drawn now: the view, with the cards of the moment where they were revealed, face up */
export function drawnOf(view: PlayerView, moment: Moment | null): Drawn {
  // the cards that lie face up in their places: the turn under way, or the turn the last move ended while it plays out
  const onShow = moment ? moment.cards : view.shown
  const middle = view.middle.map((slot, place): DrawnPlace => {
    const up = onShow.find((shown) => "place" in shown.from && shown.from.place === place)
    if (up) return { kind: "up", face: up.card }
    if (slot === null) return { kind: "empty" }
    if (slot.face) return { kind: "up", face: slot.face }
    return { kind: "down", known: view.missed.find((shown) => "place" in shown.from && shown.from.place === place)?.card ?? null }
  })
  const shown = new Map(view.players.map((player): [string, ShownCard[]] => [player.id, onShow.filter((card) => fromHand(card.from) && card.from.player === player.id)]))
  // the cards of a turn that failed are counted back in their hands by the view: while they are on show, they are out of them
  const back = (id: string) => (moment?.kind === "miss" ? moment.cards.filter((card) => fromHand(card.from) && card.from.player === id) : [])
  const hands = new Map(
    view.players.map((player): [string, DrawnHand] => {
      const out = shown.get(player.id) ?? []
      const end = (which: "lowest" | "highest") => out.filter((card) => fromHand(card.from) && card.from.end === which).length
      return [player.id, { count: player.cards - back(player.id).length, low: end("lowest"), high: end("highest") }]
    }),
  )
  const me = view.players.find((player) => player.id === view.me)
  const away = new Set(back(view.me ?? "").map((card) => card.card.id))
  const mine = (me?.hand ?? []).filter((face) => !away.has(face.id))
  const trios = new Map(view.players.map((player): [string, Face[][]] => [player.id, moment?.kind === "trio" && moment.by === player.id ? player.trios.slice(0, -1) : player.trios]))
  return { middle, shown, hands, mine, trios }
}
