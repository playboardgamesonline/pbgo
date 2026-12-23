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
  PILE_LABEL_GAP,
  PILE_LABEL_HEIGHT,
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

/** A seat at the table: where the line of a player starts and the yaw that turns what lies in it to face the middle of the table, as the player who sits there sees it: the viewer's seat is at yaw 0, a seat across from them at π, one on their left at -π/2 */
export type SeatSpot = Required<Spot>

/** A place on the table, in world units: x to the right, z toward the viewer */
export type Place = { x: number; z: number }

/** The width and height of a card of the game, in world units: the faces, the back and the bid cards of Sanity are 500 by 700 (5:7), the white margin of the printed card included */
export const CARD = { width: 1, height: 1.4 }

/** The tilt of the camera from the vertical, in degrees (`CAMERA` of `camera.ts` stands at it): the hands that stand up are seen where the table lies `height × tan(tilt)` farther from the camera */
export const VIEW_TILT = 46

/** The most cards a hand holds: the ten of the tenth round (p. 5) */
export const HAND_MAX = 10

/** The chair of Graybeard's ghost, the third hand of a table of two (p. 15): no player sits there, his pile does. Player ids are hashes, so no player has this one */
export const GHOST = "ghost"

/** The fewest and the most chairs a table has: three (a table of three, or of two with Graybeard's ghost) and eight; what grows with the table goes between the two */
export const CHAIRS: [number, number] = [3, 8]

/**
 * The knobs of the layout, edited by the Layout folder of the debug panel (`scene.tsx` binds them with `useSettings`). Every player is one line along the axis of their seat, which faces the middle of the table: from the middle outward their plate (the name, the
 * points, the bid), their play area (their bid card and the tricks they took) and their hand. The ring is where each line starts, its outer end, the hand's foot. The hands are the kit's (the Held hands folder for the others', the Hand folder for the viewer's, which
 * is held on the screen). Every value is given for the fewest chairs (3) and the most (8), and goes between the two in steps.
 */
export const LAYOUT_SETTINGS = {
  /** The ellipse the lines of the opponents start on. How far the camera stands is not a knob: it is fitted to the window (`fitCamera`) */
  radiusX3: 5.6,
  radiusX8: 6.6,
  radiusZ3: 5.2,
  radiusZ8: 5.8,
  /** How far toward the viewer the foot of their own line lies (their hand is held on the screen, so it is where the hand would be): further at a full table, whose seats on the sides come down toward the viewer */
  viewerZ3: 4.4,
  viewerZ8: 7,
  /** The size of the cards that lie on the table, a share of the card of the game: the trick, the bid cards and the tricks taken. The hands that the opponents hold are 0.8 of it (`HELD_CARD_RATIO` of the kit), so what is played reads first */
  cardScale3: 0.9,
  cardScale8: 0.72,
  /** How big the plates of the players are: the camera comes nearer a small table, so a plate of one size would look bigger there */
  plateScale3: 0.8,
  plateScale8: 1,
  /** The room of the trick in the middle: the half width its line may take, and the half depth of the room the bid cards lie in */
  trickX3: 1.25,
  trickX8: 2.85,
  trickZ3: 1.05,
  trickZ8: 1.5,
  /** The size of the viewer's bid cards while they bid, a share of the card of the game: they lie across the middle of the table, bigger than the cards of the trick, so that each number printed on them is pressed easily; a row of three (when ten can be bid) is made smaller to keep within the trick's room */
  bidScale3: 1.45,
  bidScale8: 1.95,
}

