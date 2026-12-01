"use client"

import type { CardSize } from "../card/geometry"
import { FloorButton, type FloorButtonProps } from "../floor/floor-button"
import { HAND_ACTION_SETTINGS, type HandActionSettings, handActionPlace } from "./hand-action-layout"
import type { ScreenHandView } from "./screen-hand"
import { SCREEN_HAND_SETTINGS, type ScreenHandSettings } from "./screen-hand-layout"

export type HandActionProps = Omit<FloorButtonProps, "at" | "width" | "depth" | "labelHeight"> & {
  /** The view of the hand on the screen it stands beside: what `ScreenHand` gives its children */
  view: ScreenHandView
  /** How many cards the hand holds now, and their size and settings, as the hand's own `screenHandLayout` is given them */
  count: number
  card: CardSize
  hand?: ScreenHandSettings
  /** Which button it is, from the lowest (0), when there are several */
  index?: number
  settings?: HandActionSettings
}

/**
 * A button held on the screen just right of the viewer's hand (`ScreenHand`), for an action that has no object and is the viewer's own (pass, stay, keep): it is not on the table, it is in the hand's frame, so it follows the hand and the camera and the board keeps the
 * table for what lies on it. It is a `FloorButton` stood up to face the camera, with everything a floor button has: the tone of the game's theme, the lift under the pointer, the keyboard stand-in. Several stack upward with `index`. Drawn inside the children of a
 * `ScreenHand`.
 */
export function HandAction({ view, count, card, hand = SCREEN_HAND_SETTINGS, index = 0, settings = HAND_ACTION_SETTINGS, ...button }: HandActionProps) {
  const place = handActionPlace(index, count, view, card, hand, settings)
  // A floor button lies in its own x-z plane, facing up: a quarter turn about x stands it up to face the camera, its foot toward the bottom of the screen
  return (
    <group position={[place.x, place.y, place.z]} rotation-x={Math.PI / 2}>
      <FloorButton {...button} at={{ x: 0, z: 0 }} width={place.width} depth={place.depth} labelHeight={place.label} rim={place.depth * 0.08} />
    </group>
  )
}
