import {
  boxOfRect,
  byPlayers,
  cornersOfBox,
  type Field,
  frameBoxOfPoses,
  heldFanFor,
  heldFan,
  heldLeftPose,
  heldShadow,
  joinBoxes,
  onAxis,
  onTable,
  PILE_LABEL_GAP,
  PILE_LABEL_HEIGHT,
  type Plate,
  platePlace,
  plateQuad,
  readableTurn,
  plateBoxOf,
  scaledSeat,
  SEAT_ARCS,
  type Pose,
  row,
  SCREEN_HAND_SETTINGS,
  seats as ringOf,
  shifted,
  type Spot,
  type TableBox,
} from "@pbgo/table"

/** A seat at the table: where the line of a player starts and the yaw that turns what lies in it to face the middle of the table, as the player who sits there sees it: the viewer's seat is at yaw 0, a seat across from them at π, one on their left at -π/2 */
export type SeatSpot = Required<Spot>

/** A place on the table, in world units: x to the right, z toward the viewer */
export type Place = { x: number; z: number }

/** The width and height of a card of the game, in world units: the faces and the back of Sanity are 338 by 676 (1:2), the cream margin of the printed card included */
export const CARD = { width: 1, height: 2 }

/** The tilt of the camera from the vertical, in degrees (`CAMERA` of `camera.ts` stands at it): the hands that stand up are seen where the table lies `height × tan(tilt)` farther from the camera */
export const VIEW_TILT = 46

/** The most cards a hand holds: the nine dealt, since a play takes back one card at the most and puts down one at the least (rulebook, p. 1) */
export const HAND_MAX = 9

/** The most cards the set in the middle holds: a whole hand led at once */
export const MIDDLE_MAX = HAND_MAX

/**
 * The knobs of the layout, edited by the Layout folder of the debug panel (`scene.tsx` binds them with `useSettings`). Every player is one line along the axis of their seat, which faces the middle of the table: from the middle outward their plate (the name, the
 * points, who passed) and their hand. Odin has no play area of a player: what is played goes to the middle of the table. The ring is where each line starts, its outer end, the hand's foot. The hands are the kit's (the Held hands folder for the others', the Hand
 * folder for the viewer's, which is held on the screen).
 */
export const LAYOUT_SETTINGS = {
  /** The ellipse the lines of the opponents start on, for a table of two and for a table of six (in between, in steps). Its far end is the seat across, its sides those of the seats at the sides. How far the camera stands is not a knob: it is fitted to the window (`fitCamera`) */
  radiusX2: 4.9,
  radiusX6: 5.3,
  radiusZ2: 3.9,
  radiusZ6: 4.3,
  /**
   * How big the plates of the players are (the avatar, the name, the points), for a table of two and for a table of six: the camera comes nearer a small table, so a plate of one size would look bigger there. The owner likes them as they look at six, so a table of
   * two has smaller ones, which look the same size on the screen (`plateSettingsOf`, `scaledSeat` of the kit)
   */
  plateScale2: 0.7,
  plateScale6: 1,
  /**
   * How far toward the viewer the foot of their own line lies (their hand is held on the screen, so it is where the hand would be), for a table of two and for a table of six: further at a full table, whose seats on the sides come down toward the viewer (-30° at six),
   * so that the band at the foot of the window where the hand is held stays below them
   */
  viewerZ2: 2,
  viewerZ6: 4.6,
  /**
   * The size of the cards that lie on the table, a share of the card of the game, for a table of two and for a table of six: the set in the middle and the two piles. The hands that the opponents hold are 0.8 of it (`HELD_CARD_RATIO` of the kit: the owner's rule,
   * 2026-12-01), so the set reads first. A small table has bigger cards, a full one smaller ones (in steps in between). The viewer's hand, held on the screen, has a size of its own
   */
  cardScale2: 0.9,
  cardScale6: 0.76,
}

export const LAYOUT_FIELDS: Record<keyof typeof LAYOUT_SETTINGS, Field> = {
  radiusX2: ["ring radius x · 2 players", 3, 12, 0.1],
  radiusX6: ["ring radius x · 6 players", 3, 14, 0.1],
  radiusZ2: ["ring radius z · 2 players", 2, 10, 0.1],
  radiusZ6: ["ring radius z · 6 players", 2, 10, 0.1],
  plateScale2: ["plate size · 2 players", 0.3, 1.5, 0.01],
  plateScale6: ["plate size · 6 players", 0.3, 1.5, 0.01],
  viewerZ2: ["viewer line z · 2 players", 0, 10, 0.05],
  viewerZ6: ["viewer line z · 6 players", 0, 10, 0.05],
  cardScale2: ["card scale · 2 players", 0.3, 1.2, 0.01],
  cardScale6: ["card scale · 6 players", 0.3, 1.2, 0.01],
}

