"use client"

import { CARDS, CHARACTER_KEYS, type CharacterKey, GUESSES } from "@love-letter/engine"
import { Hotspot, Picture } from "@pbgo/table"
import { useState } from "react"
import { CARD, VIEW_TILT } from "./layout"
import type { Medallions } from "./medallions"

/**
 * The ring of a Guard's guess: how wide a medallion is beside a card of the table, the room between two along the ring, the least room between the ring and the middle of the card it rings (in card heights), how high it floats above the table, and how much bigger the one under the pointer grows
 */
export const GUESS_RING = { width: 0.75, apart: 1.15, clear: 0.62, lift: 0.9, hover: 1.18 }

/** How much the medallions turn up from lying flat to face the camera, in radians: the camera's own tilt, so that each reads as a disc standing in the air over the table */
const FACING = (VIEW_TILT * Math.PI) / 180

/** Where each of the ten medallions floats, in world units round the centre of the card pressed: on a ring, the Spy (0) at the top and the values going round clockwise as on a clock face, to the Princess (9) */
export function guessRingPoses(card: { x: number; z: number }, cardScale: number): { x: number; z: number; width: number }[] {
  const width = GUESS_RING.width * CARD.width * cardScale
  const n = CHARACTER_KEYS.length
  const radius = Math.max((n * width * GUESS_RING.apart) / (2 * Math.PI), GUESS_RING.clear * CARD.height * cardScale)
  return CHARACTER_KEYS.map((_, i) => {
    const angle = (i / n) * Math.PI * 2
    // the ring is seen from the camera, which flattens the table by the cosine of its tilt: it is drawn that much deeper, so that it reads round on the screen
    return { x: card.x + radius * Math.sin(angle), z: card.z - (radius * Math.cos(angle)) / Math.cos(FACING), width }
  })
}

type Props = {
  /** The centre of the card pressed, which the ring floats round */
  card: { x: number; z: number }
  cardScale: number
  medallions: Medallions
  /** What a screen reader says of each: the word Guess and the character's name */
  labelOf: (type: CharacterKey) => string
  disabled: boolean
  onGuess: (type: CharacterKey) => void
}

/**
 * What a Guard names, once its player is chosen: the ten values in a ring that floats over the card that was pressed, each the medallion printed on its face (`useMedallions`: the publisher's own numbers, cut out of the faces), turned up to face the camera (the owner's call, 2026-12-05).
 * The Guard's own (1) is greyed and takes no press, since a Guard cannot name a Guard. Pressing one plays the Guard at once, naming that character; the one under the pointer grows a little.
 */
export function GuessRing({ card, cardScale, medallions, labelOf, disabled, onGuess }: Props) {
  const [over, setOver] = useState<CharacterKey | null>(null)
  const poses = guessRingPoses(card, cardScale)
  const lift = GUESS_RING.lift * CARD.height * cardScale
  return (
    <>
      {CHARACTER_KEYS.map((type, i) => {
        const pose = poses[i]!
        const texture = medallions[type]
        const named = GUESSES.includes(type)
        return (
          <group key={type}>
            {texture && (
              <group position={[pose.x, lift, pose.z]} rotation-x={FACING}>
                <Picture texture={texture} width={pose.width * (over === type ? GUESS_RING.hover : 1)} opacity={disabled || !named ? 0.5 : 1} />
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
