"use client"

import { useFrame } from "@react-three/fiber"
import { createContext, useContext, useMemo, useRef, useState } from "react"
import { type Group, type Texture } from "three"
import { usePrefersReducedMotion } from "@pbgo/core/lib/use-motion"
import { cardGeometry, type CardSize } from "../card/geometry"
import { motionDt } from "../motion/motion"
import type { Pose } from "../pose"
import { type CardId, type Orphan } from "./memory"
import { usePoseMemory } from "./memory-context"
import { scratchPose, SWEEP, sweepDelay, sweepPose } from "./sweep-path"

/** What a card that is swept looks like: what `Card` gives the memory as it leaves */
export type SweptLook = { front: Texture; back: Texture; size: CardSize }

/** Where the cards that leave the table for good go: the table's `sweepTo`, null for none (they vanish where they were) */
export const SweepContext = createContext<Pose | null>(null)
/** The place the cards of this table are swept to, null for none */
export const useSweepTarget = () => useContext(SweepContext)

type Ghost = { key: number; id: CardId; from: Pose; look: SweptLook; delay: number }
let counter = 0

/**
 * The cards that leave the table for good, gathered to `to`: each frame, the cards that left the table and that no card came back for (`orphans` of the memory) are drawn again where they were, as a front and a back with nothing on them, and
 * fly to `to` together, one a hair after the other (`SWEEP`), where they are gone. A card that comes back with the same id while its copy flies (a board that draws it a moment later) takes over from it. Nothing for a visitor who asks for
 * less motion: the cards go at once, as before.
 */
export function Sweep({ to }: { to: Pose | null }) {
  const memory = usePoseMemory()
  const reduced = usePrefersReducedMotion()
  const [ghosts, setGhosts] = useState<Ghost[]>([])
  useFrame(() => {
    if (!memory || !to || reduced || !SWEEP.on) return
    const found = memory.orphans(0).filter((o): o is Orphan & { look: SweptLook } => isLook(o.look))
    if (found.length === 0) return
    const added = found.map((o, i) => ({
      key: ++counter,
      id: o.id,
      from: { position: o.position.clone(), quaternion: o.quaternion.clone(), scale: o.scale.x },
      look: o.look,
      delay: sweepDelay(i, found.length),
    }))
    setGhosts((list) => [...list, ...added])
  })
  if (!to) return null
  return (
    <>
      {ghosts.map((ghost) => (
        <SweptCard key={ghost.key} ghost={ghost} to={to} onGone={() => setGhosts((list) => list.filter((g) => g.key !== ghost.key))} />
      ))}
    </>
  )
}

function isLook(look: unknown): look is SweptLook {
  return !!look && typeof look === "object" && "front" in look && "back" in look && "size" in look
}

const noRaycast = () => null

/** One swept card on its way: a front and a back, along `sweepPose` */
function SweptCard({ ghost, to, onGone }: { ghost: Ghost; to: Pose; onGone: () => void }) {
  const memory = usePoseMemory()
  const ref = useRef<Group>(null)
  const clock = useRef(-ghost.delay)
  const done = useRef(false)
  const pose = useMemo(() => scratchPose(), [])
  const { width, height, radius } = ghost.look.size
  const geometry = useMemo(() => cardGeometry(width, height, radius), [width, height, radius])
  useFrame((_, dt) => {
    const g = ref.current
    if (!g || done.current) return
    // A card with this id came back on the table: it flies from where this one was, and this one is gone
    if (memory && !memory.has(ghost.id) && clock.current < 0.05) {
      done.current = true
      onGone()
      return
    }
    clock.current += motionDt(dt)
    const u = Math.max(0, clock.current) / SWEEP.duration
    sweepPose(pose, ghost.from, to, u)
    g.position.copy(pose.position)
    g.quaternion.copy(pose.quaternion)
    g.scale.setScalar(pose.scale)
    if (u >= 1) {
      done.current = true
      onGone()
    }
  })
  return (
    <group ref={ref} position={ghost.from.position} quaternion={ghost.from.quaternion} scale={ghost.from.scale}>
      <mesh geometry={geometry} raycast={noRaycast} position-z={0.001}>
        <meshBasicMaterial map={ghost.look.front} toneMapped={false} />
      </mesh>
      <mesh geometry={geometry} raycast={noRaycast} rotation-y={Math.PI} position-z={-0.001}>
        <meshBasicMaterial map={ghost.look.back} toneMapped={false} />
      </mesh>
    </group>
  )
}
