import { setAsideAt } from "@timebomb/engine"
import {
  type Between,
  byPlayers,
  cornersOfBox,
  type Field,
  inFrame,
  joinBoxes,
  onAxis,
  onTable,
  type Plate,
  plateAbove,
  plateBoxOf,
  type Pose,
  type Quad,
  row,
  seatAt,
  shifted,
  type Spot,
  type TableBox,
} from "@pbgo/table"

/** A seat at the table: where the line of a player starts and the yaw that turns what lies in it to face the middle of the table, as the player who sits there sees it: the viewer's seat is at yaw 0, a seat across from them at π */
export type SeatSpot = Required<Spot>

/** A place on the table, in world units: x to the right, z toward the viewer */
export type Place = { x: number; z: number }

/** The width and height of a card of the game, in world units: the faces and the backs of Sanity are 330 by 600 (11:20) */
export const CARD = { width: 1.1, height: 2 }

/** The tilt of the camera from the vertical, in degrees (`CAMERA` of `camera.ts` stands at it) */
export const VIEW_TILT = 46

/** The fewest and the most players of a table (rulebook, pp. 8-9): the radii and the size of the cards are given at these two numbers and go between them in steps */
export const TABLE_PLAYERS: Between = [4, 8]

/** The most places a row holds: the five wires each player is dealt in the first round (p. 9); a round deals one fewer (p. 11) */
export const WIRES_MAX = 5

/**
 * The knobs of the layout, edited by the Layout folder of the debug panel (`scene.tsx` binds them with `useSettings`). Every player is one line along the axis of their seat, which faces the middle of the table: from the middle outward their plate (the
 * name and, at the end, their team; the wire cutters stand over it while they hold them, `turnMarker` of the seat), then their row of face-down wires, with their role card lying flat at its right. The ring is where each line starts, its outer end. In the middle of the table
 * lie the wires that were cut: the defusing wires found in a row of their own, against the number in play, and the others in a row of evenly spaced cards.
 */
export const LAYOUT_SETTINGS = {
  /** The ellipse the lines of the opponents start on, for a table of four and for a table of eight (in between, in steps). How far the camera stands is not a knob: it is fitted to the window (`fitCamera`) */
  radiusX4: 5.5,
  radiusX8: 10,
  radiusZ4: 6,
  radiusZ8: 7.5,
  /** The size of every card on the table, a share of the card of the game, for a table of four and for a table of eight: the rows, the role cards, the wires cut and the card set aside are all of one size, as at a real table */
  cardScale4: 0.72,
  cardScale8: 0.6,
  /** The gap between two places of a row, as a share of the width of a card: under 1 the wires of a row overlap, each showing enough of its back to be pressed */
  gap: 0.77,
  /** The clear space between the row and the role card that lies at its right, in world units */
  roleGap: 0.3,
  /** The middle of what lies in the middle of the table, along z: the middle of the ring, so that the seats at the viewer's left and right are level with it */
  middleZ: 0,
}

export const LAYOUT_FIELDS: Record<keyof typeof LAYOUT_SETTINGS, Field> = {
  radiusX4: ["ring radius x · 4 players", 3, 14, 0.05],
  radiusX8: ["ring radius x · 8 players", 3, 14, 0.05],
  radiusZ4: ["ring radius z · 4 players", 2, 12, 0.05],
  radiusZ8: ["ring radius z · 8 players", 2, 12, 0.05],
  cardScale4: ["card scale · 4 players", 0.3, 1.4, 0.01],
  cardScale8: ["card scale · 8 players", 0.3, 1.2, 0.01],
  gap: ["gap of a row (cards)", 0.5, 1.6, 0.01],
  roleGap: ["gap between row and role card", 0, 1, 0.01],
  middleZ: ["middle z", -4, 4, 0.05],
}

/** How finely the ring is walked to share it out (`anglesOf`): a step of a tenth of a degree */
const RING_STEPS = 3600

