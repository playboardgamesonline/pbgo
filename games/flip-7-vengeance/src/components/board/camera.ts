import { type CameraSettings, type Fit, fitCamera, HAND_ACTION_SETTINGS, hudBoxes, PLATFORM_HUD, type Rect, type Viewport } from "@pbgo/table"
import { CARD, HAND_SETTINGS, reachQuads, seenQuads } from "./layout"

/**
 * Where the camera looks at the table from, before the window is looked at: `fitFor` stands it where the table fits (how far, and the place it looks at, which puts the table in the middle of the window). The Camera folder of the debug panel edits the object
 * that `fitFor` gave; it is made again when the window or the number of players changes. Flip 7's.
 */
export const CAMERA: CameraSettings = { tilt: 46, yaw: 0, distance: 23, fov: 34, targetX: 0, targetZ: 0.8 }

/** Where the share photo of the game over is taken from. The Share Photo folder edits this object, the photo reads it when it is taken */
export const PHOTO: CameraSettings = { tilt: 40, yaw: 0, distance: 44, fov: 28, targetX: 0, targetZ: 0 }

/**
 * The corner of the window the viewer's hand takes, in pixels: the card they play, held at the bottom left of the screen (`ScreenHand` with `HAND_SETTINGS`: a card is a share of the height of the picture, flush with its left edge, the top of it in
 * sight), and Stay just right of it (`HandAction`). It is drawn over the table, so the camera keeps what is seen from under it as it does the platform's boxes. A little room is added for the lean of the hand and the air round it
 */
export function handBox({ height }: Viewport): Rect {
  const card = (HAND_SETTINGS.size / 2) * height
  const width = card * (CARD.width / CARD.height)
  const A = HAND_ACTION_SETTINGS
  return { left: 0, top: height - card * (0.5 + HAND_SETTINGS.y) - PLATFORM_HUD.gap, right: width + card * (A.gap + A.width) + PLATFORM_HUD.gap * 2, bottom: height }
}

/**
 * How close the camera comes, past what the kit allows by default (Odin's numbers: the owner asked for tables seen closer, 2026-12-01): the platform's boxes may cover a tenth of any one thing that is seen (`COVERAGE`, against the kit's 4 %) before the
 * camera backs off, and it backs off to get out from under them only while a unit of the table stays `DODGE` of the window's height (the kit's is 6.5 %). At three seats and at seven, in a window of a laptop, the log of the turns lies over a corner of the
 * line of the seat at the top left rather than the table being made small
 */
const COVERAGE = 0.1
const DODGE = 0.08

/**
 * The camera for a table of `players` players in a window, from `fitCamera` of the table kit: the middle of what is seen (the plates, the lines and the piles) is the middle of the window, and the camera is as near as it can be with the zones that
 * are pressed and the cards a Flip Four sets aside in the window too and, while it can, clear of what the platform draws over the board and of the viewer's hand. A spectator has no seat in front, and no hand.
 */
export const fitFor = (players: number, viewport: Viewport, base: CameraSettings = CAMERA, seated = true): Fit =>
  fitCamera(viewport, base, {
    seen: seenQuads(players, seated),
    reach: reachQuads(players, seated),
    avoid: [...hudBoxes(viewport, players), ...(seated ? [handBox(viewport)] : [])],
    coverage: COVERAGE,
    dodgeUnit: viewport.height * DODGE,
  })

/** The camera of `fitFor`, for the board */
export const cameraFor = (n: number, viewport: Viewport, seated = true): CameraSettings => fitFor(n, viewport, CAMERA, seated).camera
