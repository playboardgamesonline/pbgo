"use client"

import { useRef, useState } from "react"
import type { Group } from "three"
import { useLettering } from "../lettering"
import { TableText, type TextStyle } from "../seat/table-text"
import { type PopTiming, popAt } from "./moments-look"
import { useMoment } from "./use-moment"

/** The lettering of points that pop: light, with a dark outline that keeps them read on any table */
const POP_STYLE: TextStyle = { color: "#fff7e0", outline: "rgba(16, 18, 22, 0.7)", weight: 900 }

export type PointsPopProps = PopTiming & {
  /** A count that goes up: each new value above zero pops the text again. Zero pops nothing (`useMoment`) */
  play: number
  /** What pops: "+15", in the game's words */
  text: string
  /** Where it pops, in the frame of its group (its middle), and the way it faces: the viewer's, by default, so that it is read whoever won it */
  at: { x: number; z: number; yaw?: number }
  /** How high above the table it starts (default just over the cards) */
  y?: number
  /** The size of the letters, in world units (default 0.9) */
  height?: number
  /** How the letters are dressed (default light with a dark outline); give the game's accent for a big gain */
  style?: TextStyle
  /** The CSS font. Default: the display font of the table (`useLettering`) */
  font?: string
}

/**
 * Points that pop up where they were won: the text grows past its size and settles, rises while it is read, then fades (`popAt`, `POP`). It says what the plate will count up to, at the place it was won, and is gone before the next move. It
 * is played by `play`, so that a table that is opened or reloaded pops nothing; a visitor who asks for less motion sees nothing pop, the plate says the points.
 */
export function PointsPop({ play, text, at, y = 0.3, height = 0.9, style = POP_STYLE, font, ...timing }: PointsPopProps) {
  const lettering = useLettering()
  const group = useRef<Group>(null)
  const [opacity, setOpacity] = useState(0)
  const shown = useRef(0)
  useMoment(play, (elapsed) => {
    const g = group.current
    if (!g) return
    const { visible, scale, lift, opacity: next } = popAt(elapsed, timing)
    g.visible = visible
    g.scale.setScalar(scale)
    g.position.y = y + lift
    // the opacity is a prop of the lettering: it is set again only when it has changed enough to be seen
    if (Math.abs(next - shown.current) > 0.02 || (next === 0) !== (shown.current === 0)) {
      shown.current = next
      setOpacity(next)
    }
  })
  return (
    <group position={[at.x, 0, at.z]} rotation-y={at.yaw ?? 0}>
      <group ref={group} visible={false}>
        <TableText text={text} style={style} height={height} position={[0, 0, 0]} font={font ?? lettering.display} opacity={opacity} layer={2} />
      </group>
    </group>
  )
}
