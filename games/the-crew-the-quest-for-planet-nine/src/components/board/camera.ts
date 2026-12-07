import { type CameraSettings, type Fit, fitCamera, hudBoxes, TABLE_AIR, type Viewport } from "@pbgo/table"
import { reachQuads, seenQuads, VIEW_TILT } from "./layout"

/**
 * Where the camera looks at the table from, before the window is looked at: `fitFor` stands it where the table fits (how far, and the place it looks at, which puts the table in the middle of the window). The Camera folder of the debug panel edits the object
 * that `fitFor` gave; it is made again when the window or the number of players changes.
 */
export const CAMERA: CameraSettings = { tilt: VIEW_TILT, yaw: 0, distance: 24, fov: 34, targetX: 0, targetZ: 0.6 }

/** Where the share photo of the game over is taken from. The Share Photo folder edits this object, the photo reads it when it is taken */
export const PHOTO: CameraSettings = { tilt: 40, yaw: 0, distance: 44, fov: 28, targetX: 0, targetZ: 0 }

/**
 * The least a unit of the table may be at the point the camera looks at, in pixels (the kit's is 38): five lines of task cards, radio cards and tricks round the trick must fit a tablet held across (1024 by 768). Below it the table is kept in the middle and
 * `fits` is false. It is also how small the table may be made to get out from under the platform's boxes (`dodgeUnit`): a task card under the log of the turns is worse than smaller cards
 */
const LEAST_UNIT = 30

/**
 * The camera for a table of `players` players in a window, from `fitCamera` of the table kit: the middle of what is seen (the plates, the spaces, the hands, JARVIS's columns, the middle of the table) is the middle of the window, and the camera is as near as it
 * can be with the hands that stand in the window too and, while it can, clear of what the platform draws over the board, with the kit's air over and under the table (`TABLE_AIR`). A spectator has no seat in front.
 */
export const fitFor = (players: number, viewport: Viewport, base: CameraSettings = CAMERA, seated = true): Fit =>
  fitCamera(viewport, base, {
    seen: seenQuads(players, seated),
    reach: reachQuads(players, seated),
    avoid: hudBoxes(viewport, players),
    leastUnit: LEAST_UNIT,
    dodgeUnit: LEAST_UNIT,
    air: TABLE_AIR,
  })

/** The camera of `fitFor`, for the board */
export const cameraFor = (players: number, viewport: Viewport, seated = true): CameraSettings => fitFor(players, viewport, CAMERA, seated).camera
