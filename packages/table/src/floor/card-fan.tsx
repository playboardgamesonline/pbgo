"use client"

import { useEffect, useMemo } from "react"
import { CanvasTexture, SRGBColorSpace } from "three"
import { TABLE_ITSELF } from "../table/share-photo"

export type CardFanProps = {
  /** The colours of the cards, from the one at the left */
  colors: readonly string[]
  /** Where the cards of the fan are held, on the table */
  at?: { x?: number; z?: number }
  /** The size of a card, in world units, measured from the point it turns on */
  length: number
  width: number
  /** How far the fan opens, in degrees (default 180) */
  open?: number
  /** How strong the fan is on the cloth, 0 to 1: low, so that the cards that are played stay the brightest */
  opacity?: number
}

const PIXELS = 2048

/** A great fan of plain cards that lies flat on the cloth, under everything, as the fan of a game's logo. It takes no press */
export function CardFan({ colors, at, length, width, open = 180, opacity = 0.2 }: CardFanProps) {
  const key = colors.join()
  const map = useMemo(() => {
    const canvas = document.createElement("canvas")
    canvas.width = canvas.height = PIXELS
    const g = canvas.getContext("2d")!
    const k = PIXELS / 2 / (length * 1.05)
    g.translate(PIXELS / 2, PIXELS / 2)
    const list = key.split(",")
    list.forEach((color, i) => {
      g.save()
      g.rotate(((list.length > 1 ? i / (list.length - 1) - 0.5 : 0) * open * Math.PI) / 180)
      g.beginPath()
      g.roundRect((-width / 2) * k, -length * k, width * k, length * k, width * 0.14 * k)
      g.fillStyle = color
      g.fill()
      g.restore()
    })
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    texture.anisotropy = 8
    return texture
  }, [key, length, width, open])
  useEffect(() => () => map.dispose(), [map])
  const side = length * 2.1
  return (
    <mesh position={[at?.x ?? 0, 0.0025, at?.z ?? 0]} rotation-x={-Math.PI / 2} renderOrder={-1} raycast={() => null} userData={TABLE_ITSELF}>
      <planeGeometry args={[side, side]} />
      <meshBasicMaterial map={map} transparent opacity={opacity} depthWrite={false} toneMapped={false} polygonOffset polygonOffsetFactor={3} polygonOffsetUnits={3} />
    </mesh>
  )
}