export const LAYOUT_FIELDS: Record<keyof typeof LAYOUT_SETTINGS, Field> = {
  radiusX3: ["ring radius x · 3 chairs", 3, 14, 0.1],
  radiusX8: ["ring radius x · 8 chairs", 3, 16, 0.1],
  radiusZ3: ["ring radius z · 3 chairs", 2, 12, 0.1],
  radiusZ8: ["ring radius z · 8 chairs", 2, 12, 0.1],
  viewerZ3: ["viewer line z · 3 chairs", 0, 12, 0.05],
  viewerZ8: ["viewer line z · 8 chairs", 0, 12, 0.05],
  cardScale3: ["card scale · 3 chairs", 0.3, 1.4, 0.01],
  cardScale8: ["card scale · 8 chairs", 0.3, 1.4, 0.01],
  plateScale3: ["plate size · 3 chairs", 0.3, 1.6, 0.01],
  plateScale8: ["plate size · 8 chairs", 0.3, 1.6, 0.01],
  trickX3: ["trick ring x · 3 chairs", 0.5, 5, 0.05],
  trickX8: ["trick ring x · 8 chairs", 0.5, 5, 0.05],
  trickZ3: ["trick ring z · 3 chairs", 0.5, 5, 0.05],
  trickZ8: ["trick ring z · 8 chairs", 0.5, 5, 0.05],
  bidScale3: ["bid cards scale · 3 chairs", 0.5, 3, 0.01],
  bidScale8: ["bid cards scale · 8 chairs", 0.5, 3, 0.01],
}

/** What grows with the table, for `chairs` chairs: from the value for three (the fewest) to the value for eight (the most), in steps in between */
const between = (chairs: number, few: number, many: number) => byPlayers(chairs, [few, many], CHAIRS)

/** The chairs of the fullest table, for what is laid out for a table whose size is not said: the smallest cards */
const FULL_TABLE = 8

/**
 * The chairs of a table, in turn order: its players, and at two players Graybeard's ghost after the first of them (p. 15: he plays second in a trick a player leads, so he sits between the two, whoever leads). The ring has one more chair for a spectator, who has
 * none in front (`chairsOf`).
 */
export function chairIds(players: readonly string[]): string[] {
  return players.length === 2 ? [players[0]!, GHOST, players[1]!] : [...players]
}

/** The chairs of a table of `players` players: its seats, the ghost's at two, and one more for a spectator */
export const chairsOf = (players: number, seated = true) => (players === 2 ? 3 : players) + (seated ? 0 : 1)

/** The size of the cards that lie on a table of `chairs` chairs: the trick, the bid cards at the seats and the tricks taken, smaller as the table fills. The hands of the opponents are `HELD_CARD_RATIO` of it (`heldSettings`) */
export const cardScaleOf = (chairs: number) => between(chairs, LAYOUT_SETTINGS.cardScale3, LAYOUT_SETTINGS.cardScale8)

/** How far toward the viewer the foot of their line lies at a table of `chairs` chairs */
export const viewerZOf = (chairs: number) => between(chairs, LAYOUT_SETTINGS.viewerZ3, LAYOUT_SETTINGS.viewerZ8)

/** The settings of the plates at a table of `chairs` chairs: the kit's, made `plateScale3` to `plateScale8` the size. The scene draws the plates with them and the layout places them with the same */
export const plateSettingsOf = (chairs: number) => scaledSeat(between(chairs, LAYOUT_SETTINGS.plateScale3, LAYOUT_SETTINGS.plateScale8))

/**
 * The seat of each chair around the table: the viewer in front, the others on the ring in turn order, the turn passing to the viewer's left (clockwise, p. 7), at the angles of the owner's rule (`SEAT_ARCS` of the kit). A spectator (`meId` null) sits at the
 * places of a table with one more chair. The ring is `seats` of the kit.
 */
export function seats(chairs: readonly string[], meId: string | null): Map<string, SeatSpot> {
  const R = LAYOUT_SETTINGS
  const viewer = chairs.indexOf(meId ?? "")
  const count = chairs.length + (viewer >= 0 ? 0 : 1)
  const ring = ringOf(chairs.length, { radiusX: [R.radiusX3, R.radiusX8], radiusZ: [R.radiusZ3, R.radiusZ8], players: CHAIRS, first: SEAT_ARCS, viewerZ: viewerZOf(count), me: viewer < 0 ? null : viewer })
  return new Map(chairs.map((id, i): [string, SeatSpot] => [id, ring[i]!]))
}

/** The settings of the hands that are held at a table of `chairs` chairs: the kit's, which its debug folder still tunes, with the cards at `HELD_CARD_RATIO` of the cards that lie on the table (`heldFanFor`) */
const heldSettings = (chairs: number) => heldFanFor(cardScaleOf(chairs))

