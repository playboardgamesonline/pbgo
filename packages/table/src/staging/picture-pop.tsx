"use client"

import { useRef } from "react"
import type { Group, Mesh, MeshBasicMaterial } from "three"
import type { FlatPicture } from "../card/pictures"
import { type PopTiming, popAt } from "./moments-look"
import { useMoment } from "./use-moment"

/** The order a picture that pops is drawn in: over the cards, its ground first */
const ORDER = 6

/** How much of the ground the picture fills, across: a pictogram has some air of its own round it */
const FILL = 0.96

export type PicturePopProps = PopTiming & {
  /** A count that goes up: each new value above zero pops the picture again. Zero pops nothing (`useMoment`) */
  play: number
  /** What pops: a pictogram of the game's Sanity project (`flatPicture`) */
  picture: FlatPicture
  /** Where it pops, in the frame of its group (its middle), and the way it faces: the viewer's by default, so that it is read whoever played it */
  at: { x: number; z: number; yaw?: number }
  /** How wide its round ground is, in world units */
  width: number
  /** The colour of the round ground the picture stands on, which keeps it read over a card */
  ground: string
  /** The colour of the thin rim of the ground */
  rim: string
  /** How high above the table it starts (default just over the cards) */
  y?: number
}

/**
 * A pictogram that pops where something happened, on a round ground: it grows past its size and settles, rises while it is read, then fades, as the points of a `PointsPop` do (`popAt`, `POP`). For a card whose power the table should notice as it lands; put a `Burst`
 * under it for the blow. It is played by `play`, so that a table that is opened or reloaded pops nothing; a visitor who asks for less motion sees nothing pop.
 */
export function PicturePop({ play, picture, at, width, ground, rim, y = 0.3, ...timing }: PicturePopProps) {
  const group = useRef<Group>(null)
  useMoment(play, (elapsed) => {
    const g = group.current
    if (!g) return
    const { visible, scale, lift, opacity } = popAt(elapsed, timing)
    g.visible = visible
    g.scale.setScalar(scale)
    g.position.y = y + lift
    for (const layer of g.children) ((layer as Mesh).material as MeshBasicMaterial).opacity = opacity
  })
  const radius = width / 2
  // The picture whole inside the ground, whichever of its sides is the longer
  const across = (width * FILL) / Math.max(1, 1 / picture.aspect)
  return (
    <group position={[at.x, 0, at.z]} rotation-y={at.yaw ?? 0}>
      <group ref={group} visible={false}>
        <mesh rotation-x={-Math.PI / 2} renderOrder={ORDER} raycast={() => null}>
          <circleGeometry args={[radius, 64]} />
          <meshBasicMaterial color={ground} transparent opacity={0} depthWrite={false} toneMapped={false} />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position-y={0.002} renderOrder={ORDER + 1} raycast={() => null}>
          <ringGeometry args={[radius * 0.94, radius, 64]} />
          <meshBasicMaterial color={rim} transparent opacity={0} depthWrite={false} toneMapped={false} />
        </mesh>
        <mesh rotation-x={-Math.PI / 2} position-y={0.004} renderOrder={ORDER + 2} raycast={() => null}>
          <planeGeometry args={[across, across / picture.aspect]} />
          <meshBasicMaterial map={picture.texture} transparent opacity={0} depthWrite={false} toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}