/** The chairs of a table: its players, and one more for a spectator, who has none in front (the ring of `seats` is that of the table with one more player) */
export const chairsOf = (players: number, seated = true) => (seated ? players : players + 1)

/** The chairs of the fullest table, for what is laid out for a table whose size is not said: the smallest cards */
const FULL_TABLE = 6

/** What grows with the table, for `chairs` chairs: from the value for two (the fewest) to the value for six (the most), in steps in between */
const between = (chairs: number, two: number, six: number) => byPlayers(chairs, [two, six], [2, 6])

/** The size of the cards that lie on a table of `chairs` chairs: the set in the middle and the piles, smaller as the table fills. The hands of the opponents are `HELD_CARD_RATIO` of it (`heldSettings`) */
export const cardScaleOf = (chairs: number) => between(chairs, LAYOUT_SETTINGS.cardScale2, LAYOUT_SETTINGS.cardScale6)

/**
 * The seat of each player around the table: the viewer in front, the others on the ring in turn order, the turn passing to the viewer's left (clockwise, p. 1), at the angles of the owner's rule (`SEAT_ARCS` of the kit: across at two, 30° and 150° at three, a
 * half turn at four, -15° to 195° at five, -30° to 210° at six). A spectator (`meId` null) sits at the places of a table with one more player. The ring is `seats` of the kit
 */
export function seats(ids: readonly string[], meId: string | null): Map<string, SeatSpot> {
  const R = LAYOUT_SETTINGS
  const viewer = ids.indexOf(meId ?? "")
  const ring = ringOf(ids.length, { radiusX: [R.radiusX2, R.radiusX6], radiusZ: [R.radiusZ2, R.radiusZ6], players: [2, 6], first: SEAT_ARCS, viewerZ: viewerZOf(chairsOf(ids.length, viewer >= 0)), me: viewer < 0 ? null : viewer })
  return new Map(ids.map((id, i): [string, SeatSpot] => [id, ring[i]!]))
}

/** How far toward the viewer the foot of their line lies at a table of `chairs` chairs */
export const viewerZOf = (chairs: number) => between(chairs, LAYOUT_SETTINGS.viewerZ2, LAYOUT_SETTINGS.viewerZ6)

/** The settings of the plates at a table of `chairs` chairs: the kit's, made `plateScale2` to `plateScale6` the size, so that a plate looks as big on the screen at every table. The scene draws the plates with them and the layout places them with the same */
export const plateSettingsOf = (chairs: number) => scaledSeat(between(chairs, LAYOUT_SETTINGS.plateScale2, LAYOUT_SETTINGS.plateScale6))

/** The settings of the hands that are held at a table of `chairs` chairs: the kit's, which its debug folder still tunes, with the cards at `HELD_CARD_RATIO` of the cards that lie on the table (`heldFanFor`) */
const heldSettings = (chairs: number) => heldFanFor(cardScaleOf(chairs))

/** The slots of the cards another player holds at a table of `chairs` chairs, a small fan of backs that stands, in the frame of their seat: `heldFan` of the kit, the cards 0.8 of the cards that lie on the table. The small round shadow under them is `heldShadowOf` */
export function heldLayout(n: number, seat: SeatSpot, chairs = FULL_TABLE): Pose[] {
  return heldFan(n, seat.yaw, CARD, heldSettings(chairs))
}

/** The small round shadow under an opponent's hand at a table of `chairs` chairs: how far it reaches for `n` cards, and how dark it is */
export const heldShadowOf = (chairs = FULL_TABLE) => heldShadow(heldSettings(chairs))

/** Where a card played from an opponent's hand of `count` flies from: the left end of the fan, as the viewer sees it (`heldLeftPose`), the hand still the size it was */
export function heldFrom(seat: SeatSpot, count: number, chairs = FULL_TABLE): Pose {
  return heldLeftPose(seat, (n) => heldLayout(n, seat, chairs), count)
}

/**
 * The viewer's hand, held at the bottom left of the screen as Courtisans holds its own (`ScreenHand`): the kit's numbers, but cards smaller and held a little higher, since the cards of Odin are tall (1:2) and a hand holds nine; all but flat (hardly a fan,
 * hardly a curve, the block hardly turned) and a hair in from the left edge, so that every card of the hand is whole on the screen; a card under the pointer comes forward only a little, since it rises with its state (`CardLook` of the scene); room up to a little over half the width of the window, short of the platform's message box at the bottom right; and cards that never overlap by more than a quarter of their width (`packed`), the hand shrinking instead.
 * A card picked lifts, grows and lies over its neighbours, and the cards of a set of one colour lie side by side in the sorted hand: a card between two picked ones must still show its middle to be picked in turn. `layout.test.ts` holds a hand of every
 * size clear of every plate, every opponent's hand and the middle of the table, and three quarters of every card of a hand of nine shown, in every window from an upright one to an ultra-wide one
 */
