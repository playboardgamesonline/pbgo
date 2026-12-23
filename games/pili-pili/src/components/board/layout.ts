import { Quaternion, Vector3 } from "three"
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
  type Spot,
  type TableBox,
} from "@pbgo/table"

/** A seat at the table: where the line of a player starts and the yaw that turns what lies in it to face the middle of the table, as the player who sits there sees it: the viewer's seat is at yaw 0 */
export type SeatSpot = Required<Spot>

/** A place on the table, in world units: x to the right, z toward the viewer */
export type Place = { x: number; z: number }

/** The width and height of a card of the game, in world units: the numbered cards, the Joker and the Mission cards are of one size, 5:7 */
export const CARD = { width: 1, height: 1.4 }

/** The tilt of the camera from the vertical, in degrees (`CAMERA` of `camera.ts` stands at it): a hand that stands is seen `height × tan(tilt)` farther than it lies */
export const VIEW_TILT = 46

/** The most cards a hand holds: seven dealt (Pass three cards, seven; Highest or lowest, seven), a card drawn with One more card coming to a hand of two */
export const HAND_MAX = 7

/** The fewest and the most players: what grows with the table goes between the two */
export const PLAYERS: [number, number] = [2, 8]

/**
 * The knobs of the layout, edited by the Layout folder of the debug panel (`scene.tsx` binds them with `useSettings`). Every player is one line along the axis of their seat, which faces the middle of the table: from the
 * middle outward their plate (the name, the Pilis, the bet and the tricks won) and their hand. What is played goes to the middle: the trick in a line, the Mission card of the round beyond it. Each value is given for a
 * table of two and of eight, and goes between the two in steps.
 */
export const LAYOUT_SETTINGS = {
  /** The ellipse the lines of the opponents start on. How far the camera stands is not a knob: it is fitted to the window (`fitCamera`) */
  radiusX2: 4.4,
  radiusX8: 6.2,
  radiusZ2: 5,
  radiusZ8: 5.3,
  /** How far toward the viewer the foot of their own line lies: further at a full table, whose side seats come down toward the viewer */
  viewerZ2: 2.5,
  viewerZ8: 3.6,
  /** The size of the cards that lie on the table (the trick and the Mission card), a share of a card of the game: the opponents' hands are 0.8 of it (`HELD_CARD_RATIO` of the kit) */
  cardScale2: 1.15,
  cardScale8: 0.95,
  /** The size of the plates: a small table is seen from nearer, so a plate of one size would look bigger there */
  plateScale2: 0.78,
  plateScale8: 0.9,
  /** z of the middle of the trick: toward the viewer, so that the room between the viewer's name and the trick is close to the room between the players across and the Mission card */
  trickZ2: 0,
  trickZ8: 0.6,
}

export const LAYOUT_FIELDS: Record<keyof typeof LAYOUT_SETTINGS, Field> = {
  radiusX2: ["ring radius x · 2 players", 3, 12, 0.1],
  radiusX8: ["ring radius x · 8 players", 3, 14, 0.1],
  radiusZ2: ["ring radius z · 2 players", 2, 10, 0.1],
  radiusZ8: ["ring radius z · 8 players", 2, 10, 0.1],
  viewerZ2: ["viewer line z · 2 players", 0, 10, 0.05],
  viewerZ8: ["viewer line z · 8 players", 0, 10, 0.05],
  cardScale2: ["card scale · 2 players", 0.3, 1.4, 0.01],
  cardScale8: ["card scale · 8 players", 0.3, 1.4, 0.01],
  plateScale2: ["plate size · 2 players", 0.3, 1.6, 0.01],
  plateScale8: ["plate size · 8 players", 0.3, 1.6, 0.01],
  trickZ2: ["trick z · 2 players", -2, 3, 0.05],
  trickZ8: ["trick z · 8 players", -2, 3, 0.05],
}

/** The chairs of a table: its players, and one more for a spectator, who has none in front */
export const chairsOf = (players: number, seated = true) => (seated ? players : players + 1)

/** The chairs of the fullest table, for what is laid out for a table whose size is not said: the smallest cards */
const FULL_TABLE = 8

/** What grows with the table, for `chairs` chairs, from the value for two to the value for eight */
const between = (chairs: number, few: number, many: number) => byPlayers(chairs, [few, many], PLAYERS)

/** The size of the cards that lie on a table of `chairs` chairs */
export const cardScaleOf = (chairs: number) => between(chairs, LAYOUT_SETTINGS.cardScale2, LAYOUT_SETTINGS.cardScale8)

/** How far toward the viewer the foot of their line lies at a table of `chairs` chairs */
export const viewerZOf = (chairs: number) => between(chairs, LAYOUT_SETTINGS.viewerZ2, LAYOUT_SETTINGS.viewerZ8)

