import { type CameraSettings, type Fit, fitCamera, nearFit, type Rect, type Viewport } from "@pbgo/table"
import { handSettingsFor, seenQuads, VIEW_TILT } from "./layout"

/** Where the camera looks at the table from, before the window is looked at: `fitFor` stands it where the table fits. The Camera folder of the debug panel edits the object that `fitFor` gave */
export const CAMERA: CameraSettings = { tilt: VIEW_TILT, yaw: 0, distance: 24, fov: 34, targetX: 0, targetZ: -0.6 }

/** How near the camera may stand, in the kit's units of distance (the kit's own is 13): as near as keeps the whole table in the window, so the cards are as big as it allows */
export const NEAREST = 6

/** The air kept round the table in a window with the column of information, as a share of its smaller side and of its height: less than the kit's near camera, for larger cards (the owner, 2027-01-02) */
const MARGIN = { gap: 0.03, air: 0.055 }

/** The teams of a table, each with one score in the list of the players, which takes that much more room on a phone */
const teamsOf = (players: number) => (players === 6 ? 3 : 2)

/**
 * The camera for a table of `players` players in a window, from `fitCamera` of the kit, as every card game of the platform fits its own: the middle of what is seen (the plates, the hands, the middle of the table) is
 * the middle of the window, the camera as near as it can be with the opponents' hands in the window too (`nearFit`: the near camera of every card game) and, while it can, clear of the viewer's hand and of what the platform draws over the
 * board. A spectator has no seat in front.
 */
export function fitFor(players: number, viewport: Viewport, base: CameraSettings = CAMERA, seated = true): Fit {
  const near = nearFit(viewport, players, teamsOf(players))
  return fitCamera(viewport, base, { seen: seenQuads(players, seated), nearest: NEAREST, ...near, ...(viewport.rail && { gap: MARGIN.gap * Math.min(viewport.width, viewport.height), air: MARGIN.air }), coverage: 0.12, avoid: [...(near.avoid ?? []), ...(seated ? [handBox(viewport)] : [])] })
}

/** What the viewer's hand covers of the window, which the camera keeps the table clear of: the corner at the bottom left, as wide as the hand may grow (`room`) and as high as a card and what the fan leaves under it */
export function handBox({ width, height }: Viewport): Rect {
  const { size, y, room } = handSettingsFor({ height })
  return { left: 0, top: height - ((size * height) / 2) * (y + 0.5), right: width * room, bottom: height }
}

/** The camera of `fitFor`, for the board */
export const cameraFor = (players: number, viewport: Viewport, seated = true): CameraSettings => fitFor(players, viewport, CAMERA, seated).camera
