"use client"

import { cubicBezier } from "@pbgo/core/components/game/easing"
import { usePrefersReducedMotion } from "@pbgo/core/lib/use-motion"
import { useFrame } from "@react-three/fiber"
import { useRef } from "react"
import type { Group, Mesh } from "three"
import { MOTION, motionDt } from "../motion/motion"
import { TRANSITIONS } from "./settings"

const travel = cubicBezier(...MOTION.travel.curve)

export type MatUnrollProps = {
  /** Its middle on the table, and its size in world units: `depth` is the way it unrolls, from the far side toward the viewer */
  at: { x: number; z: number }
  width: number
  depth: number
  /** Its cloth, and the band round its edge */
  color: string
  edge: string
  /** A count that goes up: each new value rolls it up and unrolls it again; 0 leaves it lying */
  play?: number
}

const noRaycast = () => null

/**
 * A mat that unrolls at the opening (`TRANSITIONS.opening`): rolled up on the far side of the table, it comes down toward the viewer, the roll growing thinner as it goes. Off (`opening.mat`), or for a visitor who asks for less motion, it is
 * there at once. The cards that lie on it lie above it: it is a hair above the table.
 */
export function MatUnroll({ at, width, depth, color, edge, play = 0 }: MatUnrollProps) {
  const reduced = usePrefersReducedMotion()
  const clock = useRef({ last: play, t: Infinity })
  const cloth = useRef<Group>(null)
  const roll = useRef<Mesh>(null)
  const thick = Math.min(0.35, depth * 0.035)
  useFrame((_, dt) => {
    const c = clock.current
    const s = TRANSITIONS.opening
    if (play !== c.last) {
      c.last = play
      c.t = reduced || !s.mat ? Infinity : 0
    }
    c.t += motionDt(dt)
    const u = travel(Math.min(1, Math.max(0, (c.t - s.hold) / Math.max(0.05, s.unroll))))
    const shown = Math.max(0.0001, u)
    const g = cloth.current
    if (g) {
      g.scale.set(1, 1, shown)
      g.position.z = at.z - depth / 2 + (depth * shown) / 2
    }
    const r = roll.current
    if (r) {
      const radius = thick * Math.sqrt(1 - u) + 0.02
      r.visible = u < 0.999
      r.scale.set(1, radius, radius)
      r.position.set(at.x, 0.006 + radius, at.z - depth / 2 + depth * u)
    }
  })
  return (
    <>
      <group ref={cloth} position={[at.x, 0, at.z]}>
        <mesh rotation-x={-Math.PI / 2} position-y={0.004} raycast={noRaycast}>
          <planeGeometry args={[width, depth]} />
          <meshBasicMaterial color={edge} toneMapped={false} />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position-y={0.006} raycast={noRaycast}>
          <planeGeometry args={[width - 0.16, depth - 0.16]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      </group>
      <mesh ref={roll} rotation-z={Math.PI / 2} raycast={noRaycast}>
        <cylinderGeometry args={[1, 1, width, 32]} />
        <meshBasicMaterial color={edge} toneMapped={false} />
      </mesh>
    </>
  )
}
