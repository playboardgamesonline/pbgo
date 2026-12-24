import { Vector3 } from "three"
import type { CardSize } from "./card/geometry"
import { inFrame, type Spot } from "./layout"
import type { Pose } from "./pose"

/**
 * A rectangle on the table whose sides run along x and z, in world units: x to the right, z toward the viewer, so "above" on the screen is toward the least z. It is what a layout is boxed in, whichever way it is turned: the plate of a seat stands above the
 * box of the player's cards.
 */
export type TableBox = { minX: number; maxX: number; minZ: number; maxZ: number }

/** The box of a rectangle `width` wide along its own x and `depth` deep along its own z, centred at (`x`, `z`) and turned `yaw` about the vertical axis */
export function boxOfRect({ x, z, width, depth, yaw = 0 }: { x: number; z: number; width: number; depth: number; yaw?: number }): TableBox {
  const cos = Math.abs(Math.cos(yaw))
  const sin = Math.abs(Math.sin(yaw))
  const halfX = (cos * width + sin * depth) / 2
  const halfZ = (sin * width + cos * depth) / 2
  return { minX: x - halfX, maxX: x + halfX, minZ: z - halfZ, maxZ: z + halfZ }
}

/**
 * The box of an area `width` by `depth` that stands on the middle's side of `box`, in the frame of a seat (toward its least z, which is toward the middle of the table), `gap` clear of it, centred on `x` (default: the middle of `box`). It is how the things of a seat are lined up on its
 * axis, in this order from the middle of the table: the plate (the name, the info line under it), the play area (a bid, a grid, a row of cards) and the hand. The play area is `boxAbove` the hand, the plate stands above the two joined (`above` of a `Seat`).
 */
export function boxAbove(box: TableBox, { width, depth }: { width: number; depth: number }, gap = 0, x = (box.minX + box.maxX) / 2): TableBox {
  return { minX: x - width / 2, maxX: x + width / 2, minZ: box.minZ - gap - depth, maxZ: box.minZ - gap }
}

/** A box brought onto the axis of a seat's frame (x = 0): as far to the left of it as to the right. What is placed from it, the plate of a seat above all, is then centred on the line of the seat, however the slant of the camera shifted the box of the cards that stand */
export function onAxis(box: TableBox): TableBox {
  const half = Math.max(-box.minX, box.maxX)
  return { ...box, minX: -half, maxX: half }
}

/** The smallest box that holds all of `boxes`, and `null` when there is none (a player with no cards has no box) */
export function joinBoxes(boxes: readonly (TableBox | null)[]): TableBox | null {
  let joined: TableBox | null = null
  for (const box of boxes) {
    if (!box) continue
    joined = joined ? { minX: Math.min(joined.minX, box.minX), maxX: Math.max(joined.maxX, box.maxX), minZ: Math.min(joined.minZ, box.minZ), maxZ: Math.max(joined.maxZ, box.maxZ) } : box
  }
  return joined
}

const corner = new Vector3()
const CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const

/** What `boxOfPoses` reads besides the cards */
export type BoxOptions = {
  /** The frame the poses are drawn in, as a `Zone` takes it: a layout drawn once and put where a player sits. Without it the poses are in the world */
  frame?: Spot
  /**
   * The camera's tilt in degrees from the vertical, as `CameraSettings.tilt`: the box is then what the camera sees of the cards and not only where they lie. A card that stands off the table (a hand that leans toward its player) hides the part of the table behind it as seen from
   * the camera, so its apparent footprint reaches farther from the viewer (toward the least z) by its height times the tangent of the tilt. Leave it out for cards that lie flat. The sideways slant of the view is left out: the camera is far enough for it to be small.
   */
  tilt?: number
}

/**
 * The box of the cards laid in `poses`: the four corners of every card, as its pose scales, turns and places it, so a card that stands up or leans over is boxed by what it covers of the table. With `tilt` it is boxed by what the camera sees of it. `null` for no card.
 */
