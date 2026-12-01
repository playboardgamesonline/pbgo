import { aspectScale, boxesOverlap, frameBoxOfPoses, placeCamera, pointInFrame, polygonsOverlap, screenHandFit, screenHandLayout, screenViewOf, type Pose } from "@pbgo/table"
import { PerspectiveCamera, Vector3 } from "three"
import { describe, expect, it } from "vitest"
import { CAMERA, fitFor } from "./camera"
import {
  buttonPlace,
  CARD,
  cardScaleOf,
  chairsOf,
  HAND_MAX,
  HAND_SETTINGS,
  heldFrom,
  heldLayout,
  heldShadowOf,
  LAYOUT_SETTINGS,
  lines,
  matPlace,
  MIDDLE,
  MIDDLE_MAX,
  middleBox,
  middleBoxes,
  middlePoses,
  pilePlaces,
  quadOf,
  reachQuads,
  rowGap,
  seats,
  seenQuads,
  tableLines,
  valuePlace,
  VIEW_TILT,
} from "./layout"

const ids = (count: number) => Array.from({ length: count }, (_, i) => `p${i}`)

/** Every table the board must hold: two to six players with the viewer seated, and a spectator's view up to five (a full table has no seventh chair for the spectator's empty one) */
const TABLES = [...[2, 3, 4, 5, 6].map((count) => ({ count, seated: true })), ...[2, 3, 4, 5].map((count) => ({ count, seated: false }))]
const where = ({ count, seated }: { count: number; seated: boolean }) => `${count} players${seated ? "" : ", spectator"}`

const WORLD = { x: 0, z: 0, yaw: 0 }

