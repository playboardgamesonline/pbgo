import { TARGET } from "@schadenfreude/engine"
import type { Space, TableBox } from "@pbgo/table"

/** The picture of the score track, in pixels: what the places below are measured on */
const PICTURE = { width: 361, height: 822 }

/** The proportions of the track, width over height */
export const TRACK_ASPECT = PICTURE.width / PICTURE.height

/** The side of a printed space, a share of the width of the track */
export const SPACE_SHARE = 55 / PICTURE.width

/** The middle of each printed space, from 1 to 40, then the space of the totals beyond (41+), in pixels of the picture: a stair of five, then lines of five that climb the tower, one to the right and the next to the left */
const line = (y: number, xs: readonly number[], end: readonly [number, number]) => [...xs.map((x) => [x, y] as const), end]
const RIGHT = [62, 119, 177, 235]
const LEFT = [279, 221, 163, 105]
const PRINTED: readonly (readonly [x: number, y: number])[] = [
  ...[[249, 714], [191, 694], [163, 636], [105, 608], [48, 591]].map(([x, y]) => [x!, y!] as const),
  ...line(533, RIGHT, [293, 516]),
  ...line(459, LEFT, [48, 442]),
  ...line(384, RIGHT, [293, 367]),
  ...line(310, LEFT, [48, 293]),
  ...line(235, RIGHT, [293, 218]),
  ...line(161, LEFT, [48, 144]),
  ...line(86, RIGHT, [293, 69]),
  [321, 782],
]

/** The dark ground at the foot of the tower, where the markers stand in a row before their first point: the track has no space 0. The first of them, and the step to the next */
const GROUND = { x: 33, y: 790, step: 48 }

/**
 * The spaces of the track in `box`, where it lies on its side, the foot of the tower at the left and its top at the right, the start first, so that the space of a total is its number; the last is the 41+. Each player has a start of their own on the ground, by `seat`
 */
export function trackSpaces(box: TableBox, seat = 0): Space[] {
  const scale = (box.maxZ - box.minZ) / PICTURE.width
  const start = [GROUND.x + seat * GROUND.step, GROUND.y] as const
  return [start, ...PRINTED].map(([x, y]) => ({ x: box.maxX - y * scale, z: box.minZ + x * scale, yaw: 0 }))
}

/** The space of a total: its own up to the 40 printed on the track, whatever the target of the table, the last one beyond */
export const spaceOf = (total: number) => Math.min(Math.max(0, total), TARGET + 1)

/** Which of the markers that share its space each marker is, in seat order, and how many they are. A start is not shared */
export function sharing(totals: readonly number[]): { slot: number; of: number }[] {
  const spaces = totals.map(spaceOf)
  return spaces.map((space, i) => (space === 0 ? { slot: 0, of: 1 } : { slot: spaces.slice(0, i).filter((other) => other === space).length, of: spaces.filter((other) => other === space).length }))
}
