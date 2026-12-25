import {
  type Area,
  type AreaSeed,
  type Between,
  boxOfRect,
  byPlayers,
  chairsOf,
  cornersOfArea,
  cornersOfBox,
  type Field,
  growAreas,
  HOTSPOT_HIT_Y,
  joinBoxes,
  lineActionRoom,
  onTable,
  type Place,
  plateAbove,
  plateBoxOf,
  pointInFrame,
  polygonsOverlap,
  type Pose,
  type Quad,
  RESTING_HEIGHT,
  row,
  SCREEN_HAND_SETTINGS,
  type ScreenHandSettings,
  SEAT_ARCS,
  SEAT_SETTINGS,
  seats as ringOf,
  type Spot,
  type TableBox,
} from "@pbgo/table"

/**
 * Where everything lies on the table: Flip 7's layout (`games/flip-7/src/components/board/layout.ts`), with this game's line of Number cards and Modifier cards, Stay beside the viewer's own cards and the seats at the owner's angles (`SEAT_ARCS` of the kit). Pure: the tests and the camera
 * read it as the scene does.
 */

/** A seat at the table: where it stands and the yaw that turns what lies there to face the middle, as the player who sits there sees it: the viewer's seat is at yaw 0, a seat across from them at π, one on their left at -π/2 */
export type SeatSpot = Required<Spot>

/**
 * The knobs of the layout, edited by the Layout folder of the debug panel (`scene.tsx` binds them with `useSettings`). The seats stand all around the table like the chairs of a real one, the viewer in front, and everything of a seat lies in the
 * frame of the seat, which faces the middle of the table: from the middle outward, the plate (the name, then the total), the line (the Number cards, then the Modifier cards on their right), the cards a Flip Four sets aside.
 */
export const LAYOUT_SETTINGS = {
  /** The ellipse the seats stand on, for a table of three and for a table of eight (in between, in steps). How far the camera stands is not a knob: it is fitted to the window (`fitCamera`) */
  radiusX3: 5.393,
  radiusX8: 6.534,
  radiusZ3: 4.004,
  radiusZ8: 7.141,
  /**
   * The size of every card on the table, a share of the card of the game, for a table of three chairs and for a table of eight (in between, in steps): the lines, the cards set aside, the draw pile, the discard and the card a player holds are all of
   * one size, as at a real table. The two stickers that lie by a line are pictures sized in the cards of the line, so they follow
   */
  cardScale3: 0.979,
  cardScale8: 0.725,
  /** How far toward the viewer their own row of Number cards lies, at three and at eight players: from five players the seats at the sides come down toward the viewer (`SEAT_ARCS`), so the viewer's line comes down with them */
  viewerZ3: 5.8,
  viewerZ8: 8.596,
  /** How wide the viewer's line may spread */
  viewerWidth: 12,
  /** How much of the distance to the next seat along the ring a line may take as its width: below 1 two neighbours leave a gap between them */
  share: 0.969,
  /** The widest a gap between two cards of a row may be, as a share of the width of a card: a row that does not fit its room draws its cards closer, over one another */
  gap: 1.06,
  /** The closest two cards of a row may come, as a share of the width of a card, so that the figure of each stays readable */
  closest: 0.22,
  /**
   * The Modifier cards lie on the right of the Number cards, in the same row, a little apart from them and never over another card (the owner, 2026-12-06: «à droite avec un peu d'espace mais pas au dessus des autres cartes»): the space
   * between the last Number card and the first Modifier card, over the gap of the row, in cards (a share of the width of a card)
   */
  modifierGap: 0.4,
  /** The cards a Flip Four sets aside lie in a row of their own beyond the Number cards, on the side of the player, the middle of the row this far from the middle of the Number cards, in cards */
  heldDrop: 1.2,
  /** The draw pile and the discard pile, either side of the middle, with the card a player holds between them: a little below the middle, so that the word over the draw pile clears the plates of the seats beside it */
  pilesX: 1.754,
  pilesZ: 1.236,
}

