"use client"

import { type ReactNode, useRef } from "react"
import type { Group } from "three"
import { type ShakeTiming, shakeAt } from "./moments-look"
import { useMoment } from "./use-moment"

export type ShakeProps = ShakeTiming & {
  /** A count that goes up: each new value above zero shakes again. Zero shakes nothing (`useMoment`) */
  play: number
  children: ReactNode
}

/** A blow: what is inside swings from side to side along the x axis of its frame and settles (`shakeAt`, `SHAKE`). For a moment that is lost (a bust). Played by `play`; a visitor who asks for less motion sees it still */
export function Shake({ play, children, ...timing }: ShakeProps) {
  const group = useRef<Group>(null)
  useMoment(play, (elapsed) => {
    if (group.current) group.current.position.x = shakeAt(elapsed, timing)
  })
  return <group ref={group}>{children}</group>
}
