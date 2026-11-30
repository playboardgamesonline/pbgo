import { type Pose, polygonsOverlap } from "@pbgo/table"
import { describe, expect, it } from "vitest"
import {
  CARD,
  cardScaleOf,
  chairsOf,
  anglesOf,
  cuttersAt,
  dealtFrom,
  heldLayout,
  lines,
  MIDDLE,
  OPPONENT_ANGLES,
  middleOf,
  placePose,
  roleFacePose,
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
  it("gives the angles of the opponents of every table the game plays, 4 to 8, and of a spectator's table of one more chair: one for each chair but the viewer's, going round the far side from the viewer's left to their right", () => {
    for (let chairs = TABLE_PLAYERS[0]; chairs <= TABLE_PLAYERS[1] + 1; chairs++) {
      const left = OPPONENT_ANGLES[chairs]!
      expect(left, `${chairs} chairs`).toHaveLength(Math.floor((chairs - 1) / 2))
      const angles = anglesOf(chairs)
      expect(angles, `${chairs} chairs`).toHaveLength(chairs - 1)
      for (let i = 1; i < angles.length; i++) expect(angles[i]!, `${chairs} chairs`).toBeGreaterThan(angles[i - 1]!)
      expect(angles[0]!, `${chairs} chairs`).toBeGreaterThan(30)
      expect(angles.at(-1)!, `${chairs} chairs`).toBeLessThan(330)
      // an odd number of opponents puts one straight across
      expect(angles.includes(180), `${chairs} chairs`).toBe((chairs - 1) % 2 === 1)
    }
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
  it("are all of one size, as at a real table, smaller as it fills: the rows, the role cards the opponents hold, the wires cut, the defusing wires found and the card set aside", () => {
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
          for (const pose of [...rowPoses(WIRES_MAX, line), ...rowFaces(2, line), roleFacePose(line)]) expect(pose.scale, `${label(n, seated)}: a card of ${id}`).toBe(scale)
          for (const pose of heldLayout(1, line.seat, chairs)) expect(pose.scale, `${label(n, seated)}: the role card ${id} holds`).toBeCloseTo(scale)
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

  it("lays the other wires cut on the near line, oldest first from the left, and keeps the longest spread a game can make in its room", () => {
    for (const n of SIZES) {
      const middle = middleOf(n)
      // at most every wire of a game but the defusing wires: 4n cuts, the safe wires and the bomb
      const most = 4 * n
      const spread = spreadPoses(most, middle)
      const half = (CARD.width * middle.scale) / 2
      expect(zOf(spread[0]!)).toBeGreaterThan(zOf(middle.defusing[0]!))
      for (let i = 1; i < most; i++) expect(xOf(spread[i]!)).toBeGreaterThan(xOf(spread[i - 1]!))
      expect(xOf(spread[0]!) - half).toBeCloseTo(middle.spread.minX)
      expect(xOf(spread.at(-1)!) + half, `${n} players`).toBeLessThanOrEqual(middle.spread.maxX + 1e-9)
    }
  })

  it("lays the card set aside on the near line at the left of the spread, clear of it", () => {
    for (const n of SIZES) {
      const middle = middleOf(n)
      const half = (CARD.width * middle.scale) / 2
      expect(xOf(middle.aside) + half + MIDDLE.asideGap - 1e-9).toBeLessThanOrEqual(middle.spread.minX)
      expect(zOf(middle.aside)).toBeCloseTo(middle.spread.z)
    }
  })

  it("lies on a mat with the proportions of its picture, which holds everything of the middle inside its margins", () => {
    for (const seated of SETUPS) {
      for (const n of SIZES) {
        const chairs = chairsOf(n, seated)
        const middle = middleOf(n, chairs)
        const { mat } = middle
        expect(mat.width / mat.depth).toBeCloseTo(MIDDLE.aspect)
        const half = (CARD.width * middle.scale) / 2
        const halfDepth = (CARD.height * middle.scale) / 2
        const inside = (x: number, z: number) => {
          expect(x, label(n, seated)).toBeGreaterThanOrEqual(mat.x - mat.width / 2 + MIDDLE.marginX - 1e-9)
          expect(x, label(n, seated)).toBeLessThanOrEqual(mat.x + mat.width / 2 - MIDDLE.marginX + 1e-9)
          expect(z, label(n, seated)).toBeGreaterThanOrEqual(mat.z - mat.depth / 2 + MIDDLE.marginTop * mat.depth - 1e-9)
          expect(z, label(n, seated)).toBeLessThanOrEqual(mat.z + mat.depth / 2 - MIDDLE.marginBottom * mat.depth + 1e-9)
        }
        for (const pose of [...middle.defusing, middle.aside, ...spreadPoses(4 * n, middle)]) {
          inside(xOf(pose) - half, zOf(pose) - halfDepth)
          inside(xOf(pose) + half, zOf(pose) + halfDepth)
        }
        inside(middle.count.x - MIDDLE.countWidth / 2, middle.count.z)
        inside(middle.count.x + MIDDLE.countWidth / 2, middle.count.z)
      }
    }
  })
})

describe("the wire cutters", () => {
  it("lie at the right of the role card an opponent holds, as they read it, and at the right of the row of the viewer, whose role card is held on the screen", () => {
    for (const n of SIZES) {
      for (const line of tableLines(n)) {
        if (line.viewer) {
          expect(line.cutters.x).toBeGreaterThan(line.row.maxX)
        } else {
          expect(line.cutters.x).toBeGreaterThan(line.hand.maxX)
          // level with the middle of the role card, or lower when the card that stands is seen short: never on the row
          expect(line.cutters.z).toBeGreaterThanOrEqual((line.hand.minZ + line.hand.maxZ) / 2 - 1e-9)
          expect(line.cuttersBox.minZ).toBeGreaterThan(line.row.maxZ)
        }
      }
    }
  })

  it("are placed in the world from the frame of the seat of their holder", () => {
    const line = tableLines(4)[2]!
    const at = cuttersAt(line)
    expect(at.x).toBeCloseTo(line.seat.x - line.cutters.x)
    expect(at.z).toBeCloseTo(line.seat.z - line.cutters.z)
  })
})

describe("nothing on the table lies over anything else", () => {
  /** Two shapes of the table that overlap, by their names: what is of one seat is laid out together and may touch, a seat and another seat or the mat may not */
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
        // the parts of one seat touch by design, but the wire cutters never lie on a card or a name of their own seat
        if (sa !== null && sa === sb && !a.name.startsWith("wire cutters") && !b.name.startsWith("wire cutters")) continue
        if (polygonsOverlap(a.shape, b.shape)) found.push(`${a.name} and ${b.name}`)
      }
    }
    return found
  }

  it.each(SIZES)("at %i players, for a player and for a spectator: no plate, row, role card, wire cutters or mat lies over another", (n) => {
    for (const seated of SETUPS) expect(overlaps(n, seated), label(n, seated)).toEqual([])
  })
})
