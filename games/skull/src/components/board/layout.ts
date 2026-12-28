import {
  boxAbove,
  byPlayers,
  type CardSize,
  chairsOf,
  cornersOfBox,
  type Field,
  HELD_CARD_RATIO,
  HELD_FAN_SETTINGS,
  frameBoxOfPoses,
  HAND_ACTION_SETTINGS,
  heldFan,
  heldFanFor,
  heldLeftPose,
  heldShadow,
  inFrame,
  joinBoxes,
  mirrorPoints,
  onAxis,
  onTable,
  type Place,
  type Plate,
  plateAbove,
  plateBoxOf,
  type Pose,
  scaledSeat,
  SCREEN_HAND_SETTINGS,
  SEAT_ARCS,
  seats as ringOf,
  type Spot,
  type TableBox,
  worldQuad,
} from "@pbgo/table"

/**
 * The layout of the table. Every player is one line along the axis of their seat, which faces the middle: from the middle outward their plate, their mat with the discs they laid, and the discs they hold. The middle keeps the number of the bidding, and the
 * choice of the disc a challenger loses.
 */

/** A seat at the table: where the line of a player starts and the yaw that turns what lies in it to face the middle: the viewer's seat is at yaw 0 */
export type SeatSpot = Required<Spot>

/** A disc is a card as round as it is wide: it is held, laid and turned over as the cards of the kit are */
export const DISC: CardSize = { width: 1.84, height: 1.84, radius: 0.92 }

/** The mat: the discs lie in its circle. Its thickness and the rounding of its corners are shares of its side */
export const MAT = { size: 2.36, height: 0.03, corner: 0.05 }

/** The tilt of the camera from the vertical, in degrees */
export const VIEW_TILT = 46

export const PLAYERS: [number, number] = [3, 6]
const HAND_MAX = 4

/** The knobs of the layout, edited by the Layout folder of the debug panel (`scene.tsx` binds them with `useSettings`). What grows with the table is given for the fewest and the most players */
export const LAYOUT_SETTINGS = {
  radiusXFew: 5.7,
  radiusXMany: 6.6,
  radiusZFew: 4.7,
  radiusZMany: 4.8,
  viewerZFew: 4.35,
  viewerZMany: 4.5,
  plateScaleFew: 0.8,
  plateScaleMany: 0.85,
  /** The size of a disc in another player's hand, a share of a disc that lies on the table */
  heldScale: 0.58,
  /** How far each disc of a stack lies from the one under it, so that they can be counted */
  stackX: 0.2,
  stackZ: -0.05,
  stackY: 0.05,
  /** How far apart the discs turned over are spread, on the right of their stack */
  spread: 0.62,
}

export const LAYOUT_FIELDS: Record<keyof typeof LAYOUT_SETTINGS, Field> = {
  radiusXFew: ["ring radius x · 3 players", 2, 10, 0.1],
  radiusXMany: ["ring radius x · 6 players", 2, 12, 0.1],
  radiusZFew: ["ring radius z · 3 players", 1, 8, 0.1],
  radiusZMany: ["ring radius z · 6 players", 1, 8, 0.1],
  viewerZFew: ["viewer line z · 3 players", 0, 10, 0.05],
  viewerZMany: ["viewer line z · 6 players", 0, 10, 0.05],
  plateScaleFew: ["plate size · 3 players", 0.3, 1.6, 0.01],
  plateScaleMany: ["plate size · 6 players", 0.3, 1.6, 0.01],
  heldScale: ["discs in hand, size", 0.3, 1, 0.01],
  stackX: ["stack step x", -0.5, 0.5, 0.01],
  stackZ: ["stack step z", -0.5, 0.5, 0.01],
  stackY: ["stack step y", 0, 0.2, 0.005],
  spread: ["discs turned over, spread", 0.2, 1.8, 0.05],
}

const between = (chairs: number, few: number, many: number) => byPlayers(chairs, [few, many], PLAYERS)

export const viewerZOf = (chairs: number) => between(chairs, LAYOUT_SETTINGS.viewerZFew, LAYOUT_SETTINGS.viewerZMany)
export const plateSettingsOf = (chairs: number) => scaledSeat(between(chairs, LAYOUT_SETTINGS.plateScaleFew, LAYOUT_SETTINGS.plateScaleMany))

/** The seat of each player: the viewer in front, the others on the ring in turn order, at the angles of the kit (`SEAT_ARCS`). A spectator sits at the places of a table of one more */
export function seats(ids: readonly string[], meId: string | null): Map<string, SeatSpot> {
  const R = LAYOUT_SETTINGS
  const viewer = ids.indexOf(meId ?? "")
  const ring = ringOf(ids.length, {
    radiusX: [R.radiusXFew, R.radiusXMany],
    radiusZ: [R.radiusZFew, R.radiusZMany],
    players: PLAYERS,
    first: SEAT_ARCS,
    viewerZ: viewerZOf(chairsOf(ids.length, viewer >= 0)),
    me: viewer < 0 ? null : viewer,
  })
  return new Map(ids.map((id, i): [string, SeatSpot] => [id, ring[i]!]))
}

/** The hands at the sides lean back: a player's discs are counted, and round backs seen edge on are a line */
const HELD_FAN = { ...HELD_FAN_SETTINGS, gap: 0.2, sideLean: 0.65 }
const heldSettings = () => heldFanFor(LAYOUT_SETTINGS.heldScale / HELD_CARD_RATIO, HELD_FAN)

