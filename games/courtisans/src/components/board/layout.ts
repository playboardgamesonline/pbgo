import { FAMILIES, HAND_SIZE, type VisibleCard, type Family, type Level, type PlayerView } from "@courtisans/engine"
import { type CardSize, FACE_DOWN, FACE_UP, frameBoxOfPoses, HELD_FAN_SETTINGS, heldFan, heldLeftPose, heldShadow, hotspotOf, inFrame, joinBoxes, lean, onAxis, onTable, padBox, type Pose, plateAbove, plateBoxOf, pointInFrame, RESTING_HEIGHT, SCREEN_HAND_SETTINGS, SEAT_SETTINGS, type Spot, type TableBox } from "@pbgo/table"
import { Quaternion, Vector3 } from "three"
import { MAT_ORDER } from "../../lib/catalog"
import { CAMERA } from "./camera"

export const MAT_W = 12
export const MAT_D = MAT_W / (2362 / 579)
const MARGIN = 0.033 * MAT_W
export const STEP = (MAT_W - 2 * MARGIN) / 7
export const CARD_W = STEP * 0.92
export const CARD_H = (CARD_W * 890) / 472
export const MISSION_W = 2.4
export const MISSION_H = (MISSION_W * 452) / 688
export const OFFSET = 0.42
export const LAYOUT_SETTINGS = { randomRotation: 0.017, pileSpacing: 0.02, deckSpacing: 0.017 }

/**
 * The scale of every courtier that lies on the table: the cards of the Queen's table beyond the edges of the mat, the draw pile, the cards of every domain and the hands that the opponents hold are all of one size, as at a real table. It is a constant, not a function of the
 * table: the mat has a size of its own and the camera is fixed, so the table does not grow or shrink with the players. And it is the most the Queen's table allows: a card of it is as wide as 0.92 of the step between two columns of the mat (`CARD_W`), so the cards of two columns
 * are a hair apart and a bigger card would close the gap. The viewer's hand, held on the screen, the faces held up to be read and a card that flies away when it is eliminated are not on the table and have sizes of their own
 */
export const CARD_SCALE = 1

/**
 * The scale of a mission that lies on the table: the pile it is dealt from, the missions at rest in front of each player and the ones shown at the end. A mission is a landscape card of another size (`MISSION_W`, which the camera holds the player's own at), so the one size of the
 * table is by width: a mission on it is as wide as a courtier
 */
export const MISSION_SCALE = (CARD_W * CARD_SCALE) / MISSION_W

/** The viewer's hand, held at the bottom left of the screen: the numbers of the table's own, which are the ones Courtisans holds its hand with */
export const HAND_SETTINGS = { ...SCREEN_HAND_SETTINGS, inset: 0 }

/** The size of a courtier and of a mission at scale 1, the same for every card of its kind: a card on the table is drawn at `CARD_SCALE` of the first and `MISSION_SCALE` of the second */
export const CARD_SIZE: CardSize = { width: CARD_W, height: CARD_H }
export const MISSION_SIZE: CardSize = { width: MISSION_W, height: MISSION_H }

export type Column = Family | "queen"

export const columnX = (column: Column) => -MAT_W / 2 + MARGIN + STEP * (MAT_ORDER.indexOf(column) + 0.5)

/** The families that have a column on the mat, left to right */
export const TABLE_FAMILIES = MAT_ORDER.filter((c): c is Family => c !== "queen")

/** The width and the height of a courtier on the table, in world units */
export const DL = CARD_W * CARD_SCALE
export const DH = CARD_H * CARD_SCALE

/**
 * How far the cards of a lane of the Queen's table may reach beyond the first one, from the edge of the mat outward: two cards deep at the full step (`OFFSET`), then a longer lane closes up to stay in that room, so that it never runs into the domain and the name
 * of the seat beyond it
 */
export const LANE_MAX = 2 * OFFSET
export const laneStep = (count: number) => (count > 1 ? Math.min(OFFSET, LANE_MAX / (count - 1)) : OFFSET)

/** A card of the Queen's table: the `rank`-th of the `count` that lie in its lane */
export function tablePose(column: Column, level: Level, rank: number, id?: number, count = rank + 1): Pose {
  const edge = MAT_D / 2 + DH / 2 + rank * laneStep(count)
  return onTable(columnX(column), level === "up" ? -edge : edge, { y: RESTING_HEIGHT + rank * LAYOUT_SETTINGS.pileSpacing, lean: id === undefined ? undefined : String(id), scale: CARD_SCALE })
}