/** The settings of the plates at a table of `chairs` chairs: the kit's, made `plateScale2` to `plateScale8` the size */
export const plateSettingsOf = (chairs: number) => scaledSeat(between(chairs, LAYOUT_SETTINGS.plateScale2, LAYOUT_SETTINGS.plateScale8))

/** The seat of each player: the viewer in front, the others on the ring in turn order (clockwise, p. 4), at the angles of the kit (`SEAT_ARCS`). A spectator sits at the places of a table of one more */
export function seats(ids: readonly string[], meId: string | null): Map<string, SeatSpot> {
  const R = LAYOUT_SETTINGS
  const viewer = ids.indexOf(meId ?? "")
  const ring = ringOf(ids.length, { radiusX: [R.radiusX2, R.radiusX8], radiusZ: [R.radiusZ2, R.radiusZ8], players: PLAYERS, first: SEAT_ARCS, viewerZ: viewerZOf(chairsOf(ids.length, viewer >= 0)), me: viewer < 0 ? null : viewer })
  return new Map(ids.map((id, i): [string, SeatSpot] => [id, ring[i]!]))
}

/** The settings of the hands that are held at a table of `chairs` chairs: the kit's, the cards at `HELD_CARD_RATIO` of the cards that lie on the table */
const heldSettings = (chairs: number) => heldFanFor(cardScaleOf(chairs))

/** The slots of the cards another player holds, a small fan of backs that stands, in the frame of their seat (`heldFan` of the kit) */
export function heldLayout(n: number, seat: SeatSpot, chairs = FULL_TABLE): Pose[] {
  return heldFan(n, seat.yaw, CARD, heldSettings(chairs))
}

/** A half turn about the vertical: what turns a card of a held fan round, its face to the middle of the table */
const HALF_TURN = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), Math.PI)

/**
 * The slots of a hand that everybody sees (Forehead, while the bets are made; Cards face up, once they are): the same fan, its cards turned round so that their faces look at the middle of the table, as a player holds
 * the cards on their forehead or lays them open
 */
export function shownLayout(n: number, seat: SeatSpot, chairs = FULL_TABLE): Pose[] {
  return heldLayout(n, seat, chairs).map((pose) => ({ ...pose, quaternion: HALF_TURN.clone().multiply(pose.quaternion) }))
}

/** The small round shadow under an opponent's hand */
export const heldShadowOf = (chairs = FULL_TABLE) => heldShadow(heldSettings(chairs))

/** Where a card played from an opponent's hand of `count` flies from: the left end of the fan, as the viewer sees it */
export function heldFrom(seat: SeatSpot, count: number, chairs = FULL_TABLE): Pose {
  return heldLeftPose(seat, (n) => heldLayout(n, seat, chairs), count)
}

/**
 * The viewer's hand, held on the screen a little left of its middle (`anchor` -0.24, as Odin and dnup hold theirs: nothing stands beside it, the bet is a moment at the top of the screen): the top three quarters of each card above the bottom edge (`y` 0.25, the kit's), the kit's inset and a
 * centred fan; a hand holds seven cards at the most, so the cards are big, packed until each shows the number of its top left corner
 */
export const HAND_SETTINGS = { ...SCREEN_HAND_SETTINGS, anchor: -0.24, size: 0.5, step: 0.62, room: 0.5, packed: 0.34, fan: 0.035, curve: 0.012, raise: 0.04, rotation: { x: -0.08, y: 0, z: 0 } }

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
  /** What chooses the player (a pass, a partner, a swap): the hand and the plate together */
  press: TableBox
}

/** How far behind the hand the light of a player who can be chosen reaches: a hand stands, so a side player's leans out of the box it stands on */
const PRESS_PAD = 0.5
/** The light's room round the words of the plate, which the line of the light would cross without it */
const PLATE_PAD = 0.18

