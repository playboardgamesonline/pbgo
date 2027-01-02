import { boxAbove, boxOfRect, byPlayers, chairsOf, cornersOfBox, type Field, frameBoxOfPoses, HELD_FAN_SETTINGS, heldFan, heldLeftPose, heldShadow, inFrame, joinBoxes, onAxis, onTable, type Place, type Plate, plateAbove, plateBoxOf, type Pose, scaledSeat, SCREEN_HAND_SETTINGS, SEAT_ARCS, seats as ringOf, shifted, type Spot, type TableBox, worldQuad } from "@pbgo/table"

/**
 * The layout of the table: the cards that are discarded in one pile at the viewer's right, and one line for each player round it, along the axis of their seat: their hand at the middle of the card of
 * their team, their plate against it (the owner, 2027-01-02), then, on the middle's side, the card they play in front of their name (2026-12-28). What grows with the table goes from its value at four players to its value at six (`byPlayers`), and the camera is fitted to the window from the boxes at the end (`seenQuads`).
 */

/** A seat at the table: where the line of a player starts and the yaw that turns what lies in it to face the middle */
export type SeatSpot = Required<Spot>

/** The width and height of a card, in world units: the faces are 500 by 861 */
export const CARD = { width: 1.2, height: (1.2 * 861) / 500 }

/** The tilt of the camera from the vertical, in degrees (`CAMERA` of `camera.ts` stands at it): higher over the table than the other games (46), on the owner's word (2026-12-31) */
export const VIEW_TILT = 34

/** The fewest and the most players of the game */
export const PLAYERS: [number, number] = [4, 6]

/** The most cards in the hand of another player: five at four players, and one more for a card that comes back or is exchanged */
export const HAND_MAX = 6

/**
 * The ellipse the lines of the opponents start on and the size of the cards, by the number of chairs (one more than the players for a table that is watched). `card` is the size of the cards that lie on the table, the one in front of each player and the discarded ones, and `held`
 * the one of the cards the others hold: smaller, since they stand nearer the camera and are seen as large as the others (the owner, 2026-12-31): as large as leaves every plate and card clear of the others and of the viewer's hand (`layout.test.ts`).
 * `discard` is where the pile of the discarded cards lies: at the viewer's right, since in the middle it kept their name far from the table (the owner, 2026-12-30). `viewer` is where the viewer's own line starts, as near the middle as the cards allow, and `foot` where the camera holds the front of the table: further, so that the players at the sides stay clear of the viewer's hand.
 * `mid` is how far the middle of the ellipse stands toward the far side (least): at four players the two at the sides face each other across the middle of the table, halfway between the cards of the other two (the owner, 2027-01-02)
 */
export const RINGS: Record<number, { x: number; z: number; card: number; held: number; discard: Place; viewer: number; foot: number; mid: number }> = {
  4: { x: 5.95, z: 6.6, card: 1.44, held: 1.29, discard: { x: 4.3, z: 0.2 }, viewer: 2.75, foot: 2.75, mid: -5.33 },
  5: { x: 6.35, z: 7.55, card: 1.45, held: 1.3, discard: { x: 3.2, z: 0.15 }, viewer: 2.65, foot: 2.9, mid: -5.8 },
  6: { x: 7, z: 5.85, card: 1.26, held: 1.14, discard: { x: 2.85, z: 1.95 }, viewer: 4.15, foot: 4.15, mid: -4.75 },
  7: { x: 8, z: 8, card: 1, held: 1, discard: { x: 0, z: -1.2 }, viewer: 4.5, foot: 4.5, mid: -4.5 },
}

/** The knobs of the layout, edited by the Layout folder of the debug panel (`scene.tsx` binds them with `useSettings`; the panel never runs in production) */
export const LAYOUT_SETTINGS = {
  /** How much further toward the viewer their own line starts, over the one of `RINGS` */
  viewerZ: 0,
  /** How much further toward the viewer the ring of the others stands, over the one of `RINGS` */
  ringZ: 0,
  /** The size of every card, laid or held, over the ones of `RINGS` */
  card: 1,
  /** The size of the plates */
  plateFew: 1,
  plateMany: 0.95,
  /** The clear space between the plate of a player and the card in front of it */
  blockGap: 0.12,
  /** How much of the card of a team the hand of its player covers, as a share of its height: the hand stands at the middle of the card, its symbol in sight (the owner, 2027-01-02) */
  teamUnder: 0.5,
}

