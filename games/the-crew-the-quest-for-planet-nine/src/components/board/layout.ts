import type { PlayerView, Place as RadioPlace } from "@the-crew-the-quest-for-planet-nine/engine"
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

/** A seat at the table: where the line of a member starts and the yaw that turns what lies in it to face the middle of the table, as the member who sits there sees it: the viewer's seat is at yaw 0, a seat across from them at π, one on their left at -π/2 */
export type SeatSpot = Required<Spot>

/** A place on the table, in world units: x to the right, z toward the viewer */
export type Place = { x: number; z: number }

/**
 * The width and height of a playing card and of a task card, in world units, as the rulebook draws them side by side (`rules.pdf` rendered at six times its size: the pink 9 of p. 6 is 122 by 187 pixels, 1 to 1.53, and the task cards of p. 2 are three
 * quarters of a playing card across). The owner's pictures, when they come, are drawn over the same cards whole
 */
export const CARD = { width: 1, height: 1.53 }
export const TASK_CARD = { width: 0.76, height: 1.08 }

/** The tilt of the camera from the vertical, in degrees (`CAMERA` of `camera.ts` stands at it): the hands that stand up are seen where the table lies `height × tan(tilt)` farther from the camera */
export const VIEW_TILT = 46

/** The most cards a hand holds: 13 at two and three players, and the 40th card at three players makes 14 for one of them (p. 3) */
export const HAND_MAX = 14

/** JARVIS's columns at two players: seven, a face-up card on a face-down one (p. 20) */
export const JARVIS_COLUMNS = 7

/** The chair of JARVIS, the third member of a crew of two (p. 19): no player sits there, its columns do. Player ids are hashes, so no player has this one */
export const JARVIS_CHAIR = "jarvis"

/** The fewest and the most chairs a table has: three (a crew of three, or of two with JARVIS) and five; what grows with the table goes between the two */
export const CHAIRS: [number, number] = [3, 5]

/**
 * The knobs of the layout, edited by the Layout folder of the debug panel (`scene.tsx` binds them with `useSettings`). Every member is one line along the axis of their seat, which faces the middle of the table: from the middle outward their plate, their task
 * cards, their radio card and the tricks they won, and their hand (JARVIS's columns at two players). The ring is where each line starts, its outer end, the hand's foot. Every value is given for the fewest chairs (3) and the most (5), and goes between the two
 */
export const LAYOUT_SETTINGS = {
  /** The ellipse the lines of the others start on. How far the camera stands is not a knob: it is fitted to the window (`fitCamera`) */
  radiusX3: 6.6,
  radiusX5: 7.2,
  radiusZ3: 6.2,
  radiusZ5: 6.4,
  /** How far toward the viewer the foot of their own line lies (their hand is held on the screen, so it is where the hand would be) */
  viewerZ3: 5.6,
  viewerZ5: 6.4,
  /** The size of the cards that lie on the table, a share of the card of the game: the trick and the cards of the middle. The hands of the others are 0.8 of it (`HELD_CARD_RATIO` of the kit) */
  cardScale3: 0.9,
  cardScale5: 0.8,
  /** How big the plates are: the camera comes nearer a small table, so a plate of one size would look bigger there */
  plateScale3: 0.8,
  plateScale5: 0.9,
  /** The ring of the trick in the middle, each card toward the seat that played it: its half width and half depth */
  trickX3: 1.3,
  trickX5: 1.6,
  trickZ3: 1.1,
  trickZ5: 1.3,
  /** The size of the task cards in the middle while they are given out, a share of a task card at the size of the game: big enough to read their color and value, and to be pressed */
  taskScale3: 1.25,
  taskScale5: 1.15,
  /** The size of JARVIS's cards at two players, a share of the card of the game: seven columns lie where a hand would stand */
  jarvisScale: 0.7,
}

