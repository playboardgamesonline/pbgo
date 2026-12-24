import { aspectScale, boxesOverlap, chairsOf, cornersOfBox, frameBoxOfPoses, HELD_CARD_RATIO, inFrame, placeCamera, pointInFrame, polygonsOverlap, type Pose, screenHandLayout, screenViewOf } from "@pbgo/table"
import { PerspectiveCamera, Vector3 } from "three"
import { describe, expect, it } from "vitest"
import { CAMERA, fitFor } from "./camera"
import {
  CARD,
  cardScaleOf,
  endPose,
  endSlots,
  HAND_MAX,
  HAND_SETTINGS,
  handMaxOf,
  heldLayout,
  heldShadowOf,
  LAYOUT_SETTINGS,
  type Line,
  lines,
  middleBox,
  middleBoxes,
  middleCountOf,
  middlePoses,
  middleRows,
  reachQuads,
  seats,
  seenQuads,
  SHOWN_MAX,
  shownPoses,
  tableLines,
  TRIO_ROOM,
  trioPoses,
  trioScaleOf,
  viewerZOf,
  VIEW_TILT,
} from "./layout"

const ids = (count: number) => Array.from({ length: count }, (_, i) => `p${i}`)

/** Every table the board must hold: three to six players with the viewer seated, and a spectator's view up to five (a full table has no seventh chair for the spectator's empty one) */
const TABLES = [...[3, 4, 5, 6].map((count) => ({ count, seated: true })), ...[3, 4, 5].map((count) => ({ count, seated: false }))]
const where = ({ count, seated }: { count: number; seated: boolean }) => `${count} players${seated ? "" : ", spectator"}`

const WORLD = { x: 0, z: 0, yaw: 0 }

/** The box, in the frame of the line's seat, of cards laid at these poses (lying flat) */
const boxOf = (poses: Pose[]) => {
  const corners = poses.flatMap((pose) =>
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([sx, sy]) => new Vector3((sx! * CARD.width) / 2, (sy! * CARD.height) / 2, 0).multiplyScalar(pose.scale).applyQuaternion(pose.quaternion).add(pose.position)),
  )
  return { minX: Math.min(...corners.map((c) => c.x)), maxX: Math.max(...corners.map((c) => c.x)), minZ: Math.min(...corners.map((c) => c.z)), maxZ: Math.max(...corners.map((c) => c.z)) }
}
const inside = (box: ReturnType<typeof boxOf>, room: { minX: number; maxX: number; minZ: number; maxZ: number }) =>
  box.minX >= room.minX - 1e-9 && box.maxX <= room.maxX + 1e-9 && box.minZ >= room.minZ - 1e-9 && box.maxZ <= room.maxZ + 1e-9

describe("the seats of the table", () => {
  it("put the viewer in front and the others on the ring in turn order, the turn passing to the viewer's left (clockwise, p. 3)", () => {
    const ring = seats(ids(4), "p0")
    expect(ring.get("p0")).toMatchObject({ x: 0, z: viewerZOf(4), yaw: 0 })
    // the player after the viewer sits on their left, which is the least x as the camera sees the table; the last sits on their right
    expect(ring.get("p1")!.x).toBeLessThan(0)
    expect(ring.get("p3")!.x).toBeGreaterThan(0)
    expect(ring.get("p2")!.x).toBeCloseTo(0, 6)
    expect(ring.get("p2")!.z).toBeLessThan(0)
  })

  it("seat a spectator as at a table of one more player, the chair in front staying empty", () => {
    for (const count of [3, 4, 5]) {
      const spectator = [...seats(ids(count), null).values()]
      expect(spectator).toHaveLength(count)
      expect(spectator.every((seat) => seat.z < viewerZOf(count + 1))).toBe(true)
    }
  })

  it("turn every seat toward the middle: the top of its frame, its least z, points at it", () => {
    for (const table of TABLES) {
      const ring = seats(ids(table.count), table.seated ? "p0" : null)
      for (const [id, seat] of ring) {
        if (seat.x === 0 && seat.z > 0) continue
        const top = pointInFrame({ x: 0, z: 0, yaw: seat.yaw }, { x: 0, z: -1 })
        const toMiddle = { x: -seat.x / Math.hypot(seat.x, seat.z), z: -seat.z / Math.hypot(seat.x, seat.z) }
        expect(top.x * toMiddle.x + top.z * toMiddle.z, `${id}, ${where(table)}`).toBeCloseTo(1, 9)
      }
    }
  })
})

