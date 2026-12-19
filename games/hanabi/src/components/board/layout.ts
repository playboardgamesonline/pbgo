import { boxOfRect, cornersOfSeenCard, type DropShape, HOTSPOT_HIT_Y, polygonShape, seenCardsOfPoses, type SeenCard, SEEN_PADDING, byPlayers, centreOf, cornersOfBox, type Field, frameBoxOfPoses, joinBoxes, onAxis, onTable, type OverlayAnchor, padBox, type Plate, plateBelow, plateBoxOf, platePlace, plateQuad as plateQuadOf, plateWidth, pointInFrame, readableTurn, type Pose, SEAT_SETTINGS, seats as ringOf, type Spot, type TableBox } from "@pbgo/table"
import { Euler, Quaternion, Vector3 } from "three"

/** A seat at the table: where the line of a player starts and the yaw that turns what lies in it to face the middle of the table, as the player who sits there sees it: the viewer's seat is at yaw 0, a seat across from them at π, one on their left at -π/2 */
export type SeatSpot = Required<Spot>

/** A place on the table, in world units: x to the right, z toward the viewer */
export type Place = { x: number; z: number }

/** The width and height of a card of the game, in world units: the owner's faces and back are 350 by 1000 (7:20), a tall, narrow card */
export const CARD = { width: 0.7, height: 2 }

/** The tilt of the camera from the vertical, in degrees (`CAMERA` of `camera.ts` stands at it) */
export const VIEW_TILT = 46

/** The most cards a hand holds: 5 at two or three players, 4 at four or five (2019 booklet, p. 2) */
export const HAND_MAX = 5

/** The chairs of a table: its players, and one more for a spectator, who has none in front (the ring of `seats` is that of the table with one more player) */
export const chairsOf = (players: number, seated = true) => (seated ? players : players + 1)

/** The fewest and the most players of the game: the ends the knobs of a table that fills are given for */
const PLAYERS: [number, number] = [2, 5]

/** What grows with the table, for `chairs` chairs: from the value for two to the value for five, in between in steps, held at five for a spectator of a full table */
const between = (chairs: number, two: number, five: number) => byPlayers(chairs, [two, five], PLAYERS)

/**
 * The knobs of the layout, edited by the Layout folder of the debug panel (`scene.tsx` binds them with `useSettings`). Every other player is one line along the axis of their seat, which faces the middle of the table: from the middle outward their plate
 * and their hand, held up with its faces turned to the middle. The ring is where each line starts, its outer end. The middle of the table is the five fireworks at the top with the discard pile under them, and on their left the Error tiles, the draw pile
 * and the blue tokens.
 */
export const LAYOUT_SETTINGS = {
  /** The ellipse the lines of the other players start on, for a table of two and for a table of five (in between, in steps). How far the camera stands is not a knob: it is fitted to the window (`fitCamera`) */
  radiusX2: 6,
  radiusX5: 8,
  radiusZ2: 7.4,
  radiusZ5: 8.9,
  /** The ellipse of a table of three, which sits the two others on either side of the middle, near it (the owner, 2026-12-08: too much room at three; 2026-12-16: the two others too far from the table) */
  radiusX3: 8.2,
  radiusZ3: 4.9,
  /** How far to the sides the two players beside the viewer sit at a table of four: nearer the middle than the ellipse of two to five would put them (the owner, 2026-12-14: too far from the middle at four) */
  radiusX4: 4.5,
  /** Where the player after the viewer sits, in degrees clockwise from the viewer's seat as the camera sees the table (0: in front, 90: the viewer's left, 180: straight across), for a table of three to five players (two sit across). It is also how far from the viewer the first and the last of the others keep */
  first3: 140,
  first4: 88,
  first5: 94,
  /** How far toward the viewer the foot of their own line lies: where their hand stands in its stand */
  viewerZ: 3.2,
  /** The size of the cards of the hands of the others, a share of the card of the kit, for a table of two and for a table of five: the bigger, the better they read */
  handScale2: 1,
  handScale5: 0.85,
  /** The gap between two cards of a hand, as a share of a card's width: the faces must be read, so they never overlap */
  handGap: 0.35,
  /** How far back from upright the cards of a hand lean, in degrees (0 stands straight up, 90 lies flat): a hand is held up, its faces turned to the viewer */
  handLean: 10,
  /** How far a card shifted out of line by its holder stands above the others, as a share of a card's height */
  shiftOut: 0.14,
  /** The room round a player's cards and plate that a press counts in, in world units */
  hotspotPadding: 0.06,
}

