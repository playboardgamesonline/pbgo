import {
  type Between,
  boxAbove,
  boxOfRect,
  byPlayers,
  cornersOfBox,
  type Field,
  frameBoxOfPoses,
  HELD_FAN_SETTINGS,
  heldFan,
  heldLeftPose,
  heldShadow,
  inFrame,
  joinBoxes,
  onAxis,
  onTable,
  padBox,
  type Plate,
  plateAbove,
  plateBoxOf,
  type Pose,
  row,
  SCREEN_HAND_SETTINGS,
  seats as ringOf,
  type Spot,
  type TableBox,
} from "@pbgo/table"
import { Quaternion, Vector3 } from "three"

/** A seat at the table: where the line of a player starts and the yaw that turns what lies in it to face the middle of the table, as the player who sits there sees it: the viewer's seat is at yaw 0, a seat across from them at π, one on their left at -π/2 */
export type SeatSpot = Required<Spot>

/** A place on the table, in world units: x to the right, z toward the viewer */
export type Place = { x: number; z: number }

/** The width and height of a card of the game, in world units: the faces of Sanity are 192 by 296, the size of a card on the owner's sheet */
export const CARD = { width: 1.2, height: (1.2 * 296) / 192 }

/** The tilt of the camera from the vertical, in degrees (`CAMERA` of `camera.ts` stands at it): the hands that stand up are seen where the table lies `height × tan(tilt)` farther from the camera */
export const VIEW_TILT = 46

/** The fewest and the most players of a table: what grows with the table is given at these two numbers and goes between them */
export const TABLE_PLAYERS: Between = [2, 5]

/** The chairs of the fullest table, for what is laid out for a table whose size is not said: the narrowest room and the smallest cards */
const FULL_TABLE = TABLE_PLAYERS[1]

/** The biggest hand an opponent's fan is given room for: the thirteen cards each player is dealt at two players. A bigger hand (sets taken, sets sent back) reaches a little farther, toward its owner */
export const HAND_MAX = 13

/**
 * The knobs of the layout, edited by the Layout folder of the debug panel (`scene.tsx` binds them with `useSettings`). Every player is one line along the axis of their seat, which faces the middle of the table: from the middle outward their plate (the
 * name, the letter tokens), their Play Area (the set in front of them; two side by side at two players) and their hand. The ring is where each line starts, its outer end, the hand's foot. The hands are the kit's (the Held hands folder for the others',
 * the Hand folder for the viewer's, which is held on the screen).
 */
export const LAYOUT_SETTINGS = {
  /** The ellipse the lines of the opponents start on, for a table of two and for a table of five (in between, in steps). How far the camera stands is not a knob: it is fitted to the window (`fitCamera`) */
  radiusX2: 5.6,
  radiusX5: 7.6,
  radiusZ2: 4.8,
  radiusZ5: 5.9,
  /**
   * Where the player after the viewer sits, in degrees clockwise from the viewer's seat as the camera sees the table (90: the viewer's left, 180: straight across), for a table of three to five players (two sit across). It is also how far from the viewer the
   * first and the last opponent keep: the viewer's own line needs the room. The other opponents are spread evenly between the first and the last
   */
  first3: 128,
  first4: 82,
  first5: 72,
  /** How far toward the viewer the foot of their own line lies (their hand is held on the screen, so it is where the hand would be) */
  viewerZ: 4.7,
  /** The size of every card on the table, a share of the card of the kit, for a table of two and for a table of five: the sets, the discard pile and the hands the opponents hold are all of one size, as at a real table */
  cardScale2: 0.78,
  cardScale5: 0.64,
  /** The width a set may spread over, for a table of two and for a table of five, and the viewer's: a longer set packs its cards closer */
  areaWidth2: 2.6,
  areaWidth5: 2.2,
  viewerAreaWidth: 2.9,
  /** The clear space between the two Play Areas of a player at two players, and between the Play Area and the hand of a line, in world units. The plate stands `plateGap` of the kit beyond the two */
  areasGap: 0.4,
  blockGap: 0.16,
  /** The widest a gap between two cards of a set may be, as a share of the width of a card, and the closest two may come: the value of a card is printed in a tab at its top left, a fifth of its width, so a card lies about a third over the one before it at the most */
  gap: 1.06,
  closest: 0.3,
  /** The room round a set that a press counts in, in world units */
  pressPadding: 0.12,
  /** The size of the cards an opponent holds, a share of the size of every card of the table: a hand is only counted, so it stands smaller than the sets, which are read */
  heldScale: 0.72,
}

