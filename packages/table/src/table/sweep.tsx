"use client"

import { flushSync, useFrame } from "@react-three/fiber"
import { createContext, useContext, useMemo, useRef, useState } from "react"
import { type Group, type Texture } from "three"
import { startRoundMoment } from "@pbgo/core/lib/round-moment"
import { usePrefersReducedMotion } from "@pbgo/core/lib/use-motion"
import { cardGeometry, type CardSize } from "../card/geometry"

import type { Pose } from "../pose"
import { type CardId, type Orphan } from "./memory"
import { usePoseMemory } from "./memory-context"
import { scratchPose, SWEEP, sweepDelay, sweepPose } from "./sweep-path"
import { MOTION_CLOCK, motionDt } from "../motion/motion"
import { holdDeal, useTableMoments } from "../transitions/moments"
import { packPlan, type PackPlan } from "../transitions/pack"
import { PackShuffle, type PackCard } from "../transitions/pack-shuffle"
import { TRANSITIONS } from "../transitions/settings"

/** What a card that is swept looks like: what `Card` gives the memory as it leaves */
export type SweptLook = { front: Texture; back: Texture; size: CardSize }

/** Where the cards that leave the table for good go: the table's `sweepTo`, null for none (they vanish where they were) */
export const SweepContext = createContext<Pose | null>(null)
/** The place the cards of this table are swept to, null for none */
export const useSweepTarget = () => useContext(SweepContext)

type Pack = { key: number; size: CardSize; plan: PackPlan; cards: PackCard[] }

// How long ago, in milliseconds, a card left its place to be one of the cards of a round that ends
const ROUND_WINDOW = 400

/** The plan, `by` seconds later: the table stays as it is meanwhile */
function later(plan: PackPlan, by: number): PackPlan {
  return { ...plan, steps: plan.steps.map((steps) => steps.map((step) => ({ ...step, start: step.start + by }))), length: plan.length + by }
}

type Ghost = { key: number; id: CardId; from: Pose; look: SweptLook; delay: number }
let counter = 0

/**
 * The cards that leave the table for good, gathered to `to`: each frame, the cards that left the table and that no card came back for (`orphans` of the memory) are drawn again where they were, as a front and a back with nothing on them, and
 * fly to `to` together, one a hair after the other (`SWEEP`), where they are gone. A card that comes back with the same id while its copy flies (a board that draws it a moment later) takes over from it. Nothing for a visitor who asks for
 * less motion: the cards go at once, as before.
 */
export function Sweep({ to, round }: { to: Pose | null; round?: string | number }) {
  const memory = usePoseMemory()
  const moments = useTableMoments()
  const reduced = usePrefersReducedMotion()
  const [ghosts, setGhosts] = useState<Ghost[]>([])
  const [pack, setPack] = useState<Pack | null>(null)
  // The round the table was last seen in: when it changes, the cards that left their places together end it
  const seenRound = useRef(round)
  useFrame(() => {
    if (!memory || reduced) {
      seenRound.current = round
      return
    }
    // A new round: every card that left its place a moment ago, whether it goes away or to another place, gathers in the middle, squares up into a pack that goes to the draw pile, and the next deal waits for it and for a breath
    // (`TRANSITIONS.roundEnd`). The cards that went to another place show there once the pack is gone
    if (round !== undefined && seenRound.current !== undefined && round !== seenRound.current && !pack) {
      seenRound.current = round
      const r = TRANSITIONS.roundEnd
      const gone = memory.departures(ROUND_WINDOW).filter((o): o is Orphan & { look: SweptLook } => isLook(o.look))
      memory.orphans(0)
      if (gone.length >= r.least) {
        const deck = moments?.deck?.at ?? (to ? { x: to.position.x, z: to.position.z, scale: to.scale } : undefined)
        const plan = later(packPlan(gone.length, { x: 0, z: 0, scale: gone[0]!.scale.x }, r, deck), r.look)
        const lasts = (plan.length + r.pause) / Math.max(0.05, MOTION_CLOCK.scale)
        if (moments) holdDeal(moments, performance.now() / 1000 + lasts)
        startRoundMoment(lasts)
        // drawn in this very frame: the cards are gone from the table already, and a pack that came with the next one would leave the table empty for a blink
        flushSync(() =>
          setPack({
            key: ++counter,
            size: gone[0]!.look.size,
            plan,
            cards: gone.map((o) => ({ key: `swept-${String(o.id)}`, front: o.look.front, back: o.look.back, from: { position: o.position.clone(), quaternion: o.quaternion.clone(), scale: o.scale.x } })),
          })
        )
      } else startRoundMoment(0)
      return
    }
    seenRound.current = round
    const found = memory.orphans(0).filter((o): o is Orphan & { look: SweptLook } => isLook(o.look))
    if (found.length === 0) return
    if (!to || !SWEEP.on) return
    const added = found.map((o, i) => ({
      key: ++counter,
      id: o.id,
      from: { position: o.position.clone(), quaternion: o.quaternion.clone(), scale: o.scale.x },
      look: o.look,
      delay: sweepDelay(i, found.length),
    }))
    flushSync(() => setGhosts((list) => [...list, ...added]))
  })
  return (
    <>
      {pack && <PackShuffle key={pack.key} cards={pack.cards} at={{ x: 0, z: 0 }} size={pack.size} plan={pack.plan} onDone={() => setPack(null)} />}
      {to && ghosts.map((ghost) => <SweptCard key={ghost.key} ghost={ghost} to={to} onGone={() => setGhosts((list) => list.filter((g) => g.key !== ghost.key))} />)}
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
