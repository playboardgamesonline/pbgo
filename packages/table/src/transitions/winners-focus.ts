import type { CameraGoal } from "./camera-glide"
import { TRANSITIONS } from "./settings"

/** Up to how far from the camera's own side of the table, in radians, winners are seen from that side, with no turn: the viewer, first of all */
const OWN_SIDE = Math.PI / 4

/** How much the winners have to face the same way, from 0 (across from one another) to 1: under it there is no one side to turn to */
const ONE_SIDE = 0.5

/**
 * Where the camera goes for the end of a game: the winners' place, seen from the middle of the table, the way someone standing there would turn to them (so what lies in front of them is upside down), when they sit together
 * (`TRANSITIONS.end.together`), else nowhere new (null), as when they sit round the table, however small it is (a table that wins together). Winners on the camera's own side (`side`, the yaw of the board's camera, in radians) are seen from there: the camera comes closer and does not turn, since nobody turns round to look at themselves
 */
export function winnersFocus(places: readonly CameraGoal[], { side = 0, together = TRANSITIONS.end.together }: { side?: number; together?: number } = {}): CameraGoal | null {
  if (places.length === 0) return null
  const far = places.some((a) => places.some((b) => Math.hypot(a.x - b.x, a.z - b.z) > together))
  if (far) return null
  // A seat looks at the middle from its own side: the camera looks the other way, from the middle at the seat
  const sum = (of: (place: CameraGoal) => number) => places.reduce((total, place) => total + of(place), 0)
  const sin = sum((p) => Math.sin(p.yaw))
  const cos = sum((p) => Math.cos(p.yaw))
  if (Math.hypot(sin, cos) / places.length < ONE_SIDE) return null
  const own = Math.cos(Math.atan2(sin, cos) - side) > Math.cos(OWN_SIDE)
  return { x: sum((p) => p.x) / places.length, z: sum((p) => p.z) / places.length, yaw: own ? side : Math.atan2(-sin, -cos) }
}
