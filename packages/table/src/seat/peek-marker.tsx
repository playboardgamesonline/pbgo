"use client"

import { useGame } from "@pbgo/core/components/game/context"
import { useSeatTheme } from "@pbgo/core/components/game/seat-label"
import { useMemo } from "react"
import { CanvasTexture, SRGBColorSpace } from "three"
import { Picture } from "../floor/picture"
import { SeatAvatarMesh } from "./seat-avatar-mesh"

/** How a peek marker is drawn: the eye's badge as a share of the avatar's size, and how far its centre lies from the avatar's, right and down, as a share of the avatar's size */
export const PEEK_MARKER = { badge: 0.55, badgeX: 0.42, badgeZ: 0.3 }

/** The eye of a peek marker: a round badge in `fill`, with an open eye drawn in `ink` */
export function paintPeekEye({ fill, ink }: { fill: string; ink: string }): HTMLCanvasElement {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 128
  const g = canvas.getContext("2d")!
  g.fillStyle = fill
  g.beginPath()
  g.arc(64, 64, 60, 0, Math.PI * 2)
  g.fill()
  g.strokeStyle = ink
  g.fillStyle = ink
  g.lineWidth = 8
  g.lineJoin = "round"
  // the lids: two arcs that meet at the corners of the eye
  g.beginPath()
  g.moveTo(24, 64)
  g.quadraticCurveTo(64, 26, 104, 64)
  g.quadraticCurveTo(64, 102, 24, 64)
  g.closePath()
  g.stroke()
  // the iris
  g.beginPath()
  g.arc(64, 64, 14, 0, Math.PI * 2)
  g.fill()
  return canvas
}

/**
 * That a player looked at a card the viewer is not shown (a Priest's look, seen by the others): the avatar of the player who looked, with an eye in a badge at its lower right, lying in the x-z plane round its origin like a `Picture`. The board stands it where the card
 * looked at is, in the card's plane, as it stands any picture over a card; nothing of the card itself is shown (the owner's call, 2026-12-13: no back of a card for a look one was not part of).
 */
export function PeekMarker({ by, size, fill, ink, above = false }: { by: string; size: number; fill: string; ink: string; above?: boolean }) {
  const { nickname, color, avatarUrl } = useGame()
  const theme = useSeatTheme()
  const eye = useMemo(() => {
    const texture = new CanvasTexture(paintPeekEye({ fill, ink }))
    texture.colorSpace = SRGBColorSpace
    return texture
  }, [fill, ink])
  const S = PEEK_MARKER
  return (
    <group>
      <SeatAvatarMesh nickname={nickname(by)} color={color(by)} imageUrl={avatarUrl(by)} theme={theme} position={[0, 0, 0]} size={size} layer={above ? 20 : 0} />
      <Picture texture={eye} width={size * S.badge} at={{ x: size * S.badgeX, z: size * S.badgeZ }} lift={0.01} above={above} />
    </group>
  )
}
