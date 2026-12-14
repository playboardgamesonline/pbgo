import { dealOf, MAX_PLAYERS, MIN_PLAYERS } from "@trio/engine"
import {
  byPlayers,
  HELD_FAN_SETTINGS,
  cornersOfBox,
  type Field,
  frameBoxOfPoses,
  heldFan,
  heldFanFor,
  heldShadow,
  inFrame,
  joinBoxes,
  leftEndIsFirst,
  onAxis,
  onTable,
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
} from "@pbgo/table"

/** A seat at the table: where the line of a player starts and the yaw that turns what lies in it to face the middle of the table, as the player who sits there sees it: the viewer's seat is at yaw 0, a seat across from them at π, one on their left at -π/2 */
export type SeatSpot = Required<Spot>

/** A place on the table, in world units: x to the right, z toward the viewer */
export type Place = { x: number; z: number }

/** The width and height of a card of the game, in world units: the faces and the back of Sanity are 378 by 591, the black border of the printed card included */
export const CARD = { width: 1, height: 591 / 378 }

/** The tilt of the camera from the vertical, in degrees (`CAMERA` of `camera.ts` stands at it): the hands that stand up are seen where the table lies `height × tan(tilt)` farther from the camera */
export const VIEW_TILT = 40

/** The most cards a hand holds: the nine dealt at three players (leaflet p. 2); a hand only shrinks, a card revealed coming back to its place */
export const HAND_MAX = dealOf(MIN_PLAYERS).hand

/** The cards a hand holds at the deal, at a table of `players` (9, 7, 6 or 5) */
export const handMaxOf = (players: number) => dealOf(Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, players))).hand

/** The places of the middle at a table of `players` (9, 8, 6 or 6) */
export const middleCountOf = (players: number) => dealOf(Math.min(MAX_PLAYERS, Math.max(MIN_PLAYERS, players))).middle

/** The most cards one hand shows in front of its player in a turn: a turn reveals three cards at the most */
export const SHOWN_MAX = 3

/** The trios a player's row keeps room for: the three that win the Simple mode. The Spicy mode can give more, which then lie closer together */
export const TRIO_ROOM = 3

/**
 * The knobs of the layout, edited by the Layout folder of the debug panel (`scene.tsx` binds them with `useSettings`). Every player is one line along the axis of their seat, which faces the middle of the table: from the middle outward their plate (the name),
 * the cards revealed from their hand in the turn under way, the trios they won, and their hand. The ring is where each line starts, its outer end, the hand's foot. The hands are the kit's numbers (the Held hands folder for the others', the Hand folder for
 * the viewer's, which is held on the screen).
 */
export const LAYOUT_SETTINGS = {
  /** The ellipse the lines of the opponents start on, for a table of three and for a table of six (in between, in steps). How far the camera stands is not a knob: it is fitted to the window (`fitCamera`) */
  radiusX3: 5.8,
  radiusX6: 5.6,
  radiusZ3: 4.6,
  radiusZ6: 4.8,
  /** How big the plates of the players are (the avatar, the name), for a table of three and for a table of six: the camera comes nearer a small table, so a plate of one size would look bigger there */
  plateScale3: 0.75,
  plateScale6: 1,
  /** How far toward the viewer the foot of their own line lies (their hand is held on the screen, so it is where the hand would be), for a table of three and for a table of six */
  viewerZ3: 3.8,
  viewerZ6: 4.3,
  /**
   * The size of the cards that lie on the table, a share of the card of the game, for a table of three and for a table of six: the places of the middle and the cards revealed in front of a player. The hands that the opponents hold are 0.8 of it
   * (`HELD_CARD_RATIO` of the kit: the owner's rule), so what is revealed reads first
   */
  cardScale3: 0.88,
  cardScale6: 0.72,
  /** The trios won, a share of the cards that lie on the table: they are a record, and small */
  trioScale: 0.6,
  /** How far apart the three cards of a trio lie, a share of the width of a card of the trio: they overlap, each one's corner in sight */
  trioStep: 0.22,
  /** The clear space between two trios, in world units */
  trioGap: 0.12,
  /** How far apart two cards revealed from one hand lie, a share of the width of a card: they overlap a little, the number in the top corner of each in sight (the cards of one hand in a turn are of one number, but for the last card of a turn that fails) */
  shownStep: 0.62,
  /** The clear space between the rows of a player's line: the hand, the trios, the cards revealed */
  lineGap: 0.16,
  /** The clear space between the trios and the cards revealed, which share a row, in world units */
  rowGap: 0.3,
  /** The middle of the table: where the middle of its places lies (z), and the distance between two places, a share of a card's width across and of its height down */
  middleZ: -0.3,
  middleGapX: 1.1,
  middleGapZ: 1.08,
}

