"use client"

import { CARDS, CHARACTER_KEYS, type CharacterKey } from "@love-letter/engine"
import { Hotspot, Picture } from "@pbgo/table"
import { useState } from "react"
import { CARD, VIEW_TILT } from "./layout"
import type { Medallions } from "./medallions"

/** The row of a Guard's guess: how wide a medallion is beside a card of the table, the room between two, how high the row floats above the table (in card heights), and how much bigger the one under the pointer grows */
export const GUESS_ROW = { width: 0.75, apart: 1.12, lift: 0.9, hover: 1.18 }

/** How much the medallions turn up from lying flat to face the camera, in radians: the camera's own tilt, so that each reads as a disc standing in the air over the table */
const FACING = (VIEW_TILT * Math.PI) / 180

/**
 * Where each of the ten medallions floats, in world units, in one line over the card pressed, from the Spy (0) on the left to the Princess (9) on the right. The line is centred on the card, but for a player at a side of the table, where it would leave the screen: its outer end stops at
 * the card's outer edge and the line runs toward the middle.
 */
export function guessRowPoses(card: { x: number; z: number }, cardScale: number): { x: number; z: number; width: number }[] {
  const width = GUESS_ROW.width * CARD.width * cardScale
  const step = width * GUESS_ROW.apart
  const n = CHARACTER_KEYS.length
  const half = ((n - 1) * step + width) / 2
  const side = Math.abs(card.x) > Math.abs(card.z)
  const x = side ? card.x - Math.sign(card.x) * Math.max(0, half - (CARD.width * cardScale) / 2) : card.x
  return CHARACTER_KEYS.map((_, i) => ({ x: x + (i - (n - 1) / 2) * step, z: card.z, width }))
}

type Props = {
  /** The centre of the card pressed, which the row floats over */
  card: { x: number; z: number }
  cardScale: number
  medallions: Medallions
  /** The values that can be named (`nameable` of `guess-hints.ts`): the others are greyed and take no press */
  open: ReadonlySet<CharacterKey>
  /** What a screen reader says of each: the word Guess and the character's name */
  labelOf: (type: CharacterKey) => string
  disabled: boolean
  onGuess: (type: CharacterKey) => void
}

/**
 * What a Guard names, once its player is chosen: the ten values in one line that floats over the card that was pressed, each the medallion printed on its face (`useMedallions`: the publisher's own numbers, cut out of the faces), turned up to face the camera (the owner's call,
 * 2026-12-05). A value that cannot be named is greyed and takes no press: the Guard's own always, and with the aid of the table every value whose copies are all face up on the table. Pressing one plays the Guard at once, naming that character; the one under the pointer grows a little.
 */
export function GuessRow({ card, cardScale, medallions, open, labelOf, disabled, onGuess }: Props) {
  const [over, setOver] = useState<CharacterKey | null>(null)
  const poses = guessRowPoses(card, cardScale)
  const lift = GUESS_ROW.lift * CARD.height * cardScale
  return (
    <>
      {CHARACTER_KEYS.map((type, i) => {
        const pose = poses[i]!
        const named = open.has(type)
        const texture = medallions[type]?.[named ? "color" : "grey"]
        return (
          <group key={type}>
            {texture && (
              <group position={[pose.x, lift, pose.z]} rotation-x={FACING}>
                <Picture above texture={texture} width={pose.width * (named && over === type ? GUESS_ROW.hover : 1)} opacity={disabled ? 0.5 : named ? 1 : 0.6} />
              </group>
            )}
            {named && (
              <Hotspot
                at={{ x: pose.x, z: pose.z }}
                width={pose.width}
                depth={pose.width / Math.cos(FACING)}
                hitY={lift}
                ariaLabel={`${labelOf(type)} · ${CARDS[type].value}`}
                {...(disabled ? {} : { onPress: () => onGuess(type) })}
                onTouch={(touch) => setOver((now) => (touch.hovered || touch.focused ? type : now === type ? null : now))}
              />
            )}
          </group>
        )
      })}
    </>
  )
}
