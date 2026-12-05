"use client"

import { CHARACTER_KEYS, type CharacterKey } from "@love-letter/engine"
import { useEffect, useState } from "react"
import { CanvasTexture, SRGBColorSpace } from "three"

/**
 * The value medallion printed at the top left of each face (the burgundy disc in its gold ring, the Spy's 0 a pointed oval), cut out of the face's own picture: the square round it in pixels of the 760 by 1060 file (see "Pictures" in the game's CLAUDE.md), which the
 * image CDN of the game's Sanity project crops and serves as a PNG, and the board cuts round. Nothing is redrawn: the numbers are the publisher's (the owner's call, 2026-12-05).
 */
export const MEDALLION = { x: 34, y: 43, size: 208, pixels: 256 }

/** The address of the medallion of a face: the face's picture cropped to the square of the medallion, as a PNG */
export function medallionUrl(face: string): string {
  const { x, y, size, pixels } = MEDALLION
  return `${face}${face.includes("?") ? "&" : "?"}rect=${x},${y},${size},${size}&w=${pixels}&h=${pixels}&fm=png`
}

/** The medallion cut round: the square drawn in a circle on a transparent canvas, in greys and darker for a value that cannot be named (a Guard's row shows those greyed: the owner's call, 2026-12-05) */
function roundCut(image: HTMLImageElement, grey: boolean): HTMLCanvasElement {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = MEDALLION.pixels
  const g = canvas.getContext("2d")!
  const r = MEDALLION.pixels / 2
  g.beginPath()
  g.arc(r, r, r - 1, 0, Math.PI * 2)
  g.clip()
  if (grey) g.filter = "grayscale(1) brightness(0.6)"
  g.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas
}

/** The medallion of each value, as printed and in greys */
export type Medallion = { color: CanvasTexture; grey: CanvasTexture }
export type Medallions = Partial<Record<CharacterKey, Medallion>>

/** The medallions of the ten characters, from their faces in the catalog, as they load; a face Sanity lacks has none */
export function useMedallions(faces: Record<CharacterKey, string | null>): Medallions {
  const [medallions, setMedallions] = useState<Medallions>({})
  const key = CHARACTER_KEYS.map((type) => faces[type] ?? "").join("|")
  useEffect(() => {
    let alive = true
    const made: CanvasTexture[] = []
    for (const type of CHARACTER_KEYS) {
      const face = faces[type]
      if (!face) continue
      const image = new Image()
      image.crossOrigin = "anonymous"
      image.onload = () => {
        if (!alive) return
        const [color, grey] = [false, true].map((greyed) => {
          const texture = new CanvasTexture(roundCut(image, greyed))
          texture.colorSpace = SRGBColorSpace
          made.push(texture)
          return texture
        }) as [CanvasTexture, CanvasTexture]
        setMedallions((now) => ({ ...now, [type]: { color, grey } }))
      }
      image.src = medallionUrl(face)
    }
    return () => {
      alive = false
      for (const texture of made) texture.dispose()
    }
    // the faces are read through their addresses: a new catalog with the same pictures loads nothing again
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` is the addresses of `faces`, which is a new object on every catalog
  }, [key])
  return medallions
}
