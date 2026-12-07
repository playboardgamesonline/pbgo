import { boxesOverlap, cornersOfBox, inFrame, pointInFrame, polygonsOverlap, type Pose, type TableBox } from "@pbgo/table"
import { Vector3 } from "three"
import { describe, expect, it } from "vitest"
import {
  burstPlace,
  CARD,
  clueSpot,
  chairsOf,
  deckPlace,
  discardPoses,
  discardPlace,
  fireworkPoses,
  fireworksBox,
  HAND_MAX,
  handPoses,
  handScaleOf,
  LAYOUT_SETTINGS,
  MIDDLE,
  middleBoxes,
  middleCard,
  mistakesPlace,
  quadOf,
  seats,
  tableLines,
  tokenSpot,
  tokenStack,
} from "./layout"

const ids = (count: number) => Array.from({ length: count }, (_, i) => `p${i}`)

/** Every table the board must hold: two to five players with the viewer seated, and a spectator's view of each (a full table of five has a sixth chair for the spectator's empty one) */
const TABLES = [...[2, 3, 4, 5].map((count) => ({ count, seated: true })), ...[2, 3, 4, 5].map((count) => ({ count, seated: false }))]
const where = ({ count, seated }: { count: number; seated: boolean }) => `${count} players${seated ? "" : ", spectator"}`

/** The corners of a box of the world */
const world = (box: TableBox) => cornersOfBox(box, { x: 0, z: 0, yaw: 0 })

/** Where the top of a card lying in `pose` points, on the table: its own up, turned with it */
const topOf = (pose: Pose) => new Vector3(0, 1, 0).applyQuaternion(pose.quaternion)

describe("the seats of the table", () => {
  it("put the viewer in front and the others on the ring in turn order, the turn passing to the viewer's left", () => {
    const ring = seats(ids(4), "p0")
    expect(ring.get("p0")).toMatchObject({ x: 0, z: LAYOUT_SETTINGS.viewerZ, yaw: 0 })
    expect(ring.get("p1")!.x).toBeLessThan(0)
    expect(ring.get("p3")!.x).toBeGreaterThan(0)
    expect(ring.get("p2")!.x).toBeCloseTo(0, 6)
    expect(ring.get("p2")!.z).toBeLessThan(0)
  })

  it("seat a spectator as at a table of one more player, nobody in the viewer's chair", () => {
    for (const count of [2, 3, 4, 5]) {
      const spectator = [...seats(ids(count), null).values()]
      expect(spectator).toHaveLength(count)
      expect(spectator.every((seat) => seat.z < LAYOUT_SETTINGS.viewerZ)).toBe(true)
    }
  })

  it("turn every seat toward the middle: the top of its frame, its least z, points at it", () => {
    for (const table of TABLES) {
      for (const [id, seat] of seats(ids(table.count), table.seated ? "p0" : null)) {
        if (seat.x === 0 && seat.z > 0) continue
        const top = pointInFrame({ x: 0, z: 0, yaw: seat.yaw }, { x: 0, z: -1 })
        const length = Math.hypot(seat.x, seat.z)
        expect(top.x * (-seat.x / length) + top.z * (-seat.z / length), `${id}, ${where(table)}`).toBeCloseTo(1, 9)
      }
    }
  })
})

