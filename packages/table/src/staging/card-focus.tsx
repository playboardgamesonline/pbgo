"use client"

import { useEffect, useRef } from "react"
import { type Group, Quaternion, type Texture, Vector3 } from "three"
import type { CardSize } from "../card/geometry"
import type { Pose } from "../pose"
import type { CardId } from "../table/memory"
import { ScreenHand } from "../table/screen-hand"
import { SCREEN_HAND_SETTINGS } from "../table/screen-hand-layout"
import { Zone } from "../zone/zone"
import { Veil } from "./veil"

/**
 * How a card held up to be read looks: its height as a share of the picture's half height, how high its middle stands above the middle of the picture (a share of the half height), how far it leans after the pointer (radians at the edge of the
 * picture), and how dark the table goes behind it
 */
export const CARD_FOCUS = { size: 1.25, y: 0.02, tilt: 0.16, veil: 0.55 }

/** The frame it is held in: nearer the camera than the viewer's hand, whose cards would otherwise come through it. How big it looks does not depend on it */
const HELD_IN = { ...SCREEN_HAND_SETTINGS, distance: SCREEN_HAND_SETTINGS.distance * 0.75 }

/** The card held up: the game's id of the card (the same id as on the table, so that it flies from there and back), its two faces */
export type FocusedCard = {
  id: CardId
  front: Texture
  back: Texture
  /** Where it comes from, on the table, when no zone showed it there: the hand of the player who gives it, a pose of the world with its face down, so that it turns over on its way. A card that comes from a player flies slower, to be followed */
  from?: Pose
}

/** Seconds a card given by a player takes to settle in the middle of the screen (`speed` of a `Card`) */
const GIVEN_SPEED = 0.2

/**
 * A card of the table held up to be read, in 3D, as Courtisans holds its missions (the owner's call, 2026-12-13, for every game whose cards are read): the card flies out of the place it lies to the middle of the screen, big, square to the
 * viewer and leaning a little after the pointer, while the table goes dark behind it (`Veil`). A click on it, a click anywhere else or Escape sends it back. The board keeps the card in its zone meanwhile, `hidden`, under another key, so that
 * the card with its `id` leaves the zone and comes back to it (the table remembers where a card was by its id). `card` null: nothing is held up. `veil` is how dark the
 * table goes: darker than the kit's when the words of the card are written beside it (`CardNote` of core), over the table.
 */
export function CardFocus({ card, size, onClose, veil = CARD_FOCUS.veil }: { card: FocusedCard | null; size: CardSize; onClose: () => void; veil?: number }) {
  useEffect(() => {
    if (!card) return
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose()
    }
    window.addEventListener("keydown", key)
    return () => window.removeEventListener("keydown", key)
  }, [card, onClose])
  // the card leans after the pointer: the group it stands in turns on every frame, round the card's middle
  const tilt = useRef<Group>(null)
  return (
    <>
      <Veil active={!!card} opacity={veil} />
      {card && (
        <ScreenHand settings={HELD_IN} onFrame={(_, pointer) => tilt.current?.rotation.set(-pointer.y * CARD_FOCUS.tilt, pointer.x * CARD_FOCUS.tilt * 1.3, 0)}>
          {(view) => {
            const middle = new Vector3(0, CARD_FOCUS.y * view.halfHeight, -view.distance)
            const from = card.from && view.local(card.from)
            return (
              <>
                {/* anywhere else on the screen lays the card back */}
                <mesh position={[0, 0, -view.distance - 0.2]} onClick={(event) => (event.stopPropagation(), onClose())}>
                  <planeGeometry args={[view.halfWidth * 4, view.halfHeight * 4]} />
                  <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
                </mesh>
                <group ref={tilt} position={middle}>
                  <Zone
                    layout={[{ position: new Vector3(), quaternion: new Quaternion(), scale: (view.halfHeight * CARD_FOCUS.size) / size.height }]}
                    size={size}
                    cards={[
                      {
                        key: `focus-${card.id}`,
                        id: card.id,
                        front: card.front,
                        back: card.back,
                        above: true,
                        shadow: false,
                        onPress: onClose,
                        ...(from ? { from: { ...from, position: from.position.clone().sub(middle) }, speed: GIVEN_SPEED } : {}),
                      },
                    ]}
                  />
                </group>
              </>
            )
          }}
        </ScreenHand>
      )}
    </>
  )
}