/** The line of the player in `seat` at a table of `chairs` chairs: the plate stands above the hand */
export function lineOf(seat: SeatSpot, viewer: boolean, chairs: number): Line {
  const hand = viewer ? VIEWER_HAND : onAxis(joinBoxes(Array.from({ length: HAND_MAX }, (_, i) => frameBoxOfPoses(heldLayout(i + 1, seat, chairs), CARD, seat, { tilt: VIEW_TILT })))!)
  const settings = plateSettingsOf(chairs)
  const plate = plateAbove(hand, settings)
  const plateBox = plateBoxOf(plate, settings)
  const press = joinBoxes([viewer ? { ...plateBox } : hand, plateBox])!
  return { seat, viewer, hand, plate, plateBox, press: { ...press, minX: press.minX - PLATE_PAD, maxX: press.maxX + PLATE_PAD, minZ: press.minZ - PLATE_PAD, maxZ: press.maxZ + (viewer ? 0 : PRESS_PAD) } }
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
 * The middle of the table, on the bare table (no mat: the box has none): the trick in a line across it, in the order it was played, the first on the left, and beyond it, on the far side, the Mission card of the round,
 * face up, with the hourglass of the look on its right while Three seconds or Blind lets the players see their hands. It lies well above the bottom band of the window that the cookie banner covers. The table writes no
 * sentence: what to do is said by the light of what can be pressed.
 */
export const MIDDLE = {
  /** The most width the line of a trick spreads over, and the gap between two of its cards as a share of a card's width while it has the room */
  room: 5.2,
  gap: 0.12,
  /** The gap between the Mission card and the trick, as a share of a card's height, and how much bigger than a card of the trick the Mission card is: it is the rule of the round, read from every seat */
  missionGap: 0.32,
  missionScale: 1.2,
  /** The room kept round the trick in the zone a card is played into, in world units */
  pad: 0.4,
  /** The hourglass of the look: its height, as a share of a card's height, and the gap to the Mission card, a share of a card's width */
  timer: 0.75,
  timerGap: 0.5,
}

/** z of the middle of the trick at a table of `chairs` chairs */
export const trickZOf = (chairs: number) => between(chairs, LAYOUT_SETTINGS.trickZ2, LAYOUT_SETTINGS.trickZ8)

/** The size of the Mission card on a table of `chairs` chairs */
const missionCard = (chairs: number) => ({ width: tableCard(chairs).width * MIDDLE.missionScale, height: tableCard(chairs).height * MIDDLE.missionScale })

/** The size of a card that lies on a table of `chairs` chairs */
export const tableCard = (chairs: number) => ({ width: CARD.width * cardScaleOf(chairs), height: CARD.height * cardScaleOf(chairs) })

/** The step from one card of the trick to the next: a card and its gap, or less when a full trick of `players` cards would be wider than the room */
export function trickStep(players: number, chairs = players): number {
  const card = tableCard(chairs)
  return players > 1 ? Math.min(card.width * (1 + MIDDLE.gap), (MIDDLE.room - card.width) / (players - 1)) : 0
}

/**
 * Where card `order` of a trick of `count` cards lies at a table of `players` players: in a line in the order they were played, the line centred on the middle however many lie there, so that it opens from the middle as
 * the players play; a hair turned by the card's id, a hair higher than the card before it
 */
export function trickPose(order: number, count: number, players: number, id: number, chairs = players): Pose {
  const x = (order - (count - 1) / 2) * trickStep(players, chairs)
  return onTable(x, trickZOf(chairs), { y: 0.02 + order * 0.014, lean: `trick:${id}`, leanAmplitude: 0.03, scale: cardScaleOf(chairs) })
}

/** The box of a full trick, with the room round it: the zone a card is played into */
export function trickBox(players: number, chairs = players): TableBox {
  const card = tableCard(chairs)
  const half = ((players - 1) / 2) * trickStep(players, chairs) + card.width / 2 + MIDDLE.pad
  return { minX: -half, maxX: half, minZ: trickZOf(chairs) - card.height / 2 - MIDDLE.pad, maxZ: trickZOf(chairs) + card.height / 2 + MIDDLE.pad }
}

/** Where the Mission card lies: beyond the trick, face up, in the middle */
export function missionPose(chairs: number): Pose {
  return onTable(0, missionZ(chairs), { scale: cardScaleOf(chairs) * MIDDLE.missionScale })
}

const missionZ = (chairs: number) => {
  const card = tableCard(chairs)
  return trickZOf(chairs) - card.height * (0.5 + MIDDLE.missionScale / 2 + MIDDLE.missionGap) - MIDDLE.pad / 2
}

/** The box of the Mission card with the hourglass beside it */
export function missionBox(chairs: number): TableBox {
  const card = missionCard(chairs)
  const z = missionZ(chairs)
  return { minX: -card.width / 2, maxX: card.width / 2 + card.width * MIDDLE.timerGap + card.height * MIDDLE.timer * 0.6, minZ: z - card.height / 2, maxZ: z + card.height / 2 }
}

/** Where the hourglass of the look stands: on the right of the Mission card, and how tall it is */
export function timerSpot(chairs: number): { x: number; z: number; size: number } {
  const card = missionCard(chairs)
  return { x: card.width / 2 + card.width * MIDDLE.timerGap, z: missionZ(chairs), size: card.height * MIDDLE.timer }
}

/** Where the cards are dealt from: above the middle of the table, face down */
export function dealtFrom(chairs = FULL_TABLE): Pose {
  return onTable(0, trickZOf(chairs), { y: 1.6, face: "down", scale: cardScaleOf(chairs) })
}

/** Where a trick that is gathered goes: the foot of its winner's line, face down and small, where it is put aside (the viewer's own at the foot of the window) */
export function gatheredTo(seat: SeatSpot, chairs: number): Pose {
  return inFrame(seat, onTable(0, 0, { y: 0.05, face: "down", scale: cardScaleOf(chairs) * 0.6 }))
}

/** The boxes of the middle of the table, in the world: the trick and the Mission card */
export function middleBoxes(players: number, chairs = players): TableBox[] {
  return [trickBox(players, chairs), missionBox(chairs)]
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