describe("the line of a seat", () => {
  it("is along the axis of its seat, from the middle of the table outward: the plate, then one row with the trios on the viewer's left and the cards revealed on their right, then the hand, none over the next", () => {
    for (const table of TABLES) {
      for (const line of tableLines(table.count, table.seated)) {
        expect(line.plate.x, where(table)).toBeCloseTo(0, 9)
        expect(line.plateBox.maxZ, where(table)).toBeLessThanOrEqual(Math.min(line.shown.minZ, line.trios.minZ) + 1e-9)
        expect(Math.max(line.shown.maxZ, line.trios.maxZ), where(table)).toBeLessThanOrEqual(line.hand.minZ + 1e-9)
        expect(boxesOverlap(line.shown, line.trios), where(table)).toBe(false)
        // the row is centred on the axis; an opponent's frame is turned toward the viewer, so the viewer's left is the seat's right there
        expect(Math.min(line.shown.minX, line.trios.minX) + Math.max(line.shown.maxX, line.trios.maxX), where(table)).toBeCloseTo(0, 9)
        if (line.viewer) expect(line.trios.maxX, where(table)).toBeLessThanOrEqual(line.shown.minX)
        else expect(line.shown.maxX, where(table)).toBeLessThanOrEqual(line.trios.minX)
        expect(line.hand.minX + line.hand.maxX, where(table)).toBeCloseTo(0, 9)
      }
    }
  })

  it("holds a hand of every size where it is: the room of an opponent's hand is that of the biggest, as the camera sees it", () => {
    for (const count of [3, 4, 6]) {
      for (const line of tableLines(count).filter((each) => !each.viewer)) {
        for (let n = 1; n <= handMaxOf(count); n++) {
          const box = frameBoxOfPoses(heldLayout(n, line.seat, chairsOf(count)), CARD, line.seat, { tilt: VIEW_TILT })!
          expect(box.minX).toBeGreaterThanOrEqual(line.hand.minX - 1e-9)
          expect(box.maxX).toBeLessThanOrEqual(line.hand.maxX + 1e-9)
          expect(box.minZ).toBeGreaterThanOrEqual(line.hand.minZ - 1e-9)
          expect(box.maxZ).toBeLessThanOrEqual(line.hand.maxZ + 1e-9)
        }
      }
    }
  })

  it("lays the cards revealed from a hand, three at the most, and the trios won, three of them, in their rows", () => {
    for (const table of TABLES) {
      const chairs = chairsOf(table.count, table.seated)
      for (const line of tableLines(table.count, table.seated)) {
        for (let n = 1; n <= SHOWN_MAX; n++) expect(inside(boxOf(shownPoses(n, line, chairs)), line.shown), `${n} revealed, ${where(table)}`).toBe(true)
        for (let k = 1; k <= TRIO_ROOM; k++) expect(inside(boxOf(trioPoses(k, line, chairs)), line.trios), `${k} trios, ${where(table)}`).toBe(true)
      }
    }
  })

  it("keeps more trios than the room holds in the row, closer together: the Spicy mode can give six before two of them are connected", () => {
    const line = tableLines(4)[1]!
    expect(inside(boxOf(trioPoses(6, line, chairsOf(4))), line.trios)).toBe(true)
  })

  it("turns the cards that lie face up in an opponent's line to be read from the middle of the table, and the viewer's as they sit", () => {
    const [mine, across] = [tableLines(4)[0]!, tableLines(4)[2]!]
    const yawOf = (pose: Pose, line: Line) => {
      const world = inFrame(line.seat, pose)
      // the top edge of a face-up card is its -y, which a card lying face up sends to -z when it is not turned
      const top = new Vector3(0, 1, 0).applyQuaternion(world.quaternion)
      return top
    }
    // the viewer's card has its top away from them, and so has the card in front of the player across the table, as the viewer sees it
    expect(yawOf(shownPoses(1, mine, 4)[0]!, mine).z).toBeLessThan(-0.99)
    expect(yawOf(shownPoses(1, across, 4)[0]!, across).z).toBeLessThan(-0.99)
  })

  it("has a round shadow under a hand that grows with it", () => {
    const shadow = heldShadowOf(3)
    expect(shadow.radius(9)).toBeGreaterThan(shadow.radius(1))
    expect(shadow.opacity).toBeGreaterThan(0)
  })
})