export const LAYOUT_FIELDS: Record<keyof typeof LAYOUT_SETTINGS, Field> = {
  radiusX3: ["ring radius x · 3 players", 3, 12, 0.05],
  radiusX8: ["ring radius x · 8 players", 3, 14, 0.05],
  radiusZ3: ["ring radius z · 3 players", 2, 10, 0.05],
  radiusZ8: ["ring radius z · 8 players", 2, 12, 0.05],
  cardScale3: ["card scale · 3 players", 0.3, 1.4, 0.01],
  cardScale8: ["card scale · 8 players", 0.3, 1.2, 0.01],
  viewerZ3: ["viewer line z · 3 players", 0, 9, 0.05],
  viewerZ8: ["viewer line z · 8 players", 0, 10, 0.05],
  viewerWidth: ["viewer line width", 4, 20, 0.1],
  share: ["line share of the ring", 0.4, 1.2, 0.01],
  gap: ["gap (cards)", 0.8, 1.4, 0.01],
  closest: ["closest (cards)", 0.05, 0.6, 0.01],
  modifierGap: ["space before the modifiers (cards)", 0, 1.5, 0.01],
  heldDrop: ["set aside drop (cards)", 1, 2, 0.01],
  pilesX: ["piles x", 1, 5, 0.05],
  pilesZ: ["piles z", -3, 3, 0.05],
}

/** The width and height of a card of the game, in world units: the faces of Sanity are 652 by 1024 (Flip 7's proportions) */
export const CARD = { width: 1.2, height: 1.88 }

/** The fewest and the most players of a table: the radii and the size of the cards are given at these two numbers and go between them in steps */
export const TABLE_PLAYERS: Between = [3, 8]

/** The seat of each player around the table, the ring of the kit at the owner's angles (`SEAT_ARCS`, 2026-12-01) with this game's radii and the viewer's place: the viewer in front, the others in turn order, the turn passing to the viewer's left. A spectator has no seat in front. */
export function seatSpots(ids: readonly string[], meId: string | null): Map<string, SeatSpot> {
  const R = LAYOUT_SETTINGS
  const viewer = ids.indexOf(meId ?? "")
  const chairs = chairsOf(ids.length, viewer >= 0)
  const ring = ringOf(ids.length, {
    radiusX: [R.radiusX3, R.radiusX8],
    radiusZ: [R.radiusZ3, R.radiusZ8],
    me: viewer < 0 ? null : viewer,
    first: SEAT_ARCS,
    players: TABLE_PLAYERS,
    viewerZ: viewerZOf(chairs),
  })
  return new Map(ids.map((id, i): [string, SeatSpot] => [id, ring[i]!]))
}

/** The chairs of the fullest table, for what is laid out for a table whose size is not said: the smallest cards */
const FULL_TABLE = TABLE_PLAYERS[1]

/** The size of every card that lies on a table of `chairs` chairs: the same for every line, the cards set aside, the draw pile, the discard and the card a player holds, smaller as the table fills (in steps from three chairs to eight) */
export const cardScaleOf = (chairs: number): number => byPlayers(chairs, [LAYOUT_SETTINGS.cardScale3, LAYOUT_SETTINGS.cardScale8], TABLE_PLAYERS)

/** How far toward the viewer their own row of Number cards lies at a table of `chairs` chairs */
export const viewerZOf = (chairs: number): number => byPlayers(chairs, [LAYOUT_SETTINGS.viewerZ3, LAYOUT_SETTINGS.viewerZ8], TABLE_PLAYERS)

/** What a player's line is laid out in: where its row of Number cards lies, which way it faces (the yaw of its frame), how big its cards are (those of every card of the table), and the width it may take before its cards overlap. `end` is what its right end keeps free of that width: the viewer's, for the button of Stay beside the last card (`LineAction`) */
export type Line = { at: Place; yaw: number; scale: number; width: number; end?: number }

/** The frame of a seat, in which everything of the player is laid: the middle of its row of Number cards and the way it faces. The top of the frame, its least z, is toward the middle of the table */
export const frameOf = (line: Pick<Line, "at" | "yaw">): SeatSpot => ({ x: line.at.x, z: line.at.z, yaw: line.yaw })

/**
 * The line of every player, by id. The viewer's lies in front of them, as wide as the room their neighbours leave; an opponent's lies where its seat is, turned to face its player, and may take a share of the way to the next seat along the ring,
 * so that two lines never run into each other. Every line has the cards of the table's one size (`cardScaleOf`).
 */
