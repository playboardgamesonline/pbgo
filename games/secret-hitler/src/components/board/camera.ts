import { type CameraSettings, type Fit, fitCamera, nearFit, type Viewport } from "@pbgo/table"
import { reachQuads, seenQuads, VIEW_TILT } from "./layout"

/** Where the camera looks at the table from, before the window is looked at: `fitFor` stands it where the table fits. The Camera folder of the debug panel edits the object that `fitFor` gave */
export const CAMERA: CameraSettings = { tilt: VIEW_TILT, yaw: 0, distance: 28, fov: 34, targetX: 0, targetZ: 0.4 }

/** How near the camera may stand, in the kit's units of distance: as near as keeps the whole table in the window */
export const NEAREST = 7

/** Where the share photo of the game over is taken from */
export const PHOTO: CameraSettings = { tilt: 40, yaw: 0, distance: 50, fov: 28, targetX: 0, targetZ: 0 }

/** The camera for a table of `players` players in a window, from `fitCamera` of the kit with `nearFit`, as every card game of the platform fits its own. A spectator has no seat in front */
export const fitFor = (players: number, viewport: Viewport, base: CameraSettings = CAMERA, seated = true): Fit =>
  fitCamera(viewport, base, { seen: seenQuads(players, seated), reach: reachQuads(players, seated), nearest: NEAREST, ...nearFit(viewport) })

export const cameraFor = (players: number, viewport: Viewport, seated = true): CameraSettings => fitFor(players, viewport, CAMERA, seated).camera