describe("the two ends of an opponent's hand", () => {
  it("hold the lowest card on the left as the viewer sees it and the highest on the right, at every seat that faces the viewer's way or across", () => {
    for (const count of [3, 4, 5, 6]) {
      for (const [id, seat] of seats(ids(count), "p0")) {
        if (id === "p0" || Math.abs(Math.sin(seat.yaw)) > 0.95) continue
        const low = endPose(seat, 5, "lowest", chairsOf(count)).position.x
        const high = endPose(seat, 5, "highest", chairsOf(count)).position.x
        expect(low, `${id} at ${count}`).toBeLessThan(high)
      }
    }
  })

  it("are the one card of a hand of one", () => {
    const seat = seats(ids(4), "p0").get("p2")!
    expect(endSlots(seat, 1)).toEqual({ lowest: 0, highest: 0 })
  })
})

describe("the table", () => {
  it("never lays one seat's plate, rows or hand over another's, nor over the middle of the table", () => {
    for (const table of TABLES) {
      const parts = tableLines(table.count, table.seated).flatMap((line, i) => [
        { name: `plate ${i}`, quad: cornersOfBox(line.plateBox, line.seat), seat: i },
        { name: `revealed ${i}`, quad: cornersOfBox(line.shown, line.seat), seat: i },
        { name: `trios ${i}`, quad: cornersOfBox(line.trios, line.seat), seat: i },
        ...(line.viewer ? [] : [{ name: `hand ${i}`, quad: cornersOfBox(line.hand, line.seat), seat: i }]),
      ])
      const middle = middleBoxes(table.count, chairsOf(table.count, table.seated)).map((box) => ({ name: "middle", quad: cornersOfBox(box, WORLD) }))
      for (const part of parts) {
        for (const other of parts) if (other.seat !== part.seat) expect(polygonsOverlap(part.quad, other.quad), `${part.name} and ${other.name}, ${where(table)}`).toBe(false)
        for (const shape of middle) expect(polygonsOverlap(part.quad, shape.quad, 0.1), `${part.name} and the ${shape.name}, ${where(table)}`).toBe(false)
      }
    }
  })
})

describe("the middle of the table", () => {
  it("has as many places as the leaflet deals to it, in two rows, the first the longer (p. 2: five and four at three players)", () => {
    expect([3, 4, 5, 6].map((players) => middleCountOf(players))).toEqual([9, 8, 6, 6])
    expect(middleRows(9)).toEqual([5, 4])
    expect(middleRows(8)).toEqual([4, 4])
    expect(middleRows(6)).toEqual([3, 3])
  })

  it("lays the places face down, the first row away from the viewer, the second starting under its first card, the whole centred across the table", () => {
    for (const players of [3, 4, 5, 6]) {
      const poses = middlePoses(players)
      const [first] = middleRows(poses.length)
      const row0 = poses.slice(0, first)
      const row1 = poses.slice(first)
      expect(row1[0]!.position.x).toBeCloseTo(row0[0]!.position.x, 9)
      expect(row1[0]!.position.z).toBeGreaterThan(row0[0]!.position.z)
      expect(row0[0]!.position.x + row0.at(-1)!.position.x).toBeCloseTo(0, 9)
      // the front of a card looks at the table: its normal points down
      for (const pose of poses) expect(new Vector3(0, 0, 1).applyQuaternion(pose.quaternion).y, "face down").toBeLessThan(-0.99)
    }
  })

  it("keeps the places of the middle clear of one another", () => {
    for (const players of [3, 4, 5, 6]) {
      const scale = cardScaleOf(chairsOf(players))
      const boxes = middlePoses(players).map((pose) => ({ minX: pose.position.x - (CARD.width * scale) / 2, maxX: pose.position.x + (CARD.width * scale) / 2, minZ: pose.position.z - (CARD.height * scale) / 2, maxZ: pose.position.z + (CARD.height * scale) / 2 }))
      boxes.forEach((box, i) => boxes.forEach((other, j) => j > i && expect(boxesOverlap(box, other), `${i} and ${j} at ${players}`).toBe(false)))
      expect(inside(boxOf(middlePoses(players)), middleBox(players))).toBe(true)
    }
  })
})

