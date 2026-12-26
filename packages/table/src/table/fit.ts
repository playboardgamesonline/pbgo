import { INFO_MOMENT } from "@pbgo/core/lib/info-moment"
import { playerRows } from "@pbgo/core/lib/player-columns"
import { aspectScale, type CameraSettings } from "./camera"

const RAD = Math.PI / 180

/** The size of the part of the window a board is centred in, in pixels, and how much of its right the column of information covers (`rail`: the table is centred in the whole of it and kept clear of the column; absent or 0: none, the information is in the corners, over the board) */
export type Viewport = { width: number; height: number; rail?: number }

/** A rectangle of the window, in pixels from its top left corner */
export type Rect = { left: number; top: number; right: number; bottom: number }

/** A point of the table, on the ground: `x` across, `z` toward the viewer */
export type Ground = { x: number; z: number }

/** A shape lying on the table, by its corners: a box of the table, turned as it is */
export type Quad = readonly Ground[]

/**
 * What the platform draws over a board, in pixels from the edges of the window: at the top left the log of the turns (its box is 512 px wide but the text fills what the longest line needs, so 320 px is the room kept for it), and at the top right the menu
 * button and, under it, the list of the players: a title with its hairline (the `padding`) and a row for each, or for each two or three of a large table (the `row`, `playerRows`). Measured on the HUD of `@pbgo/core`, which a board does not own: when the HUD changes, these numbers change with it, for every game at once.
 */
export const PLATFORM_HUD = {
  ticker: { left: 24, top: 20, width: 320, height: 300 },
  column: { right: 24, width: 240, top: 108, row: 40, padding: 27 },
  /** What the list of the players itself takes of the column in a corner of a phone, for the near camera, which only keeps clear of what is really there: its width, how much wider the brace and the score of a team make it, where its first row starts and how high a row is */
  list: { width: 128, shared: 52, top: 114, row: 34 },
  /** The message box at the bottom right, the form of the chat of the table: 352 wide and 42 high, 20 from the right and from the bottom (the messages that come up over it, and the box when the social panel is open and it steps aside, are not kept clear of) */
  chat: { right: 20, width: 352, bottom: 20, height: 42 },
  /** The air kept round those boxes, and round the window */
  gap: 12,
}

/** The air a board keeps over and under its table, as a share of the height of the window (`FitOptions.air`): the seat across and the viewer's own cards do not touch the top and the bottom of the window */
export const TABLE_AIR = 0.07

/**
 * The near camera of the card games (the owner's choice, 2026-12-13: big cards first): the air a board keeps round what is seen, as a share of the window's smaller side and over and under it as a share of its height. A board that takes it fits what is seen and
 * nothing else: no `reach` and no `avoid` of the platform's boxes, so the edges of its table may pass under them
 */
export const NEAR_CAMERA = { gap: 0.07, air: 0.1, dodgeUnit: 0.045, shift: 0.09 }

/**
 * The band at the top of the window that a board may keep clear for the moments of information (`INFO_MOMENT.top` is their middle, so twice it is their foot), as a share of the window's height (`FitOptions.headroom`): the cards across the table stand
 * under the notices instead of behind them (the owner, 2026-12-21, Hanabi)
 */
export const NOTICE_ROOM = INFO_MOMENT.top * 2

/** The room the list of the players takes over the board of a phone or a narrow window, where it stands in the corner (`PLATFORM_HUD.list`, measured on it like the rest); none where the column of information holds it. `teams` is how many scores several players have together (`view.sharedScores`): 1 for a table that plays on one side */
export function playersBox({ width, rail = 0 }: Viewport, players: number, teams = 0): Rect[] {
  if (rail > 0) return []
  const { column, list, gap } = PLATFORM_HUD
  return [{ left: width - column.right - list.width - (teams > 0 ? list.shared : 0) - gap, top: 0, right: width, bottom: list.top + list.row * (playerRows(players, false) + Math.max(0, teams - 1)) + gap }]
}

/**
 * The `gap` and `air` of the near camera for a window (`NEAR_CAMERA`). Given how many `players` sit at the table (and how many `teams` share a score), it also keeps what is seen out from under their list on a phone (`playersBox`): the table stands a little to the left there, by `NEAR_CAMERA.shift` of the width at the most, and is made smaller, down to `NEAR_CAMERA.dodgeUnit`. Every new game gives them
 */
