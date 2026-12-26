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
  mirrorPoints,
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
 * The layout of the Rami table, the way every card game of the platform lays its own (Odin, Skull King, Pili Pili): one line per player along the axis of their seat, the plate on the middle's side of the hand,
 * the opponents' hands as small fans of backs that stand, the viewer's held on the screen; in the middle, the stock and the discard pile on the left and the melds of every player in rows on their right. The knobs of `LAYOUT_SETTINGS` are given for the fewest and the most players and go between the
 * two (`byPlayers`), and the camera is fitted to the window from the boxes listed at the end (`seenQuads`, `reachQuads`).
 */

/** A seat at the table: where the line of a player starts and the yaw that turns what lies in it to face the middle, as the player who sits there sees it: the viewer's seat is at yaw 0 */
export type SeatSpot = Required<Spot>

/** The width and height of a card of the game, in world units: the proportions of the deck's pictures (500 by 727) */
export const CARD = { width: 1, height: 1.454 }

/** The tilt of the camera from the vertical, in degrees (`CAMERA` of `camera.ts` stands at it): a hand that stands is seen `height × tan(tilt)` farther than it lies */
export const VIEW_TILT = 46

/** The most cards a hand is laid out for: 13 dealt, the card drawn, and a joker taken back */
export const HAND_MAX = 15

/** The fewest and the most players of the game (`minPlayers`, `maxPlayers` of the engine): what grows with the table goes between the two */
export const PLAYERS: [number, number] = [2, 6]

/**
 * The knobs of the layout, edited by the Layout folder of the debug panel (`scene.tsx` binds them with `useSettings`; the panel never runs in production). Each is given for the fewest and the most players: one
 * ring crowds the full table or leaves the small one empty.
 */
export const LAYOUT_SETTINGS = {
  /** The ellipse the lines of the opponents start on. How far the camera stands is not a knob: it is fitted to the window (`fitCamera`) */
  radiusXFew: 6.2,
  radiusXMany: 7.8,
  radiusZFew: 4.4,
  radiusZMany: 6,
  /** How far toward the viewer the foot of their own line lies: further at a full table, whose side seats come down toward the viewer */
  viewerZFew: 2.6,
  viewerZMany: 6,
  /** The size of the cards that lie on the table, a share of a card of the game: the opponents' hands are 0.8 of it (`HELD_CARD_RATIO` of the kit) */
  cardScaleFew: 0.95,
  cardScaleMany: 0.78,
  /** The size of the plates: a small table is seen from nearer, so a plate of one size would look bigger there */
  plateScaleFew: 0.72,
  plateScaleMany: 0.95,
}

