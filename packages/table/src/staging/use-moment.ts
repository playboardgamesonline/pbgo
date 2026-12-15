"use client"

import { usePrefersReducedMotion } from "@pbgo/core/lib/use-motion"
import { useFrame } from "@react-three/fiber"
import { useRef } from "react"
import { shouldPlay } from "./moments-look"

/**
 * The clock of a moment of the table: calls `draw` every frame with the seconds since the moment last began (Infinity before it ever has, and for a visitor who asks for less motion). A moment begins each time `play`, a count that goes up,
 * changes to a value above zero; a table drawn with `play` already above zero plays it once from its first frame, which is why a board raises the count only when it sees the thing happen.
 */
export function useMoment(play: number, draw: (elapsed: number) => void) {
  const reduced = usePrefersReducedMotion()
  const state = useRef<{ last: number | null; start: number | null }>({ last: null, start: null })
  useFrame(({ clock }) => {
    const s = state.current
    if (shouldPlay(play, s.last)) {
      s.last = play
      s.start = reduced ? null : clock.elapsedTime
    }
    draw(s.start === null ? Infinity : clock.elapsedTime - s.start)
  })
}
