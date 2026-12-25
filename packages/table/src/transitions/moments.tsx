"use client"

import { useOptionalGame } from "@pbgo/core/components/game/context"
import { useBoardBusy } from "@pbgo/core/components/game/use-move-clock"
import { startEndMoment } from "@pbgo/core/lib/end-moment"
import { endingOf } from "@pbgo/core/lib/game-over"
import { usePrefersReducedMotion } from "@pbgo/core/lib/use-motion"
import { createContext, type ReactNode, useContext, useEffect, useState } from "react"
import type { CameraSettings } from "../table/camera"
import { MOTION_CLOCK } from "../motion/motion"
import { Coins, Confetti, Fireworks, Petals, Streamers, type CelebrationProps } from "./celebration"
import { type CameraGoal, turnTo } from "./camera-glide"
import { TableSpot, WinnerCamera } from "./end"
import { type EndState, endStart, endStep } from "./end-state"
import type { Texture } from "three"
import type { CardSize } from "../card/geometry"
import type { PileAt } from "./pack"
import { type Celebration, TRANSITIONS } from "./settings"
import { tableView, TurnContext, useTableView, ViewContext } from "./view"
import { winnersFocus } from "./winners-focus"

/**
 * What the table knows of itself for its moments, filled by the kit's own pieces as they are drawn: where each player sits (`PlayerSeat`), where the draw pile lies (the fullest `Pile`), and until when a new deal waits (the end of a round, `Sweep`)
 */
export type TableMoments = {
  /** Where each player's seat stands, by the player's id, on the table, and the side it is on */
  seats: Map<string, CameraGoal>
  /** The camera turns round the table by this many radians, once the game ends: what is read upright follows (`TurnContext`) */
  turnBy: (turn: number) => void
  /** The piles of the table, by the key of each: where it is, the cards it has now and those it is drawn with, and how high the first one lies and each next one above it */
  piles: Map<string, TablePile>
  /** The draw pile: the fullest pile of the table, where the cards go at the end of a round */
  deck: TablePile | null
  /** Listens to the end of the gathering of a round: `run` is told how many cards were poured onto the draw pile, 0 when none gathered. Gives what stops it */
  onPoured: (run: (cards: number) => void) => () => void
  /** Says it */
  poured: (cards: number) => void
  /** Until when, in seconds of `performance.now`, a card dealt now waits before it sets out: the end of a round plays first. 0 for none */
  dealAfter: number
  /** Until when a card that went to another place of the table waits unseen there: its cards are gathered first, and it shows once they are in place */
  showAfter: number
}

/** A pile as the table knows it */
export type TablePile = {
  key: string
  at: PileAt
  count: number
  shown: number
  limit: number
  y: number
  step: number
  /** What its cards look like, and what empties it at once: a pile that a new round leaves with nothing gives its cards to those that gather (none: it keeps them) */
  gives?: { look: { front: Texture; back: Texture; size: CardSize }; take: () => void }
}

/** How high the top card of a pile lies when it holds `count` */
export const pileTop = (pile: Pick<TablePile, "limit" | "y" | "step">, count: number): number => pile.y + (Math.min(count, pile.limit) - 1) * pile.step

const MomentsContext = createContext<TableMoments | null>(null)

function newMoments(turnBy: (turn: number) => void): TableMoments {
  const listeners = new Set<(cards: number) => void>()
  return {
    seats: new Map(),
    piles: new Map(),
    deck: null,
    dealAfter: 0,
    showAfter: 0,
    turnBy,
    onPoured: (run) => {
      listeners.add(run)
      return () => void listeners.delete(run)
    },
    poured: (cards) => {
      for (const run of [...listeners]) run(cards)
    },
  }
}

/** The moments of the table around, made by `Table` */
export function MomentsProvider({ children }: { children: ReactNode }) {
  const [turn, turnBy] = useState(0)
  const [view] = useState(tableView)
  const [moments] = useState<TableMoments>(() => newMoments(turnBy))
  return (
    <MomentsContext.Provider value={moments}>
      <ViewContext.Provider value={view}>
        <TurnContext.Provider value={turn}>{children}</TurnContext.Provider>
      </ViewContext.Provider>
    </MomentsContext.Provider>
  )
}

/** The moments of the table around, null outside a `Table` */
export function useTableMoments(): TableMoments | null {
  return useContext(MomentsContext)
}

// What the pieces of the table write into its moments
function placeSeat(moments: TableMoments, id: string, at: CameraGoal): void {
  moments.seats.set(id, at)
}
function unplaceSeat(moments: TableMoments, id: string, at: CameraGoal): void {
  const now = moments.seats.get(id)
  if (now?.x === at.x && now.z === at.z && now.yaw === at.yaw) moments.seats.delete(id)
}
function placePile(moments: TableMoments, pile: TablePile): void {
  moments.piles.set(pile.key, pile)
  const was = moments.deck
  if (!was || was.key === pile.key || pile.count > was.count) moments.deck = pile
}
function unplacePile(moments: TableMoments, key: string): void {
  moments.piles.delete(key)
  if (moments.deck?.key === key) moments.deck = null
}

