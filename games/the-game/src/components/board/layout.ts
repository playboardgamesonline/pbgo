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
  scaledSeat,
  SCREEN_HAND_SETTINGS,
  SEAT_ARCS,
  seats as ringOf,
  type Spot,
  type TableBox,
  worldQuad,
} from "@pbgo/table"

/**
 * The layout of the table, the way every card game of the platform lays its own: one line per player along the axis of their seat, the plate on the middle's side of the hand, the
 * opponents' hands as small fans of backs that stand, the viewer's held on the screen, the four rows in the middle. The knobs of `LAYOUT_SETTINGS` are given
 * for the fewest and the most players and go between the two (`byPlayers`), and the camera is fitted to the window from the boxes listed at the end (`seenQuads`, `reachQuads`).
 */

/** A seat at the table: where the line of a player starts and the yaw that turns what lies in it to face the middle, as the player who sits there sees it: the viewer's seat is at yaw 0 */
export type SeatSpot = Required<Spot>

/** The width and height of a card of the game, in world units: 59 by 91 millimetres, near enough two by three */
export const CARD = { width: 1, height: 1.54, radius: 0.1 }

/** The tilt of the camera from the vertical, in degrees (`CAMERA` of `camera.ts` stands at it): a hand that stands is seen `height × tan(tilt)` farther than it lies */
export const VIEW_TILT = 46

/** The most cards a hand holds: the eight of a player alone */
export const HAND_MAX = 8

/** The fewest and the most players of the game (`minPlayers`, `maxPlayers` of the engine): what grows with the table goes between the two */
export const PLAYERS: [number, number] = [1, 5]

/**
 * The ellipse the lines of the opponents start on, by the number of chairs (one more than the players for a table that is watched): as near the middle as leaves every plate and every hand clear of the rest (`layout.test.ts`). The seats stand
 * at other angles at each count, so one ring does not simply grow with the table. How far the camera stands is not a knob: it is fitted to the window (`fitCamera`)
 */
export const RINGS: Record<number, { x: number; z: number }> = { 1: { x: 5, z: 4 }, 2: { x: 3, z: 3.6 }, 3: { x: 5.75, z: 5 }, 4: { x: 5.4, z: 3.8 }, 5: { x: 6, z: 4.8 }, 6: { x: 5.25, z: 3.4 } }

/**
 * The knobs of the layout, edited by the Layout folder of the debug panel (`scene.tsx` binds them with `useSettings`; the panel never runs in production). Each is given for the fewest and the most players
 */
export const LAYOUT_SETTINGS = {
  /** How far toward the viewer the foot of their own line lies: further at a full table, whose side seats come down toward the viewer */
  viewerZFew: 2.75,
  viewerZMany: 2.75,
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
}

/** The line of the player in `seat` at a table of `chairs` chairs: the plate stands on the middle's side of the hand */
export function lineOf(seat: SeatSpot, viewer: boolean, chairs: number): Line {
  const hand = viewer ? VIEWER_HAND : onAxis(joinBoxes(Array.from({ length: HAND_MAX }, (_, i) => frameBoxOfPoses(heldLayout(i + 1, seat, chairs), CARD, seat, { tilt: VIEW_TILT })))!)
  const settings = plateSettingsOf(chairs)
  const plate = plateAbove(hand, settings)
  const plateBox = plateBoxOf(plate, settings)
  return { seat, viewer, hand, plate, plateBox }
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
 * The middle of the table: the two rows that go up on the left, the draw pile, the two that go down on the right. A row is its start card, small, and nearer the viewer the pile of the cards laid on it; the marks of the
 * players who ask something of it lie at its foot.
 */
export const MIDDLE = {
  /** The step from one column to the next, five of them */
  step: 1.6,
  start: { z: -1.62, scale: 0.82 },
  pile: { z: 0.22, scale: 1.24 },
  deckZ: -0.55,
  /** The button of the player who begins, at the foot of the draw pile */
  begin: { z: 0.95, width: 1.5, depth: 0.62 },
  marks: { z: 1.5, size: 0.46, step: 0.36 },
  /** The room round a pile in the zone that takes a card */
  pad: 0.1,
}

/** The columns of the four rows, the draw pile between the two pairs */
const COLUMNS = [-2, -1, 1, 2] as const
export const pileX = (pile: number): number => COLUMNS[pile]! * MIDDLE.step

export const startPose = (pile: number): Pose => onTable(pileX(pile), MIDDLE.start.z, { scale: MIDDLE.start.scale })

/** Where a card of a pile lies: `under` is the one the top card covers; a hair turned by the card, the same on every screen */
export const pilePose = (pile: number, card: number, under = false): Pose => onTable(pileX(pile), MIDDLE.pile.z, { y: under ? 0.02 : 0.034, lean: `pile:${card}`, scale: MIDDLE.pile.scale })

export const DECK: SeatSpot = { x: 0, z: MIDDLE.deckZ, yaw: 0 }

/** Where the cards are dealt and drawn from: the top of the draw pile */
export const deckPose = (): Pose => onTable(DECK.x, DECK.z, { y: 0.4, face: "down", scale: MIDDLE.pile.scale })

/** Where mark `i` of the `count` at the foot of a pile lies */
export const markSpot = (pile: number, i: number, count: number) => ({ x: pileX(pile) + (i - (count - 1) / 2) * MIDDLE.marks.step, z: MIDDLE.marks.z })

/** The zone of a pile, its start card with it: where a card picked is laid, and what a player presses to mark it */
export function pileBox(pile: number): TableBox {
  const { start, pile: own, pad } = MIDDLE
  const half = (CARD.width * own.scale) / 2 + pad
  return { minX: pileX(pile) - half, maxX: pileX(pile) + half, minZ: start.z - (CARD.height * start.scale) / 2 - pad, maxZ: own.z + (CARD.height * own.scale) / 2 + pad }
}

/** The boxes of the middle of the table, in the world: the five columns with the marks at their feet */
export function middleBoxes(): TableBox[] {
  return [...COLUMNS.map((_, pile) => ({ ...pileBox(pile), maxZ: MIDDLE.marks.z + MIDDLE.marks.size / 2 })), { ...pileBox(0), minX: -MIDDLE.step / 2 + 0.05, maxX: MIDDLE.step / 2 - 0.05 }]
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