export const columnOf = (card: VisibleCard): Column => card.family ?? "queen"

/** Where a lane of the Queen's table lies: the bright end of its band, on the edge of the mat, and the way it runs from there, away from the mat: the light above it, the disgrace below it */
export function laneFrame(column: Column, light: boolean): Required<Spot> {
  return { x: columnX(column), z: light ? -MAT_D / 2 : MAT_D / 2, yaw: light ? 0 : Math.PI }
}

/** How far a lane is pressed from the edge of the mat, as a share of a card's height: where the cards of the Queen's table lie, and short of the plates of the seats, which a press on a plate belongs to */
export const LANE_REACH = 1.05

/** The area that takes the press of a lane, of the width of its band: from the edge of the mat outward, over the cards that lie there */
export function laneArea(column: Column, light: boolean, width: number): { at: Required<Spot>; width: number; depth: number } {
  const frame = laneFrame(column, light)
  const depth = DH * LANE_REACH
  return { at: { ...frame, z: frame.z + ((light ? -1 : 1) * depth) / 2 }, width, depth }
}

/** Missions placed face down on the table, right of each player board, along the edge facing the table, `MISSION_SCALE` big like every mission on the table. */
export const MISSION_REST = { gap: 0.35, spacing: 0.14 }
export function missionRestPose(zone: { center: Vector3; width: number; labelPos: Vector3; labelYaw: number }, index: number, key: string, faceUp = false): Pose {
  const w = MISSION_W * MISSION_SCALE
  const h = MISSION_H * MISSION_SCALE
  const yaw = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), zone.labelYaw)
  const local = new Vector3(zone.width / 2 + MISSION_REST.gap + w / 2, 0.05 + index * 0.02, 0.25 + h / 2 + index * (h + MISSION_REST.spacing)).applyQuaternion(yaw)
  return {
    position: zone.labelPos.clone().add(local).setY(0.05 + index * 0.02),
    quaternion: yaw.multiply(lean(`${key}:${index}`, 0.06)).multiply(faceUp ? FACE_UP : FACE_DOWN),
    scale: MISSION_SCALE,
  }
}

export const DRAW_PILE = new Vector3(MAT_W / 2 + 1.2, 0, 0)
export const deckTopPose = (n: number) =>
  onTable(DRAW_PILE.x, DRAW_PILE.z, { y: RESTING_HEIGHT + Math.min(n, 60) * LAYOUT_SETTINGS.deckSpacing, face: "down", lean: `pioche${n}`, leanAmplitude: 0.04, scale: CARD_SCALE })

/** Pile of missions, face down, left of the board (mirror of the draw pile); missions are dealt from it after the cards of the draw pile. */
export const MISSION_PILE = { x: -(MAT_W / 2 + 1.2), z: 0, size: 8, spacing: 0.022 }
export const missionPilePose = (n: number): Pose =>
  onTable(MISSION_PILE.x, MISSION_PILE.z, { y: RESTING_HEIGHT + n * MISSION_PILE.spacing, face: "down", lean: `mission-pile${n}`, leanAmplitude: 0.05, scale: MISSION_SCALE })

const FAMILY_ORDER: Family[] = [...FAMILIES]
const GAP = 0.35
/** The least share of a pile's cards left in view when a domain too wide for its seat lays its piles over one another */
const PILE_SHOWN = 0.5

/**
 * A seat at the table: where its frame stands and the yaw that turns what lies there to face the middle, as the player who sits there sees it. The viewer's seat is at yaw 0, a seat at the side has a quarter turn and a seat across the table half a turn
 * (the top of the frame, its least z, is toward the middle). The frame is centred on the player's domain.
 */
export type SeatSpot = Required<Spot>

/** A seat: its frame, how wide its domain may spread along it before its piles close up, and whether it is the viewer's */
export type Seat = { frame: SeatSpot; maxWidth: number; viewer: boolean }

/**
 * From the middle of a domain to the line where the hand of its player stands: half a domain's depth and a clear space. The hand is the farthest of the line from the middle of the table: in this order outward, the plate, the domain and the hand. The viewer's is held on the screen
 * and takes no room on the table, so the line only places the foot of their domain.
 */
const REACH = DH / 2 + 0.4

/**
 * How far the cards of a family of a domain reach beyond its first one: they lie one under the other, each showing the top of the one before (its pictogram and its colour), as the lanes of the Queen's table do, and a long pile closes up to stay in this room. The hand of an
 * opponent stands that much farther out, beyond it
 */
