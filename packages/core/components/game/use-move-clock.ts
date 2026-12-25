"use client"

import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react"
import type { LogLine } from "../../lib/game-types"
import { createMoveClock, type MoveClock, type Pace, toldLines } from "../../lib/move-pace"
import { useDealWaits, usePlayHeld } from "../../lib/round-moment"

/**
 * The clock of a board that holds back what a move ends with until the move has played out: `busy` is true from the render that receives the move until its time has passed, and `playing` says that the last move is one this board watched come, not
 * one that was already there when it opened (a table that is opened or reloaded plays nothing). The pace is what the board worked out from the log (`paceOf`).
 *
 * `openedAt` is the version that was there when the board opened (0 when it opened with nothing played, or behind the start screen). `held` is true while the platform's start screen is up: the cards of the opening deal are not drawn behind it, so their clock starts when the screen goes.
 *
 * ```ts
 * const pace = useMemo(() => timelineOf(log, motion === "reduced"), [log, motion])
 * const { busy, playing } = useMoveClock(pace, held)
 * const { announce, element } = useAnnouncements(settings, { paused: busy })
 * ```
 *
 * `busy` comes from the version, in the very render that receives it: a board that holds back what the view says needs to know before the first draw, which an effect (`busy` of `usePlayLog`) cannot say until a render later.
 */
/**
 * Whether a board of the page is still playing a move out, for what plays without a person: the made-up players of the preview (`sandbox.tsx`) wait for it, so that a reveal is read to its end before the next move takes it off the table, as a person would.
 * The end of the game on the table waits for it too (`GameEnd` of `@pbgo/table`): the camera does not go to the winner while the last move, or the count of the points, still plays
 */
let boardsBusy = 0
const listeners = new Set<() => void>()
const tell = () => listeners.forEach((listener) => listener())
const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => void listeners.delete(listener)
}
export function useBoardBusy(): boolean {
  const held = usePlayHeld()
  return useSyncExternalStore(subscribe, () => boardsBusy > 0, () => false) || held
}

/** Says that the board still plays something out while `busy`. `useMoveClock` says it for a move; a board that plays its end step by step (Courtisans counts the points on the table) says it itself, until its winner is known */
export function useBoardPlaying(busy: boolean): void {
  // Before the browser draws: the table reads it in the very update that ends the game
  useLayoutEffect(() => {
    if (!busy) return
    boardsBusy += 1
    tell()
    return () => {
      boardsBusy -= 1
      tell()
    }
  }, [busy])
}

export function useMoveClock(pace: Pace, held = false): { busy: boolean; playing: boolean; openedAt: number } {
  const [opened] = useState(() => (held ? 0 : pace.v))
  const [played, setPlayed] = useState(opened)
  const clock = useRef<MoveClock | null>(null)

  useEffect(() => {
    const created = createMoveClock({ opened, onPlayed: setPlayed })
    clock.current = created
    return () => {
      created.stop()
      clock.current = null
    }
  }, [opened])

  useEffect(() => {
    // behind the start screen the cards of the opening deal are not drawn: the clock of the deal starts when the screen goes
    if (!held) clock.current?.note(pace.v, pace.settle)
  }, [pace.v, pace.settle, held])

  const busy = played < pace.v
  useBoardPlaying(busy)

  return { busy, playing: pace.v > opened, openedAt: opened }
}

/**
 * The log as far as the table has shown it, for the history: the lines of the move that is playing out come one by one, each when its time is over (`told` of the pace), so that the history never says how a move ends before its cards are turned over.
 * `busy` and `held` are those of `useMoveClock`: a move that has played out, or that was there when the board opened, is told whole, and nothing of the opening is told behind the start screen. A move that comes while another plays out tells the
 * rest of that one at once. A move that deals is told as its cards go out: once the table is open, or the former round put away (`useDealWaits`).
 *
 * ```ts
 * const told = useToldLog(log, pace, busy, held)
 * ```
 */
export function useToldLog<E>(log: readonly LogLine<E>[], pace: Pace, busy: boolean, held = false): readonly LogLine<E>[] {
  const waits = useDealWaits()
  const [told, setTold] = useState({ v: 0, count: 0 })
  // The move that the table kept waiting: its lines are still to come when `busy`, which knows nothing of that wait, is over
  const [late, setLate] = useState(0)
  const { v } = pace
  const lines = pace.told?.length ?? 0
  if (waits && lines > 0 && late !== v) setLate(v)

  useEffect(() => {
    if (held || waits || (!busy && late !== v)) return
    const timers = (pace.told ?? []).map((second, i) => setTimeout(() => setTold({ v, count: i + 1 }), second * 1000))
    return () => timers.forEach((timer) => clearTimeout(timer))
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a move is timed once, when it comes, when the start screen goes or when its cards go out: a new answer about the same move gives a new pace and must not start it again
  }, [v, held, waits])

  const count = told.v === v ? told.count : 0
  const telling = busy || (late === v && count < lines)
  return useMemo(() => (telling ? toldLines(log, v, count) : log), [telling, log, v, count])
}
