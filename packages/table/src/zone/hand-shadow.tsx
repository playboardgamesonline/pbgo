"use client"

import { useFrame } from "@react-three/fiber"
import { type ReactNode, useMemo, useRef } from "react"
import { CanvasTexture, type Group, type MeshBasicMaterial, type Object3D, SRGBColorSpace, Vector3 } from "three"
import { CARD_NAME } from "../card/name"
import { presenceOf } from "./hand-presence"

/** How high above the table the shadow lies: over the surface, under everything that stands on it */
const SHADOW_Y = 0.006

// One texture for every hand: a dark disc whose edge fades out softly
let disc: CanvasTexture | null = null
function discTexture() {
  if (disc) return disc
  const size = 256
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = size
  const ctx = canvas.getContext("2d")!
  const gradient = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2)
  gradient.addColorStop(0, "rgba(0,0,0,1)")
  gradient.addColorStop(0.35, "rgba(0,0,0,0.7)")
  gradient.addColorStop(0.7, "rgba(0,0,0,0.22)")
  gradient.addColorStop(1, "rgba(0,0,0,0)")
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)
  disc = new CanvasTexture(canvas)
  disc.colorSpace = SRGBColorSpace
  return disc
}

export type HandShadowProps = {
  /** Where the middle of the shadow lies on the table */
  at: { x: number; z: number }
  /** How far it reaches, in world units: a hand's fan, half its width and a little more */
  radius: number
  /** How dark it is at its middle, 0 to 1 (default 0.26) */
  opacity?: number
  /** The cards of the hand (its `Zone`): the shadow comes with them as they reach their place, and goes with them */
  children: ReactNode
}

const spot = new Vector3()

/**
 * The small round shadow under a hand that is held up: it says that the cards are in the air over the table, and where the hand is when the cards are few. Flat on the table, soft at the edge, drawn under the cards, and it takes no pointer. It is wrapped round the cards of the hand and is as dark as they are there: nothing while
 * they wait to be dealt or fly to the seat, whole once they all stand over it.
 */
export function HandShadow({ at, radius, opacity = 0.26, children }: HandShadowProps) {
  const map = useMemo(() => discTexture(), [])
  const hand = useRef<Group>(null)
  const material = useRef<MeshBasicMaterial>(null)
  useFrame(() => {
    if (!hand.current || !material.current) return
    const away: (number | null)[] = []
    const look = (object: Object3D) => {
      if (object.name === CARD_NAME) {
        if (!object.visible) return void away.push(null)
        hand.current!.worldToLocal(object.getWorldPosition(spot))
        away.push(Math.hypot(spot.x - at.x, spot.z - at.z))
      } else object.children.forEach(look)
    }
    look(hand.current)
    material.current.opacity = opacity * presenceOf(away, radius)
  })
  return (
    <group ref={hand}>
      <mesh position={[at.x, SHADOW_Y, at.z]} rotation-x={-Math.PI / 2} renderOrder={-1} raycast={() => null}>
        <planeGeometry args={[radius * 2, radius * 2]} />
        <meshBasicMaterial ref={material} map={map} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
      {children}
    </group>
  )
}
