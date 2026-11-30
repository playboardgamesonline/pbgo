import { type CameraSettings, type Fit, fitCamera, PLATFORM_HUD, type Rect, type Viewport } from "@pbgo/table"
import { HAND_SETTINGS, reachQuads, seenQuads, VIEW_TILT } from "./layout"

/**
 * Where the camera looks at the table from, before the window is looked at: `fitFor` stands it where the table fits (how far, and the place it looks at, which puts the table in the middle of the window). The Camera folder of the debug panel edits the object
 * that `fitFor` gave; it is made again when the window or the number of players changes.
 */
export const CAMERA: CameraSettings = { tilt: VIEW_TILT, yaw: 0, distance: 25, fov: 34, targetX: 0, targetZ: 0.6 }

/** Where the share photo of the game over is taken from. The Share Photo folder edits this object, the photo reads it when it is taken */
export const PHOTO: CameraSettings = { tilt: 40, yaw: 0, distance: 48, fov: 28, targetX: 0, targetZ: 0 }

/**
 * What lies over the table and takes the pointer, in the pixels of a window, for a table of `players` players: every wire of the rows of the others is a control of the holder of the wire cutters, so none may lie under one. At the top left the history
 * of the ticker (its lines are short: a sentence of the game, a name and an avatar, so it is narrower than the box of the log that the kit's `hudBoxes` keeps, and the main line, the prompt and the status above it let the pointer through), at the top
 * right the menu button and the list of the players (a row for each), at the bottom right the message box of the chat, and at the bottom left the viewer's own role card held on the screen (`ScreenHand`: a share of the half height of the window,
 * hanging a little past the edge). Measured on core's HUD and the kit's screen hand by `pnpm check:board` (what lies over each control it could not press): when the HUD changes, these change with it.
 */
export function overTable({ width, height }: Viewport, players: number): Rect[] {
  const { column, chat, gap } = PLATFORM_HUD
  const hand = height * (HAND_SETTINGS.size / 2)
  return [
    { left: 0, top: 120, right: 380, bottom: 400 },
    { left: width - 180, top: 0, right: width, bottom: column.top + column.padding + column.row * players + gap },
    { left: width - chat.right - chat.width - gap, top: height - chat.bottom - chat.height - gap, right: width, bottom: height },
    { left: 0, top: height - hand - 40, right: hand * 0.62 + 40, bottom: height },
  ]
}

/**
 * The camera for a table of `players` players in a window, from `fitCamera` of the table kit: the middle of what is seen (the plates, the rows, the mat) is the middle of the window, and the camera is as near as it can be with the role cards that
 * stand and the wire cutters in the window too and nothing that is seen under what lies over the table (`overTable`): no plate and no row under a box, so that every wire the holder may cut can be pressed. It backs off for that down to a table whose
 * unit is `leastUnit` of the kit, rather than the sixteenth of the window a table of cards that are not each a control allows. A spectator has no seat in front.
 */
export const fitFor = (players: number, viewport: Viewport, base: CameraSettings = CAMERA, seated = true): Fit =>
  fitCamera(viewport, base, { seen: seenQuads(players, seated), reach: reachQuads(players, seated), avoid: overTable(viewport, players), coverage: 0, dodgeUnit: 38 })

/** The camera of `fitFor`, for the board */
export const cameraFor = (n: number, viewport: Viewport, seated = true): CameraSettings => fitFor(n, viewport, CAMERA, seated).camera
