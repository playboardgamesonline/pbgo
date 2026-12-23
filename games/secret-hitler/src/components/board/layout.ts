import {
  byPlayers,
  cornersOfBox,
  type Field,
  frameBoxOfPoses,
  heldFan,
  heldFanFor,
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
  SCREEN_HAND_SETTINGS,
  scaledSeat,
  SEAT_ARCS,
  seats as ringOf,
  shifted,
  type Spot,
  type TableBox,
} from "@pbgo/table"

/**
 * The layout of the demo's table, the way every card game of the platform lays its own (Odin, Skull King, Pili Pili): one line per player along the axis of their seat, the plate on the middle's side of the hand, the
 * opponents' hands as small fans of backs that stand, the viewer's held on the screen, what is played in the middle. A new game keeps this file's shape and changes its zones: the knobs of `LAYOUT_SETTINGS` are given
 * for the fewest and the most players and go between the two (`byPlayers`), and the camera is fitted to the window from the boxes listed at the end (`seenQuads`, `reachQuads`).
 */

/** A seat at the table: where the line of a player starts and the yaw that turns what lies in it to face the middle, as the player who sits there sees it: the viewer's seat is at yaw 0 */
export type SeatSpot = Required<Spot>

/** A place on the table, in world units: x to the right, z toward the viewer */
export type Place = { x: number; z: number }

/** The width and height of a card of the game, in world units (5:7, the shape of a playing card). A game takes the proportions of its own cards, read from their pictures in Sanity */
export const CARD = { width: 1, height: 1.4 }

/** The tilt of the camera from the vertical, in degrees (`CAMERA` of `camera.ts` stands at it): a hand that stands is seen `height × tan(tilt)` farther than it lies */
export const VIEW_TILT = 46

/** The most cards a hand holds: the greatest `handSize` the demo's engine allows */
export const HAND_MAX = 8

/** The fewest and the most players of the game (`minPlayers`, `maxPlayers` of the engine): what grows with the table goes between the two */
export const PLAYERS: [number, number] = [2, 6]

/**
 * The knobs of the layout, edited by the Layout folder of the debug panel (`scene.tsx` binds them with `useSettings`; the panel never runs in production). Each is given for the fewest and the most players: one
 * ring crowds the full table or leaves the small one empty.
 */
export const LAYOUT_SETTINGS = {
  /** The ellipse the lines of the opponents start on. How far the camera stands is not a knob: it is fitted to the window (`fitCamera`) */
  radiusXFew: 4.6,
  radiusXMany: 6.4,
  radiusZFew: 3.8,
  radiusZMany: 5.4,
  /** How far toward the viewer the foot of their own line lies: further at a full table, whose side seats come down toward the viewer */
  viewerZFew: 2.2,
  viewerZMany: 5.6,
  /** The size of the cards that lie on the table, a share of a card of the game: the opponents' hands are 0.8 of it (`HELD_CARD_RATIO` of the kit) */
  cardScaleFew: 0.95,
  cardScaleMany: 0.78,
  /** The size of the plates: a small table is seen from nearer, so a plate of one size would look bigger there */
  plateScaleFew: 0.72,
  plateScaleMany: 0.95,
}

export const LAYOUT_FIELDS: Record<keyof typeof LAYOUT_SETTINGS, Field> = {
  radiusXFew: ["ring radius x · fewest players", 3, 12, 0.1],
  radiusXMany: ["ring radius x · most players", 3, 14, 0.1],
  radiusZFew: ["ring radius z · fewest players", 2, 10, 0.1],
  radiusZMany: ["ring radius z · most players", 2, 10, 0.1],
  viewerZFew: ["viewer line z · fewest players", 0, 10, 0.05],
  viewerZMany: ["viewer line z · most players", 0, 10, 0.05],
  cardScaleFew: ["card scale · fewest players", 0.3, 1.4, 0.01],
  cardScaleMany: ["card scale · most players", 0.3, 1.4, 0.01],
  plateScaleFew: ["plate size · fewest players", 0.3, 1.6, 0.01],
  plateScaleMany: ["plate size · most players", 0.3, 1.6, 0.01],
}