export const LAYOUT_FIELDS: Record<keyof typeof LAYOUT_SETTINGS, Field> = {
  radiusX3: ["ring radius x · 3 chairs", 3, 14, 0.1],
  radiusX5: ["ring radius x · 5 chairs", 3, 16, 0.1],
  radiusZ3: ["ring radius z · 3 chairs", 2, 12, 0.1],
  radiusZ5: ["ring radius z · 5 chairs", 2, 12, 0.1],
  viewerZ3: ["viewer line z · 3 chairs", 0, 12, 0.05],
  viewerZ5: ["viewer line z · 5 chairs", 0, 12, 0.05],
  cardScale3: ["card scale · 3 chairs", 0.3, 1.4, 0.01],
  cardScale5: ["card scale · 5 chairs", 0.3, 1.4, 0.01],
  plateScale3: ["plate size · 3 chairs", 0.3, 1.6, 0.01],
  plateScale5: ["plate size · 5 chairs", 0.3, 1.6, 0.01],
  trickX3: ["trick ring x · 3 chairs", 0.5, 5, 0.05],
  trickX5: ["trick ring x · 5 chairs", 0.5, 5, 0.05],
  trickZ3: ["trick ring z · 3 chairs", 0.5, 5, 0.05],
  trickZ5: ["trick ring z · 5 chairs", 0.5, 5, 0.05],
  taskScale3: ["middle task cards · 3 chairs", 0.5, 2.5, 0.01],
  taskScale5: ["middle task cards · 5 chairs", 0.5, 2.5, 0.01],
  jarvisScale: ["JARVIS's cards", 0.3, 1.2, 0.01],
}

/** What grows with the table, for `chairs` chairs: from the value for three (the fewest) to the value for five (the most), in steps in between */
const between = (chairs: number, few: number, many: number) => byPlayers(chairs, [few, many], CHAIRS)

/** The chairs of the fullest table, for what is laid out for a table whose size is not said: the smallest cards */
const FULL_TABLE = 5

/** The chair of a member: the player who sits there, or JARVIS's */
export const chairOfMember = (playerId: string | null) => playerId ?? JARVIS_CHAIR

/** The chairs of a table, in the crew's order (clockwise, `order` of the view): its players, and at two players JARVIS where the commander seated it */
export function chairIds(view: Pick<PlayerView, "order" | "members">): string[] {
  return view.order.map((member) => chairOfMember(view.members[member]?.playerId ?? null))
}

/** The chairs of a table of `players` players: its seats, JARVIS's at two, and one more for a spectator */
export const chairsOf = (players: number, seated = true) => (players === 2 ? 3 : players) + (seated ? 0 : 1)

/** The tricks of an attempt at a table of `chairs` chairs (the crew, JARVIS included): 13 at three, 10 at four, 8 at five; the length of the row of tricks */
export const tricksMaxOf = (chairs: number) => (chairs <= 3 ? 13 : chairs === 4 ? 10 : 8)

/** The size of the cards that lie on a table of `chairs` chairs: the trick and the radio cards, smaller as the table fills. The hands of the others are `HELD_CARD_RATIO` of it (`heldSettings`) */
export const cardScaleOf = (chairs: number) => between(chairs, LAYOUT_SETTINGS.cardScale3, LAYOUT_SETTINGS.cardScale5)

/** How far toward the viewer the foot of their line lies at a table of `chairs` chairs */
export const viewerZOf = (chairs: number) => between(chairs, LAYOUT_SETTINGS.viewerZ3, LAYOUT_SETTINGS.viewerZ5)

/** The settings of the plates at a table of `chairs` chairs: the kit's, made `plateScale3` to `plateScale5` the size. The scene draws the plates with them and the layout places them with the same */
export const plateSettingsOf = (chairs: number) => scaledSeat(between(chairs, LAYOUT_SETTINGS.plateScale3, LAYOUT_SETTINGS.plateScale5))

/**
 * The seat of each chair around the table: the viewer in front, the others on the ring in the crew's order, the turn passing to the viewer's left (clockwise, p. 4), at the angles of the owner's rule (`SEAT_ARCS` of the kit). A spectator (`meId` null) sits at
 * the places of a table with one more chair. The ring is `seats` of the kit.
 */
export function seats(chairs: readonly string[], meId: string | null): Map<string, SeatSpot> {
  const R = LAYOUT_SETTINGS
  const viewer = chairs.indexOf(meId ?? "")
  const count = chairs.length + (viewer >= 0 ? 0 : 1)
  const ring = ringOf(chairs.length, { radiusX: [R.radiusX3, R.radiusX5], radiusZ: [R.radiusZ3, R.radiusZ5], players: CHAIRS, first: SEAT_ARCS, viewerZ: viewerZOf(count), me: viewer < 0 ? null : viewer })
  return new Map(chairs.map((id, i): [string, SeatSpot] => [id, ring[i]!]))
}

