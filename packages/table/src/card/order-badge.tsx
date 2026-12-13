"use client"

import { useEffect, useMemo } from "react"
import { CanvasTexture, SRGBColorSpace } from "three"
import { useLettering } from "../lettering"
import type { CardSize } from "./geometry"

/** How the badge of a card's place in an order is drawn: its diameter as a share of the card's width, and the gap between the top edge of the card and the badge, as a share of the card's height */
export const ORDER_BADGE = { size: 0.26, gap: 0.05 }

/** A white disc with the number cut out of it, so that what lies behind shows through the figure */
export function paintOrderBadge(n: number, font: string): HTMLCanvasElement {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 128
  const g = canvas.getContext("2d")!
  g.fillStyle = "#ffffff"
  g.beginPath()
  g.arc(64, 64, 62, 0, Math.PI * 2)
  g.fill()
  g.globalCompositeOperation = "destination-out"
  g.font = `700 84px ${font}`
  g.textAlign = "center"
  g.textBaseline = "middle"
  g.fillText(String(n), 64, 70)
  return canvas
}

/**
 * The place of a card in an order the player is making (the first card pressed, the second…), as a small white disc with the number cut out of it, standing just above the top edge of the card, in the plane of its face (the owner's call, 2026-12-13: Love Letter's
 * Chancellor, whose cards go under the deck in the order they are pressed). A child of a `Card` (`children`), so that it moves with the card; it takes no pointer.
 */
export function OrderBadge({ n, size }: { n: number; size: CardSize }) {
  const { display } = useLettering()
  const texture = useMemo(() => {
    const t = new CanvasTexture(paintOrderBadge(n, display))
    t.colorSpace = SRGBColorSpace
    return t
  }, [n, display])
  useEffect(() => () => texture.dispose(), [texture])
  const d = size.width * ORDER_BADGE.size
  return (
    <mesh position={[0, size.height / 2 + size.height * ORDER_BADGE.gap + d / 2, 0]} raycast={() => null}>
      <planeGeometry args={[d, d]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  )
}
