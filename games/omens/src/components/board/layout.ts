import { boxAbove, boxOfRect, byPlayers, chairsOf, cornersOfBox, type Field, frameBoxOfPoses, HELD_FAN_SETTINGS, heldFan, heldLeftPose, heldShadow, inFrame, joinBoxes, onAxis, onTable, type Place, type Plate, plateAbove, plateBoxOf, type Pose, scaledSeat, type SeatSettings, SCREEN_HAND_SETTINGS, SEAT_ARCS, seats as ringOf, shifted, type Spot, type TableBox, worldQuad } from "@pbgo/table"

/**
 * The layout of the table: the cards that are discarded in the middle, and one line for each player round it, along the axis of their seat: their hand, the plate with the
 * symbol of the team right against it, then, on the middle's side, the card they play in front of their name (the owner, 2026-12-28). What grows with the table goes from its value at four players to its value at six (`byPlayers`), and the camera is fitted to the window from the boxes at the end (`seenQuads`).
 */

/** A seat at the table: where the line of a player starts and the yaw that turns what lies in it to face the middle */
export type SeatSpot = Required<Spot>

/** The width and height of a card, in world units: the faces are 500 by 861 */
export const CARD = { width: 1.2, height: (1.2 * 861) / 500 }

/** The tilt of the camera from the vertical, in degrees (`CAMERA` of `camera.ts` stands at it) */
export const VIEW_TILT = 46

/** The fewest and the most players of the game */
export const PLAYERS: [number, number] = [4, 6]

/** The most cards in the hand of another player: five at four players, and one more for a card that comes back or is exchanged */
export const HAND_MAX = 6

/** The ellipse the lines of the opponents start on, by the number of chairs (one more than the players for a table that is watched): as near the middle as leaves every plate and card clear of the others (`layout.test.ts`) */
const RINGS: Record<number, { x: number; z: number }> = { 4: { x: 7, z: 7.2 }, 5: { x: 8, z: 7.8 }, 6: { x: 7.6, z: 7.2 }, 7: { x: 8.6, z: 7.8 } }

/** The knobs of the layout, edited by the Layout folder of the debug panel (`scene.tsx` binds them with `useSettings`; the panel never runs in production) */
export const LAYOUT_SETTINGS = {
  /** How far toward the viewer the foot of their own line lies: their hand is held on the screen */
  viewerZ: 4.6,
  /** The depth of the room kept in sight under the viewer's plate, where their hand comes up to, for the fewest and the most players: at six the neighbours sit nearer the hand, which must not cover their names */
  handRoomFew: 1.6,
  handRoomMany: 2.2,
  /** The size of the card in front of a player, for the fewest and the most players: as big as the table has the room for, since its power is read there (the owner, 2026-12-28) */
  frontFew: 1.6,
  frontMany: 1.6,
  /** The size of the cards the others hold */
  heldFew: 0.5,
  heldMany: 0.42,
  /** The size of the plates */
  plateFew: 1,
  plateMany: 0.95,
  /** The clear space between the plate of a player and the card in front of it */
  blockGap: 0.12,
}

export const LAYOUT_FIELDS: Record<keyof typeof LAYOUT_SETTINGS, Field> = {
  viewerZ: ["viewer line z", 0, 10, 0.05],
  handRoomFew: ["room under the viewer's name · 4 players", 0, 5, 0.05],
  handRoomMany: ["room under the viewer's name · 6 players", 0, 5, 0.05],
  frontFew: ["card in front · 4 players", 0.3, 2.4, 0.01],
  frontMany: ["card in front · 6 players", 0.3, 2.4, 0.01],
  heldFew: ["held cards · 4 players", 0.2, 1, 0.01],
  heldMany: ["held cards · 6 players", 0.2, 1, 0.01],
  plateFew: ["plate size · 4 players", 0.3, 1.6, 0.01],
  plateMany: ["plate size · 6 players", 0.3, 1.6, 0.01],
  blockGap: ["gap between the plate and the card", 0, 1, 0.01],
}

