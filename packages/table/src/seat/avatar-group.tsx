"use client"

import { useGame } from "@pbgo/core/components/game/context"
import { useSeatTheme } from "@pbgo/core/components/game/seat-label"
import { usePrefersReducedMotion } from "@pbgo/core/lib/use-motion"
import { Billboard } from "@react-three/drei"
import { useFrame } from "@react-three/fiber"
import { useRef } from "react"
import type { Group } from "three"
import { groupPlaces, hoverOffset } from "./avatar-group-layout"
import { SeatAvatarMesh } from "./seat-avatar-mesh"

/** The first layer the avatars are drawn on: over the cards and the lettering of the table */
const LAYER = 30

export type AvatarGroupProps = {
  /** The players, in the order they are drawn: the first is the one on the left, under the next */
  players: readonly string[]
  /** The point the group floats over, and how high above the table it hangs */
  at: { x: number; y: number; z: number }
  /** The diameter of an avatar, in world units */
  size: number
  /** The most room the group takes, in world units: past it the avatars overlap more */
  room?: number
}

/** An avatar that comes in: it grows into place */
function Floating({ id, x, size, layer }: { id: string; x: number; size: number; layer: number }) {
  const { nickname, color, avatarUrl } = useGame()
  const theme = useSeatTheme()
  const reduced = usePrefersReducedMotion()
  const root = useRef<Group>(null)
  const grown = useRef(0)
  useFrame((_, dt) => {
    const group = root.current
    if (!group) return
    grown.current = reduced ? 1 : grown.current + (1 - grown.current) * Math.min(1, dt * 11)
    group.scale.setScalar(Math.max(0.001, grown.current))
    group.position.x = reduced ? x : group.position.x + (x - group.position.x) * Math.min(1, dt * 11)
  })
  return (
    <group ref={root} scale={0.001} position-z={layer * 0.004}>
      <group rotation-x={Math.PI / 2}>
        <SeatAvatarMesh nickname={nickname(id)} color={color(id)} imageUrl={avatarUrl(id)} theme={theme} position={[0, 0, 0]} size={size} layer={LAYER + layer} />
      </group>
    </group>
  )
}

/**
 * The avatars of the players who say something of a thing on the table (they would like to play on this pile, they vote for this card), floating over it and facing the camera: one alone, or several that overlap in a row. They rise and sink a little, so that they are
 * read as over the thing and not as part of it, and stay still for a visitor who asks for less motion. They take no pointer: what lies under is pressed through them. It says nothing to a screen reader: the thing under it has a name that does.
 */
export function AvatarGroup({ players, at, size, room }: AvatarGroupProps) {
  const reduced = usePrefersReducedMotion()
  const hang = useRef<Group>(null)
  useFrame(({ clock }) => {
    if (hang.current) hang.current.position.y = hoverOffset(clock.elapsedTime, size, reduced)
  })
  const places = groupPlaces(players.length, size, room)
  return (
    <group position={[at.x, at.y, at.z]}>
      <Billboard>
        <group ref={hang}>
          {players.map((id, i) => (
            <Floating key={id} id={id} x={places[i]!} size={size} layer={i} />
          ))}
        </group>
      </Billboard>
    </group>
  )
}
