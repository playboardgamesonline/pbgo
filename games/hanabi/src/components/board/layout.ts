import { boxOfRect, byPlayers, cornersOfBox, type Field, frameBoxOfPoses, joinBoxes, onAxis, onTable, padBox, type Plate, plateAbove, plateBoxOf, type Pose, row, SCREEN_HAND_SETTINGS, seats as ringOf, shifted, type Spot, type TableBox } from "@pbgo/table"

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
 * and their hand, a row of faces turned to be read from the middle. The ring is where each line starts, its outer end. The middle of the table is the draw pile, the blue tokens and the Error tiles on the left, the game mat with the five fireworks in the
 * middle, and the discard pile on the right, in a column for each colour.
 */
export const LAYOUT_SETTINGS = {
  /** The ellipse the lines of the other players start on, for a table of two and for a table of five (in between, in steps). How far the camera stands is not a knob: it is fitted to the window (`fitCamera`) */
  radiusX2: 6.2,
  radiusX5: 6,
  radiusZ2: 5.1,
  radiusZ5: 5.3,
  /** Where the player after the viewer sits, in degrees clockwise from the viewer's seat as the camera sees the table (0: in front, 90: the viewer's left, 180: straight across), for a table of three to five players (two sit across). It is also how far from the viewer the first and the last of the others keep */
  first3: 156,
  first4: 88,
  first5: 82,
  /** How far toward the viewer the foot of their own line lies (their hand is held on the screen, so it is where the hand would be) */
  viewerZ: 3.5,
  /** The size of the cards of the hands of the others, a share of the card of the kit, for a table of two and for a table of five: the bigger, the better they read */
  handScale2: 0.8,
  handScale5: 0.64,
  /** The gap between two cards of a hand, as a share of a card's width: the faces must be read, so they never overlap */
  handGap: 0.1,
  /** How far a card shifted out of line by its holder stands out of the row, toward its holder, as a share of a card's height */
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
  shiftOut: ["shifted card out of line", 0, 0.5, 0.01],
  hotspotPadding: ["press room round a player", 0, 1, 0.01],
}

/**
 * The middle of the table, in world units: the game mat in the middle, its picture portrait as the owner's file (479 by 677), with the five fireworks across it; the draw pile, the eight blue tokens and the Error tiles in a column on its left; the discard pile
 * on its right, a column for each colour. Every card of the middle is the size of the cards of the fireworks.
 */
export const MIDDLE = {
  /** The game mat: its width (its depth follows the owner's picture, 479 by 677) and the z of its middle */
  mat: { width: 2.7, z: -0.1 },
  /** The size of the cards of the middle (fireworks, discard pile, draw pile), a share of the card of the kit */
  cardScale: 0.5,
  /** The fireworks: the distance between two columns, as a share of a card's width; how far each card of a firework lies below the one before it, as a share of its height (a hint of the cards under it), and the z of the top edge of the first card */
  fireworks: { pitch: 1.3, step: 0.05, top: -0.4 },
  /** A firework's burst, laid above its column when the firework is complete: its width, and how far above the top edge of the column it lies */
  burst: { width: 0.9, above: 0.62 },
  /** The discard pile, on the right of the mat: how far its first column lies from the mat, the distance between two columns (a share of a card's width), the z of its top edge, how far each card of a column lies below the one before it (a share of its height: the value of every card stays in sight) at most and at least, and how far down its tallest column may reach */
  discard: { gap: 0.4, pitch: 1.22, top: -1.75, stepMax: 0.23, stepMin: 0.1, bottom: 1.75 },
  /** The column on the left of the mat: how far it lies from the mat; the draw pile at its top (z of its middle); the blue tokens under it, two rows of four (their diameter, the distance between two of them, the z of the first row); the Error tiles under them (their width, the z of their middle) */
  left: { gap: 0.45, deckZ: -1.05, token: 0.34, tokenPitch: 0.4, tokensZ: 0.35, mistakesWidth: 1.6, mistakesZ: 1.45 },
}

/** The owner's pictures, width over height: the game mat (479.055 by 677.48) and one state of the three Error tiles (a quarter of 600 by 1248) */
export const MAT_ASPECT = 479.055 / 677.48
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

/**
 * The slots of a hand of `n` cards held by another player, in the frame of their seat: a row of faces lying on the table, turned to be read from the middle of the table (their tops toward their holder, the faces upright for the viewer across), the first card
 * of the row on the left as it is read from there, so that every hand reads from its left end, where a drawn card goes, as every player sees it (the reading validated for the order of a hand). A card its holder shifted out of line (`shifted[i]`) stands out
 * of the row toward its holder.
 */
export function handPoses(n: number, chairs: number, shifted: readonly boolean[] = []): Pose[] {
  const R = LAYOUT_SETTINGS
  const scale = handScaleOf(chairs)
  const gap = CARD.width * scale * (1 + R.handGap)
  // `row` lays its first card at -x, where the holder's left is: read from the middle, the reader's left is the holder's right, so the row is taken from its other end
  const slots = row(n, { gap, scale, turn: Math.PI, rise: 0.004 }).reverse()
  return slots.map((slot, i) => (shifted[i] ? shiftedOut(slot, scale) : slot))
}

/** A slot moved out of the row toward its holder (+z of the frame of the seat): a card shifted out of line */
const shiftedOut = (slot: Pose, scale: number) => shifted(slot, { z: CARD.height * scale * LAYOUT_SETTINGS.shiftOut })