/** The slots of the cards another player holds at a table of `chairs` chairs, a small fan of backs that stands, in the frame of their seat: `heldFan` of the kit */
export function heldLayout(n: number, seat: SeatSpot, chairs = FULL_TABLE): Pose[] {
  return heldFan(n, seat.yaw, CARD, heldSettings(chairs))
}

/** The small round shadow under an opponent's hand at a table of `chairs` chairs */
export const heldShadowOf = (chairs = FULL_TABLE) => heldShadow(heldSettings(chairs))

/** Where a card played from an opponent's hand of `count` flies from: the left end of the fan, as the viewer sees it (`heldLeftPose`), the hand still the size it was */
export function heldFrom(seat: SeatSpot, count: number, chairs = FULL_TABLE): Pose {
  return heldLeftPose(seat, (n) => heldLayout(n, seat, chairs), count)
}

/**
 * The viewer's hand, held at the bottom left of the screen as Courtisans holds its own (`ScreenHand`): cards a little smaller than the kit's, since a hand holds ten, all but flat and a hair in from the left edge, so that every card is whole on the screen, and
 * a hand that never reaches the middle of the window, where the viewer's plate and play area are (`room`): its cards pack until each shows the badge of its top left corner, where the number or the role of a card is printed (`packed`), then shrink. A card
 * under the pointer comes forward a little. `layout.test.ts` holds a hand of every size clear of the plates and of the middle of the table, in every window
 */
export const HAND_SETTINGS = { ...SCREEN_HAND_SETTINGS, size: 0.46, x: 0, y: 0.45, room: 0.36, packed: 0.34, step: 0.62, fan: 0.02, curve: 0.004, raise: 0.05, rotation: { x: -0.06, y: 0, z: 0 } }

/**
 * What the viewer's hand takes of the line of their seat: it is held on the screen and not on the table, so its place on the line is the foot of it, where the seat is, and their play area and plate stand above it where an opponent's do. It reaches `VIEWER_ROOM`
 * toward the viewer: the camera is given it to see, so that the band at the foot of the window where the hand is held is kept for it
 */
const VIEWER_ROOM = 0.5
const VIEWER_HAND: TableBox = { minX: -1, maxX: 1, minZ: 0, maxZ: VIEWER_ROOM }

/**
 * The play area of a line, the cards in it smaller than the trick's (`scale`, a share of a card on the table: what is played reads first): the bid card on the left as the player sees it, then their tricks, a row of backs, one for each trick they took, each a
 * `step` of a card's width to the right of the one before, so that they are counted by their edges as a stack of tricks is (p. 7: "Stack each trick separately"), and once the round is scored the cards that earned a bonus over them. `gap` is the gap between the
 * hand and the play area and `between` the one between the bid card and the tricks, as shares of a card's width
 */
const PLAY = { scale: 0.72, gap: 0.2, between: 0.2, step: 0.2, bonus: 0.34 }

/** The most tricks a player takes in a round: the ten of the tenth round, a card each in the row */
const TRICKS_MAX = 10

/** Everything of one chair on the table, in the frame of its seat (x to the right of the player who sits there, the least z toward the middle of the table) */
export type Line = {
  id: string
  seat: SeatSpot
  viewer: boolean
  ghost: boolean
  /** The hand of every size from one card to `HAND_MAX` together, as the camera sees it, so that nothing moves as cards are played. The viewer's takes the band of `VIEWER_HAND`; Graybeard's ghost's is his pile, face down */
  hand: TableBox
  /** The play area, between the plate and the hand: the bid card on the left, the tricks taken on the right (Graybeard's ghost bids nothing: his tricks alone) */
  play: TableBox
  /** Where the plate stands, from `plateAbove` of the kit, and what it covers */
  plate: Plate
  plateBox: TableBox
}

/** The size of a card that lies on a table of `chairs` chairs */
export const tableCard = (chairs: number) => ({ width: CARD.width * cardScaleOf(chairs), height: CARD.height * cardScaleOf(chairs) })