export function lines(spots: ReadonlyMap<string, SeatSpot>, meId: string | null): Map<string, Line> {
  const R = LAYOUT_SETTINGS
  const seated = meId !== null && spots.has(meId)
  const chairs = chairsOf(spots.size, seated)
  const scale = cardScaleOf(chairs)
  const ids = [...spots.keys()]
  // the seats in turn order from the viewer, and how far each is from the next along the ring
  const first = seated ? ids.indexOf(meId) : 0
  const order = ids.map((_, i) => ids[(first + i) % ids.length]!)
  const apart = (a: string, b: string) => Math.hypot(spots.get(a)!.x - spots.get(b)!.x, spots.get(a)!.z - spots.get(b)!.z)
  const out = new Map<string, Line>()
  order.forEach((id, i) => {
    const spot = spots.get(id)!
    if (seated && id === meId) return
    const before = order[(i - 1 + order.length) % order.length]!
    const after = order[(i + 1) % order.length]!
    const room = order.length === 2 ? R.viewerWidth : Math.min(apart(id, before), apart(id, after)) * R.share
    out.set(id, { at: { x: spot.x, z: spot.z }, yaw: spot.yaw, scale, width: Math.min(R.viewerWidth, room) })
  })
  if (seated) {
    // the viewer's line stretches until it meets the nearest thing beside it: the line of an opponent, its plate and the cards it sets aside, each as the shape it covers on the table
    const z = viewerZOf(chairs)
    let half = R.viewerWidth / 2
    const own = cardsBox({ scale, width: R.viewerWidth })
    const band = { min: z + own.minZ, max: z + heldBox({ scale, width: R.viewerWidth }).maxZ }
    for (const other of out.values()) {
      for (const shape of [shapeOf(cardsBox(other), other), shapeOf(plateBox(other), other), shapeOf(heldBox(other), other)]) {
        // only a shape that reaches the band of the viewer's rows is in its way
        if (Math.max(...shape.map((corner) => corner.z)) > band.min && Math.min(...shape.map((corner) => corner.z)) < band.max) half = Math.min(half, Math.max(CARD.width * scale, Math.min(...shape.map((corner) => Math.abs(corner.x))) - 0.3))
      }
    }
    out.set(meId, { at: { x: 0, z }, yaw: 0, scale, width: half * 2, end: Math.min(half, lineActionRoom(CARD.height * scale)) })
  }
  return out
}

/** What a row of cards is laid in: the room of the line, and the part of it that its right end keeps free */
type LineRoom = Pick<Line, "scale" | "width" | "end">

/** How far a row as wide as `row` moves to the left of the middle of its line, for the button at the end of the line to have its room: not at all while the row is short enough */
const aside = (row: number, line: LineRoom): number => Math.min(0, line.width / 2 - (line.end ?? 0) - row / 2)

/**
 * The gap between two cards of a row of `n` that has `width` to spread in, `apart` of it kept for a space that is not a gap (the space before the Modifier cards): as wide as `gap` allows, closer when the row does not fit, and never closer than
 * `closest`.
 */
export function lineGap(n: number, { scale, width }: Pick<Line, "scale" | "width">, apart = 0): number {
  const R = LAYOUT_SETTINGS
  const card = CARD.width * scale
  const widest = card * R.gap
  if (n <= 1) return widest
  return Math.max(card * R.closest, Math.min(widest, (width - card - apart) / (n - 1)))
}

/** How a row lies: face up, or face down for a player who busted (the booklet: "turn your cards face down to show you are out of the round", open point 20) */
export type Face = "up" | "down"

/** The space between the last Number card of a line and its first Modifier card, over the gap of the row, in world units: none while the line holds only one kind */
export const modifierSpace = (numbers: number, modifiers: number, line: Pick<Line, "scale">): number => (numbers > 0 && modifiers > 0 ? CARD.width * line.scale * LAYOUT_SETTINGS.modifierGap : 0)

