import { type CameraSettings, type Fit, fitCamera, hudBoxes, type Viewport } from "@pbgo/table"
import { reachQuads, seenQuads, VIEW_TILT } from "./layout"

/**
 * Where the camera looks at the table from, before the window is looked at: `fitFor` stands it where the table fits (how far, and the place it looks at, which puts the table in the middle of the window). The Camera folder of the debug panel edits the object
 * that `fitFor` gave; it is made again when the window or the number of players changes.
 */
export const CAMERA: CameraSettings = { tilt: VIEW_TILT, yaw: 0, distance: 26, fov: 34, targetX: 0, targetZ: 0.6 }

/**
 * How near the camera may stand, in the kit's units of distance (the kit's own is 13): the cards are as big as the window allows, as the owner asked of the boards of a batch (Odin, dnup). How near it really stands is still the window's: `fitCamera` stands as
 * near as keeps the whole table in it.
 */
export const NEAREST = 6

/**
 * How close the camera comes: a little of an opponent's fan may lie under a box of the platform (`COVERAGE` of what is seen, against the kit's 4 %), as the owner asked of the boards seen closer (Odin, dnup), and the camera backs off to get out from under the boxes while
 * a unit of the table stays `DODGE` of the window's height, a little less than the kit's 6.5 %: at three and at six players two opponents sit at the top corners of the window, where the log of the turns and the list of the players lie, and a line of Trio is
 * deep (the plate, the cards revealed, the trios, the hand), so the camera stands a little farther back in a laptop's window than it would for a table of plates and hands only, rather than leave a hand under the log
 */
const COVERAGE = 0.1
const DODGE = 0.06

/** Where the share photo of the game over is taken from. The Share Photo folder edits this object, the photo reads it when it is taken */
export const PHOTO: CameraSettings = { tilt: 40, yaw: 0, distance: 48, fov: 28, targetX: 0, targetZ: 0 }

/**
 * The camera for a table of `players` players in a window, from `fitCamera` of the table kit: the middle of what is seen (the plates, the rows of cards, the hands, the middle of the table) is the middle of the window, and the camera is as near as it can be with the
 * hands that stand in the window too and, while it can, clear of what the platform draws over the board. A spectator has no seat in front.
 */
export const fitFor = (players: number, viewport: Viewport, base: CameraSettings = CAMERA, seated = true): Fit =>
  fitCamera(viewport, base, { seen: seenQuads(players, seated), reach: reachQuads(players, seated), avoid: hudBoxes(viewport, players), coverage: COVERAGE, dodgeUnit: viewport.height * DODGE, nearest: NEAREST })

/** The camera of `fitFor`, for the board */
export const cameraFor = (n: number, viewport: Viewport, seated = true): CameraSettings => fitFor(n, viewport, CAMERA, seated).camera
