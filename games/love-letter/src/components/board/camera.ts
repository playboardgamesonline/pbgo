import { type CameraSettings, type Fit, fitCamera, hudBoxes, TABLE_AIR, type Viewport } from "@pbgo/table"
import { reachQuads, seenQuads, VIEW_TILT } from "./layout"

/**
 * Where the camera looks at the table from, before the window is looked at: `fitFor` stands it where the table fits (how far, and the place it looks at, which puts the table in the middle of the window). The Camera folder of the debug panel edits the object
 * that `fitFor` gave; it is made again when the window or the number of players changes.
 */
export const CAMERA: CameraSettings = { tilt: VIEW_TILT, yaw: 0, distance: 23, fov: 34, targetX: 0, targetZ: 0.8 }

/**
 * How near the camera may stand, in the kit's units of distance (the kit's own is 13): the table is small round a big middle, so the camera stands nearer than the kit lets it by default, and the cards are as big as the window allows. How near it really stands is still
 * the window's: `fitCamera` stands as near as keeps the whole table in it.
 */
export const NEAREST = 8

/** The air kept between the table and the sides of the window, as a share of its width: the hands of the players at the sides stand clear of the edge (the owner's call, 2026-12-05: the table looked too near, the hands pressed against the edge) */
export const SIDE_AIR = 0.05

/** Where the share photo of the game over is taken from. The Share Photo folder edits this object, the photo reads it when it is taken */
export const PHOTO: CameraSettings = { tilt: 40, yaw: 0, distance: 44, fov: 28, targetX: 0, targetZ: 0 }

/**
 * The camera for a table of `players` players in a window, from `fitCamera` of the table kit: the middle of what is seen (the plates, the play areas, the hands, the deck) is the middle of the window, and the camera is as near as it can be with the zones that
 * are pressed in the window too and, while it can, clear of what the platform draws over the board, with air at the sides (`SIDE_AIR`) and over and under the table (the kit's `TABLE_AIR`). A spectator has no seat in front.
 */
export const fitFor = (players: number, viewport: Viewport, base: CameraSettings = CAMERA, seated = true): Fit =>
  fitCamera(viewport, base, { seen: seenQuads(players, seated), reach: reachQuads(players, seated), avoid: hudBoxes(viewport, players), nearest: NEAREST, gap: Math.round(SIDE_AIR * viewport.width), air: TABLE_AIR })

/** The camera of `fitFor`, for the board */
export const cameraFor = (n: number, viewport: Viewport, seated = true): CameraSettings => fitFor(n, viewport, CAMERA, seated).camera