/**
 * The slots of a line, in the frame of its seat: its `numbers` Number cards (the Special Number cards with them) in the order they came, then its `modifiers` Modifier cards in the order they came, on the right of the Number cards, a little apart
 * (`modifierGap`), in the same row and never over another card (the owner, 2026-12-06). The row is centred on x = 0, the first card on the left, each card a hair higher than the one before so that the ones that overlap never fight for a pixel, and
 * it draws its cards closer, over one another, when it does not fit the room the line may take, the space before the Modifier cards kept. A long row of the viewer's moves to the left as much as the button at its right end needs (`end`).
 */
export function linePoses(numbers: number, modifiers: number, line: LineRoom, face: Face = "up"): Pose[] {
  const n = numbers + modifiers
  const apart = modifierSpace(numbers, modifiers, line)
  const gap = lineGap(n, { scale: line.scale, width: line.width - (line.end ?? 0) }, apart)
  const x = aside(CARD.width * line.scale + Math.max(0, n - 1) * gap + apart, line)
  return row(n, { gap, rise: 0.012, scale: line.scale, face }).map((pose, i) => {
    pose.position.x += x + (i < numbers ? 0 : apart) - apart / 2
    return pose
  })
}

/** How far beyond the middle of the Number cards, away from the middle of the table, the cards set aside lie, in the frame of the seat */
const heldZ = (line: Pick<Line, "scale">): number => CARD.height * line.scale * LAYOUT_SETTINGS.heldDrop

/** The cards a Flip Four sets aside: four at the most, the cards it flips */
const HELD_MAX = 4

/** The slots of the cards a Flip Four sets aside, in the frame of their seat: a row beyond the line, on the side of the player, away from the middle of the table, where the plate is not. The cards are the size of those of the line and spread as they do */
export const heldPoses = (n: number, line: Pick<Line, "scale" | "width">): Pose[] => row(n, { gap: lineGap(n, line), z: heldZ(line), rise: 0.012, scale: line.scale })

/**
 * The box of the row of a line at the room it may take (`width`, all of it by default), in the frame of the seat: the Number cards and the Modifier cards on their right, what the plate stands above (the `above` of the seat), so that the plate does
 * not move as cards come. Flip 7's `cardsBox`
 */
export const cardsBox = (line: Pick<Line, "scale" | "width">, width: number = line.width): TableBox => boxOfRect({ x: 0, z: 0, width, depth: CARD.height * line.scale })

/** The box of the cards of a line as they lie (`linePoses`), in the frame of the seat; for a line with no card, the place of the card that would come first, in the middle of the row */
export function lyingBox(numbers: number, modifiers: number, line: LineRoom): TableBox {
  const [half, depth] = [(CARD.width * line.scale) / 2, (CARD.height * line.scale) / 2]
  const xs = linePoses(numbers, modifiers, line).map((pose) => pose.position.x)
  if (xs.length === 0) xs.push(0)
  return { minX: Math.min(...xs) - half, maxX: Math.max(...xs) + half, minZ: -depth, maxZ: depth }
}

/** The box of the cards set aside, four at the most side by side, in the frame of the seat */
export const heldBox = (line: Pick<Line, "scale" | "width">): TableBox =>
  boxOfRect({ x: 0, z: heldZ(line), width: Math.min(line.width, CARD.width * line.scale * (1 + (HELD_MAX - 1) * LAYOUT_SETTINGS.gap)), depth: CARD.height * line.scale })

/**
 * The box of the plate of a seat, in its frame: the kit's plate, which stands on the side of the line that faces the middle of the table, just above its row (`cardsBox`), centred on it, clear of it by `plateGap`. It stays there whatever the line
 * holds: a Modifier card lies on the right of the Number cards, so no row comes between the name and the cards (Flip 7's `plateBox`)
 */
export const plateBox = (line: Pick<Line, "scale" | "width">): TableBox => plateBoxOf(plateAbove(cardsBox(line)))

/**
 * The room the turn crown of a plate takes on the table beyond the plate, in the frame of its seat: the crown stands up from the far edge of the avatar, centred over it as the camera sees it (`crownSize`, `crownGap` of the kit's `SEAT_SETTINGS`),
 * and hides about as much of the table behind it as it is tall. The box of the plate does not hold it (`plateBoxOf`): the viewer's crown rises toward the middle of the table, where the piles lie with the count under the draw pile
 */
