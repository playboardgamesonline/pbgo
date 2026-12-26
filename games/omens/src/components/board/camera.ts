import { type CameraSettings, type Fit, fitCamera, nearFit, type Viewport } from "@pbgo/table"
import { seenQuads, VIEW_TILT } from "./layout"

/** Where the camera looks at the table from, before the window is looked at: `fitFor` stands it where the table fits. The Camera folder of the debug panel edits the object that `fitFor` gave */
export const CAMERA: CameraSettings = { tilt: VIEW_TILT, yaw: 0, distance: 24, fov: 34, targetX: 0, targetZ: -0.6 }

/** How near the camera may stand, in the kit's units of distance (the kit's own is 13): as near as keeps the whole table in the window, so the cards are as big as it allows */
export const NEAREST = 6

/**
 * The camera for a table of `players` players in a window, from `fitCamera` of the kit, as every card game of the platform fits its own: the middle of what is seen (the plates, the hands, the middle of the table) is
 * the middle of the window, the camera as near as it can be with the opponents' hands in the window too (`nearFit`: the near camera of every card game) and, while it can, clear of what the platform draws over the
 * board. A spectator has no seat in front.
 */
export const fitFor = (players: number, viewport: Viewport, base: CameraSettings = CAMERA, seated = true): Fit =>
  fitCamera(viewport, base, { seen: seenQuads(players, seated), nearest: NEAREST, ...nearFit(viewport) })

/** On a phone held sideways the list of the players hangs lower than the hand of the player on the right begins: the table goes down by this much, in world units, into the room over the viewer's hand. At 6 there is no such room, and the hand on the right lies under the list as it is */
const PHONE = { height: 480, players: 5, down: 0.7 }

/** The camera of `fitFor`, for the board */
export const cameraFor = (players: number, viewport: Viewport, seated = true): CameraSettings => {
  const { camera } = fitFor(players, viewport, CAMERA, seated)
  return viewport.height > PHONE.height || players > PHONE.players ? camera : { ...camera, targetZ: camera.targetZ - PHONE.down }
}