export const LAYOUT_FIELDS: Record<keyof typeof LAYOUT_SETTINGS, Field> = {
  radiusX2: ["ring radius x · 2 players", 3, 14, 0.1],
  radiusX5: ["ring radius x · 5 players", 3, 14, 0.1],
  radiusZ2: ["ring radius z · 2 players", 2, 12, 0.1],
  radiusZ5: ["ring radius z · 5 players", 2, 12, 0.1],
  radiusX3: ["ring radius x · 3 players", 3, 16, 0.1],
  radiusZ3: ["ring radius z · 3 players", 2, 12, 0.1],
  radiusX4: ["ring radius x · 4 players", 2, 14, 0.1],
  first3: ["first other · 3 players", 90, 180, 1],
  first4: ["first other · 4 players", 50, 180, 1],
  first5: ["first other · 5 players", 40, 180, 1],
  viewerZ: ["viewer line z", 0, 10, 0.05],
  handScale2: ["hand card scale · 2", 0.3, 1.2, 0.01],
  handScale5: ["hand card scale · 5", 0.3, 1.2, 0.01],
  handGap: ["gap between cards of a hand", 0, 0.6, 0.01],
  handLean: ["hand lean back from upright (deg)", 0, 80, 1],
  shiftOut: ["shifted card out of line", 0, 0.5, 0.01],
  hotspotPadding: ["press room round a player", 0, 1, 0.01],
}

/**
 * The middle of the table, in world units, with no mat (the owner, 2026-12-09): the five fireworks in the middle, a column for each colour; under them, centred too, the eight blue tokens on their slots, two rows of four, then the three Error tiles; on the
 * left of the fireworks, the draw pile with the discard pile just on its right, their top edges level with the fireworks', and under them the place of the pile of the 5 Flamboyants tiles. Every card of the middle is the size of the cards of the fireworks.
 */
export const MIDDLE = {
  /** The x of the middle of the fireworks: a little to the right, so that the middle with its piles on the left is centred on the table and every player stands as far from it (the owner, 2026-12-16: no odd gaps round the middle) */
  x: 0.7,
  /** The size of the cards of the middle (fireworks, discard pile, draw pile), a share of the card of the kit */
  cardScale: 0.7,
  /** The fireworks: the distance between two columns, as a share of a card's width; how far each card of a firework lies below the one before it, as a share of its height (a hint of the cards under it), and the z of the top edge of the first card */
  fireworks: { pitch: 1.3, step: 0.13, top: -2.65 },
  /** A firework's burst, laid above its column when the firework is complete: its width, and how far above the top edge of the column it lies */
  burst: { width: 0.6, above: 0.35 },
  /** The piles on the left: the gap between the draw pile and the discard pile, between the discard pile and the first firework, and between them and the place of the 5 Flamboyants under them (past the count of the draw pile) */
  piles: { gap: 0.25, before: 0.7, under: 0.75 },
  /** The row under the fireworks: how far under their fullest foot it lies; the blue tokens (their diameter, the gap between two slots, across and down); the Error tiles (the gap between the tokens and them, their width) */
  lower: { gap: 0.55, token: 0.4, tokenGap: 0.1, mistakesGap: 0.7, mistakesWidth: 1.5 },
}

/** The owner's picture of one state of the three Error tiles, width over height (a quarter of 600 by 1248) */
export const MISTAKES_ASPECT = 600 / 312