export const LAYOUT_FIELDS: Record<keyof typeof LAYOUT_SETTINGS, Field> = {
  radiusX3: ["ring radius x · 3 players", 3, 14, 0.1],
  radiusX6: ["ring radius x · 6 players", 3, 14, 0.1],
  radiusZ3: ["ring radius z · 3 players", 2, 12, 0.1],
  radiusZ6: ["ring radius z · 6 players", 2, 12, 0.1],
  plateScale3: ["plate size · 3 players", 0.3, 1.5, 0.01],
  plateScale6: ["plate size · 6 players", 0.3, 1.5, 0.01],
  viewerZ3: ["viewer line z · 3 players", 0, 10, 0.05],
  viewerZ6: ["viewer line z · 6 players", 0, 10, 0.05],
  cardScale3: ["card scale · 3 players", 0.3, 1.2, 0.01],
  cardScale6: ["card scale · 6 players", 0.3, 1.2, 0.01],
  trioScale: ["trio card scale (of a card)", 0.3, 1, 0.01],
  trioStep: ["trio overlap step", 0.05, 1, 0.01],
  trioGap: ["gap between two trios", 0, 1, 0.01],
  shownStep: ["step between two cards revealed (of a card)", 0.3, 1.3, 0.01],
  lineGap: ["gap between the rows of a line", 0, 1, 0.01],
  rowGap: ["gap between the trios and the cards revealed", 0, 1.5, 0.01],
  middleZ: ["middle z", -4, 4, 0.05],
  middleGapX: ["middle: step across (of a card)", 1, 2, 0.01],
  middleGapZ: ["middle: step down (of a card)", 1, 2, 0.01],
}

/** The chairs of a table: its players, and one more for a spectator, who has none in front (the ring of `seats` is that of the table with one more player) */
export const chairsOf = (players: number, seated = true) => (seated ? players : players + 1)

/** The chairs of the fullest table, for what is laid out for a table whose size is not said: the smallest cards */
const FULL_TABLE = MAX_PLAYERS

/** What grows with the table, for `chairs` chairs: from the value for three (the fewest) to the value for six (the most), in steps in between */
const between = (chairs: number, three: number, six: number) => byPlayers(chairs, [three, six], [MIN_PLAYERS, MAX_PLAYERS])

/** The size of the cards that lie on a table of `chairs` chairs: the places of the middle and the cards revealed, smaller as the table fills. The hands of the opponents are `HELD_CARD_RATIO` of it (`heldSettings`) */
export const cardScaleOf = (chairs: number) => between(chairs, LAYOUT_SETTINGS.cardScale3, LAYOUT_SETTINGS.cardScale6)

/** The size of the cards of the trios won at a table of `chairs` chairs */
export const trioScaleOf = (chairs: number) => cardScaleOf(chairs) * LAYOUT_SETTINGS.trioScale

/**
 * The seat of each player around the table: the viewer in front, the others on the ring in turn order, the turn passing to the viewer's left (clockwise, leaflet p. 3), at the angles of the owner's rule (`SEAT_ARCS` of the kit: 120° and 240° at three, a
 * quarter turn apart at four, 75° apart at five, 60° at six). A spectator (`meId` null) sits at the places of a table with one more player. The ring is `seats` of the kit
 */