/** The size of a card of the play area at a table of `chairs` chairs: the bid card, the tricks and the cards that earned a bonus */
export const playScaleOf = (chairs: number) => cardScaleOf(chairs) * PLAY.scale
const playCard = (chairs: number) => ({ width: CARD.width * playScaleOf(chairs), height: CARD.height * playScaleOf(chairs) })

/** The width of the row of the tricks at its longest, ten of them */
const tricksWidth = (chairs: number) => playCard(chairs).width * (1 + (TRICKS_MAX - 1) * PLAY.step)

/** The box of the ghost's pile, face down at the foot of his line, as a hand would be, with the count it writes under it */
function pileFoot(chairs: number): TableBox {
  const card = tableCard(chairs)
  return { minX: -card.width / 2, maxX: card.width / 2, minZ: -card.height / 2, maxZ: card.height / 2 + PILE_LABEL_GAP + PILE_LABEL_HEIGHT / 2 }
}

/** The line of the chair `id` in `seat` at a table of `chairs` chairs: the play area above the hand, the plate above both (`above` of a `Seat`) */
export function lineOf(id: string, seat: SeatSpot, viewer: boolean, chairs: number): Line {
  const ghost = id === GHOST
  const card = playCard(chairs)
  const hand = viewer ? VIEWER_HAND : ghost ? pileFoot(chairs) : onAxis(joinBoxes(Array.from({ length: HAND_MAX }, (_, i) => frameBoxOfPoses(heldLayout(i + 1, seat, chairs), CARD, seat, { tilt: VIEW_TILT })))!)
  const width = ghost ? tricksWidth(chairs) : card.width * (1 + PLAY.between) + tricksWidth(chairs)
  const play = { minX: -width / 2, maxX: width / 2, minZ: hand.minZ - card.width * PLAY.gap - card.height, maxZ: hand.minZ - card.width * PLAY.gap }
  const settings = plateSettingsOf(chairs)
  const plate = plateAbove(play, settings)
  return { id, seat, viewer, ghost, hand, play, plate, plateBox: plateBoxOf(plate, settings) }
}

/** The line of every chair, by id, for the seats of `seats` */
export function lines(chairs: readonly string[], meId: string | null): Map<string, Line> {
  const ring = seats(chairs, meId)
  const count = chairs.length + (chairs.includes(meId ?? "") ? 0 : 1)
  return new Map(chairs.map((id): [string, Line] => [id, lineOf(id, ring.get(id)!, id === meId, count)]))
}

/** The lines of a table of `n` players, in turn order from the first chair (the viewer's when seated), for the tests and the camera */
export function tableLines(n: number, seated = true): Line[] {
  const ids = Array.from({ length: n }, (_, i) => `p${i}`)
  return [...lines(chairIds(ids), seated ? "p0" : null).values()]
}

/** Where, in the frame of a seat, the bid card lies and the row of the tricks begins: on the play area, the bid on the left as the player sees it */
function playPlaces(line: Line, chairs: number) {
  const card = playCard(chairs)
  const z = (line.play.minZ + line.play.maxZ) / 2
  const bid = line.play.minX + card.width / 2
  const tricks = line.ghost ? line.play.minX + card.width / 2 : bid + card.width * (1 + PLAY.between)
  return { z, bid, tricks, step: card.width * PLAY.step }
}

/** Where a player's bid card lies: in their play area, turned as the seat is, face up once the bids are shown and face down while they are secret */
export function bidPose(line: Line, chairs: number, up: boolean): Pose {
  const { z, bid } = playPlaces(line, chairs)
  return inFrame(line.seat, onTable(bid, z, { face: up ? "up" : "down", scale: playScaleOf(chairs) }))
}

/** The row of a player's tricks, `n` backs, one for each trick they took, each a step to the right of the one before as the player sees them and a hair higher, so that it lies over it */
export function tricksPoses(line: Line, chairs: number, n: number): Pose[] {
  const { z, tricks, step } = playPlaces(line, chairs)
  return Array.from({ length: n }, (_, i) => inFrame(line.seat, onTable(tricks + i * step, z, { y: 0.02 + i * 0.008, face: "down", scale: playScaleOf(chairs) })))
}