export const LAYOUT_FIELDS: Record<keyof typeof LAYOUT_SETTINGS, Field> = {
  radiusX2: ["ring radius x · 2 players", 3, 12, 0.1],
  radiusX5: ["ring radius x · 5 players", 3, 14, 0.1],
  radiusZ2: ["ring radius z · 2 players", 2, 10, 0.1],
  radiusZ5: ["ring radius z · 5 players", 2, 10, 0.1],
  first3: ["first opponent · 3 players", 90, 180, 1],
  first4: ["first opponent · 4 players", 50, 180, 1],
  first5: ["first opponent · 5 players", 40, 180, 1],
  viewerZ: ["viewer line z", 0, 10, 0.05],
  cardScale2: ["card scale · 2 players", 0.3, 1.2, 0.01],
  cardScale5: ["card scale · 5 players", 0.3, 1.2, 0.01],
  areaWidth2: ["set width · 2 players", 1, 8, 0.05],
  areaWidth5: ["set width · 5 players", 1, 8, 0.05],
  viewerAreaWidth: ["viewer set width", 1, 8, 0.05],
  areasGap: ["gap between two areas", 0, 2, 0.01],
  blockGap: ["gap between area and hand", 0, 1, 0.01],
  gap: ["gap (cards)", 0.6, 1.4, 0.01],
  closest: ["closest (cards)", 0.15, 0.8, 0.01],
  pressPadding: ["press room round a set", 0, 1, 0.01],
  heldScale: ["held hand size (cards)", 0.3, 1.2, 0.01],
}

/** The chairs of a table: its players, and one more for a spectator, who has none in front (the ring of `seats` is that of the table with one more player) */
export const chairsOf = (players: number, seated = true) => (seated ? players : players + 1)

/** What grows with the table, for `chairs` chairs: from the value for two (the fewest) to the value for five (the most) */
const between = (chairs: number, two: number, five: number) => byPlayers(chairs, [two, five], TABLE_PLAYERS)

/** The seat of each player around the table: the viewer in front, the others on the ring in turn order, the turn passing to the viewer's left (p. 1). A spectator (`meId` null) sits at the places of a table with one more player. The ring is `seats` of the kit */
export function seats(ids: readonly string[], meId: string | null): Map<string, SeatSpot> {
  const R = LAYOUT_SETTINGS
  const viewer = ids.indexOf(meId ?? "")
  const ring = ringOf(ids.length, {
    radiusX: [R.radiusX2, R.radiusX5],
    radiusZ: [R.radiusZ2, R.radiusZ5],
    players: TABLE_PLAYERS,
    first: { 2: 180, 3: R.first3, 4: R.first4, 5: R.first5 },
    viewerZ: R.viewerZ,
    me: viewer < 0 ? null : viewer,
  })
  return new Map(ids.map((id, i): [string, SeatSpot] => [id, ring[i]!]))
}

/** The size of every card that lies on a table of `chairs` chairs: the same for the sets, the discard pile and the hands of the opponents, smaller as the table fills */
export const cardScaleOf = (chairs: number) => between(chairs, LAYOUT_SETTINGS.cardScale2, LAYOUT_SETTINGS.cardScale5)

/** What a set is laid out in: how big its cards are and the width its row may take before its cards overlap more */
export type Area = { scale: number; width: number }

/** The Play Area of a seat of a table of `chairs` chairs: the viewer's, or an opponent's, which is narrower as the table fills. Its cards are the size of every card of the table */
export function areaOf(chairs: number, viewer: boolean): Area {
  const R = LAYOUT_SETTINGS
  return { scale: cardScaleOf(chairs), width: viewer ? R.viewerAreaWidth : between(chairs, R.areaWidth2, R.areaWidth5) }
}

