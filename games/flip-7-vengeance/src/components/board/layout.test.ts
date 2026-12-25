import { byPlayers, chairsOf, cornersOfArea, cornersOfBox, HOTSPOT_HIT_Y, hotspotOf, lineActionPlace, polygonsOverlap, type Quad, RESTING_HEIGHT, SEAT_ARCS, SEAT_SETTINGS, seatAt, type TableBox } from "@pbgo/table"
import { describe, expect, it } from "vitest"
import {
  areaHitY,
  CARD,
  cardScaleOf,
  cardsBox,
  choiceLineBox,
  crownBox,
  dealtFrom,
  fixedBoxes,
  FLOOR,
  floorPlan,
  frameOf,
  heldBox,
  heldCardPose,
  heldPoses,
  heldShapes,
  LAYOUT_SETTINGS,
  LIGHT_ROOM,
  lineGap,
  linePoses,
  lines,
  lyingBox,
  modifierSpace,
  pilePlaces,
  plateBox,
  playerLightBox,
  seatSpots,
  stripShift,
  TABLE_PLAYERS,
  tableQuads,
  tableShapes,
  viewerZOf,
  zoneAreas,
  zones,
} from "./layout"

const ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`)
const SIZES = [3, 4, 5, 6, 7, 8]

/** The setups a table is checked in: the viewer seated, and a spectator with no seat */
const SETUPS = [true, false]

describe("the arrangement of the seats", () => {
  it("puts the seats at the owner's angles, the kit's `SEAT_ARCS`: the first opponent at its angle for the table, the last at its mirror, the others evenly between", () => {
    const R = LAYOUT_SETTINGS
    for (const n of SIZES) {
      const spots = [...seatSpots(ids(n), "p0").values()]
      const [rx, rz] = [byPlayers(n, [R.radiusX3, R.radiusX8], TABLE_PLAYERS), byPlayers(n, [R.radiusZ3, R.radiusZ8], TABLE_PLAYERS)]
      const first = SEAT_ARCS[n]!
      spots.slice(1).forEach((spot, k) => {
        const expected = seatAt(first + (k / (n - 2)) * (360 - 2 * first), rx, rz)
        expect(spot.x, `${n} players, seat ${k + 1}`).toBeCloseTo(expected.x, 9)
        expect(spot.z, `${n} players, seat ${k + 1}`).toBeCloseTo(expected.z, 9)
      })
    }
  })

  it("makes the opponents mirror each other across the axis of the viewer", () => {
    for (const n of SIZES) {
      const spots = [...seatSpots(ids(n), "p0").values()]
      for (let i = 1; i < n; i++) {
        expect(spots[i]!.x, `${n} players, seats ${i} and ${n - i}`).toBeCloseTo(-spots[n - i]!.x)
        expect(spots[i]!.z, `${n} players, seats ${i} and ${n - i}`).toBeCloseTo(spots[n - i]!.z)
      }
    }
  })
})

describe("the cards that lie on the table", () => {
  it("are all of one size, as at a real table: the Number cards and the Modifier cards of every line, the cards set aside, the draw pile, the discard pile, the card a player holds, and the cards dealt", () => {
    const failures: string[] = []
    for (const seated of SETUPS) {
      for (const n of SIZES) {
        const chairs = chairsOf(n, seated)
        const scale = cardScaleOf(chairs)
        const label = `${n} players${seated ? "" : ", spectator"}`
        const viewer = seated ? "p0" : null
        for (const [id, line] of lines(seatSpots(ids(n), viewer), viewer)) {
          if (line.scale !== scale) failures.push(`${label}: the line of ${id} is at ${line.scale}, not ${scale}`)
          for (const pose of linePoses(6, 3, line)) if (pose.scale !== scale) failures.push(`${label}: a card of the line of ${id} is at ${pose.scale}`)
          for (const pose of heldPoses(4, line)) if (pose.scale !== scale) failures.push(`${label}: a card set aside by ${id} is at ${pose.scale}`)
        }
        if (floorPlan(chairs).card.scale !== scale) failures.push(`${label}: the card a player holds is at ${floorPlan(chairs).card.scale}`)
        if (heldCardPose(chairs).scale !== scale) failures.push(`${label}: the card a player holds is laid at ${heldCardPose(chairs).scale}`)
        if (dealtFrom(chairs).scale !== scale) failures.push(`${label}: the cards are dealt at ${dealtFrom(chairs).scale}`)
        // the piles are as wide as a card of the table, and the strip between them is measured from them
        const [strip, deck, discard] = fixedBoxes(chairs)
        for (const pile of [deck!, discard!]) if (Math.abs(pile.box.maxX - pile.box.minX - CARD.width * scale) > 1e-9) failures.push(`${label}: the ${pile.name} is not as wide as a card`)
        if (Math.abs(floorPlan(chairs).strip.width - (strip!.box.maxX - strip!.box.minX)) > 1e-9) failures.push(`${label}: the strip is not the one between the piles`)
      }
    }
    expect(failures).toEqual([])
  })

  it("are smaller as the table fills, from the table of three to the table of eight, a spectator's one with its extra chair included", () => {
    let before = Infinity
    for (let chairs = TABLE_PLAYERS[0]; chairs <= TABLE_PLAYERS[1] + 1; chairs++) {
      expect(cardScaleOf(chairs), `${chairs} chairs`).toBeLessThanOrEqual(before + 1e-9)
      before = cardScaleOf(chairs)
    }
    expect(cardScaleOf(3)).toBeCloseTo(LAYOUT_SETTINGS.cardScale3, 9)
    expect(cardScaleOf(8)).toBeCloseTo(LAYOUT_SETTINGS.cardScale8, 9)
    expect(cardScaleOf(8)).toBeLessThan(cardScaleOf(3))
  })

  it("are laid for the chairs of the table, one more for a spectator, who has none in front", () => {
    expect(chairsOf(5)).toBe(5)
    expect(chairsOf(5, false)).toBe(6)
    expect(cardScaleOf(chairsOf(5, false))).toBeLessThan(cardScaleOf(chairsOf(5)))
  })
})

describe("the seats", () => {
  it("put the viewer in front, upright, and give every other seat the yaw that turns it to face the middle", () => {
    for (const n of SIZES) {
      const spots = seatSpots(ids(n), "p1")
      expect(spots.size, `${n} players`).toBe(n)
      expect(spots.get("p1"), `${n} players: the viewer`).toMatchObject({ x: 0, yaw: 0 })
      expect(spots.get("p1")!.z).toBeGreaterThan(0)
      for (const [id, spot] of spots) {
        if (id === "p1") continue
        // a face-up card's top edge points along -z at yaw 0; turned by the yaw it points at the middle of the table, as a seated player reads it
        const top = { x: -Math.sin(spot.yaw), z: -Math.cos(spot.yaw) }
        const toMiddle = { x: -spot.x / Math.hypot(spot.x, spot.z), z: -spot.z / Math.hypot(spot.x, spot.z) }
        expect(top.x, `${n} players: ${id}`).toBeCloseTo(toMiddle.x)
        expect(top.z, `${n} players: ${id}`).toBeCloseTo(toMiddle.z)
      }
    }
  })

  it("stand in the upper corners for three and a half turn round the table for four", () => {
    const at = (n: number) => [...seatSpots(ids(n), "p0").values()]
    const [, left3, right3] = at(3)
    expect(left3!.x).toBeLessThan(0)
    expect(right3!.x).toBeGreaterThan(0)
    expect(left3!.z).toBeLessThan(0)
    expect(right3!.z).toBeLessThan(0)
    const [, left, top, right] = at(4)
    expect(left!.yaw).toBeCloseTo(-Math.PI / 2)
    expect(right!.yaw).toBeCloseTo(Math.PI / 2)
    expect(Math.abs(top!.yaw)).toBeCloseTo(Math.PI)
  })

  it("go round on both sides, whatever the size of the table, and make the turn pass to the viewer's left", () => {
    for (const n of SIZES) {
      const spots = seatSpots(ids(n), "p0")
      const xs = [...spots.values()].slice(1).map((spot) => spot.x)
      expect(xs.some((x) => x < -1), `${n} players: left`).toBe(true)
      expect(xs.some((x) => x > 1), `${n} players: right`).toBe(true)
      expect(spots.get("p1")!.x, `${n} players`).toBeLessThan(0)
      expect(spots.get(`p${n - 1}`)!.x, `${n} players`).toBeGreaterThan(0)
    }
  })

  it("seat a spectator, who has no seat, with nobody in front", () => {
    for (const n of SIZES) {
      const spots = [...seatSpots(ids(n), null).values()]
      expect(spots.some((spot) => Math.abs(spot.x) < 1e-6 && spot.z > 0)).toBe(false)
      expect(new Set(spots.map((spot) => spot.x.toFixed(3) + spot.z.toFixed(3))).size).toBe(n)
    }
  })
})

describe("the lines of the players", () => {
  it("give every player one, the viewer's in front of them, nearer them at a fuller table, and as wide as the room the seats beside it leave", () => {
    for (const n of SIZES) {
      const all = lines(seatSpots(ids(n), "p0"), "p0")
      expect([...all.keys()].sort()).toEqual(ids(n).sort())
      expect(all.get("p0")!.at.z).toBe(viewerZOf(n))
      expect(all.get("p0")!.yaw).toBe(0)
      expect(all.get("p0")!.width, `${n} players`).toBeLessThanOrEqual(LAYOUT_SETTINGS.viewerWidth)
      expect(all.get("p0")!.width, `${n} players`).toBeGreaterThanOrEqual(CARD.width * all.get("p0")!.scale * 4)
    }
    expect(viewerZOf(8)).toBeGreaterThanOrEqual(viewerZOf(3))
  })

  it("keep the room of the button of Stay at the right of the viewer's cards, however many they are", () => {
    for (const n of SIZES) {
      const line = lines(seatSpots(ids(n), "p0"), "p0").get("p0")!
      for (let cards = 0; cards <= 12; cards++) {
        const box = lyingBox(cards, 0, line)
        const button = lineActionPlace(box)
        expect(button.x + button.size / 2, `${n} players, ${cards} cards`).toBeLessThanOrEqual(line.width / 2 + 1e-6)
        expect(box.minX, `${n} players, ${cards} cards`).toBeGreaterThanOrEqual(-line.width / 2 - 1e-6)
      }
    }
  })

  it("keep an opponent's on its seat, turned to face the middle as its player does", () => {
    for (const n of SIZES) {
      const spots = seatSpots(ids(n), "p0")
      for (const [id, line] of lines(spots, "p0")) {
        if (id === "p0") continue
        expect(line.at, `${n} players: ${id}`).toEqual({ x: spots.get(id)!.x, z: spots.get(id)!.z })
        expect(line.yaw, `${n} players: ${id}`).toBe(spots.get(id)!.yaw)
        expect(frameOf(line), `${n} players: ${id}`).toEqual(spots.get(id))
      }
    }
  })

  it("never run into each other, nor into a plate or a pile, even when every line takes all the room it may: no two shapes of the table overlap, at every size of table, for a player and for a spectator", () => {
    const failures: string[] = []
    for (const seated of SETUPS) {
      for (const n of SIZES) {
        const shapes = tableShapes(n, true, seated)
        for (let i = 0; i < shapes.length; i++) {
          for (let j = i + 1; j < shapes.length; j++) if (polygonsOverlap(shapes[i]!.shape, shapes[j]!.shape)) failures.push(`${n} players${seated ? "" : ", spectator"}: ${shapes[i]!.name} and ${shapes[j]!.name}`)
        }
      }
    }
    expect(failures).toEqual([])
  })

  it("give an opponent a room for a few cards at least, however full the table", () => {
    for (const n of SIZES) for (const [id, line] of lines(seatSpots(ids(n), "p0"), "p0")) if (id !== "p0") expect(line.width, `${n} players: ${id}`).toBeGreaterThanOrEqual(CARD.width * line.scale * 2.5)
  })
})

describe("the line of a player", () => {
  const line = { at: { x: 0, z: 4 }, yaw: 0, scale: 0.8, width: 12 }
  const card = CARD.width * line.scale

  it("lays the Modifier cards on the right of the Number cards, in the same row, a little apart, never above them nor over another card (the owner, 2026-12-06)", () => {
    const poses = linePoses(3, 2, line)
    const [numbers, modifiers] = [poses.slice(0, 3), poses.slice(3)]
    // one row: every card lies at the same depth of the frame of the seat, none toward the middle of the table
    for (const pose of poses) expect(pose.position.z).toBeCloseTo(0)
    // the Modifier cards come after the Number cards, on their right
    for (const modifier of modifiers) for (const number of numbers) expect(modifier.position.x).toBeGreaterThan(number.position.x)
    // no card lies over another while the row fits its room
    for (let i = 1; i < poses.length; i++) expect(poses[i]!.position.x - poses[i - 1]!.position.x).toBeGreaterThanOrEqual(card - 1e-9)
    // a little apart: the space before the first Modifier card is the gap of the row and the space of `modifierGap`
    const gap = numbers[1]!.position.x - numbers[0]!.position.x
    expect(modifiers[0]!.position.x - numbers[2]!.position.x).toBeCloseTo(gap + card * LAYOUT_SETTINGS.modifierGap)
    expect(modifiers[1]!.position.x - modifiers[0]!.position.x).toBeCloseTo(gap)
    expect(modifierSpace(3, 2, line)).toBeGreaterThan(0)
  })

  it("is the Number cards alone, or the Modifier cards alone, with no space, while the line holds only one kind", () => {
    expect(linePoses(3, 0, line).map((pose) => pose.position.x)).toEqual(linePoses(0, 3, line).map((pose) => pose.position.x))
    expect(modifierSpace(3, 0, line)).toBe(0)
    expect(modifierSpace(0, 2, line)).toBe(0)
  })

  it("is centred on the axis of the seat, the space before the Modifier cards included", () => {
    for (const [numbers, modifiers] of [
      [1, 0],
      [4, 1],
      [2, 3],
      [7, 6],
    ] as const) {
      const xs = linePoses(numbers, modifiers, line).map((pose) => pose.position.x)
      expect(Math.min(...xs) + Math.max(...xs), `${numbers} and ${modifiers}`).toBeCloseTo(0)
    }
  })

  it("draws its cards closer, over one another, when it does not fit its room, and keeps the space before the Modifier cards", () => {
    const narrow = { ...line, width: card * 5 }
    const poses = linePoses(7, 3, narrow)
    const xs = poses.map((pose) => pose.position.x)
    const gap = xs[1]! - xs[0]!
    expect(gap).toBeLessThan(card)
    expect(xs[7]! - xs[6]!).toBeCloseTo(gap + modifierSpace(7, 3, narrow))
    // the whole row, the last card included, is no wider than the room it has
    expect(xs.at(-1)! - xs[0]! + card).toBeLessThanOrEqual(narrow.width + 1e-9)
  })

  it("lies face down, every card of it, for a player who busted (open point 20)", () => {
    const down = linePoses(2, 1, line, "down")
    const up = linePoses(2, 1, line)
    down.forEach((pose, i) => expect(pose.quaternion.angleTo(up[i]!.quaternion)).toBeCloseTo(Math.PI))
  })
})

describe("the plates", () => {
  const placed = (n: number, seated = true) => {
    const viewer = seated ? "p0" : null
    return lines(seatSpots(ids(n), viewer), viewer)
  }

  it("stand on the side of the line that faces the middle of the table, at every seat and the viewer's too: just above its row in the frame of the seat, centred on the axis of the seat", () => {
    for (const seated of SETUPS) {
      for (const n of SIZES) {
        for (const [id, line] of placed(n, seated)) {
          const plate = plateBox(line)
          expect(plate.maxZ, `${n} players: ${id}`).toBeLessThanOrEqual(cardsBox(line).minZ + 1e-9)
          // the plate is centred on the axis of the seat, like the line
          expect((plate.minX + plate.maxX) / 2, `${n} players: ${id}`).toBeCloseTo(0)
        }
      }
    }
  })

  it("stay just above the cards whatever the line holds: a Modifier card lies on the right of the Number cards, so no row comes between the name and the cards and the plate never moves", () => {
    for (const n of SIZES) {
      for (const [id, line] of placed(n)) expect(cardsBox(line).minZ - plateBox(line).maxZ, `${n} players: ${id}`).toBeCloseTo(SEAT_SETTINGS.plateGap)
    }
  })

  it("lie nearer to the middle of the table than their line, for every seat", () => {
    for (const n of SIZES) {
      for (const [id, line] of placed(n)) {
        const frame = frameOf(line)
        const box = plateBox(line)
        // the middle of the plate on the table
        const x = frame.x + ((box.minX + box.maxX) / 2) * Math.cos(frame.yaw) + ((box.minZ + box.maxZ) / 2) * Math.sin(frame.yaw)
        const z = frame.z - ((box.minX + box.maxX) / 2) * Math.sin(frame.yaw) + ((box.minZ + box.maxZ) / 2) * Math.cos(frame.yaw)
        expect(Math.hypot(x, z), `${n} players: ${id}`).toBeLessThan(Math.hypot(frame.x, frame.z))
      }
    }
  })
})

describe("a row of cards", () => {
  const line = { scale: 1, width: 10 }
  const widest = CARD.width * LAYOUT_SETTINGS.gap

  it("spreads at the widest gap while it fits", () => {
    expect(lineGap(1, line)).toBe(widest)
    expect(lineGap(4, line)).toBeCloseTo(widest)
  })

  it("draws its cards closer, over one another, when it does not fit", () => {
    const gap = lineGap(12, line)
    expect(gap).toBeLessThan(widest)
    // the whole row, the last card included, is no wider than the room it has
    expect(gap * 11 + CARD.width).toBeLessThanOrEqual(line.width + 1e-9)
  })

  it("never goes closer than the closest gap, so that the figure of each card can be read", () => {
    expect(lineGap(14, { scale: 0.62, width: 1.2 })).toBeCloseTo(CARD.width * 0.62 * LAYOUT_SETTINGS.closest)
  })

  it("is a row centred on its seat, the first card on the left and each one a hair above the one before", () => {
    const poses = linePoses(5, 0, line)
    expect(poses).toHaveLength(5)
    expect(poses.map((pose) => pose.position.x).reduce((sum, x) => sum + x, 0)).toBeCloseTo(0)
    for (let i = 1; i < poses.length; i++) {
      expect(poses[i]!.position.x).toBeGreaterThan(poses[i - 1]!.position.x)
      expect(poses[i]!.position.y).toBeGreaterThan(poses[i - 1]!.position.y)
    }
    expect(poses.every((pose) => pose.scale === 1)).toBe(true)
  })

  it("is nothing for no card", () => {
    expect(linePoses(0, 0, line)).toEqual([])
  })
})

describe("the cards a Flip Four sets aside", () => {
  const line = { at: { x: 2, z: -2.6 }, yaw: Math.PI, scale: 0.62, width: 2.8 }

  it("lie beyond their line, on the side of the player, away from the middle of the table, where the plate is not", () => {
    const poses = heldPoses(4, line)
    expect(poses).toHaveLength(4)
    // in the frame of the seat, whose least z is toward the middle: beyond the line is a greater z
    for (const pose of poses) expect(pose.position.z).toBeGreaterThan(cardsBox(line).maxZ)
    expect(heldBox(line).minZ).toBeGreaterThanOrEqual(cardsBox(line).maxZ)
    expect(plateBox(line).maxZ).toBeLessThan(heldBox(line).minZ)
  })

  it("are the size of the cards of the line, in a row of their own that never lies over it", () => {
    const poses = heldPoses(4, line)
    expect(poses.every((pose) => pose.scale === line.scale)).toBe(true)
    expect(heldBox(line).maxZ - heldBox(line).minZ).toBeCloseTo(CARD.height * line.scale)
    expect(heldBox(line).minZ).toBeGreaterThanOrEqual(cardsBox(line).maxZ - 1e-9)
  })

  it("spread as the cards of the line do: closer, over one another, when the room of the line is narrow, and never wider than it", () => {
    for (const width of [2.2, 2.8, 6]) {
      const narrow = { ...line, width }
      const xs = heldPoses(4, narrow).map((pose) => pose.position.x)
      const card = CARD.width * line.scale
      expect(xs[3]! - xs[0]! + card, `width ${width}`).toBeLessThanOrEqual(Math.max(width, card * (1 + 3 * LAYOUT_SETTINGS.closest)) + 1e-9)
      expect(heldBox(narrow).maxX - heldBox(narrow).minX, `width ${width}`).toBeLessThanOrEqual(width + 1e-9)
    }
  })

  it("lie clear of everything else on the table, at every table, a spectator's too: the lines, the plates, the piles and the cards set aside by the other seats", () => {
    const failures: string[] = []
    for (const seated of SETUPS) {
      for (const n of SIZES) {
        const held = heldShapes(n, seated)
        const others = tableShapes(n, true, seated)
        held.forEach((own, i) => {
          for (const { name, shape } of others) if (polygonsOverlap(own.shape, shape)) failures.push(`${n} players${seated ? "" : ", spectator"}: ${own.name} and the ${name}`)
          for (const other of held.slice(i + 1)) if (polygonsOverlap(own.shape, other.shape)) failures.push(`${n} players${seated ? "" : ", spectator"}: ${own.name} and ${other.name}`)
        })
      }
    }
    expect(failures).toEqual([])
  })
})

describe("the middle of the table", () => {
  const { deck, discard } = pilePlaces()
  /** The tables the middle is laid for: every chairs count of a seated table, and a spectator's extra chair */
  const CHAIRS = [3, 4, 5, 6, 7, 8, 9]

  it("has the draw pile on the left and the discard pile on the right, either side of the middle, on one line", () => {
    expect(deck.x).toBeLessThan(0)
    expect(discard.x).toBeGreaterThan(0)
    expect(deck.x + discard.x).toBeCloseTo(0)
    expect(deck.z).toBe(discard.z)
  })

  it("lays the card a player holds between the piles, one gap at least from each, at every table", () => {
    for (const chairs of CHAIRS) {
      const plan = floorPlan(chairs)
      const half = (CARD.width * cardScaleOf(chairs)) / 2
      expect(plan.card.x, `${chairs} chairs`).toBeCloseTo(0)
      expect(plan.card.z, `${chairs} chairs`).toBe(deck.z)
      expect(plan.card.x - half - (deck.x + half), `${chairs} chairs`).toBeGreaterThanOrEqual(FLOOR.gap - 1e-9)
      expect(discard.x - half - (plan.card.x + half), `${chairs} chairs`).toBeGreaterThanOrEqual(FLOOR.gap - 1e-9)
    }
  })

  it("keeps the room for the count under the draw pile and for the word over it", () => {
    for (const chairs of CHAIRS) {
      const [strip, deckBox] = fixedBoxes(chairs)
      const half = (CARD.height * cardScaleOf(chairs)) / 2
      expect(strip!.name).toBe("strip")
      expect(deckBox!.name).toBe("draw pile")
      expect(deckBox!.box.maxZ, `${chairs} chairs`).toBeGreaterThan(deck.z + half + 0.5)
      expect(deckBox!.box.minZ, `${chairs} chairs`).toBeLessThan(deck.z - half - 1)
    }
  })

  it("lies clear of the viewer's line and of the plate above it, in the middle band", () => {
    for (const n of SIZES) {
      const plan = floorPlan(chairsOf(n))
      const line = lines(seatSpots(ids(n), "p0"), "p0").get("p0")!
      // the plate of the viewer in the world (their frame is the world's), at the room kept for it
      expect(plan.strip.z + plan.strip.depth / 2, `${n} players`).toBeLessThan(line.at.z + plateBox(line).minZ)
    }
  })
})

describe("the draw pile while the discard pile has no card", () => {
  const { deck } = pilePlaces()
  const CHAIRS = [3, 4, 5, 6, 7, 8, 9]

  it("lies with the card between the piles centred on the table, half the way between the piles to the right", () => {
    const shift = stripShift()
    expect(shift).toBeCloseTo(LAYOUT_SETTINGS.pilesX / 2)
    for (const chairs of CHAIRS) {
      const half = (CARD.width * cardScaleOf(chairs)) / 2
      const left = deck.x + shift - half
      const right = floorPlan(chairs).card.x + shift + half
      expect((left + right) / 2, `${chairs} chairs`).toBeCloseTo(0)
    }
  })

  it("keeps the draw pile and the card inside the room that the two piles and the strip keep clear of the seats", () => {
    for (const chairs of CHAIRS) {
      const shift = stripShift()
      const [, , discardBox] = fixedBoxes(chairs)
      const half = (CARD.width * cardScaleOf(chairs)) / 2
      expect(floorPlan(chairs).card.x + shift + half, `${chairs} chairs`).toBeLessThanOrEqual(discardBox!.box.maxX + 1e-9)
    }
  })

  it("lies clear of every plate, line, card set aside and press area at every table, a spectator's included, with the count under the draw pile and the word over it", () => {
    const failures: string[] = []
    for (const seated of SETUPS) {
      for (const n of SIZES) {
        const chairs = chairsOf(n, seated)
        const shift = stripShift()
        const [strip, pileBox] = fixedBoxes(chairs)
        const moved = [strip!, pileBox!].map(({ name, box }) => ({ name: `${name} shifted`, shape: cornersOfBox({ minX: box.minX + shift, maxX: box.maxX + shift, minZ: box.minZ, maxZ: box.maxZ }, { x: 0, z: 0 }) }))
        const others = [
          ...tableShapes(n, true, seated).filter(({ name }) => name.startsWith("plate") || name.startsWith("line")),
          ...heldShapes(n, seated),
          ...zoneAreas(n, seated).map((area, i) => ({ name: `area of seat ${i}`, shape: cornersOfArea(area) })),
        ]
        for (const a of moved) for (const b of others) if (polygonsOverlap(a.shape, b.shape)) failures.push(`${n} players${seated ? "" : ", spectator"}: the ${a.name} overlaps the ${b.name}`)
      }
    }
    expect(failures).toEqual([])
  })

  it("keeps the turn crown of the viewer's plate, which rises toward the middle of the table, clear of the piles, the count under the draw pile and the word over it and the card between them, shifted or not, at every table", () => {
    const failures: string[] = []
    for (const n of SIZES) {
      const chairs = chairsOf(n)
      const line = lines(seatSpots(ids(n), "p0"), "p0").get("p0")!
      const crown = cornersOfBox(crownBox(line), frameOf(line))
      for (const shift of [0, stripShift()]) {
        for (const { name, box } of fixedBoxes(chairs)) {
          const moved = name === "discard" ? box : { ...box, minX: box.minX + shift, maxX: box.maxX + shift }
          if (polygonsOverlap(crown, cornersOfBox(moved, { x: 0, z: 0 }), 0.1)) failures.push(`${n} players, shift ${shift}: the crown and the ${name}`)
        }
      }
    }
    expect(failures).toEqual([])
  })

  it("deals from above the draw pile where it lies: the shift moves the place the cards come from, and no shift leaves it", () => {
    for (const chairs of CHAIRS) {
      const shift = stripShift()
      expect(dealtFrom(chairs, shift).position.x, `${chairs} chairs`).toBeCloseTo(deck.x + shift)
      expect(dealtFrom(chairs).position.x, `${chairs} chairs`).toBeCloseTo(deck.x)
      expect(dealtFrom(chairs, shift).position.z, `${chairs} chairs`).toBe(deck.z)
    }
  })
})

describe("the areas the viewer presses to play a card on a player", () => {
  const setup = (n: number, seated: boolean) => {
    const viewer = seated ? "0" : null
    const names = Array.from({ length: n }, (_, i) => String(i))
    const placed = lines(seatSpots(names, viewer), viewer)
    const areas = zoneAreas(n, seated)
    return names.map((id, i) => ({ id, area: areas[i]!, line: placed.get(id)! }))
  }
  const shapeOf = ({ frame, box }: ReturnType<typeof setup>[number]["area"]): Quad => {
    const { at, width, depth } = hotspotOf({ frame, box })
    const [c, s] = [Math.cos(at.yaw ?? 0), Math.sin(at.yaw ?? 0)]
    return [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([a, b]) => ({ x: at.x + (a! * width * c) / 2 + (b! * depth * s) / 2, z: at.z - (a! * width * s) / 2 + (b! * depth * c) / 2 }))
  }

  it("never overlap each other, from 3 to 8 players, for a player and for a spectator", () => {
    for (const seated of SETUPS) {
      for (const n of SIZES) {
        const all = setup(n, seated)
        all.forEach((a, i) => all.slice(i + 1).forEach((b) => expect(polygonsOverlap(shapeOf(a.area), shapeOf(b.area)), `${n} players, seated ${seated}: areas ${a.id} and ${b.id}`).toBe(false)))
      }
    }
  })

  it("never overlap the plate of another seat or the piles", () => {
    for (const seated of SETUPS) {
      for (const n of SIZES) {
        const all = setup(n, seated)
        const shapes = tableShapes(n, false, seated)
        const fixed = shapes.filter(({ name }) => !name.startsWith("line of") && !name.startsWith("plate of"))
        for (const { id, area } of all) {
          for (const other of all.filter((item) => item.id !== id)) {
            const plate = shapes.find(({ name }) => name === `plate of seat ${other.id}`)!
            expect(polygonsOverlap(shapeOf(area), plate.shape), `${n} players, seated ${seated}: area ${id} and the plate of ${other.id}`).toBe(false)
          }
          for (const { name, shape } of fixed) expect(polygonsOverlap(shapeOf(area), shape), `${n} players, seated ${seated}: area ${id} and the ${name}`).toBe(false)
        }
      }
    }
  })

  it("hold the plate of their seat, whole, and the cards of its line: one area for the play area and the name", () => {
    for (const seated of SETUPS) {
      for (const n of SIZES) {
        for (const { id, area, line } of setup(n, seated)) {
          const plate = plateBox(line)
          expect(area.box.minX, `${n} players, seated ${seated}, area ${id}: the plate`).toBeLessThanOrEqual(plate.minX + 1e-9)
          expect(area.box.maxX, `${n} players, seated ${seated}, area ${id}: the plate`).toBeGreaterThanOrEqual(plate.maxX - 1e-9)
          expect(area.box.minZ, `${n} players, seated ${seated}, area ${id}: the plate`).toBeLessThanOrEqual(plate.minZ + 1e-9)
          // a few cards of the line, at least
          const cards = cardsBox(line, Math.min(line.width, CARD.width * line.scale * 3))
          expect(area.box.minX, `${n} players, seated ${seated}, area ${id}: the cards`).toBeLessThanOrEqual(cards.minX + 1e-9)
          expect(area.box.maxX, `${n} players, seated ${seated}, area ${id}: the cards`).toBeGreaterThanOrEqual(cards.maxX - 1e-9)
          expect(area.box.maxZ, `${n} players, seated ${seated}, area ${id}: the cards`).toBeGreaterThanOrEqual(cards.maxZ - 1e-9)
        }
      }
    }
  })

  it("take a press on the name: the middle of the plate is inside the area", () => {
    for (const n of SIZES) {
      for (const { id, area, line } of setup(n, true)) {
        const plate = plateBox(line)
        const [x, z] = [(plate.minX + plate.maxX) / 2, (plate.minZ + plate.maxZ) / 2]
        expect(x >= area.box.minX && x <= area.box.maxX && z >= area.box.minZ && z <= area.box.maxZ, `${n} players, area ${id}`).toBe(true)
      }
    }
  })

  it("are big enough to hit: at least a card across on the short side", () => {
    for (const n of SIZES) for (const { id, area } of setup(n, true)) expect(Math.min(area.box.maxX - area.box.minX, area.box.maxZ - area.box.minZ), `${n} players, area ${id}`).toBeGreaterThan(CARD.width * 0.8)
  })
})

describe("the light of a player that can be chosen", () => {
  /** Whether a box holds another, both in the frame of a seat */
  const holds = (outer: TableBox, inner: TableBox) => outer.minX <= inner.minX + 1e-9 && outer.maxX >= inner.maxX - 1e-9 && outer.minZ <= inner.minZ + 1e-9 && outer.maxZ >= inner.maxZ - 1e-9
  const LINES: [number, number, number][] = [
    [0, 0, 0],
    [1, 0, 0],
    [3, 1, 0],
    [2, 2, 3],
  ]

  /** What of a box lies in another */
  const within = (box: TableBox, room: TableBox): TableBox => ({ minX: Math.max(box.minX, room.minX), maxX: Math.min(box.maxX, room.maxX), minZ: Math.max(box.minZ, room.minZ), maxZ: Math.min(box.maxZ, room.maxZ) })

  it("goes round their plate and their cards as they lie, the cards a Flip Four set aside included, as far as their area reaches, at every seat of every table, a spectator's too", () => {
    const failures: string[] = []
    for (const seated of SETUPS) {
      for (const n of SIZES) {
        const viewer = seated ? "p0" : null
        const placed = lines(seatSpots(ids(n), viewer), viewer)
        const areas = zones(placed, chairsOf(n, seated))
        for (const [id, line] of placed) {
          const area = areas.get(id)!.box
          for (const [numbers, modifiers, held] of LINES) {
            const label = `${n} players${seated ? "" : ", spectator"}, ${id}, ${numbers} + ${modifiers} cards, ${held} set aside`
            const box = playerLightBox(line, { numbers, modifiers, held }, area)
            // the area holds the plate whole, so the light does too
            if (!holds(box, plateBox(line))) failures.push(`${label}: the plate`)
            if (!holds(box, within(lyingBox(numbers, modifiers, line), area))) failures.push(`${label}: the cards`)
            if (held > 0 && !holds(box, within({ ...lyingBox(held, 0, line), minZ: heldBox(line).minZ, maxZ: heldBox(line).maxZ }, area))) failures.push(`${label}: the cards set aside`)
          }
        }
      }
    }
    expect(failures).toEqual([])
  })

  it("holds every card of a line at a table with room for it", () => {
    for (const [id, line] of lines(seatSpots(ids(3), "p0"), "p0")) {
      const area = zones(lines(seatSpots(ids(3), "p0"), "p0"), 3).get(id)!.box
      expect(holds(playerLightBox(line, { numbers: 3, modifiers: 1, held: 0 }, area), lyingBox(3, 1, line)), id).toBe(true)
    }
  })

  it("never lies past the area that is pressed, so that two players' lights never meet", () => {
    for (const seated of SETUPS) {
      for (const n of SIZES) {
        const viewer = seated ? "p0" : null
        const placed = lines(seatSpots(ids(n), viewer), viewer)
        const areas = zones(placed, chairsOf(n, seated))
        for (const [id, line] of placed) for (const [numbers, modifiers, held] of LINES) expect(holds(areas.get(id)!.box, playerLightBox(line, { numbers, modifiers, held }, areas.get(id)!.box)), `${n} players, ${id}`).toBe(true)
      }
    }
  })

  it("lights a player with no card yet round their plate and the place of their first card, in the middle of their line", () => {
    const line = lines(seatSpots(ids(3), "p0"), "p0").get("p1")!
    const first = lyingBox(0, 0, line)
    expect(first.maxX - first.minX).toBeCloseTo(CARD.width * line.scale)
    expect((first.minX + first.maxX) / 2).toBeCloseTo(0)
    expect(first.maxZ - first.minZ).toBeCloseTo(CARD.height * line.scale)
  })
})

describe("the light of a line whose cards can be chosen one by one (a Steal, a Discard, a Swap)", () => {
  it("goes round every card of the line as it lies, the Modifier cards on the right included, with a little room, and leaves the plate out, since a card is pressed and not the player", () => {
    for (const n of SIZES) {
      for (const [id, line] of lines(seatSpots(ids(n), "p0"), "p0")) {
        for (const [numbers, modifiers] of [
          [1, 0],
          [3, 2],
          [6, 1],
        ] as const) {
          const box = choiceLineBox(numbers, modifiers, line)
          const half = (CARD.width * line.scale) / 2
          for (const pose of linePoses(numbers, modifiers, line)) {
            expect(box.minX, `${n} players, ${id}`).toBeLessThan(pose.position.x - half)
            expect(box.maxX, `${n} players, ${id}`).toBeGreaterThan(pose.position.x + half)
          }
          expect(box.maxZ - box.minZ, `${n} players, ${id}`).toBeCloseTo(CARD.height * line.scale + 2 * LIGHT_ROOM)
          // the plate stands beyond it, toward the middle of the table
          expect(box.minZ, `${n} players, ${id}`).toBeGreaterThan(plateBox(line).minZ)
        }
      }
    }
  })
})

describe("the plane that takes the press of a player's area", () => {
  it("lies above the cards under it at every table, however high the pointer raises them (a fifth of their height in this game's look), so that a raised card never takes the pointer from its area, and never below the kit's own", () => {
    for (let chairs = TABLE_PLAYERS[0]; chairs <= TABLE_PLAYERS[1] + 1; chairs++) {
      const scale = cardScaleOf(chairs)
      const raised = RESTING_HEIGHT + 0.2 * CARD.height * scale
      expect(areaHitY(scale, 0.2), `${chairs} chairs`).toBeGreaterThan(raised * 1.1)
      expect(areaHitY(scale, 0.2), `${chairs} chairs`).toBeGreaterThanOrEqual(HOTSPOT_HIT_Y)
    }
    // a card that does not rise leaves the kit's height
    expect(areaHitY(cardScaleOf(3), 0)).toBe(HOTSPOT_HIT_Y)
  })
})


describe("the footprints of a table", () => {
  it("are the plate and the line of each seat, the two piles, the strip between them, and the area and the cards set aside of each seat, whatever the number of players", () => {
    for (const n of SIZES) expect(tableQuads(n), `${n} players`).toHaveLength(2 * n + 3 + 2 * n)
  })

  it("are four corners with some area between them", () => {
    for (const n of SIZES)
      for (const quad of tableQuads(n)) {
        expect(quad).toHaveLength(4)
        // the shoelace formula: a turned rectangle has the same area whichever way it is turned
        const area = Math.abs(quad.reduce((sum, corner, i) => sum + corner.x * quad[(i + 1) % 4]!.z - quad[(i + 1) % 4]!.x * corner.z, 0)) / 2
        expect(area, `${n} players`).toBeGreaterThan(0.5)
      }
  })

  it("put the viewer's plate above its line, toward the middle of the table", () => {
    for (const n of SIZES) {
      const [plate, line] = tableQuads(n)
      expect(Math.max(...plate!.map((corner) => corner.z)), `${n} players`).toBeLessThanOrEqual(Math.min(...line!.map((corner) => corner.z)) + 1e-9)
    }
  })
})
