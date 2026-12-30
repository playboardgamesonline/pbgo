"use client"

import { usePlayHeld } from "@pbgo/core/lib/round-moment"
import { usePrefersReducedMotion } from "@pbgo/core/lib/use-motion"
import { Billboard, useCursor } from "@react-three/drei"
import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo, useRef, useState } from "react"
import { type Group, Shape, ShapeGeometry } from "three"
import { useLettering } from "../lettering"
import { TableText, useTextWidth } from "../seat/table-text"
import { liftTarget, stepLift } from "./lift"
import { useStandIn } from "./stand-in"

/** The room round the words and the size of the letters, as shares of the height of the pill */
const PILL = { side: 0.42, letters: 0.5 }
/** Drawn over everything that lies on the table, the avatars that float there included */
const LAYER = 40

export type TagButtonProps = {
  /** The point it hangs over, and how high above the table */
  at: { x: number; y: number; z: number }
  /** What it does, in the game's words */
  label: string
  /** The height of the pill, in world units: it is as wide as its words */
  height: number
  /** The widest it may be: longer words are set smaller */
  room?: number
  /** The colours of the pill and of its words */
  fill?: string
  ink?: string
  ariaLabel?: string
  onPress: () => void
}

/** A pill of `w` by `h`, round at both ends */
function pillShape(w: number, h: number): Shape {
  const r = h / 2
  const shape = new Shape()
  shape.absarc(w / 2 - r, 0, r, -Math.PI / 2, Math.PI / 2, false)
  shape.absarc(-w / 2 + r, 0, r, Math.PI / 2, (Math.PI * 3) / 2, false)
  shape.closePath()
  return shape
}

/**
 * A small button that comes up over a thing of the table once it is pressed, and says what a second press would do to it ("I'd like to play here"): a solid pill with its words, that faces the camera, so that it is read over any card. For an action that is
 * asked twice because a press by mistake would tell the others something. The board draws it while the thing is chosen, one at a time. It grows into place, lifts under the pointer or the focus, and has the hidden keyboard button of everything that can be pressed.
 */
export function TagButton(props: TagButtonProps) {
  return usePlayHeld() ? null : <ShownTag {...props} />
}

function ShownTag({ at, label, height, room = Infinity, fill = "#ffffff", ink = "#1b1512", ariaLabel, onPress }: TagButtonProps) {
  const letters = useLettering()
  const reduced = usePrefersReducedMotion()
  const [hovered, setHovered] = useState(false)
  const [pressed, setPressed] = useState(false)
  useCursor(hovered)
  const root = useRef<Group>(null)
  const pill = useRef<Group>(null)
  const focused = useStandIn({ pressable: true, name: ariaLabel ?? label, onPress, anchor: root })
  const style = { color: ink, weight: letters.weight }
  const inner = room - 2 * PILL.side * height
  const words = useTextWidth(label, style, height * PILL.letters, letters.display, Number.isFinite(inner) ? inner : undefined)
  const width = words + 2 * PILL.side * height
  const outline = useMemo(() => new ShapeGeometry(pillShape(width, height), 24), [width, height])
  useEffect(() => () => outline.dispose(), [outline])
  const target = liftTarget({ hovered, focused, pressed: false, disabled: false })
  const appear = useRef(0)
  const lift = useRef(0)
  useFrame((_, dt) => {
    appear.current = stepLift(appear.current, 1, dt, reduced)
    lift.current = stepLift(lift.current, target, dt, reduced)
    pill.current?.scale.setScalar(Math.max(0.001, appear.current) * (1 + 0.06 * lift.current) * (pressed ? 0.95 : 1))
  })
  return (
    <group ref={root} position={[at.x, at.y, at.z]}>
      <Billboard>
        <group ref={pill} scale={0.001}>
          <mesh
            geometry={outline}
            renderOrder={LAYER}
            onClick={(e) => {
              e.stopPropagation()
              onPress()
            }}
            onPointerOver={(e) => {
              e.stopPropagation()
              setHovered(true)
            }}
            onPointerOut={() => {
              setHovered(false)
              setPressed(false)
            }}
            onPointerDown={(e) => {
              e.stopPropagation()
              setPressed(true)
            }}
            onPointerUp={() => setPressed(false)}
          >
            <meshBasicMaterial color={fill} transparent depthWrite={false} toneMapped={false} />
          </mesh>
          <group rotation-x={Math.PI / 2}>
            <TableText text={label} style={style} height={height * PILL.letters} position={[0, 0.01, 0]} font={letters.display} maxWidth={Number.isFinite(inner) ? inner : undefined} capsCentred layer={LAYER + 1} />
          </group>
        </group>
      </Billboard>
    </group>
  )
}