export function seats(ids: readonly string[], meId: string | null): Map<string, SeatSpot> {
  const R = LAYOUT_SETTINGS
  const viewer = ids.indexOf(meId ?? "")
  const ring = ringOf(ids.length, {
    radiusX: [R.radiusX3, R.radiusX6],
    radiusZ: [R.radiusZ3, R.radiusZ6],
    players: [MIN_PLAYERS, MAX_PLAYERS],
    first: SEAT_ARCS,
    viewerZ: viewerZOf(chairsOf(ids.length, viewer >= 0)),
    me: viewer < 0 ? null : viewer,
  })
  return new Map(ids.map((id, i): [string, SeatSpot] => [id, ring[i]!]))
}

/** How far toward the viewer the foot of their line lies at a table of `chairs` chairs */
export const viewerZOf = (chairs: number) => between(chairs, LAYOUT_SETTINGS.viewerZ3, LAYOUT_SETTINGS.viewerZ6)

/** The settings of the plates at a table of `chairs` chairs: the kit's, made `plateScale3` to `plateScale6` the size. The scene draws the plates with them and the layout places them with the same */
export const plateSettingsOf = (chairs: number) => scaledSeat(between(chairs, LAYOUT_SETTINGS.plateScale3, LAYOUT_SETTINGS.plateScale6))

/**
 * How the hands of the opponents are held: the kit's numbers (`HELD_FAN_SETTINGS`), but the cards further apart at their feet, hardly fanned and hardly leaning back, more at a seat on a side (the owner, 2026-12-14: the hands straighter, their ends easy to press): the two ends of a hand are what a player presses in Trio
 * (the lowest and the highest card, leaflet p. 3), and a hand seen from a quarter turn is otherwise all but edge on, its far end hidden behind the others. The Held hands folder of the debug panel edits this object
 */
export const HELD_SETTINGS = { ...HELD_FAN_SETTINGS, gap: 0.34, lean: 1.1, sideLean: 1.1, roll: 0, arc: 0, stack: 0.05 }

/** The settings of the hands that are held at a table of `chairs` chairs: `HELD_SETTINGS`, with the cards at `HELD_CARD_RATIO` of the cards that lie on the table (`heldFanFor`) */
const heldSettings = (chairs: number) => heldFanFor(cardScaleOf(chairs), HELD_SETTINGS)

/** The slots of the cards another player holds at a table of `chairs` chairs, a small fan of backs that stands, in the frame of their seat: `heldFan` of the kit. The small round shadow under them is `heldShadowOf` */
export function heldLayout(n: number, seat: SeatSpot, chairs = FULL_TABLE): Pose[] {
  return heldFan(n, seat.yaw, CARD, heldSettings(chairs))
}

/** The small round shadow under an opponent's hand at a table of `chairs` chairs: how far it reaches for `n` cards, and how dark it is */
export const heldShadowOf = (chairs = FULL_TABLE) => heldShadow(heldSettings(chairs))

/**
 * Which slot of an opponent's fan of `count` holds their lowest card and which their highest: the lowest at the left end as the viewer sees it and the highest at the right end, as the viewer holds their own hand on the screen, lowest first. The backs tell
 * nothing, so this is the board's rule, and the word over the end under the pointer says it
 */
export function endSlots(seat: SeatSpot, count: number, chairs = FULL_TABLE): { lowest: number; highest: number } {
  const first = leftEndIsFirst(seat, (n) => heldLayout(n, seat, chairs))
  const last = Math.max(0, count - 1)
  return first ? { lowest: 0, highest: last } : { lowest: last, highest: 0 }
}

/** The pose on the table of the card at an end of an opponent's fan of `count` cards: where a card revealed from it sets out, the hand still the size it was */
export function endPose(seat: SeatSpot, count: number, end: "lowest" | "highest", chairs = FULL_TABLE): Pose {
  const slots = heldLayout(Math.max(1, count), seat, chairs)
  return inFrame(seat, slots[endSlots(seat, Math.max(1, count), chairs)[end]]!)
}

