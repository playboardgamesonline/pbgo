"use client"

import { usePrefersReducedMotion } from "@pbgo/core/lib/use-motion"
import { useFrame } from "@react-three/fiber"
import { useMemo, useRef } from "react"
import { AdditiveBlending, BufferGeometry, Color, DoubleSide, Float32BufferAttribute, type InstancedMesh, Object3D } from "three"
import { motionDt } from "../motion/motion"
import { TRANSITIONS } from "./settings"

export type CelebrationProps = {
  /** A count that goes up: each new value above zero plays it again */
  play: number
  /** Over where: the winner's place, or the middle of the table */
  at: { x: number; z: number }
  /** How wide the rain is, in world units */
  radius?: number
  /** Its colours: the game's own (coins too; none given: gold) */
  colors: readonly string[]
}

const dummy = new Object3D()
const color = new Color()

// A random number that is the same for a piece on every frame: its index says it
const rand = (i: number, k: number) => {
  const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453
  return v - Math.floor(v)
}

type Kind = "confetti" | "petals" | "streamers" | "coins"

/** How each kind of piece falls: how fast (world units a second, at random between the two), how much it drifts and turns on its way, how high it lies once down */
const FALLS: Record<Kind, { speed: [number, number]; drift: number; spin: number; rest: number }> = {
  confetti: { speed: [1.5, 2.6], drift: 0.35, spin: 1, rest: 0.03 },
  petals: { speed: [0.8, 1.3], drift: 0.7, spin: 0.45, rest: 0.03 },
  streamers: { speed: [1.1, 1.7], drift: 0.25, spin: 0.6, rest: 0.09 },
  coins: { speed: [0, 0], drift: 0, spin: 1, rest: 0.035 },
}

const GOLD = ["#f2c94c", "#e0a82e", "#ffd970", "#c98f22"]

/** A curled ribbon of paper: a strip wound round a short spiral, made once */
function streamerGeometry(): BufferGeometry {
  const turns = 2.2
  const steps = 48
  const length = 1.1
  const radius = 0.09
  const width = 0.045
  const positions: number[] = []
  const index: number[] = []
  for (let i = 0; i <= steps; i++) {
    const u = i / steps
    const a = u * turns * Math.PI * 2
    const x = (u - 0.5) * length
    const r = radius * (0.7 + 0.3 * Math.sin(u * Math.PI))
    positions.push(x - width / 2, Math.cos(a) * r, Math.sin(a) * r, x + width / 2, Math.cos(a) * r, Math.sin(a) * r)
    if (i < steps) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return geometry
}

/** Pieces that fall over a place and stay where they land, until the moment is over (`TRANSITIONS.end`): confetti, petals, streamers or coins */
function Rain({ kind, play, at, radius = 4, colors }: CelebrationProps & { kind: Kind }) {
  const reduced = usePrefersReducedMotion()
  const s = TRANSITIONS.end
  const count = Math.max(1, Math.round(kind === "coins" ? s.count * 0.4 : kind === "streamers" ? s.count * 0.35 : s.count))
  const mesh = useRef<InstancedMesh>(null)
  const clock = useRef({ last: 0, t: -1, colors: colors })
  const fall = FALLS[kind]
  const streamer = useMemo(() => (kind === "streamers" ? streamerGeometry() : null), [kind])
  useFrame((_, dt) => {
    const m = mesh.current
    if (!m) return
    const c = clock.current
    const fresh = play > 0 && play !== c.last
    if (fresh) {
      c.last = play
      // for a visitor who asks for less motion, the pieces are already down
      c.t = reduced ? 1e4 : 0
    }
    if (fresh || c.colors !== colors) {
      c.colors = colors
      const palette = colors.length ? colors : GOLD
      for (let i = 0; i < count; i++) m.setColorAt(i, color.set(palette[i % palette.length] ?? "#ffffff"))
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
    m.visible = c.t >= 0
    if (!m.visible) return
    c.t += motionDt(dt)
    for (let i = 0; i < count; i++) {
      const born = rand(i, 1) * s.duration * 0.6
      const t = Math.max(0, c.t - born)
      const angle = rand(i, 4) * Math.PI * 2
      const r = Math.sqrt(rand(i, 5)) * radius
      const top = 6.5 + rand(i, 3) * 3
      const rest = fall.rest + (i % 40) * 0.0006
      const yaw = rand(i, 8) * Math.PI * 2
      let y: number
      let landed: boolean
      if (kind === "coins") {
        // a coin falls under gravity, bounces twice, lower each time, then lies
        const g = 14
        const hit = Math.sqrt((2 * (top - rest)) / g)
        const v = g * hit * (0.32 + rand(i, 2) * 0.1)
        const one = (2 * v) / g
        const two = one * 0.4
        if (t < hit) y = top - 0.5 * g * t * t
        else if (t < hit + one) y = rest + v * (t - hit) - 0.5 * g * (t - hit) * (t - hit)
        else if (t < hit + one + two) y = rest + v * 0.4 * (t - hit - one) - 0.5 * g * (t - hit - one) * (t - hit - one)
        else y = rest
        landed = t >= hit + one + two
      } else {
        const speed = fall.speed[0] + rand(i, 2) * (fall.speed[1] - fall.speed[0])
        y = Math.max(rest, top - speed * t)
        landed = y <= rest
      }
      const settle = landed ? 0 : 1
      const drift = Math.sin(Math.min(t, 40) * (1.4 + rand(i, 6) * 1.6) + i) * fall.drift * settle
      dummy.position.set(at.x + Math.cos(angle) * r + drift, c.t < born ? -20 : Math.max(rest, y), at.z + Math.sin(angle) * r)
      if (!landed) dummy.rotation.set(t * (3 + rand(i, 7) * 4) * fall.spin, yaw, t * (2 + rand(i, 9) * 3) * fall.spin)
      else if (kind === "coins") dummy.rotation.set(0, yaw, 0)
      else dummy.rotation.set(-Math.PI / 2, 0, yaw)
      const size = kind === "petals" ? 0.8 + rand(i, 10) * 0.5 : 1
      dummy.scale.set(kind === "petals" ? size * 0.6 : size, size, size)
      dummy.updateMatrix()
      m.setMatrixAt(i, dummy.matrix)
    }
    m.instanceMatrix.needsUpdate = true
  })
  return (
    <instancedMesh key={`${kind}-${count}`} ref={mesh} args={[streamer ?? undefined, undefined, count]} frustumCulled={false} raycast={() => null} visible={false}>
      {kind === "confetti" && <planeGeometry args={[0.16, 0.09]} />}
      {kind === "petals" && <circleGeometry args={[0.1, 12]} />}
      {kind === "coins" && <cylinderGeometry args={[0.15, 0.15, 0.035, 20]} />}
      <meshBasicMaterial side={DoubleSide} toneMapped={false} />
    </instancedMesh>
  )
}

/** Confetti over a place: flat pieces of paper in the game's colours that flutter as they fall and stay on the table */
export function Confetti(props: CelebrationProps) {
  return <Rain kind="confetti" {...props} />
}

/** Petals over a place, in the game's colours: slower, they sway as they fall and stay on the table */
export function Petals(props: CelebrationProps) {
  return <Rain kind="petals" {...props} />
}

/** Streamers over a place: curled ribbons of paper in the game's colours that tumble down and stay on the table */
export function Streamers(props: CelebrationProps) {
  return <Rain kind="streamers" {...props} />
}

/** Gold coins over a place: they drop, bounce twice and stay on the table */
export function Coins(props: CelebrationProps) {
  return <Rain kind="coins" {...props} />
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
