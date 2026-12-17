import { type CameraSettings, type Fit, fitCamera, TABLE_AIR, type Viewport, nearFit } from "@pbgo/table"
import { seenQuads, VIEW_TILT } from "./layout"

/**
 * Where the camera looks at the table from, before the window is looked at: `fitFor` stands it where the table fits (how far, and the place it looks at, which puts the table in the middle of the window). The Camera folder of the debug panel edits the object
 * that `fitFor` gave; it is made again when the window or the number of players changes.
 */
export const CAMERA: CameraSettings = { tilt: VIEW_TILT, yaw: 0, distance: 24, fov: 34, targetX: 0, targetZ: 0.4 }

/**
 * How near the camera may stand, in the kit's units of distance (the kit's own is 13): the cards are narrow and their faces are what the game is read from, so the camera stands as near as the window lets it. How near it really stands is still the window's:
 * `fitCamera` stands as near as keeps the whole table in it.
 */
export const NEAREST = 9

/** The air over and under the table, as a share of the window's height: more than the kit's (`TABLE_AIR`), since the notes over the cards across the table stand higher on the screen than their box says */
export const AIR = TABLE_AIR * 1.6

/** How much higher in the window the table stands than the middle of what it shows, as a share of the window's height */
export const RAISE = 0.05

/** Where the share photo of the game over is taken from. The Share Photo folder edits this object, the photo reads it when it is taken */
export const PHOTO: CameraSettings = { tilt: 40, yaw: 0, distance: 44, fov: 28, targetX: 0, targetZ: 0 }

/**
 * The camera for a table of `players` players in a window, from `fitCamera` of the table kit: the middle of what is seen (the plates, the hands, the middle of the table) is the middle of the window, and the camera is as near as it can be with the zones that
 * are pressed in the window too and, while it can, clear of what the platform draws over the board, with some air at the top and the foot of the window so that the notes over the cards across the table are never cut (the owner, 2026-12-09). A spectator has no seat in front.
 */
export function fitFor(players: number, viewport: Viewport, base: CameraSettings = CAMERA, seated = true, columns = 5): Fit {
  const fit = fitCamera(viewport, base, { seen: seenQuads(players, seated, columns), nearest: NEAREST, ...nearFit(viewport) })
  const { camera } = fit
  // the table a little higher in the window than its middle, clear of the viewer's hand held at the bottom left (the owner, 2026-12-14): the target moves toward the viewer by a share of what the window's height shows of the table
  const shown = (2 * camera.distance * Math.tan((camera.fov * Math.PI) / 360)) / Math.cos((camera.tilt * Math.PI) / 180)
  return { ...fit, camera: { ...camera, targetZ: camera.targetZ + RAISE * shown } }
}

/** The camera of `fitFor`, for the board */
export const cameraFor = (n: number, viewport: Viewport, seated = true, columns = 5): CameraSettings => fitFor(n, viewport, CAMERA, seated, columns).camera