/**
 * The viewer's hand, held at the bottom left of the screen as Courtisans holds its own (`ScreenHand`): the kit's numbers, but cards a little smaller and held a little higher, since a hand holds nine at three players; all but flat (hardly a fan, hardly a curve,
 * the block hardly turned) and a hair in from the left edge, so that every card of the hand is whole on the screen and its number, in its top corners, in sight; room up to a little under half the width of the window, short of the viewer's own row of
 * cards in the middle of the front of the table; a card under the pointer comes forward only a little. Only the two ends of the hand are ever pressed (leaflet p. 4), so the cards between them may overlap closely, each one's left corner in sight
 */
export const HAND_SETTINGS = { ...SCREEN_HAND_SETTINGS, size: 0.44, x: 0.03, y: 0.36, room: 0.4, packed: 0.42, fan: 0.012, curve: 0.002, raise: 0.03, rotation: { x: -0.06, y: 0.04, z: -0.02 } }

/**
 * What the viewer's hand takes of the line of their seat: it is held on the screen and not on the table, so its place on the line is the foot of it, where the seat is, and their rows and their plate stand above it where an opponent's do. It reaches `VIEWER_ROOM`
 * toward the viewer: the camera is given it to see (`seenQuads`), so that the band at the foot of the window where the hand is held is kept for it
 */
const VIEWER_ROOM = 0.85
const VIEWER_HAND: TableBox = { minX: -1, maxX: 1, minZ: 0, maxZ: VIEWER_ROOM }

/** The width of a row of the cards revealed from one hand, three at the most, at a table of `chairs` chairs */
const shownWidth = (chairs: number) => CARD.width * cardScaleOf(chairs) * (1 + (SHOWN_MAX - 1) * LAYOUT_SETTINGS.shownStep)

/** The width of one trio, its three cards overlapping, at a table of `chairs` chairs */
const trioWidth = (chairs: number) => CARD.width * trioScaleOf(chairs) * (1 + 2 * LAYOUT_SETTINGS.trioStep)

/** The width of the row of trios at a table of `chairs` chairs: the room of `TRIO_ROOM` of them */
const triosWidth = (chairs: number) => TRIO_ROOM * trioWidth(chairs) + (TRIO_ROOM - 1) * LAYOUT_SETTINGS.trioGap

/** Everything of one player on the table, in the frame of their seat (x to the right of the player who sits there, the least z toward the middle of the table): the boxes of their hand, their trios, the cards revealed from their hand, and their plate */
export type Line = {
  seat: SeatSpot
  viewer: boolean
  /** The hand of every size from one card to the most it holds, together, as the camera sees it, so that nothing moves as cards are revealed and put back. The viewer's takes no room on the table: it is held on the screen */
  hand: TableBox
  /** The trios won: the viewer's left of the row between the hand and the plate */
  trios: TableBox
  /** The cards revealed from the hand in the turn under way: the viewer's right of that row */
  shown: TableBox
  /** Where the plate stands, from `plateAbove` of the kit, and what it covers */
  plate: Plate
  plateBox: TableBox
}

/**
 * The line of the player in `seat` at a table of `chairs` chairs, whether they are the viewer or not, whose hand holds `handMax` cards at the most: from the outer end inward the hand, then one row with the trios won on the viewer's left and the cards revealed on
 * their right (a line as shallow as it can be, so that the camera stands near: the far seats lie under the corners of the window, where the platform's boxes are), and the plate above it (`above` of a `Seat`)
 */
export function lineOf(seat: SeatSpot, viewer: boolean, chairs: number, handMax = HAND_MAX): Line {
  const L = LAYOUT_SETTINGS
  const hand = viewer ? VIEWER_HAND : onAxis(joinBoxes(Array.from({ length: handMax }, (_, i) => frameBoxOfPoses(heldLayout(i + 1, seat, chairs), CARD, seat, { tilt: VIEW_TILT })))!)
  const trioDepth = CARD.height * trioScaleOf(chairs)
  const shownDepth = CARD.height * cardScaleOf(chairs)
  // the row is centred on the axis. The viewer's left is the seat's own left at the viewer's seat, and its right at every other, whose cards are turned to be read from the middle
  const width = triosWidth(chairs) + L.rowGap + shownWidth(chairs)
  const depth = Math.max(trioDepth, shownDepth)
  const maxZ = hand.minZ - L.lineGap
  const side = (minX: number, maxX: number) => (viewer ? { minX, maxX } : { minX: -maxX, maxX: -minX })
  const trios: TableBox = { ...side(-width / 2, -width / 2 + triosWidth(chairs)), minZ: maxZ - (depth + trioDepth) / 2, maxZ: maxZ - (depth - trioDepth) / 2 }
  const shown: TableBox = { ...side(width / 2 - shownWidth(chairs), width / 2), minZ: maxZ - depth, maxZ }
  const settings = plateSettingsOf(chairs)
  const plate = plateAbove(joinBoxes([shown, trios, hand])!, settings)
  return { seat, viewer, hand, trios, shown, plate, plateBox: plateBoxOf(plate, settings) }
}

