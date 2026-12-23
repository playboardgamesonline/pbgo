"use client"

import { useEffect, useRef, useState } from "react"
import { type AheadPhase, keptAhead, PLAY_AHEAD_BEAT, pressAhead } from "../../lib/play-ahead"
import { usePlayHeld } from "../../lib/round-moment"

/**
 * Playing ahead, for a board whose move is one press (`lib/play-ahead.ts`): `picked` is what the viewer picked before their turn, which the board draws as it draws a card picked, `press` takes the press that picks or puts back, `clear` drops it when
 * the viewer plays something else. On the turn, once the board has played the last move out (`busy`), `play` is called after a beat.
 *
 * ```ts
 * const ahead = usePlayAhead<number>({ phase, busy: busy || sending, allowed: (card) => playable.includes(card), play: (card) => void send({ type: "play", card }) })
 * ```
 */
export function usePlayAhead<P extends string | number>({ phase, busy, allowed, play }: { phase: AheadPhase; busy: boolean; allowed: (pick: P) => boolean; play: (pick: P) => void }) {
  const [stored, setStored] = useState<P | null>(null)
  const picked = keptAhead(stored, phase, allowed)
  if (picked !== stored) setStored(picked)

  const latest = useRef(play)
  useEffect(() => {
    latest.current = play
  })
  // a pick is not played while the table puts a round away or deals
  const held = usePlayHeld()
  const due = phase === "turn" && !busy && !held ? picked : null
  useEffect(() => {
    if (due === null) return
    const timer = setTimeout(() => {
      setStored(null)
      latest.current(due)
    }, PLAY_AHEAD_BEAT * 1000)
    return () => clearTimeout(timer)
  }, [due])

  return { picked, press: (pick: P) => setStored((now) => pressAhead(now, pick)), clear: () => setStored(null) }
}