export const DOMAIN_EXTRA = 1
export const domainStep = (count: number) => (count > 1 ? Math.min(OFFSET, DOMAIN_EXTRA / (count - 1)) : OFFSET)

/**
 * Where the line of the hand of each seat stands: across the table, at the sides, and in front for the viewer, whose domain lies beyond it. The hands stand as tall as a card of the table, and the camera sees the tops of the ones across farther up the picture than their feet: the line across
 * stands near enough the middle for the tops to be in it, as near as the cards of the Queen's table let the plates stand. The line at a side stands far enough out for the cards, seen edge on, to be in the picture, and lower than the middle of the side (`SIDE_Z`) so that the seats at the sides do not
 * meet the ones across in the corners
 */
const ACROSS = -9.4
const SIDE = 13
const SIDE_Z = -1.5
const FRONT = 5.4

/** The viewer's domain lies a little farther from the middle than its hand line would put it, so that their name stands clear of the cards of the Queen's table, which come down toward it two deep before they reach the plate */
const VIEWER_DROP = 0.4
const VIEWER_SEAT: Seat = { frame: { x: 0, z: FRONT + REACH + VIEWER_DROP, yaw: 0 }, maxWidth: 11, viewer: true }
const LEFT = (z = SIDE_Z): SeatSpot => ({ x: -SIDE + REACH, z, yaw: -Math.PI / 2 })
const RIGHT = (z = SIDE_Z): SeatSpot => ({ x: SIDE - REACH, z, yaw: Math.PI / 2 })
const OPPOSITE = (x = 0): SeatSpot => ({ x, z: ACROSS + REACH, yaw: Math.PI })

/** The seats of the opponents for a table of each number of them, in turn order from the player after the viewer: the turn passes to the left */
const OPPONENTS: Record<number, Omit<Seat, "viewer">[]> = {
  1: [{ frame: OPPOSITE(), maxWidth: 12 }],
  2: [
    { frame: LEFT(), maxWidth: 7.4 },
    { frame: RIGHT(), maxWidth: 7.4 },
  ],
  3: [
    { frame: LEFT(), maxWidth: 7.4 },
    { frame: OPPOSITE(), maxWidth: 12 },
    { frame: RIGHT(), maxWidth: 7.4 },
  ],
  // The two seats across take the corners of the table, so the seats at the sides are not as long, or their domains would meet in the corner
  4: [
    { frame: LEFT(), maxWidth: 6.4 },
    { frame: OPPOSITE(-5.2), maxWidth: 6.4 },
    { frame: OPPOSITE(5.2), maxWidth: 6.4 },
    { frame: RIGHT(), maxWidth: 6.4 },
  ],
}

/**
 * The seat of each player: the viewer in front, the others around the far half in turn order, each turned toward the middle. A spectator has no seat in front, so the players take the seats of the opponents of a table of that many, and
 * the fifth of a table of five sits where the viewer would.
 */
export function seats(view: PlayerView): Map<string, Seat> {
  const meId = view.me?.id
  const i = view.players.findIndex((j) => j.id === meId)
  const others = i < 0 ? view.players : [...view.players.slice(i + 1), ...view.players.slice(0, i)]
  const places = OPPONENTS[Math.min(others.length, 4)] ?? []
  const map = new Map<string, Seat>()
  others.forEach((j, k) => {
    const place = places[k]
    map.set(j.id, place ? { ...place, viewer: false } : { ...VIEWER_SEAT, frame: { ...VIEWER_SEAT.frame } })
  })
  if (meId && i >= 0) map.set(meId, { ...VIEWER_SEAT, frame: { ...VIEWER_SEAT.frame } })
  return map
}

/**
 * The settings of the hands the opponents hold: the kit's, which its debug folder still tunes (but for the size of a card, which is not a knob), with the size of every card of the table in place of its own, and the reach of the shadow under a hand following the size of the cards
 */
const HELD_SETTINGS: typeof HELD_FAN_SETTINGS = new Proxy(HELD_FAN_SETTINGS, {
  get: (target, key) => {
    const value = target[key as keyof typeof HELD_FAN_SETTINGS]
    if (key === "scale") return CARD_SCALE
    return key === "shadowBase" || key === "shadowPerCard" ? value * (CARD_SCALE / target.scale) : value
  },
})

/**
 * The cards another player holds, in the frame of the line of their hand (`heldFrame`): a small fan of backs that stands, `CARD_SCALE` big like every card of the table. The round shadow under them (`HELD_SHADOW`) lies at the origin of the frame.
 */