/** The chairs of a table: its players, and one more for a spectator, who has none in front */
export const chairsOf = (players: number, seated = true) => (seated ? players : players + 1)

/** The chairs of the fullest table, for what is laid out for a table whose size is not said: the smallest cards */
const FULL_TABLE = PLAYERS[1] + 1

/** What grows with the table, for `chairs` chairs, from the value for the fewest players to the value for the most */
const between = (chairs: number, few: number, many: number) => byPlayers(chairs, [few, many], PLAYERS)

/** The size of the cards that lie on a table of `chairs` chairs */
export const cardScaleOf = (chairs: number) => between(chairs, LAYOUT_SETTINGS.cardScaleFew, LAYOUT_SETTINGS.cardScaleMany)

/** How far toward the viewer the foot of their line lies at a table of `chairs` chairs */
export const viewerZOf = (chairs: number) => between(chairs, LAYOUT_SETTINGS.viewerZFew, LAYOUT_SETTINGS.viewerZMany)

/** The settings of the plates at a table of `chairs` chairs: the kit's, scaled */
export const plateSettingsOf = (chairs: number) => scaledSeat(between(chairs, LAYOUT_SETTINGS.plateScaleFew, LAYOUT_SETTINGS.plateScaleMany))

/** The seat of each player: the viewer in front, the others on the ring in turn order, at the angles of the kit (`SEAT_ARCS`, the same in every game). A spectator sits at the places of a table of one more */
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

/** The settings of the hands that are held at a table of `chairs` chairs: the kit's, the cards at `HELD_CARD_RATIO` of the cards that lie on the table */
const heldSettings = (chairs: number) => heldFanFor(cardScaleOf(chairs))

/** The slots of the cards another player holds, a small fan of backs that stands, in the frame of their seat (`heldFan` of the kit) */
export function heldLayout(n: number, seat: SeatSpot, chairs = FULL_TABLE): Pose[] {
  return heldFan(n, seat.yaw, CARD, heldSettings(chairs))
}

/** The small round shadow under an opponent's hand */
export const heldShadowOf = (chairs = FULL_TABLE) => heldShadow(heldSettings(chairs))

/** Where a card played from an opponent's hand of `count` flies from: the left end of the fan, as the viewer sees it */
export function heldFrom(seat: SeatSpot, count: number, chairs = FULL_TABLE): Pose {
  return heldLeftPose(seat, (n) => heldLayout(n, seat, chairs), count)
}

/**
 * The viewer's hand, held on the screen near its middle (`anchor`, as Odin, dnup and Love Letter hold theirs): three quarters of each card above the bottom edge, the kit's gap from the left edge (`inset`) and a centred
 * fan with no yaw and no roll (the owner's rules for every game, `docs/engine/04-build-a-game/11-what-every-game-does.md`). The cards are big and packed until each shows its corner
 */
export const HAND_SETTINGS = { ...SCREEN_HAND_SETTINGS, anchor: -0.22, size: 0.5, step: 0.62, room: 0.5, packed: 0.34, fan: 0.035, curve: 0.012, raise: 0.04, rotation: { x: -0.08, y: 0, z: 0 } }

/** What the viewer's hand takes of the line of their seat: it is held on the screen, so the foot of the line keeps a band for it, which the camera is given to see */
const VIEWER_ROOM = 0.6
const VIEWER_HAND: TableBox = { minX: -1, maxX: 1, minZ: 0, maxZ: VIEWER_ROOM }

/** Everything of one player on the table, in the frame of their seat (x to the right of who sits there, the least z toward the middle) */
export type Line = {
  seat: SeatSpot
  viewer: boolean
  /** The hand of every size together, as the camera sees it, so that nothing moves as cards are played */
  hand: TableBox
  plate: Plate
  plateBox: TableBox
  /** What chooses the player when a card targets them: the hand and the plate together */
  press: TableBox
}