export const HAND_SETTINGS = { ...SCREEN_HAND_SETTINGS, anchor: -0.24, size: 0.42, x: 0.03, y: 0.36, room: 0.55, packed: 0.75, fan: 0.012, curve: 0.002, raise: 0.03, rotation: { x: -0.06, y: 0, z: 0 } }

/**
 * What the viewer's hand takes of the line of their seat: it is held on the screen and not on the table, so its place on the line is the foot of it, where the seat is, and their plate stands above it where an opponent's does. It reaches `VIEWER_ROOM` toward the
 * viewer: the camera is given it to see (`seenQuads`), so that the band at the foot of the window where the hand is held is kept for it and the plate stands above the hand, not beside it
 */
const VIEWER_ROOM = 0.6
const VIEWER_HAND: TableBox = { minX: -1, maxX: 1, minZ: 0, maxZ: VIEWER_ROOM }

/** The room between an opponent's hand and their plate, past the kit's gap */
const HELD_ROOM = 0.1

/** Everything of one player on the table, in the frame of their seat (x to the right of the player who sits there, the least z toward the middle of the table): the boxes of their hand and of their plate */
export type Line = {
  seat: SeatSpot
  viewer: boolean
  /** The hand of every size from one card to `HAND_MAX` together, as the camera sees it, so that nothing moves as cards are played and taken back. The viewer's takes no room: it is held on the screen */
  hand: TableBox
  /** Where the plate stands, from `plateAbove` of the kit, and what it covers */
  plate: Plate
  plateBox: TableBox
  /** The corners on the table of the plate as it is drawn (`plateQuad` of the kit), which the camera and the tests use */
  plateQuad: Place[]
}

