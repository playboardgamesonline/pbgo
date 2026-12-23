import { type CameraSettings, type Fit, fitCamera, nearFit, type Viewport } from "@pbgo/table"
import { betRoom } from "@pbgo/core/lib/bet-room"
import { reachQuads, seenQuads, VIEW_TILT } from "./layout"

/** Where the camera looks at the table from, before the window is looked at: `fitFor` stands it where the table fits. The Camera folder of the debug panel edits the object that `fitFor` gave */
export const CAMERA: CameraSettings = { tilt: VIEW_TILT, yaw: 0, distance: 24, fov: 34, targetX: 0, targetZ: 0.4 }

/** How near the camera may stand, in the kit's units of distance (the kit's own is 13): as near as keeps the whole table in the window, so the cards are as big as it allows */
export const NEAREST = 6

/** The least a unit of the table may measure in a short window, as a share of its height: a phone held sideways sees the whole table of eight under the numbers of the bet, a little smaller */
const LEAST_UNIT = 0.07

/** Where the share photo of the game over is taken from */
export const PHOTO: CameraSettings = { tilt: 40, yaw: 0, distance: 46, fov: 28, targetX: 0, targetZ: 0 }

/**
 * The camera for a table of `players` players in a window, from `fitCamera` of the kit: the middle of what is seen (the plates, the hands, the middle of the table) is the middle of the window, the camera as near as
 * it can be with the opponents' hands in the window too and, while it can, clear of what the platform draws over the board. A spectator has no seat in front.
 */
export const fitFor = (players: number, viewport: Viewport, base: CameraSettings = CAMERA, seated = true): Fit =>
  fitCamera(viewport, base, { seen: seenQuads(players, seated), reach: reachQuads(players, seated), nearest: NEAREST, ...nearFit(viewport), headroom: betRoom(viewport.height), leastUnit: Math.min(38, viewport.height * LEAST_UNIT) })

/** The camera of `fitFor`, for the board */
export const cameraFor = (players: number, viewport: Viewport, seated = true): CameraSettings => fitFor(players, viewport, CAMERA, seated).camera
