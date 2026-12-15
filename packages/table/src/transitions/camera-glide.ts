import type { CameraSettings } from "../table/camera"

/** Writes into `into` the camera between `base` (k 0) and looking at `goal` from `zoom` times as far (k 1): the frame of `WinnerCamera` */
export function glideCamera(into: CameraSettings, base: CameraSettings, goal: { x: number; z: number }, k: number, zoom: number): void {
  into.tilt = base.tilt
  into.yaw = base.yaw
  into.fov = base.fov
  into.targetX = base.targetX + (goal.x - base.targetX) * k
  into.targetZ = base.targetZ + (goal.z - base.targetZ) * k
  into.distance = base.distance * (1 + (zoom - 1) * k)
}