/** The gap between two cards of a set of `n` that has `width` to spread in: as wide as `gap` allows, closer when the set does not fit, and never closer than `closest`, so that the value printed in the tab of each card stays in sight */
export function setGap(n: number, { scale, width }: Area): number {
  const R = LAYOUT_SETTINGS
  const card = CARD.width * scale
  const widest = card * R.gap
  if (n <= 1) return widest
  return Math.max(card * R.closest, Math.min(widest, (width - card) / (n - 1)))
}

/** A card held the other way up, its bottom number active: the same pose turned half a turn about the card's own axis, so that the number at its top is the active one, on the table and in the hand held on the screen alike */
const HALF_TURN = new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), Math.PI)
export function turnedPose(pose: Pose, turned: boolean): Pose {
  if (!turned) return pose
  const next: Pose = { position: pose.position.clone(), quaternion: pose.quaternion.clone().multiply(HALF_TURN), scale: pose.scale }
  if (pose.delay !== undefined) next.delay = pose.delay
  return next
}

/**
 * The slots of a set of `n` cards in a Play Area, in the frame of its seat, in the box of the area: a row centred in it, the first card (the oldest) on the left, each card a hair higher than the one before so that the ones that overlap never fight for a
 * pixel, and each lying a third over the one before at the most, so that the tab of each, with its value, stays in sight. The cards lie the way the player reads them; one held the other way up is turned by `turnedPose`
 */
export function setPoses(n: number, area: Area, box: TableBox): Pose[] {
  const x = (box.minX + box.maxX) / 2
  const z = (box.minZ + box.maxZ) / 2
  return row(n, { gap: setGap(n, area), rise: 0.012, scale: area.scale }).map((pose) => {
    pose.position.x += x
    pose.position.z += z
    return pose
  })
}

/**
 * The settings of the hands that are held: the kit's, with a fan that opens less and bends less, since a hand of dnup holds eight to thirteen cards and more, where the kit's hand holds a few, and the feet a little closer, so that a big hand stays as wide as
 * a set. The Held hands folder of the debug panel edits this object
 */
export const HELD_SETTINGS = { ...HELD_FAN_SETTINGS, gap: 0.085, roll: 0.03, arc: 0.012, stack: 0.06, shadowPerCard: 0.03 }

/** The settings of the hands of a table of `chairs` chairs: `HELD_SETTINGS`, with a share of the size of every card of the table in place of its own (`heldScale`), and the reach of the shadow under the hand following the size of the cards */
const heldSettings = (chairs: number): typeof HELD_SETTINGS =>
  new Proxy(HELD_SETTINGS, {
    get: (target, key) => {
      const value = target[key as keyof typeof HELD_SETTINGS]
      const scale = cardScaleOf(chairs) * LAYOUT_SETTINGS.heldScale
      if (key === "scale") return scale
      return key === "shadowBase" || key === "shadowPerCard" ? value * (scale / target.scale) : value
    },
  })

/** The slots of the cards another player holds at a table of `chairs` chairs, a small fan of backs that stands, in the frame of their seat: `heldFan` of the kit, the cards the size of every card of the table. The small round shadow under them is `heldShadowOf` */
export function heldLayout(n: number, seat: SeatSpot, chairs = FULL_TABLE): Pose[] {
  return heldFan(n, seat.yaw, CARD, heldSettings(chairs))
}

/** The small round shadow under an opponent's hand at a table of `chairs` chairs: how far it reaches for `n` cards, and how dark it is */
export const heldShadowOf = (chairs = FULL_TABLE) => heldShadow(heldSettings(chairs))

/** Where a card played from an opponent's hand of `count` flies from: the left end of the fan, as the viewer sees it (`heldLeftPose`), the hand still the size it was */
export function heldFrom(seat: SeatSpot, count: number, chairs = FULL_TABLE): Pose {
  return heldLeftPose(seat, (n) => heldLayout(n, seat, chairs), Math.max(1, count))
}

/**
 * The viewer's hand, held at the bottom left of the screen as Courtisans holds its own (`ScreenHand`): the kit's numbers, with a fan that opens less and sinks less at its ends, since it holds eight to thirteen cards and more where the kit's holds a few, a
 * little smaller and lower, the bottom of the cards cut off by the edge of the screen and their tops, where the values are printed, in sight, so that it lies under the viewer's own Play Areas and not over them, and packed closer when it is big, never
 * closer than shows the tab of every card, with its value, which is a fifth of the width of a card. The first card stands a little in from the left edge, so that its strip is not under the round button in the corner of the window
 */
