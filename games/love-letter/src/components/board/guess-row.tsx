"use client"

import { CARDS, CHARACTER_KEYS, type CharacterKey } from "@love-letter/engine"
import { HOTSPOT_HIT_Y, Hotspot, Picture, pointInFrame, type Spot } from "@pbgo/table"
import { useState } from "react"
import { CARD } from "./layout"
import type { Medallions } from "./medallions"

/** The row of a Guard's guess: how wide a medallion is beside a card of the table, the room between two, how far in front of the cards the row lies (in medallion widths, from the middle of the cards, which stand, to the row's middle), how high it floats above the table (in card heights), and how much bigger the one under the pointer grows */
export const GUESS_ROW = { width: 0.75, apart: 1.12, front: 0.6, lift: 0.25, hover: 1.18 }

/**
 * How high the row floats, in world units: `GUESS_ROW.lift` card heights, and never below the plane of the areas that choose a player (`HOTSPOT_HIT_Y`), plus a hair. The row lies over the area of the player it names, whose area stays to change one's mind, and the plane that is
 * nearer the camera takes the press: a row below it would hand the press of its middle medallions to that player's area, which picks the player again (or lets go of them) instead of naming the value. The medallions are drawn where they are pressed, so that both agree
 */
export const guessRowLift = (cardScale: number): number => Math.max(GUESS_ROW.lift * CARD.height * cardScale, HOTSPOT_HIT_Y + 0.02)

/**
 * Where each of the ten medallions lies, in world units, and how it is turned: in one line in front of the card pressed, toward the middle of the table, laid in the frame of the player's seat as their card is (the owner's call, 2026-12-05), from the Spy (0) on that player's right to the
 * Princess (9) on their left, each turned to face the middle of the table (the owner's call, 2026-12-05): over a player at the viewer's left it runs from the bottom of the screen to the top. `card` is the centre of the player's cards in the frame of their seat.
 */
export function guessRowPoses(seat: Spot, card: { x: number; z: number }, cardScale: number): { x: number; z: number; yaw: number; width: number }[] {
  const width = GUESS_ROW.width * CARD.width * cardScale
  const step = width * GUESS_ROW.apart
  const n = CHARACTER_KEYS.length
  // the middle of the table is toward -z in the frame of a seat
  const z = card.z - GUESS_ROW.front * width
  return CHARACTER_KEYS.map((_, i) => ({ ...pointInFrame(seat, { x: card.x - (i - (n - 1) / 2) * step, z }), yaw: (seat.yaw ?? 0) + Math.PI, width }))
}

type Props = {
  /** The seat of the player picked, whose frame the row is laid in */
  seat: Spot
  /** The centre of their cards, in the frame of their seat */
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
 * What a Guard names, once its player is chosen: the ten values in one line in front of the card that was pressed, laid in the frame of that player's seat, each the medallion printed on its face (`useMedallions`: the publisher's own numbers, cut out of the faces), (the owner's call,
 * 2026-12-05). A value that cannot be named is greyed and takes no press: the Guard's own always, and with the aid of the table every value whose copies are all face up on the table. Pressing one plays the Guard at once, naming that character; the one under the pointer grows a little.
 */
export function GuessRow({ seat, card, cardScale, medallions, open, labelOf, disabled, onGuess }: Props) {
  const [over, setOver] = useState<CharacterKey | null>(null)
  const poses = guessRowPoses(seat, card, cardScale)
  const lift = guessRowLift(cardScale)
  return (
    <>
      {CHARACTER_KEYS.map((type, i) => {
        const pose = poses[i]!
        const named = open.has(type)
        const texture = medallions[type]?.[named ? "color" : "grey"]
        return (
          <group key={type}>
            {texture && (
              <group position={[pose.x, lift, pose.z]} rotation-y={pose.yaw}>
                <Picture above texture={texture} width={pose.width * (named && over === type ? GUESS_ROW.hover : 1)} opacity={disabled ? 0.5 : named ? 1 : 0.6} />
              </group>
            )}
            {named && (
              <Hotspot
                at={{ x: pose.x, z: pose.z }}
                width={pose.width}
                depth={pose.width}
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