/** The line of every player, by id, for the seats of `seats` */
export function lines(ids: readonly string[], meId: string | null): Map<string, Line> {
  const ring = seats(ids, meId)
  const chairs = chairsOf(ids.length, ids.includes(meId ?? ""))
  const handMax = handMaxOf(ids.length)
  return new Map(ids.map((id): [string, Line] => [id, lineOf(ring.get(id)!, id === meId, chairs, handMax)]))
}

/** The lines of a table of `n` players, in turn order from the viewer (the first is the viewer's), for the tests and the camera; a spectator (`seated` false) has no seat in front */
export function tableLines(n: number, seated = true): Line[] {
  const ids = Array.from({ length: n }, (_, i) => String(i))
  return [...lines(ids, seated ? "0" : null).values()]
}

/** Which way the cards that lie face up in a player's line are turned, in the frame of their seat: the viewer's read as they sit, every other player's turned to be read from the middle of the table, where the viewer looks from */
const readYaw = (line: Pick<Line, "viewer">) => (line.viewer ? 0 : Math.PI)

/** The slots of `n` cards revealed from a player's hand, in the frame of their seat: a row across the middle of the line, in the order revealed */
export function shownPoses(n: number, line: Line, chairs = FULL_TABLE): Pose[] {
  const scale = cardScaleOf(chairs)
  const step = CARD.width * scale * LAYOUT_SETTINGS.shownStep
  const x = (line.shown.minX + line.shown.maxX) / 2
  const z = (line.shown.minZ + line.shown.maxZ) / 2
  const yaw = readYaw(line)
  // turned to be read from the middle, the row runs the other way in the frame, so that the first card revealed is on the left of the viewer too
  const sign = line.viewer ? 1 : -1
  return Array.from({ length: n }, (_, i) => onTable(x + sign * (i - (n - 1) / 2) * step, z, { yaw, scale, y: 0.03 + i * 0.002 }))
}

/** The slots of the cards of `k` trios a player won, in the frame of their seat, three cards a trio in the order won: each trio a small fan of three cards side by side, and the trios side by side, closer together when they are more than the room holds */
export function trioPoses(k: number, line: Line, chairs = FULL_TABLE): Pose[] {
  const L = LAYOUT_SETTINGS
  const scale = trioScaleOf(chairs)
  const card = CARD.width * scale
  const width = trioWidth(chairs)
  const room = line.trios.maxX - line.trios.minX
  const pitch = k <= 1 ? 0 : Math.min(width + L.trioGap, (room - width) / (k - 1))
  const middle = (line.trios.minX + line.trios.maxX) / 2
  const z = (line.trios.minZ + line.trios.maxZ) / 2
  const yaw = readYaw(line)
  const sign = line.viewer ? 1 : -1
  return Array.from({ length: k * 3 }, (_, i) => {
    const trio = Math.floor(i / 3)
    const x = (trio - (k - 1) / 2) * pitch + ((i % 3) - 1) * L.trioStep * card
    return onTable(middle + sign * x, z, { yaw, scale, y: 0.03 + i * 0.002 })
  })
}

/**
 * The middle of the table, on the bare table (the owner asked for no mat): the places of the cards dealt to it, in two rows as the leaflet lays them (p. 2: five and four at three players), the first row the longer, the second starting under its first card;
 * eight are four and four, six three and three. Each place keeps its card for the whole game, face down, face up while it is revealed, empty once it is won (open point 3). It lies above the bottom band of the window that the banner of the cookie settings
 * covers, and clear of the plates and the rows of every table: `layout.test.ts` and `camera.test.ts` hold both. The table writes no sentence: what to do is said by the ticker.
 */