export const HAND_SETTINGS = { ...SCREEN_HAND_SETTINGS, size: 0.44, x: 0.08, y: 0.12, step: 0.6, fan: 0.028, curve: 0.012, room: 0.5, packed: 0.26 }

/** What the viewer's hand takes of the line of their seat: nothing, since it is held on the screen and not on the table, so its place on the line is the foot of it, where the seat is, and their Play Area and their name stand where an opponent's do */
const VIEWER_HAND: TableBox = { minX: -1, maxX: 1, minZ: 0, maxZ: 0 }

/**
 * How far the letter tokens reach beyond the right edge of the box a plate is taken to cover (`plateBoxOf`: the avatar and six letters): the lettering of a longer name goes on to the right of that box, and the stack of discs hangs off the right edge of the
 * lettering. What a plate covers of the table reaches that far to the right of the player who sits there, in world units
 */
export const PLATE_TRAILING = 1.35

/** What a plate covers of the table, in the frame of its seat: the avatar, the lettering and the letter tokens beside it */
export function plateCover(plate: Plate): TableBox {
  const box = plateBoxOf(plate)
  return { ...box, maxX: box.maxX + PLATE_TRAILING }
}

/** Everything of one player on the table, in the frame of their seat (x to the right of the player who sits there, the least z toward the middle of the table): the boxes of their hand, their Play Areas, their cards together and their plate */
export type Line = {
  seat: SeatSpot
  viewer: boolean
  area: Area
  /** The hand of every size from one card to `HAND_MAX` together, as the camera sees it, so that nothing moves as cards are played and taken. The viewer's takes no room: it is held on the screen */
  hand: TableBox
  /** The Play Areas, by area: one at three to five players; two at two players, Play Area 1 on the right of the player who sits there and Play Area 2 on their left (p. 2, the diagram of the 2-player game) */
  areas: TableBox[]
  /** The areas and the hand together, which the plate of the seat stands above (`above` of a `Seat`) */
  cards: TableBox
  /** Where the plate stands, from `plateAbove` of the kit, and what it covers with the tokens beside the name */
  plate: Plate
  plateBox: TableBox
}

/** The line of the player in `seat` at a table of `chairs` chairs and `areas` Play Areas each, whether they are the viewer or not. The plate stands above the areas and the hand joined; the areas are above the hand */
export function lineOf(seat: SeatSpot, viewer: boolean, chairs: number, areas: number): Line {
  const R = LAYOUT_SETTINGS
  const area = areaOf(chairs, viewer)
  const hand = viewer ? VIEWER_HAND : onAxis(joinBoxes(Array.from({ length: HAND_MAX }, (_, i) => frameBoxOfPoses(heldLayout(i + 1, seat, chairs), CARD, seat, { tilt: VIEW_TILT })))!)
  const depth = CARD.height * area.scale
  const span = areas * area.width + (areas - 1) * R.areasGap
  const play = boxAbove(hand, { width: span, depth }, R.blockGap, 0)
  // Play Area 1 on the right of the player, Play Area 2 on their left: at two players the first area is the one at the greater x of the frame
  const boxes = Array.from({ length: areas }, (_, i) => {
    const right = play.maxX - i * (area.width + R.areasGap)
    return { minX: right - area.width, maxX: right, minZ: play.minZ, maxZ: play.maxZ }
  })
  const cards = onAxis(joinBoxes([hand, play])!)
  const plate = plateAbove(cards)
  return { seat, viewer, area, hand, areas: boxes, cards, plate, plateBox: plateCover(plate) }
}

/** The line of every player, by id, for the seats of `seats` and `areas` Play Areas each (two at two players, one at three to five) */
export function lines(ids: readonly string[], meId: string | null, areas = ids.length === 2 ? 2 : 1): Map<string, Line> {
  const ring = seats(ids, meId)
  const chairs = chairsOf(ids.length, ids.includes(meId ?? ""))
  return new Map(ids.map((id): [string, Line] => [id, lineOf(ring.get(id)!, id === meId, chairs, areas)]))
}