describe("the cards that lie on the table", () => {
  it("are of one size in the middle and in front of the players, the hands of the opponents 0.8 of it (`HELD_CARD_RATIO`) and the trios smaller still", () => {
    for (const count of [3, 4, 6]) {
      const scale = cardScaleOf(chairsOf(count))
      for (const pose of middlePoses(count)) expect(pose.scale).toBeCloseTo(scale, 9)
      const line = tableLines(count)[1]!
      for (const pose of shownPoses(2, line, chairsOf(count))) expect(pose.scale).toBeCloseTo(scale, 9)
      for (const pose of heldLayout(4, line.seat, chairsOf(count))) expect(pose.scale).toBeCloseTo(scale * HELD_CARD_RATIO, 9)
      for (const pose of trioPoses(1, line, chairsOf(count))) expect(pose.scale).toBeCloseTo(trioScaleOf(chairsOf(count)), 9)
      expect(trioScaleOf(chairsOf(count))).toBeLessThan(scale * HELD_CARD_RATIO)
    }
  })

  it("are smaller as the table fills, in steps from the table of three to the table of six", () => {
    const scales = [3, 4, 5, 6].map((chairs) => cardScaleOf(chairs))
    expect(scales).toEqual([...scales].sort((a, b) => b - a))
    expect(scales[0]).toBe(LAYOUT_SETTINGS.cardScale3)
    expect(scales[3]).toBe(LAYOUT_SETTINGS.cardScale6)
  })
})

// --- What the viewer sees: the polygons of the shapes on the screen, in a window of each shape

type Polygon = { x: number; y: number }[]
const ASPECTS = [1.33, 1.6, 1.78, 2.4]
const CORNERS = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
] as const

/** The camera as the table puts it for a table of `count` in a window of this aspect ratio: fitted to the window (`fitFor`), then placed as the rig does */
function cameraOf(count: number, aspect: number, seated: boolean) {
  const viewport = { width: Math.round(900 * aspect), height: 900 }
  const fit = fitFor(count, viewport, CAMERA, seated)
  const camera = new PerspectiveCamera(CAMERA.fov, aspect, 0.1, 200)
  placeCamera(camera, fit.camera, { distanceScale: aspectScale(aspect) })
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  return camera
}

const onScreen = (camera: PerspectiveCamera, point: Vector3) => {
  const shown = point.clone().project(camera)
  return { x: shown.x, y: shown.y }
}

/** A card of a pose, in the world or (for the viewer's hand) in the frame of the camera, as the polygon it covers on the screen */
function cardOnScreen(camera: PerspectiveCamera, pose: Pose, inCamera = false): Polygon {
  return CORNERS.map(([sx, sy]) => {
    const point = new Vector3((sx * CARD.width) / 2, (sy * CARD.height) / 2, 0).multiplyScalar(pose.scale).applyQuaternion(pose.quaternion).add(pose.position)
    return onScreen(camera, inCamera ? camera.localToWorld(point) : point)
  })
}

const flatOnScreen = (camera: PerspectiveCamera, corners: { x: number; z: number }[]): Polygon => corners.map(({ x, z }) => onScreen(camera, new Vector3(x, 0.03, z)))

function overlaps(a: Polygon, b: Polygon): boolean {
  const axes = [a, b].flatMap((polygon) => polygon.map((point, i) => ({ x: polygon[(i + 1) % polygon.length]!.y - point.y, y: point.x - polygon[(i + 1) % polygon.length]!.x })))
  const span = (polygon: Polygon, axis: { x: number; y: number }) => {
    const along = polygon.map((point) => point.x * axis.x + point.y * axis.y)
    return [Math.min(...along), Math.max(...along)] as const
  }
  return axes.every((axis) => {
    const [a0, a1] = span(a, axis)
    const [b0, b1] = span(b, axis)
    return a0 < b1 && b0 < a1
  })
}