/**
 * The angles of the opponents of a table of `chairs` chairs, in degrees clockwise from the viewer's seat as the camera sees the table (0 is in front of the viewer, 90 on their left, 180 straight across, 270 on their right), from the viewer's left
 * round the far side to their right, on an ellipse of half-width `radiusX` and half-depth `radiusZ` (the angle of `seatAt`): the chairs share the ring out evenly by its length, the same distance along the ring between any two neighbours, the
 * viewer's chair included. On a round ring that is the same angle between any two; on an oval one the long sides hold more chairs than the ends, as at a real oval table. Whatever the oval, a table of four sits at its four sides: the viewer in front,
 * the others at their left, across and at their right (north, east, south and west); a spectator sits at the places of a table of one more chair, the chair in front being nobody's.
 */
export function anglesOf(chairs: number, radiusX = 1, radiusZ = 1): number[] {
  if (chairs < 2) return []
  // the length of the ring from the viewer's seat at every step, then the angle at which each share of it ends
  const along = [0]
  for (let k = 1; k <= RING_STEPS; k++) {
    const a = ((k - 0.5) * 2 * Math.PI) / RING_STEPS
    along.push(along[k - 1]! + Math.hypot(radiusX * Math.cos(a), radiusZ * Math.sin(a)) * ((2 * Math.PI) / RING_STEPS))
  }
  const total = along[RING_STEPS]!
  return Array.from({ length: chairs - 1 }, (_, i) => {
    const target = ((i + 1) * total) / chairs
    let k = 1
    while (along[k]! < target) k++
    const angle = ((k - 1 + (target - along[k - 1]!) / (along[k]! - along[k - 1]!)) * 360) / RING_STEPS
    // the quarters of a ring are its sides whatever its oval: the tiny error of the walk is not left on them
    return Math.abs(angle - Math.round(angle / 90) * 90) < 1e-6 ? Math.round(angle / 90) * 90 : angle
  })
}

/** The chairs of a table: its players, and one more for a spectator, who has none in front (the ring of `seats` is that of the table with one more player) */
export const chairsOf = (players: number, seated = true): number => (seated ? players : players + 1)

/** The chairs of the fullest table, for what is laid out for a table whose size is not said: the smallest cards */
const FULL_TABLE = TABLE_PLAYERS[1]

/** The size of every card that lies on a table of `chairs` chairs, smaller as the table fills (in steps from four chairs to eight) */
export const cardScaleOf = (chairs: number): number => byPlayers(chairs, [LAYOUT_SETTINGS.cardScale4, LAYOUT_SETTINGS.cardScale8], TABLE_PLAYERS)

/**
 * The seat of each player around the table: the viewer in front, the others on the ellipse of the table at the angles of `anglesOf` (the ring shared out evenly by its length), in turn order, clockwise from the viewer's left, each turned toward the middle (`seatAt` of the kit). A spectator
 * (`meId` null) sits at the places of a table with one more player, the chair in front being nobody's
 */
export function seats(ids: readonly string[], meId: string | null): Map<string, SeatSpot> {
  const R = LAYOUT_SETTINGS
  const viewer = ids.indexOf(meId ?? "")
  const chairs = chairsOf(ids.length, viewer >= 0)
  const radiusX = byPlayers(chairs, [R.radiusX4, R.radiusX8], TABLE_PLAYERS)
  const radiusZ = byPlayers(chairs, [R.radiusZ4, R.radiusZ8], TABLE_PLAYERS)
  const angles = anglesOf(chairs, radiusX, radiusZ)
  // the players after the viewer in turn order, then the ones before: the first sits on the viewer's left
  const order = viewer < 0 ? [...ids] : [...ids.slice(viewer + 1), ...ids.slice(0, viewer)]
  const spots = new Map<string, SeatSpot>(order.map((id, i): [string, SeatSpot] => [id, seatAt(angles[i]!, radiusX, radiusZ)]))
  // the viewer sits on the ring like the others, its first corner: in front, as far from the middle as the seat across
  if (viewer >= 0) spots.set(meId!, { x: 0, z: radiusZ, yaw: 0 })
  return new Map(ids.map((id): [string, SeatSpot] => [id, spots.get(id)!]))
}

