import {
  byPlayers,
  chairsOf,
  cornersOfBox,
  type Field,
  frameBoxOfPoses,
  heldFan,
  heldFanFor,
  heldLeftPose,
  heldShadow,
  joinBoxes,
  onAxis,
  onTable,
  type Place,
  type Plate,
  plateAbove,
  plateBoxOf,
  type Pose,
  readableTurn,
  scaledSeat,
  SCREEN_HAND_SETTINGS,
  screenHandFit,
  type ScreenView,
  SEAT_ARCS,
  seats as ringOf,
  type Spot,
  type TableBox,
  worldQuad,
} from "@pbgo/table"
import { Quaternion, Vector3 } from "three"

/**
 * The layout of the table, the way every card game of the platform lays its own: one line per player along the axis of their seat, the plate on the middle's side of the hand, the
 * opponents' hands as small fans of backs that stand, the viewer's held on the screen, the pile in the middle. The knobs of `LAYOUT_SETTINGS` are given
 * for the fewest and the most players and go between the two (`byPlayers`), and the camera is fitted to the window from the boxes listed at the end (`seenQuads`, `reachQuads`).
 */

/** A seat at the table: where the line of a player starts and the yaw that turns what lies in it to face the middle, as the player who sits there sees it: the viewer's seat is at yaw 0 */
export type SeatSpot = Required<Spot>

/** The width and height of a card of the game, in world units: 59 by 91 millimetres, near enough two by three */
export const CARD = { width: 1, height: 1.54, radius: 0.1 }

/** The tilt of the camera from the vertical, in degrees (`CAMERA` of `camera.ts` stands at it): a hand that stands is seen `height × tan(tilt)` farther than it lies */
export const VIEW_TILT = 46

/** The most cards a hand holds: the twelve of the last level of two players */
export const HAND_MAX = 12

/** The fewest and the most players of the game (`minPlayers`, `maxPlayers` of the engine): what grows with the table goes between the two */
export const PLAYERS: [number, number] = [2, 4]

/**
 * The ellipse the lines of the opponents start on, by the number of chairs (one more than the players for a table that is watched): as near the middle as leaves every plate and every hand clear of the rest (`layout.test.ts`). The seats stand
 * at other angles at each count, so one ring does not simply grow with the table. How far the camera stands is not a knob: it is fitted to the window (`fitCamera`)
 */
export const RINGS: Record<number, { x: number; z: number }> = { 2: { x: 3, z: 3 }, 3: { x: 5.4, z: 4.6 }, 4: { x: 5, z: 3.4 }, 5: { x: 5.6, z: 4.4 } }

/**
 * The knobs of the layout, edited by the Layout folder of the debug panel (`scene.tsx` binds them with `useSettings`; the panel never runs in production). Each is given for the fewest and the most players
 */
export const LAYOUT_SETTINGS = {
  /** How far toward the viewer the foot of their own line lies: further at a full table, whose side seats come down toward the viewer */
  viewerZFew: 3,
  viewerZMany: 3,
  /** The size of the cards that lie on the table, a share of a card of the game: the opponents' hands are 0.8 of it (`HELD_CARD_RATIO` of the kit) */
  cardScaleFew: 0.9,
  cardScaleMany: 0.8,
  /** The size of the plates: a small table is seen from nearer, so a plate of one size would look bigger there */
  plateScaleFew: 0.72,
  plateScaleMany: 0.95,
}

