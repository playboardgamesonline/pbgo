import { type CameraSettings, type Fit, fitCamera, type Rect, type Viewport, nearFit } from "@pbgo/table"
import { HAND_SETTINGS, seenQuads, VIEW_TILT } from "./layout"

/**
 * Where the camera looks at the table from, before the window is looked at: `fitFor` stands it where the table fits (how far, and the place it looks at, which puts the table in the middle of the window). The Camera folder of the debug panel edits the object
 * that `fitFor` gave; it is made again when the window or the number of players changes.
 */
export const CAMERA: CameraSettings = { tilt: VIEW_TILT, yaw: 0, distance: 24, fov: 34, targetX: 0, targetZ: 0.6 }

/** How near the camera may stand, in the kit's units of distance (the kit's own is 13): the cards of the sets are small round a middle that holds a mat, so the camera stands nearer than the kit lets it by default, as near as keeps the whole table in the window */
export const NEAREST = 7

/** Where the share photo of the game over is taken from. The Share Photo folder edits this object, the photo reads it when it is taken */
export const PHOTO: CameraSettings = { tilt: 40, yaw: 0, distance: 46, fov: 28, targetX: 0, targetZ: 0 }

/**
 * The camera for a table of `players` players in a window, from `fitCamera` of the table kit: the middle of what is seen (the plates, the Play Areas, the pile and the pictograms) is the middle of the window, and the camera is as near as it can be with the sets
 * that are pressed in the window too and, while it can, clear of what the platform draws over the board. A spectator has no seat in front.
 */
export const fitFor = (players: number, viewport: Viewport, base: CameraSettings = CAMERA, seated = true): Fit =>
  fitCamera(viewport, base, { seen: seenQuads(players, seated), avoid: seated ? [handBox(viewport)] : [], nearest: NEAREST, ...nearFit(viewport) })

/**
 * What the viewer's hand on the screen covers of the window, with Rotate at its right, for the camera to keep the table clear of: the bottom of the window round the middle of the hand (`anchor`, a little left of the middle of the window), as high as the top two thirds of a card of `HAND_SETTINGS` (its size is a share of the
 * half height of the picture) and a little more for a card under the pointer, and as wide as the hand may grow (`room`, a share of the width) and the button beside it
 */
export function handBox({ width, height }: Viewport): Rect {
  const card = (HAND_SETTINGS.size * height) / 2
  const middle = (width * (1 + (HAND_SETTINGS.anchor ?? -1))) / 2
  return { left: Math.max(0, middle - (width * HAND_SETTINGS.room) / 2), top: height - card * (HAND_SETTINGS.y + 0.5 + 0.08), right: middle + width * (HAND_SETTINGS.room / 2 + 0.18), bottom: height }
}

/** The camera of `fitFor`, for the board */
export const cameraFor = (n: number, viewport: Viewport, seated = true): CameraSettings => fitFor(n, viewport, CAMERA, seated).camera
