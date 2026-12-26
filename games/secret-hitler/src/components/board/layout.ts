import { FASCIST_TRACK, LIBERAL_TRACK, TRACKER_LIMIT } from "@secret-hitler/engine"
import {
  type Between,
  boxAbove,
  byPlayers,
  cornersOfBox,
  type Field,
  frameBoxOfPoses,
  heldFan,
  heldFanFor,
  heldLeftPose,
  heldShadow,
  joinBoxes,
  lineSpaces,
  onAxis,
  onTable,
  type Plate,
  plateAbove,
  plateBoxOf,
  type Pose,
  SCREEN_HAND_SETTINGS,
  scaledSeat,
  SEAT_ARCS,
  seats as ringOf,
  type Space,
  type Spot,
  spacesIn,
  type TableBox,
} from "@pbgo/table"

/**
 * The layout of Secret Hitler's table (the table study, `table.md`, Zones), the way every card game of the platform lays its own: one line per player along the axis of their seat, in this order from the
 * middle of the table: the plate (the name, the office and the marks under it), the play area (the ballot, then the Secret Role card, then the Party Membership card when the viewer knows it), and the
 * Policies a member of the government holds, a small fan of backs that stands. The viewer's Policies and ballots are held on the screen. In the middle the two boards, the Liberal track above the
 * Fascist track with the Election Tracker between them, the Draw pile at their left and the Discard pile at their right. No mat: the boards are plates of the kit's `Track` until the owner's art
 * of them is in Sanity. The knobs are given for the fewest and the most players and go between the two (`byPlayers`); the camera is fitted to the window from `seenQuads` and `reachQuads`.
 */

/** A seat at the table: where the line of a player starts and the yaw that turns what lies in it to face the middle, the viewer's seat at yaw 0 */
export type SeatSpot = Required<Spot>

/** A place on the table, in world units: x to the right, z toward the viewer */
export type Place = { x: number; z: number }

/** The cards of the box, in world units, in their proportions (table study, Assets): a Policy tile 65 by 83 mm, a Secret Role or Party Membership card 63 by 88 mm, a ballot 88 by 63 mm (landscape) */
export const POLICY = { width: 1, height: 1.28 }
export const ROLE = { width: 1, height: 1.4 }
export const BALLOT = { width: 1.4, height: 1 }

/** The tilt of the camera from the vertical, in degrees (`CAMERA` of `camera.ts` stands at it) */
export const VIEW_TILT = 46

/** The most Policies a hand holds: the President's three (p. 4) */
export const HAND_MAX = 3

/** The fewest and the most players (p. 2) */
export const PLAYERS: Between = [5, 10]

export const LAYOUT_SETTINGS = {
  /** The ellipse the lines of the opponents start on. How far the camera stands is not a knob: it is fitted to the window (`fitCamera`) */
  radiusXFew: 7.4,
  radiusXMany: 10.4,
  radiusZFew: 5.4,
  radiusZMany: 7.2,
  /** How far toward the viewer the foot of their own line lies */
  viewerZFew: 4.6,
  viewerZMany: 6.6,
  /** The size of the cards at a seat (the ballot, the role, the membership), a share of a card of the game */
  cardScaleFew: 0.62,
  cardScaleMany: 0.52,
  /** The size of the Policies of the boards and the piles, a share of a tile */
  middleScaleFew: 0.86,
  middleScaleMany: 0.8,
  /** The size of the plates */
  plateScaleFew: 0.8,
  plateScaleMany: 0.95,
}

export const LAYOUT_FIELDS: Record<keyof typeof LAYOUT_SETTINGS, Field> = {
  radiusXFew: ["ring radius x · fewest players", 3, 16, 0.1],
  radiusXMany: ["ring radius x · most players", 3, 18, 0.1],
  radiusZFew: ["ring radius z · fewest players", 2, 12, 0.1],
  radiusZMany: ["ring radius z · most players", 2, 14, 0.1],
  viewerZFew: ["viewer line z · fewest players", 0, 12, 0.05],
  viewerZMany: ["viewer line z · most players", 0, 12, 0.05],
  cardScaleFew: ["seat card scale · fewest players", 0.3, 1.4, 0.01],
  cardScaleMany: ["seat card scale · most players", 0.3, 1.4, 0.01],
  middleScaleFew: ["board tile scale · fewest players", 0.3, 1.4, 0.01],
  middleScaleMany: ["board tile scale · most players", 0.3, 1.4, 0.01],
  plateScaleFew: ["plate size · fewest players", 0.3, 1.6, 0.01],
  plateScaleMany: ["plate size · most players", 0.3, 1.6, 0.01],
}