export function crownBox(line: Pick<Line, "scale" | "width">): TableBox {
  const S = SEAT_SETTINGS
  const plate = plateAbove(cardsBox(line))
  const box = plateBox(line)
  return { minX: box.minX, maxX: box.maxX, minZ: plate.z - S.avatarSize / 2 - S.crownGap - S.crownSize, maxZ: box.minZ }
}

/** The room the light of a choice leaves round what it goes round, in world units: a little more than the gap between two cards of a row */
export const LIGHT_ROOM = 0.22

/** A box grown by `room` on every side */
const roomed = (box: TableBox, room: number): TableBox => ({ minX: box.minX - room, maxX: box.maxX + room, minZ: box.minZ - room, maxZ: box.maxZ + room })

/**
 * The box the light of a player that can be chosen goes round (`ZoneGlow` of the kit), in the frame of their seat: their plate and their cards as they lie, the cards a Flip Four set aside included, with a little room round them (`LIGHT_ROOM`), never
 * past their area (`area`, the box their `Hotspot` stands on, which holds the room their cards may take). A player with no card has their plate and the place of their first card in it
 */
export function playerLightBox(line: Line, cards: { numbers: number; modifiers: number; held: number }, area: TableBox): TableBox {
  const parts = [plateBox(line), lyingBox(cards.numbers, cards.modifiers, line)]
  if (cards.held > 0) parts.push({ ...lyingBox(cards.held, 0, line), minZ: heldBox(line).minZ, maxZ: heldBox(line).maxZ })
  const box = roomed(joinBoxes(parts)!, LIGHT_ROOM)
  return { minX: Math.max(box.minX, area.minX), maxX: Math.min(box.maxX, area.maxX), minZ: Math.max(box.minZ, area.minZ), maxZ: Math.min(box.maxZ, area.maxZ) }
}

/**
 * The box the light of a line whose cards can be chosen one by one goes round (a Steal, a Discard, a Swap: `ZoneGlow` of the kit), in the frame of the seat: its cards as they lie, with a little room round them (`LIGHT_ROOM`). The plate is left out,
 * since a card is pressed, not the player
 */
export const choiceLineBox = (numbers: number, modifiers: number, line: Pick<Line, "scale" | "width">): TableBox => roomed(lyingBox(numbers, modifiers, line), LIGHT_ROOM)

/** The corners of a box of the frame of a seat, on the table */
const shapeOf = (box: TableBox, line: Pick<Line, "at" | "yaw">): Quad => cornersOfBox(box, frameOf(line))

/** Where the draw pile and the discard pile lie: either side of the middle of the table, the draw pile on the left. */
export function pilePlaces(): { deck: Place; discard: Place } {
  const R = LAYOUT_SETTINGS
  return { deck: { x: -R.pilesX, z: R.pilesZ }, discard: { x: R.pilesX, z: R.pilesZ } }
}

/** The gap between a pile and the card a player holds, between the piles */
export const FLOOR = { gap: 0.3 }

export type Pad = { x: number; z: number; width: number; depth: number }

export type FloorPlan = {
  /** The card another player holds and chooses where it goes, face up between the two piles for everybody, the size of every card of the table (the viewer holds theirs at the bottom left of the screen) */
  card: Place & { scale: number }
  /** The whole strip between the piles, for the footprints */
  strip: Pad
}

/** The floor between the piles of a table of `chairs` chairs, whose piles are of the size of every card of the table. Stay lies beside the viewer's own cards (`lyingBox`), and the clock of the break deals the next round */
export function floorPlan(chairs: number = FULL_TABLE): FloorPlan {
  const scale = cardScaleOf(chairs)
  const { deck, discard } = pilePlaces()
  const cardWidth = CARD.width * scale
  const depth = CARD.height * scale
  const left = deck.x + cardWidth / 2
  const right = discard.x - cardWidth / 2
  return {
    card: { x: (left + right) / 2, z: deck.z, scale },
    strip: { x: (left + right) / 2, z: deck.z, width: right - left, depth },
  }
}

