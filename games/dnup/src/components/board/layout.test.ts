import { boxesOverlap, cornersOfBox, FACE_UP, onTable, polygonsOverlap, type TableBox } from "@pbgo/table"
import { Quaternion, Vector3 } from "three"
import { describe, expect, it } from "vitest"
import { actionPlaces, CARD, cardScaleOf, chairsOf, dealtFrom, LAYOUT_SETTINGS, type Line, MIDDLE, matSize, middleBoxes, padPlaces, pressBox, quadOf, setGap, setPoses, tableLines, turnedPose } from "./layout"

const TABLES = [2, 3, 4, 5]

/** The shapes of a line on the table: its plate (with the letter tokens), each of its Play Areas, and the hand of an opponent */
const shapesOf = (line: Line, label: string) => [
  { name: `${label} plate`, shape: quadOf(line.plateBox, line.seat) },
  ...line.areas.map((box, area) => ({ name: `${label} area ${area + 1}`, shape: quadOf(box, line.seat) })),
  ...(line.viewer ? [] : [{ name: `${label} hand`, shape: quadOf(line.hand, line.seat) }]),
]

/** Every shape of every seat of a table of `n` players, by seat */
const seatShapes = (n: number, seated = true) => tableLines(n, seated).map((line, seat) => shapesOf(line, `seat ${seat}`))

/** The shapes of the middle of the table, in the world */
const middleShapes = (n: number, seated = true) => middleBoxes(chairsOf(n, seated)).map((box, i) => ({ name: ["mat", "pile", "pads"][i]!, shape: cornersOfBox(box, { x: 0, z: 0 }) }))

describe("the seats", () => {
  it("never lie over one another: the plates, the Play Areas and the hands of two seats are apart, at every table and for a spectator", () => {
    for (const n of TABLES) {
      for (const seated of [true, false]) {
        const all = seatShapes(n, seated)
        for (let a = 0; a < all.length; a++) {
          for (let b = a + 1; b < all.length; b++) {
            for (const one of all[a]!) for (const other of all[b]!) expect(polygonsOverlap(one.shape, other.shape), `${n} players${seated ? "" : ", spectator"}: ${one.name} and ${other.name}`).toBe(false)
          }
        }
      }
    }
  })

  it("keep clear of the middle: no plate, area or hand lies over the mat, the pile or the pads", () => {
    for (const n of TABLES) {
      for (const seated of [true, false]) {
        for (const shapes of seatShapes(n, seated)) {
          for (const one of shapes) for (const middle of middleShapes(n, seated)) expect(polygonsOverlap(one.shape, middle.shape), `${n} players${seated ? "" : ", spectator"}: ${one.name} and the ${middle.name}`).toBe(false)
        }
      }
    }
  })

  it("lay a line from the middle outward as every board does: the plate, the Play Areas, then the hand", () => {
    for (const n of TABLES) {
      for (const line of tableLines(n)) {
        for (const box of line.areas) {
          expect(line.plateBox.maxZ, `${n} players`).toBeLessThanOrEqual(box.minZ + 1e-9)
          expect(box.maxZ, `${n} players`).toBeLessThanOrEqual(line.hand.minZ + 1e-9)
        }
      }
    }
  })

  it("give each player two Play Areas side by side at two players, Play Area 1 on their right and Play Area 2 on their left (p. 2), and one at three to five", () => {
    for (const line of tableLines(2)) {
      expect(line.areas).toHaveLength(2)
      const [one, two] = line.areas as [TableBox, TableBox]
      expect(one.minX).toBeGreaterThan(two.maxX)
      expect(boxesOverlap(one, two)).toBe(false)
    }
    for (const n of [3, 4, 5]) for (const line of tableLines(n)) expect(line.areas, `${n} players`).toHaveLength(1)
  })

  it("press a set through the room round its Play Area, which never reaches another seat's plate or area", () => {
    for (const n of TABLES) {
      const lines = tableLines(n)
      lines.forEach((line, seat) => {
        if (line.viewer) return
        for (const box of line.areas) {
          const press = quadOf(pressBox(box), line.seat)
          lines.forEach((other, at) => {
            if (at === seat) return
            for (const shape of shapesOf(other, `seat ${at}`)) expect(polygonsOverlap(press, shape.shape), `${n} players: the press of seat ${seat} and ${shape.name}`).toBe(false)
          })
        }
      })
    }
  })
})