export function heldLayout(n: number, seat: Seat): Pose[] {
  return heldFan(n, seat.frame.yaw, CARD_SIZE, HELD_SETTINGS)
}

/** The small round shadow under an opponent's hand: how far it reaches for `n` cards, and how dark it is */
export const HELD_SHADOW = heldShadow(HELD_SETTINGS)

/** The frame of the line of a seat's hand: beyond its domain, turned as the seat is */
export function heldFrame(seat: Seat): SeatSpot {
  const { x, z } = pointInFrame(seat.frame, { x: 0, z: REACH + DOMAIN_EXTRA })
  return { x, z, yaw: seat.frame.yaw }
}

/** Where a card played from an opponent's hand of `count` flies from: the left end of the fan, as the viewer sees it, the hand still the size it was */
export function heldFrom(seat: Seat, count: number): Pose {
  return heldLeftPose(heldFrame(seat), (n) => heldLayout(n, seat), Math.max(1, count))
}

/** The most cards a hand holds */
export const HAND_MAX = HAND_SIZE

/**
 * The box of a player's hand in the frame of their seat (the middle of their domain): a hand of every size from one card to the most, together, as the camera sees it, so that the plate does not move as cards are played and drawn. The viewer's takes no room,
 * since it is held on the screen: `null`.
 */
export function handBox(seat: Seat): TableBox | null {
  if (seat.viewer) return null
  const line = Array.from({ length: HAND_MAX }, (_, i) => frameBoxOfPoses(heldLayout(i + 1, seat), CARD_SIZE, seat.frame, { tilt: CAMERA.tilt }))
  const box = joinBoxes(line)
  // Drawn in the frame of the hand line, which stands `REACH` beyond the middle of the domain
  return box && { ...box, minZ: box.minZ + REACH + DOMAIN_EXTRA, maxZ: box.maxZ + REACH + DOMAIN_EXTRA }
}

/** The room of a domain in the frame of its seat: as wide as it may spread, as deep as a card of it, whatever it holds now, so that nothing moves as cards are played */
export function domainBox(seat: Seat): TableBox {
  return { minX: -seat.maxWidth / 2, maxX: seat.maxWidth / 2, minZ: -DH / 2, maxZ: DH / 2 + DOMAIN_EXTRA }
}

/**
 * Everything of a seat that lies on the table, in its frame: the domain and the hand beyond it. The plate (the name) stands above the two (`above` of the seat), the middle's side, so that the line of a seat reads, from the middle of the table: the plate, the domain and the hand.
 */
export function seatBox(seat: Seat): TableBox {
  return onAxis(joinBoxes([domainBox(seat), handBox(seat)])!)
}

/** The area of a seat that is pressed to choose its player: their domain and the plate that stands beyond it, with a little room round, in the frame of the seat */
export const HOTSPOT_PADDING = 0.3
export function seatHotspot(seat: Seat, width: number): ReturnType<typeof hotspotOf> {
  const plate = plateBoxOf(plateAbove(seatBox(seat), SEAT_SETTINGS), SEAT_SETTINGS)
  const area: TableBox = { minX: -width / 2, maxX: width / 2, minZ: Math.min(plate.minZ, -DH / 2), maxZ: DH / 2 }
  return hotspotOf({ frame: seat.frame, box: padBox(area, [HOTSPOT_PADDING, HOTSPOT_PADDING, HOTSPOT_PADDING, HOTSPOT_PADDING]) })
}

/**
 * The light round a domain a picked card can go to: its cards alone, with a little room round (`GLOW_PADDING`: more above and below the cards than at their sides), never the plate of the player's name, and clear of the missions that lie at its right (`MISSION_REST.gap`): the press takes the whole area of
 * `seatHotspot`, the light says only where the card lands
 */
export const GLOW_PADDING = { side: 0.1, ends: 0.3 }
export function domainGlow(zone: DomainZone): { size: { width: number; depth: number }; frame: Required<Spot> } {
  const side = Math.min(GLOW_PADDING.side, MISSION_REST.gap / 3)
  return { size: { width: zone.width + 2 * side, depth: zone.depth - 0.5 + 2 * GLOW_PADDING.ends }, frame: { x: zone.center.x, z: zone.center.z, yaw: zone.yaw } }
}

/**
 * Where the button of the table stands: on the viewer's side, right of the cards of the Queen's table and below the draw pile, clear of the seats at the sides and of the area of the seat in front. It says nobody is eliminated while an assassin is being played, and
 * skips the end of the game while it plays: the two never meet. It is as wide as its words need.
 */