/** Where the next trick a player takes lands: the end of their row of tricks. A count below none (the log and the view part for a moment, as when a debug command rigs the table) lands on the first place of the row */
export function nextTrickPose(line: Line, chairs: number, taken: number): Pose {
  return tricksPoses(line, chairs, Math.max(0, taken) + 1).at(-1)!
}

/** The cards that earned a bonus, face up over the tricks of the player who took them once the round is scored, each a step to the right of the one before as the player sees them */
export function bonusPoses(line: Line, chairs: number, n: number): Pose[] {
  const { z, tricks } = playPlaces(line, chairs)
  const card = playCard(chairs)
  const room = tricksWidth(chairs) - card.width
  const step = n <= 1 ? 0 : Math.min(card.width * PLAY.bonus, room / (n - 1))
  return Array.from({ length: n }, (_, i) => inFrame(line.seat, onTable(tricks + i * step, z, { y: 0.12 + i * 0.012, scale: playScaleOf(chairs) })))
}

/** Where the pile of Graybeard's ghost lies, face down, at the foot of his line */
export function ghostPileSpot(line: Line): Spot {
  return { x: line.seat.x, z: line.seat.z, yaw: line.seat.yaw }
}

/** Where a card turned over from the ghost's pile comes from: the top of his pile */
export function ghostFrom(line: Line, chairs: number, count: number): Pose {
  return inFrame(line.seat, onTable(0, 0, { y: 0.02 + count * 0.008, face: "down", scale: cardScaleOf(chairs) }))
}

/**
 * The middle of the table: the trick, a line of the cards in the order they were played, the pictogram of the lead suit before its first card, and while the players bid the viewer's bid cards across it. It lies well above the bottom band of the window that the
 * banner of the cookie settings covers, and clear of the plates and the play areas of every table: `layout.test.ts` and `camera.test.ts` hold both. The table writes no sentence: what to do is said by the ticker.
 */
export const MIDDLE = {
  /** z of the middle of the trick: a little beyond the middle of the table, since the viewer's hand takes the foot of the window */
  z: -0.4,
  /** The gap between two bid cards across the middle, a share of their width, and z of their middle: a little beyond the middle of the trick, clear of the viewer's plate */
  bidGap: 0.12,
  bidZ: -0.6,
}

/** The ring of the trick at a table of `chairs` chairs: its half width and half depth */
const trickRing = (chairs: number) => ({ x: between(chairs, LAYOUT_SETTINGS.trickX3, LAYOUT_SETTINGS.trickX8), z: between(chairs, LAYOUT_SETTINGS.trickZ3, LAYOUT_SETTINGS.trickZ8) })

/** The gap between two cards of the trick in its line, as a share of a card's width, while the line has the room for it */
const TRICK_GAP = 0.12

/** The step from one card of the trick to the next at a table of `chairs` chairs: a card and its gap, or less (the cards overlapping, each one's left corner seen, as in a hand) when the line of a full trick would be wider than the room of the trick */
function trickStep(chairs: number): number {
  const card = tableCard(chairs)
  const room = 2 * trickRing(chairs).x
  return chairs > 1 ? Math.min(card.width * (1 + TRICK_GAP), room / (chairs - 1)) : 0
}

/**
 * Where a card of the trick lies: in a line across the middle in the order the cards were played, the first on the left, each one played next laid just after the one before (the owner, 2026-12-14: the trick in a line, not toward each seat), the line of a
 * full trick centred, a hair turned by the card's id, a hair higher than the card played before it so that two that overlap never fight for a pixel. `seat` is the seat of the chair that played it, which the line no longer reads
 */
export function trickPose(_seat: SeatSpot, chairs: number, order: number, id: number): Pose {
  const step = trickStep(chairs)
  const x = (order - (chairs - 1) / 2) * step
  return onTable(x, MIDDLE.z, { y: 0.02 + order * 0.014, lean: `trick:${id}`, leanAmplitude: 0.03, scale: cardScaleOf(chairs) })
}

