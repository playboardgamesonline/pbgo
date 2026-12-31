import {
  boxAbove,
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
  row,
  type Spot,
  type TableBox,
  worldQuad,
} from "@pbgo/table"
import { TRACK_ASPECT } from "./track-spaces"

/**
 * The layout of the table of Schadenfreude. One line per player along the axis of their seat: from the middle, the plate, the cards they collected this round (face up, in a row, the lowest on the left) and their hand;
 * the opponents' hands are small fans of backs that stand, the viewer's is held on the screen. The middle reads from left to right: the score track, upright, the pile of the cards that nobody keeps, then the trick (the owner, 2026-12-31). The knobs of `LAYOUT_SETTINGS` are
 * given for the fewest and the most players and go between the two (`byPlayers`), and the camera is fitted to the window from the boxes listed at the end (`seenQuads`, `reachQuads`).
 */

/** A seat at the table: where the line of a player starts and the yaw that turns what lies in it to face the middle, as the player who sits there sees it: the viewer's seat is at yaw 0 */
export type SeatSpot = Required<Spot>

/** The width and height of a card of the game, in world units (5:7, the shape of a playing card). The box's own were not measured: a promotional picture shows about this shape */
export const CARD = { width: 1, height: 1.4 }

/** The tilt of the camera from the vertical, in degrees (`CAMERA` of `camera.ts` stands at it): a hand that stands is seen `height × tan(tilt)` farther than it lies */
export const VIEW_TILT = 46

/** The most cards a hand holds: twelve at three and at four players */
export const HAND_MAX = 12

/** The fewest and the most players of the game (`minPlayers`, `maxPlayers` of the engine): what grows with the table goes between the two */
export const PLAYERS: [number, number] = [3, 5]

/**
 * The knobs of the layout, edited by the Layout folder of the debug panel (`scene.tsx` binds them with `useSettings`; the panel never runs in production). Each is given for the fewest and the most players: one
 * ring crowds the full table or leaves the small one empty.
 */
export const LAYOUT_SETTINGS = {
  /** The ellipse the lines of the opponents start on. How far the camera stands is not a knob: it is fitted to the window (`fitCamera`) */
  radiusXFew: 9.5,
  radiusXMany: 8.8,
  radiusZFew: 7.2,
  radiusZMany: 6.6,
  /** How far toward the viewer the foot of their own line lies: further at a full table, whose side seats come down toward the viewer */
  viewerZFew: 6.35,
  viewerZMany: 6.6,
  /** The size of the cards that lie on the table, a share of a card of the game: the opponents' hands are 0.8 of it (`HELD_CARD_RATIO` of the kit) */
  cardScaleFew: 1.12,
  cardScaleMany: 1.05,
  /** The size of the plates: a small table is seen from nearer, so a plate of one size would look bigger there */
  plateScaleFew: 0.95,
  plateScaleMany: 1,
  /** The size of the collected cards, a share of the cards that lie on the table, the step from one to the next as a share of their width (the number of each stays in sight), and the widest a row may be */
  pileScale: 1,
  pileStep: 0.42,
  pileRoom: 3.4,
  /** The reference card of a player, a share of a table card */
  aidScale: 0.85,
  /** The size of the cards of the trick, a share of the cards that lie on the table: who takes it is read from their numbers, so they are the biggest on the table. */
  trickScaleFew: 1.35,
  trickScaleMany: 1.25,
  /** z of the middle of the trick and of the pile beside it: toward the viewer at a full table, whose two players across are near */
  middleZFew: 0,
  middleZMany: 0.4,
  /** The score track: how wide it is and z of its middle, for the fewest and the most players */
  trackWidthFew: 2.8,
  trackWidthMany: 2.6,
  trackZFew: 0.15,
  trackZMany: 0.85,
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
  pileScale: ["collected cards (table cards)", 0.4, 1, 0.01],
  pileStep: ["collected cards, step (cards)", 0.2, 1.1, 0.01],
  pileRoom: ["collected cards, width", 1.5, 6, 0.1],
  aidScale: ["reference card (table cards)", 0.4, 1.3, 0.01],
  trickScaleFew: ["cards of the trick (table cards) · fewest players", 0.6, 1.8, 0.01],
  trickScaleMany: ["cards of the trick (table cards) · most players", 0.6, 1.8, 0.01],
  middleZFew: ["trick, toward the viewer · fewest players", -2, 3, 0.05],
  middleZMany: ["trick, toward the viewer · most players", -2, 3, 0.05],
  trackZFew: ["score track, toward the viewer · fewest players", -2, 3, 0.05],
  trackZMany: ["score track, toward the viewer · most players", -2, 3, 0.05],
  trackWidthFew: ["score track, width · fewest players", 1.5, 5, 0.05],
  trackWidthMany: ["score track, width · most players", 1.5, 5, 0.05],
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
  /** The room of the cards they collected this round, as wide as the widest row */
  pile: TableBox
  /** The place of their reference card, at the left of the cards they collected; `null` at a table that has none (`hasAids`) */
  aid: TableBox | null
  plate: Plate
  plateBox: TableBox
}