/** The next deal waits until `until`, in seconds of `performance.now`, and what the round put elsewhere on the table until `shown`: the end of a round plays first */
export function holdDeal(moments: TableMoments, until: number, shown: number): void {
  moments.dealAfter = until
  moments.showAfter = shown
}

/** Says where a player sits and on which side, for the camera of the end of the game */
export function useSeatPlace(id: string, at: { x: number; z: number; yaw?: number } | undefined): void {
  const moments = useTableMoments()
  const x = at?.x ?? 0
  const z = at?.z ?? 0
  const yaw = at?.yaw ?? 0
  useEffect(() => {
    if (!moments) return
    placeSeat(moments, id, { x, z, yaw })
    return () => unplaceSeat(moments, id, { x, z, yaw })
  }, [moments, id, x, z, yaw])
}

/** Says where a pile lies and how many cards it holds and shows: the fullest pile of the table is its draw pile */
export function usePilePlace({ key, at, count, shown, limit, y, step, gives }: TablePile): void {
  const moments = useTableMoments()
  const { x, z, yaw, scale } = at
  useEffect(() => {
    if (!moments) return
    placePile(moments, { key, at: { x, z, yaw, scale }, count, shown, limit, y, step, gives })
    return () => unplacePile(moments, key)
  }, [moments, key, x, z, yaw, scale, count, shown, limit, y, step, gives])
}

/** Seconds a card dealt now waits for the end of the round to play out: 0 when none plays */
export function roundWait(moments: TableMoments | null): number {
  if (!moments || moments.dealAfter <= 0) return 0
  return Math.max(0, (moments.dealAfter - performance.now() / 1000) * MOTION_CLOCK.scale)
}

/** Seconds a card that went to another place as the round ended waits unseen there: until the cards are gathered */
export function gatherWait(moments: TableMoments | null): number {
  return moments ? Math.max(0, (moments.showAfter - performance.now() / 1000) * MOTION_CLOCK.scale) : 0
}

const RAIN: Record<Exclude<Celebration, "none">, (props: CelebrationProps) => ReactNode> = { confetti: Confetti, coins: Coins, petals: Petals, streamers: Streamers, fireworks: Fireworks }

/** What falls on the winners at the end of a game, and in which colours: the game's own (`Table`'s `celebration`) */
export type TableCelebration = {
  /** What falls (default `TRANSITIONS.end.celebration`, confetti) */
  kind?: Celebration
  /** Its colours (default: the colours of the players' seats) */
  colors?: readonly string[]
}

/**
 * The end of a game on the table: when the game ends while the table is open (not a table opened on a game already over) and the board has played its last move out (`useBoardBusy`: the count of the points comes before the winner), the camera turns
 * round the table until it looks from its middle at the winners (`WinnerCamera`; it only comes closer when the viewer wins, and stays when they sit apart), the table darkens around them (`TableSpot`) and it rains on them (`TRANSITIONS.end.celebration`, what falls stays on the table). The end screen waits for it (`startEndMoment`). Nothing for a table that lost together, and no camera and no rain for a visitor who asks for less
 * motion.
 */
export function GameEnd({ live, base, celebration }: { live: { readonly current: CameraSettings }; base: CameraSettings; celebration?: TableCelebration }) {
  const game = useOptionalGame()
  const moments = useTableMoments()
  const view = useTableView()
  const reduced = usePrefersReducedMotion()
  const busy = useBoardBusy()
  const over = game?.game.status === "over"
  const results = over ? game?.view.results : undefined
  // Only an end seen live: a table that opens on a game already over shows it as it is. A rematch starts on the same table, so as soon as the game is no longer over the camera goes back to the board's frame (`endStep`)
  const [end, setEnd] = useState<EndState>(() => endStart(over))
  const won = !!results && endingOf(results) !== "defeat"
  const next = endStep(end, {
    over,
    won,
    motion: !!moments && !reduced,
    busy,
    winners: () =>
      (results?.winners ?? []).flatMap((id) => {
        const at = moments?.seats.get(id)
        return at ? [at] : []
      }),
  })
  if (next !== end) setEnd(next)
  const { play, winners } = next
  useEffect(() => {
    if (play > 0) startEndMoment(TRANSITIONS.end.hold / Math.max(0.05, MOTION_CLOCK.scale))
  }, [play])
  const focus = winners && winners.length > 0 ? winnersFocus(winners, { side: (base.yaw * Math.PI) / 180 }) : null
  const turn = focus && TRANSITIONS.end.camera ? (turnTo(base, focus) * Math.PI) / 180 : 0
  useEffect(() => moments?.turnBy(turn), [moments, turn])
  const kind = celebration?.kind ?? TRANSITIONS.end.celebration
  const Rain = kind === "none" ? null : RAIN[kind]
  const colors = celebration?.colors ?? game?.game.players.map((player) => game.color(player.id)) ?? ["#ffffff"]
  return (
    <>
      <WinnerCamera camera={live} base={base} to={focus} view={view ?? undefined} />
      <TableSpot at={winners && winners.length > 0 ? winners : null} />
      {Rain && play > 0 && <Rain play={play} at={focus ?? { x: 0, z: 0 }} radius={focus ? 3 : 7} colors={colors} />}
    </>
  )
}