/** Where a card that comes in to the left end of a hand of another player lies, for the cards that are drawn: the slot of the first card of a hand of `n` */
export const handFirstSlot = (n: number, chairs: number): Pose => handPoses(Math.max(1, n), chairs)[0]!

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
  const biggest = handPoses(HAND_MAX, chairs, Array.from({ length: HAND_MAX }, () => true))
  const lying = handPoses(HAND_MAX, chairs)
  const hand = viewer ? VIEWER_HAND : onAxis(joinBoxes([frameBoxOfPoses(biggest, CARD, seat), frameBoxOfPoses(lying, CARD, seat)])!)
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

/** The game mat: its middle, its width and its depth */
export function matPlace(): { x: number; z: number; width: number; depth: number } {
  const { width, z } = MIDDLE.mat
  return { x: 0, z, width, depth: width / MAT_ASPECT }
}

/** The x of the middle of the column of firework `column` (0 to 4, in the order of the colours) */
export const fireworkX = (column: number) => (column - 2) * middleCard().width * MIDDLE.fireworks.pitch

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
  const { width, height } = middleCard()
  const F = MIDDLE.fireworks
  return { minX: fireworkX(0) - width / 2, maxX: fireworkX(4) + width / 2, minZ: F.top - MIDDLE.burst.above - MIDDLE.burst.width / 2, maxZ: F.top + height * (1 + 4 * F.step) }
}

/** The x of the middle of column `column` of the discard pile (0 to 4, in the order of the colours) */
export function discardX(column: number): number {
  const { width } = middleCard()
  const D = MIDDLE.discard
  const mat = matPlace()
  return mat.x + mat.width / 2 + D.gap + width / 2 + column * width * D.pitch
}

/** How far each card of a column of the discard pile lies below the one before it, as a share of a card's height, for columns of `counts` cards: as far as `stepMax` while the tallest column fits, closer when it does not, never closer than `stepMin` */
export function discardStep(counts: readonly number[]): number {
  const { height } = middleCard()
  const D = MIDDLE.discard
  const tallest = Math.max(1, ...counts)
  if (tallest <= 1) return D.stepMax
  const room = (D.bottom - D.top - height) / height / (tallest - 1)
  return Math.max(D.stepMin, Math.min(D.stepMax, room))
}

/** The slots of the discard pile, column by column in the order of the colours, the cards of a column one after the other, lowest value first: `counts` is how many cards each column holds. Each card lies a little lower than the one before it and over it, so that the value printed at the top of each stays in sight */
export function discardPoses(counts: readonly number[]): Pose[] {
  const { height } = middleCard()
  const step = discardStep(counts)
  const poses: Pose[] = []
  counts.forEach((count, column) => {
    for (let i = 0; i < count; i++) poses.push(onTable(discardX(column), MIDDLE.discard.top + height / 2 + i * step * height, { y: 0.03 + poses.length * 0.012, scale: MIDDLE.cardScale }))
  })
  return poses
}

/** The box of the discard pile at its fullest: what a press counts in to discard a card */
export function discardBox(): TableBox {
  const { width } = middleCard()
  return { minX: discardX(0) - width / 2, maxX: discardX(4) + width / 2, minZ: MIDDLE.discard.top, maxZ: MIDDLE.discard.bottom }
}

/** The x of the column on the left of the mat: the draw pile, the blue tokens and the Error tiles */
function leftX(): number {
  const mat = matPlace()
  return mat.x - mat.width / 2 - MIDDLE.left.gap - MIDDLE.left.mistakesWidth / 2
}

/** Where the draw pile lies */
export const deckPlace = (): Place => ({ x: leftX(), z: MIDDLE.left.deckZ })

/** Where the eight blue tokens lie: two rows of four, the first token at the top left; a token that is out of the lid lies turned over in its place */
export function tokenPlaces(count = 8): Place[] {
  const L = MIDDLE.left
  return Array.from({ length: count }, (_, i) => ({ x: leftX() + ((i % 4) - 1.5) * L.tokenPitch, z: L.tokensZ + Math.floor(i / 4) * L.tokenPitch }))
}

/** Where the Error tiles lie: their middle and their width; their depth follows the owner's picture */
export const mistakesPlace = (): Place & { width: number; depth: number } => ({ x: leftX(), z: MIDDLE.left.mistakesZ, width: MIDDLE.left.mistakesWidth, depth: MIDDLE.left.mistakesWidth / MISTAKES_ASPECT })

/** Where the cards are dealt from and drawn from: above the draw pile, face down */
export function dealtFrom(): Pose {
  const deck = deckPlace()
  return onTable(deck.x, deck.z, { y: 1.2, face: "down", scale: MIDDLE.cardScale })
}

/** The boxes of the middle of the table, in the world: the mat, the draw pile with its count under it, the tokens, the Error tiles and the discard pile at its fullest */
export function middleBoxes(): TableBox[] {
  const { width, height } = middleCard()
  const deck = deckPlace()
  const tokens = tokenPlaces()
  const L = MIDDLE.left
  const mistakes = mistakesPlace()
  return [
    boxOfRect(matPlace()),
    boxOfRect({ x: deck.x, z: deck.z + 0.3, width, depth: height + 0.6 }),
    { minX: tokens[0]!.x - L.token / 2, maxX: tokens[3]!.x + L.token / 2, minZ: tokens[0]!.z - L.token / 2, maxZ: tokens[7]!.z + L.token / 2 },
    boxOfRect(mistakes),
    discardBox(),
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