const viewOf = (camera: PerspectiveCamera) => screenViewOf({ m00: camera.projectionMatrix.elements[0]!, m11: camera.projectionMatrix.elements[5]! }, HAND_SETTINGS.distance)

describe("the viewer's hand on the screen", () => {
  it("is whole in the bottom left of the picture, in every window, from a portrait one to an ultra-wide one", () => {
    for (const aspect of [0.75, 1, ...ASPECTS]) {
      const camera = cameraOf(3, aspect, true)
      for (let n = 1; n <= HAND_MAX; n++) {
        for (const pose of screenHandLayout(n, viewOf(camera), CARD, HAND_SETTINGS)) {
          for (const corner of cardOnScreen(camera, pose, true)) {
            expect(corner.x, `a hand of ${n} at ${aspect}`).toBeGreaterThanOrEqual(-1.1)
            expect(corner.x, `a hand of ${n} at ${aspect}`).toBeLessThanOrEqual(-1 + HAND_SETTINGS.room * 2 + 0.12)
            expect(corner.y, `a hand of ${n} at ${aspect}`).toBeLessThanOrEqual(-0.2)
          }
        }
      }
    }
  })

  it("never covers the viewer's plate or rows, an opponent's plate, rows or hand, nor the middle of the table, in any window, whatever the hand holds", () => {
    const over: string[] = []
    for (const { count } of TABLES.filter((table) => table.seated)) {
      const chairs = chairsOf(count)
      for (const aspect of [0.75, 1, ...ASPECTS]) {
        const camera = cameraOf(count, aspect, true)
        const shapes = [
          ...tableLines(count).flatMap((line, k) => [
            { name: k === 0 ? "the viewer's plate" : `the plate of opponent ${k}`, quad: cornersOfBox(line.plateBox, line.seat) },
            { name: k === 0 ? "the viewer's cards revealed" : `the cards revealed of opponent ${k}`, quad: cornersOfBox(line.shown, line.seat) },
            { name: k === 0 ? "the viewer's trios" : `the trios of opponent ${k}`, quad: cornersOfBox(line.trios, line.seat) },
            ...(line.viewer ? [] : [{ name: `the hand of opponent ${k}`, quad: cornersOfBox(line.hand, line.seat) }]),
          ]),
          ...middleBoxes(count, chairs).map((box) => ({ name: "the middle", quad: cornersOfBox(box, WORLD) })),
        ]
        for (const size of [1, 5, handMaxOf(count)]) {
          screenHandLayout(size, viewOf(camera), CARD, HAND_SETTINGS).forEach((pose, i) => {
            const card = cardOnScreen(camera, pose, true)
            for (const shape of shapes) if (overlaps(card, flatOnScreen(camera, shape.quad))) over.push(`card ${i} of a hand of ${size} and ${shape.name}, ${count} players, aspect ${aspect}`)
          })
        }
      }
    }
    expect(over).toEqual([])
  })
})

describe("what the camera is given", () => {
  it("is the plate, the two rows and the hand of every seat (the viewer's the band their hand is held over) and the middle, and a point for the mirror image of each of their corners", () => {
    for (const table of TABLES) {
      const shapes = tableLines(table.count, table.seated).length * 4 + 1
      const seen = seenQuads(table.count, table.seated)
      expect(seen.filter((quad) => quad.length === 4), where(table)).toHaveLength(shapes)
      expect(seen.filter((quad) => quad.length === 1), where(table)).toHaveLength(shapes * 4)
      expect(reachQuads(table.count, table.seated), where(table)).toHaveLength(tableLines(table.count, table.seated).filter((line) => !line.viewer).length)
    }
  })

  it("reaches as far to the left as to the right at every depth, so that the camera stands across the table", () => {
    for (const table of TABLES) {
      const points = seenQuads(table.count, table.seated).flat()
      const xs = points.map((point) => point.x)
      expect(Math.min(...xs) + Math.max(...xs), where(table)).toBeCloseTo(0, 9)
    }
  })

  it("is made for the number of chairs of the table, one more for a spectator", () => {
    expect(chairsOf(4)).toBe(4)
    expect(chairsOf(4, false)).toBe(5)
    expect(lines(ids(3), null).size).toBe(3)
  })
})