/** The settings of the hands that are held at a table of `chairs` chairs: the kit's, which its debug folder still tunes, with the cards at `HELD_CARD_RATIO` of the cards that lie on the table (`heldFanFor`) */
const heldSettings = (chairs: number) => heldFanFor(cardScaleOf(chairs))

/** The slots of the cards another player holds at a table of `chairs` chairs, a small fan of backs that stands, in the frame of their seat: `heldFan` of the kit */
export function heldLayout(n: number, seat: SeatSpot, chairs = FULL_TABLE): Pose[] {
  return heldFan(n, seat.yaw, CARD, heldSettings(chairs))
}

/** The small round shadow under another player's hand at a table of `chairs` chairs */
export const heldShadowOf = (chairs = FULL_TABLE) => heldShadow(heldSettings(chairs))

/** Where a card played from another player's hand of `count` flies from: the left end of the fan, as the viewer sees it (`heldLeftPose`), the hand still the size it was */
export function heldFrom(seat: SeatSpot, count: number, chairs = FULL_TABLE): Pose {
  return heldLeftPose(seat, (n) => heldLayout(n, seat, chairs), count)
}

/**
 * The viewer's hand, held at the bottom left of the screen as Skull King holds its own (`ScreenHand`): cards a little smaller than the kit's, since a hand holds up to fourteen, all but flat and a hair in from the left edge, so that every card is whole on the
 * screen, and a hand that never reaches the middle of the window, where the viewer's plate and their task cards are (`room`): its cards pack until each shows the corner where its value is written (`packed`), then shrink. A card under the pointer comes forward a
 * little. `layout.test.ts` holds a hand of every size clear of the plates and of the middle of the table, in every window
 */
export const HAND_SETTINGS = { ...SCREEN_HAND_SETTINGS, size: 0.44, x: 0.02, y: 0.34, room: 0.4, packed: 0.3, step: 0.62, fan: 0.02, curve: 0.004, raise: 0.05, rotation: { x: -0.06, y: 0.04, z: -0.02 } }

/**
 * What the viewer's hand takes of the line of their seat: it is held on the screen and not on the table, so its place on the line is the foot of it, where the seat is, and their own space and plate stand above it where another member's do. It reaches
 * `VIEWER_ROOM` toward the viewer: the camera is given it to see, so that the band at the foot of the window where the hand is held is kept for it
 */
const VIEWER_ROOM = 0.5
const VIEWER_HAND: TableBox = { minX: -1, maxX: 1, minZ: 0, maxZ: VIEWER_ROOM }

/**
 * A member's own space, the cards in it smaller than the trick's (`scale`, a share of a card on the table: what is played reads first) but their task cards, which are read all the attempt long (`tasks`, the same share). Nearer the middle the row of their task
 * cards (`TASK_ROOM` of them before the row packs), each with its token; nearer the
 * hand their radio card on their left as they see it, then their tricks, a row of backs, each a `step` of a card's width to the right of the one before, so that they are counted by their edges (p. 4: each trick laid apart). `gap` is the gap between the hand and
 * the space, `rows` the one between the two rows and `between` the one between the radio card and the tricks, as shares of a card's width
 */
const SPACE = { scale: 0.74, tasks: 1, gap: 0.22, rows: 0.18, between: 0.24, step: 0.18, taskGap: 0.1 }

/** The task cards a member's row holds before it packs: four, the most a member takes in every mission but the commander's decision (which gives them all to one) */
const TASK_ROOM = 4

/** Everything of one chair on the table, in the frame of its seat (x to the right of the member who sits there, the least z toward the middle of the table) */
export type Line = {
  id: string
  seat: SeatSpot
  viewer: boolean
  jarvis: boolean
  /** The hand of every size from one card to `HAND_MAX` together, as the camera sees it, so that nothing moves as cards are played. The viewer's takes the band of `VIEWER_HAND`; JARVIS's is its seven columns */
  hand: TableBox
  /** The row of the task cards, nearer the middle */
  tasks: TableBox
  /** The row of the radio card and of the tricks won, nearer the hand */
  space: TableBox
  /** Where the plate stands, from `plateAbove` of the kit, and what it covers */
  plate: Plate
  plateBox: TableBox
}