export const LAYOUT_FIELDS: Record<keyof typeof LAYOUT_SETTINGS, Field> = {
  viewerZFew: ["viewer line z · fewest players", 0, 10, 0.05],
  viewerZMany: ["viewer line z · most players", 0, 10, 0.05],
  cardScaleFew: ["card scale · fewest players", 0.3, 1.4, 0.01],
  cardScaleMany: ["card scale · most players", 0.3, 1.4, 0.01],
  plateScaleFew: ["plate size · fewest players", 0.3, 1.6, 0.01],
  plateScaleMany: ["plate size · most players", 0.3, 1.6, 0.01],
}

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
  const viewer = ids.indexOf(meId ?? "")
  const { x, z } = RINGS[chairsOf(ids.length, viewer >= 0)]!
  const ring = ringOf(ids.length, {
    radiusX: x,
    radiusZ: z,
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
export const HAND_SETTINGS = { ...SCREEN_HAND_SETTINGS, anchor: 0, size: 0.5, step: 0.62, room: 0.41, packed: 0.26, fan: 0.035, curve: 0.012, raise: 0.04, rotation: { x: -0.08, y: 0, z: 0 } }

/** Where the hand ends, as a share of the picture's half width from its middle: it grows to the left from there, so that the buttons at its right never move and a card that is played leaves the others where they are (the owner, 2026-12-30) */
const HAND_END = -0.08
/** A screen as tall as a tablet's has less room at the right of the hand, before the chat */
const NARROW = { aspect: 1.5, end: -0.16 }

/** The settings of a hand of `count` cards held so that it ends at `HAND_END` */
export const handSettings = (count: number, view: ScreenView) => {
  const { scale, step } = screenHandFit(Math.max(1, count), view, CARD, HAND_SETTINGS)
  const end = view.halfWidth / view.halfHeight < NARROW.aspect ? NARROW.end : HAND_END
  return { ...HAND_SETTINGS, anchor: end - (Math.max(0, count - 1) * step + CARD.width * scale) / 2 / view.halfWidth }
}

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
}

/** The line of the player in `seat` at a table of `chairs` chairs: the plate stands on the middle's side of the hand */
export function lineOf(seat: SeatSpot, viewer: boolean, chairs: number): Line {
  const hand = viewer ? VIEWER_HAND : onAxis(joinBoxes(Array.from({ length: HAND_MAX }, (_, i) => frameBoxOfPoses(heldLayout(i + 1, seat, chairs), CARD, seat, { tilt: VIEW_TILT })))!)
  const settings = plateSettingsOf(chairs)
  const plate = plateAbove(hand, settings)
  const plateBox = plateBoxOf(plate, settings)
  return { seat, viewer, hand, plate, plateBox }
}

/** READY over the name of a player: how tall it is, in heights of the name, and the air between the two */
const READY = { height: 0.72, gap: 0.3 }

/** Where READY lies for the player of a line, in the frame of their seat: over their name as it is read, turned as it is */
export function readyPlace({ seat, plate }: Line, chairs: number) {
  const { nameHeight } = plateSettingsOf(chairs)
  const turn = readableTurn(seat.yaw)
  const height = nameHeight * READY.height
  const off = nameHeight * (0.5 + READY.gap) + height / 2
  return { x: plate.x, z: plate.z + (turn === 0 ? -off : off), turn, height }
}

/** The card a player shows for a star: held up over their hand, large and facing the camera, whichever way they sit */
const SHOWN = { scale: 1.05, y: 1.65, near: 0.55, tilt: 0.62 }
export const shownPose = ({ seat, hand }: Line): Pose => {
  const inward = (hand.minZ + hand.maxZ) / 2
  const flat = onTable(seat.x + Math.sin(seat.yaw) * inward, seat.z + Math.cos(seat.yaw) * inward + SHOWN.near, { y: SHOWN.y, scale: SHOWN.scale })
  flat.quaternion.premultiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), SHOWN.tilt))
  return flat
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
 * The middle of the table: the pile of the cards played, big; on its left the card of the level and, nearer the viewer, the cards set aside; on its right the lives and, nearer the viewer,
 * the stars.
 */