/** Everything of one player on the table, in the frame of their seat (x to the right of the player who sits there, the least z toward the middle of the table) */
export type Line = {
  seat: SeatSpot
  viewer: boolean
  /** The size of the cards of the line, those of every card of the table */
  scale: number
  /** The room of the row of wires, five places wide whatever the round, so that nothing moves as a round deals fewer: on the axis, its foot at the seat */
  row: TableBox
  /** The role card, lying flat at the right of the row as the player who sits there reads it, `roleGap` clear of it: face up for the viewer, face down for the others until the end */
  role: TableBox
  /** The row and the role card together, on the axis: what the plate of the seat stands above (`above` of a `Seat`) */
  cards: TableBox
  /** Where the plate stands, from `plateAbove` of the kit, and what it covers */
  plate: Plate
  plateBox: TableBox
}

/** The gap between two places of a row whose cards are `scale` of the card of the game */
export const rowGap = (scale: number) => CARD.width * scale * LAYOUT_SETTINGS.gap

/** The line of the player in `seat` at a table of `chairs` chairs, whether they are the viewer or not: the same for both, the role card at the right of the row */
export function lineOf(seat: SeatSpot, viewer: boolean, chairs: number): Line {
  const R = LAYOUT_SETTINGS
  const scale = cardScaleOf(chairs)
  const cardWidth = CARD.width * scale
  const depth = CARD.height * scale
  const width = cardWidth + (WIRES_MAX - 1) * rowGap(scale)
  const rowBox: TableBox = { minX: -width / 2, maxX: width / 2, minZ: -depth, maxZ: 0 }
  const role: TableBox = { minX: rowBox.maxX + R.roleGap, maxX: rowBox.maxX + R.roleGap + cardWidth, minZ: -depth, maxZ: 0 }
  const cards = onAxis(joinBoxes([rowBox, role])!)
  const plate = plateAbove(cards)
  const plateBox = plateBoxOf(plate)
  return { seat, viewer, scale, row: rowBox, role, cards, plate, plateBox }
}

/** The line of every player, by id, for the seats of `seats` */
export function lines(ids: readonly string[], meId: string | null): Map<string, Line> {
  const ring = seats(ids, meId)
  const chairs = chairsOf(ids.length, ids.includes(meId ?? ""))
  return new Map(ids.map((id): [string, Line] => [id, lineOf(ring.get(id)!, id === meId, chairs)]))
}

/** The lines of a table of `n` players, in turn order from the viewer (the first is the viewer's), for the tests and the camera; a spectator (`seated` false) has no seat in front */
export function tableLines(n: number, seated = true): Line[] {
  const ids = Array.from({ length: n }, (_, i) => String(i))
  return [...lines(ids, seated ? "0" : null).values()]
}

/** The slots of the places of a row of `places`, face down, in the frame of the seat: a row centred on the axis in the room of the row, the first place dealt on the left, each a hair higher than the one before */
export function rowPoses(places: number, line: Pick<Line, "row" | "scale">): Pose[] {
  const z = (line.row.minZ + line.row.maxZ) / 2
  return row(places, { gap: rowGap(line.scale), z, face: "down", rise: 0.004, scale: line.scale })
}

/** Where the wires of a row lie once the game is over and they are turned face up: the same slots, face up */
export function rowFaces(places: number, line: Pick<Line, "row" | "scale">): Pose[] {
  const z = (line.row.minZ + line.row.maxZ) / 2
  return row(places, { gap: rowGap(line.scale), z, face: "up", rise: 0.004, scale: line.scale })
}