/** The size of a card that lies on a table of `chairs` chairs */
export const tableCard = (chairs: number) => ({ width: CARD.width * cardScaleOf(chairs), height: CARD.height * cardScaleOf(chairs) })

/** The size of a card of a member's space at a table of `chairs` chairs: the radio card and the tricks; and the size of their task cards */
export const spaceScaleOf = (chairs: number) => cardScaleOf(chairs) * SPACE.scale
export const ownTaskScaleOf = (chairs: number) => cardScaleOf(chairs) * SPACE.tasks
const spaceCard = (chairs: number) => ({ width: CARD.width * spaceScaleOf(chairs), height: CARD.height * spaceScaleOf(chairs) })
const spaceTask = (chairs: number) => ({ width: TASK_CARD.width * ownTaskScaleOf(chairs), height: TASK_CARD.height * ownTaskScaleOf(chairs) })

/** The width of the row of the tricks at its longest */
const tricksWidth = (chairs: number) => spaceCard(chairs).width * (1 + (tricksMaxOf(chairs) - 1) * SPACE.step)

/** The width of the row of the task cards before it packs */
const tasksWidth = (chairs: number) => {
  const task = spaceTask(chairs)
  return TASK_ROOM * task.width + (TASK_ROOM - 1) * task.width * SPACE.taskGap
}

/** The size of JARVIS's cards */
export const jarvisScale = () => LAYOUT_SETTINGS.jarvisScale
const jarvisCard = () => ({ width: CARD.width * jarvisScale(), height: CARD.height * jarvisScale() })

/** How far JARVIS's columns lie apart, and how far behind its face-up card the face-down one peeks out, as shares of a card */
const JARVIS_LAYOUT = { gap: 0.12, peek: 0.16 }

/** Where the card of JARVIS's column `i` lies, in the frame of its seat: its face-up card (`up`), or the face-down one under it, which peeks out behind it */
export function jarvisPose(line: Pick<Line, "seat">, i: number, up: boolean): Pose {
  const card = jarvisCard()
  const step = card.width * (1 + JARVIS_LAYOUT.gap)
  const x = (i - (JARVIS_COLUMNS - 1) / 2) * step
  return inFrame(line.seat, onTable(x, up ? 0 : card.height * JARVIS_LAYOUT.peek, { y: up ? 0.03 : 0.012, face: up ? "up" : "down", scale: jarvisScale() }))
}

/** The box of JARVIS's seven columns, in the frame of its seat */
function jarvisBox(): TableBox {
  const card = jarvisCard()
  const half = ((JARVIS_COLUMNS - 1) / 2) * card.width * (1 + JARVIS_LAYOUT.gap) + card.width / 2
  return { minX: -half, maxX: half, minZ: -card.height / 2, maxZ: card.height / 2 + card.height * JARVIS_LAYOUT.peek }
}

/** The line of the chair `id` in `seat` at a table of `chairs` chairs: the space above the hand, the plate above it (`above` of a `Seat`) */
export function lineOf(id: string, seat: SeatSpot, viewer: boolean, chairs: number): Line {
  const jarvis = id === JARVIS_CHAIR
  const card = spaceCard(chairs)
  const task = spaceTask(chairs)
  const hand = viewer ? VIEWER_HAND : jarvis ? jarvisBox() : onAxis(joinBoxes(Array.from({ length: HAND_MAX }, (_, i) => frameBoxOfPoses(heldLayout(i + 1, seat, chairs), CARD, seat, { tilt: VIEW_TILT })))!)
  const spaceWidth = jarvis ? tricksWidth(chairs) : card.width * (1 + SPACE.between) + tricksWidth(chairs)
  const spaceMax = hand.minZ - card.width * SPACE.gap
  const space = { minX: -spaceWidth / 2, maxX: spaceWidth / 2, minZ: spaceMax - card.height, maxZ: spaceMax }
  const tasksMax = space.minZ - card.width * SPACE.rows
  const half = tasksWidth(chairs) / 2
  const tasks = { minX: -half, maxX: half, minZ: tasksMax - task.height, maxZ: tasksMax }
  const settings = plateSettingsOf(chairs)
  const plate = plateAbove(joinBoxes([tasks, space])!, settings)
  return { id, seat, viewer, jarvis, hand, tasks, space, plate, plateBox: plateBoxOf(plate, settings) }
}