/**
 * How far the draw pile and the card between the piles lie to the right of their places while the discard pile has no card, which is a while of the first round: the two of them, with no discard pile beside them, lie centred on the table, and
 * when the first card reaches the discard pile they glide to their places (a `Glide` of the scene), as Flip 7's do. Shifted, they stay inside the room that the two piles and the strip keep clear of the seats (`fixedBoxes`), so the camera and the press
 * areas are as they are, which `layout.test.ts` holds.
 */
export function stripShift(): number {
  return LAYOUT_SETTINGS.pilesX / 2
}

/**
 * How far the count under the draw pile reaches past the edge of the pile, and the room the word over it (Hit) takes beyond its far edge, in world units: what the pile keeps clear on its two sides. The word stands up the screen from the far edge of
 * the pile, its arrow and its lettering a billboard, and a pile of cards is thick, which lifts it (Flip 7's numbers)
 */
const PILE_COUNT = 0.8
const PILE_WORD = 2.25

/**
 * What lies on the table that is not a seat, as the boxes the seats keep clear of, in the world: the strip between the piles (the card a player holds), the draw pile with its count under it and the word over it, and the discard pile. The piles of a
 * table of `chairs` chairs are of the size of every card of it.
 */
export function fixedBoxes(chairs: number = FULL_TABLE): { name: string; box: TableBox }[] {
  const scale = cardScaleOf(chairs)
  const { deck, discard } = pilePlaces()
  const { strip } = floorPlan(chairs)
  const half = (CARD.width * scale) / 2
  const depth = (CARD.height * scale) / 2
  return [
    { name: "strip", box: boxOfRect({ x: strip.x, z: strip.z, width: strip.width, depth: strip.depth }) },
    { name: "draw pile", box: { minX: deck.x - half, maxX: deck.x + half, minZ: deck.z - depth - PILE_WORD, maxZ: deck.z + depth + PILE_COUNT } },
    { name: "discard", box: { minX: discard.x - half, maxX: discard.x + half, minZ: discard.z - depth, maxZ: discard.z + depth } },
  ]
}

const WORLD: Spot = { x: 0, z: 0 }
const fixedShapes = (chairs: number): { name: string; shape: Quad }[] => fixedBoxes(chairs).map(({ name, box }) => ({ name, shape: cornersOfBox(box, WORLD) }))

/** How far a player's area reaches past their cards on every side when there is room, in world units: generous, so a click or a tap needs no aim. Each side stops short of whatever is there: the plate of another seat, a pile. */
export const ZONE_PADDING = 0.5

/** The widest an area gets, in world units: the viewer's line may spread across the whole front of the table, and an area as wide as that would be a band, not the place of a seat */
export const ZONE_MAX_WIDTH = 7

/**
 * The play area of a seat, in its frame: the room of its row (at the widest `ZONE_MAX_WIDTH`), the cards set aside when the box that holds them too is free of `avoid`, and the plate with the name, which stands just beyond the row. The plate is
 * inside: it is part of the area, so a press on the name counts.
 */
function playArea(line: Line, avoid: readonly Quad[], withHeld = true): TableBox {
  const R = LAYOUT_SETTINGS
  // with no padding left to give (`withHeld` false), the line counts at the room of a few cards: the room the line may take is wider than the cards that lie on it, and may reach the next seat's area
  const room = withHeld ? Math.min(line.width, ZONE_MAX_WIDTH) : Math.min(line.width, CARD.width * line.scale * (1 + 3 * R.gap))
  const own = cardsBox(line, room)
  const plate = plateBox(line)
  const withCards = withHeld ? joinBoxes([own, heldBox(line), plate])! : joinBoxes([own, plate])!
  return avoid.some((shape) => polygonsOverlap(shapeOf(withCards, line), shape)) ? joinBoxes([own, plate])! : withCards
}

/**
 * The area of every seat, by id, for a table of `chairs` chairs in which the lines lie as `placed` says: ONE area per player that the viewer presses to play the card they hold on them, their play area (`playArea`: the cards, the plate with the name
 * inside it) and a generous padding all round (`ZONE_PADDING`), a press anywhere in it counting. Each side of the padding stops short of whatever the area keeps clear of, the plates of the other seats and the piles, and where two areas overlap the
 * padding of both gives back until they only touch (`growAreas` of the table kit); with no padding left an area narrows along its line, never below its plate. Flip 7's.
 */
