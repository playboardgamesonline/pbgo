import { boxOfRect, byPlayers, centreOf, cornersOfBox, type Field, frameBoxOfPoses, joinBoxes, onAxis, onTable, padBox, type Plate, plateAbove, plateBoxOf, type Pose, SCREEN_HAND_SETTINGS, seats as ringOf, type Spot, type TableBox } from "@pbgo/table"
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
 * and their hand, held up with its faces turned to the viewer. The ring is where each line starts, its outer end. The middle of the table is the five fireworks at the top with the discard pile under them, and on their left the Error tiles, the draw pile
 * and the blue tokens.
 */
export const LAYOUT_SETTINGS = {
  /** The ellipse the lines of the other players start on, for a table of two and for a table of five (in between, in steps). How far the camera stands is not a knob: it is fitted to the window (`fitCamera`) */
  radiusX2: 6.8,
  radiusX5: 6.8,
  radiusZ2: 6.6,
  radiusZ5: 6.6,
  /** Where the player after the viewer sits, in degrees clockwise from the viewer's seat as the camera sees the table (0: in front, 90: the viewer's left, 180: straight across), for a table of three to five players (two sit across). It is also how far from the viewer the first and the last of the others keep */
  first3: 130,
  first4: 88,
  first5: 82,
  /** How far toward the viewer the foot of their own line lies (their hand is held on the screen, so it is where the hand would be) */
  viewerZ: 3.5,
  /** The size of the cards of the hands of the others, a share of the card of the kit, for a table of two and for a table of five: the bigger, the better they read */
  handScale2: 0.72,
  handScale5: 0.6,
  /** The gap between two cards of a hand, as a share of a card's width: the faces must be read, so they never overlap */
  handGap: 0.1,
  /** How far back from upright the cards of a hand lean, in degrees (0 stands straight up, 90 lies flat): a hand is held up, its faces turned to the viewer */
  handLean: 22,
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
 * The middle of the table, in world units, with no mat: the five fireworks at the top, a column for each colour; on their left, the Error tiles, and under them, in one row, the two stacks of blue tokens (the ones in the lid and the ones taken out), the draw
 * pile and, on its right, the discard pile, the cards stacked on one another. Every card of the middle is the size of the cards of the fireworks.
 */
export const MIDDLE = {
  /** How far to the right the whole middle is moved, so that the fireworks and the group on their left are centred together on the table */
  x: 1.25,
  /** The size of the cards of the middle (fireworks, discard pile, draw pile), a share of the card of the kit */
  cardScale: 0.6,
  /** The fireworks: the distance between two columns, as a share of a card's width; how far each card of a firework lies below the one before it, as a share of its height (a hint of the cards under it), and the z of the top edge of the first card */
  fireworks: { pitch: 1.3, step: 0.05, top: -1.6 },
  /** A firework's burst, laid above its column when the firework is complete: its width, and how far above the top edge of the column it lies */
  burst: { width: 0.75, above: 0.5 },
  /** The group on the left of the fireworks: how far it lies from them; the Error tiles at its top (their width, the z of their middle); under them the row of the two stacks of blue tokens (their diameter), the draw pile and the discard pile (the z of its middle), and the gap between two things of the row */
  left: { gap: 0.45, mistakesWidth: 1.9, mistakesZ: -1.5, rowZ: 0.05, token: 0.46, gap2: 0.22 },
}

/** The owner's picture of one state of the three Error tiles, width over height (a quarter of 600 by 1248) */
export const MISTAKES_ASPECT = 600 / 312

/** The seat of each player around the table: the viewer in front, the others on the ring in turn order, the turn passing to the viewer's left. A spectator (`meId` null) sits at the places of a table with one more player. The ring is `seats` of the kit */
export function seats(ids: readonly string[], meId: string | null): Map<string, SeatSpot> {
  const R = LAYOUT_SETTINGS
  const viewer = ids.indexOf(meId ?? "")
  const ring = ringOf(ids.length, { radiusX: [R.radiusX2, R.radiusX5], radiusZ: [R.radiusZ2, R.radiusZ5], players: PLAYERS, first: { 2: 180, 3: R.first3, 4: R.first4, 5: R.first5 }, viewerZ: R.viewerZ, me: viewer < 0 ? null : viewer })
  return new Map(ids.map((id, i): [string, SeatSpot] => [id, ring[i]!]))
}

/** The scale of the cards of the hands of the others at a table of `chairs` chairs */
export const handScaleOf = (chairs: number) => between(chairs, LAYOUT_SETTINGS.handScale2, LAYOUT_SETTINGS.handScale5)

/** The share of a card's height kept above it for its notes (what the table was told about it), which stand over its top edge in its own plane (`NOTES_GAP` between them) */
export const NOTES_ROOM = 0.28
export const NOTES_GAP = 0.04

/** A card of the kit with the room of its notes above it and as much below, so that its box holds them whichever way it is read */
const WITH_NOTES = { width: CARD.width, height: CARD.height * (1 + 2 * NOTES_ROOM) }

const Y = new Vector3(0, 1, 0)

/** A hand of `n` cards held up at a seat turned by `yaw`, as the world sees it from the seat's spot: a row along the world's x, each card standing, leaning back by `handLean`, its face to the viewer; then turned into the frame of the seat */
function heldRow(n: number, chairs: number, yaw: number, shifted: readonly boolean[]): Pose[] {
  const R = LAYOUT_SETTINGS
  const scale = handScaleOf(chairs)
  const height = CARD.height * scale
  const gap = CARD.width * scale * (1 + R.handGap)
  const lean = (R.handLean * Math.PI) / 180
  const unturn = new Quaternion().setFromAxisAngle(Y, -yaw)
  const standing = new Quaternion().setFromEuler(new Euler(-lean, 0, 0))
  return Array.from({ length: n }, (_, i) => {
    const up = shifted[i] ? height * R.shiftOut : 0
    // the card's middle, half its height up its lean from its foot on the table
    const world = new Vector3((i - (n - 1) / 2) * gap, (height / 2) * Math.cos(lean) + up + 0.01, -(height / 2) * Math.sin(lean))
    return { position: world.applyQuaternion(unturn), quaternion: unturn.clone().multiply(standing), scale }
  })
}

/** Where a hand's row is moved in the frame of its seat so that the hand, as the camera sees it with its notes, is centred on the seat's spot: the same for every size of hand, from the fullest */
function heldOffset(chairs: number, yaw: number): { x: number; z: number } {
  const box = frameBoxOfPoses(heldRow(HAND_MAX, chairs, yaw, Array.from({ length: HAND_MAX }, () => true)), WITH_NOTES, { x: 0, z: 0, yaw }, { tilt: VIEW_TILT })!
  return centreOf(box)
}

/**
 * The slots of a hand of `n` cards held by another player, in the frame of their seat (`seat`): the cards stand up, leaning back a little, their faces turned to the viewer whichever way the seat is turned, in a row that runs across the screen, the first card of
 * the row on the left, so that every hand reads from its left end, where a drawn card goes, as every player sees it. A card its holder shifted out of line stands above the others.
 */
export function handPoses(n: number, chairs: number, shifted: readonly boolean[] = [], seat: Spot = { x: 0, z: 0, yaw: 0 }): Pose[] {
  const yaw = seat.yaw ?? 0
  const offset = heldOffset(chairs, yaw)
  return heldRow(n, chairs, yaw, shifted).map((pose) => ({ ...pose, position: pose.position.clone().sub(new Vector3(offset.x, 0, offset.z)) }))
}

/** Where a card that comes in to the left end of a hand of another player lies, for the cards that are drawn: the slot of the first card of a hand of `n` */
export const handFirstSlot = (n: number, chairs: number, seat?: Spot): Pose => handPoses(Math.max(1, n), chairs, [], seat)[0]!

/**
 * The viewer's hand, held at the bottom left of the screen as Courtisans holds its own (`ScreenHand`): the kit's numbers, but for its height, since the notes of a card are what the viewer reads of it and they lie on the upper part of the back, and the room it may take, which stops
 * short of the viewer's name in front of the middle of the table
 */
export const HAND_SETTINGS = { ...SCREEN_HAND_SETTINGS, size: 0.6, y: 0.34, step: 1.12, room: 0.3 }

/** How far a card of the viewer's hand that is shifted out of line stands above the others, as a share of a card's height on the screen */
export const SCREEN_SHIFT = 0.12

/** What the viewer's hand takes of the line of their seat: nothing, since it is held on the screen and not on the table, so its place on the line is the foot of it, where the seat is, and their name stands where the others' do */
const VIEWER_HAND: TableBox = { minX: -1, maxX: 1, minZ: 0, maxZ: 0 }

/** Everything of one player on the table, in the frame of their seat (x to the right of the player who sits there, the least z toward the middle of the table): the boxes of their hand, their plate and the area a press counts in */
export type Line = {
  seat: SeatSpot
  viewer: boolean
  /** The hand at its biggest (five cards, every one shifted), so that nothing moves as cards are played, drawn and shifted. The viewer's takes no room: it is held on the screen */
  hand: TableBox
  /** Where the plate stands, from `plateAbove` of the kit, and what it covers */
  plate: Plate
  plateBox: TableBox
  /** The area a press counts in, to choose the player for a piece of information: their cards and their plate, with `hotspotPadding` all round */
  press: TableBox
}

/** The line of the player in `seat` at a table of `chairs` chairs, whether they are the viewer or not */
export function lineOf(seat: SeatSpot, viewer: boolean, chairs: number): Line {
  const R = LAYOUT_SETTINGS
  // the hand as the camera sees it, its notes above it: a card standing up shows farther up the screen than its foot, so its box is what it covers seen from the camera (`tilt`)
  const biggest = handPoses(HAND_MAX, chairs, Array.from({ length: HAND_MAX }, () => true), seat)
  const level = handPoses(HAND_MAX, chairs, [], seat)
  const hand = viewer ? VIEWER_HAND : onAxis(joinBoxes([frameBoxOfPoses(biggest, WITH_NOTES, seat, { tilt: VIEW_TILT }), frameBoxOfPoses(level, WITH_NOTES, seat, { tilt: VIEW_TILT })])!)
  const plate = plateAbove(hand)
  const plateBox = plateBoxOf(plate)
  const press = padBox(joinBoxes([hand, plateBox])!, [R.hotspotPadding, R.hotspotPadding, R.hotspotPadding, R.hotspotPadding])
  return { seat, viewer, hand, plate, plateBox, press }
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

/** The x of the middle of the column of firework `column` (0 to 4, in the order of the colours) */
export const fireworkX = (column: number) => MIDDLE.x + (column - 2) * middleCard().width * MIDDLE.fireworks.pitch

/** The z of the foot of the fireworks at their fullest: five cards, each a hair lower than the one before */
const fireworksFoot = () => MIDDLE.fireworks.top + middleCard().height * (1 + 4 * MIDDLE.fireworks.step)

/** The slots of a firework of `count` cards, in the column of its colour: the 1 at the top, each card a hair lower and higher than the one before, so that the pile reads as cards laid on one another */
export function fireworkPoses(column: number, count: number): Pose[] {
  const { height } = middleCard()
  const F = MIDDLE.fireworks
  return Array.from({ length: count }, (_, i) => onTable(fireworkX(column), F.top + height / 2 + i * F.step * height, { y: 0.03 + i * 0.012, scale: MIDDLE.cardScale, lean: `firework:${column}:${i}`, leanAmplitude: 0.02 }))
}

/** Where the burst of a complete firework lies: above its column */
export const burstPlace = (column: number): Place & { width: number } => ({ x: fireworkX(column), z: MIDDLE.fireworks.top - MIDDLE.burst.above, width: MIDDLE.burst.width })

/** The box of the five fireworks at their fullest, with the bursts above them: what a press counts in to play a card */
export function fireworksBox(): TableBox {
  const { width } = middleCard()
  const F = MIDDLE.fireworks
  return { minX: fireworkX(0) - width / 2, maxX: fireworkX(4) + width / 2, minZ: F.top - MIDDLE.burst.above - MIDDLE.burst.width / 2, maxZ: fireworksFoot() }
}

/** The x of the things of the row under the Error tiles, from the left: the two stacks of blue tokens, the draw pile and the discard pile; and the right edge of the group, which stands `MIDDLE.left.gap` left of the fireworks */
function leftRow(): { lid: number; out: number; deck: number; discard: number; minX: number; maxX: number } {
  const L = MIDDLE.left
  const card = middleCard().width
  const maxX = fireworkX(0) - card / 2 - L.gap
  const discard = maxX - card / 2
  const deck = discard - card - L.gap2
  const out = deck - card / 2 - L.gap2 - L.token / 2
  const lid = out - L.token - L.gap2
  return { lid, out, deck, discard, minX: lid - L.token / 2, maxX }
}

/** Where the discard pile lies: on the right of the draw pile */
export const discardPlace = (): Place => ({ x: leftRow().discard, z: MIDDLE.left.rowZ })

/** The slots of the discard pile, `count` cards stacked on one another, the oldest at the bottom, each a hair askew, the last one discarded on top and face up */
export function discardPoses(count: number): Pose[] {
  const at = discardPlace()
  return Array.from({ length: count }, (_, i) => onTable(at.x, at.z, { y: 0.03 + i * 0.012, scale: MIDDLE.cardScale, lean: `discard:${i}`, leanAmplitude: 0.05 }))
}

/** The box of the discard pile: what a press counts in to discard a card */
export function discardBox(): TableBox {
  const { width, height } = middleCard()
  const at = discardPlace()
  return boxOfRect({ x: at.x, z: at.z, width: width + 0.1, depth: height + 0.1 })
}

/** Where the draw pile lies: under the Error tiles, between the tokens and the discard pile */
export const deckPlace = (): Place => ({ x: leftRow().deck, z: MIDDLE.left.rowZ })

/** Where the two stacks of blue tokens stand, on the left of the draw pile: the ones in the lid, then the ones taken out of it */
export function tokenStacks(): { lid: Place; out: Place } {
  const row = leftRow()
  return { lid: { x: row.lid, z: MIDDLE.left.rowZ }, out: { x: row.out, z: MIDDLE.left.rowZ } }
}

/** Where blue token `i` (0 to 7) stands with `clues` of them in the lid, and how high: the first `clues` in the lid's stack, from the bottom up; the others in the stack of the ones taken out, the last one taken out on its top, so that a token goes from the top of one stack to the top of the other */
export function tokenSpot(i: number, clues: number, thickness: number): Place & { y: number; inLid: boolean } {
  const { lid, out } = tokenStacks()
  if (i < clues) return { ...lid, y: i * thickness, inLid: true }
  return { ...out, y: (7 - i) * thickness, inLid: false }
}

/** Where the Error tiles lie, above the tokens and the draw pile: their middle and their width; their depth follows the owner's picture */
export const mistakesPlace = (): Place & { width: number; depth: number } => {
  const row = leftRow()
  const width = MIDDLE.left.mistakesWidth
  const right = row.deck + middleCard().width / 2
  return { x: (row.minX + right) / 2, z: MIDDLE.left.mistakesZ, width, depth: width / MISTAKES_ASPECT }
}

/** Where the cards are dealt from and drawn from: above the draw pile, face down */
export function dealtFrom(): Pose {
  const deck = deckPlace()
  return onTable(deck.x, deck.z, { y: 1.2, face: "down", scale: MIDDLE.cardScale })
}

/** The boxes of the middle of the table, in the world: the fireworks with their bursts, the discard pile, the Error tiles, the draw pile with its count under it and the two stacks of tokens */
export function middleBoxes(): TableBox[] {
  const { width, height } = middleCard()
  const deck = deckPlace()
  const { lid, out } = tokenStacks()
  const half = MIDDLE.left.token / 2
  return [
    fireworksBox(),
    discardBox(),
    boxOfRect(mistakesPlace()),
    boxOfRect({ x: deck.x, z: deck.z + 0.3, width, depth: height + 0.6 }),
    // a stack of eight tokens stands up from the table: its top shows a little farther up the screen
    { minX: lid.x - half, maxX: out.x + half, minZ: lid.z - half - 0.4, maxZ: lid.z + half },
  ]
}

/** The corners on the table of a box drawn in the frame of a seat, going round: what the camera has to bring into the window, and what the tests lay over one another */
export const quadOf = (box: TableBox, seat: Spot): Place[] => cornersOfBox(box, seat)

/** The corners of a box of the world (a seat's frame at the origin, unturned) */
const worldQuad = (box: TableBox): Place[] => cornersOfBox(box, { x: 0, z: 0, yaw: 0 })

/**
 * The mirror image of every corner of the shapes of the table, one point each: a point has no area, so the platform's boxes never count it as covered, and the table then reaches as far to the left as to the right, as seen from where the camera stands, so that
 * the camera stands across it whatever lies in either half (the column of the tokens on one side, the discard pile on the other).
 */
const mirrorPoints = (shapes: readonly (readonly Place[])[]): Place[][] => shapes.flatMap((quad) => quad.map(({ x, z }) => [{ x: -x, z }]))

/** What the camera centres the window on (`fitCamera`): the plate and the hand of every seat, the middle of the table, and the mirror image of the corners of all of it */
export function seenQuads(n: number, seated = true): Place[][] {
  const shapes = [...tableLines(n, seated).flatMap((line) => [line.plateBox, ...(line.viewer ? [] : [line.hand])].map((box) => quadOf(box, line.seat))), ...middleBoxes().map(worldQuad)]
  return [...shapes, ...mirrorPoints(shapes)]
}

/** What the camera has to have in the window too, without it weighing on the centre: the areas that the viewer presses to choose a player, which reach a little past the plates and the cards, and must never lie under a box of the platform */
export const reachQuads = (n: number, seated = true): Place[][] => tableLines(n, seated).flatMap((line) => (line.viewer ? [] : [quadOf(padBox(line.press, [REACH_MARGIN, REACH_MARGIN, REACH_MARGIN, REACH_MARGIN]), line.seat)]))

/** How far past the area of a seat the camera keeps the window, in world units: the viewer's finger has no aim to lose */
const REACH_MARGIN = 0.1