describe("a set", () => {
  it("shows the value of every card: a card lies a third over the one before it at the most, and a longer set packs closer only down to that", () => {
    for (const n of TABLES) {
      const area = { scale: cardScaleOf(n), width: LAYOUT_SETTINGS.areaWidth5 }
      for (let cards = 1; cards <= 10; cards++) expect(setGap(cards, area) / (CARD.width * area.scale), `${cards} cards`).toBeGreaterThanOrEqual(LAYOUT_SETTINGS.closest - 1e-9)
    }
  })

  it("lies in its Play Area while it holds up to five cards, centred in it, the oldest card on the left", () => {
    for (const line of tableLines(3)) {
      const box = line.areas[0]!
      const poses = setPoses(5, line.area, box)
      const half = (CARD.width * line.area.scale) / 2
      expect(poses[0]!.position.x - half).toBeGreaterThanOrEqual(box.minX - 1e-9)
      expect(poses[4]!.position.x + half).toBeLessThanOrEqual(box.maxX + 1e-9)
      expect(poses[0]!.position.x).toBeLessThan(poses[4]!.position.x)
      expect((poses[0]!.position.x + poses[4]!.position.x) / 2).toBeCloseTo((box.minX + box.maxX) / 2)
    }
  })
})

describe("a card held the other way up", () => {
  const up = (pose: { quaternion: Quaternion }) => new Vector3(0, 1, 0).applyQuaternion(pose.quaternion)

  it("is turned half a turn in its own plane: on the table its top points the other way and its face still looks at the sky", () => {
    const pose = onTable(1, 2, { yaw: 0.3 })
    const turned = turnedPose(pose, true)
    expect(up(turned).dot(up(pose))).toBeCloseTo(-1)
    expect(new Vector3(0, 0, 1).applyQuaternion(turned.quaternion).y).toBeCloseTo(1)
    expect(turned.position.equals(pose.position)).toBe(true)
  })

  it("is the same pose when it is held the way the sheet draws it, and comes back to it when turned twice", () => {
    const pose = onTable(0, 0)
    expect(turnedPose(pose, false)).toBe(pose)
    expect(turnedPose(turnedPose(pose, true), true).quaternion.angleTo(pose.quaternion)).toBeCloseTo(0)
    expect(pose.quaternion.angleTo(FACE_UP)).toBeCloseTo(0)
  })
})

describe("the middle of the table", () => {
  it("lays the pictograms of the four actions on the mat in the order of the rulebook, apart from one another and from the pile", () => {
    const places = actionPlaces()
    const mat = matSize()
    expect(places).toHaveLength(4)
    for (let i = 0; i < 3; i++) expect(places[i]!.x + places[i]!.width / 2).toBeLessThan(places[i + 1]!.x - places[i + 1]!.width / 2)
    for (const place of places) {
      expect(Math.abs(place.x) + place.width / 2).toBeLessThanOrEqual(mat.width / 2)
      expect(place.z + place.depth / 2).toBeLessThanOrEqual(MIDDLE.mat.z + mat.depth / 2)
      expect(place.z - place.depth / 2).toBeGreaterThan(MIDDLE.pile.z + (CARD.height * cardScaleOf(2)) / 2)
    }
  })

  it("lays the pads off the mat, which would cover them, Play under A and Rotate under D, apart from each other, and the one that deals between them", () => {
    const { play, rotate, deal } = padPlaces()
    const [a, , , d] = actionPlaces()
    const matFoot = MIDDLE.mat.z + matSize().depth / 2
    for (const pad of [play, rotate, deal]) expect(pad.z - pad.depth / 2).toBeGreaterThan(matFoot)
    expect(play.x - play.width / 2).toBeLessThanOrEqual(a!.x - a!.width / 2 + 1e-9)
    expect(rotate.x + rotate.width / 2).toBeGreaterThanOrEqual(d!.x + d!.width / 2 - 1e-9)
    expect(play.x + play.width / 2).toBeLessThan(rotate.x - rotate.width / 2)
    expect(Math.abs(deal.x)).toBeLessThan(1e-9)
  })

  it("deals from above the pile", () => {
    const from = dealtFrom(3)
    expect(from.position.x).toBeCloseTo(MIDDLE.pile.x)
    expect(from.position.z).toBeCloseTo(MIDDLE.pile.z)
    expect(from.position.y).toBeGreaterThan(1)
  })
})
