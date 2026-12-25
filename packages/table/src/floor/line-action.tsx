"use client"

import { usePlayHeld } from "@pbgo/core/lib/round-moment"
import type { TableBox } from "../box"
import type { Spot } from "../layout"
import { IconButton, type IconButtonProps } from "./icon-button"
import { lineActionPlace } from "./line-action-layout"

/** The press goes a little past the disc, up to the last card, since the button is as small as the cards are at a full table on a phone */
const REACH = 1.5

export type LineActionProps = Omit<IconButtonProps, "at" | "size" | "reach"> & {
  /** The frame of the player's seat, the one their cards lie in */
  frame: Spot
  /** The box of their cards as they lie, in that frame */
  box: TableBox
}

/**
 * A round button that lies on the table just right of the viewer's own cards, for what they decide about those cards and that has no object to press (Stay in Flip 7): the hand that says stop is beside what it keeps. It is an `IconButton`, with its quiet disc, its
 * keyboard stand-in and its dim state; a layout keeps its room free at the end of the line with `lineActionRoom`. Like everything a player acts with, it is not there while nobody may play (`usePlayHeld`).
 */
export function LineAction({ frame, box, ...button }: LineActionProps) {
  if (usePlayHeld()) return null
  const { x, z, size } = lineActionPlace(box)
  return (
    <group position={[frame.x, 0, frame.z]} rotation-y={frame.yaw ?? 0}>
      <IconButton {...button} at={{ x, z }} size={size} reach={REACH} />
    </group>
  )
}
