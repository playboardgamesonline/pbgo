"use client"

import { type Signal, SIGNALS } from "@the-game/engine"
import { LightBand, paintFace, Picture, Stamp, TableText, useLettering } from "@pbgo/table"
import type { Texture } from "three"
import { markSpot, MIDDLE, pileBox, pileX } from "./layout"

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

/** The label something asked of a row is written on: white, with a dot in the colour of each player who asks it. The one that is only offered is clear, with no dot */
const labelFace = (colors: readonly string[], offered: boolean): Texture =>
  paintFace(
    `the-game:asked:${offered}:${colors.join()}`,
    { width: MIDDLE.marks.width, height: MIDDLE.marks.depth },
    (g, w, h) => {
      g.fillStyle = offered ? "rgba(255,255,255,0.2)" : "#f6f1e6"
      g.beginPath()
      g.roundRect(0, 0, w, h, h / 2)
      g.fill()
      colors.forEach((color, i) => {
        g.fillStyle = color
        g.strokeStyle = "#1a0d08"
        g.lineWidth = h * 0.05
        g.beginPath()
        g.arc(h * (0.44 + i * 0.3), h / 2, h * 0.24, 0, Math.PI * 2)
        g.fill()
        g.stroke()
      })
    },
    360,
  )

/** How far what is written at the foot of a row is stood up toward the eye, in radians: letters that lie flat are squashed */
const STAND = 0.5

export type Asked = { signal: Signal; colors: string[] }

/**
 * What the players ask of a row, written at its foot in plain words with the colours of who asks: "Not here", "Small step". While somebody else plays, the first of the two is offered, clear, on a row nobody asks it of: a press on the row asks it.
 */
export function RowAsks({ pile, asked, offered, lit, words }: { pile: number; asked: readonly Asked[]; offered: boolean; lit: boolean; words: Record<Signal, string> }) {
  const lettering = useLettering()
  const { width, depth } = MIDDLE.marks
  const lines = [...asked, ...(offered && !asked.some(({ signal }) => signal === SIGNALS[0]) ? [{ signal: SIGNALS[0], colors: [] }] : [])]
  return lines.map(({ signal, colors }, i) => {
    const { x, z } = markSpot(pile, i)
    const only = colors.length === 0
    const dots = only ? 0 : depth * (0.68 + (colors.length - 1) * 0.3)
    const text = words[signal]
    // The letters take what the dots leave of the label, on one line
    const height = Math.min(0.25, ((width - dots - 0.16) / Math.max(1, text.length)) * 2.3)
    return (
      <group key={`${signal}-${only}`} position={[x, 0.12, z]} rotation-x={STAND}>
        <Stamp entering={!only}>
          <Picture texture={labelFace(colors, only)} width={width} order={20 + i} opacity={only ? (lit ? 1 : 0.75) : 1} />
          <TableText text={text} style={{ color: only ? "#ffffff" : "#1a0d08", weight: lettering.weight }} height={height} position={[dots / 2, 0.01, 0]} font={lettering.display} opacity={only && !lit ? 0.8 : 1} layer={24 + i} />
        </Stamp>
      </group>
    )
  })
}