/** The seat of each player around the table: the viewer in front, the others on the ring in turn order, the turn passing to the viewer's left. A spectator (`meId` null) sits at the places of a table with one more player. The ring is `seats` of the kit */
export function seats(ids: readonly string[], meId: string | null): Map<string, SeatSpot> {
  const R = LAYOUT_SETTINGS
  const viewer = ids.indexOf(meId ?? "")
  const three = ids.length + (viewer < 0 ? 1 : 0) === 3
  const players4 = ids.length + (viewer < 0 ? 1 : 0) === 4
  const ring = ringOf(ids.length, { radiusX: three ? R.radiusX3 : players4 ? R.radiusX4 : [R.radiusX2, R.radiusX5], radiusZ: three ? R.radiusZ3 : [R.radiusZ2, R.radiusZ5], players: PLAYERS, first: { 2: 180, 3: R.first3, 4: R.first4, 5: R.first5 }, viewerZ: R.viewerZ, me: viewer < 0 ? null : viewer })
  return new Map(ids.map((id, i): [string, SeatSpot] => [id, ring[i]!]))
}

/** The scale of the cards of the hands of the others at a table of `chairs` chairs */
export const handScaleOf = (chairs: number) => between(chairs, LAYOUT_SETTINGS.handScale2, LAYOUT_SETTINGS.handScale5)

/** The share of a card's height kept above it for its notes (what the table was told about it), which stand over its top edge in its own plane (`NOTES_GAP` between them) */
export const NOTES_ROOM = 0.28
export const NOTES_GAP = 0.04

/** A card of a hand held up with the room of its notes above its top edge: a held card is always read the right way up, so the room is above it alone (none under its foot, which stands on the table) */
const WITH_NOTES = { width: CARD.width, height: CARD.height * (1 + NOTES_ROOM) }

/** The poses of held cards moved up their own face by half the room of their notes, so that the box of `WITH_NOTES` round them has the card at its foot and the notes over it */
const notesUp = (poses: readonly Pose[]): Pose[] =>
  poses.map((pose) => ({ ...pose, position: new Vector3(0, (CARD.height * NOTES_ROOM * pose.scale) / 2, 0).applyQuaternion(pose.quaternion).add(pose.position) }))

const Y = new Vector3(0, 1, 0)

/** A hand of `n` cards held up by the player of a seat, in the frame of that seat: a row across the seat, each card standing, leaning back toward its holder by `handLean`, its face turned to the middle of the table, the first card of the row on the left as it is read from the middle */
function heldRow(n: number, chairs: number, shifted: readonly boolean[], own = false): Pose[] {
  const R = LAYOUT_SETTINGS
  const scale = handScaleOf(chairs)
  const height = CARD.height * scale
  const gap = CARD.width * scale * (1 + R.handGap)
  const lean = (R.handLean * Math.PI) / 180
  // half a turn faces the card to the middle (the least z of the frame), then it leans back, its top toward its holder
  // the viewer's own hand keeps its back to them, the side the notes are read on, so it takes no half turn, and leans back away from them, its back turned up to the camera that looks over their shoulder (the owner, 2026-12-16: the viewer's hand in its stand like the others')
  const standing = own ? new Quaternion().setFromEuler(new Euler(-lean, 0, 0)) : new Quaternion().setFromEuler(new Euler(lean, 0, 0)).multiply(new Quaternion().setFromAxisAngle(Y, Math.PI))
  return Array.from({ length: n }, (_, i) => {
    const up = shifted[i] ? height * R.shiftOut : 0
    // read from the middle, the reader looks toward +z: their left is +x, where the first card stands
    // the viewer reads their own hand from their seat, their left at -x
    const position = new Vector3((own ? i - (n - 1) / 2 : (n - 1) / 2 - i) * gap, (height / 2) * Math.cos(lean) + up + 0.01, (own ? -1 : 1) * (height / 2) * Math.sin(lean))
    return { position, quaternion: standing.clone(), scale }
  })
}