export const MIDDLE = {
  pile: { z: -0.35, scale: 1.36 },
  /** The middle of the two sides, how wide they are and where their two lines lie */
  side: { x: 2.35, width: 2.1, far: -0.78, near: 0.62 },
  level: 0.84,
  lives: { scale: 0.84, step: 0.36 },
  stars: { scale: 0.84, step: 0.44 },
  aside: { scale: 0.84, step: 0.4 },
  /** The room round a pile in the zone that takes a card */
  pad: 0.1,
}

const { side } = MIDDLE

/** Where a card of the pile lies: `under` is the one the top card covers; a hair turned by the card, the same on every screen */
export const pilePose = (card: number, under = false): Pose => onTable(0, MIDDLE.pile.z, { y: under ? 0.02 : 0.034, lean: `pile:${card}`, scale: MIDDLE.pile.scale })

export const levelPose = (): Pose => onTable(-side.x, side.far, { scale: MIDDLE.level })

/** Where the cards are dealt from: over the card of the level */
export const dealPose = (): Pose => onTable(-side.x, side.far, { y: 0.4, face: "down", scale: MIDDLE.level })

/** `count` cards in a line that never gets wider than its side, each over the one before */
function line(count: number, x: number, z: number, { scale, step }: { scale: number; step: number }): Pose[] {
  const apart = Math.min(step, (side.width - CARD.width * scale) / Math.max(1, count - 1))
  return Array.from({ length: count }, (_, i) => onTable(x + (i - (count - 1) / 2) * apart, z, { y: 0.02 + i * 0.012, scale }))
}

export const lifePoses = (count: number) => line(count, side.x, side.far, MIDDLE.lives)
export const starPoses = (count: number) => line(count, side.x, side.near, MIDDLE.stars)
export const asidePoses = (count: number) => line(count, -side.x, side.near, MIDDLE.aside)

/** The middle of the lives and of the stars, where what is lost or won of them bursts */
export const TOKENS = { lives: { x: side.x, z: side.far }, stars: { x: side.x, z: side.near } }

const boxAround = (x: number, z: number, width: number, scale: number): TableBox => ({ minX: x - width / 2, maxX: x + width / 2, minZ: z - (CARD.height * scale) / 2 - MIDDLE.pad, maxZ: z + (CARD.height * scale) / 2 + MIDDLE.pad })

/** The zone of the pile, where a card is played, and the one of the stars, which asks the others for one */
export const pileBox = (): TableBox => boxAround(0, MIDDLE.pile.z, CARD.width * MIDDLE.pile.scale + 2 * MIDDLE.pad, MIDDLE.pile.scale)
export const starsBox = (): TableBox => boxAround(side.x, side.near, side.width, MIDDLE.stars.scale)

/** The boxes of the middle of the table, in the world: its two sides, the pile */
export function middleBoxes(): TableBox[] {
  const far = { minZ: side.far - (CARD.height * MIDDLE.level) / 2, maxZ: starsBox().maxZ }
  return [
    { ...far, minX: -side.x - side.width / 2, maxX: -side.x + side.width / 2 },
    pileBox(),
    { ...far, minX: side.x - side.width / 2, maxX: side.x + side.width / 2 },
  ]
}

/** What the camera centres the window on (`fitCamera`): the plate and the hand of every seat, the middle of the table */
export function seenQuads(n: number, seated = true): Place[][] {
  const shapes = [...tableLines(n, seated).flatMap((line) => [line.plateBox, line.hand].map((box) => cornersOfBox(box, line.seat))), ...middleBoxes().map(worldQuad)]
  return shapes
}

/** How much higher up the window than its flat model the camera sees the top of a hand that stands, in world units */
const HAND_RISE = 1.1

/** What the camera has to have in the window too, without it weighing on the centre: the opponents' hands where the camera sees them */
export const reachQuads = (n: number, seated = true): Place[][] => tableLines(n, seated).flatMap((line) => (line.viewer ? [] : [cornersOfBox(line.hand, line.seat).map(({ x, z }) => ({ x, z: z - HAND_RISE }))]))
