import type { CameraGoal } from "./camera-glide"
import { TRANSITIONS } from "./settings"

/**
 * Where the camera goes for the end of a game: the winners' place, seen from the middle of the table, the way someone standing there would turn to them (so what lies in front of them is upside down), when they sit together
 * (`TRANSITIONS.end.together`), else nowhere new (null)
 */
export function winnersFocus(places: readonly CameraGoal[], together: number = TRANSITIONS.end.together): CameraGoal | null {
  if (places.length === 0) return null
  const far = places.some((a) => places.some((b) => Math.hypot(a.x - b.x, a.z - b.z) > together))
  if (far) return null
  // A seat looks at the middle from its own side: the camera looks the other way, from the middle at the seat
  const sum = (of: (place: CameraGoal) => number) => places.reduce((total, place) => total + of(place), 0)
  return { x: sum((p) => p.x) / places.length, z: sum((p) => p.z) / places.length, yaw: Math.atan2(-sum((p) => Math.sin(p.yaw)), -sum((p) => Math.cos(p.yaw))) }
}
