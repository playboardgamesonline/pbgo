"use client"

import { usePrefersReducedMotion } from "@pbgo/core/lib/use-motion"
import { useFrame } from "@react-three/fiber"
import { useRef, useState } from "react"
import { type CountStep, countSteps } from "./count"
import { COUNTER_SETTINGS } from "./settings"

/**
 * A number that counts to each new value, as a `Counter` does, for lettering the board writes itself: the score line of a plate. The first value is shown at once, each change runs number by number, slower and slower (`countSteps`). A
 * visitor who asks for less motion gets each value at once.
 */
export function useCount(value: number, seconds: number = COUNTER_SETTINGS.seconds): number {
  const reduced = usePrefersReducedMotion()
  const [shown, setShown] = useState(value)
  const run = useRef({ target: value, shown: value, steps: [] as CountStep[], next: 0, clock: 0 })
  useFrame((_, dt) => {
    const r = run.current
    if (!Object.is(r.target, value)) {
      r.target = value
      r.next = 0
      r.clock = 0
      r.steps = reduced ? [{ value, at: 0 }] : countSteps(r.shown, value, { seconds, tick: COUNTER_SETTINGS.tick, maxSteps: COUNTER_SETTINGS.maxSteps })
    }
    if (r.next >= r.steps.length) return
    r.clock += dt
    let moved = false
    while (r.next < r.steps.length && r.steps[r.next]!.at <= r.clock) {
      r.shown = r.steps[r.next]!.value
      r.next++
      moved = true
    }
    if (moved) setShown(r.shown)
  })
  return shown
}
