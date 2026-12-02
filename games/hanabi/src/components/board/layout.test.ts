import { boxesOverlap, cornersOfBox, inFrame, pointInFrame, polygonsOverlap, type Pose, type TableBox } from "@pbgo/table"
import { Vector3 } from "three"
import { describe, expect, it } from "vitest"
import {
  burstPlace,
  CARD,
  chairsOf,
  deckPlace,
  discardBox,
  discardPoses,
  discardStep,
  fireworkPoses,
  fireworksBox,
  HAND_MAX,
  handPoses,
  handScaleOf,
  LAYOUT_SETTINGS,
  matPlace,
  MIDDLE,
  middleBoxes,
  middleCard,
  mistakesPlace,
  quadOf,
  seats,
  tableLines,
  tokenPlaces,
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
  it("is a row of faces turned to be read from the middle of the table: the top of each card points at its holder", () => {
    for (const pose of handPoses(5, 3)) {
      const top = topOf(pose)
      // in the frame of the seat, +z is toward its holder
      expect(top.z).toBeGreaterThan(0.99)
    }
  })

  it("reads from its left end as it is seen from the middle: the first card of the row lies on the reader's left, which is the holder's right", () => {
    const poses = handPoses(5, 3)
    const xs = poses.map((pose) => pose.position.x)
    // the reader looks toward +z: their left is +x
    expect(xs).toEqual([...xs].sort((a, b) => b - a))
    // seen across the table (the seat across turns its frame half a turn), the first card is on the viewer's left on the screen
    const across = seats(ids(2), "p0").get("p1")!
    const placed = poses.map((pose) => inFrame(across, pose).position.x)
    expect(placed).toEqual([...placed].sort((a, b) => a - b))
  })

  it("never lays two cards over one another: the faces are what the others read", () => {
    for (const chairs of [2, 3, 4, 5, 6]) {
      const poses = handPoses(HAND_MAX, chairs)
      const width = CARD.width * handScaleOf(chairs)
      for (let i = 1; i < poses.length; i++) expect(Math.abs(poses[i]!.position.x - poses[i - 1]!.position.x), `${chairs} chairs`).toBeGreaterThan(width)
    }
  })

  it("stands a card its holder shifted out of line toward its holder, the others in line", () => {
    const lying = handPoses(4, 4)
    const shifted = handPoses(4, 4, [false, true, false, false])
    expect(shifted[1]!.position.z).toBeGreaterThan(lying[1]!.position.z + 0.05)
    for (const i of [0, 2, 3]) expect(shifted[i]!.position.z).toBeCloseTo(lying[i]!.position.z, 9)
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

  it("lays the five fireworks in five columns side by side on the mat, the 1 at the top and each card a hair lower and higher than the one before", () => {
    const mat = matPlace()
    for (let column = 0; column < 5; column++) {
      const poses = fireworkPoses(column, 5)
      for (const [i, pose] of poses.entries()) {
        expect(Math.abs(pose.position.x - mat.x) + card.width / 2, `column ${column}`).toBeLessThan(mat.width / 2)
        if (i > 0) {
          expect(pose.position.z).toBeGreaterThan(poses[i - 1]!.position.z)
          expect(pose.position.y).toBeGreaterThan(poses[i - 1]!.position.y)
        }
      }
      if (column > 0) expect(fireworkPoses(column, 1)[0]!.position.x - fireworkPoses(column - 1, 1)[0]!.position.x).toBeGreaterThan(card.width)
    }
    // the fireworks and their bursts lie on the mat
    const box = fireworksBox()
    expect(box.minZ).toBeGreaterThan(mat.z - mat.depth / 2)
    expect(box.maxZ).toBeLessThan(mat.z + mat.depth / 2)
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

  it("lays the discard pile in a column for each colour, the value of every card in sight, within its room even when the ten cards of a colour are all in it", () => {
    expect(discardStep([1, 2, 0, 1, 3])).toBe(MIDDLE.discard.stepMax)
    expect(discardStep([10, 0, 0, 0, 0])).toBeGreaterThanOrEqual(MIDDLE.discard.stepMin)
    for (const counts of [[1, 0, 0, 0, 0], [3, 3, 3, 3, 3], [7, 6, 5, 4, 3], [10, 10, 10, 10, 10]]) {
      const poses = discardPoses(counts)
      expect(poses).toHaveLength(counts.reduce((sum, count) => sum + count, 0))
      const box = discardBox()
      for (const pose of poses) {
        expect(pose.position.z + card.height / 2, `${counts}`).toBeLessThanOrEqual(box.maxZ + 0.02)
        expect(pose.position.z - card.height / 2).toBeGreaterThanOrEqual(box.minZ - 1e-9)
      }
    }
  })

  it("keeps the draw pile, the blue tokens, the Error tiles, the mat and the discard pile clear of one another", () => {
    const [mat, deck, tokens, mistakes, discard] = middleBoxes()
    const boxes = { mat: mat!, deck: deck!, tokens: tokens!, mistakes: mistakes!, discard: discard! }
    const names = Object.keys(boxes) as (keyof typeof boxes)[]
    for (const [i, a] of names.entries()) for (const b of names.slice(i + 1)) expect(boxesOverlap(boxes[a], boxes[b]), `${a} and ${b}`).toBe(false)
  })

  it("lays the eight blue tokens in two rows of four that do not touch, under the draw pile, and the Error tiles under them", () => {
    const places = tokenPlaces()
    expect(places).toHaveLength(8)
    for (const [i, a] of places.entries()) for (const b of places.slice(i + 1)) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(MIDDLE.left.token)
    expect(places[0]!.z).toBeGreaterThan(deckPlace().z)
    expect(mistakesPlace().z).toBeGreaterThan(places[7]!.z)
  })
})