/** Where a hand's row is moved in the frame of its seat: along the row not at all, so that the cards stand centred on the seat's axis, the line from the middle of the table through the plate (the owner, 2026-12-09: the cards and the name centred on each other); across it so that the fullest hand, with its notes and as the camera's tilt shows it, is centred on the seat's spot */
function heldOffset(chairs: number, seat: Spot, own = false): { x: number; z: number } {
  return { x: 0, z: centreOf(frameBoxOfPoses(notesUp(heldRow(HAND_MAX, chairs, Array.from({ length: HAND_MAX }, () => true), own)), WITH_NOTES, seat, { tilt: VIEW_TILT })!).z }
}

/**
 * The slots of a hand of `n` cards held by another player, in the frame of their seat (`seat`): the cards stand up, leaning back a little, their faces turned to the middle of the table, in a row across the seat, the first card of the row on the left as it is
 * read from the middle, so that every hand reads from its left end, where a drawn card goes, as every player sees it. A card its holder shifted out of line stands above the others.
 */
export function handPoses(n: number, chairs: number, shifted: readonly boolean[] = [], seat: Spot = { x: 0, z: 0, yaw: 0 }, own = false): Pose[] {
  const offset = heldOffset(chairs, seat, own)
  return heldRow(n, chairs, shifted, own).map((pose) => ({ ...pose, position: pose.position.clone().sub(new Vector3(offset.x, 0, offset.z)) }))
}

/** The stand a hand of another player is held up in (`cardHolderModel` of the Studio): its length and its height and depth, as shares of a card of the hand */
export const HOLDER = { margin: 0.25, height: 0.12, depth: 0.2 }

/**
 * The stand of the hand of another player, in the frame of their seat: a bar along the row of the fullest hand, a little longer than it, its foot on the table under the feet of the cards and leaning back with them, so that each card stands in its slot
 * (the owner, 2026-12-14: the stands modelled for the cards), as long as a hand of `cards` cards, the most the table holds. `size` is the box the model is stretched to.
 */
export function holderPose(chairs: number, seat: Spot, cards: number = HAND_MAX, own = false): Pose & { size: readonly [number, number, number] } {
  const R = LAYOUT_SETTINGS
  const scale = handScaleOf(chairs)
  const width = CARD.width * scale
  const height = CARD.height * scale
  const row = cards * width + (cards - 1) * width * R.handGap
  const offset = heldOffset(chairs, seat, own)
  const lean = (R.handLean * Math.PI) / 180
  return {
    position: new Vector3(-offset.x, 0, -offset.z),
    quaternion: new Quaternion().setFromEuler(new Euler(own ? -lean : lean, 0, 0)),
    scale: 1,
    size: [row + width * HOLDER.margin * 2, height * HOLDER.height, height * HOLDER.depth],
  }
}

/** Where a card that comes in to the left end of a hand of another player lies, for the cards that are drawn: the slot of the first card of a hand of `n` */
export const handFirstSlot = (n: number, chairs: number, seat?: Spot): Pose => handPoses(Math.max(1, n), chairs, [], seat)[0]!

/** Everything of one player on the table, in the frame of their seat (x to the right of the player who sits there, the least z toward the middle of the table): the boxes of their hand, their plate and the area a press counts in */
export type Line = {
  seat: SeatSpot
  viewer: boolean
  /** The hand at its biggest (five cards, every one shifted), so that nothing moves as cards are played, drawn and shifted: the viewer's too, held up in its stand in front of them, its back to them */
  hand: TableBox
  /** The box the plate stands above (`above` of the kit's seat): the hand's, made even about the seat's axis, on which the cards are centred; for the viewer, the foot of their stand, which the plate stands under (`below`) */
  over: TableBox
  /** Where the plate stands, from `plateAbove` of the kit, and what it covers */
  plate: Plate
  plateBox: TableBox
  /** The corners on the table of the plate as it is drawn (`plateQuad` of the kit) */
  plateQuad: Place[]
  /** The area a press counts in, to choose the player for a piece of information: their cards, with `hotspotPadding` all round */
  press: TableBox
}

