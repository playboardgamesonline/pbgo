import { type Pose, polygonsOverlap } from "@pbgo/table"
import { describe, expect, it } from "vitest"
import {
  CARD,
  cardScaleOf,
  chairsOf,
  anglesOf,
  dealtFrom,
  lines,
  MIDDLE,
  middleOf,
  placePose,
  rolePose,
  rowFaces,
  rowPoses,
  seats,
  spreadPoses,
  TABLE_PLAYERS,
  tableLines,
  tableShapes,
  WIRES_MAX,
} from "./layout"

const ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`)
const SIZES = [4, 5, 6, 7, 8]
/** The setups a table is checked in: the viewer seated, and a spectator with no seat */
const SETUPS = [true, false]

const label = (n: number, seated: boolean) => `${n} players${seated ? "" : ", spectator"}`
const xOf = (pose: Pose) => pose.position.x
const zOf = (pose: Pose) => pose.position.z

describe("the arrangement of the seats", () => {
  it("spreads the chairs of every table the game plays, 4 to 8, and of a spectator's table of one more chair, evenly round the table: one for each chair but the viewer's, going round the far side from the viewer's left to their right", () => {
    for (let chairs = TABLE_PLAYERS[0]; chairs <= TABLE_PLAYERS[1] + 1; chairs++) {
      const angles = anglesOf(chairs)
      expect(angles, `${chairs} chairs`).toHaveLength(chairs - 1)
      // the same angle between any two chairs side by side, the viewer's included
      for (const [i, angle] of [0, ...angles, 360].entries()) if (i > 0) expect(angle - ([0, ...angles][i - 1] ?? 0), `${chairs} chairs`).toBeCloseTo(360 / chairs)
      // an odd number of opponents puts one straight across
      expect(angles.includes(180), `${chairs} chairs`).toBe((chairs - 1) % 2 === 1)
    }
  })

  it("shares an oval ring out by its length: the long sides hold more chairs than the ends, the same distance along the ring between any two neighbours, and four still sit at the four sides", () => {
    const along = (a: number, rx: number, rz: number) => {
      let length = 0
      for (let k = 0; k < 2000; k++) {
        const t = (((k + 0.5) / 2000) * a * Math.PI) / 180
        length += Math.hypot(rx * Math.cos(t), rz * Math.sin(t)) * ((a * Math.PI) / 180 / 2000)
      }
      return length
    }
    for (const chairs of [5, 6, 7, 8, 9]) {
      const angles = anglesOf(chairs, 10, 6)
      const lengths = [0, ...angles, 360].map((a) => along(a, 10, 6))
      for (let i = 1; i < lengths.length; i++) expect(lengths[i]! - lengths[i - 1]!, `${chairs} chairs`).toBeCloseTo(lengths.at(-1)! / chairs, 1)
    }
    // a wide ring: the first opponent of a table of eight sits along the long near side, nearer the viewer than on a round ring
    expect(anglesOf(8, 10, 6)[0]!).toBeLessThan(45)
    expect(anglesOf(4, 10, 6)).toEqual([90, 180, 270])
  })

  it("seats a table of four at the four sides: the viewer in front, the others at their left, across and at their right", () => {
    const [, left, across, right] = [...seats(ids(4), "p0").values()]
    expect(left!.z).toBeCloseTo(0)
    expect(left!.x).toBeLessThan(0)
    expect(across!.x).toBeCloseTo(0)
    expect(across!.z).toBeLessThan(0)
    expect(right!.z).toBeCloseTo(0)
    expect(right!.x).toBeCloseTo(-left!.x)
    expect(anglesOf(4)).toEqual([90, 180, 270])
  })

  it("puts the viewer in front and makes the opponents mirror each other across the axis of the viewer, for a player and for a spectator", () => {
    for (const n of SIZES) {
      const spots = [...seats(ids(n), "p0").values()]
      expect(spots[0]).toMatchObject({ x: 0, yaw: 0 })
      const watched = [...seats(ids(n), null).values()]
      expect(watched, `${n} players, spectator`).toHaveLength(n)
      for (let i = 0; i < n; i++) {
        expect(watched[i]!.x, `${n} players, spectator, seats ${i} and ${n - 1 - i}`).toBeCloseTo(-watched[n - 1 - i]!.x)
        expect(watched[i]!.z, `${n} players, spectator, seats ${i} and ${n - 1 - i}`).toBeCloseTo(watched[n - 1 - i]!.z)
      }
      for (let i = 1; i < n; i++) {
        expect(spots[i]!.x, `${n} players, seats ${i} and ${n - i}`).toBeCloseTo(-spots[n - i]!.x)
        expect(spots[i]!.z, `${n} players, seats ${i} and ${n - i}`).toBeCloseTo(spots[n - i]!.z)
      }
    }
  })

  it("seats the players clockwise from the viewer's left, as the turn of a real table goes", () => {
    for (const n of SIZES) {
      const spots = [...seats(ids(n), "p0").values()]
      // seat 1 is on the viewer's left, the last on their right
      expect(spots[1]!.x, `${n} players`).toBeLessThan(0)
      expect(spots[n - 1]!.x, `${n} players`).toBeGreaterThan(0)
    }
  })
})

describe("the cards that lie on the table", () => {
  it("are all of one size, as at a real table, smaller as it fills: the rows, the role cards, the wires cut, the defusing wires found and the card set aside", () => {
    let before = Infinity
    for (const n of SIZES) {
      const scale = cardScaleOf(chairsOf(n))
      expect(scale, `${n} players`).toBeLessThanOrEqual(before)
      before = scale
    }
    for (const seated of SETUPS) {
      for (const n of SIZES) {
        const chairs = chairsOf(n, seated)
        const scale = cardScaleOf(chairs)
        const middle = middleOf(n, chairs)
        const viewer = seated ? "p0" : null
        for (const [id, line] of lines(ids(n), viewer)) {
          expect(line.scale, `${label(n, seated)}: the line of ${id}`).toBe(scale)
          for (const pose of [...rowPoses(WIRES_MAX, line), ...rowFaces(2, line), rolePose(line, "up"), rolePose(line, "down")]) expect(pose.scale, `${label(n, seated)}: a card of ${id}`).toBe(scale)
        }
        for (const pose of [...middle.defusing, ...spreadPoses(31, middle), middle.aside, middle.asideUp, dealtFrom(chairs)]) expect(pose.scale, `${label(n, seated)}: a card of the middle`).toBe(scale)
      }
    }
  })

  it("lay a row in the places it was dealt to, the first on the left, face down until the end, when they are turned face up where they lie", () => {
    const line = tableLines(5)[2]!
    for (const places of [5, 4, 3, 2]) {
      const down = rowPoses(places, line)
      const up = rowFaces(places, line)
      expect(down).toHaveLength(places)
      for (let i = 1; i < places; i++) expect(xOf(down[i]!), `${places} places`).toBeGreaterThan(xOf(down[i - 1]!))
      for (let i = 0; i < places; i++) {
        expect(xOf(up[i]!)).toBeCloseTo(xOf(down[i]!))
        expect(zOf(up[i]!)).toBeCloseTo(zOf(down[i]!))
        // face down: the back to the sky; face up: the front
        expect(down[i]!.quaternion.angleTo(up[i]!.quaternion)).toBeCloseTo(Math.PI)
      }
    }
  })

  it("keep every place of a row in the room of the row, at every deal", () => {
    for (const seated of SETUPS) {
      for (const n of SIZES) {
        for (const line of tableLines(n, seated)) {
          for (const places of [5, 4, 3, 2]) {
            for (const pose of rowPoses(places, line)) {
              const half = (CARD.width * line.scale) / 2
              expect(xOf(pose) - half, label(n, seated)).toBeGreaterThanOrEqual(line.row.minX - 1e-9)
              expect(xOf(pose) + half, label(n, seated)).toBeLessThanOrEqual(line.row.maxX + 1e-9)
            }
          }
        }
      }
    }
  })

  it("send a wire cut from its place in the row: the world pose of a place is the slot of the row in the frame of the seat", () => {
    const line = tableLines(6)[3]!
    const pose = placePose(line, 4, 2)
    const slot = rowPoses(4, line)[2]!
    // the seat across is turned half a turn: what is on the right of its row, as its player reads it, is on the viewer's left
    expect(pose.position.x).toBeCloseTo(line.seat.x - xOf(slot))
    expect(pose.position.z).toBeCloseTo(line.seat.z - zOf(slot))
  })
})

describe("the middle of the table", () => {
  it("has one slot for each defusing wire in play, as many as there are players (p. 9), in one row on the far line, and the count at its right", () => {
    for (const n of SIZES) {
      const middle = middleOf(n)
      expect(middle.defusing, `${n} players`).toHaveLength(n)
      for (let i = 1; i < n; i++) expect(xOf(middle.defusing[i]!)).toBeGreaterThan(xOf(middle.defusing[i - 1]!))
      expect(middle.count.x).toBeGreaterThan(xOf(middle.defusing.at(-1)!))
      expect(middle.count.z).toBeCloseTo(zOf(middle.defusing[0]!))
    }
  })

  it("lays the other wires cut on the near line, oldest first from the left after the card set aside, side by side with the same clear space between any two while they fit, and keeps the longest line a game can make in its room", () => {
    for (const n of SIZES) {
      const middle = middleOf(n)
      const width = CARD.width * middle.scale
      const half = width / 2
      // at most every wire of a game but the defusing wires: 4n cuts, the safe wires and the bomb
      const most = 4 * n
      const spread = spreadPoses(most, middle)
      expect(zOf(spread[0]!)).toBeGreaterThan(zOf(middle.defusing[0]!))
      for (let i = 1; i < most; i++) expect(xOf(spread[i]!)).toBeGreaterThan(xOf(spread[i - 1]!))
      expect(xOf(spread.at(-1)!) + half, `${n} players`).toBeLessThanOrEqual(middle.spread.maxX + 1e-9)
      // a short line: a card's width and the clear space apart, never over one another
      const few = spreadPoses(3, middle)
      for (let i = 1; i < few.length; i++) expect(xOf(few[i]!) - xOf(few[i - 1]!), `${n} players`).toBeCloseTo(width * (1 + MIDDLE.clear))
      expect(xOf(few[0]!) - half, `${n} players`).toBeCloseTo(middle.spread.minX + middle.spread.first * middle.spread.pitch)
    }
  })

  it("lays the card set aside at 4 and 7 players in the first slot of the near line, one slot before the first wire cut", () => {
    for (const n of SIZES) {
      const middle = middleOf(n)
      expect(middle.spread.first, `${n} players`).toBe(n === 4 || n === 7 ? 1 : 0)
      expect(zOf(middle.aside)).toBeCloseTo(middle.spread.z)
      if (middle.spread.first) expect(xOf(spreadPoses(1, middle)[0]!) - xOf(middle.aside)).toBeCloseTo(middle.spread.pitch)
    }
  })

  it("starts its two lines at one left edge, with the defusing wires found the same distance apart as the wires cut", () => {
    for (const n of SIZES) {
      const middle = middleOf(n)
      expect(xOf(middle.defusing[0]!)).toBeCloseTo(xOf(middle.aside))
      for (let i = 1; i < n; i++) expect(xOf(middle.defusing[i]!) - xOf(middle.defusing[i - 1]!)).toBeCloseTo(middle.spread.pitch)
    }
  })
})

describe("the role card", () => {
  it("lies at the right of the row, as its player reads it, level with it", () => {
    for (const n of SIZES) {
      for (const line of tableLines(n)) {
        expect(line.role.minX).toBeGreaterThan(line.row.maxX)
        expect(line.role.minZ).toBeCloseTo(line.row.minZ)
      }
    }
  })
})

describe("nothing on the table lies over anything else", () => {
  /** Two shapes of the table that overlap, by their names: what is of one seat is laid out together and may touch, a seat and another seat or the middle may not */
  const overlaps = (n: number, seated: boolean): string[] => {
    const shapes = tableShapes(n, seated)
    const seatOf = (name: string) => /of seat (\d+)/.exec(name)?.[1] ?? null
    const found: string[] = []
    for (let i = 0; i < shapes.length; i++) {
      for (let j = i + 1; j < shapes.length; j++) {
        const a = shapes[i]!
        const b = shapes[j]!
        const sa = seatOf(a.name)
        const sb = seatOf(b.name)
        // the parts of one seat touch by design
        if (sa !== null && sa === sb) continue
        if (polygonsOverlap(a.shape, b.shape)) found.push(`${a.name} and ${b.name}`)
      }
    }
    return found
  }

  it.each(SIZES)("at %i players, for a player and for a spectator: no plate, row, role card or the middle lies over another", (n) => {
    for (const seated of SETUPS) expect(overlaps(n, seated), label(n, seated)).toEqual([])
  })
})