export function boxOfPoses(poses: readonly Pose[], size: CardSize, { frame, tilt }: BoxOptions = {}): TableBox | null {
  const slant = tilt === undefined ? 0 : Math.tan((tilt * Math.PI) / 180)
  let box: TableBox | null = null
  for (const given of poses) {
    const pose = frame ? inFrame(frame, given) : given
    for (const [sx, sy] of CORNERS) {
      corner
        .set((sx * size.width) / 2, (sy * size.height) / 2, 0)
        .multiplyScalar(pose.scale)
        .applyQuaternion(pose.quaternion)
        .add(pose.position)
      const z = corner.z - corner.y * slant
      box = box
        ? { minX: Math.min(box.minX, corner.x), maxX: Math.max(box.maxX, corner.x), minZ: Math.min(box.minZ, z), maxZ: Math.max(box.maxZ, z) }
        : { minX: corner.x, maxX: corner.x, minZ: z, maxZ: z }
    }
  }
  return box
}

/**
 * The box of the cards laid in `poses`, in the frame of a seat: the poses are the ones a `Zone` takes with that `frame` (drawn in it, x to the right of the seat and the least z toward the middle of the table), and the box is in the frame too, so that the plate of a seat stands on the
 * side of the cards that faces the middle of the table whichever way the seat is turned. With `tilt`, the camera's tilt as `CameraSettings.tilt`, it is the box of what the camera sees, as for `boxOfPoses`: the part a card that stands off the table hides is the way the screen
 * shows it, which the frame turns with the seat. `null` for no card.
 */
export function frameBoxOfPoses(poses: readonly Pose[], size: CardSize, frame: Spot, { tilt }: { tilt?: number } = {}): TableBox | null {
  const slant = tilt === undefined ? 0 : Math.tan((tilt * Math.PI) / 180)
  const yaw = frame.yaw ?? 0
  // The screen's way up, the least world z, in the frame: a card raised by `y` shows `y * slant` farther up the screen
  const sin = Math.sin(yaw)
  const cos = Math.cos(yaw)
  let box: TableBox | null = null
  for (const pose of poses) {
    for (const [sx, sy] of CORNERS) {
      corner
        .set((sx * size.width) / 2, (sy * size.height) / 2, 0)
        .multiplyScalar(pose.scale)
        .applyQuaternion(pose.quaternion)
        .add(pose.position)
      const lift = corner.y * slant
      const x = corner.x + lift * sin
      const z = corner.z - lift * cos
      box = box ? { minX: Math.min(box.minX, x), maxX: Math.max(box.maxX, x), minZ: Math.min(box.minZ, z), maxZ: Math.max(box.maxZ, z) } : { minX: x, maxX: x, minZ: z, maxZ: z }
    }
  }
  return box
}

/** The world place of a point (`x`, `z`) drawn in the frame of a spot: it turns first, then moves, as `inFrame` does for a pose */
export function pointInFrame(frame: Spot, { x, z }: { x: number; z: number }): { x: number; z: number } {
  const yaw = frame.yaw ?? 0
  return { x: frame.x + x * Math.cos(yaw) + z * Math.sin(yaw), z: frame.z - x * Math.sin(yaw) + z * Math.cos(yaw) }
}

/** The four corners of a box drawn in the frame of a spot, in the world, going round: what a plate or an area covers of the table when its seat is turned */
export function cornersOfBox(box: TableBox, frame: Spot): { x: number; z: number }[] {
  return [
    { x: box.minX, z: box.minZ },
    { x: box.maxX, z: box.minZ },
    { x: box.maxX, z: box.maxZ },
    { x: box.minX, z: box.maxZ },
  ].map((point) => pointInFrame(frame, point))
}

/** The corners on the table of a box that is not in the frame of a seat (the middle of the table) */
export const worldQuad = (box: TableBox): { x: number; z: number }[] => cornersOfBox(box, { x: 0, z: 0, yaw: 0 })

/**
 * The mirror image of every corner of `shapes`, across the line from the viewer to the far side of the table, one point each. Given to `fitCamera` with the shapes themselves, the scene is as wide on one side of that line as on the other, so the middle of the table stays
 * in the middle of the window whatever lies in either half of it, and nothing is drawn where nothing is, which the platform's boxes would then be measured against.
 */
