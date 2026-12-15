"use client"

import { usePrefersReducedMotion } from "@pbgo/core/lib/use-motion"
import { useFrame } from "@react-three/fiber"
import { useRef } from "react"
import { AdditiveBlending, Color, DoubleSide, type InstancedMesh, Object3D } from "three"
import { motionDt } from "../motion/motion"
import { TRANSITIONS } from "./settings"

export type CelebrationProps = {
  /** A count that goes up: each new value above zero plays it again */
  play: number
  /** Over where: the winner's place, or the middle of the table */
  at: { x: number; z: number }
  /** How wide the rain is, in world units */
  radius?: number
  /** Its colours: the game's own */
  colors: readonly string[]
}

const dummy = new Object3D()
const color = new Color()

// A random number that is the same for a piece on every frame: its index says it
const rand = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
  return v - Math.floor(v)
}

/** Confetti falling over a place, flat pieces of paper in the game's colours that flutter as they fall, then lie on the table and fade (`TRANSITIONS.end`) */
export function Confetti({ play, at, radius = 4, colors }: CelebrationProps) {
  const reduced = usePrefersReducedMotion()
  const s = TRANSITIONS.end
  const count = Math.max(1, Math.round(s.count))
  const mesh = useRef<InstancedMesh>(null)
  const clock = useRef({ last: 0, t: Infinity })
  useFrame((_, dt) => {
    const m = mesh.current
    if (!m) return
    const c = clock.current
    if (play > 0 && play !== c.last) {
      c.last = play
      c.t = reduced ? Infinity : 0
      for (let i = 0; i < count; i++) m.setColorAt(i, color.set(colors[i % colors.length] ?? "#ffffff"))
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
    c.t += motionDt(dt)
    m.visible = c.t < s.duration + 1
    if (!m.visible) return
    for (let i = 0; i < count; i++) {
      const born = rand(i, 1) * s.duration * 0.45
      const t = Math.max(0, c.t - born)
      const fall = 1.6 + rand(i, 2) * 1.2
      const top = 7 + rand(i, 3) * 3
      const y = Math.max(0.03, top - fall * t)
      const angle = rand(i, 4) * Math.PI * 2
      const r = Math.sqrt(rand(i, 5)) * radius
      const drift = Math.sin(t * (2 + rand(i, 6) * 2) + i) * 0.35
      dummy.position.set(at.x + Math.cos(angle) * r + drift, c.t < born ? -10 : y, at.z + Math.sin(angle) * r)
      const landed = y <= 0.031
      dummy.rotation.set(landed ? -Math.PI / 2 : t * (3 + rand(i, 7) * 4), rand(i, 8) * 6, landed ? 0 : t * (2 + rand(i, 9) * 3))
      const fade = Math.min(1, Math.max(0, (s.duration + 1 - c.t) / 1))
      dummy.scale.setScalar(fade)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh key={count} ref={mesh} args={[undefined, undefined, count]} frustumCulled={false} raycast={() => null} visible={false}>
      <planeGeometry args={[0.16, 0.09]} />
      <meshBasicMaterial side={DoubleSide} toneMapped={false} />
    </instancedMesh>
  )
}

const SPARKS = 36

/** Fireworks over a place: rockets rise from the table and burst into sparks of the game's colours, which fall and fade (Hanabi). Light: they add to what is under them */
export function Fireworks({ play, at, radius = 4, colors }: CelebrationProps) {
  const reduced = usePrefersReducedMotion()
  const s = TRANSITIONS.end
  const rockets = Math.max(1, Math.round(s.count / 25))
  const total = rockets * SPARKS
  const mesh = useRef<InstancedMesh>(null)
  const clock = useRef({ last: 0, t: Infinity })
  useFrame((_, dt) => {
    const m = mesh.current
    if (!m) return
    const c = clock.current
    if (play > 0 && play !== c.last) {
      c.last = play
      c.t = reduced ? Infinity : 0
      for (let i = 0; i < total; i++) m.setColorAt(i, color.set(colors[Math.floor(i / SPARKS) % colors.length] ?? "#ffffff"))
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
    c.t += motionDt(dt)
    m.visible = c.t < s.duration + 1.5
    if (!m.visible) return
    for (let r = 0; r < rockets; r++) {
      const launch = (r / rockets) * s.duration * 0.7 + rand(r, 1) * 0.3
      const rise = 0.7
      const angle = rand(r, 2) * Math.PI * 2
      const d = Math.sqrt(rand(r, 3)) * radius
      const ox = at.x + Math.cos(angle) * d
      const oz = at.z + Math.sin(angle) * d
      const peak = 4.5 + rand(r, 4) * 2.5
      const t = c.t - launch
      for (let k = 0; k < SPARKS; k++) {
        const i = r * SPARKS + k
        if (t < 0) {
          dummy.position.set(0, -50, 0)
          dummy.scale.setScalar(0)
        } else if (t < rise) {
          // the rocket: one spark climbing, the others hidden in it
          const u = t / rise
          dummy.position.set(ox, peak * (1 - (1 - u) * (1 - u)), oz)
          dummy.scale.setScalar(k === 0 ? 0.9 : 0)
        } else {
          const b = t - rise
          const theta = rand(i, 5) * Math.PI * 2
          const phi = Math.acos(2 * rand(i, 6) - 1)
          const speed = 2.2 + rand(r, 7) * 0.8
          const spread = speed * (1 - Math.exp(-b * 2.5)) / 1
          dummy.position.set(ox + Math.sin(phi) * Math.cos(theta) * spread, peak + Math.cos(phi) * spread - 0.9 * b * b, oz + Math.sin(phi) * Math.sin(theta) * spread)
          dummy.scale.setScalar(Math.max(0, 1 - b / 1.4))
        }
        dummy.updateMatrix()
        m.setMatrixAt(i, dummy.matrix)
      }
    }
    m.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh key={total} ref={mesh} args={[undefined, undefined, total]} frustumCulled={false} raycast={() => null} visible={false}>
      <icosahedronGeometry args={[0.07, 0]} />
      <meshBasicMaterial blending={AdditiveBlending} depthWrite={false} transparent toneMapped={false} />
    </instancedMesh>
  )
}