/** The lines of a table of `n` players, in turn order from the viewer (the first is the viewer's), for the tests and the camera; a spectator (`seated` false) has no seat in front */
export function tableLines(n: number, seated = true): Line[] {
  const ids = Array.from({ length: n }, (_, i) => String(i))
  return [...lines(ids, seated ? "0" : null).values()]
}

/** The area a press counts in to aim at a set, in the frame of its seat: the box of its Play Area with `pressPadding` all round */
export const pressBox = (box: TableBox): TableBox => padBox(box, Array(4).fill(LAYOUT_SETTINGS.pressPadding) as [number, number, number, number])

/**
 * The middle of the table: the mat, the owner's picture laid as a playmat (its 16:9), and on it the discard pile, face down, with its count under it (p. 1: "a common pile off to the side of the play area"), and under the pile the pictograms of the four
 * actions of a turn in the order of the rulebook, A to D (p. 1), as the Player Aid card shows them. Below the mat, toward the viewer, the two pads of the actions that have no object on the table: Play under A (the cards it plays are picked in the hand) and
 * Rotate under D; between two rounds the pad that deals, alone, in the middle. The pads lie on the table and not on the mat, which would cover them. B and C have no pad: they are done on the sets of the opponents, which are pressed. It all lies well above
 * the bottom band of the window that the banner of the cookie settings covers, and clear of the plates, the areas and the hands of every table: `layout.test.ts` and `camera.test.ts` hold both. The table writes no sentence: what to do is said by the ticker.
 */
export const MIDDLE = {
  /** The mat: its middle along z, and its width; its depth is the picture's (16:9) */
  mat: { z: -0.45, width: 4.6 },
  /** The discard pile, on the mat: where it lies, and how many cards it draws at the most (the count under it is the real one) */
  pile: { x: 0, z: -1.05, limit: 14 },
  /** The pictograms of the four actions, on the mat, in a row: the middle of the row along z, how wide each is (152 by 65, the owner's files) and the gap between two */
  actions: { z: 0.62, width: 0.95, gap: 0.16 },
  /** The pads, below the mat: their middle along z, their size, and the pad that deals, which is wider */
  pads: { z: 1.68, width: 1.75, depth: 0.62, deal: 2.8 },
}

/** The depth of the mat: the width over the proportions of the owner's picture, 3840 by 2160 */
export const MAT_ASPECT = 16 / 9
export const matSize = () => ({ width: MIDDLE.mat.width, depth: MIDDLE.mat.width / MAT_ASPECT })

/** A thing lying on the table: where it lies and how big it is, in world units, along x and z */
export type Pad = { x: number; z: number; width: number; depth: number }

/** The pictograms of the four actions, A to D, in their row on the mat: where each lies, how wide and how deep */
export function actionPlaces(): Pad[] {
  const { z, width, gap } = MIDDLE.actions
  const depth = (width * 65) / 152
  return [0, 1, 2, 3].map((i) => ({ x: (i - 1.5) * (width + gap), z, width, depth }))
}

/** The pads: Play under the pictogram of A, Rotate under the pictogram of D, and between two rounds the pad that deals, in the middle */
export function padPlaces(): { play: Pad; rotate: Pad; deal: Pad } {
  const { z, width, depth, deal } = MIDDLE.pads
  const [a, , , d] = actionPlaces()
  return { play: { x: a!.x - (width - a!.width) / 2, z, width, depth }, rotate: { x: d!.x + (width - d!.width) / 2, z, width, depth }, deal: { x: 0, z, width: deal, depth } }
}

/** How far the count under the discard pile reaches past its edge, toward the viewer, in world units: the pile writes it there (`Pile`) */
const PILE_COUNT = 0.75

/** The boxes of the middle of the table, in the world: the mat (with the pile and its count and the pictograms on it) and the room of the pads */
export function middleBoxes(chairs = FULL_TABLE): TableBox[] {
  const mat = matSize()
  const { pile } = MIDDLE
  const scale = cardScaleOf(chairs)
  const pileBox: TableBox = { minX: pile.x - (CARD.width * scale) / 2, maxX: pile.x + (CARD.width * scale) / 2, minZ: pile.z - (CARD.height * scale) / 2, maxZ: pile.z + (CARD.height * scale) / 2 + PILE_COUNT }
  const pads = padPlaces()
  return [boxOfRect({ x: 0, z: MIDDLE.mat.z, width: mat.width, depth: mat.depth }), pileBox, joinBoxes([boxOfRect(pads.play), boxOfRect(pads.rotate), boxOfRect(pads.deal)])!]
}

