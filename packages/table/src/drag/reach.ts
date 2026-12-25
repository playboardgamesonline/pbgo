import { type Camera, Plane, Raycaster, Vector2, Vector3 } from "three"
import type { Pose } from "../pose"
import type { Point } from "./shapes"
import { isTurned, placeIn } from "@pbgo/core/lib/phone-turn"

/** The box of the canvas on the page, in CSS pixels: what `getBoundingClientRect()` of its element gives */
export type Box = { left: number; top: number; width: number; height: number }

const raycaster = new Raycaster()
const ndc = new Vector2()
const plane = new Plane(new Vector3(0, 1, 0), 0)
const hit = new Vector3()
const forward = new Vector3()

/**
 * Where the pointer is on the table: the point of the horizontal plane `height` above the table that the ray from the camera through the pointer meets, as `[x, z]`. `clientX` and `clientY` are where the pointer is on the page. Null when the ray never
 * meets that plane ahead of the camera (the pointer is above the horizon) or when the canvas has no size. The camera is read as the last frame left it, which is what the player sees. A phone held upright draws the table turned
 * (`lib/phone-turn` of core): the place is read in the turned frame.
 */
export function pointOnTable(camera: Camera, box: Box, clientX: number, clientY: number, height: number, turned: boolean = isTurned()): Point | null {
  if (!(box.width > 0) || !(box.height > 0)) return null
  const { u, v } = placeIn(box, clientX, clientY, turned)
  ndc.set(u * 2 - 1, -(v * 2 - 1))
  raycaster.setFromCamera(ndc, camera)
  // The plane is the points with y + constant = 0
  plane.constant = -height
  return raycaster.ray.intersectPlane(plane, hit) ? [hit.x, hit.z] : null
}

/**
 * The point under the pointer that is `depth` away from the camera along the way it looks, in the world: where a thing taken at that depth is carried so that it stays under the pointer, whatever frame it was in. Null when the canvas has no size. A phone held
 * upright is read as `pointOnTable` reads it.
 */
export function pointAtDepth(camera: Camera, box: Box, clientX: number, clientY: number, depth: number, turned: boolean = isTurned()): { x: number; y: number; z: number } | null {
  if (!(box.width > 0) || !(box.height > 0)) return null
  const { u, v } = placeIn(box, clientX, clientY, turned)
  ndc.set(u * 2 - 1, -(v * 2 - 1))
  raycaster.setFromCamera(ndc, camera)
  camera.getWorldDirection(forward)
  const along = raycaster.ray.direction.dot(forward)
  if (!(along > 1e-6)) return null
  raycaster.ray.at(depth / along, hit)
  return { x: hit.x, y: hit.y, z: hit.z }
}

/** The point, or the point of the circle of radius `reach` round the middle of the table that is nearest to it when it is farther out: a pointer just under the horizon meets the table very far away */
export function withinReach(point: Point, reach: number): Point {
  const distance = Math.hypot(point[0], point[1])
  return distance <= reach ? point : [(point[0] * reach) / distance, (point[1] * reach) / distance]
}

/**
 * The pose a dragged thing is drawn at, written into `out` and returned: at (`x`, `z`), `lift` above the height of its place, `grow` times as big as it is at rest and turned the way it is at rest. `home` is the pose its place gives it. Nothing is
 * allocated, so a frame can call it for every dragged thing.
 */
export function dragGoal(out: Pose, home: Pose, x: number, z: number, lift: number, grow: number): Pose {
  out.position.set(x, home.position.y + lift, z)
  out.quaternion.copy(home.quaternion)
  out.scale = home.scale * grow
  return out
}
