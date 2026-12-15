"use client"

import { useMemo } from "react"
import { type CameraSettings, onTable, pile, row, Zone, type ZoneCard } from "@pbgo/table"
import { back, CARD_SIZE, face } from "./art"
import { Stage, TableLabel } from "./parts"

// The sweep: the cards of a round lie in the middle; when the round is over they leave the table for good (no card comes back with their id), and the table sends them to the discard on the right, together, one a hair after the
// other, where without it they would vanish where they lay. The next round deals new cards from the draw pile on the left.

const CAMERA: CameraSettings = { tilt: 46, yaw: 0, distance: 17, fov: 34, targetX: 0, targetZ: 0.6 }
const DISCARD = { x: 5.6, z: -1.2 }
const DECK = { x: -5.6, z: -1.2 }

export function SweepScene({ round, cards }: { round: number; cards: readonly number[] }) {
  const cardBack = back()
  const sweepTo = useMemo(() => onTable(DISCARD.x, DISCARD.z, { face: "down", y: 0.06 }), [])
  // Each round has cards of its own: their ids are new, so the cards of the round before leave the table for good
  const middle: ZoneCard[] = cards.map((card, i) => ({ key: `${round}-${i}`, id: `${round}-${i}`, front: face(card), back: cardBack }))
  const deck: ZoneCard[] = Array.from({ length: 6 }, (_, i) => ({ key: `deck-${i}`, front: cardBack, back: cardBack }))
  const discard: ZoneCard[] = Array.from({ length: Math.min(round, 6) }, (_, i) => ({ key: `discard-${i}`, front: cardBack, back: cardBack }))
  return (
    <Stage id="scene-sweep" camera={CAMERA} playIntro={false} sweepTo={sweepTo}>
      <TableLabel text="draw pile" x={DECK.x} z={DECK.z + 2.2} />
      <TableLabel text="discard" x={DISCARD.x} z={DISCARD.z + 2.2} />
      <Zone frame={DECK} layout={pile(deck.length, { face: "down" })} size={CARD_SIZE} cards={deck} />
      <Zone frame={DISCARD} layout={pile(discard.length, { face: "down" })} size={CARD_SIZE} cards={discard} />
      <Zone layout={row(middle.length, { gap: 1.7, rise: 0.012, z: 1.6 })} size={CARD_SIZE} cards={middle} />
    </Stage>
  )
}