/** The line of the player in `seat` at a table of `chairs` chairs: the plate stands on the middle's side of the hand */
export function lineOf(seat: SeatSpot, viewer: boolean, chairs: number): Line {
  const hand = viewer ? VIEWER_HAND : onAxis(joinBoxes(Array.from({ length: HAND_MAX }, (_, i) => frameBoxOfPoses(heldLayout(i + 1, seat, chairs), CARD, seat, { tilt: VIEW_TILT })))!)
  const settings = plateSettingsOf(chairs)
  const plate = plateAbove(hand, settings)
  const plateBox = plateBoxOf(plate, settings)
  return { seat, viewer, hand, plate, plateBox, press: joinBoxes([viewer ? { ...plateBox } : hand, plateBox])! }
}

/** The line of every player, by id */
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
 * The middle of the table, bare (no mat: a game has one only when its box has one): the trick in a line across it, in the order it was played, the first on the left, and the row of bid cards beyond it while the
 * players bid. It lies well above the bottom band of the window that the cookie banner covers. The table writes no sentence: what to do is said by the light of what can be pressed.
 */
export const MIDDLE = {
  /** z of the middle of the trick */
  trickZ: 0,
  /** The most width the line of a trick spreads over, and the gap between two of its cards as a share of a card's width while it has the room */
  room: 5.2,
  gap: 0.12,
  /** The room kept round the trick in the zone a card is played into, in world units */
  pad: 0.4,
  /** The row of bid cards: their size as a share of a table card, the gap between two as a share of their width, how far beyond the trick it lies, the widest it may be, and how much a card rises under the pointer */
  bidScale: 0.7,
  bidGap: 0.14,
  bidZ: -1.9,
  bidRoom: 7,
  bidHover: 0.25,
  /** The hourglass of a step with a clock: on the right of the trick, its height as a share of a card's height */
  timer: 0.8,
  timerGap: 0.6,
}

/** The size of a card that lies on a table of `chairs` chairs */
export const tableCard = (chairs: number) => ({ width: CARD.width * cardScaleOf(chairs), height: CARD.height * cardScaleOf(chairs) })

/** The step from one card of the trick to the next: a card and its gap, or less when a full trick of `players` cards would be wider than the room */
export function trickStep(players: number, chairs = players): number {
  const card = tableCard(chairs)
  return players > 1 ? Math.min(card.width * (1 + MIDDLE.gap), (MIDDLE.room - card.width) / (players - 1)) : 0
}

/** Where card `order` of the trick lies at a table of `players` players: the line of a full trick centred, a hair turned by the card's id (`lean`, the same on every client), a hair higher than the card before it */
export function trickPose(order: number, players: number, id: string, chairs = players): Pose {
  const x = (order - (players - 1) / 2) * trickStep(players, chairs)
  return onTable(x, MIDDLE.trickZ, { y: 0.02 + order * 0.014, lean: `trick:${id}`, leanAmplitude: 0.03, scale: cardScaleOf(chairs) })
}

/** The box of a full trick, with the room round it: the zone a card is played into */
export function trickBox(players: number, chairs = players): TableBox {
  const card = tableCard(chairs)
  const half = ((players - 1) / 2) * trickStep(players, chairs) + card.width / 2 + MIDDLE.pad
  return { minX: -half, maxX: half, minZ: MIDDLE.trickZ - card.height / 2 - MIDDLE.pad, maxZ: MIDDLE.trickZ + card.height / 2 + MIDDLE.pad }
}

/** The size of a bid card in a row of `count` at a table of `chairs` chairs: smaller when the row would be wider than its room */
export function bidScaleOf(count: number, chairs: number): number {
  const scale = cardScaleOf(chairs) * MIDDLE.bidScale
  const width = CARD.width * scale * (count + (count - 1) * MIDDLE.bidGap)
  return width > MIDDLE.bidRoom ? (scale * MIDDLE.bidRoom) / width : scale
}