export const nearFit = (viewport: Viewport, players?: number, teams = 0): Pick<FitOptions, "gap" | "air" | "avoid" | "coverage" | "clearReach" | "shift" | "dodgeUnit" | "leastUnit"> & { gap: number; air: number } => ({
  gap: NEAR_CAMERA.gap * Math.min(viewport.width, viewport.height),
  air: NEAR_CAMERA.air,
  ...(players !== undefined && !viewport.rail && { avoid: playersBox(viewport, players, teams), coverage: 0, clearReach: true, shift: NEAR_CAMERA.shift * viewport.width, dodgeUnit: NEAR_CAMERA.dodgeUnit * viewport.height, leastUnit: NEAR_CAMERA.dodgeUnit * viewport.height }),
})

/** The boxes of the platform over a window, for a table of `players` players: the log of the turns, the list of the players and the message box. What `FitOptions.avoid` is for */
export function hudBoxes({ width, height, rail = 0 }: Viewport, players: number): Rect[] {
  // The column of information holds all three, beside the board
  if (rail > 0) return []
  const { ticker, column, chat, gap } = PLATFORM_HUD
  return [
    { left: 0, top: 0, right: ticker.left + ticker.width + gap, bottom: ticker.top + ticker.height + gap },
    { left: width - column.right - column.width - gap, top: 0, right: width, bottom: column.top + column.row * playerRows(players, false) + column.padding + gap },
    { left: width - chat.right - chat.width - gap, top: height - chat.bottom - chat.height - gap, right: width, bottom: height },
  ]
}

/**
 * Where a point of the table, on the ground at (x, z), falls in the window for a camera that looks at (tx, tz) from `d` away, tilted by `tilt` and straight in front of the table (no turn). For a point on the ground the projection comes to this: its depth is
 * `d` less how far past the target it lies along the line of sight, and its height on the screen follows how far past the target it lies on the ground. The camera has no turn here: a table is seen from its own side.
 */
function screenOf({ x, z }: Ground, d: number, tx: number, tz: number, { tilt, fov }: CameraSettings, { width, height }: Viewport): [number, number] {
  const t = tilt * RAD
  const half = Math.tan((fov * RAD) / 2)
  const depth = d - (z - tz) * Math.sin(t)
  return [width / 2 + ((x - tx) / (depth * half * (width / height))) * (width / 2), height / 2 + (((z - tz) * Math.cos(t)) / (depth * half)) * (height / 2)]
}

/** The smallest rectangle of the window that holds a shape lying on the table, for a camera that stands `d` away looking at (tx, tz) */
export function windowRectOf(quad: Quad, d: number, tx: number, tz: number, camera: CameraSettings, viewport: Viewport): Rect {
  const points = quad.map((corner) => screenOf(corner, d, tx, tz, camera, viewport))
  const xs = points.map(([x]) => x)
  const ys = points.map(([, y]) => y)
  return { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) }
}

const area = (a: Rect) => (a.right - a.left) * (a.bottom - a.top)
/** The area two rectangles have in common */
const common = (a: Rect, b: Rect) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))
const within = (a: Rect, room: Rect) => a.left >= room.left - 1e-9 && a.right <= room.right + 1e-9 && a.top >= room.top - 1e-9 && a.bottom <= room.bottom + 1e-9
const unionOf = (rects: readonly Rect[]): Rect => ({
  left: Math.min(...rects.map((r) => r.left)),
  top: Math.min(...rects.map((r) => r.top)),
  right: Math.max(...rects.map((r) => r.right)),
  bottom: Math.max(...rects.map((r) => r.bottom)),
})

