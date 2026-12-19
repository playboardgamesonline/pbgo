import { boxesOverlap, cornersOfBox, inFrame, pointInFrame, polygonsOverlap, type Pose, type TableBox } from "@pbgo/table"
import { Vector3 } from "three"
import { describe, expect, it } from "vitest"
import {
  bonusPlace,
  burstPlace,
  CARD,
  clueSpot,
  chairsOf,
  deckPlace,
  discardPoses,
  discardPlace,
  fireworkPoses,
  fireworkX,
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
  tokenSlot,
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
  it("stands each plate clear of the cards of its player: the viewer's at the foot of their stand, another's on the middle's side of their cards", () => {
    for (const table of TABLES) {
      for (const line of tableLines(table.count, table.seated)) {
        expect(polygonsOverlap(line.plateQuad, quadOf(line.hand, line.seat)), where(table)).toBe(false)
        if (line.viewer) expect(line.plateBox.minZ, where(table)).toBeGreaterThan(line.over.maxZ)
        else expect(line.plateBox.maxZ, where(table)).toBeLessThan(line.hand.minZ)
      }
    }
  })

  it("lays no plate, hand or press area of a player over another player's, nor over the middle of the table", () => {
    for (const table of TABLES) {
      const lines = tableLines(table.count, table.seated)
      const shapes = lines.map((line) => ({ line, plate: line.plateQuad, hand: line.viewer ? null : quadOf(line.hand, line.seat), press: quadOf(line.press, line.seat) }))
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

  it("holds the cards of a player in the area a press of them counts in", () => {
    for (const line of tableLines(5)) {
      if (line.viewer) continue
      expect(line.press.minX).toBeLessThan(line.hand.minX)
      expect(line.press.maxX).toBeGreaterThan(line.hand.maxX)
      expect(line.press.minZ).toBeLessThan(line.hand.minZ)
      expect(line.press.maxZ).toBeGreaterThan(line.hand.maxZ)
    }
  })

  it("gives a spectator's table one chair more, and the same lines to every seat", () => {
    expect(chairsOf(3, false)).toBe(4)
    expect(tableLines(3, false).every((line) => !line.viewer)).toBe(true)
  })
})

describe("the middle of the table", () => {
  const card = middleCard()

  it("lays the five fireworks in five columns side by side at the top, each card right on the one before, square with it", () => {
    for (let column = 0; column < 5; column++) {
      const poses = fireworkPoses(column, 5)
      for (const [i, pose] of poses.entries()) {
        if (i > 0) {
          const below = poses[i - 1]!
          expect(pose.position.x).toBeCloseTo(below.position.x, 9)
          expect(pose.position.z).toBeCloseTo(below.position.z, 9)
          expect(pose.position.y).toBeGreaterThan(below.position.y)
          expect(pose.quaternion.angleTo(below.quaternion)).toBeCloseTo(0, 9)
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

  it("keeps the fireworks, the discard pile, the Error tiles, the draw pile, the blue tokens and the place of the 5 Flamboyants clear of one another", () => {
    const [fireworks, discard, mistakes, deck, tokens, bonus] = middleBoxes()
    const boxes = { fireworks: fireworks!, discard: discard!, mistakes: mistakes!, deck: deck!, tokens: tokens!, bonus: bonus! }
    const names = Object.keys(boxes) as (keyof typeof boxes)[]
    for (const [i, a] of names.entries()) for (const b of names.slice(i + 1)) expect(boxesOverlap(boxes[a], boxes[b]), `${a} and ${b}`).toBe(false)
  })

  it("centres the fireworks, and under them the tokens then the Error tiles; lays the piles on their left, the draw pile and the discard pile on its right level with the top of the fireworks, and the place of the 5 Flamboyants under them", () => {
    expect((fireworkX(0) + fireworkX(4)) / 2).toBeCloseTo(MIDDLE.x)
    expect((tokenSlot(0).x - MIDDLE.lower.token / 2 + mistakesPlace().x + mistakesPlace().width / 2) / 2).toBeCloseTo(MIDDLE.x)
    expect(discardPlace().x).toBeGreaterThan(deckPlace().x + card.width)
    expect(fireworkX(0)).toBeGreaterThan(discardPlace().x + card.width)
    expect(Math.abs(discardPlace().z - deckPlace().z)).toBeLessThan(1e-9)
    expect(deckPlace().z - card.height / 2).toBeCloseTo(MIDDLE.fireworks.top)
    expect(bonusPlace().z).toBeGreaterThan(deckPlace().z + card.height)
    const [fireworks] = middleBoxes()
    expect(tokenSlot(0).z).toBeGreaterThan(fireworks!.maxZ)
    expect(mistakesPlace().z).toBeGreaterThan(fireworks!.maxZ)
    expect(mistakesPlace().x - mistakesPlace().width / 2).toBeGreaterThan(tokenSlot(7).x + MIDDLE.lower.token / 2)
  })

  it("lays the eight tokens on eight slots, two rows of four, a token given leaving the last full slot empty", () => {
    for (let i = 1; i < 8; i++) if (i % 4) expect(tokenSlot(i).x - tokenSlot(i - 1).x).toBeGreaterThan(MIDDLE.lower.token)
    for (let i = 0; i < 4; i++) expect(tokenSlot(i + 4).z - tokenSlot(i).z).toBeGreaterThan(MIDDLE.lower.token)
    for (let clues = 0; clues <= 8; clues++) expect(Array.from({ length: 8 }, (_, i) => tokenSpot(i, clues)).filter((spot) => spot.there)).toHaveLength(clues)
    expect(tokenSpot(5, 6).there).toBe(true)
    expect(tokenSpot(5, 5).there).toBe(false)
  })
})

describe("the panel of a piece of information", () => {
  it("stands centred on the teammate's hand", () => {
    for (const n of [2, 3, 4, 5]) {
      for (const line of tableLines(n).filter((l) => !l.viewer)) {
        const spot = clueSpot(line)
        const middle = pointInFrame(line.seat, { x: (line.hand.minX + line.hand.maxX) / 2, z: (line.hand.minZ + line.hand.maxZ) / 2 })
        expect(spot.anchor).toBe("center")
        expect(Math.hypot(spot.x - middle.x, spot.z - middle.z), `${n} players`).toBeLessThan(1e-9)
      }
    }
  })
})