/** The box of the trick at a table of `chairs` chairs: the line of a full trick, with the room of the ring across (the bid cards lie in it while the players bid) */
export function trickBox(chairs: number): TableBox {
  const ring = trickRing(chairs)
  const card = tableCard(chairs)
  // a card leans a hair by its id (`trickPose`): its corners reach a little past its upright footprint
  const lean = 0.03 * card.height
  const half = Math.max(ring.x, ((chairs - 1) / 2) * trickStep(chairs)) + card.width / 2 + lean
  return { minX: -half, maxX: half, minZ: MIDDLE.z - card.height / 2 - lean, maxZ: MIDDLE.z + card.height / 2 + lean }
}

/** The pictogram of the lead suit beside the trick: how wide it is and its gap from the first card, as shares of a card on the table */
const LEAD = { size: 0.6, gap: 0.12 }

/** Where the pictogram of the lead suit lies: flat at the left end of the line of the trick, before the first card, where no card covers it, and how big it is */
export function leadSpot(chairs: number): { x: number; z: number; size: number } {
  const size = LEAD.size * cardScaleOf(chairs)
  return { x: trickBox(chairs).minX - LEAD.gap * cardScaleOf(chairs) - size / 2, z: MIDDLE.z, size }
}

/** The square the pictogram of the lead suit covers at a table of `chairs` chairs */
export function leadBox(chairs: number): TableBox {
  const { x, z, size } = leadSpot(chairs)
  return { minX: x - size / 2, maxX: x + size / 2, minZ: z - size / 2, maxZ: z + size / 2 }
}

/** The bid cards the viewer is given while they bid, by kind: the one that prints 0 to 4, the one that prints 5 to 9, and the two face down of a bid of ten, laid crosswise */
export type BidKind = "low" | "high" | "ten"

/** How much of the table's width a bid card takes across the middle, for the size of a card of the game: a card that lies crosswise is as wide as a card is high */
const footprintOf = (kind: BidKind) => (kind === "ten" ? CARD.height : CARD.width)

/** The width of the row of the bid cards `kinds` for cards of the size of a card of the game, their gaps included */
const rowWidthOf = (kinds: readonly BidKind[]) => kinds.reduce((sum, kind) => sum + footprintOf(kind), 0) + (kinds.length - 1) * CARD.width * MIDDLE.bidGap

/** The half width of the room the bid cards have across the middle at a table of `chairs` chairs: the trick's, which lies empty while the players bid */
const bidRoomOf = (chairs: number) => {
  const box = trickBox(chairs)
  return (box.maxX - box.minX) / 2
}

/** The size of the viewer's bid cards at a table of `chairs` chairs, a share of the card of the game: bigger at a big table, whose camera stands back, and never so big that the row of `kinds` leaves the trick's room */
export function bidScaleOf(chairs: number, kinds: readonly BidKind[] = ["low", "high"]): number {
  return Math.min(between(chairs, LAYOUT_SETTINGS.bidScale3, LAYOUT_SETTINGS.bidScale8), (2 * bidRoomOf(chairs)) / rowWidthOf(kinds))
}

/** The size of a bid card while the viewer bids, across the middle, in a row of `kinds` */
export const bidCard = (chairs: number, kinds: readonly BidKind[] = ["low", "high"]) => {
  const scale = bidScaleOf(chairs, kinds)
  return { width: CARD.width * scale, height: CARD.height * scale, scale }
}

/** Where the viewer's bid card `k` of the row `kinds` lies while they bid: across the middle of the table, the 0–4 on the left, the 5–9 on its right, and the two face down of a bid of ten, crosswise, on the right of them when ten can be bid */
export function bidRowPose(k: number, kinds: readonly BidKind[], chairs: number): Pose {
  const { scale } = bidCard(chairs, kinds)
  const left = (-rowWidthOf(kinds) * scale) / 2 + kinds.slice(0, k).reduce((sum, kind) => sum + (footprintOf(kind) + CARD.width * MIDDLE.bidGap) * scale, 0)
  return onTable(left + (footprintOf(kinds[k]!) * scale) / 2, MIDDLE.bidZ, { face: kinds[k] === "ten" ? "down" : "up", scale })
}