export type FitOptions = {
  /** What the player has to see, as shapes on the table. The scene is centred on them: the middle of the smallest rectangle that holds them is the middle of the window */
  seen: readonly Quad[]
  /** What has to be in the window too, without weighing on the centre: what is pressed but not drawn, or reaches a little past what is seen */
  reach?: readonly Quad[]
  /** What the platform draws over the window (`hudBoxes`): the camera stands back until they cover little of what is seen (`coverage`), but not so far that the cards get small (`dodgeUnit`) */
  avoid?: readonly Rect[]
  /** The most of any one thing that is seen that the boxes of `avoid` may cover, as a share of its area (default 0.04): a corner of a card under a box is not worth a smaller table, a name under it is */
  coverage?: number
  /** What is in `reach` is kept out from under the boxes of `avoid` too (default false): the hands of the other players, which are drawn */
  clearReach?: boolean
  /** How far to the left of the middle of the window the table may stand, in pixels, when that lets it be larger beside the boxes of `avoid` (default 0: always in the middle) */
  shift?: number
  /** The smallest the table may be made, in pixels for a unit of the table at the point the camera looks at, only to get out from under the boxes of `avoid` (default 6.5 % of the height of the window). Past it the table stays in the middle and big, and the boxes cover what they cover */
  dodgeUnit?: number
  /** The air kept between the table and the edge of the window, in pixels (default `PLATFORM_HUD.gap`) */
  gap?: number
  /** The air kept between the table and the top and the bottom of the window, as a share of its height, when it is more than `gap` (default 0: `gap` alone). A table that fills the window from edge to edge looks pressed against them: `TABLE_AIR` keeps it off */
  air?: number
  /** The band at the top of the window kept clear of the table, as a share of its height, when it is more than `air` (default 0): the table is centred in the room under it, not in the window. `NOTICE_ROOM` keeps the moments of information clear */
  headroom?: number
  /** The nearest the camera may stand, so that a table in a big window does not fill it with a few huge cards (default 13) */
  nearest?: number
  /** The least a unit of the table may be at the point the camera looks at, in pixels: below it the cards of an opponent are too small to read (default 38) */
  leastUnit?: number
}

export type Fit = {
  /** The camera that was asked for, with the `distance` and the target worked out */
  camera: CameraSettings
  /** All of the table (what is seen and what is reached) is in the window */
  fits: boolean
  /** Nothing that is seen is covered by the boxes of `avoid` more than `coverage` allows */
  clear: boolean
  /** The largest share of any one thing that is seen that the boxes of `avoid` cover, from 0 to 1 */
  covered: number
}

/** How far the target may lie off the middle of the table, in world units, in either direction */
const REACH = 8

/**
 * The target that puts the middle of `seen` in the middle of the window for a camera that stands `d` away: the height of the middle only follows how far the target is along the ground (the table moves up as the target goes toward the far side), and its
 * place across only follows the target across, so each is a search for the zero of a number that always goes the same way.
 */
function centreOn(seen: readonly Quad[], d: number, base: CameraSettings, viewport: Viewport, room: Rect, aside: number, turns: number): [number, number] {
  const middle = (tx: number, tz: number): [number, number] => {
    const rect = unionOf(seen.map((quad) => windowRectOf(quad, d, tx, tz, base, viewport)))
    return [(rect.left + rect.right) / 2, (rect.top + rect.bottom) / 2]
  }
  const zero = (lo: number, hi: number, error: (value: number) => number) => {
    if (error(lo) <= 0) return lo
    if (error(hi) >= 0) return hi
    let [a, b] = [lo, hi]
    for (let i = 0; i < turns; i++) {
      const m = (a + b) / 2
      if (error(m) > 0) a = m
      else b = m
    }
    return (a + b) / 2
  }
  const tz = zero(base.targetZ - REACH, base.targetZ + REACH, (value) => middle(base.targetX, value)[1] - (room.top + room.bottom) / 2)
  const tx = zero(base.targetX - REACH, base.targetX + REACH, (value) => middle(value, tz)[0] - (viewport.width / 2 - aside))
  // A table made the same on both sides is centred across by its own symmetry: no target a hair off it
  return [Math.abs(tx - base.targetX) < 1e-7 ? base.targetX : tx, tz]
}