/** Where the role card of a player lies, at the right of their row: face up for the viewer and for everybody once the game is over, face down otherwise */
export function rolePose(line: Pick<Line, "role" | "scale">, face: "up" | "down"): Pose {
  return onTable((line.role.minX + line.role.maxX) / 2, (line.role.minZ + line.role.maxZ) / 2, { face, scale: line.scale })
}


/** The world pose of place `position` of a row of `places` in front of the player of `line`, face down: where a wire that is cut flies from */
export const placePose = (line: Line, places: number, position: number): Pose => inFrame(line.seat, rowPoses(places, line)[position] ?? rowPoses(1, line)[0]!)

/**
 * The middle of the table, in two lines with nothing under them (the table itself): on the far line the defusing wires found, in a row of their own, one slot for each defusing wire in play (as many as there are players, p. 9), with the count of them
 * against that number at its right (p. 10); on the near line, at 4 and 7 players, the role card set aside, face down (p. 8), then the other wires cut, the safe wires and the bomb, oldest first (pp. 10-11). Every card of the middle is a slot of one grid:
 * the cards stand side by side, the same clear space between any two, and the two lines start at the same left edge. A near line longer than its room closes up evenly rather than leave it.
 */
export const MIDDLE = {
  /** The clear space between two cards side by side, as a share of a card's width */
  clear: 0.16,
  /** How many cards the near line holds side by side before it closes up, at the least: it is as wide as the far line when that is wider */
  slots: 6,
  /** The clear space between the two lines, in world units */
  lineGap: 0.35,
  /** The clear space between the row of defusing wires and its count; the height of the count's figures and the width it is given */
  countGap: 0.3,
  countHeight: 0.5,
  countWidth: 1,
}

/** What lies in the middle of a table of `chairs` chairs and `players` players: where each thing is, in the world */
export type Middle = {
  scale: number
  /** The slots of the row of defusing wires: one for each defusing wire in play */
  defusing: Pose[]
  /** Where the count of the defusing wires found lies: the middle of the number */
  count: Place
  /** Where the role card set aside lies, face down until the end, and face up once everything is turned over: the first slot of the near line */
  aside: Pose
  asideUp: Pose
  /** The near line: its middle along z, the room it lies in along x, the distance between two slots side by side, and how many slots the card set aside takes before the wires cut (1 at 4 and 7 players, else 0) */
  spread: { z: number; minX: number; maxX: number; pitch: number; first: number }
  /** What the middle covers, both lines and the count */
  box: TableBox
}

/** The middle of a table of `players` players, `chairs` chairs (one more for a spectator) */
export function middleOf(players: number, chairs = chairsOf(players)): Middle {
  const M = MIDDLE
  const scale = cardScaleOf(chairs)
  const width = CARD.width * scale
  const depth = CARD.height * scale
  const pitch = width * (1 + M.clear)
  const z0 = LAYOUT_SETTINGS.middleZ
  // the far line, the defusing wires, and the near one, the wires cut, about the middle of the table
  const farZ = z0 - (depth + M.lineGap) / 2
  const nearZ = z0 + (depth + M.lineGap) / 2
  const rowWidth = width + (players - 1) * pitch
  const farWidth = rowWidth + M.countGap + M.countWidth
  const nearWidth = Math.max(width + (M.slots - 1) * pitch, rowWidth)
  // both lines start at one left edge, the whole of the middle centred on the axis of the table
  const left = -Math.max(farWidth, nearWidth) / 2
  const defusing = row(players, { gap: pitch, z: farZ, rise: 0.004, scale }).map((pose) => shifted(pose, { x: left + rowWidth / 2 }))
  const count = { x: left + rowWidth + M.countGap + M.countWidth / 2, z: farZ }
  const aside = onTable(left + width / 2, nearZ, { face: "down", scale })
  const asideUp = onTable(left + width / 2, nearZ, { scale })
  const spread = { z: nearZ, minX: left, maxX: left + nearWidth, pitch, first: setAsideAt(players) > 0 ? 1 : 0 }
  const box = { minX: left, maxX: left + Math.max(farWidth, nearWidth), minZ: farZ - depth / 2, maxZ: nearZ + depth / 2 }
  return { scale, defusing, count, aside, asideUp, spread, box }
}