/** What the viewer's hand covers of the table at its foot, in the frame of the seat: the stand and the feet of the cards in it, with no height (the plate lies under it, on the viewer's side) */
function standFoot(chairs: number, seat: Spot, own = true): TableBox {
  const holder = holderPose(chairs, seat, HAND_MAX, own)
  const half = { x: holder.size[0] / 2, z: holder.size[2] / 2 }
  const stand = { minX: holder.position.x - half.x, maxX: holder.position.x + half.x, minZ: holder.position.z - half.z, maxZ: holder.position.z + half.z }
  return joinBoxes([stand, frameBoxOfPoses(handPoses(HAND_MAX, chairs, [], seat, own), CARD, seat)])!
}

/** A hand at its biggest, in the frame of its seat, its notes above it: five cards every one shifted, and five cards level. What a player's line holds room for, and what the area that chooses them takes where the camera sees it (`seenHand`) */
function fullHands(chairs: number, seat: Spot, own = false): [Pose[], Pose[]] {
  return [notesUp(handPoses(HAND_MAX, chairs, Array.from({ length: HAND_MAX }, () => true), seat, own)), notesUp(handPoses(HAND_MAX, chairs, [], seat, own))]
}

/**
 * Where the camera's `eye` sees each card of a teammate's hand at its biggest stand, shifted or level, on the plane of the `Hotspot`, with room round (`seenCardsOfPoses` of the kit), in the frame of their seat: the area that chooses them takes them too, beside
 * `press` of their line, since a hand at a seat at the side of the table is seen leaning outward, past the box its poses make on the table. Card by card, each turned with the card: one box for a hand turned on the table is loose, and would reach over the hand
 * of the seat beside it. Half the kit's room round each card: on the widest windows the two hands across the table stand a hair apart. Nothing for the viewer or without an eye
 */
export function seenHand(line: Line, chairs: number, eye: { x: number; y: number; z: number } | null): SeenCard[] {
  if (!eye || line.viewer) return []
  return fullHands(chairs, line.seat).flatMap((poses) => seenCardsOfPoses(poses, WITH_NOTES, line.seat, eye, HOTSPOT_HIT_Y, SEEN_PADDING / 2))
}

/** A place of the viewer's own hand that one of its cards is let go on: the slot `position` of the row, in line, or out of it (`shifted`), and the area of the table under the pointer that means it */
export type HandDrop = { position: number; shifted: boolean; shape: DropShape }

/** How far above its slot a card let go still counts as shifted out of line, as a share of a card's height: the area of the shift reaches over the top of the cards */
export const SHIFT_REACH = 0.6

/**
 * Where the viewer lets a card of their own hand go to move it in the row or shift it out of line, by dragging it: for each of the `n` slots, the area of the table that the camera sees the card standing in (in line), and the one it sees above it (out of
 * line), with room round. A pointer meets the table behind a card that stands, so an area is what the card covers seen from the camera's `eye` (`seenCardsOfPoses`), on the table. The areas out of line come first: where two lie on one another the later
 * one, in line, is the one asked for (the zones of the kit). Nothing without an eye
 */
export function ownHandDrops(n: number, chairs: number, seat: SeatSpot, eye: { x: number; y: number; z: number } | null): HandDrop[] {
  if (!eye || n === 0) return []
  const height = CARD.height * handScaleOf(chairs)
  const level = handPoses(n, chairs, [], seat, true)
  // each slot as wide as the room it takes in the row, so that the areas of two cards side by side meet
  const slot = { width: CARD.width * (1 + LAYOUT_SETTINGS.handGap), height: CARD.height }
  const seen = (pose: Pose) => seenCardsOfPoses([pose], slot, seat, eye, 0)[0]
  const area = (pose: Pose) => {
    const card = seen(pose)
    return card ? polygonShape(cornersOfSeenCard(card, seat).map((corner): [number, number] => [corner.x, corner.z])) : null
  }
  const up = (pose: Pose, by: number): Pose => ({ ...pose, position: pose.position.clone().add(new Vector3(0, by, 0)) })
  const out = level.flatMap((pose, position): HandDrop[] => {
    const shape = area(up(pose, height * SHIFT_REACH))
    return shape ? [{ position, shifted: true, shape }] : []
  })
  const inLine = level.flatMap((pose, position): HandDrop[] => {
    const shape = area(pose)
    return shape ? [{ position, shifted: false, shape }] : []
  })
  return [...out, ...inLine]
}