/** The line of every chair, by id, for the seats of `seats` */
export function lines(chairs: readonly string[], meId: string | null): Map<string, Line> {
  const ring = seats(chairs, meId)
  const count = chairs.length + (chairs.includes(meId ?? "") ? 0 : 1)
  return new Map(chairs.map((id): [string, Line] => [id, lineOf(id, ring.get(id)!, id === meId, count)]))
}

/** The area of a chair that is pressed to pick its member (`Hotspot`) and lit round while they can be picked (`ZoneGlow`): their plate, their task cards and their space, and the hand of another member, JARVIS's columns included; in the frame of the seat */
export const lineBox = (line: Line): TableBox => joinBoxes([line.plateBox, line.tasks, line.space, ...(line.viewer ? [] : [line.hand])])!

/** That area on the table: its middle and its turn, which are the seat's, and its size along the seat's x and z */
export function lineArea(line: Line): { at: { x: number; z: number; yaw: number }; width: number; depth: number } {
  const box = lineBox(line)
  const middle = inFrame(line.seat, onTable((box.minX + box.maxX) / 2, (box.minZ + box.maxZ) / 2))
  return { at: { x: middle.position.x, z: middle.position.z, yaw: line.seat.yaw }, width: box.maxX - box.minX, depth: box.maxZ - box.minZ }
}

/** The chairs of a table of `n` players for the tests and the camera, the viewer's first when seated: at two players JARVIS last */
export const testChairs = (n: number) => {
  const ids = Array.from({ length: n }, (_, i) => `p${i}`)
  return n === 2 ? [...ids, JARVIS_CHAIR] : ids
}

/** The lines of a table of `n` players, in the crew's order from the first chair (the viewer's when seated), for the tests and the camera */
export function tableLines(n: number, seated = true): Line[] {
  return [...lines(testChairs(n), seated ? "p0" : null).values()]
}

/** Where, in the frame of a seat, the radio card lies and the row of the tricks begins, in the row nearer the hand: the radio card on the left as the member sees it */
function spacePlaces(line: Line, chairs: number) {
  const card = spaceCard(chairs)
  const z = (line.space.minZ + line.space.maxZ) / 2
  const radio = line.space.minX + card.width / 2
  const tricks = line.jarvis ? line.space.minX + card.width / 2 : radio + card.width * (1 + SPACE.between)
  return { z, radio, tricks, step: card.width * SPACE.step }
}

/** The row of a member's tricks, `n` backs, one for each trick they won, each a step to the right of the one before as the member sees them and a hair higher, so that it lies over it */
export function tricksPoses(line: Line, chairs: number, n: number): Pose[] {
  const { z, tricks, step } = spacePlaces(line, chairs)
  return Array.from({ length: n }, (_, i) => inFrame(line.seat, onTable(tricks + i * step, z, { y: 0.02 + i * 0.008, face: "down", scale: spaceScaleOf(chairs) })))
}

/** Where the next trick a member wins lands: the end of their row of tricks. A count below none (the log and the view part for a moment, as when a debug command rigs the table) lands on the first place of the row */
export function nextTrickPose(line: Line, chairs: number, taken: number): Pose {
  return tricksPoses(line, chairs, Math.max(0, taken) + 1).at(-1)!
}

/** Where a member's radio card lies, face up, in their space */
export function radioPose(line: Line, chairs: number): Pose {
  const { z, radio } = spacePlaces(line, chairs)
  return inFrame(line.seat, onTable(radio, z, { y: 0.02, scale: spaceScaleOf(chairs) }))
}

/** How big a token is, as a share of the width of the card it lies on */
const TOKEN_SHARE = { radio: 0.42, task: 0.5 }

/**
 * Where a member's radio token lies and how big it is, in the world: on their radio card at its top (the card is the highest of its color in their hand), its middle (the only one) or its bottom (the lowest), as the member reads the card (p. 6); beside the card
 * on its right in a dead zone (`place` null, p. 17); and where the card lies when there is none, the token alone (unused, green side up, or red once the card is played)
 */
export function radioTokenSpot(line: Line, chairs: number, place: RadioPlace | null | "alone"): { x: number; z: number; yaw: number; size: number } {
  const card = spaceCard(chairs)
  const { z, radio } = spacePlaces(line, chairs)
  const size = card.width * TOKEN_SHARE.radio
  const along = place === "top" ? -0.32 : place === "bottom" ? 0.32 : 0
  const x = place === null ? radio + card.width / 2 + size * 0.45 : radio
  const spot = inFrame(line.seat, onTable(x, z + along * card.height))
  return { x: spot.position.x, z: spot.position.z, yaw: line.seat.yaw, size }
}