/**
 * The slots of the wires cut, oldest first, after the card set aside when there is one: side by side, a card's width and the clear space of the middle apart, each a hair higher than the one before; past the room of the line they close up evenly, so
 * that the line never leaves its room and the last one cut is whole at its right end
 */
export function spreadPoses(n: number, middle: Middle): Pose[] {
  const { spread } = middle
  const width = CARD.width * middle.scale
  const total = n + spread.first
  const room = spread.maxX - spread.minX - width
  const step = total > 1 ? Math.min(spread.pitch, room / (total - 1)) : 0
  const start = spread.minX + width / 2
  return Array.from({ length: n }, (_, i) => onTable(start + (i + spread.first) * step, spread.z, { y: 0.02 + i * 0.004, scale: middle.scale }))
}

/** Where the wires are dealt from, and gathered to: above the middle of the table, face down, the size of every card of a table of `chairs` chairs */
export function dealtFrom(chairs = FULL_TABLE): Pose {
  return onTable(0, LAYOUT_SETTINGS.middleZ, { y: 1.6, face: "down", scale: cardScaleOf(chairs) })
}

/** Where the role cards are dealt from: the same place */
export const rolesFrom = dealtFrom

/** The corners on the table of a box drawn in the frame of a seat, going round: what the camera has to bring into the window, and what the tests lay over one another */
export const quadOf = (box: TableBox, seat: Spot): Quad => cornersOfBox(box, seat)

/** The corners of a box of the world */
const worldQuad = (box: TableBox): Quad => cornersOfBox(box, { x: 0, z: 0, yaw: 0 })

/**
 * Where things stand on a table of `n` players, as the shapes they cover on it: for each seat its plate, its row (all the room it may take), and its role card at the right of the row, and the middle. The viewer is the first seat; a spectator (`seated` false) has none.
 */
export function tableShapes(n: number, seated = true): { name: string; shape: Quad }[] {
  const chairs = chairsOf(n, seated)
  const shapes: { name: string; shape: Quad }[] = []
  tableLines(n, seated).forEach((line, i) => {
    shapes.push({ name: `plate of seat ${i}`, shape: quadOf(line.plateBox, line.seat) })
    shapes.push({ name: `row of seat ${i}`, shape: quadOf(line.row, line.seat) })
    shapes.push({ name: `role card of seat ${i}`, shape: quadOf(line.role, line.seat) })
  })
  return [...shapes, { name: "middle", shape: worldQuad(middleOf(n, chairs).box) }]
}

/** The mirror image of every corner of the shapes of the table, one point each: a point has no area, so the platform's boxes never count it as covered, and the table then reaches as far to the left as to the right, so that the camera stands across it */
function mirrorPoints(shapes: readonly Quad[]): Quad[] {
  return shapes.flatMap((quad) => quad.map(({ x, z }) => [{ x: -x, z }]))
}

/** What the camera centres the window on (`fitCamera`): the plate, the row and the role card of every seat and the middle, and the mirror image of the corners of all of it */
export function seenQuads(n: number, seated = true): Quad[] {
  const shapes = tableShapes(n, seated).map(({ shape }) => shape)
  return [...shapes, ...mirrorPoints(shapes)]
}

/** Everything the camera has to bring into the window */
export const tableQuads = (n: number, seated = true): Quad[] => seenQuads(n, seated)

/** A card of the middle shifted up a hair over the table */
export const lift = (pose: Pose): Pose => shifted(pose, { y: 0.02 })