/** The chairs of a table: its players, and one more for a spectator, who has none in front */
export const chairsOf = (players: number, seated = true) => (seated ? players : players + 1)

const FULL_TABLE = PLAYERS[1] + 1

const between = (chairs: number, few: number, many: number) => byPlayers(chairs, [few, many], PLAYERS)

export const cardScaleOf = (chairs: number) => between(chairs, LAYOUT_SETTINGS.cardScaleFew, LAYOUT_SETTINGS.cardScaleMany)
export const middleScaleOf = (chairs: number) => between(chairs, LAYOUT_SETTINGS.middleScaleFew, LAYOUT_SETTINGS.middleScaleMany)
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

/** The hands that are held: the kit's fan, its cards at `HELD_CARD_RATIO` of the cards at a seat */
const heldSettings = (chairs: number) => heldFanFor(cardScaleOf(chairs))

/** The Policies another player of the government holds, a small fan of backs that stands, in the frame of their seat */
export function heldLayout(n: number, seat: SeatSpot, chairs = FULL_TABLE): Pose[] {
  return heldFan(n, seat.yaw, POLICY, heldSettings(chairs))
}

export const heldShadowOf = (chairs = FULL_TABLE) => heldShadow(heldSettings(chairs))

/** Where a Policy played from an opponent's hand of `count` flies from: the left end of the fan, as the viewer sees it */
export function heldFrom(seat: SeatSpot, count: number, chairs = FULL_TABLE): Pose {
  return heldLeftPose(seat, (n) => heldLayout(n, seat, chairs), count)
}

/**
 * The viewer's hand, held on the screen near its middle (`anchor`): the Policies of the government, the ballots of a vote, the Policy Peek. Three cards at the most, big, with room between them, since
 * each one is a decision
 */
export const HAND_SETTINGS = { ...SCREEN_HAND_SETTINGS, anchor: -0.18, size: 0.42, step: 0.95, room: 0.5, packed: 0.6, fan: 0.03, curve: 0.01, raise: 0.05, rotation: { x: -0.08, y: 0, z: 0 } }

/** The two ballots of a vote, held the same way: landscape cards, so a little smaller for the same height on the screen */
export const BALLOT_HAND_SETTINGS = { ...HAND_SETTINGS, size: 0.3 }

/** The band the viewer's hand keeps at the foot of their line, which the camera is given to see */
const VIEWER_HAND: TableBox = { minX: -1, maxX: 1, minZ: 0, maxZ: 0.6 }

/** The clear space between two cards of the play area, and between the play area and the hand, as a share of a card's width */
const PLAY_GAP = 0.14

/** The three places of a play area, left to right as the player who sits there sees them, face up or face down */
export type Face = "up" | "down"
export type PlayPlaces = { ballot: (face: Face) => Pose; role: (face: Face) => Pose; membership: (face: Face) => Pose }

/** Everything of one player on the table, in the frame of their seat (x to the right of who sits there, the least z toward the middle) */
export type Line = {
  seat: SeatSpot
  viewer: boolean
  /** The size of the cards of the play area */
  scale: number
  /** The hand of every size together, so that nothing moves as Policies come and go */
  hand: TableBox
  /** The ballot, the role and the membership, side by side */
  play: TableBox
  places: PlayPlaces
  plate: Plate
  plateBox: TableBox
  /** What chooses the player when a power or a nomination targets them: the plate and the play area together */
  press: TableBox
}