export const LAYOUT_FIELDS: Record<keyof typeof LAYOUT_SETTINGS, Field> = {
  viewerZ: ["viewer line, toward the viewer", -3, 5, 0.05],
  ringZ: ["the others, toward the viewer", -4, 4, 0.05],
  card: ["cards", 0.3, 2.4, 0.01],
  plateFew: ["plate size · 4 players", 0.3, 1.6, 0.01],
  plateMany: ["plate size · 6 players", 0.3, 1.6, 0.01],
  blockGap: ["gap between the plate and the card", 0, 1, 0.01],
  teamUnder: ["card of the team under the hand, as a share", 0, 1, 0.01],
}

/** What grows with the table, for `chairs` chairs, from the value for the fewest players to the value for the most */
const between = (chairs: number, few: number, many: number) => byPlayers(chairs, [few, many], PLAYERS)

/** The size of a card that lies on the table, and of one that another player holds */
export const cardScaleOf = (chairs: number) => RINGS[chairs]!.card * LAYOUT_SETTINGS.card
const heldScaleOf = (chairs: number) => RINGS[chairs]!.held * LAYOUT_SETTINGS.card

/** The settings of the plates at a table of `chairs` chairs: the kit's, scaled */
export const plateSettingsOf = (chairs: number) => scaledSeat(between(chairs, LAYOUT_SETTINGS.plateFew, LAYOUT_SETTINGS.plateMany))

/** The seat of each player: the viewer in front, the others on the ring in turn order, at the angles of the kit. A spectator sits at the places of a table of one more */
export function seats(ids: readonly string[], meId: string | null): Map<string, SeatSpot> {
  const viewer = ids.indexOf(meId ?? "")
  const { x, z, mid, viewer: viewerZ } = RINGS[chairsOf(ids.length, viewer >= 0)]!
  const ring = ringOf(ids.length, { radiusX: x, radiusZ: z, players: PLAYERS, first: SEAT_ARCS, viewerZ: viewerZ + LAYOUT_SETTINGS.viewerZ, me: viewer < 0 ? null : viewer })
  return new Map(ids.map((id, i): [string, SeatSpot] => [id, i === viewer ? ring[i]! : { ...ring[i]!, z: ring[i]!.z + mid + LAYOUT_SETTINGS.ringZ }]))
}

/** The settings of the hands the others hold: the kit's, at the size of this table, the reach of the shadow with them. They lie back on the table (`HELD_LEAN`), so that the camera, which stands high, sees their backs square with the card of the team under them at every seat, the sides included, and they open less than the kit's (the owner, 2027-01-02) */
const HELD_LEAN = 1.45
const heldSettings = (chairs: number): typeof HELD_FAN_SETTINGS => {
  const scale = heldScaleOf(chairs)
  const share = scale / HELD_FAN_SETTINGS.scale
  return { ...HELD_FAN_SETTINGS, lean: HELD_LEAN, sideLean: HELD_LEAN, gap: 0.1, roll: 0.03, arc: 0, stack: 0, scale, shadowBase: HELD_FAN_SETTINGS.shadowBase * share, shadowPerCard: HELD_FAN_SETTINGS.shadowPerCard * share }
}

/** How high the fan lies, clear of the card of the team, and how much higher each card is than the one before it, so that they overlap with no crossing */
const HELD_RISE = 0.06
const HELD_STEP = 0.02

/** The fan of backs of another player, in the frame `heldSeat` */
export const heldSlots = (n: number, seat: SeatSpot, chairs: number): Pose[] =>
  heldFan(n, seat.yaw, CARD, heldSettings(chairs)).map((pose, i) => shifted(pose, { y: HELD_RISE + i * HELD_STEP }))