export function middleRows(count: number): [number, number] {
  const first = Math.ceil(count / 2)
  return [first, count - first]
}

/**
 * How a card lies face down, turned in its plane: a half turn, so that the word TRIO of the back reads upright for the viewer (a card turned face down about its width shows its back upside down), and so that a card of the middle turned face up turns over as a
 * page does, about its length
 */
export const DOWN_YAW = Math.PI

/** The slot of each place of the middle of a table of `players`, in the world, face down: the first row away from the viewer, each row from the left */
export function middlePoses(players: number, chairs = chairsOf(players)): Pose[] {
  const L = LAYOUT_SETTINGS
  const count = middleCountOf(players)
  const [first] = middleRows(count)
  const scale = cardScaleOf(chairs)
  const stepX = CARD.width * scale * L.middleGapX
  const stepZ = CARD.height * scale * L.middleGapZ
  return Array.from({ length: count }, (_, place) => {
    const row = place < first ? 0 : 1
    const column = row === 0 ? place : place - first
    return onTable((column - (first - 1) / 2) * stepX, L.middleZ + (row - 0.5) * stepZ, { face: "down", yaw: DOWN_YAW, scale })
  })
}

/** The box of the middle of a table of `players`, its places of every row */
export function middleBox(players: number, chairs = chairsOf(players)): TableBox {
  const scale = cardScaleOf(chairs)
  const poses = middlePoses(players, chairs)
  const xs = poses.map((pose) => pose.position.x)
  const zs = poses.map((pose) => pose.position.z)
  const half = { x: (CARD.width * scale) / 2, z: (CARD.height * scale) / 2 }
  return { minX: Math.min(...xs) - half.x, maxX: Math.max(...xs) + half.x, minZ: Math.min(...zs) - half.z, maxZ: Math.max(...zs) + half.z }
}

/** Where the cards are dealt from at the start: above the middle of the table, face down */
export function dealtFrom(chairs = FULL_TABLE): Pose {
  return onTable(0, LAYOUT_SETTINGS.middleZ, { y: 1.6, face: "down", yaw: DOWN_YAW, scale: cardScaleOf(chairs) })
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

/** The boxes of a line that lie flat on the table: the plate, the cards revealed, the trios (the hand of an opponent stands, and is given apart) */
const flatBoxes = (line: Line) => [line.plateBox, line.shown, line.trios]

/**
 * What the camera centres the window on (`fitCamera`): the plate, the rows and the hand of every seat (the viewer's, held on the screen, as the band at the foot of the line that it is held over), the middle of the table, and the mirror image of the corners of all
 * of it (`mirrorPoints`), so that the scene stays in the middle of the window and across it.
 */
export function seenQuads(n: number, seated = true): Place[][] {
  const shapes = [...tableLines(n, seated).flatMap((line) => [...flatBoxes(line), line.hand].map((box) => quadOf(box, line.seat))), worldQuad(middleBox(n, chairsOf(n, seated)))]
  return [...shapes, ...mirrorPoints(shapes)]
}

/**
 * What the camera has to have in the window too, without it weighing on the centre: the hands of the opponents where the camera sees them, which is higher than they lie (`HAND_RISE`), since a card that stands is seen higher than the flat model of the fit puts it
 */
export const reachQuads = (n: number, seated = true): Place[][] => tableLines(n, seated).flatMap((line) => (line.viewer ? [] : [quadOf(line.hand, line.seat).map(({ x, z }) => ({ x, z: z - HAND_RISE }))]))

/** How much higher up the window than its flat model the camera sees the top of a hand, in world units: the cards of a hand stand, and a camera that looks down on them from near sees their tops nearer to it than the model of the fit puts them */
const HAND_RISE = 1

/** The boxes of the middle, in the world: the places of the middle (no pile, no button: the table has none) */
export const middleBoxes = (players: number, chairs = chairsOf(players)): TableBox[] => [middleBox(players, chairs)]