/**
 * Whether the players have their reference card in front of them: the booklet has its side for four and five players alone, and at three players that side would name cards that are out of the deck (the -2, the -1 and the 9).
 * A spectator's table counts one chair more than it has players
 */
export const hasAids = (players: number) => players >= 4

/** The gap between the hand of a player and the cards they collected */
const PILE_GAP = 0.14

/** The cards a player collected this round, `n` of them, in the frame of their seat: a row whose cards lie over one another, closer when there are many, the number of each in sight at its left */
export function pilePoses(n: number, pile: TableBox, chairs: number): Pose[] {
  const scale = cardScaleOf(chairs) * LAYOUT_SETTINGS.pileScale
  const width = CARD.width * scale
  const gap = n > 1 ? Math.min(width * LAYOUT_SETTINGS.pileStep, (LAYOUT_SETTINGS.pileRoom - width) / (n - 1)) : 0
  return row(n, { gap, z: (pile.minZ + pile.maxZ) / 2, y: 0.02, rise: 0.008, scale })
}

/** The size of a reference card on a table of `chairs` chairs: it lies on its side */
export const aidScaleOf = (chairs: number) => cardScaleOf(chairs) * LAYOUT_SETTINGS.aidScale

/** The place of a reference card, at the left of the cards collected (`pile`), as the player who sits there sees it */
function aidBox(pile: TableBox, chairs: number): TableBox {
  const scale = aidScaleOf(chairs)
  const z = (pile.minZ + pile.maxZ) / 2
  const maxX = pile.minX - PILE_GAP
  return { minX: maxX - CARD.height * scale, maxX, minZ: z - (CARD.width * scale) / 2, maxZ: z + (CARD.width * scale) / 2 }
}

/** The reference card in its place, in the frame of the seat */
export const aidPose = (aid: TableBox, chairs: number): Pose => onTable((aid.minX + aid.maxX) / 2, (aid.minZ + aid.maxZ) / 2, { y: 0.02, scale: aidScaleOf(chairs) })

/** What of a line lies on the table or stands over it, as boxes in the frame of its seat */
export const boxesOf = (line: Line): TableBox[] => [line.plateBox, line.pile, ...(line.aid ? [line.aid] : []), line.hand]

/** The line of the player in `seat` at a table of `chairs` chairs, with a reference card or without: the plate, the cards they collected, the hand */
export function lineOf(seat: SeatSpot, viewer: boolean, chairs: number, aids: boolean): Line {
  const hand = viewer ? VIEWER_HAND : onAxis(joinBoxes(Array.from({ length: HAND_MAX }, (_, i) => frameBoxOfPoses(heldLayout(i + 1, seat, chairs), CARD, seat, { tilt: VIEW_TILT })))!)
  const settings = plateSettingsOf(chairs)
  const pile = boxAbove(hand, { width: LAYOUT_SETTINGS.pileRoom, depth: CARD.height * cardScaleOf(chairs) * LAYOUT_SETTINGS.pileScale }, PILE_GAP, 0)
  const plate = plateAbove(joinBoxes([hand, pile])!, settings)
  return { seat, viewer, hand, pile, aid: aids ? aidBox(pile, chairs) : null, plate, plateBox: plateBoxOf(plate, settings) }
}

