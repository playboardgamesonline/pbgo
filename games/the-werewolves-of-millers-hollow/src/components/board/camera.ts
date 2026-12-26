import { boxAbove, type CameraSettings, cornersOfBox, fitCamera, joinBoxes, nearFit, type Viewport } from "@pbgo/table"
import { seatBox, seatFrame, seats, VIEW_TILT } from "./layout"

/** Where the camera looks at the table from, before the window is looked at: `cameraFor` stands it where the whole village fits. The Camera folder of the debug panel edits the object that `cameraFor` gave */
export const CAMERA: CameraSettings = { tilt: VIEW_TILT, yaw: 0, distance: 25, fov: 34, targetX: 0, targetZ: 0.8 }

/** The least a unit of the table may be at the middle, in pixels (the kit's own is 38): a village of twelve round the table is wide, and on a phone the camera has to stand back to see it whole. The cards are read from their pictures and their hints, not their small print */
const LEAST_UNIT = 14

/** The room of a player's plate (the name and the line under it), on the middle's side of their card: what the camera keeps in the window with the card */
const PLATE = { width: 3.2, depth: 1.3, gap: 0.1 }

/** What the camera keeps in the window: each player's card with their plate, round the ring of `players` seats */
export function seenQuads(players: number): { x: number; z: number }[][] {
  const ids = Array.from({ length: players }, (_, i) => `seat-${i}`)
  return [...seats(ids, ids[0]!).values()].map((seat) => {
    const card = seatBox(seat)
    return cornersOfBox(joinBoxes([card, boxAbove(card, PLATE, PLATE.gap)])!, seatFrame(seat))
  })
}

/**
 * The camera for a table of `players` in a window, from `fitCamera` of the kit, as the live games stand theirs: the middle of the ring is the middle of the room the window leaves, clear of the column of information at its right (`viewport.rail`), and the camera as
 * near as keeps every seat in it
 */
export const cameraFor = (players: number, viewport: Viewport): CameraSettings => fitCamera(viewport, CAMERA, { seen: seenQuads(players), ...nearFit(viewport, players), leastUnit: LEAST_UNIT }).camera