/** How far the feet of a hand stand across the axis of its seat: the cards stand up, so at the sides of the table the camera sees them rise off the axis, and this brings what it sees back onto the middle of the card of the team */
const heldAside = (seat: SeatSpot, chairs: number): number => {
  const box = frameBoxOfPoses(heldSlots(HAND_MAX - 2, seat, chairs), CARD, seat, { tilt: VIEW_TILT })!
  return -(box.minX + box.maxX) / 2
}

/** The frame the hand of an opponent is held in: their seat, moved across by `heldAside` */
export const heldSeat = (seat: SeatSpot, chairs: number): SeatSpot => {
  const { x, z } = inFrame(seat, onTable(heldAside(seat, chairs), 0)).position
  return { ...seat, x, z }
}

/** The slots of the cards another player holds, a small fan of backs that stands, in the frame of their seat */
export const heldLayout = (n: number, seat: SeatSpot, chairs: number): Pose[] => {
  const x = heldAside(seat, chairs)
  return heldSlots(n, seat, chairs).map((pose) => shifted(pose, { x }))
}

export const heldShadowOf = (chairs: number) => heldShadow(heldSettings(chairs))

/** Where a card played from an opponent's hand of `count` flies from: the left end of the fan, as the viewer sees it */
export const heldFrom = (seat: SeatSpot, count: number, chairs: number): Pose => heldLeftPose(seat, (n) => heldLayout(n, seat, chairs), count)

/** The viewer's hand, held at the left of the screen with its cards whole, since their power is written at their foot (the owner, 2026-12-29): at a `y` of a half the edge of the window cuts only the very foot of the ends of the fan, which opens little, and `inset` holds it off the left edge, more than the kit's (the owner, 2027-01-02). A card is under a third of the window, no bigger (the owner, 2026-12-31) */
export const HAND_SETTINGS = { ...SCREEN_HAND_SETTINGS, inset: 0.22, room: 0.43, y: 0.51, size: 0.58, fan: 0.035, curve: 0.012 }

/** The same on a phone held sideways, whose window is lower than `PHONE_HEIGHT` pixels: smaller, so that it leaves the table its room */
const PHONE_HAND = { room: 0.34, size: 0.64 }
const PHONE_HEIGHT = 500
export const handSettingsFor = ({ height }: { height: number }): typeof HAND_SETTINGS => (height < PHONE_HEIGHT ? { ...HAND_SETTINGS, ...PHONE_HAND } : HAND_SETTINGS)

/** Everything of one player on the table, in the frame of their seat (x to the right of who sits there, the least z toward the middle) */
export type Line = {
  seat: SeatSpot
  viewer: boolean
  /** The hand of every size together. The viewer's takes no room: it is held on the screen */
  hand: TableBox
  /** The card in front of the player, whole */
  front: TableBox
  /** The card of their team, whole, under their name, as large as the others (the owner, 2027-01-01) */
  team: TableBox
  plate: Plate
  plateBox: TableBox
}

const VIEWER_HAND: TableBox = { minX: 0, maxX: 0, minZ: 0, maxZ: 0 }

/** The room of the hands of an opponent up to `count` cards, in the frame of their seat, as the camera sees them stand */
const handBoxOf = (seat: SeatSpot, chairs: number, counts: number[]): TableBox => joinBoxes(counts.map((n) => frameBoxOfPoses(heldLayout(n, seat, chairs), CARD, seat, { tilt: VIEW_TILT })))!

export function lineOf(seat: SeatSpot, viewer: boolean, chairs: number): Line {
  const scale = cardScaleOf(chairs)
  const hand = viewer ? VIEWER_HAND : onAxis(handBoxOf(seat, chairs, Array.from({ length: HAND_MAX }, (_, i) => i + 1)))
  const settings = plateSettingsOf(chairs)
  const card = { width: CARD.width * scale, depth: CARD.height * scale }
  const team = boxAbove(hand, card, viewer ? 0 : -card.depth * LAYOUT_SETTINGS.teamUnder, 0)
  const plate = plateAbove(team, settings)
  const box = plateBoxOf(plate, settings)
  const front = boxAbove(box, card, LAYOUT_SETTINGS.blockGap, 0)
  return { seat, viewer, hand, front, team, plate, plateBox: box }
}