/** The line of every player, by id */
export function lines(ids: readonly string[], meId: string | null): Map<string, Line> {
  const ring = seats(ids, meId)
  const chairs = chairsOf(ids.length, ids.includes(meId ?? ""))
  return new Map(ids.map((id): [string, Line] => [id, lineOf(ring.get(id)!, id === meId, chairs, hasAids(ids.length))]))
}

/** The lines of a table of `n` players, the viewer's first, for the tests and the camera */
export function tableLines(n: number, seated = true): Line[] {
  const ids = Array.from({ length: n }, (_, i) => String(i))
  return [...lines(ids, seated ? "0" : null).values()]
}

/**
 * The middle of the table, from left to right and centred as a whole: the score track, upright, the pile of the cards nobody keeps, and the trick, read from left to right and from top to bottom in the order it was played. The players sit round all of it
 */
export const MIDDLE = {
  /** The gap between two cards of the trick, across and down, as a share of a card's width */
  gap: 0.14,
  /** The room kept round the trick in the zone a card is played into, in world units */
  pad: 0.24,
  /** The room between two of the three */
  aside: 0.45,
  /** The pile of the cards nobody keeps: its size as a share of a table card */
  discardScale: 0.8,
}

/** The size of a card that lies on a table of `chairs` chairs */
export const tableCard = (chairs: number) => ({ width: CARD.width * cardScaleOf(chairs), height: CARD.height * cardScaleOf(chairs) })

/** The size of a card of the trick at a table of `chairs` chairs */
export const trickScaleOf = (chairs: number) => cardScaleOf(chairs) * between(chairs, LAYOUT_SETTINGS.trickScaleFew, LAYOUT_SETTINGS.trickScaleMany)
const trickCard = (chairs: number) => ({ width: CARD.width * trickScaleOf(chairs), height: CARD.height * trickScaleOf(chairs) })

/** The cards of a line of the trick: a square of four at four players, else three to a line */
const columnsOf = (players: number) => (players === 4 ? 2 : 3)

/** The lines of a full trick of `players` cards */
const trickLines = (players: number) => Math.ceil(players / columnsOf(players))

/** How wide and how deep a full trick is, with the room round it */
function trickSize(players: number, chairs: number): { width: number; depth: number } {
  const card = trickCard(chairs)
  const gap = card.width * MIDDLE.gap
  const lines = trickLines(players)
  return { width: columnsOf(players) * card.width + (columnsOf(players) - 1) * gap + 2 * MIDDLE.pad, depth: lines * card.height + (lines - 1) * gap + 2 * MIDDLE.pad }
}

/** The width of the score track at a table of `chairs` chairs */
const trackWidthOf = (chairs: number) => between(chairs, LAYOUT_SETTINGS.trackWidthFew, LAYOUT_SETTINGS.trackWidthMany)

/** The width of the pile of the cards nobody keeps */
const discardWidth = (chairs: number) => tableCard(chairs).width * MIDDLE.discardScale

/** z of the middle of the trick and of the pile beside it */
const middleZOf = (chairs: number) => between(chairs, LAYOUT_SETTINGS.middleZFew, LAYOUT_SETTINGS.middleZMany)

/** The left edge of the middle of the table, whose three things are centred together */
const middleLeft = (chairs: number) => -(trackWidthOf(chairs) + discardWidth(chairs) + trickSize(chairs, chairs).width + 2 * MIDDLE.aside) / 2

/** The room of the score track, upright, the first from the left */
export function trackBox(chairs: number): TableBox {
  const width = trackWidthOf(chairs)
  const depth = width / TRACK_ASPECT
  const minX = middleLeft(chairs)
  const z = between(chairs, LAYOUT_SETTINGS.trackZFew, LAYOUT_SETTINGS.trackZMany)
  return { minX, maxX: minX + width, minZ: z - depth / 2, maxZ: z + depth / 2 }
}