export function zones(placed: ReadonlyMap<string, Line>, chairs: number = FULL_TABLE): Map<string, Area> {
  const plates = plateShapes(placed)
  const ids = [...placed.keys()]
  const fixed = fixedShapes(chairs).map(({ shape }) => shape)
  const seeds = new Map<string, AreaSeed>()
  for (const [id, line] of placed) {
    // what an area keeps clear of: the plates of the other seats, which are theirs, and the piles
    const avoid = [...ids.filter((other) => other !== id).map((other) => plates.get(other)!), ...fixed]
    seeds.set(id, { frame: frameOf(line), core: (share) => playArea(line, avoid, share > 0.3), avoid, plate: plateBox(line) })
  }
  return growAreas(seeds, ZONE_PADDING)
}

/**
 * How high the plane that takes the press of a player's area lies, at a table whose cards are `cardScale` of the game's and rise `lift` of their height under the pointer (`hoverLift` of the game's `CardLook`): just above the highest such a card rises,
 * a spring's overshoot included, and never below the kit's own height (`HOTSPOT_HIT_Y`). A card that rose above the plane would take the pointer from the area it lies in, and the light of the area would go out and come back as the pointer crosses it
 */
export const areaHitY = (cardScale: number, lift: number): number => Math.max(HOTSPOT_HIT_Y, RESTING_HEIGHT + 1.15 * lift * CARD.height * cardScale + 0.02)

/** The plate of every seat on the table, by id, as the shape it covers */
const plateShapes = (placed: ReadonlyMap<string, Line>): Map<string, Quad> => new Map([...placed].map(([id, line]) => [id, shapeOf(plateBox(line), line)] as const))

/** The area of every seat of a table of `n` players, in turn order from the viewer (the first is the viewer's), for the tests that keep them apart from each other and from the piles */
export function zoneAreas(n: number, seated = true): Area[] {
  const ids = Array.from({ length: n }, (_, i) => String(i))
  const viewer = seated ? "0" : null
  const all = zones(lines(seatSpots(ids, viewer), viewer), chairsOf(n, seated))
  return ids.map((id) => all.get(id)!)
}

/**
 * Where things stand on a table of `n` players, as the shapes they cover on it: the plate of each seat and its line (a row of three cards for an opponent and of four for the viewer, or all the room the line may take when `full`), the draw pile
 * with its count and the word over it, the discard pile and the strip between the piles (the card a player holds). The viewer is the first seat; a spectator (`seated` false) has none.
 */
export function tableShapes(n: number, full = false, seated = true): { name: string; shape: Quad }[] {
  const R = LAYOUT_SETTINGS
  const ids = Array.from({ length: n }, (_, i) => String(i))
  const viewer = seated ? "0" : null
  const placed = lines(seatSpots(ids, viewer), viewer)
  const out: { name: string; shape: Quad }[] = []
  for (const id of ids) {
    const line = placed.get(id)!
    out.push({ name: `plate of seat ${id}`, shape: shapeOf(plateBox(line), line) })
    const nominal = CARD.width * line.scale * (1 + (id === viewer ? 3 : 2) * R.gap)
    out.push({ name: `line of seat ${id}`, shape: shapeOf(cardsBox(line, full ? line.width : Math.min(nominal, line.width)), line) })
  }
  return [...out, ...fixedShapes(chairsOf(n, seated))]
}

/** The cards set aside of every seat of a table of `n` players, as the shapes they cover on it, in turn order from the viewer: four of them, the most there are, spread as the line spreads. They are not always there, so they are not in `tableShapes`, but nothing else may lie where they do */
export function heldShapes(n: number, seated = true): { name: string; shape: Quad }[] {
  const ids = Array.from({ length: n }, (_, i) => String(i))
  const viewer = seated ? "0" : null
  const placed = lines(seatSpots(ids, viewer), viewer)
  return ids.map((id) => ({ name: `cards set aside of seat ${id}`, shape: shapeOf(heldBox(placed.get(id)!), placed.get(id)!) }))
}

/**
 * What the camera centres the window on (`fitCamera`): the corners of each shape of the table (`tableShapes`) at their nominal sizes. A longer line, Modifier cards on the right of its Number cards, spreads, and may reach farther than this.
 */