/** What grows with the table, for `chairs` chairs, from the value for the fewest players to the value for the most */
const between = (chairs: number, few: number, many: number) => byPlayers(chairs, [few, many], PLAYERS)

export const frontScaleOf = (chairs: number) => between(chairs, LAYOUT_SETTINGS.frontFew, LAYOUT_SETTINGS.frontMany)
const heldScaleOf = (chairs: number) => between(chairs, LAYOUT_SETTINGS.heldFew, LAYOUT_SETTINGS.heldMany)

/** The settings of the plates at a table of `chairs` chairs: the kit's, scaled */
export const plateSettingsOf = (chairs: number) => scaledSeat(between(chairs, LAYOUT_SETTINGS.plateFew, LAYOUT_SETTINGS.plateMany))

/** The seat of each player: the viewer in front, the others on the ring in turn order, at the angles of the kit. A spectator sits at the places of a table of one more */
export function seats(ids: readonly string[], meId: string | null): Map<string, SeatSpot> {
  const viewer = ids.indexOf(meId ?? "")
  const { x, z } = RINGS[chairsOf(ids.length, viewer >= 0)]!
  const ring = ringOf(ids.length, { radiusX: x, radiusZ: z, players: PLAYERS, first: SEAT_ARCS, viewerZ: LAYOUT_SETTINGS.viewerZ, me: viewer < 0 ? null : viewer })
  return new Map(ids.map((id, i): [string, SeatSpot] => [id, ring[i]!]))
}

/** The settings of the hands the others hold: the kit's, at the size of this table, the reach of the shadow with them */
const heldSettings = (chairs: number): typeof HELD_FAN_SETTINGS => {
  const scale = heldScaleOf(chairs)
  const share = scale / HELD_FAN_SETTINGS.scale
  return { ...HELD_FAN_SETTINGS, scale, shadowBase: HELD_FAN_SETTINGS.shadowBase * share, shadowPerCard: HELD_FAN_SETTINGS.shadowPerCard * share }
}

/** The slots of the cards another player holds, a small fan of backs that stands, in the frame of their seat */
export const heldLayout = (n: number, seat: SeatSpot, chairs: number): Pose[] => heldFan(n, seat.yaw, CARD, heldSettings(chairs))

export const heldShadowOf = (chairs: number) => heldShadow(heldSettings(chairs))

/** Where a card played from an opponent's hand of `count` flies from: the left end of the fan, as the viewer sees it */
export const heldFrom = (seat: SeatSpot, count: number, chairs: number): Pose => heldLeftPose(seat, (n) => heldLayout(n, seat, chairs), count)

/** The viewer's hand, held on the screen a little left of the middle, as in every game */
export const HAND_SETTINGS = { ...SCREEN_HAND_SETTINGS, room: 0.34, y: 0.44, size: 0.6, anchor: -0.24 }

/** The disc of the team, at the right of the name: as big and as far from it as the avatar is at its left, so that the name stands in the middle of the plate, over the player's cards */
export const teamOf = ({ avatarAlone: size, avatarGap: gap }: SeatSettings) => ({ size, gap, width: gap + size })

/** Everything of one player on the table, in the frame of their seat (x to the right of who sits there, the least z toward the middle) */
export type Line = {
  seat: SeatSpot
  viewer: boolean
  /** The hand of every size together. The viewer's takes no room: it is held on the screen */
  hand: TableBox
  /** The card in front of the player, whole */
  front: TableBox
  /** The hand, the plate and the card together: what is pressed to choose the player */
  whole: TableBox
  plate: Plate
  /** The plate and the disc of the team beside it */
  plateBox: TableBox
}

const VIEWER_HAND: TableBox = { minX: 0, maxX: 0, minZ: 0, maxZ: 0 }

