import {
  type Between,
  boxAbove,
  boxOfRect,
  byPlayers,
  cornersOfBox,
  type Field,
  frameBoxOfPoses,
  HELD_FAN_SETTINGS,
  heldFan,
  heldLeftPose,
  heldShadow,
  inFrame,
  joinBoxes,
  onAxis,
  onTable,
  type Plate,
  plateAbove,
  plateBoxOf,
  type Pose,
  pointInFrame,
  type Quad,
  row,
  SCREEN_HAND_SETTINGS,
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

/** The tilt of the camera from the vertical, in degrees (`CAMERA` of `camera.ts` stands at it): a card that stands (the role card an opponent holds) is seen where the table lies `height × tan(tilt)` farther from the camera */
export const VIEW_TILT = 46

/** The fewest and the most players of a table (rulebook, pp. 8-9): the radii and the size of the cards are given at these two numbers and go between them in steps */
export const TABLE_PLAYERS: Between = [4, 8]

/** The most places a row holds: the five wires each player is dealt in the first round (p. 9); a round deals one fewer (p. 11) */
export const WIRES_MAX = 5

/**
 * The knobs of the layout, edited by the Layout folder of the debug panel (`scene.tsx` binds them with `useSettings`). Every player is one line along the axis of their seat, which faces the middle of the table: from the middle outward their plate (the
 * name and, at the end, their team), their row of face-down wires and, at the foot, the role card they hold with the wire cutters beside it when they hold them. The ring is where each line starts, its outer end. In the middle of the table lies the mat,
 * with the wires that were cut: the defusing wires found in a row of their own, against the number in play, and the others in a spread.
 */
export const LAYOUT_SETTINGS = {
  /** The ellipse the lines of the opponents start on, for a table of four and for a table of eight (in between, in steps). How far the camera stands is not a knob: it is fitted to the window (`fitCamera`) */
  radiusX4: 7,
  radiusX8: 10.25,
  radiusZ4: 7.5,
  radiusZ8: 8.75,
  /** How far toward the viewer the foot of their own line lies (their role card is held on the screen, so the foot is where it would lie) */
  viewerZ: 5.8,
  /** The size of every card on the table, a share of the card of the game, for a table of four and for a table of eight: the rows, the role cards the opponents hold, the wires cut and the card set aside are all of one size, as at a real table */
  cardScale4: 0.72,
  cardScale8: 0.56,
  /** The gap between two places of a row, as a share of the width of a card: under 1 the wires of a row overlap, each showing enough of its back to be pressed */
  gap: 0.77,
  /** The clear space between the row and the role card held at the foot of the line, in world units */
  blockGap: 0.26,
  /** The wire cutters token beside the role card at the foot of the line: its width, in cards of the table (1 is a card's width), and the clear space between it and the role card, in world units */
  cuttersWidth: 1.15,
  cuttersGap: 0.15,
  /** The middle of the mat along z: a little beyond the middle of the table, away from the viewer, whose own line takes the room in front */
  middleZ: -1.4,
}

export const LAYOUT_FIELDS: Record<keyof typeof LAYOUT_SETTINGS, Field> = {
  radiusX4: ["ring radius x · 4 players", 3, 14, 0.05],
  radiusX8: ["ring radius x · 8 players", 3, 14, 0.05],
  radiusZ4: ["ring radius z · 4 players", 2, 12, 0.05],
  radiusZ8: ["ring radius z · 8 players", 2, 12, 0.05],
  viewerZ: ["viewer line z", 0, 12, 0.05],
  cardScale4: ["card scale · 4 players", 0.3, 1.4, 0.01],
  cardScale8: ["card scale · 8 players", 0.3, 1.2, 0.01],
  gap: ["gap of a row (cards)", 0.5, 1.6, 0.01],
  blockGap: ["gap between row and role card", 0, 1, 0.01],
  cuttersWidth: ["wire cutters width (cards)", 0.4, 2.5, 0.01],
  cuttersGap: ["wire cutters gap", 0, 1, 0.01],
  middleZ: ["middle z", -4, 4, 0.05],
}

/**
 * Where the opponents sit, in degrees clockwise from the viewer's seat as the camera sees the table (0 is in front of the viewer, 90 on their left, 180 straight across), for a table of each number of chairs: the angles of the left half, from the
 * viewer's left toward the far side; the right half mirrors them, and an odd number of opponents puts one across. They are the game's own and not spread evenly (`seats` of the kit): every wire of a row is a control, so no row may lie in the upper
 * corners of a window, where the platform draws the history of the ticker and the list of the players over the table (`overTable` of `camera.ts`), and the seats keep to the sides and to the middle of the far side. A spectator sits at the places of a
 * table of one more chair, the chair in front being nobody's, so nine is given too.
 */
export const OPPONENT_ANGLES: Readonly<Record<number, readonly number[]>> = {
  4: [64],
  5: [53, 155],
  6: [49, 154],
  7: [36, 72, 156],
  8: [38, 68, 148],
  9: [38, 64, 134, 164],
}

/** The angles of the opponents of a table of `chairs` chairs, from the viewer's left round the far side to their right: the left half, the seat across when there is an odd number of them, and the left half mirrored */
export function anglesOf(chairs: number): number[] {
  const left = OPPONENT_ANGLES[Math.min(TABLE_PLAYERS[1] + 1, Math.max(TABLE_PLAYERS[0], chairs))] ?? []
  const across = (chairs - 1) % 2 === 1 ? [180] : []
  return [...left, ...across, ...[...left].reverse().map((angle) => 360 - angle)]
}

/** The chairs of a table: its players, and one more for a spectator, who has none in front (the ring of `seats` is that of the table with one more player) */
export const chairsOf = (players: number, seated = true): number => (seated ? players : players + 1)

/** The chairs of the fullest table, for what is laid out for a table whose size is not said: the smallest cards */
const FULL_TABLE = TABLE_PLAYERS[1]

/** The size of every card that lies on a table of `chairs` chairs, smaller as the table fills (in steps from four chairs to eight) */
export const cardScaleOf = (chairs: number): number => byPlayers(chairs, [LAYOUT_SETTINGS.cardScale4, LAYOUT_SETTINGS.cardScale8], TABLE_PLAYERS)

/**
 * The seat of each player around the table: the viewer in front, the others on the ellipse of the table at the angles of `OPPONENT_ANGLES`, in turn order, clockwise from the viewer's left, each turned toward the middle (`seatAt` of the kit). A spectator
 * (`meId` null) sits at the places of a table with one more player, the chair in front being nobody's
 */
export function seats(ids: readonly string[], meId: string | null): Map<string, SeatSpot> {
  const R = LAYOUT_SETTINGS
  const viewer = ids.indexOf(meId ?? "")
  const chairs = chairsOf(ids.length, viewer >= 0)
  const radiusX = byPlayers(chairs, [R.radiusX4, R.radiusX8], TABLE_PLAYERS)
  const radiusZ = byPlayers(chairs, [R.radiusZ4, R.radiusZ8], TABLE_PLAYERS)
  const angles = anglesOf(chairs)
  // the players after the viewer in turn order, then the ones before: the first sits on the viewer's left
  const order = viewer < 0 ? [...ids] : [...ids.slice(viewer + 1), ...ids.slice(0, viewer)]
  const spots = new Map<string, SeatSpot>(order.map((id, i): [string, SeatSpot] => [id, seatAt(angles[i]!, radiusX, radiusZ)]))
  if (viewer >= 0) spots.set(meId!, { x: 0, z: R.viewerZ, yaw: 0 })
  return new Map(ids.map((id): [string, SeatSpot] => [id, spots.get(id)!]))
}

/**
 * The settings of the role cards the opponents hold at a table of `chairs` chairs: the kit's, which its debug folder still tunes, with the size of every card of the table in place of its own, and the reach of the shadow under the hand following the size
 * of the cards
 */
const heldSettings = (chairs: number): typeof HELD_FAN_SETTINGS =>
  new Proxy(HELD_FAN_SETTINGS, {
    get: (target, key) => {
      const value = target[key as keyof typeof HELD_FAN_SETTINGS]
      if (key === "scale") return cardScaleOf(chairs)
      return key === "shadowBase" || key === "shadowPerCard" ? value * (cardScaleOf(chairs) / target.scale) : value
    },
  })

/** The role card an opponent holds at a table of `chairs` chairs, a hand of one back that stands, in the frame of their seat: `heldFan` of the kit, the card the size of every card of the table. The small round shadow under it is `heldShadowOf` */
export function heldLayout(n: number, seat: SeatSpot, chairs = FULL_TABLE): Pose[] {
  return heldFan(n, seat.yaw, CARD, heldSettings(chairs))
}

/** The small round shadow under the role card an opponent holds at a table of `chairs` chairs */
export const heldShadowOf = (chairs = FULL_TABLE) => heldShadow(heldSettings(chairs))

/** Where a card that leaves an opponent's hand flies from: the left end of the fan, as the viewer sees it (`heldLeftPose`) */
export function heldFrom(seat: SeatSpot, count: number, chairs = FULL_TABLE): Pose {
  return heldLeftPose(seat, (n) => heldLayout(n, seat, chairs), count)
}

/**
 * The viewer's role card, held at the bottom left of the screen as Courtisans holds its hand (`ScreenHand`): the kit's numbers but its size, a little smaller than a hand of several cards would be, since it is one card that is read at a glance and the
 * table keeps the room
 */
export const HAND_SETTINGS = { ...SCREEN_HAND_SETTINGS, size: 0.52, room: 0.3 }

/** What the viewer's role card takes of the line of their seat: nothing, since it is held on the screen and not on the table, so its place on the line is the foot of it, where the seat is */
const VIEWER_HAND: TableBox = { minX: -0.6, maxX: 0.6, minZ: 0, maxZ: 0 }

/** The proportions of the wire cutters token, width over height: the owner's picture is 367 by 245 */
export const CUTTERS_ASPECT = 367 / 245

/** Everything of one player on the table, in the frame of their seat (x to the right of the player who sits there, the least z toward the middle of the table) */
export type Line = {
  seat: SeatSpot
  viewer: boolean
  /** The size of the cards of the line, those of every card of the table */
  scale: number
  /** The role card held at the foot of the line. The viewer's takes no room: it is held on the screen */
  hand: TableBox
  /** The room of the row of wires, five places wide whatever the round, so that nothing moves as a round deals fewer: on the axis, on the middle's side of the hand, `blockGap` clear of it */
  row: TableBox
  /** The hand and the row together, which the plate of the seat stands above (`above` of a `Seat`) */
  cards: TableBox
  /** Where the plate stands, from `plateAbove` of the kit, and what it covers */
  plate: Plate
  plateBox: TableBox
  /** Where the wire cutters lie while the player holds them, beside the role card at the foot of the line, and what they cover */
  cutters: Place
  cuttersBox: TableBox
}

/** How wide the wire cutters lie at a table whose cards are `scale` of the card of the game: they follow the size of the cards */
export const cuttersWidthOf = (scale: number) => CARD.width * scale * LAYOUT_SETTINGS.cuttersWidth

/** The gap between two places of a row whose cards are `scale` of the card of the game */
export const rowGap = (scale: number) => CARD.width * scale * LAYOUT_SETTINGS.gap

/** The line of the player in `seat` at a table of `chairs` chairs, whether they are the viewer or not */
export function lineOf(seat: SeatSpot, viewer: boolean, chairs: number): Line {
  const R = LAYOUT_SETTINGS
  const scale = cardScaleOf(chairs)
  const hand = viewer ? VIEWER_HAND : onAxis(frameBoxOfPoses(heldLayout(1, seat, chairs), CARD, seat, { tilt: VIEW_TILT })!)
  const width = CARD.width * scale + (WIRES_MAX - 1) * rowGap(scale)
  const rowBox = boxAbove(hand, { width, depth: CARD.height * scale }, R.blockGap, 0)
  const cards = onAxis(joinBoxes([hand, rowBox])!)
  const plate = plateAbove(cards)
  const plateBox = plateBoxOf(plate)
  // the wire cutters lie flat at the right of the role card, as the player who sits there reads it, level with its middle
  // the token lies unturned on the table, whatever the seat (it glides from one holder to the next and does not spin on its way): its box in the frame of the seat is the square that holds it in any turn. The viewer's role card is held on the
  // screen, so theirs lies at the right of their row, level with its middle
  const token = cuttersWidthOf(scale)
  const cutters = viewer
    ? { x: rowBox.maxX + R.cuttersGap + token / 2, z: (rowBox.minZ + rowBox.maxZ) / 2 }
    : { x: Math.max(hand.maxX, CARD.width * scale * 0.5) + R.cuttersGap + token / 2, z: Math.max((hand.minZ + hand.maxZ) / 2, rowBox.maxZ + R.cuttersGap + token / 2) }
  const cuttersBox = boxOfRect({ x: cutters.x, z: cutters.z, width: token, depth: token })
  return { seat, viewer, scale, hand, row: rowBox, cards, plate, plateBox, cutters, cuttersBox }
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

/** Where the role card of an opponent lies once the game is over and it is turned face up: laid flat where the hand stood, the size of every card of the table */
export function roleFacePose(line: Pick<Line, "hand" | "scale">): Pose {
  return onTable(0, (line.hand.minZ + line.hand.maxZ) / 2, { scale: line.scale })
}

/** Where the wire cutters lie on the table when `line` is their holder's: the middle of the token, in the world */
export const cuttersAt = (line: Pick<Line, "seat" | "cutters">): Place => pointInFrame(line.seat, line.cutters)

/** The world pose of place `position` of a row of `places` in front of the player of `line`, face down: where a wire that is cut flies from */
export const placePose = (line: Line, places: number, position: number): Pose => inFrame(line.seat, rowPoses(places, line)[position] ?? rowPoses(1, line)[0]!)

/**
 * The middle of the table: the mat, the owner's picture (`game.mat`) or a plain mat until there is one, and on it, in two lines, the defusing wires found and the other wires cut. On the far line the defusing wires found lie in a row of their own, one
 * slot for each defusing wire in play (as many as there are players, p. 9), with the count of them against that number at its right (p. 10). On the near line the other wires that were cut, the safe wires and the bomb, oldest first, a spread that
 * closes up as it grows (pp. 10-11), and at 4 and 7 players the role card set aside, face down at its left (p. 8). The mat is as big as what lies on it asks, with the proportions of its picture, whose copper bar along the top and steel blade along
 * the foot are left clear of the cards.
 */
export const MIDDLE = {
  /** The gap between two slots of the row of defusing wires, as a share of a card's width, at its widest and at its closest, and the most the row may spread, in world units */
  defusingGap: 1.06,
  defusingClosest: 0.6,
  defusingRoom: 3.4,
  /** The spread of the wires cut: the gap between two of them as a share of a card's width, at its widest and at its closest, and the room it spreads in, in world units */
  spreadGap: 0.42,
  spreadClosest: 0.07,
  spreadRoom: 3.3,
  /** The clear space between the two lines of the middle, in world units */
  lineGap: 0.3,
  /** The clear space between the card set aside and the spread, and between the row of defusing wires and its count; the height of the count's figures and the width it is given */
  asideGap: 0.3,
  countGap: 0.3,
  countHeight: 0.5,
  countWidth: 1,
  /** The margin of the mat round what lies on it, at its sides in world units, and along its top and its foot as a share of its depth: the copper bar and the steel blade of the picture reach about a ninth of it in */
  marginX: 0.3,
  marginTop: 0.12,
  marginBottom: 0.13,
  /** The proportions of the mat, width over depth: the owner's picture, the rulebook's double page, is 2206 by 1734 */
  aspect: 2206 / 1734,
}

/** What lies in the middle of a table of `chairs` chairs and `players` players: where each thing is, in the world */
export type Middle = {
  scale: number
  /** The mat: its middle, its width and its depth */
  mat: Place & { width: number; depth: number }
  /** The slots of the row of defusing wires: one for each defusing wire in play */
  defusing: Pose[]
  /** Where the count of the defusing wires found lies: the middle of the number */
  count: Place
  /** Where the role card set aside lies, face down until the end, and face up once everything is turned over */
  aside: Pose
  asideUp: Pose
  /** The line of the wires cut: its middle along z, and the room it spreads in along x */
  spread: { z: number; minX: number; maxX: number }
}

/** The middle of a table of `players` players, `chairs` chairs (one more for a spectator) */
export function middleOf(players: number, chairs = chairsOf(players)): Middle {
  const M = MIDDLE
  const scale = cardScaleOf(chairs)
  const width = CARD.width * scale
  const depth = CARD.height * scale
  const z0 = LAYOUT_SETTINGS.middleZ
  // the far line, the defusing wires, and the near one, the wires cut, about the middle of the table
  const farZ = z0 - (depth + M.lineGap) / 2
  const nearZ = z0 + (depth + M.lineGap) / 2
  const gap = Math.max(width * M.defusingClosest, Math.min(width * M.defusingGap, players > 1 ? (M.defusingRoom - width) / (players - 1) : width))
  const rowWidth = width + (players - 1) * gap
  // the far line is the row and its count, centred together
  const farWidth = rowWidth + M.countGap + M.countWidth
  const rowLeft = -farWidth / 2
  const defusing = row(players, { gap, z: farZ, rise: 0.004, scale }).map((pose) => shifted(pose, { x: rowLeft + rowWidth / 2 }))
  const count = { x: rowLeft + rowWidth + M.countGap + M.countWidth / 2, z: farZ }
  // the near line is the card set aside, when there is one, and the room of the spread, centred together
  const asideWidth = width + M.asideGap
  const nearWidth = asideWidth + M.spreadRoom
  const nearLeft = -nearWidth / 2
  const aside = onTable(nearLeft + width / 2, nearZ, { face: "down", scale })
  const asideUp = onTable(nearLeft + width / 2, nearZ, { scale })
  const spread = { z: nearZ, minX: nearLeft + asideWidth, maxX: nearLeft + nearWidth }
  // the mat holds both lines with its margins, and keeps the proportions of its picture, which is stretched over it edge to edge
  const content = depth * 2 + M.lineGap
  const matDepth = Math.max(content / (1 - M.marginTop - M.marginBottom), (Math.max(farWidth, nearWidth) + 2 * M.marginX) / M.aspect)
  const matWidth = matDepth * M.aspect
  // the two lines lie between the margins: the mat is off their middle by what its top and foot margins differ
  const matZ = z0 + ((M.marginBottom - M.marginTop) * matDepth) / 2
  return { scale, mat: { x: 0, z: matZ, width: matWidth, depth: matDepth }, defusing, count, aside, asideUp, spread }
}

/**
 * The slots of the wires cut, oldest first: a spread from the left of its room, each a share of a card's width after the one before and each a hair higher, so that it lies over the one before and the last one cut is whole at its right end; it closes up
 * as it grows, so that it never leaves its room
 */
export function spreadPoses(n: number, middle: Middle): Pose[] {
  const M = MIDDLE
  const width = CARD.width * middle.scale
  const room = middle.spread.maxX - middle.spread.minX
  const step = n > 1 ? Math.max(width * M.spreadClosest, Math.min(width * M.spreadGap, (room - width) / (n - 1))) : 0
  const start = middle.spread.minX + width / 2
  return Array.from({ length: n }, (_, i) => onTable(start + i * step, middle.spread.z, { y: 0.02 + i * 0.004, scale: middle.scale }))
}

/** Where the wires are dealt from, and gathered to: above the middle of the mat, face down, the size of every card of a table of `chairs` chairs */
export function dealtFrom(chairs = FULL_TABLE): Pose {
  return onTable(0, LAYOUT_SETTINGS.middleZ, { y: 1.6, face: "down", scale: cardScaleOf(chairs) })
}

/** Where the role cards are dealt from: the same place */
export const rolesFrom = dealtFrom

/** The corners on the table of a box drawn in the frame of a seat, going round: what the camera has to bring into the window, and what the tests lay over one another */
export const quadOf = (box: TableBox, seat: Spot): Quad => cornersOfBox(box, seat)

/** The corners of a box of the world */
const worldQuad = (box: TableBox): Quad => cornersOfBox(box, { x: 0, z: 0, yaw: 0 })

/** The boxes of the middle of a table of `players` players, in the world: the mat (what lies on it lies inside it) */
export function middleBoxes(players: number, chairs = chairsOf(players)): { name: string; box: TableBox }[] {
  const { mat } = middleOf(players, chairs)
  return [{ name: "mat", box: boxOfRect({ x: mat.x, z: mat.z, width: mat.width, depth: mat.depth }) }]
}

/**
 * Where things stand on a table of `n` players, as the shapes they cover on it: for each seat its plate, its row (all the room it may take), its role card held at the foot (an opponent's) and the wire cutters beside it (where they lie when the player
 * holds them), and the mat in the middle. The viewer is the first seat; a spectator (`seated` false) has none.
 */
export function tableShapes(n: number, seated = true): { name: string; shape: Quad }[] {
  const chairs = chairsOf(n, seated)
  const shapes: { name: string; shape: Quad }[] = []
  tableLines(n, seated).forEach((line, i) => {
    shapes.push({ name: `plate of seat ${i}`, shape: quadOf(line.plateBox, line.seat) })
    shapes.push({ name: `row of seat ${i}`, shape: quadOf(line.row, line.seat) })
    if (!line.viewer) shapes.push({ name: `role card of seat ${i}`, shape: quadOf(line.hand, line.seat) })
    shapes.push({ name: `wire cutters of seat ${i}`, shape: quadOf(line.cuttersBox, line.seat) })
  })
  return [...shapes, ...middleBoxes(n, chairs).map(({ name, box }) => ({ name, shape: worldQuad(box) }))]
}

/** The mirror image of every corner of the shapes of the table, one point each: a point has no area, so the platform's boxes never count it as covered, and the table then reaches as far to the left as to the right, so that the camera stands across it */
function mirrorPoints(shapes: readonly Quad[]): Quad[] {
  return shapes.flatMap((quad) => quad.map(({ x, z }) => [{ x: -x, z }]))
}

/**
 * What the camera centres the window on (`fitCamera`): the plate and the row of every seat and the mat, and the mirror image of the corners of all of it (the wire cutters lie at the right of each role card, so the table is never quite the same on both
 * sides of its middle line). The role cards that stand and the wire cutters are in `reachQuads`: the camera keeps them in the window without them weighing on the centre.
 */
export function seenQuads(n: number, seated = true): Quad[] {
  const shapes = tableShapes(n, seated)
    .filter(({ name }) => !name.startsWith("role card") && !name.startsWith("wire cutters"))
    .map(({ shape }) => shape)
  return [...shapes, ...mirrorPoints(shapes)]
}

/** How much higher up the window than its flat model the camera sees the top of a card that stands, in world units: the role card an opponent holds stands, and a camera that looks down on it from near sees its top nearer to it */
const HAND_RISE = 1.2

/** What the camera has to have in the window too, without it weighing on the centre: the role cards the opponents hold, where the camera sees them, and the wire cutters at every seat, wherever they would lie */
export const reachQuads = (n: number, seated = true): Quad[] =>
  tableLines(n, seated).flatMap((line) => {
    const cutters = quadOf(line.cuttersBox, line.seat)
    return line.viewer ? [cutters] : [cutters, quadOf(line.hand, line.seat).map(({ x, z }) => ({ x, z: z - HAND_RISE }))]
  })

/** Everything the camera has to bring into the window, what is seen and what is reached */
export const tableQuads = (n: number, seated = true): Quad[] => [...seenQuads(n, seated), ...reachQuads(n, seated)]

/** A card of the middle shifted up a hair over the mat: the mat lies a hair above the table and its cards over it */
export const overMat = (pose: Pose): Pose => shifted(pose, { y: 0.02 })