describe("the hand of another player", () => {
  it("is held up, its faces turned to the middle of the table at every seat: each card stands, leaning back a little toward its holder", () => {
    for (const table of TABLES) {
      for (const seat of seats(ids(table.count), table.seated ? "p0" : null).values()) {
        for (const pose of handPoses(5, 3, [], seat)) {
          const placed = inFrame(seat, pose)
          // the face of a card is its +z: in the world it looks at the middle of the table, a little up
          const facing = new Vector3(0, 0, 1).applyQuaternion(placed.quaternion)
          const length = Math.hypot(seat.x, seat.z)
          expect(facing.x * (-seat.x / length) + facing.z * (-seat.z / length), where(table)).toBeGreaterThan(0.8)
          expect(facing.y).toBeGreaterThan(0)
          expect(topOf(placed).y).toBeGreaterThan(0.8)
        }
      }
    }
  })

  it("reads from its left end as it is seen from the middle: across the table, the first card is on the viewer's left", () => {
    const across = seats(ids(2), "p0").get("p1")!
    const xs = handPoses(5, 2, [], across).map((pose) => inFrame(across, pose).position.x)
    expect(xs).toEqual([...xs].sort((a, b) => a - b))
  })

  it("never lays two cards over one another: the faces are what the others read", () => {
    for (const chairs of [2, 3, 4, 5, 6]) {
      const poses = handPoses(HAND_MAX, chairs)
      const width = CARD.width * handScaleOf(chairs)
      for (let i = 1; i < poses.length; i++) expect(Math.abs(poses[i]!.position.x - poses[i - 1]!.position.x), `${chairs} chairs`).toBeGreaterThan(width)
    }
  })

  it("stands a card its holder shifted out of line above the others, the others in line", () => {
    const level = handPoses(4, 4)
    const shifted = handPoses(4, 4, [false, true, false, false])
    expect(shifted[1]!.position.y).toBeGreaterThan(level[1]!.position.y + 0.05)
    for (const i of [0, 2, 3]) expect(shifted[i]!.position.y).toBeCloseTo(level[i]!.position.y, 9)
  })

  it("has bigger cards at a small table than at a full one", () => {
    expect(handScaleOf(2)).toBeGreaterThan(handScaleOf(5))
    expect(handScaleOf(6)).toBe(handScaleOf(5))
  })
})

describe("the line of every player", () => {
  it("stands each plate on the middle's side of the cards of its player, clear of them", () => {
    for (const table of TABLES) {
      for (const line of tableLines(table.count, table.seated)) {
        if (line.viewer) continue
        expect(line.plateBox.maxZ, where(table)).toBeLessThan(line.hand.minZ)
      }
    }
  })

  it("lays no plate, hand or press area of a player over another player's, nor over the middle of the table", () => {
    for (const table of TABLES) {
      const lines = tableLines(table.count, table.seated)
      const shapes = lines.map((line) => ({ line, plate: quadOf(line.plateBox, line.seat), hand: line.viewer ? null : quadOf(line.hand, line.seat), press: quadOf(line.press, line.seat) }))
      for (const [i, a] of shapes.entries()) {
        for (const box of middleBoxes()) {
          const middle = world(box)
          expect(polygonsOverlap(a.plate, middle), `plate ${i} over the middle, ${where(table)}`).toBe(false)
          if (a.hand) expect(polygonsOverlap(a.hand, middle), `hand ${i} over the middle, ${where(table)}`).toBe(false)
          if (!a.line.viewer) expect(polygonsOverlap(a.press, middle), `press area ${i} over the middle, ${where(table)}`).toBe(false)
        }
        for (const [j, b] of shapes.entries()) {
          if (j <= i) continue
          expect(polygonsOverlap(a.plate, b.plate), `plates ${i} and ${j}, ${where(table)}`).toBe(false)
          if (a.hand && b.hand) expect(polygonsOverlap(a.hand, b.hand), `hands ${i} and ${j}, ${where(table)}`).toBe(false)
          if (!a.line.viewer && !b.line.viewer) expect(polygonsOverlap(a.press, b.press), `press areas ${i} and ${j}, ${where(table)}`).toBe(false)
        }
      }
    }
  })

  it("holds the cards and the plate of a player in the area a press of them counts in", () => {
    for (const line of tableLines(5)) {
      if (line.viewer) continue
      expect(line.press.minX).toBeLessThanOrEqual(Math.min(line.hand.minX, line.plateBox.minX))
      expect(line.press.maxX).toBeGreaterThanOrEqual(Math.max(line.hand.maxX, line.plateBox.maxX))
      expect(line.press.minZ).toBeLessThanOrEqual(line.plateBox.minZ)
      expect(line.press.maxZ).toBeGreaterThanOrEqual(line.hand.maxZ)
    }
  })

  it("gives a spectator's table one chair more, and the same lines to every seat", () => {
    expect(chairsOf(3, false)).toBe(4)
    expect(tableLines(3, false).every((line) => !line.viewer)).toBe(true)
  })
})