export function lineOf(seat: SeatSpot, viewer: boolean, chairs: number): Line {
  const scale = frontScaleOf(chairs)
  const hand = viewer ? VIEWER_HAND : onAxis(joinBoxes(Array.from({ length: HAND_MAX }, (_, i) => frameBoxOfPoses(heldLayout(i + 1, seat, chairs), CARD, seat, { tilt: VIEW_TILT })))!)
  const settings = plateSettingsOf(chairs)
  const plate = plateAbove(hand, settings)
  const box = plateBoxOf(plate, settings)
  const beside = teamOf(settings).width / 2
  const plateBox = { ...box, minX: box.minX - beside, maxX: box.maxX + beside }
  const front = boxAbove(plateBox, { width: CARD.width * scale, depth: CARD.height * scale }, LAYOUT_SETTINGS.blockGap, 0)
  return { seat, viewer, hand, front, whole: joinBoxes(viewer ? [plateBox, front] : [hand, plateBox, front])!, plate, plateBox }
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

/** Where the card in front of a player lies, in the frame of their seat */
export const frontPose = ({ front }: Line, chairs: number): Pose => onTable(0, (front.minZ + front.maxZ) / 2, { scale: frontScaleOf(chairs) })

/** The same, in the world: where a card that comes back to a hand sets out from */
export const frontInWorld = (line: Line, chairs: number): Pose => inFrame(line.seat, frontPose(line, chairs))

/** The middle of the table: the cards discarded this round, in one row that closes up as it grows, the side the Law asks for under it, and in its place the button of the next round */
export const MIDDLE = {
  discard: { z: -1.65, scale: 0.76, width: 4.2, step: 0.72 },
  law: { z: -0.4, height: 0.3 },
  button: { z: -0.4, width: 2.9, depth: 0.7 },
}

/** Where the cards discarded this round lie, the first on the left: the last lies whole over the others, whose number, at the top left of each, stays in sight */
export function discardPoses(n: number): Pose[] {
  const { z, scale, width, step } = MIDDLE.discard
  const card = CARD.width * scale
  const pitch = n > 1 ? Math.min(card * step, (width - card) / (n - 1)) : 0
  return Array.from({ length: n }, (_, i) => shifted(onTable((i - (n - 1) / 2) * pitch, z, { scale }), { y: i * 0.012 }))
}

/** The place of the discard, pressed to lay a card of the hand there */
export const discardBox = (): TableBox => {
  const { z, scale, width } = MIDDLE.discard
  return boxOfRect({ x: 0, z, width, depth: CARD.height * scale })
}

/** Where the cards are dealt from: over the middle of the table, face down */
export const dealtFrom = (): Pose => onTable(0, MIDDLE.discard.z, { y: 1.6, face: "down", scale: MIDDLE.discard.scale })

/** The boxes of the middle of the table, in the world: the discard, and the button or the Law */
export const middleBoxes = (): TableBox[] => [discardBox(), boxOfRect({ x: 0, ...MIDDLE.button })]

/** The room under the viewer's plate that the camera keeps in sight, so that their name stands over the hand held on the screen and not behind it */
const viewerRoom = ({ plateBox }: Line, chairs: number): TableBox => ({ ...plateBox, minZ: plateBox.maxZ, maxZ: plateBox.maxZ + between(chairs, LAYOUT_SETTINGS.handRoomFew, LAYOUT_SETTINGS.handRoomMany) })

/** What the camera centres the window on (`fitCamera`): the plate and the card of every seat, their hands, the middle of the table */
export function seenQuads(n: number, seated = true): Place[][] {
  return [...tableLines(n, seated).flatMap((line) => [line.plateBox, ...(line.viewer ? [line.front, viewerRoom(line, n)] : [line.front, line.hand])].map((box) => cornersOfBox(box, line.seat))), ...middleBoxes().map(worldQuad)]
}
