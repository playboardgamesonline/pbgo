"use client"

import { useMemo, useRef } from "react"
import { AdditiveBlending, type Group, type Mesh, type MeshBasicMaterial } from "three"
import { BURST, type BurstTiming, burstAt } from "./moments-look"
import { useMoment } from "./use-moment"

export type BurstProps = BurstTiming & {
  /** A count that goes up: each new value above zero plays the burst again. Zero plays nothing (`useMoment`) */
  play: number
  /** Where it bursts, on the table, in the frame of its group */
  at: { x: number; z: number }
  /** Its size: the radius the ring starts from, in world units (it runs out to `reach` times it) */
  size: number
  /** The colour of its light: the game's accent for a gain, a dark red for a loss */
  color: string
  /** How many short strokes it throws out (default `BURST.rays`); none for a loss, which is a ring alone */
  rays?: number
}

const RAY_LENGTH = 0.32
const RAY_WIDTH = 0.045

/**
 * A burst of light lying on the table, for a moment that is won or lost: a thin ring runs out from where it happened and fades, and short strokes are thrown out from it, like a firework seen from above (`burstAt`, `BURST`). Clean light:
 * a crisp ring and strokes, no blur, no sparkle. Played by `play`; a visitor who asks for less motion sees none.
 */
export function Burst({ play, at, size, color, rays = BURST.rays, ...timing }: BurstProps) {
  const ring = useRef<Mesh>(null)
  const strokes = useRef<Group>(null)
  const angles = useMemo(() => Array.from({ length: rays }, (_, k) => (2 * Math.PI * k) / rays + (k % 2 ? 0.12 : 0)), [rays])
  useMoment(play, (elapsed) => {
    const { visible, radius, rays: out, opacity } = burstAt(elapsed, timing)
    const r = ring.current
    const s = strokes.current
    if (r) {
      r.visible = visible
      r.scale.setScalar(radius * size)
      ;(r.material as MeshBasicMaterial).opacity = opacity * BURST.opacity
    }
    if (s) {
      s.visible = visible && rays > 0
      s.children.forEach((stroke, k) => {
        const a = angles[k]!
        const d = size * radius * (1.05 + 0.35 * out)
        stroke.position.set(Math.cos(a) * d, 0, Math.sin(a) * d)
        ;((stroke as Mesh).material as MeshBasicMaterial).opacity = opacity * BURST.opacity * (k % 2 ? 0.7 : 1)
      })
    }
  })
  return (
    <group position={[at.x, 0.03, at.z]}>
      <mesh ref={ring} rotation-x={-Math.PI / 2} visible={false} renderOrder={5}>
        <ringGeometry args={[0.93, 1, 96]} />
        <meshBasicMaterial color={color} transparent opacity={0} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
      </mesh>
      <group ref={strokes} visible={false}>
        {angles.map((a, k) => (
          <mesh key={k} rotation={[-Math.PI / 2, 0, -a + Math.PI / 2]} renderOrder={5}>
            <planeGeometry args={[RAY_WIDTH * size, RAY_LENGTH * size * (k % 2 ? 0.7 : 1)]} />
            <meshBasicMaterial color={color} transparent opacity={0} depthWrite={false} blending={AdditiveBlending} toneMapped={false} />
          </mesh>
        ))}
      </group>
    </group>
  )
}