export const mirrorPoints = (shapes: readonly (readonly { x: number; z: number }[])[]): { x: number; z: number }[][] => shapes.flatMap((quad) => quad.map(({ x, z }) => [{ x: -x, z }]))

/** The middle of a box */
export const centreOf = (box: TableBox) => ({ x: (box.minX + box.maxX) / 2, z: (box.minZ + box.maxZ) / 2 })

/** A point on the table, in world units: x to the right, z toward the viewer */
export type Place = { x: number; z: number }

/** The least and the greatest of `polygon` along the axis (`ax`, `az`), which has a length of 1 */
function spanOn(polygon: readonly Place[], ax: number, az: number): [number, number] {
  let least = Infinity
  let greatest = -Infinity
  for (const point of polygon) {
    const along = point.x * ax + point.z * az
    if (along < least) least = along
    if (along > greatest) greatest = along
  }
  return [least, greatest]
}

/**
 * Whether two convex polygons on the table cover some of it together: the corners going round, as `cornersOfBox` gives them for a box in the frame of a seat. They are apart when a gap shows along the axis of a side of either, so a plate and a grid that are turned are told apart as they
 * are, not by the boxes that hold them. With `by`, polygons that are closer than that along such an axis count too: the clear space a layout keeps between two things (default 0: polygons that only touch do not overlap).
 */
export function polygonsOverlap(a: readonly Place[], b: readonly Place[], by = 0): boolean {
  for (const polygon of [a, b]) {
    for (let i = 0; i < polygon.length; i++) {
      const from = polygon[i]!
      const to = polygon[(i + 1) % polygon.length]!
      // the axis of a side is its normal, kept to a length of 1 so that `by` is in world units
      const nx = to.z - from.z
      const nz = from.x - to.x
      const length = Math.hypot(nx, nz)
      if (length === 0) continue
      const [a0, a1] = spanOn(a, nx / length, nz / length)
      const [b0, b1] = spanOn(b, nx / length, nz / length)
      if (a1 + by <= b0 || b1 + by <= a0) return false
    }
  }
  return true
}

/** Whether two boxes cover some of the table together. With `by`, boxes closer than that count too: the clear space a layout keeps between two things (default 0: boxes that only touch do not overlap) */
export function boxesOverlap(a: TableBox, b: TableBox, by = 0): boolean {
  return a.minX < b.maxX + by && b.minX < a.maxX + by && a.minZ < b.maxZ + by && b.minZ < a.maxZ + by
}

const seenCorner = new Vector3()

/**
 * The box of the table that the cards laid in `poses` cover as a camera whose eye stands at `eye` sees them, in the frame of a seat (as `frameBoxOfPoses`): each corner of each card is followed along the line from the eye onto the plane of the table at the height
 * `y`, so that an area lying on the table there (a `Hotspot`) is under the pointer wherever the card is seen. It is the exact form of `frameBoxOfPoses` with a `tilt`, which takes the camera's slant toward the far side of the table alone and not its
 * perspective: a card that stands on a seat at the side of the table is seen leaning outward, and the box of the tilt alone missed most of it (the opponents' hands of Trio, whose ends the pointer only found beside the fan). `null` for no card.
 */
export function seenBoxOfPoses(poses: readonly Pose[], size: CardSize, frame: Spot, eye: { x: number; y: number; z: number }, y = 0): TableBox | null {
  let box: TableBox | null = null
  for (const pose of poses) {
    for (const { x, z } of seenCornersOf(pose, size, frame, eye, y)) {
      box = box ? { minX: Math.min(box.minX, x), maxX: Math.max(box.maxX, x), minZ: Math.min(box.minZ, z), maxZ: Math.max(box.maxZ, z) } : { minX: x, maxX: x, minZ: z, maxZ: z }
    }
  }
  return box
}

