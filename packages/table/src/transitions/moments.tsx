"use client"

import { useOptionalGame } from "@pbgo/core/components/game/context"
import { startEndMoment } from "@pbgo/core/lib/end-moment"
import { endingOf } from "@pbgo/core/lib/game-over"
import { usePrefersReducedMotion } from "@pbgo/core/lib/use-motion"
import { createContext, type ReactNode, useContext, useEffect, useState } from "react"
import type { CameraSettings } from "../table/camera"
import { MOTION_CLOCK } from "../motion/motion"
import { Coins, Confetti, Fireworks, Petals, Streamers, type CelebrationProps } from "./celebration"
import { TableSpot, WinnerCamera, winnersFocus } from "./end"
import { type EndState, endStart, endStep } from "./end-state"
import type { PileAt } from "./pack"
import { type Celebration, TRANSITIONS } from "./settings"

/**
 * What the table knows of itself for its moments, filled by the kit's own pieces as they are drawn: where each player sits (`PlayerSeat`), where the draw pile lies (the fullest `Pile`), and until when a new deal waits (the end of a round, `Sweep`)
 */
export type TableMoments = {
  /** Where each player's plate stands, by the player's id, on the table */
  seats: Map<string, { x: number; z: number }>
  /** The draw pile: the fullest pile of the table, where the pack of the end of a round goes */
  deck: { at: PileAt; count: number; key: string; top: number } | null
  /** Until when, in seconds of `performance.now`, a card dealt now waits before it sets out: the end of a round plays first. 0 for none */
  dealAfter: number
}

const MomentsContext = createContext<TableMoments | null>(null)

/** The moments of the table around, made by `Table` */
export function MomentsProvider({ children }: { children: ReactNode }) {
  const [moments] = useState<TableMoments>(() => ({ seats: new Map(), deck: null, dealAfter: 0 }))
  return <MomentsContext.Provider value={moments}>{children}</MomentsContext.Provider>
}

/** The moments of the table around, null outside a `Table` */
export function useTableMoments(): TableMoments | null {
  return useContext(MomentsContext)
}

// What the pieces of the table write into its moments
function placeSeat(moments: TableMoments, id: string, at: { x: number; z: number }): void {
  moments.seats.set(id, at)
}
function unplaceSeat(moments: TableMoments, id: string, at: { x: number; z: number }): void {
  const now = moments.seats.get(id)
  if (now?.x === at.x && now.z === at.z) moments.seats.delete(id)
}
function placeDeck(moments: TableMoments, deck: NonNullable<TableMoments["deck"]>): void {
  const was = moments.deck
  if (!was || was.key === deck.key || deck.count > was.count) moments.deck = deck
}
function unplaceDeck(moments: TableMoments, key: string): void {
  if (moments.deck?.key === key) moments.deck = null
}

/** The next deal waits until `until`, in seconds of `performance.now`: the end of a round plays first */
export function holdDeal(moments: TableMoments, until: number): void {
  moments.dealAfter = until
}

/** Says where a player's plate stands, for the camera of the end of the game */
export function useSeatPlace(id: string, at: { x: number; z: number } | undefined): void {
  const moments = useTableMoments()
  const x = at?.x ?? 0
  const z = at?.z ?? 0
  useEffect(() => {
    if (!moments) return
    placeSeat(moments, id, { x, z })
    return () => unplaceSeat(moments, id, { x, z })
  }, [moments, id, x, z])
}

/** Says where a pile lies, how many cards it holds and how high its last one lies (`top`): the fullest pile of the table is its draw pile */
export function useDeckPlace(key: string, at: PileAt | null, count: number, top = 0): void {
  const moments = useTableMoments()
  const x = at?.x ?? 0
  const z = at?.z ?? 0
  const yaw = at?.yaw ?? 0
  const scale = at?.scale ?? 1
  const placed = !!at
  useEffect(() => {
    if (!moments || !placed) return
    placeDeck(moments, { at: { x, z, yaw, scale }, count, key, top })
    return () => unplaceDeck(moments, key)
  }, [moments, placed, key, x, z, yaw, scale, count, top])
}

/** Seconds a card dealt now waits for the end of the round to play out: 0 when none plays */
export function roundWait(moments: TableMoments | null): number {
  if (!moments || moments.dealAfter <= 0) return 0
  return Math.max(0, (moments.dealAfter - performance.now() / 1000) * MOTION_CLOCK.scale)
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
 * The end of a game on the table: when the game ends while the table is open (not a table opened on a game already over), the camera goes to the winners' place (`WinnerCamera`; it stays when they sit apart), the table darkens around them
 * (`TableSpot`) and it rains on them (`TRANSITIONS.end.celebration`, what falls stays on the table). The end screen waits for it (`startEndMoment`). Nothing for a table that lost together, and no camera and no rain for a visitor who asks for less
 * motion.
 */
export function GameEnd({ live, base, celebration }: { live: { readonly current: CameraSettings }; base: CameraSettings; celebration?: TableCelebration }) {
  const game = useOptionalGame()
  const moments = useTableMoments()
  const reduced = usePrefersReducedMotion()
  const over = game?.game.status === "over"
  const results = over ? game?.view.results : undefined
  // Only an end seen live: a table that opens on a game already over shows it as it is. A rematch starts on the same table, so as soon as the game is no longer over the camera goes back to the board's frame (`endStep`)
  const [end, setEnd] = useState<EndState>(() => endStart(over))
  const won = !!results && endingOf(results) !== "defeat"
  const next = endStep(end, {
    over,
    won,
    motion: !!moments && !reduced,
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
  const focus = winners && winners.length > 0 ? winnersFocus(winners) : null
  const kind = celebration?.kind ?? TRANSITIONS.end.celebration
  const Rain = kind === "none" ? null : RAIN[kind]
  const colors = celebration?.colors ?? game?.game.players.map((player) => game.color(player.id)) ?? ["#ffffff"]
  return (
    <>
      <WinnerCamera camera={live} base={base} to={focus} />
      <TableSpot at={winners && winners.length > 0 ? winners : null} />
      {Rain && play > 0 && <Rain play={play} at={focus ?? { x: 0, z: 0 }} radius={focus ? 3 : 7} colors={colors} />}
    </>
  )
}