/**
 * The camera for a window: the nearest that has the whole table in it, with the scene always in the middle. The middle of what is seen is the middle of the window, whatever the window, the number of seats or what the platform draws over it: the camera
 * only stands farther when the table does not fit, never off to a side unless it is let to (`shift`, the near camera of a phone). It also stands farther to get out from under the platform's boxes (`avoid`), while they cover more than `coverage` of any one thing that is seen, but never so far that a unit of the table is
 * smaller than `dodgeUnit` for that alone: in a small window the boxes cover a corner of a table in the middle rather than a table made small to be clear of them. If the table does not fit even at the farthest distance that still reads (`leastUnit`), it is
 * kept there, in the middle (`fits` is false). Keeps the tilt, the turn and the field of view of `base`.
 *
 * The rig of the table backs the camera off on a window narrower than 16:10 (`aspectScale`): the distances worked out here are where the camera really stands, and the `distance` of the camera given back is that divided by it. Pure: the same window gives
 * the same camera.
 */
export function fitCamera(
  viewport: Viewport,
  base: CameraSettings,
  { seen, reach = [], avoid = [], coverage = 0.04, clearReach = false, shift = 0, dodgeUnit = viewport.height * 0.065, gap = PLATFORM_HUD.gap, air = 0, headroom = 0, nearest = 13, leastUnit = 38 }: FitOptions,
): Fit {
  const edge = Math.max(gap, air * viewport.height)
  const right = viewport.rail ? Math.max(gap, viewport.rail + PLATFORM_HUD.gap) : gap
  const room: Rect = { left: gap, top: Math.max(edge, headroom * viewport.height), right: viewport.width - right, bottom: viewport.height - edge }
  const half = Math.tan((base.fov * RAD) / 2)
  const scale = aspectScale(viewport.width / viewport.height)
  const farthest = Math.max(nearest, viewport.height / 2 / (leastUnit * half))
  // The distance at which a unit of the table is `dodgeUnit` wide: no farther than this to get out from under the platform's boxes
  const dodgeLimit = Math.min(farthest, Math.max(nearest, viewport.height / 2 / (dodgeUnit * half)))
  const quads = [...seen, ...reach]
  /** How far to the left of the middle the table stands (`shift`). A camera that may stand aside is looked for several times, so each search stops at a thousandth of the way: a phone does not wait for it */
  let aside = 0
  const placeAt = (d: number) => {
    const [tx, tz] = centreOn(seen, d, base, viewport, room, aside, shift > 0 ? 26 : 42)
    return { d, tx, tz }
  }
  /** The table at a distance, centred: whether all of it is in the window, and the share of what is seen that the platform's boxes cover */
  const look = (d: number) => {
    const { tx, tz } = placeAt(d)
    const inside = quads.every((quad) => within(windowRectOf(quad, d, tx, tz, base, viewport), room))
    const rects = (clearReach ? quads : seen).map((quad) => windowRectOf(quad, d, tx, tz, base, viewport))
    // the worst of the things that are seen, not their sum: a plate half under a box is a name lost, whatever the size of the rest
    const covered = rects.reduce((worst, rect) => Math.max(worst, area(rect) > 0 ? Math.min(1, avoid.reduce((over, box) => over + common(rect, box), 0) / area(rect)) : 0), 0)
    return { inside, covered }
  }
  /** The nearest distance for which `ok` holds, a table only ever getting smaller, and further from the corners, as the camera backs off. Null when it holds at none up to `limit` */
  const nearestThat = (ok: (seen: ReturnType<typeof look>) => boolean, limit: number, turns = shift > 0 ? 14 : 30): number | null => {
    if (!ok(look(limit))) return null
    if (ok(look(nearest))) return nearest
    let [near, far] = [nearest, limit]
    for (let i = 0; i < turns; i++) {
      const mid = (near + far) / 2
      if (ok(look(mid))) far = mid
      else near = mid
    }
    return far
  }
  const insideAt = nearestThat((it) => it.inside, farthest)
  const result = (d: number): Fit => {
    const { tx, tz } = placeAt(d)
    const { inside, covered } = look(d)
    return { camera: { ...base, distance: d / scale, targetX: tx, targetZ: tz }, fits: inside, clear: covered <= coverage + 1e-9, covered }
  }
  // Not in the window at any distance that reads: the farthest, in the middle
  if (insideAt === null) return result(farthest)
  const clear = (it: ReturnType<typeof look>) => it.inside && it.covered <= coverage + 1e-9
  let clearAt = nearestThat(clear, dodgeLimit)
  // A little to the left when the table is larger there, as few pixels as it takes: a step is kept only for a table 2 % larger
  if (shift > 0 && clearAt !== insideAt) {
    let best = { aside: 0, d: clearAt ?? Infinity }
    for (let step = 1; step <= SHIFT_STEPS; step++) {
      aside = (shift * step) / SHIFT_STEPS
      // asked first where the table is that much larger, so that a step that is no help costs one look; a hundredth of the way is near enough for the rest
      const d = nearestThat(clear, Math.min(dodgeLimit, best.d * 0.98), 8)
      if (d !== null) best = { aside, d }
    }
    aside = best.aside
    if (best.aside > 0) clearAt = best.d
  }
  // Out from under the boxes when that costs no more than `dodgeUnit`; otherwise as near as the window allows, and no farther than `dodgeUnit` for the boxes' sake
  return result(clearAt ?? Math.max(insideAt, dodgeLimit))
}

