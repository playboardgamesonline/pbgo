import type { CameraSettings } from "../table/camera"

/** A place of the table the camera goes to: the point it looks at and the side it looks from, `yaw` in radians round the table, as the frame of a seat has it (0: where the board's own camera stands when its `yaw` is 0) */
export type CameraGoal = { x: number; z: number; yaw: number }

const DEG = 180 / Math.PI

/** The shortest way round from the camera of `base` to the side of `goal`, in degrees, from -180 (left out) to 180 */
export function turnTo(base: Pick<CameraSettings, "yaw">, goal: Pick<CameraGoal, "yaw">): number {
  const turn = (((goal.yaw * DEG - base.yaw) % 360) + 360) % 360
  // A half turn that rounding puts a hair past 180 stays the same half turn
  return turn > 180 + 1e-6 ? turn - 360 : turn
}

/** Writes into `into` the camera between `base` (k 0) and looking at `goal`, from its side and `zoom` times as far (k 1): the frame of `WinnerCamera` */
export function glideCamera(into: CameraSettings, base: CameraSettings, goal: CameraGoal, k: number, zoom: number): void {
  into.tilt = base.tilt
  into.yaw = base.yaw + turnTo(base, goal) * k
  into.fov = base.fov
  into.targetX = base.targetX + (goal.x - base.targetX) * k
  into.targetZ = base.targetZ + (goal.z - base.targetZ) * k
  into.distance = base.distance * (1 + (zoom - 1) * k)
}
