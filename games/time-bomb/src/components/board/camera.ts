import { type CameraSettings, type Fit, fitCamera, PLATFORM_HUD, type Rect, type Viewport } from "@pbgo/table"
import { reachQuads, seenQuads, VIEW_TILT } from "./layout"

/**
 * Where the camera looks at the table from, before the window is looked at: `fitFor` stands it where the table fits (how far, and the place it looks at, which puts the table in the middle of the window). The Camera folder of the debug panel edits the object
 * that `fitFor` gave; it is made again when the window or the number of players changes.
 */
export const CAMERA: CameraSettings = { tilt: VIEW_TILT, yaw: 0, distance: 25, fov: 34, targetX: 0, targetZ: 0.6 }

/** Where the share photo of the game over is taken from. The Share Photo folder edits this object, the photo reads it when it is taken */
export const PHOTO: CameraSettings = { tilt: 40, yaw: 0, distance: 48, fov: 28, targetX: 0, targetZ: 0 }

/**
 * What lies over the table and takes the pointer, in the pixels of a window, for a table of `players` players, that the camera keeps every seen thing out from under: at the top right the menu button and the list of the players (a row for each) and at
 * the bottom right the message box of the chat. The history of the ticker, at the top left, is left out on purpose: with the seats spread evenly round the table (a table of four at its four sides) the row of the seat at the viewer's left stands at
 * the left of the window, half of it in the upper half, and keeping it out from under the history would make every card of the table smaller; the history is a few short lines, as wide as they are (`w-fit`), and the cards keep their size.
 * Measured on core's HUD by `pnpm check:board` (what lies over each control it could not press): when the HUD changes, these change with it.
 */
export function overTable({ width, height }: Viewport, players: number): Rect[] {
  const { column, chat, gap } = PLATFORM_HUD
  return [
    { left: width - 180, top: 0, right: width, bottom: column.top + column.padding + column.row * players + gap },
    { left: width - chat.right - chat.width - gap, top: height - chat.bottom - chat.height - gap, right: width, bottom: height },
  ]
}

/**
 * The camera for a table of `players` players in a window, from `fitCamera` of the table kit: the middle of what is seen (the plates, the rows, the role cards, the middle) is the middle of the window, and the camera is as near as it can be with the
 * wire cutters in the window too and nothing that is seen under what lies over the table (`overTable`): no plate and no row under a box, so that every wire the holder may cut can be pressed. It backs off for that down to a table whose
 * unit is `leastUnit` of the kit, rather than the sixteenth of the window a table of cards that are not each a control allows. A spectator has no seat in front.
 */
export const fitFor = (players: number, viewport: Viewport, base: CameraSettings = CAMERA, seated = true): Fit =>
  fitCamera(viewport, base, { seen: seenQuads(players, seated), reach: reachQuads(players, seated), avoid: overTable(viewport, players), coverage: 0, dodgeUnit: 38 })

/** The camera of `fitFor`, for the board */
export const cameraFor = (n: number, viewport: Viewport, seated = true): CameraSettings => fitFor(n, viewport, CAMERA, seated).camera