export const seenQuads = (n: number, seated = true): Quad[] => tableShapes(n, false, seated).map(({ shape }) => shape)

/**
 * What the camera has to have in the window too, without it weighing on the centre (`fitCamera`): the areas that the viewer presses to play a card on a player (`zoneAreas`), which reach a little past the plates and must never lie under a box of the
 * platform, and the cards set aside of every seat (`heldShapes`), wherever they would lie, so that the cards a Flip Four sets aside are never cut by the window, whatever the size of the table.
 */
export const reachQuads = (n: number, seated = true): Quad[] => [...zoneAreas(n, seated).map(cornersOfArea), ...heldShapes(n, seated).map(({ shape }) => shape)]

/** Everything the camera has to bring into the window, what is seen and what is reached */
export const tableQuads = (n: number, seated = true): Quad[] => [...seenQuads(n, seated), ...reachQuads(n, seated)]

/** The turn of a text that would be more than a quarter turn from upright, back by half a turn: a sticker is never read upside down */
export function uprightYaw(yaw: number): number {
  const turn = Math.atan2(Math.sin(yaw), Math.cos(yaw))
  return Math.abs(turn) <= Math.PI / 2 + 1e-9 ? turn : turn - Math.sign(turn) * Math.PI
}

/** Where a sticker lies, in world units: its centre, its width, the turn that makes it read upright from the viewer's side and the lean that makes it look thumped down by a hand */
export type StickerPlace = Place & { width: number; yaw: number; tilt: number }

/** How wide each sticker is, in cards of the line it lies by (a card is `CARD.width` wide, times the scale of the line) */
const STICKER_CARDS = { bust: 2.6, bonus: 3.4 }

/**
 * The two stickers of a seat, Flip 7's. The BUST! stamp lies across the middle of the row of the Number cards, over its cards turned face down. The "+15 point bonus" badge lies on the side of the line away from the middle of the table, on the edge of
 * its cards (on their middle it would hide the cards it celebrates, and the plate stands on the other side). Both read upright from the viewer's side whoever's line they lie by (`uprightYaw`) and grow and shrink with the line. `bustAspect` and
 * `bonusAspect` are the width over the height of the two pictures.
 */
export function stickerPlaces(line: Line, bustAspect: number, bonusAspect: number): { bust: StickerPlace; bonus: StickerPlace } {
  const card = CARD.width * line.scale
  const yaw = uprightYaw(line.yaw)
  const bonusWidth = STICKER_CARDS.bonus * card
  const lift = (CARD.height * line.scale) / 2 + bonusWidth / bonusAspect / 3
  const bonus = pointInFrame(frameOf(line), { x: 0, z: lift })
  return {
    bust: { x: line.at.x, z: line.at.z, width: STICKER_CARDS.bust * card, yaw, tilt: -0.16 },
    bonus: { x: bonus.x, z: bonus.z, width: bonusWidth, yaw, tilt: 0.1 },
  }
}

/** Where the cards are dealt from: above the draw pile where it lies (`shift`, how far it is moved from its place, `stripShift` or none), face down, the size of every card of a table of `chairs` chairs. */
export function dealtFrom(chairs: number = FULL_TABLE, shift = 0): Pose {
  const { deck } = pilePlaces()
  return onTable(deck.x + shift, deck.z, { y: 1.6, face: "down", scale: cardScaleOf(chairs) })
}

/** Where the card another player holds lies, between the piles: face up for everybody, a little above the table, the size of every card of a table of `chairs` chairs, in the frame of the group that glides with the draw pile */
export const heldCardPose = (chairs: number = FULL_TABLE): Pose => {
  const { card } = floorPlan(chairs)
  return onTable(card.x, card.z, { y: 0.05, scale: card.scale })
}

/**
 * How the viewer holds the card they play, at the bottom left of the screen (`ScreenHand`): the kit's hand, a little smaller, since it is one card at a time and the seats at the viewer's sides come down to the foot of the window at a full table.
 */
export const HAND_SETTINGS: ScreenHandSettings = { ...SCREEN_HAND_SETTINGS, size: 0.5 }
