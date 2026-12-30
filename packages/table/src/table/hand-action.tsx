"use client"

import type { Texture } from "three"
import { usePlayHeld } from "@pbgo/core/lib/round-moment"
import type { CardSize } from "../card/geometry"
import { FloorButton, type FloorButtonProps } from "../floor/floor-button"
import { IconButton } from "../floor/icon-button"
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
  /** An icon in place of the words (`TABLE_ICONS`, or path data of a 24 by 24 grid): the button is then a quiet round `IconButton`, and `label` is only what a screen reader says */
  icon?: readonly string[]
  /** A picture of the game in place of the icon, in its own colours; `icon` stands for it until it is loaded */
  picture?: Texture | null
  /** A short word in place of the icon, or two or three in two lines, over the same faint disc (`IconButton`); `label` stays what a screen reader says */
  word?: string
  /** With an icon, a picture or a word: its faint disc is white rather than dark */
  pale?: boolean
  /** With an icon, a picture or a word: it breathes, for something that waits for the viewer */
  lit?: boolean
  /** With an icon or a picture: how many round buttons stand between this one and the hand, for buttons side by side */
  beside?: number
}

/**
 * A button held on the screen just right of the viewer's hand (`ScreenHand`), for an action that has no object and is the viewer's own (pass, stay, keep): it is not on the table, it is in the hand's frame, so it follows the hand and the camera and the board keeps the
 * table for what lies on it. It is a `FloorButton` stood up to face the camera, with everything a floor button has: the tone of the game's theme, the lift under the pointer, the keyboard stand-in. Several stack upward with `index`. Drawn inside the children of a
 * `ScreenHand`. Like everything a player acts with, it is not there while nobody may play (`usePlayHeld`: the table opens, puts a round away or deals the next one).
 */
export function HandAction({ view, count, card, hand = SCREEN_HAND_SETTINGS, index = 0, settings = HAND_ACTION_SETTINGS, icon, picture, word, pale, lit, beside = 0, ...button }: HandActionProps) {
  const held = usePlayHeld()
  if (held) return null
  const place = handActionPlace(index, count, view, card, hand, settings)
  if (icon) {
    // A round button as tall as a little more than a button with words, standing where that one starts, beside the last card
    const size = place.depth * 1.5
    return (
      <group position={[place.x - place.width / 2 + size / 2 + beside * size * (1 + settings.apart), place.y + (size - place.depth) / 2, place.z]} rotation-x={Math.PI / 2}>
        <IconButton at={{ x: 0, z: 0 }} size={size} icon={icon} picture={picture} word={word} pale={pale} ariaLabel={button.ariaLabel ?? button.label} onPress={button.onPress} disabled={button.disabled} tone={button.tone} lit={lit} />
      </group>
    )
  }
  // A floor button lies in its own x-z plane, facing up: a quarter turn about x stands it up to face the camera, its foot toward the bottom of the screen
  return (
    <group position={[place.x, place.y, place.z]} rotation-x={Math.PI / 2}>
      <FloorButton {...button} at={{ x: 0, z: 0 }} width={place.width} depth={place.depth} labelHeight={place.label} rim={place.depth * 0.08} />
    </group>
  )
}