/** Where a member's task card `k` of `n` lies in their row, face up (down once fulfilled, p. 10): the row packs when it holds more than `TASK_ROOM` */
export function ownTaskPose(line: Line, chairs: number, k: number, n: number, done: boolean): Pose {
  const task = spaceTask(chairs)
  const room = line.tasks.maxX - line.tasks.minX - task.width
  const step = n <= 1 ? 0 : Math.min(task.width * (1 + SPACE.taskGap), room / (n - 1))
  const x = -((n - 1) * step) / 2 + k * step
  const z = (line.tasks.minZ + line.tasks.maxZ) / 2
  return inFrame(line.seat, onTable(x, z, { y: 0.02 + k * 0.006, face: done ? "down" : "up", scale: ownTaskScaleOf(chairs) }))
}

/** Where the token of a task card lies and how big it is: on the lower half of the card, as its owner (or the viewer, in the middle) reads it, so that the color and the value stay in sight */
export function taskTokenSpot(pose: Pose, scale: number, yaw: number): { x: number; z: number; yaw: number; size: number; y: number } {
  const along = TASK_CARD.height * scale * 0.24
  return { x: pose.position.x + Math.sin(yaw) * along, z: pose.position.z + Math.cos(yaw) * along, yaw, size: TASK_CARD.width * scale * TOKEN_SHARE.task, y: pose.position.y + 0.01 }
}

/**
 * The middle of the table: the task cards while they are given out, in rows of five, and then the trick, a card toward each seat that played it on a ring (`TRICK`). It lies well above the bottom band of the window that the banner of the cookie settings
 * covers, and clear of the plates and the spaces of every table: `layout.test.ts` and `camera.test.ts` hold both. The table writes no sentence: what to do is said by the ticker.
 */
export const MIDDLE = {
  /** z of the middle of the trick and of the task cards: a little beyond the middle of the table, since the viewer's hand takes the foot of the window */
  z: -0.4,
  /** The task cards in a row of the middle before the next row, and the gaps between two of them, as shares of their width and height */
  taskRow: 5,
  taskGap: 0.14,
  rowGap: 0.12,
}

/** The ring of the trick at a table of `chairs` chairs: its half width and half depth */
const trickRing = (chairs: number) => ({ x: between(chairs, LAYOUT_SETTINGS.trickX3, LAYOUT_SETTINGS.trickX5), z: between(chairs, LAYOUT_SETTINGS.trickZ3, LAYOUT_SETTINGS.trickZ5) })

/**
 * Where the card of a chair lies in the trick: toward its seat on the ring of the trick, upright for the viewer, a hair turned by its id, a hair higher than the card played before it so that two that touch never fight for a pixel
 */
export function trickPose(seat: SeatSpot, chairs: number, order: number, id: number): Pose {
  const ring = trickRing(chairs)
  const toward = Math.atan2(seat.x, seat.z)
  return onTable(Math.sin(toward) * ring.x, MIDDLE.z + Math.cos(toward) * ring.z, { y: 0.02 + order * 0.014, lean: `trick:${id}`, leanAmplitude: 0.06, scale: cardScaleOf(chairs) })
}

/** The box of the trick at a table of `chairs` chairs: every slot of the ring with its card */
export function trickBox(chairs: number): TableBox {
  const ring = trickRing(chairs)
  const card = tableCard(chairs)
  // a card leans a hair by its id (`trickPose`): its corners reach a little past its upright footprint
  const lean = 0.06 * card.height
  return { minX: -ring.x - card.width / 2 - lean, maxX: ring.x + card.width / 2 + lean, minZ: MIDDLE.z - ring.z - card.height / 2 - lean, maxZ: MIDDLE.z + ring.z + card.height / 2 + lean }
}

/** The size of the task cards in the middle at a table of `chairs` chairs, a share of a task card: never wider than the trick's room for a row of five */
export function middleTaskScaleOf(chairs: number): number {
  const box = trickBox(chairs)
  const row = MIDDLE.taskRow * TASK_CARD.width + (MIDDLE.taskRow - 1) * TASK_CARD.width * MIDDLE.taskGap
  return Math.min(between(chairs, LAYOUT_SETTINGS.taskScale3, LAYOUT_SETTINGS.taskScale5), (box.maxX - box.minX) / row)
}