/** What is pressed to choose a player: their hand of `count` cards and their name, a place of its own beside the one of their card (`front`; the owner, 2026-12-29) */
export const personBox = ({ seat, viewer, plateBox }: Line, count: number, chairs: number): TableBox => (viewer || count < 1 ? plateBox : joinBoxes([handBoxOf(seat, chairs, [count]), plateBox])!)

/** Where a card that goes from one hand to another joins the hand of `count` cards of an opponent, in the world: the last slot of the fan */
export const joinPose = ({ seat }: Line, count: number, chairs: number): Pose => inFrame(seat, heldLayout(Math.max(1, count), seat, chairs).at(-1)!)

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

/** Where the card in front of a player lies, in the frame of their seat */
export const frontPose = ({ front }: Line, chairs: number): Pose => onTable(0, (front.minZ + front.maxZ) / 2, { scale: cardScaleOf(chairs) })

/** Where the card of a player's team lies, in the frame of their seat: on its plain side, and turned over on its laurels, round its long side so that it is still read by them, once the team has won a round */
export const teamPose = ({ team }: Line, chairs: number, won: boolean): Pose => onTable((team.minX + team.maxX) / 2, (team.minZ + team.maxZ) / 2, { scale: cardScaleOf(chairs), face: won ? "down" : "up", yaw: won ? Math.PI : 0 })

/** The same, in the world: where a card that comes back to a hand sets out from */
export const frontInWorld = (line: Line, chairs: number): Pose => inFrame(line.seat, frontPose(line, chairs))

/** The side the Law asks for, under the pile of the cards discarded this round (`RINGS`) */
export const MIDDLE = {
  law: { gap: 0.32, height: 0.3 },
}

/** Where the cards discarded this round lie: in one pile, face down, the last on top */
export const discardPoses = (n: number, chairs: number): Pose[] =>
  Array.from({ length: n }, (_, i) => shifted(onTable(RINGS[chairs]!.discard.x, RINGS[chairs]!.discard.z, { scale: cardScaleOf(chairs), face: "down" }), { y: i * 0.012 }))

/** The place of the pile, pressed to lay a card of the hand there */
export const discardBox = (chairs: number): TableBox => {
  const scale = cardScaleOf(chairs)
  return boxOfRect({ ...RINGS[chairs]!.discard, width: CARD.width * scale, depth: CARD.height * scale })
}

/** Where the side the Law asks for is written, under the pile */
export const lawZ = (chairs: number) => discardBox(chairs).maxZ + MIDDLE.law.gap

/** The middle of the play area, between the cards of the players: where the cards of a round gather when it ends, and where the pack of a deal lies (the owner, 2026-12-31) */
export const playMiddle = (chairs: number): Place => {
  const placed = [...seats(Array.from({ length: chairs }, (_, i) => `${i}`), "0").values()].map((seat) => seat.z)
  return { x: 0, z: (Math.min(...placed) + Math.max(...placed)) / 2 }
}

/** Where the cards are dealt from: over the pack in the middle of the play area, face down */
export const dealtFrom = (chairs: number): Pose => onTable(playMiddle(chairs).x, playMiddle(chairs).z, { y: 1.6, face: "down", scale: cardScaleOf(chairs) })

/** The boxes of the pile, in the world, which nothing else covers during a round: the pile, and the line of the Law */
export const middleBoxes = (chairs: number): TableBox[] => [discardBox(chairs), boxOfRect({ x: RINGS[chairs]!.discard.x, z: lawZ(chairs), width: 2.4, depth: MIDDLE.law.height })]

/** What the camera centres the window on (`fitCamera`): the plate and the card of every seat, their hands, the pile */
export function seenQuads(n: number, seated = true): Place[][] {
  const chairs = chairsOf(n, seated)
  const seen = tableLines(n, seated).flatMap((line) => {
    const seat = line.viewer ? { ...line.seat, z: RINGS[chairs]!.foot + LAYOUT_SETTINGS.viewerZ } : line.seat
    return [line.plateBox, line.front, line.team, ...(line.viewer ? [] : [line.hand])].map((box) => cornersOfBox(box, seat))
  })
  return [...seen, ...middleBoxes(chairs).map(worldQuad)]
}