export const BUTTON_PAD = { at: { x: 7.7, z: 4.3 }, width: 3.6, depth: 1.1 }

export type DomainPile = { family: Family | null; position: Vector3 }
export type DomainZone = {
  center: Vector3
  width: number
  depth: number
  yaw: number
  labelPos: Vector3
  labelYaw: number
  piles: DomainPile[]
}

export const groupKey = (card: VisibleCard) => card.family ?? "spy"

/** A point of a seat's frame at a height, put on the table */
const onSeat = (frame: SeatSpot, x: number, y: number, z: number): Vector3 => {
  const { x: wx, z: wz } = pointInFrame(frame, { x, z })
  return new Vector3(wx, y, wz)
}

/**
 * The cards of a player's domain, laid in the frame of their seat: the piles of each family side by side, centred on the axis of the seat, each pile overlapping from the left, and the cards of the pile `unfolded` spread out. `hidden` lists the cards
 * that show their back (the spies, until the end), `liftedPile` the pile that is raised for the count of its points.
 */
export function arrangeDomain(
  seat: Seat,
  domain: VisibleCard[],
  unfolded: string | null = null,
  hidden: Set<number> | null = null,
  liftedPile: number | null = null,
): { poses: Map<number, Pose>; zone: DomainZone } {
  const { frame, maxWidth } = seat
  const family = (c: VisibleCard) => (hidden?.has(c.id) ? null : c.family)
  const groups = [...FAMILY_ORDER.map((f) => domain.filter((c) => family(c) === f)), domain.filter((c) => !family(c))].filter(
    (g) => g.length > 0,
  )
  // The piles stand side by side, a card wide each; a domain too wide for its seat closes the gaps, then lays its piles over one another, each keeping at least `PILE_SHOWN` of its cards in view (their family's colour and portrait)
  const fixed = DL * groups.length
  const gaps = Math.max(0, groups.length - 1)
  const gap = gaps && fixed + GAP * gaps > maxWidth ? Math.max(0, (maxWidth - fixed) / gaps) : GAP
  const cover = gaps && fixed > maxWidth ? Math.min(DL * (1 - PILE_SHOWN), (fixed - maxWidth) / gaps) : 0
  const width = groups.length ? fixed + gaps * (gap - cover) : DL * 2
  // How far the longest pile reaches beyond its first card: the room the domain takes under the first row
  const reach = Math.max(0, ...groups.map((g) => (g.length - 1) * domainStep(g.length)))

  const place = (u: number, v: number, y: number, q: Quaternion): Pose => inFrame(frame, { position: new Vector3(u, y, v), quaternion: q, scale: CARD_SCALE })

  const poses = new Map<number, Pose>()
  const piles: DomainPile[] = []
  let u = -width / 2 + DL / 2
  // Piles laid over one another stand each on the one before, so that a card never cuts through its neighbour
  let base = 0
  groups.forEach((group, groupIndex) => {
    const open = unfolded !== null && groupKey(group[0]) === unfolded && group.length > 1
    const lifted = liftedPile === groupIndex ? 0.45 : 0
    // A pile runs from the top of the domain away from the middle of the table, each card over the one before and lower down, so that the top of every card shows; an unfolded pile (an assassin choosing its victim) opens to the full step
    const step = open ? OFFSET : domainStep(group.length)
    const length = (group.length - 1) * step
    // The count of a pile stands beyond its last card, away from the middle of the table
    piles.push({ family: family(group[0]), position: onSeat(frame, u, 0.05, DH / 2 + length + 0.55) })
    group.forEach((card, k) => {
      poses.set(card.id, place(u, k * step, (open ? 0.35 : 0.03) + base + lifted + k * LAYOUT_SETTINGS.pileSpacing, lean(String(card.id)).multiply(family(card) ? FACE_UP : FACE_DOWN)))
    })
    u += DL + gap - cover
    if (cover) base += group.length * LAYOUT_SETTINGS.pileSpacing
  })

  return {
    poses,
    zone: {
      center: onSeat(frame, 0, 0.012, reach / 2),
      width: Math.max(width, 3 * DL + 2 * GAP) + 0.6,
      depth: DH + reach + 0.5,
      yaw: frame.yaw,
      labelPos: onSeat(frame, 0, 0.02, -(DH / 2 + 0.25)),
      labelYaw: frame.yaw,
      piles,
    },
  }
}