export const LAYOUT_FIELDS: Record<keyof typeof LAYOUT_SETTINGS, Field> = {
  radiusXFew: ["ring radius x · fewest players", 3, 12, 0.1],
  radiusXMany: ["ring radius x · most players", 3, 14, 0.1],
  radiusZFew: ["ring radius z · fewest players", 2, 10, 0.1],
  radiusZMany: ["ring radius z · most players", 2, 10, 0.1],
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
  const R = LAYOUT_SETTINGS
  const viewer = ids.indexOf(meId ?? "")
  const ring = ringOf(ids.length, {
    radiusX: [R.radiusXFew, R.radiusXMany],
    radiusZ: [R.radiusZFew, R.radiusZMany],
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
  /** What chooses the player when a card targets them: the hand and the plate together */
  press: TableBox
}

/** The line of the player in `seat` at a table of `chairs` chairs: the plate stands on the middle's side of the hand */
export function lineOf(seat: SeatSpot, viewer: boolean, chairs: number): Line {
  const hand = viewer ? VIEWER_HAND : onAxis(joinBoxes(Array.from({ length: HAND_MAX }, (_, i) => frameBoxOfPoses(heldLayout(i + 1, seat, chairs), CARD, seat, { tilt: VIEW_TILT })))!)
  const settings = plateSettingsOf(chairs)
  const plate = plateAbove(hand, settings)
  const plateBox = plateBoxOf(plate, settings)
  return { seat, viewer, hand, plate, plateBox, press: joinBoxes([viewer ? { ...plateBox } : hand, plateBox])! }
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
 * The middle of the table: the stock and the discard pile one above the other on the left, the melds on their right in rows that fill from the far side, as many to a row as fit. It lies well above the bottom band
 * of the window that the cookie banner covers. The table writes no sentence: what to do is said by the light of what can be pressed.
 */
export const MIDDLE = {
  /** x of the two piles, and z of each */
  pilesX: -3.55,
  stockZ: -0.85,
  discardZ: 0.85,
  /** The area of the melds */
  meldMinX: -2.65,
  meldMaxX: 4.2,
  meldMinZ: -2.6,
  meldMaxZ: 1.6,
  /** The size of a card of a meld, a share of a card that lies on the table, at most: smaller when the melds need the room */
  meldScale: 1,
  /** The step from one card of a meld to the next, a share of its width: the corner of each card stays in sight */
  overlap: 0.3,
  /** The gaps between two melds of a row and between two rows, in world units */
  gapX: 0.28,
  gapZ: 0.16,
  /** How many cards of each pile are drawn, whatever the number it holds */
  shown: 4,
  /** The hourglass of a turn with a clock: above the stock, on the far side, its height as a share of a card's height */
  timer: 0.55,
  timerZ: -2.4,
}

/** The height from one card of a pile to the next: a card's thickness and a little air, as the kit's piles step */
const PILE_STEP = 0.02

/** The size of a card that lies on a table of `chairs` chairs */
export const tableCard = (chairs: number) => ({ width: CARD.width * cardScaleOf(chairs), height: CARD.height * cardScaleOf(chairs) })

/** Where card `k` (from the bottom) of the stock lies: face down, a hair higher each */
export function stockPose(k: number, chairs: number): Pose {
  return onTable(MIDDLE.pilesX, MIDDLE.stockZ, { y: 0.02 + k * PILE_STEP, face: "down", lean: `stock:${k}`, scale: cardScaleOf(chairs) })
}

/** Where card `k` (from the bottom) of the discard pile lies: the top card face up and a hair turned, the ones under it squared below it (only the top card is known) */
export function discardPose(k: number, chairs: number, top: boolean): Pose {
  return onTable(MIDDLE.pilesX, MIDDLE.discardZ, { y: 0.02 + k * PILE_STEP, face: top ? "up" : "down", ...(top ? { lean: `discard:${k}` } : {}), scale: cardScaleOf(chairs) })
}

/** The box of a pile, with a little room round it: what a press on it takes */
export function pileBox(z: number, chairs: number): TableBox {
  const card = tableCard(chairs)
  return { minX: MIDDLE.pilesX - card.width / 2 - 0.15, maxX: MIDDLE.pilesX + card.width / 2 + 0.15, minZ: z - card.height / 2 - 0.15, maxZ: z + card.height / 2 + 0.15 }
}

/** The box of the area of the melds: where the cards picked are laid as new melds */
export const meldArea = (): TableBox => ({ minX: MIDDLE.meldMinX, maxX: MIDDLE.meldMaxX, minZ: MIDDLE.meldMinZ, maxZ: MIDDLE.meldMaxZ })

/** The melds laid out: the pose of each card of each meld, and the box of each meld */
export type MeldLayout = { poses: Pose[][]; boxes: TableBox[]; scale: number }

/**
 * Where the melds lie, from the number of cards of each: rows from the far side of the area, left to right, a meld that does not fit going to the next row; when the rows would run past the area, every card is
 * made smaller until they fit
 */
export function meldLayout(sizes: readonly number[], chairs: number): MeldLayout {
  const M = MIDDLE
  const width = M.meldMaxX - M.meldMinX
  for (let scale = cardScaleOf(chairs) * M.meldScale; ; scale *= 0.92) {
    const w = CARD.width * scale
    const h = CARD.height * scale
    const step = w * M.overlap
    const poses: Pose[][] = []
    const boxes: TableBox[] = []
    let x = M.meldMinX
    let z = M.meldMinZ
    for (const n of sizes) {
      const span = w + step * (n - 1)
      if (x > M.meldMinX && x + span > M.meldMinX + width) {
        x = M.meldMinX
        z += h + M.gapZ
      }
      poses.push(Array.from({ length: n }, (_, k) => onTable(x + w / 2 + k * step, z + h / 2, { y: 0.02 + k * PILE_STEP * scale, scale })))
      boxes.push({ minX: x, maxX: x + span, minZ: z, maxZ: z + h })
      x += span + M.gapX
    }
    if (z + h <= M.meldMaxZ || scale < 0.15) return { poses, boxes, scale }
  }
}

/** Where the hourglass of a turn with a clock stands, and how tall it is: above the stock */
export function timerSpot(chairs: number): { x: number; z: number; size: number } {
  const card = tableCard(chairs)
  return { x: MIDDLE.pilesX, z: MIDDLE.timerZ, size: card.height * MIDDLE.timer }
}

/** Where the cards are dealt from: above the stock, face down */
export function dealtFrom(chairs = FULL_TABLE): Pose {
  return onTable(MIDDLE.pilesX, MIDDLE.stockZ, { y: 1.6, face: "down", scale: cardScaleOf(chairs) })
}

/** The boxes of the middle of the table, in the world: the two piles and the area of the melds */
export function middleBoxes(chairs: number): TableBox[] {
  return [pileBox(MIDDLE.stockZ, chairs), pileBox(MIDDLE.discardZ, chairs), meldArea()]
}

/** What the camera centres the window on (`fitCamera`): the plate and the hand of every seat, the middle of the table, and the mirror image of all of it */
export function seenQuads(n: number, seated = true): Place[][] {
  const chairs = chairsOf(n, seated)
  const shapes = [...tableLines(n, seated).flatMap((line) => [line.plateBox, line.hand].map((box) => cornersOfBox(box, line.seat))), ...middleBoxes(chairs).map(worldQuad)]
  return [...shapes, ...mirrorPoints(shapes)]
}

/** How much higher up the window than its flat model the camera sees the top of a hand that stands, in world units */
const HAND_RISE = 1.1

/** What the camera has to have in the window too, without it weighing on the centre: the opponents' hands where the camera sees them */
export const reachQuads = (n: number, seated = true): Place[][] => tableLines(n, seated).flatMap((line) => (line.viewer ? [] : [cornersOfBox(line.hand, line.seat).map(({ x, z }) => ({ x, z: z - HAND_RISE }))]))