/** Where bid card `k` of a row of `count` lies while the players bid: across the middle beyond the trick, the lowest on the left; raised when the pointer is over it */
export function bidRowPose(k: number, count: number, chairs: number, raised = false): Pose {
  const scale = bidScaleOf(count, chairs)
  const step = CARD.width * scale * (1 + MIDDLE.bidGap)
  const pose = onTable((k - (count - 1) / 2) * step, MIDDLE.bidZ, { scale })
  return raised ? shifted(pose, { y: MIDDLE.bidHover }) : pose
}

/** The box of the longest row of bid cards (a bid of none to a full hand) */
export function bidRowBox(chairs = FULL_TABLE): TableBox {
  const count = HAND_MAX + 1
  const scale = bidScaleOf(count, chairs)
  const half = ((count - 1) / 2) * CARD.width * scale * (1 + MIDDLE.bidGap) + (CARD.width * scale) / 2
  return { minX: -half, maxX: half, minZ: MIDDLE.bidZ - (CARD.height * scale) / 2, maxZ: MIDDLE.bidZ + (CARD.height * scale) / 2 }
}

/** Where the hourglass of a step with a clock stands, and how tall it is: on the right of the trick */
export function timerSpot(players: number, chairs = players): { x: number; z: number; size: number } {
  const card = tableCard(chairs)
  return { x: trickBox(players, chairs).maxX + card.width * MIDDLE.timerGap, z: MIDDLE.trickZ, size: card.height * MIDDLE.timer }
}

/** Where the cards are dealt from: above the middle of the table, face down */
export function dealtFrom(chairs = FULL_TABLE): Pose {
  return onTable(0, MIDDLE.trickZ, { y: 1.6, face: "down", scale: cardScaleOf(chairs) })
}

/** Where a trick that is gathered goes: the foot of its winner's line, face down and small, where it is put aside (the viewer's own at the foot of the window) */
export function gatheredTo(seat: SeatSpot, chairs: number): Pose {
  return inFrame(seat, onTable(0, 0, { y: 0.05, face: "down", scale: cardScaleOf(chairs) * 0.6 }))
}

/** The boxes of the middle of the table, in the world: the trick and the row of bids */
export function middleBoxes(players: number, chairs = players): TableBox[] {
  return [trickBox(players, chairs), bidRowBox(chairs)]
}

/** The corners on the table of a box drawn in the frame of a seat */
export const quadOf = (box: TableBox, seat: Spot): Place[] => cornersOfBox(box, seat)

const worldQuad = (box: TableBox): Place[] => cornersOfBox(box, { x: 0, z: 0, yaw: 0 })

/** The mirror image of every corner, one point each, so that the camera stands across the table */
function mirrorPoints(shapes: readonly (readonly Place[])[]): Place[][] {
  return shapes.flatMap((quad) => quad.map(({ x, z }) => [{ x: -x, z }]))
}

/** What the camera centres the window on (`fitCamera`): the plate and the hand of every seat, the middle of the table, and the mirror image of all of it */
export function seenQuads(n: number, seated = true): Place[][] {
  const chairs = chairsOf(n, seated)
  const shapes = [...tableLines(n, seated).flatMap((line) => [line.plateBox, line.hand].map((box) => quadOf(box, line.seat))), ...middleBoxes(n, chairs).map(worldQuad)]
  return [...shapes, ...mirrorPoints(shapes)]
}

/** How much higher up the window than its flat model the camera sees the top of a hand that stands, in world units */
const HAND_RISE = 1.1

/** What the camera has to have in the window too, without it weighing on the centre: the opponents' hands where the camera sees them */
export const reachQuads = (n: number, seated = true): Place[][] => tableLines(n, seated).flatMap((line) => (line.viewer ? [] : [quadOf(line.hand, line.seat).map(({ x, z }) => ({ x, z: z - HAND_RISE }))]))
