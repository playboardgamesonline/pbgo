"use client"

import { useMemo } from "react"
import { CircleGeometry, RingGeometry } from "three"

/** The look of a slot, the same in every game: how dark the hollow is, how light its rim, how wide the rim is and how much wider than its piece the slot is, as shares of the piece's diameter */
export const PIECE_SLOT = { fill: 0.28, rim: 0.14, rimWidth: 0.05, margin: 0.12 }

export type PieceSlotProps = {
  /** Where the middle of the slot lies on the table */
  at: { x: number; z: number }
  /** The diameter of the piece that goes in it: the slot is a little wider (`PIECE_SLOT.margin`) */
  size: number
}

/**
 * The place a round piece goes in, drawn on the table whether the piece is there or not: a darker hollow with a faint rim, flat on the felt, so that a row of tokens shows how many are missing (Hanabi's eight blue tokens). It casts nothing and takes no
 * press: a piece lies on it as on the table
 */
export function PieceSlot({ at, size }: PieceSlotProps) {
  const radius = (size * (1 + PIECE_SLOT.margin)) / 2
  const hollow = useMemo(() => new CircleGeometry(radius, 48), [radius])
  const rim = useMemo(() => new RingGeometry(radius * (1 - PIECE_SLOT.rimWidth * 2), radius, 48), [radius])
  return (
    <group position={[at.x, 0.003, at.z]} rotation={[-Math.PI / 2, 0, 0]}>
      <mesh geometry={hollow} renderOrder={1} raycast={() => null}>
        <meshBasicMaterial color="#000000" transparent opacity={PIECE_SLOT.fill} depthWrite={false} />
      </mesh>
      <mesh geometry={rim} position={[0, 0, 0.001]} renderOrder={2} raycast={() => null}>
        <meshBasicMaterial color="#ffffff" transparent opacity={PIECE_SLOT.rim} depthWrite={false} />
      </mesh>
    </group>
  )
}