/** The line of the player in `seat` at a table of `chairs` chairs, whether they are the viewer or not */
export function lineOf(seat: SeatSpot, viewer: boolean, chairs: number): Line {
  const R = LAYOUT_SETTINGS
  // the hand as the camera sees it, its notes above it: a card standing up shows farther up the screen than its foot, so its box is what it covers seen from the camera (`tilt`)
  const [biggest, level] = fullHands(chairs, seat, viewer)
  const hand = joinBoxes([frameBoxOfPoses(biggest, WITH_NOTES, seat, { tilt: VIEW_TILT }), frameBoxOfPoses(level, WITH_NOTES, seat, { tilt: VIEW_TILT })])!
  // the viewer's plate stands at the foot of their stand, on their side (the standing cards would hide it beyond), near them (the owner, 2026-12-16). Another's stands on the middle's side of their hand, in the slant of their seat and never upside down (`platePlace` of
  // the kit, the owner's rule of 2026-12-16)
  const over = onAxis(viewer ? standFoot(chairs, seat, viewer) : hand)
  const plate = viewer ? plateBelow(over, SEAT_SETTINGS) : platePlace(over, seat)
  const plateBox = plateBoxOf(plate, SEAT_SETTINGS, plateWidth(), readableTurn(seat.yaw))
  const plateQuad = plateQuadOf(plate, seat)
  // the area a press counts in is the cards' alone
  const press = padBox(hand, [R.hotspotPadding, R.hotspotPadding, R.hotspotPadding, R.hotspotPadding])
  return { seat, viewer, hand, over, plate, plateBox, plateQuad, press }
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

/** The width and the depth of a card of the middle */
export const middleCard = () => ({ width: CARD.width * MIDDLE.cardScale, height: CARD.height * MIDDLE.cardScale })

/** The fireworks of a table: five, six or seven columns, one for each of its colours (the base game's five, and the multicolor and black ones of the expansions it plays) */
export const BASE_COLUMNS = 5

/** The x of the middle of the column of firework `column` (0 to `columns` - 1, in the order of the table's colours): the columns are centred on the middle of the table, whatever their number */
export const fireworkX = (column: number, columns: number = BASE_COLUMNS) => MIDDLE.x + (column - (columns - 1) / 2) * middleCard().width * MIDDLE.fireworks.pitch

/** The z of the foot of the fireworks at their fullest: five cards, each a hair lower than the one before */
const fireworksFoot = () => MIDDLE.fireworks.top + middleCard().height * (1 + 4 * MIDDLE.fireworks.step)

/** The slots of a firework of `count` cards, in the column of its colour: the 1 at the top, each card a hair lower and higher than the one before, so that the pile reads as cards laid on one another */
export function fireworkPoses(column: number, count: number, columns: number = BASE_COLUMNS): Pose[] {
  const { height } = middleCard()
  const F = MIDDLE.fireworks
  return Array.from({ length: count }, (_, i) => onTable(fireworkX(column, columns), F.top + height / 2 + i * F.step * height, { y: 0.03 + i * 0.012, scale: MIDDLE.cardScale, lean: `firework:${column}:${i}`, leanAmplitude: 0.02 }))
}

/** Where the burst of a complete firework lies: above its column */
export const burstPlace = (column: number, columns: number = BASE_COLUMNS): Place & { width: number } => ({ x: fireworkX(column, columns), z: MIDDLE.fireworks.top - MIDDLE.burst.above, width: MIDDLE.burst.width })

/** The box of the fireworks at their fullest, with the bursts above them: what a press counts in to play a card */
export function fireworksBox(columns: number = BASE_COLUMNS): TableBox {
  const { width } = middleCard()
  const F = MIDDLE.fireworks
  return { minX: fireworkX(0, columns) - width / 2, maxX: fireworkX(columns - 1, columns) + width / 2, minZ: F.top - MIDDLE.burst.above - MIDDLE.burst.width / 2, maxZ: fireworksFoot() }
}

/** Where the discard pile lies: on the left of the fireworks, its top edge level with theirs (the owner, 2026-12-09) */
export const discardPlace = (columns: number = BASE_COLUMNS): Place => {
  const { width, height } = middleCard()
  return { x: fireworkX(0, columns) - width - MIDDLE.piles.before, z: MIDDLE.fireworks.top + height / 2 }
}

/** Where the draw pile lies: just on the left of the discard pile */
export const deckPlace = (columns: number = BASE_COLUMNS): Place => ({ x: discardPlace(columns).x - middleCard().width - MIDDLE.piles.gap, z: discardPlace(columns).z })

/** Where the pile of the tiles of the 5 Flamboyants lies, under the draw pile and the discard pile, past the count of the draw pile; the tiles turned lie beside it, on its right */
export const bonusPlace = (columns: number = BASE_COLUMNS): Place => ({ x: (deckPlace(columns).x + discardPlace(columns).x) / 2, z: MIDDLE.fireworks.top + middleCard().height * 1.5 + MIDDLE.piles.under })

/** The slots of the discard pile, `count` cards stacked on one another, the oldest at the bottom, each a hair askew, the last one discarded on top and face up */
export function discardPoses(count: number, columns: number = BASE_COLUMNS): Pose[] {
  const at = discardPlace(columns)
  return Array.from({ length: count }, (_, i) => onTable(at.x, at.z, { y: 0.03 + i * 0.012, scale: MIDDLE.cardScale, lean: `discard:${i}`, leanAmplitude: 0.05 }))
}

/** The box of the discard pile: what a press counts in to discard a card */
export function discardBox(columns: number = BASE_COLUMNS): TableBox {
  const { width, height } = middleCard()
  const at = discardPlace(columns)
  return boxOfRect({ x: at.x, z: at.z, width: width + 0.1, depth: height + 0.1 })
}

/** The width and the depth of the block of the tokens: two rows of four */
const tokensSize = () => {
  const L = MIDDLE.lower
  return { width: 4 * L.token + 3 * L.tokenGap, depth: 2 * L.token + L.tokenGap }
}

/** The width of the row under the fireworks: the tokens, the gap, the Error tiles */
const lowerWidth = () => tokensSize().width + MIDDLE.lower.mistakesGap + MIDDLE.lower.mistakesWidth

/** The depth of the row under the fireworks: its tallest block */
const lowerDepth = () => Math.max(tokensSize().depth, MIDDLE.lower.mistakesWidth / MISTAKES_ASPECT)

/** The z of the middle of the row under the fireworks */
const lowerZ = () => fireworksFoot() + MIDDLE.lower.gap + lowerDepth() / 2

/** Where slot `i` (0 to 7) of the blue tokens lies: two rows of four, read like a page, the row centred under the fireworks with the Error tiles */
export function tokenSlot(i: number): Place {
  const L = MIDDLE.lower
  const left = MIDDLE.x - lowerWidth() / 2
  const top = lowerZ() - tokensSize().depth / 2
  return { x: left + L.token / 2 + (i % 4) * (L.token + L.tokenGap), z: top + L.token / 2 + Math.floor(i / 4) * (L.token + L.tokenGap) }
}

/** Where blue token `i` (0 to 7) lies with `clues` of them left: on its slot, the first `clues` slots holding a token; a token given leaves its slot empty, the last one first */
export function tokenSpot(i: number, clues: number): Place & { there: boolean } {
  return { ...tokenSlot(i), there: i < clues }
}

/** Where the Error tiles lie, on the right of the tokens: their middle and their width; their depth follows the owner's picture */
export const mistakesPlace = (): Place & { width: number; depth: number } => {
  const width = MIDDLE.lower.mistakesWidth
  return { x: MIDDLE.x + lowerWidth() / 2 - width / 2, z: lowerZ(), width, depth: width / MISTAKES_ASPECT }
}

/** Where the cards are dealt from and drawn from: above the draw pile, face down */
export function dealtFrom(columns: number = BASE_COLUMNS): Pose {
  const deck = deckPlace(columns)
  return onTable(deck.x, deck.z, { y: 1.2, face: "down", scale: MIDDLE.cardScale })
}

/** The boxes of the middle of the table, in the world: the fireworks with their bursts, the discard pile, the Error tiles, the draw pile with its count under it, the tokens and the place of the 5 Flamboyants */
export function middleBoxes(columns: number = BASE_COLUMNS): TableBox[] {
  const { width, height } = middleCard()
  const deck = deckPlace(columns)
  const first = tokenSlot(0)
  const last = tokenSlot(7)
  const half = MIDDLE.lower.token / 2
  const bonus = bonusPlace(columns)
  return [
    fireworksBox(columns),
    discardBox(columns),
    boxOfRect(mistakesPlace()),
    boxOfRect({ x: deck.x, z: deck.z + 0.3, width, depth: height + 0.6 }),
    { minX: first.x - half, maxX: last.x + half, minZ: first.z - half - 0.1, maxZ: last.z + half },
    boxOfRect({ x: bonus.x, z: bonus.z, width, depth: height }),
  ]
}

/** The corners on the table of a box drawn in the frame of a seat, going round: what the camera has to bring into the window, and what the tests lay over one another */
export const quadOf = (box: TableBox, seat: Spot): Place[] => cornersOfBox(box, seat)

/** The corners of a box of the world (a seat's frame at the origin, unturned) */
const worldQuad = (box: TableBox): Place[] => cornersOfBox(box, { x: 0, z: 0, yaw: 0 })

/**
 * The mirror image of every corner of the shapes of the table, one point each: a point has no area, so the platform's boxes never count it as covered, and the table then reaches as far to the left as to the right, as seen from where the camera stands, so that
 * the camera stands across it whatever lies in either half (the piles and the tokens on one side, the fireworks and the Error tiles on the other).
 */
const mirrorPoints = (shapes: readonly (readonly Place[])[]): Place[][] => shapes.flatMap((quad) => quad.map(({ x, z }) => [{ x: -x, z }]))

/** What the camera centres the window on (`fitCamera`): the plate and the hand of every seat, the middle of the table, and the mirror image of the corners of all of it */
export function seenQuads(n: number, seated = true, columns: number = BASE_COLUMNS): Place[][] {
  const shapes = [...tableLines(n, seated).flatMap((line) => [line.plateQuad, quadOf(line.hand, line.seat)]), ...middleBoxes(columns).map(worldQuad)]
  return [...shapes, ...mirrorPoints(shapes)]
}

/** What the camera has to have in the window too, without it weighing on the centre: the areas that the viewer presses to choose a player, which reach a little past the plates and the cards, and must never lie under a box of the platform */
export const reachQuads = (n: number, seated = true): Place[][] => {
  // a hand held upright near the side of the window leans outward on the screen (the perspective of the camera), which the box of its foot does not hold: the camera keeps a share of a card's height more room on the outer side
  const outer = REACH_MARGIN + CARD.height * handScaleOf(chairsOf(n, seated)) * OUTWARD_LEAN
  return tableLines(n, seated).flatMap((line) => (line.viewer ? [] : [quadOf(padBox(line.press, [REACH_MARGIN, REACH_MARGIN, REACH_MARGIN, outer]), line.seat)]))
}

/** The share of the height of a card of another player's hand that the camera keeps on the outer side of their hand */
const OUTWARD_LEAN = 0.6

/** How far past the area of a seat the camera keeps the window, in world units: the viewer's finger has no aim to lose */
const REACH_MARGIN = 0.1

/**
 * Where the panel of a piece of information for the teammate of `line` stands: centred on their hand as the camera sees it, in front of it (the owner, 2026-12-09). Near an edge of the window the panel slides back inside it (`TableOverlay`)
 */
export function clueSpot(line: Line): { x: number; z: number; anchor: OverlayAnchor } {
  const { hand } = line
  const middle = pointInFrame(line.seat, { x: (hand.minX + hand.maxX) / 2, z: (hand.minZ + hand.maxZ) / 2 })
  return { x: middle.x, z: middle.z, anchor: "center" }
}