describe("the middle of the table", () => {
  const card = middleCard()

  it("lays the five fireworks in five columns side by side at the top, the 1 at the top and each card a hair lower and higher than the one before", () => {
    for (let column = 0; column < 5; column++) {
      const poses = fireworkPoses(column, 5)
      for (const [i, pose] of poses.entries()) {
        if (i > 0) {
          expect(pose.position.z).toBeGreaterThan(poses[i - 1]!.position.z)
          expect(pose.position.y).toBeGreaterThan(poses[i - 1]!.position.y)
        }
      }
      if (column > 0) expect(fireworkPoses(column, 1)[0]!.position.x - fireworkPoses(column - 1, 1)[0]!.position.x).toBeGreaterThan(card.width)
    }
  })

  it("lays the burst of a firework above its column, inside the fireworks' area", () => {
    const box = fireworksBox()
    for (let column = 0; column < 5; column++) {
      const burst = burstPlace(column)
      expect(burst.x).toBeCloseTo(fireworkPoses(column, 1)[0]!.position.x, 9)
      expect(burst.z - burst.width / 2).toBeGreaterThanOrEqual(box.minZ - 1e-9)
      expect(burst.z).toBeLessThan(MIDDLE.fireworks.top)
    }
  })

  it("stacks the discard pile on the right of the draw pile, the last card on top", () => {
    const poses = discardPoses(6)
    expect(discardPlace().x).toBeGreaterThan(deckPlace().x + card.width)
    expect(discardPlace().z).toBeCloseTo(deckPlace().z, 9)
    for (let i = 1; i < poses.length; i++) {
      expect(poses[i]!.position.y).toBeGreaterThan(poses[i - 1]!.position.y)
      expect(poses[i]!.position.x).toBeCloseTo(poses[0]!.position.x, 9)
    }
  })

  it("keeps the fireworks, the discard pile, the Error tiles, the draw pile and the blue tokens clear of one another", () => {
    const [fireworks, discard, mistakes, deck, tokens] = middleBoxes()
    const boxes = { fireworks: fireworks!, discard: discard!, mistakes: mistakes!, deck: deck!, tokens: tokens! }
    const names = Object.keys(boxes) as (keyof typeof boxes)[]
    for (const [i, a] of names.entries()) for (const b of names.slice(i + 1)) expect(boxesOverlap(boxes[a], boxes[b]), `${a} and ${b}`).toBe(false)
  })

  it("lays the Error tiles at the top of the column, the tokens under them, and the draw pile at its foot with the discard pile on its right", () => {
    expect(mistakesPlace().z).toBeLessThan(tokenStack().z)
    expect(tokenStack().z).toBeLessThan(deckPlace().z)
    expect(discardPlace().x).toBeGreaterThan(deckPlace().x + card.width)
  })

  it("stacks the tokens in the lid, and lays the ones taken out on its right, each in a place of its own, none on another", () => {
    const h = 0.05
    for (let clues = 0; clues <= 8; clues++) {
      const spots = Array.from({ length: 8 }, (_, i) => tokenSpot(i, clues, h))
      const lid = spots.filter((spot) => spot.inLid)
      const out = spots.filter((spot) => !spot.inLid)
      expect(lid).toHaveLength(clues)
      expect(new Set(lid.map((spot) => spot.y)).size).toBe(lid.length)
      for (const spot of out) {
        expect(spot.y).toBe(0)
        expect(spot.x).toBeGreaterThan(tokenStack().x + MIDDLE.left.token)
      }
      for (const [i, a] of out.entries()) for (const b of out.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(MIDDLE.left.token)
    }
    // a token given leaves the top of the stack, and the others taken out keep their places
    expect(tokenSpot(5, 6, h).inLid).toBe(true)
    expect(tokenSpot(5, 5, h).inLid).toBe(false)
    expect(tokenSpot(7, 5, h)).toEqual(tokenSpot(7, 4, h))
  })
})

describe("the panel of a piece of information", () => {
  it("stands next to the teammate and covers no other player's cards or plate, at every table", () => {
    for (const n of [2, 3, 4, 5]) {
      const all = tableLines(n)
      for (const line of all.filter((l) => !l.viewer)) {
        const { covers } = clueSpot(line, all)
        for (const other of all) {
          if (other.viewer) continue
          const corners = quadOf(other.hand, other.seat)
          const box = { minX: Math.min(...corners.map((c) => c.x)), maxX: Math.max(...corners.map((c) => c.x)), minZ: Math.min(...corners.map((c) => c.z)), maxZ: Math.max(...corners.map((c) => c.z)) }
          const hits = box.minX < covers.maxX && covers.minX < box.maxX && box.minZ < covers.maxZ && covers.minZ < box.maxZ
          expect(hits, `${n} players, panel of seat ${all.indexOf(line)} over the hand of seat ${all.indexOf(other)}`).toBe(false)
        }
      }
    }
  })
})