describe("the seats of the table", () => {
  it("put the viewer in front and the others on the ring in turn order, the turn passing to the viewer's left (clockwise, p. 1)", () => {
    const ring = seats(ids(4), "p0")
    expect(ring.get("p0")).toMatchObject({ x: 0, z: LAYOUT_SETTINGS.viewerZ, yaw: 0 })
    // the player after the viewer sits on their left, which is the least x as the camera sees the table; the last sits on their right
    expect(ring.get("p1")!.x).toBeLessThan(0)
    expect(ring.get("p3")!.x).toBeGreaterThan(0)
    expect(ring.get("p2")!.x).toBeCloseTo(0, 6)
    expect(ring.get("p2")!.z).toBeLessThan(0)
  })

  it("seat a spectator as at a table of one more player, the chair in front staying empty", () => {
    for (const count of [2, 3, 4, 5]) {
      const spectator = [...seats(ids(count), null).values()]
      expect(spectator).toHaveLength(count)
      expect(spectator.every((seat) => seat.z < LAYOUT_SETTINGS.viewerZ)).toBe(true)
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
  it("is along the axis of its seat, from the middle of the table outward: the plate, then the hand, clear of it", () => {
    for (const table of TABLES) {
      for (const line of tableLines(table.count, table.seated)) {
        // the plate is centred on the axis, on the middle's side of the hand (its least z), with nothing of it over the hand
        expect(line.plate.x, where(table)).toBeCloseTo(0, 9)
        expect(line.plateBox.maxZ, where(table)).toBeLessThanOrEqual(line.hand.minZ + 1e-9)
        expect(line.hand.minX + line.hand.maxX, where(table)).toBeCloseTo(0, 9)
      }
    }
  })

  it("holds a hand of every size where it is: the room of an opponent's hand is that of the biggest, as the camera sees it", () => {
    for (const count of [2, 4, 6]) {
      for (const line of tableLines(count).filter((each) => !each.viewer)) {
        for (let n = 1; n <= HAND_MAX; n++) {
          const box = frameBoxOfPoses(heldLayout(n, line.seat, chairsOf(count)), CARD, line.seat, { tilt: VIEW_TILT })!
          expect(box.minX).toBeGreaterThanOrEqual(line.hand.minX - 1e-9)
          expect(box.maxX).toBeLessThanOrEqual(line.hand.maxX + 1e-9)
          expect(box.minZ).toBeGreaterThanOrEqual(line.hand.minZ - 1e-9)
          expect(box.maxZ).toBeLessThanOrEqual(line.hand.maxZ + 1e-9)
        }
      }
    }
  })

  it("sends a card that is played from an end of the hand, the one on the left as the viewer sees it", () => {
    const seat = seats(ids(2), "p0").get("p1")!
    const from = heldFrom(seat, 5, 2)
    const slots = heldLayout(5, seat, 2).map((pose) => pose.position.clone().applyAxisAngle(new Vector3(0, 1, 0), seat.yaw).add(new Vector3(seat.x, 0, seat.z)))
    const xs = slots.map((slot) => slot.x)
    // across the table the viewer's left is the least x
    expect(from.position.x).toBeCloseTo(Math.min(...xs), 6)
  })

  it("has a round shadow under a hand that grows with it", () => {
    const shadow = heldShadowOf(2)
    expect(shadow.radius(9)).toBeGreaterThan(shadow.radius(1))
    expect(shadow.opacity).toBeGreaterThan(0)
  })
})

describe("the table", () => {
  it("never lays one seat's plate or hand over another's, nor over the middle of the table", () => {
    for (const table of TABLES) {
      const parts = tableLines(table.count, table.seated).flatMap((line, i) => [
        { name: `plate ${i}`, quad: quadOf(line.plateBox, line.seat), seat: i },
        ...(line.viewer ? [] : [{ name: `hand ${i}`, quad: quadOf(line.hand, line.seat), seat: i }]),
      ])
      const middle = middleBoxes(chairsOf(table.count, table.seated)).map((box, i) => ({ name: ["mat", "cards set aside", "discard", "button"][i]!, quad: quadOf(box, WORLD) }))
      for (const part of parts) {
        for (const other of parts) if (other.seat !== part.seat) expect(polygonsOverlap(part.quad, other.quad), `${part.name} and ${other.name}, ${where(table)}`).toBe(false)
        for (const shape of middle) expect(polygonsOverlap(part.quad, shape.quad, 0.1), `${part.name} and the ${shape.name}, ${where(table)}`).toBe(false)
      }
    }
  })

  it("keeps the boxes of the middle clear of one another: the mat, the two piles with their counts and the button", () => {
    for (const chairs of [2, 3, 4, 5, 6]) {
      const boxes = middleBoxes(chairs)
      boxes.forEach((box, i) => boxes.forEach((other, j) => j > i && expect(boxesOverlap(box, other, 0.1), `${i} and ${j} at ${chairs} chairs`).toBe(false)))
    }
  })
})

describe("the middle of the table", () => {
  it("lays the set on the mat, in a row centred on it, the first card (the highest number) on the left, each a hair higher than the one before", () => {
    for (const chairs of [2, 6]) {
      for (let n = 1; n <= MIDDLE_MAX; n++) {
        const poses = middlePoses(n, chairs)
        expect(poses).toHaveLength(n)
        const xs = poses.map((pose) => pose.position.x)
        expect(xs).toEqual([...xs].sort((a, b) => a - b))
        expect(xs[0]! + xs[n - 1]!).toBeCloseTo(0, 9)
        poses.forEach((pose, i) => {
          expect(pose.position.z).toBeCloseTo(MIDDLE.mat.z, 9)
          if (i > 0) expect(pose.position.y).toBeGreaterThan(poses[i - 1]!.position.y)
        })
      }
    }
  })

  it("keeps the row of the set in its room and on the mat, a whole hand included, and the diamond of every card in sight", () => {
    for (const chairs of [2, 3, 4, 5, 6]) {
      const card = { width: CARD.width * cardScaleOf(chairs), height: CARD.height * cardScaleOf(chairs) }
      const mat = matPlace()
      for (let n = 1; n <= MIDDLE_MAX; n++) {
        const gap = rowGap(n, chairs)
        expect(gap).toBeGreaterThanOrEqual(card.width * MIDDLE.row.closest - 1e-9)
        expect(gap).toBeLessThanOrEqual(card.width * MIDDLE.row.gap + 1e-9)
        const poses = middlePoses(n, chairs)
        const left = poses[0]!.position.x - card.width / 2
        const right = poses[n - 1]!.position.x + card.width / 2
        expect(right - left).toBeLessThanOrEqual(MIDDLE.row.room + 1e-9)
        expect(left).toBeGreaterThanOrEqual(mat.x - mat.width / 2)
        expect(right).toBeLessThanOrEqual(mat.x + mat.width / 2)
      }
      expect(MIDDLE.mat.z - card.height / 2).toBeGreaterThanOrEqual(mat.z - mat.depth / 2)
    }
  })

  it("writes the value of the set under its row, on the mat, clear of the cards", () => {
    for (const chairs of [2, 6]) {
      const value = valuePlace(chairs)
      const height = CARD.height * cardScaleOf(chairs)
      expect(value.x).toBe(0)
      expect(value.z - MIDDLE.value.height / 2).toBeGreaterThanOrEqual(MIDDLE.mat.z + height / 2)
      expect(value.z + MIDDLE.value.height / 2).toBeLessThanOrEqual(MIDDLE.mat.z + MIDDLE.mat.depth / 2)
      const box = middleBox(chairs)
      expect(box.maxZ).toBeCloseTo(value.z + MIDDLE.value.height / 2, 9)
    }
  })

  it("lays the cards set aside on the left of the mat and the discard on its right, level with its middle, off the mat", () => {
    for (const chairs of [2, 6]) {
      const { aside, discard } = pilePlaces(chairs)
      const half = (CARD.width * cardScaleOf(chairs)) / 2
      expect(aside.x + half).toBeLessThan(-MIDDLE.mat.width / 2)
      expect(discard.x - half).toBeGreaterThan(MIDDLE.mat.width / 2)
      expect(aside.z).toBe(MIDDLE.mat.z)
      expect(discard.z).toBe(MIDDLE.mat.z)
    }
  })

  it("lays the button below the mat, centred, off it: a pad that lay on the mat would lie under its face", () => {
    const button = buttonPlace()
    expect(button.x).toBe(0)
    expect(button.z - button.depth / 2).toBeGreaterThan(MIDDLE.mat.z + MIDDLE.mat.depth / 2)
  })

  it("keeps the mat in the proportions of the landscape of the rulebook, 1980 by 1114", () => {
    expect(MIDDLE.mat.width / MIDDLE.mat.depth).toBeCloseTo(1980 / 1114, 9)
  })
})

describe("the cards that lie on the table", () => {
  it("are all of one size, as at a real table: the set in the middle and the hands of the opponents", () => {
    for (const count of [2, 4, 6]) {
      const scale = cardScaleOf(chairsOf(count))
      for (const pose of middlePoses(3, chairsOf(count))) expect(pose.scale).toBeCloseTo(scale, 9)
      const seat = seats(ids(count), "p0").get("p1")!
      for (const pose of heldLayout(4, seat, chairsOf(count))) expect(pose.scale).toBeCloseTo(scale, 9)
    }
  })

  it("are smaller as the table fills, in steps from the table of two to the table of six", () => {
    const scales = [2, 3, 4, 5, 6].map((chairs) => cardScaleOf(chairs))
    expect(scales).toEqual([...scales].sort((a, b) => b - a))
    expect(scales[0]).toBe(LAYOUT_SETTINGS.cardScale2)
    expect(scales[4]).toBe(LAYOUT_SETTINGS.cardScale6)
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
      const camera = cameraOf(2, aspect, true)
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

  it("shows three quarters of the width of every card of a hand of nine, in every window: a card between two picked ones, which lie over it, still shows its middle", () => {
    for (const aspect of [0.75, 1, ...ASPECTS]) {
      const { scale, step } = screenHandFit(HAND_MAX, viewOf(cameraOf(2, aspect, true)), CARD, HAND_SETTINGS)
      expect(step / (CARD.width * scale), `aspect ${aspect}`).toBeGreaterThanOrEqual(0.75 - 1e-9)
    }
  })

  it("never covers the viewer's plate, an opponent's plate or hand, nor the middle of the table, in any window, whatever the hand holds", () => {
    const over: string[] = []
    for (const { count } of TABLES.filter((table) => table.seated)) {
      const chairs = chairsOf(count)
      for (const aspect of [0.75, 1, ...ASPECTS]) {
        const camera = cameraOf(count, aspect, true)
        const shapes = [
          ...tableLines(count).flatMap((line, k) => [
            { name: k === 0 ? "the viewer's plate" : `the plate of opponent ${k}`, quad: quadOf(line.plateBox, line.seat) },
            ...(line.viewer ? [] : [{ name: `the hand of opponent ${k}`, quad: quadOf(line.hand, line.seat) }]),
          ]),
          ...middleBoxes(chairs).map((box, i) => ({ name: ["the mat", "the cards set aside", "the discard", "the button"][i]!, quad: quadOf(box, WORLD) })),
        ]
        for (const size of [1, 5, HAND_MAX]) {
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
  it("is the plate and the hand of every seat (the viewer's the band their hand is held over) and the middle, and a point for the mirror image of each of their corners", () => {
    for (const table of TABLES) {
      const shapes = tableLines(table.count, table.seated).length * 2 + middleBoxes().length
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
