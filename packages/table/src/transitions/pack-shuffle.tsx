"use client"

import { usePrefersReducedMotion } from "@pbgo/core/lib/use-motion"
import { useFrame } from "@react-three/fiber"
import { useEffect, useMemo, useRef } from "react"
import type { Group, Mesh, MeshBasicMaterial, Texture } from "three"
import { cardGeometry, type CardSize } from "../card/geometry"
import { motionDt } from "../motion/motion"
import type { Pose } from "../pose"
import { scratchPose } from "../table/sweep-path"
import { packPlan, type PackPlan, packPose, type PileAt } from "./pack"

export type PackCard = { key: string; front: Texture; back: Texture; from: Pose }

export type PackShuffleProps = {
  /** The cards that were on the table, where they lay (in the frame of this component's parent) */
  cards: readonly PackCard[]
  /** Where the pack is made: the middle of the table */
  at: PileAt
  /** Where the pack goes once shuffled: the game's draw pile (none: it stays where it is made) */
  settle?: PileAt
  size: CardSize
  /** Another plan than the end of a round's: the draw pile dropping in at the opening (`dropPlan`) */
  plan?: PackPlan
  /** Told once the pack is made, the shuffle over */
  onDone?: () => void
}

const noRaycast = () => null

/**
 * The end of a round as a pack (`TRANSITIONS.roundEnd`): the cards that were on the table gather face down in the middle, then are shuffled by hand, flat, once or more (`packPlan`). The pack stays where it is made until the board
 * deals again. For a visitor who asks for less motion, the pack is there at once.
 */
export function PackShuffle({ cards, at, settle, size, plan: given, onDone }: PackShuffleProps) {
  const reduced = usePrefersReducedMotion()
  const plan = useMemo(() => given ?? packPlan(cards.length, at, undefined, settle), [given, cards, at, settle])
  const clock = useRef(0)
  const told = useRef(false)
  const groups = useRef<(Group | null)[]>([])
  const pose = useMemo(() => scratchPose(), [])
  const geometry = useMemo(() => cardGeometry(size.width, size.height, size.radius), [size])
  useEffect(() => {
    clock.current = reduced ? plan.length : 0
    told.current = false
  }, [plan, reduced])
  useFrame((_, dt) => {
    clock.current += motionDt(dt)
    const fade = plan.appear ? Math.max(0.01, plan.appearFor ?? 0.3) : 0
    cards.forEach((card, i) => {
      const g = groups.current[i]
      if (!g) return
      if (plan.appear) {
        const o = Math.min(1, Math.max(0, (clock.current - (plan.appear[i] ?? 0)) / fade))
        g.visible = o > 0
        for (const child of g.children) {
          const material = (child as Mesh).material as MeshBasicMaterial
          material.opacity = o
          material.transparent = o < 1
          material.depthWrite = o >= 1
        }
      }
      packPose(pose, card.from, plan.steps[i]!, clock.current)
      g.position.copy(pose.position)
      g.quaternion.copy(pose.quaternion)
      g.scale.setScalar(pose.scale)
    })
    if (!told.current && clock.current >= plan.length) {
      told.current = true
      onDone?.()
    }
  })
  return (
    <>
      {cards.map((card, i) => (
        <group
          key={card.key}
          ref={(g) => {
            groups.current[i] = g
          }}
          position={card.from.position}
          quaternion={card.from.quaternion}
          scale={card.from.scale}
        >
          <mesh geometry={geometry} raycast={noRaycast} position-z={0.001}>
            <meshBasicMaterial map={card.front} toneMapped={false} />
          </mesh>
          <mesh geometry={geometry} raycast={noRaycast} rotation-y={Math.PI} position-z={-0.001}>
            <meshBasicMaterial map={card.back} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </>
  )
}