/** The box of a full trick, with the room round it: the zone a card is played into, at the right of the pile */
export function trickBox(players: number, chairs = players): TableBox {
  const { width, depth } = trickSize(players, chairs)
  const minX = discardBox(chairs).maxX + MIDDLE.aside
  return { minX, maxX: minX + width, minZ: middleZOf(chairs) - depth / 2, maxZ: middleZOf(chairs) + depth / 2 }
}

/** Where card `order` of the trick lies at a table of `players` players: its place in the lines of a full trick, the last line centred, a hair turned by the card's id (`lean`, the same on every client), a hair higher than the card before it */
export function trickPose(order: number, players: number, id: string, chairs = players): Pose {
  const card = trickCard(chairs)
  const gap = card.width * MIDDLE.gap
  const box = trickBox(players, chairs)
  const columns = columnsOf(players)
  const line = Math.floor(order / columns)
  const inLine = Math.min(columns, players - line * columns)
  const x = (box.minX + box.maxX) / 2 + ((order % columns) - (inLine - 1) / 2) * (card.width + gap)
  const z = middleZOf(chairs) + (line - (trickLines(players) - 1) / 2) * (card.height + gap)
  return onTable(x, z, { y: 0.02 + order * 0.014, lean: `trick:${id}`, scale: trickScaleOf(chairs) })
}

/** Where the cards nobody keeps are piled, face down: between the score track and the trick */
export function discardSpot(chairs: number): { x: number; z: number; scale: number } {
  return { x: trackBox(chairs).maxX + MIDDLE.aside + discardWidth(chairs) / 2, z: middleZOf(chairs), scale: cardScaleOf(chairs) * MIDDLE.discardScale }
}

/** The room of that pile on the table */
export function discardBox(chairs: number): TableBox {
  const { x, z, scale } = discardSpot(chairs)
  return { minX: x - (CARD.width * scale) / 2, maxX: x + (CARD.width * scale) / 2, minZ: z - (CARD.height * scale) / 2, maxZ: z + (CARD.height * scale) / 2 }
}

/** Where a card that nobody keeps goes: onto that pile, face down */
export const discardPose = (chairs: number): Pose => {
  const { x, z, scale } = discardSpot(chairs)
  return onTable(x, z, { y: 0.3, face: "down", scale })
}

/** Where the cards are dealt from: above the middle of the table, face down */
export function dealtFrom(chairs = FULL_TABLE): Pose {
  return onTable(0, middleZOf(chairs), { y: 1.6, face: "down", scale: cardScaleOf(chairs) })
}

/** The boxes of the middle of the table, in the world: the score track, the trick and the pile of the cards nobody keeps */
export function middleBoxes(players: number, chairs = players): TableBox[] {
  return [trackBox(chairs), trickBox(players, chairs), discardBox(chairs)]
}

/** What the camera centres the window on (`fitCamera`): the plate, the cards collected and the hand of every seat, the middle of the table, and the mirror image of all of it */
export function seenQuads(n: number, seated = true): Place[][] {
  const chairs = chairsOf(n, seated)
  const shapes = [...tableLines(n, seated).flatMap((line) => boxesOf(line).map((box) => cornersOfBox(box, line.seat))), ...middleBoxes(n, chairs).map(worldQuad)]
  return [...shapes, ...mirrorPoints(shapes)]
}

/** How much higher up the window than its flat model the camera sees the top of a hand that stands, in world units */
const HAND_RISE = 1.1

/** What the camera has to have in the window too, without it weighing on the centre: the opponents' hands where the camera sees them */
export const reachQuads = (n: number, seated = true): Place[][] => tableLines(n, seated).flatMap((line) => (line.viewer ? [] : [cornersOfBox(line.hand, line.seat).map(({ x, z }) => ({ x, z: z - HAND_RISE }))]))