/** The most task cards a mission lays out (p. 21: ten at most), in two rows of five */
export const TASKS_MAX = 10

/** Where the task card `k` of the `n` that lie in the middle goes: rows of five, centred, the first row the farthest from the viewer, face up, or face down while it is hidden (the commander's decision, the distribution until it is turned up) */
export function middleTaskPose(k: number, n: number, chairs: number, up: boolean): Pose {
  const scale = middleTaskScaleOf(chairs)
  const width = TASK_CARD.width * scale
  const height = TASK_CARD.height * scale
  const rows = Math.max(1, Math.ceil(n / MIDDLE.taskRow))
  const row = Math.floor(k / MIDDLE.taskRow)
  const inRow = row < rows - 1 ? MIDDLE.taskRow : n - row * MIDDLE.taskRow
  const col = k - row * MIDDLE.taskRow
  const step = width * (1 + MIDDLE.taskGap)
  const x = (col - (inRow - 1) / 2) * step
  const z = MIDDLE.z + (row - (rows - 1) / 2) * height * (1 + MIDDLE.rowGap)
  return onTable(x, z, { y: 0.02, face: up ? "up" : "down", scale })
}

/** The box of the task cards in the middle at their most, two rows of five */
export function middleTasksBox(chairs = FULL_TABLE): TableBox {
  const scale = middleTaskScaleOf(chairs)
  const halfX = ((MIDDLE.taskRow - 1) / 2) * TASK_CARD.width * scale * (1 + MIDDLE.taskGap) + (TASK_CARD.width * scale) / 2
  const halfZ = (TASK_CARD.height * scale * (1 + MIDDLE.rowGap)) / 2 + (TASK_CARD.height * scale) / 2
  return { minX: -halfX, maxX: halfX, minZ: MIDDLE.z - halfZ, maxZ: MIDDLE.z + halfZ }
}

/** Where the cards are dealt from: above the middle of the trick, face down */
export function dealtFrom(chairs = FULL_TABLE): Pose {
  return onTable(0, MIDDLE.z, { y: 1.6, face: "down", scale: cardScaleOf(chairs) })
}

/** The corners on the table of a box drawn in the frame of a seat, going round: what the camera has to bring into the window, and what the tests lay over one another */
export const quadOf = (box: TableBox, seat: Spot): Place[] => cornersOfBox(box, seat)

/** The corners of a box of the world (a seat's frame at the origin, unturned) */
const worldQuad = (box: TableBox): Place[] => cornersOfBox(box, { x: 0, z: 0, yaw: 0 })

/** The boxes of the middle of the table, in the world: the trick and the task cards given out */
export function middleBoxes(chairs = FULL_TABLE): TableBox[] {
  return [trickBox(chairs), middleTasksBox(chairs)]
}

/** The mirror image of every corner of the shapes of the table, one point each, so that the camera stands across the table */
function mirrorPoints(shapes: readonly (readonly Place[])[]): Place[][] {
  return shapes.flatMap((quad) => quad.map(({ x, z }) => [{ x: -x, z }]))
}

/** What the camera centres the window on (`fitCamera`): the plate, the space and the hand of every chair (the viewer's band at the foot of their line, JARVIS's columns), the middle of the table, and the mirror image of the corners of all of it */
export function seenQuads(n: number, seated = true): Place[][] {
  const chairs = chairsOf(n, seated)
  const shapes = [...tableLines(n, seated).flatMap((line) => [line.plateBox, line.tasks, line.space, line.hand].map((box) => quadOf(box, line.seat))), ...middleBoxes(chairs).map(worldQuad)]
  return [...shapes, ...mirrorPoints(shapes)]
}

/** How much higher up the window than its flat model the camera sees the top of a hand that stands */
const HAND_RISE = 1.1

/** What the camera has to have in the window too, without it weighing on the centre: the hands of the others where the camera sees them, higher than they lie */
export const reachQuads = (n: number, seated = true): Place[][] =>
  tableLines(n, seated).flatMap((line) => (line.viewer || line.jarvis ? [] : [quadOf(line.hand, line.seat).map(({ x, z }) => ({ x, z: z - HAND_RISE }))]))
