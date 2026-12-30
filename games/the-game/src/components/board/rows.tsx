"use client"

import { LightBand } from "@pbgo/table"
import { pileBox, pileX } from "./layout"

/** The light of a row a card can be laid on: one line the whole length of it, at its fullest in the middle, that fades out past both of its ends, as the lanes of Courtisans */
const LINE = { width: 1.02, reach: 1.85, fade: 1.3, color: "#ffe8a3", edge: "#ffffff", strength: 0.8, lift: 1.5, y: 0.014 }

/** The line of light of a row. `lift` while the pointer, the keyboard focus or a card that is dragged is over it */
export function RowLight({ pile, lift }: { pile: number; lift: boolean }) {
  const { minX, maxX, minZ, maxZ } = pileBox(pile)
  const line = { width: (maxX - minX) * LINE.width, length: ((maxZ - minZ) / 2) * LINE.reach, y: LINE.y, fade: LINE.fade, color: LINE.color, edge: LINE.edge, strength: LINE.strength * (lift ? LINE.lift : 1) }
  const middle = { x: pileX(pile), z: (minZ + maxZ) / 2 }
  // Two bands that start from the middle, one toward each end: no seam, since both are at their fullest there
  return (
    <>
      <LightBand {...line} frame={middle} />
      <LightBand {...line} frame={{ ...middle, yaw: Math.PI }} />
    </>
  )
}
