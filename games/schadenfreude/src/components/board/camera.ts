import { type CameraSettings, type Fit, fitCamera, nearFit, type Viewport } from "@pbgo/table"
import { reachQuads, seenQuads, VIEW_TILT } from "./layout"

/** Where the camera looks at the table from, before the window is looked at: `fitFor` stands it where the table fits. The Camera folder of the debug panel edits the object that `fitFor` gave */
export const CAMERA: CameraSettings = { tilt: VIEW_TILT, yaw: 0, distance: 24, fov: 34, targetX: 0, targetZ: 0.4 }

/** How near the camera may stand, in the kit's units of distance (the kit's own is 13): as near as keeps the whole table in the window, so the cards are as big as it allows */
export const NEAREST = 6

/** The least a unit of the table may be, in pixels: under the kit's own 38, so that a phone held sideways has everybody round the score track in its window. The viewer's cards are held on the screen and stay as big */
export const LEAST_UNIT = 28

/**
 * The camera for a table of `players` players in a window, from `fitCamera` of the kit, as every card game of the platform fits its own: the middle of what is seen (the plates, the hands, the middle of the table) is
 * the middle of the window, the camera as near as it can be with the opponents' hands in the window too (`nearFit`: the near camera of every card game) and, while it can, clear of what the platform draws over the
 * board. A spectator has no seat in front.
 */
export const fitFor = (players: number, viewport: Viewport, base: CameraSettings = CAMERA, seated = true): Fit =>
  fitCamera(viewport, base, { seen: seenQuads(players, seated), reach: reachQuads(players, seated), nearest: NEAREST, leastUnit: LEAST_UNIT, ...nearFit(viewport, players) })

/** The camera of `fitFor`, for the board */
export const cameraFor = (players: number, viewport: Viewport, seated = true): CameraSettings => fitFor(players, viewport, CAMERA, seated).camera
