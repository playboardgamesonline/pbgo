import { type CameraSettings, fitCamera, nearFit, type Viewport } from "@pbgo/table"
import { quadOf, tableOf } from "./layout"

/** Where the camera looks at the table from, before the window is looked at: `cameraFor` stands it where the sheet and the tray fit */
export const CAMERA: CameraSettings = { tilt: 38, yaw: 0, distance: 20, fov: 34, targetX: 0, targetZ: 0 }

/** How near the camera may stand: as near as keeps the sheet and the tray in the window, so the sheet can be read */
export const NEAREST = 6

/** The camera for a table of `players` players in a window (`fitCamera` of the kit): the sheet and the tray in the middle, as near as they fit */
export function cameraFor(players: number, viewport: Viewport): CameraSettings {
  const { sheet, tray } = tableOf(players)
  return fitCamera(viewport, CAMERA, { seen: [quadOf(sheet), quadOf(tray)], nearest: NEAREST, ...nearFit(viewport, players) }).camera
}