/** The line of the player in `seat` at a table of `chairs` chairs, whether they are the viewer or not: the plate stands above the hand (`above` of a `Seat`) */
export function lineOf(seat: SeatSpot, viewer: boolean, chairs: number): Line {
  const hand = viewer ? VIEWER_HAND : onAxis(joinBoxes(Array.from({ length: HAND_MAX }, (_, i) => frameBoxOfPoses(heldLayout(i + 1, seat, chairs), CARD, seat, { tilt: VIEW_TILT })))!)
  const settings = plateSettingsOf(chairs)
  // the plate stands on the middle's side of the hand, in the slant of the seat and never upside down (`platePlace` of the kit, the owner's rule of 2026-12-16)
  // a hair of room past the hand: the backs of a held fan lean toward the camera a little past the box the camera is given
  const plate = platePlace(viewer ? hand : { ...hand, minZ: hand.minZ - HELD_ROOM }, seat, settings)
  return { seat, viewer, hand, plate, plateBox: plateBoxOf(plate, settings, undefined, readableTurn(seat.yaw)), plateQuad: plateQuad(plate, seat, settings) }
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

/**
 * The middle of the table, on the bare table (no mat: the owner asked for none): the set in the middle, in a row, the highest number first as its value reads (no number is written under it: the owner asked for none, the cards say it). On its left lie the cards set aside at the deal, face down, and on its
 * right the discard, face down too: piles the game only counts, each with its count under it. Pass is not on the table: it is held on the screen beside the viewer's hand (`HandAction`). It all lies well above the bottom band of the window that the banner of the
 * cookie settings covers, and clear of the plates and the hands of every table: `layout.test.ts` and `camera.test.ts` hold both. The table writes no sentence:
 * what to do is said by the ticker.
 */
export const MIDDLE = {
  /** The middle of the table, where the set lies (no mat is drawn: the owner asked for the bare table): its width, its depth, and z of its middle */
  mat: { width: 4.2, depth: 2.3, z: -0.9 },
  /** The row of the set in the middle: the most width it spreads over, and the widest and closest gaps between two of its cards, as shares of the width of a card (a card shows its number in the diamond of its top corners, so the closest keeps that diamond in sight) */
  row: { room: 4.1, gap: 1.08, closest: 0.42 },
  /** The clear space between the side of the mat and a pile */
  piles: { gap: 0.2 },
}

/** A thing lying on the table: where it lies and how big it is, in world units, along x and z */
export type Pad = { x: number; z: number; width: number; depth: number }

/** The mat, as a pad of the table */
export const matPlace = (): Pad => ({ x: 0, z: MIDDLE.mat.z, width: MIDDLE.mat.width, depth: MIDDLE.mat.depth })

/** The gap between two cards of a set of `n` at a table of `chairs` chairs: as wide as `gap` allows, closer when the row does not fit its room, and never closer than `closest` */
export function rowGap(n: number, chairs = FULL_TABLE): number {
  const card = CARD.width * cardScaleOf(chairs)
  const widest = card * MIDDLE.row.gap
  if (n <= 1) return widest
  return Math.max(card * MIDDLE.row.closest, Math.min(widest, (MIDDLE.row.room - card) / (n - 1)))
}

/** The slots of the set in the middle, `n` cards, in the middle of the mat, the first on the left (the highest number, as the value reads), each a hair higher than the one before so that the ones that overlap never fight for a pixel */
export function middlePoses(n: number, chairs = FULL_TABLE): Pose[] {
  return row(n, { gap: rowGap(n, chairs), rise: 0.012, scale: cardScaleOf(chairs) }).map((pose) => shifted(pose, { z: MIDDLE.mat.z }))
}

/** The box of the set in the middle at its widest, a whole hand */
export function middleBox(chairs = FULL_TABLE): TableBox {
  const height = CARD.height * cardScaleOf(chairs)
  return { minX: -MIDDLE.row.room / 2, maxX: MIDDLE.row.room / 2, minZ: MIDDLE.mat.z - height / 2, maxZ: MIDDLE.mat.z + height / 2 }
}

/** Where the two piles lie at a table of `chairs` chairs: the cards set aside on the left of the mat, the discard on its right, level with the middle of the mat */
export function pilePlaces(chairs = FULL_TABLE): { aside: Place; discard: Place } {
  const x = MIDDLE.mat.width / 2 + MIDDLE.piles.gap + (CARD.width * cardScaleOf(chairs)) / 2
  return { aside: { x: -x, z: MIDDLE.mat.z }, discard: { x, z: MIDDLE.mat.z } }
}

/** The box of a pile at a table of `chairs` chairs, with the count it writes under itself */
export function pileBox({ x, z }: Place, chairs = FULL_TABLE): TableBox {
  const width = CARD.width * cardScaleOf(chairs)
  const depth = CARD.height * cardScaleOf(chairs)
  return { minX: x - width / 2, maxX: x + width / 2, minZ: z - depth / 2, maxZ: z + depth / 2 + PILE_LABEL_GAP + PILE_LABEL_HEIGHT / 2 }
}

/** The boxes of the middle of the table, in the world: the middle and the two piles with their counts. Pass is held beside the hand on the screen, not on the table */
export function middleBoxes(chairs = FULL_TABLE): TableBox[] {
  const { aside, discard } = pilePlaces(chairs)
  return [boxOfRect(matPlace()), pileBox(aside, chairs), pileBox(discard, chairs)]
}

/** Where the cards are dealt from: above the middle of the mat, face down */
export function dealtFrom(chairs = FULL_TABLE): Pose {
  return onTable(0, MIDDLE.mat.z, { y: 1.6, face: "down", scale: cardScaleOf(chairs) })
}

/** The corners on the table of a box drawn in the frame of a seat, going round: what the camera has to bring into the window, and what the tests lay over one another */
export const quadOf = (box: TableBox, seat: Spot): Place[] => cornersOfBox(box, seat)

/** The corners of a box of the world (a seat's frame at the origin, unturned) */
const worldQuad = (box: TableBox): Place[] => cornersOfBox(box, { x: 0, z: 0, yaw: 0 })

/**
 * The mirror image of every corner of the shapes of the table, one point each: a point has no area, so the platform's boxes never count it as covered, and the table then reaches as far to the left as to the right, as seen from where the camera stands, so that the camera
 * stands across it.
 */
function mirrorPoints(shapes: readonly (readonly Place[])[]): Place[][] {
  return shapes.flatMap((quad) => quad.map(({ x, z }) => [{ x: -x, z }]))
}

/**
 * What the camera centres the window on (`fitCamera`): the plate and the hand of every seat (the viewer's, held on the screen, as the band at the foot of the line that it is held over), the middle of the table, and the mirror image of the corners of all of it
 * (`mirrorPoints`), so that the scene stays in the middle of the window and across it.
 */
export function seenQuads(n: number, seated = true): Place[][] {
  const shapes = [...tableLines(n, seated).flatMap((line) => [line.plateQuad, quadOf(line.hand, line.seat)]), ...middleBoxes(chairsOf(n, seated)).map(worldQuad)]
  return [...shapes, ...mirrorPoints(shapes)]
}

/**
 * What the camera has to have in the window too, without it weighing on the centre: the hands of the opponents where the camera sees them, which is higher than they lie (`HAND_RISE`), since a card that stands is seen higher than the flat model of the fit puts it
 */
export const reachQuads = (n: number, seated = true): Place[][] => tableLines(n, seated).flatMap((line) => (line.viewer ? [] : [quadOf(line.hand, line.seat).map(({ x, z }) => ({ x, z: z - HAND_RISE }))]))

/** How much higher up the window than its flat model the camera sees the top of a hand, in world units: the cards of a hand stand, and a camera that looks down on them from near sees their tops nearer to it than the model of the fit puts them */
const HAND_RISE = 1.2
