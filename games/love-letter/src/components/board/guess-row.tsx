"use client"

import { CARDS, CHARACTER_KEYS, type CharacterKey, GUESSES } from "@love-letter/engine"
import { Hotspot, Picture } from "@pbgo/table"
import { useState } from "react"
import { CARD } from "./layout"
import type { Medallions } from "./medallions"

/** The row of a Guard's guess: how wide a medallion lies beside a card of the table, the room between two, how many stand on the first line, how high they lie, and how much bigger the one under the pointer grows */
export const GUESS_ROW = { width: 0.8, apart: 1.12, first: 5, gap: 0.5, lift: 0.06, hover: 1.15, hitY: 0.45 }

/**
 * Where the row lies beside the cards of the player picked, in world units: under the cards of a player at a side of the table (toward the viewer, pushed toward the middle so that it stays on the screen), at the right of the cards of a player across the table. `card` is
 * the centre of the player's cards on the table.
 */
export function guessRowCentre(card: { x: number; z: number }, cardScale: number): { x: number; z: number } {
  const width = GUESS_ROW.width * CARD.width * cardScale
  const step = width * GUESS_ROW.apart
  const halfRow = ((GUESS_ROW.first - 1) * step + width) / 2
  const gap = GUESS_ROW.gap * CARD.width * cardScale
  if (Math.abs(card.x) > Math.abs(card.z)) {
    const inward = -Math.sign(card.x)
    return { x: card.x + inward * Math.max(0, halfRow - (CARD.width * cardScale) / 2), z: card.z + (CARD.height * cardScale) / 2 + gap + step }
  }
  return { x: card.x + (CARD.width * cardScale) / 2 + gap + halfRow, z: card.z }
}

/** Where each of the ten medallions lies, in world units round a point of the table, facing the viewer: five on a first line, five on a second, from the Spy (0) to the Princess (9) */
export function guessRowPoses(centre: { x: number; z: number }, cardScale: number): { x: number; z: number; width: number }[] {
  const width = GUESS_ROW.width * CARD.width * cardScale
  const step = width * GUESS_ROW.apart
  return CHARACTER_KEYS.map((_, i) => {
    const line = i < GUESS_ROW.first ? 0 : 1
    const inLine = line === 0 ? i : i - GUESS_ROW.first
    const count = line === 0 ? GUESS_ROW.first : CHARACTER_KEYS.length - GUESS_ROW.first
    return { x: centre.x + (inLine - (count - 1) / 2) * step, z: centre.z + (line - 0.5) * step, width }
  })
}

type Props = {
  /** The centre of the cards of the player the Guard picked, which the row lies beside (`guessRowCentre`) */
  card: { x: number; z: number }
  cardScale: number
  medallions: Medallions
  /** What a screen reader says of each: the word Guess and the character's name */
  labelOf: (type: CharacterKey) => string
  disabled: boolean
  onGuess: (type: CharacterKey) => void
}

/**
 * What a Guard names, once its player is chosen: the ten values, the Guard's own (1) greyed and not pressable, since a Guard cannot name a Guard (the owner's call, 2026-12-05), each the medallion printed on its face (`useMedallions`: the publisher's own numbers, cut out of the faces), lying on the table beside the cards of the player picked (the
 * owner's call, 2026-12-05). Pressing one plays the Guard at once, naming that character; the one under the pointer grows a little.
 */
export function GuessRow({ card, cardScale, medallions, labelOf, disabled, onGuess }: Props) {
  const [over, setOver] = useState<CharacterKey | null>(null)
  const poses = guessRowPoses(guessRowCentre(card, cardScale), cardScale)
  return (
    <>
      {CHARACTER_KEYS.map((type, i) => {
        const pose = poses[i]!
        const texture = medallions[type]
        const named = GUESSES.includes(type)
        return (
          <group key={type}>
            {texture && <Picture texture={texture} width={pose.width * (over === type ? GUESS_ROW.hover : 1)} at={{ x: pose.x, z: pose.z }} lift={GUESS_ROW.lift} opacity={disabled || !named ? 0.5 : 1} />}
            {named && <Hotspot
              at={{ x: pose.x, z: pose.z }}
              width={pose.width}
              depth={pose.width}
              hitY={GUESS_ROW.hitY}
              ariaLabel={`${labelOf(type)} · ${CARDS[type].value}`}
              {...(disabled ? {} : { onPress: () => onGuess(type) })}
              onTouch={(touch) => setOver((now) => (touch.hovered || touch.focused ? type : now === type ? null : now))}
            />}
          </group>
        )
      })}
    </>
  )
}