/** In how many steps the camera tries to stand the table to the left (`FitOptions.shift`) */
const SHIFT_STEPS = 4

/** How much wider than the room beside the column a table framed with air at its sides may be taken to be (`clearScale`) */
const COLUMN_AIR = 1.08

/**
 * How much farther a camera whose distance a board sets itself, and does not fit (`fitCamera`), has to stand for a table framed for 1.6 to be clear of the column of information: the rig backs it off for the window alone, not for what the column covers of its
 * right. The air the framing leaves at the sides is not kept beside the column, which has its own (`COLUMN_AIR`). 1 for a window with no column
 */
export const clearScale = ({ width, height, rail = 0 }: Viewport): number =>
  rail > 0 ? Math.max(1, aspectScale(((width - 2 * rail) * COLUMN_AIR) / height) / aspectScale(width / height)) : 1

/** How far the camera really stands for a window: the `distance` of its settings, backed off by the rig on a narrow window */
export const standingDistance = (camera: CameraSettings, { width, height }: Viewport) => camera.distance * aspectScale(width / height)

/** The corners of a shape lying on the table as the window shows them, in pixels, for a camera worked out by `fitCamera` */
export function screenQuad(quad: Quad, camera: CameraSettings, viewport: Viewport): [number, number][] {
  const d = standingDistance(camera, viewport)
  return quad.map((corner) => screenOf(corner, d, camera.targetX, camera.targetZ, camera, viewport))
}

const segmentDistance = ([px, py]: [number, number], [ax, ay]: [number, number], [bx, by]: [number, number]) => {
  const [dx, dy] = [bx - ax, by - ay]
  const t = dx === 0 && dy === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy))
}

const inside = ([px, py]: [number, number], polygon: readonly [number, number][]) => {
  let odd = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i]!
    const [xj, yj] = polygon[j]!
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) odd = !odd
  }
  return odd
}

/** The empty room between two shapes in the window, in pixels: 0 when they touch or overlap */
function polygonGap(a: readonly [number, number][], b: readonly [number, number][]): number {
  if (a.some((point) => inside(point, b)) || b.some((point) => inside(point, a))) return 0
  let least = Infinity
  for (const [p, q] of [
    [a, b],
    [b, a],
  ] as const) {
    for (const point of p) for (let i = 0; i < q.length; i++) least = Math.min(least, segmentDistance(point, q[i]!, q[(i + 1) % q.length]!))
  }
  return least
}

/**
 * The empty room on the screen between two groups of shapes lying on the table (a player's cards and plate, the middle of the table), in pixels, for a camera worked out by `fitCamera`: the nearest two of their shapes come. What a board measures to keep
 * the room between the viewer and the middle and between the middle and every other player even on the screen, where the perspective makes the far side smaller (the owner, 2026-12-16: no odd gaps round the middle)
 */
export function screenGap(a: readonly Quad[], b: readonly Quad[], camera: CameraSettings, viewport: Viewport): number {
  const sa = a.map((quad) => screenQuad(quad, camera, viewport))
  const sb = b.map((quad) => screenQuad(quad, camera, viewport))
  return Math.min(...sa.flatMap((p) => sb.map((q) => polygonGap(p, q))))
}