/** The slots of the discs another player holds, a small fan of backs that stands, in the frame of their seat */
export const heldLayout = (n: number, seat: SeatSpot): Pose[] => heldFan(n, seat.yaw, DISC, heldSettings())
export const heldShadowOf = () => heldShadow(heldSettings())
/** Where a disc laid from an opponent's hand flies from */
export const heldFrom = (seat: SeatSpot, count: number): Pose => heldLeftPose(seat, (n) => heldLayout(n, seat), count)

/** The viewer's hand, held on the screen: four discs at the most, each one whole, clear of the bottom edge and of the one beside it */
export const HAND_SETTINGS = { ...SCREEN_HAND_SETTINGS, anchor: 0, size: 0.34, y: 0.7, step: 1.07, room: 0.5, packed: 0.7, fan: 0.03, curve: 0.01, raise: 0.05, rotation: { x: -0.08, y: 0, z: 0 } }

/** The cross beside the hand that passes: a share of a disc, which is small on the screen, so it is bigger than beside a hand of cards */
export const PASS_SETTINGS = { ...HAND_ACTION_SETTINGS, depth: 0.42, gap: 0.16 }

/** The band the viewer's hand takes at the foot of the window, which the foot of their line leaves free */
const VIEWER_HAND: TableBox = { minX: -1, maxX: 1, minZ: 0, maxZ: 1.3 }

/** Everything of one player on the table, in the frame of their seat (x to the right of who sits there, the least z toward the middle) */
export type Line = { seat: SeatSpot; viewer: boolean; hand: TableBox; mat: TableBox; plate: Plate; plateBox: TableBox }

/** The line of the player in `seat`: the plate, the mat and the hand, from the middle outward */
export function lineOf(seat: SeatSpot, viewer: boolean, chairs: number): Line {
  const hand = viewer ? VIEWER_HAND : onAxis(joinBoxes(Array.from({ length: HAND_MAX }, (_, i) => frameBoxOfPoses(heldLayout(i + 1, seat), DISC, seat, { tilt: VIEW_TILT })))!)
  const mat = boxAbove(hand, { width: MAT.size, depth: MAT.size }, 0.1, 0)
  const settings = plateSettingsOf(chairs)
  const plate = plateAbove(mat, settings)
  return { seat, viewer, hand, mat, plate, plateBox: plateBoxOf(plate, settings) }
}

export function lines(ids: readonly string[], meId: string | null): Map<string, Line> {
  const ring = seats(ids, meId)
  const chairs = chairsOf(ids.length, ids.includes(meId ?? ""))
  return new Map(ids.map((id): [string, Line] => [id, lineOf(ring.get(id)!, id === meId, chairs)]))
}

/** The lines of a table of `n` players, the viewer's first, for the tests and the camera */
export function tableLines(n: number, seated = true): Line[] {
  const ids = Array.from({ length: n }, (_, i) => String(i))
  return [...lines(ids, seated ? "0" : null).values()]
}

/** Where the mat of a line lies */
export function matSpot({ seat, mat }: Line): Required<Spot> {
  const { position } = inFrame(seat, onTable(0, (mat.minZ + mat.maxZ) / 2))
  return { x: position.x, z: position.z, yaw: seat.yaw }
}

const MAT_TOP = MAT.size * MAT.height

/** A disc lies above its mat, so the camera, which leans, sees it a little farther: it is brought back by as much to be seen in the middle of the circle */
const LEAN = Math.tan((VIEW_TILT * Math.PI) / 180)

/**
 * Where disc `at` of a stack lies, the bottom one first, when its `up` top ones are turned over: the covered ones in a stack each can be counted in, the others spread on its right in the order they were turned over, the last on top. All of it is centred on
 * the mat, whatever there is. Every disc is turned to the viewer, whatever the seat: what is on it is read at once.
 */
export function discPose(line: Line, at: number, count: number, up: number): Pose {
  const { x, z } = matSpot(line)
  const S = LAYOUT_SETTINGS
  const covered = count - up
  const order = count - 1 - at
  // The covered stack is one place of the row, the discs turned over one each
  const places = up + (covered > 0 ? 1 : 0)
  const placeX = (place: number) => x + (place - (places - 1) / 2) * S.spread
  const lie = (atX: number, fromMiddle: number, above: number, face: "up" | "down") => onTable(atX, z + fromMiddle + above * LEAN, { y: MAT_TOP + above, face })
  if (order >= up) {
    const step = at - (covered - 1) / 2
    return lie(placeX(0) + step * S.stackX, step * S.stackZ, 0.03 + at * S.stackY, "down")
  }
  return lie(placeX(places - up + order), 0, 0.03 + (count + order) * S.stackY, "up")
}

/** The middle of the table: the number of the bidding, or the round place where a challenger discards the disc they lose, a little wider than the disc, whose back shows faintly in it (`ghost`) */
export const MIDDLE = { z: -0.2, number: 1.5, box: { minX: -1.5, maxX: 1.5, minZ: -0.9, maxZ: 0.7 } satisfies TableBox, discard: 1.72, disc: 0.8, ghost: 0.3 }
/** The disc lost, face down in the middle */
export const discardPose = (): Pose => onTable(0, MIDDLE.z, { y: 0.05, face: "down", scale: MIDDLE.disc })

/** What the camera centres the window on (`fitCamera`): the plate, the mat and the hand of every seat, and the mirror image of all of it */
export function seenQuads(n: number, seated = true): Place[][] {
  const shapes = [...tableLines(n, seated).flatMap((line) => [line.plateBox, line.mat, line.hand].map((box) => cornersOfBox(box, line.seat))), worldQuad(MIDDLE.box)]
  return [...shapes, ...mirrorPoints(shapes)]
}
