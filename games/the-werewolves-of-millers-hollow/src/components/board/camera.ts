import type { CameraSettings } from "@pbgo/table"

/** Where the camera looks at the table from. The Camera folder of the debug panel (the shared `Table` makes it) edits this object, the table reads it on every frame */
export const CAMERA: CameraSettings = { tilt: 46, yaw: 0, distance: 25, fov: 34, targetX: 0, targetZ: 0.8 }

/** Where the share photo of the game over is taken from */
export const PHOTO: CameraSettings = { tilt: 38, yaw: 0, distance: 52, fov: 28, targetX: 0, targetZ: -0.4 }