/** The corners on the table of a box drawn in the frame of a seat, going round: what the camera has to bring into the window, and what the tests lay over one another */
export const quadOf = (box: TableBox, seat: Spot): Place[] => cornersOfBox(box, seat)

/** The corners of a box of the world (a seat's frame at the origin, unturned) */
const worldQuad = (box: TableBox): Place[] => cornersOfBox(box, { x: 0, z: 0, yaw: 0 })

/**
 * The mirror image of every corner of the shapes of the table, one point each: a point has no area, so the platform's boxes never count it as covered, and the table then reaches as far to the left as to the right, as seen from where the camera stands,
 * so that the camera stands across it. The letter tokens hang off the right of a plate, which is toward the viewer on one side of the table and away from them on the other, so the plates alone are never quite the same on both sides.
 */
function mirrorPoints(shapes: readonly (readonly Place[])[]): Place[][] {
  return shapes.flatMap((quad) => quad.map(({ x, z }) => [{ x: -x, z }]))
}

/**
 * What the camera centres the window on (`fitCamera`): the plate and the Play Areas of every seat, the middle of the table, and the mirror image of the corners of all of it (`mirrorPoints`). An opponent's hand is left out: it is in the reach of its seat
 * (`reachQuads`), the camera keeps it in the window, and it is too small a thing for the platform's boxes to be measured on.
 */
export function seenQuads(n: number, seated = true): Place[][] {
  const shapes = [...tableLines(n, seated).flatMap((line) => [line.plateBox, ...line.areas].map((box) => quadOf(box, line.seat))), ...middleBoxes(chairsOf(n, seated)).map(worldQuad)]
  return [...shapes, ...mirrorPoints(shapes)]
}

/** How far past the area of a set the camera keeps the window, in world units: the viewer's finger has no aim to lose */
const REACH_MARGIN = 0.1

/**
 * How much higher up the window than its flat model the camera sees the top of a hand, in world units: the cards of a hand stand, and a camera that looks down on them from near sees their tops nearer to it, so farther from the middle of the window, than the
 * model of the fit (`frameBoxOfPoses`, which only slants them) puts them
 */
const HAND_RISE = 1.4

/** How much farther out the camera sees the top of a hand at a seat on a side of the table, in world units: the cards stand straight up, and a camera that looks down on the table sees their tops slant outward there, away from the middle of the window */
const HAND_OUT = 0.8

/**
 * What the camera has to have in the window too, without it weighing on the centre: the areas that the viewer presses to aim at a set of an opponent, which must never lie under a box of the platform, and the hands of the opponents where the camera sees
 * them, which is higher than they lie (`HAND_RISE`)
 */
export const reachQuads = (n: number, seated = true): Place[][] =>
  tableLines(n, seated).flatMap((line) => {
    const presses = line.viewer ? [] : line.areas.map((box) => quadOf(padBox(pressBox(box), [REACH_MARGIN, REACH_MARGIN, REACH_MARGIN, REACH_MARGIN]), line.seat))
    return line.viewer ? [] : [...presses, quadOf(padBox(line.hand, [0, 0, 0, HAND_OUT]), line.seat).map(({ x, z }) => ({ x, z: z - HAND_RISE }))]
  })

/** Where the cards are dealt from: above the discard pile, where every card of the table is gathered before a round (p. 1), face down, the size of every card of a table of `chairs` chairs */
export function dealtFrom(chairs = FULL_TABLE): Pose {
  const { pile } = MIDDLE
  return onTable(pile.x, pile.z, { y: 1.6, face: "down", scale: cardScaleOf(chairs) })
}

/** Where a card that goes to the discard pile lies, face down on top of it, in the world: the pile's place, `height` cards up */
export function discardPose(chairs = FULL_TABLE, height = 0): Pose {
  const { pile } = MIDDLE
  return onTable(pile.x, pile.z, { y: 0.06 + height * 0.02, face: "down", scale: cardScaleOf(chairs) })
}

/** A pose of the frame of a seat, in the world */
export const worldPose = (seat: SeatSpot, pose: Pose): Pose => inFrame(seat, pose)