/** The corners of a card laid in `pose` as a camera whose eye stands at `eye` sees them on the plane of the table at height `y`, in the frame of a seat, in the order of `CORNERS`; a corner as high as the eye or higher, which is never seen on the plane, is left out */
function seenCornersOf(pose: Pose, size: CardSize, frame: Spot, eye: { x: number; y: number; z: number }, y: number): { x: number; z: number }[] {
  const yaw = frame.yaw ?? 0
  const sin = Math.sin(yaw)
  const cos = Math.cos(yaw)
  const out: { x: number; z: number }[] = []
  for (const [sx, sy] of CORNERS) {
    seenCorner
      .set((sx * size.width) / 2, (sy * size.height) / 2, 0)
      .multiplyScalar(pose.scale)
      .applyQuaternion(pose.quaternion)
      .add(pose.position)
    // the corner in the world (the frame turns, then moves), then along the line from the eye down to the plane
    const wx = frame.x + seenCorner.x * cos + seenCorner.z * sin
    const wz = frame.z - seenCorner.x * sin + seenCorner.z * cos
    const drop = eye.y - seenCorner.y
    if (drop <= 1e-6) continue
    const t = (eye.y - y) / drop
    const hx = eye.x + (wx - eye.x) * t - frame.x
    const hz = eye.z + (wz - eye.z) * t - frame.z
    // back into the frame of the seat
    out.push({ x: hx * cos - hz * sin, z: hx * sin + hz * cos })
  }
  return out
}

/**
 * Where one card is seen on the plane of the table, in the frame of a seat: the rectangle that holds it, turned with the card (`yaw`, from the seat's x axis, as a `rotation-y`), its centre and its size along its own axes. Tighter than a box of the frame
 * for a card turned on the table: the cards of two hands side by side keep apart where their boxes would meet
 */
export type SeenCard = { x: number; z: number; width: number; depth: number; yaw: number }

/**
 * Each card laid in `poses` as a camera whose eye stands at `eye` sees it on the plane of the table at height `y`, in the frame of a seat (`seenBoxOfPoses`, card by card), each the rectangle turned with the foot of the card that holds what is seen of it, grown
 * by `padding` on every side: a `Hotspot` takes them as planes of their own (`more` of `hotspotOf`), so that the press finds a hand that stands wherever it is seen, and only there
 */
export function seenCardsOfPoses(poses: readonly Pose[], size: CardSize, frame: Spot, eye: { x: number; y: number; z: number }, y = 0, padding = 0): SeenCard[] {
  return poses.flatMap((pose): SeenCard[] => {
    const corners = seenCornersOf(pose, size, frame, eye, y)
    if (corners.length < 4) return []
    // along the foot of the card, from its left corner to its right one, and across it
    const [left, right] = [corners[0]!, corners[1]!]
    const length = Math.hypot(right.x - left.x, right.z - left.z)
    if (length < 1e-9) return []
    const u = { x: (right.x - left.x) / length, z: (right.z - left.z) / length }
    const v = { x: -u.z, z: u.x }
    const along = corners.map((c) => c.x * u.x + c.z * u.z)
    const across = corners.map((c) => c.x * v.x + c.z * v.z)
    const a = (Math.min(...along) + Math.max(...along)) / 2
    const b = (Math.min(...across) + Math.max(...across)) / 2
    return [{ x: a * u.x + b * v.x, z: a * u.z + b * v.z, width: Math.max(...along) - Math.min(...along) + 2 * padding, depth: Math.max(...across) - Math.min(...across) + 2 * padding, yaw: Math.atan2(-u.z, u.x) }]
  })
}

/** The four corners of a `SeenCard` on the table, in the world, going round: what it covers, for the tests that keep the areas of two seats apart */
export function cornersOfSeenCard(card: SeenCard, frame: Spot): Place[] {
  const u = { x: Math.cos(card.yaw), z: -Math.sin(card.yaw) }
  const v = { x: -u.z, z: u.x }
  return [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].map(([a, b]) => pointInFrame(frame, { x: card.x + (a! * card.width * u.x) / 2 + (b! * card.depth * v.x) / 2, z: card.z + (a! * card.width * u.z) / 2 + (b! * card.depth * v.z) / 2 }))
}