/** The box of the bid cards across the middle at their biggest, a row of two: as wide as the trick's room allows */
export function bidRowBox(chairs = FULL_TABLE): TableBox {
  const card = bidCard(chairs)
  const half = (rowWidthOf(["low", "high"]) * card.scale) / 2
  return { minX: -half, maxX: half, minZ: MIDDLE.bidZ - card.height / 2, maxZ: MIDDLE.bidZ + card.height / 2 }
}

/**
 * The bands of the numbers printed on a bid card, in its own frame (x to the right, z down the card as it lies face up, the middle of the card at 0), as shares of its height: five bands from the top, each the height of one number between the lines printed on
 * the face (measured on the owner's `CARD_BID_00_04.png` and `CARD_BID_05_09.png`, 500 by 700: the red frame runs from row 58 to row 640 and the four lines between the numbers lie at rows 173, 288, 406 and 523, 116 or 117 rows apart). A press on a band
 * bids its number
 */
export const BID_BANDS = { top: 58 / 700, bottom: 640 / 700, count: 5 }

/** The middle and the depth of band `i` (0 the top number) of a bid card of `height`, along the card from its middle */
export function bandOf(i: number, height: number): { z: number; depth: number } {
  const step = (BID_BANDS.bottom - BID_BANDS.top) / BID_BANDS.count
  return { z: (BID_BANDS.top + (i + 0.5) * step - 0.5) * height, depth: step * height }
}

/** Where the cards are dealt from: above the middle of the trick, face down */
export function dealtFrom(chairs = FULL_TABLE): Pose {
  return onTable(0, MIDDLE.z, { y: 1.6, face: "down", scale: cardScaleOf(chairs) })
}

/** The middle a little raised, where the cards of a trick that is gathered pass over: none; the gathered cards fly straight to the tricks of the winner */
export const gathered = (spot: Spot, chairs: number): Pose => onTable(spot.x, spot.z, { y: 0.08, face: "down", scale: cardScaleOf(chairs) })

/** The corners on the table of a box drawn in the frame of a seat, going round: what the camera has to bring into the window, and what the tests lay over one another */
export const quadOf = (box: TableBox, seat: Spot): Place[] => cornersOfBox(box, seat)

/** The corners of a box of the world (a seat's frame at the origin, unturned) */
const worldQuad = (box: TableBox): Place[] => cornersOfBox(box, { x: 0, z: 0, yaw: 0 })

/** The boxes of the middle of the table, in the world: the trick and the bid cards of the viewer */
export function middleBoxes(chairs = FULL_TABLE): TableBox[] {
  return [trickBox(chairs), bidRowBox(chairs)]
}

/** The mirror image of every corner of the shapes of the table, one point each, so that the camera stands across the table */
function mirrorPoints(shapes: readonly (readonly Place[])[]): Place[][] {
  return shapes.flatMap((quad) => quad.map(({ x, z }) => [{ x: -x, z }]))
}

/** What the camera centres the window on (`fitCamera`): the plate, the play area and the hand of every chair (the viewer's band at the foot of their line), the middle of the table, and the mirror image of the corners of all of it */
export function seenQuads(n: number, seated = true): Place[][] {
  const chairs = chairsOf(n, seated)
  const shapes = [...tableLines(n, seated).flatMap((line) => [line.plateBox, line.play, line.hand].map((box) => quadOf(box, line.seat))), ...middleBoxes(chairs).map(worldQuad)]
  return [...shapes, ...mirrorPoints(shapes)]
}

/** How much higher up the window than its flat model the camera sees the top of a hand that stands */
const HAND_RISE = 1.1

/** What the camera has to have in the window too, without it weighing on the centre: the hands of the opponents where the camera sees them, higher than they lie */
export const reachQuads = (n: number, seated = true): Place[][] =>
  tableLines(n, seated).flatMap((line) => (line.viewer || line.ghost ? [] : [quadOf(line.hand, line.seat).map(({ x, z }) => ({ x, z: z - HAND_RISE }))]))

/** A pose moved by an offset, for the tests */
export const moved = shifted