/** The line of the player in `seat` at a table of `chairs` chairs */
export function lineOf(seat: SeatSpot, viewer: boolean, chairs: number): Line {
  const scale = cardScaleOf(chairs)
  const hand = viewer ? VIEWER_HAND : onAxis(joinBoxes(Array.from({ length: HAND_MAX }, (_, i) => frameBoxOfPoses(heldLayout(i + 1, seat, chairs), POLICY, seat, { tilt: VIEW_TILT })))!)
  const gap = ROLE.width * scale * PLAY_GAP
  const [ballotWidth, roleWidth] = [BALLOT.width * scale, ROLE.width * scale]
  const width = ballotWidth + 2 * roleWidth + 2 * gap
  const depth = ROLE.height * scale
  const play = boxAbove(hand, { width, depth }, gap * 2, 0)
  const z = (play.minZ + play.maxZ) / 2
  const places: PlayPlaces = {
    ballot: (face) => onTable(play.minX + ballotWidth / 2, z, { scale, face }),
    role: (face) => onTable(play.minX + ballotWidth + gap + roleWidth / 2, z, { scale, face }),
    membership: (face) => onTable(play.maxX - roleWidth / 2, z, { scale, face }),
  }
  const settings = plateSettingsOf(chairs)
  const plate = plateAbove(onAxis(joinBoxes([play, hand])!), settings)
  const plateBox = plateBoxOf(plate, settings)
  return { seat, viewer, scale, hand, play, places, plate, plateBox, press: joinBoxes([play, plateBox])! }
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

/**
 * The middle of the table: the Liberal board above the Fascist board (table study, "The table in play"), each a row of plates the size of a tile, one for each space of its track, with the
 * Election Tracker's four circles between them; the Draw pile at their left and the Discard pile at their right, level with the tracker. It lies well above the bottom band of the window.
 */
export const MIDDLE = {
  /** z of the middle of the boards */
  z: -0.2,
  /** The clear space between two spaces of a track, as a share of a tile's width */
  gap: 0.2,
  /** The room between the two boards, where the Election Tracker lies, as a share of a tile's height */
  rowGap: 0.62,
  /** A space of a track is this much bigger than the tile that lies on it */
  plate: 1.12,
  /** The circles of the Election Tracker: their size and the step from one to the next, as a share of a tile's width */
  tracker: 0.34,
  trackerStep: 0.6,
  /** The clear space between a track and a pile, as a share of a tile's width */
  pileGap: 0.7,
  /** The words of a space (its power, the win) lie under it: their height, and the room they take, as a share of a tile's width */
  label: 0.24,
  labelRoom: 0.42,
}

export type Middle = {
  scale: number
  tile: { width: number; height: number }
  liberal: Space[]
  fascist: Space[]
  tracker: Space[]
  /** The spaces of the tracks a Policy lies on, as poses */
  liberalSlots: Pose[]
  fascistSlots: Pose[]
  /** Where the words of a space lie (under the Liberal and the Fascist spaces, at the right of the tracker), and how tall they are */
  liberalLabels: Place[]
  fascistLabels: Place[]
  trackerLabel: Place
  labelHeight: number
  draw: Spot
  discard: Spot
  /** The box of each board with its plates, and of the whole middle with the piles and their counts */
  liberalBox: TableBox
  fascistBox: TableBox
  drawBox: TableBox
  discardBox: TableBox
  box: TableBox
}

const boxOfSpaces = (spaces: readonly Space[], width: number, depth: number): TableBox => ({
  minX: Math.min(...spaces.map((s) => s.x)) - width / 2,
  maxX: Math.max(...spaces.map((s) => s.x)) + width / 2,
  minZ: Math.min(...spaces.map((s) => s.z)) - depth / 2,
  maxZ: Math.max(...spaces.map((s) => s.z)) + depth / 2,
})

export function middleOf(chairs: number): Middle {
  const M = MIDDLE
  const scale = middleScaleOf(chairs)
  const tile = { width: POLICY.width * scale, height: POLICY.height * scale }
  const pitch = tile.width * (1 + M.gap)
  const liberalZ = M.z - (tile.height + tile.height * M.rowGap) / 2
  const fascistZ = M.z + (tile.height + tile.height * M.rowGap) / 2
  const liberal = spacesIn({ x: 0, z: liberalZ, yaw: 0 }, lineSpaces(LIBERAL_TRACK, { gap: pitch }))
  const fascist = spacesIn({ x: 0, z: fascistZ, yaw: 0 }, lineSpaces(FASCIST_TRACK, { gap: pitch }))
  const tracker = spacesIn({ x: 0, z: M.z, yaw: 0 }, lineSpaces(TRACKER_LIMIT + 1, { gap: tile.width * M.trackerStep }))
  const slot = (space: Space, i: number) => onTable(space.x, space.z, { y: 0.03, scale, lean: `slot:${space.x}:${space.z}:${i}`, leanAmplitude: 0.02 })
  const [plateW, plateD] = [tile.width * M.plate, tile.height * M.plate]
  const labelRoom = tile.width * M.labelRoom
  const under = (space: Space): Place => ({ x: space.x, z: space.z + plateD / 2 + labelRoom / 2 })
  const liberalBox = boxOfSpaces(liberal, plateW, plateD)
  const fascistPlates = boxOfSpaces(fascist, plateW, plateD)
  const fascistBox = { ...fascistPlates, maxZ: fascistPlates.maxZ + labelRoom }
  const lastTracker = tracker[tracker.length - 1]!
  const pileX = fascistBox.maxX + tile.width * M.pileGap + tile.width / 2
  const draw = { x: -pileX, z: M.z, yaw: 0 }
  const discard = { x: pileX, z: M.z, yaw: 0 }
  // a pile and the count written under it
  const pileBox = (spot: Spot): TableBox => ({ minX: spot.x - tile.width / 2, maxX: spot.x + tile.width / 2, minZ: spot.z - tile.height / 2, maxZ: spot.z + tile.height / 2 + tile.height * 0.45 })
  const drawBox = pileBox(draw)
  const discardBox = pileBox(discard)
  const box = joinBoxes([liberalBox, fascistBox, drawBox, discardBox])!
  return {
    scale,
    tile,
    liberal,
    fascist,
    tracker,
    liberalSlots: liberal.map(slot),
    fascistSlots: fascist.map(slot),
    liberalLabels: liberal.map((space) => ({ x: space.x, z: space.z - plateD / 2 - labelRoom / 2 })),
    fascistLabels: fascist.map(under),
    trackerLabel: { x: lastTracker.x + tile.width * 0.75, z: lastTracker.z },
    labelHeight: tile.width * M.label,
    draw,
    discard,
    liberalBox: { ...liberalBox, minZ: liberalBox.minZ - labelRoom },
    fascistBox,
    drawBox,
    discardBox,
    box,
  }
}

/** Where the Policies are drawn from: the top of the Draw pile, face down */
export const drawPose = (middle: Middle): Pose => onTable(middle.draw.x, middle.draw.z, { y: 0.4, face: "down", scale: middle.scale })

/** The corners on the table of a box drawn in the frame of a seat */
export const quadOf = (box: TableBox, seat: Spot): Place[] => cornersOfBox(box, seat)

const worldQuad = (box: TableBox): Place[] => cornersOfBox(box, { x: 0, z: 0, yaw: 0 })

function mirrorPoints(shapes: readonly (readonly Place[])[]): Place[][] {
  return shapes.flatMap((quad) => quad.map(({ x, z }) => [{ x: -x, z }]))
}

/** What the camera centres the window on (`fitCamera`): the plate, the play area and the hand of every seat, the middle of the table, and the mirror image of all of it */
export function seenQuads(n: number, seated = true): Place[][] {
  const chairs = chairsOf(n, seated)
  const shapes = [...tableLines(n, seated).flatMap((line) => [line.plateBox, line.play, line.hand].map((box) => quadOf(box, line.seat))), worldQuad(middleOf(chairs).box)]
  return [...shapes, ...mirrorPoints(shapes)]
}

/** How much higher up the window than its flat model the camera sees the top of a hand that stands, in world units */
const HAND_RISE = 0.9

/** What the camera has to have in the window too, without it weighing on the centre: the opponents' hands where the camera sees them */
export const reachQuads = (n: number, seated = true): Place[][] => tableLines(n, seated).flatMap((line) => (line.viewer ? [] : [quadOf(line.hand, line.seat).map(({ x, z }) => ({ x, z: z - HAND_RISE }))]))
