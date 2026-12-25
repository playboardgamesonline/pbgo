"use client"

import { useThree } from "@react-three/fiber"
import { createContext, useContext, useMemo } from "react"
import { boardAside } from "@pbgo/core/lib/rail"
import { RailContext } from "@pbgo/core/lib/use-rail"
import { seenBoxOfPoses, type TableBox } from "../box"
import type { CardSize } from "../card/geometry"
import { HOTSPOT_HIT_Y } from "../floor/hotspot"
import type { Spot } from "../layout"
import type { Pose } from "../pose"
import { type CameraSettings, eyeOf } from "./camera"

/** The camera settings of the `Table` the board is drawn in: the `Table` provides them inside its canvas, so that what lies on it can follow the line of sight of the camera (`useEye`) */
export const CameraSettingsContext = createContext<CameraSettings | null>(null)

/**
 * Where the eye of the table's camera stands once its entrance is over, in the world, for the window the canvas has now (`eyeOf` of the `Table`'s camera and the canvas's own size). `null` outside a `Table`. A board reads it to build the area that takes the
 * press of cards that stand (`useSeenBox`), with no camera to pass down.
 */
export function useEye(): { x: number; y: number; z: number } | null {
  const settings = useContext(CameraSettingsContext)
  const rail = useContext(RailContext)
  const width = useThree((state) => state.size.width - boardAside(rail, state.size.width))
  const height = useThree((state) => state.size.height)
  return useMemo(() => (settings && width > 0 && height > 0 ? eyeOf(settings, width / height) : null), [settings, width, height])
}

/**
 * The box of the table, in the frame of a seat, that the cards laid in `poses` cover as the table's camera sees them, on the plane at height `y` (default `HOTSPOT_HIT_Y`, the plane of a `Hotspot`): `seenBoxOfPoses` with the eye of the table's camera
 * (`useEye`). The area that takes the press of a hand that stands (an opponent's fan, seen leaning outward at a seat at the side of the table) is built from it, so that it is under the pointer wherever the cards are seen. `null` for no card, or outside a `Table`.
 */
export function useSeenBox(poses: readonly Pose[], size: CardSize, frame: Spot, y: number = HOTSPOT_HIT_Y): TableBox | null {
  const eye = useEye()
  return eye ? seenBoxOfPoses(poses, size, frame, eye, y) : null
}
