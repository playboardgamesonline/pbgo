import { betRoom } from "@pbgo/core/lib/bet-room"
import { type CameraSettings, type Fit, fitCamera, nearFit, type Viewport } from "@pbgo/table"
import { seenQuads, VIEW_TILT } from "./layout"

/** Where the camera looks at the table from, before the window is looked at: `fitFor` stands it where the table fits. The Camera folder of the debug panel edits the object that `fitFor` gave */
export const CAMERA: CameraSettings = { tilt: VIEW_TILT, yaw: 0, distance: 24, fov: 34, targetX: 0, targetZ: 0.4 }

/** How near the camera may stand, in the kit's units of distance */
export const NEAREST = 6

/** The camera for a table of `players` players in a window: as near as keeps every line in it, under the row of the bids at the top of the screen */
export const fitFor = (players: number, viewport: Viewport, base: CameraSettings = CAMERA, seated = true): Fit =>
  fitCamera(viewport, base, { seen: seenQuads(players, seated), nearest: NEAREST, ...nearFit(viewport, players), headroom: betRoom(viewport.height, true) })

export const cameraFor = (players: number, viewport: Viewport, seated = true): CameraSettings => fitFor(players, viewport, CAMERA, seated).camera
