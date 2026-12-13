import { aspectScale, cornersOfBox, frameBoxOfPoses, HELD_CARD_RATIO, placeCamera, pointInFrame, polygonsOverlap, type Pose, screenHandLayout, screenViewOf } from "@pbgo/table"
import { PerspectiveCamera, Vector3 } from "three"
import { describe, expect, it } from "vitest"
import { CAMERA, fitFor } from "./camera"
import {
  CARD,
  cardScaleOf,
  chairIds,
  chairsOf,
  HAND_MAX,
  HAND_SETTINGS,
  heldFrom,
  heldLayout,
  JARVIS_CHAIR,
  JARVIS_COLUMNS,
  jarvisPose,
  LAYOUT_SETTINGS,
  lineArea,
  lineBox,
  lines,
  middleBoxes,
  middleTaskPose,
  middleTaskScaleOf,
  middleTasksBox,
  nextTrickPose,
  ownTaskPose,
  quadOf,
  radioPose,
  radioTokenSpot,
  reachQuads,
  seats,
  seenQuads,
  TASK_CARD,
  TASKS_MAX,
  tableCard,
  tableLines,
  testChairs,
  trickBox,
  trickPose,
  tricksMaxOf,
  tricksPoses,
  VIEW_TILT,
  viewerZOf,
} from "./layout"

const ids = (count: number) => Array.from({ length: count }, (_, i) => `p${i}`)

/** Every table the board must hold: two to five players with the viewer seated, and a spectator's view up to four (a full table has no sixth chair for the spectator's empty one) */
const TABLES = [...[2, 3, 4, 5].map((count) => ({ count, seated: true })), ...[2, 3, 4].map((count) => ({ count, seated: false }))]
const where = ({ count, seated }: { count: number; seated: boolean }) => `${count} players${seated ? "" : ", spectator"}`

const WORLD = { x: 0, z: 0, yaw: 0 }

/** The view's members and order of a table, as `chairIds` reads them: the players in seat order, JARVIS last at two, the crew in `order` */
const crew = (players: string[], order: number[]) => ({ members: [...players, ...(players.length === 2 ? [null] : [])].map((playerId, member) => ({ playerId, member })), order }) as never

describe("the chairs of the table", () => {
  it("are the members in the crew's order, JARVIS where the commander seated it at two players, and one more for a spectator", () => {
    expect(chairIds(crew(["a", "b"], [0, 2, 1]))).toEqual(["a", JARVIS_CHAIR, "b"])
    expect(chairIds(crew(["a", "b"], [0, 1, 2]))).toEqual(["a", "b", JARVIS_CHAIR])
    expect(chairIds(crew(["a", "b", "c"], [0, 1, 2]))).toEqual(["a", "b", "c"])
    expect(chairsOf(2)).toBe(3)
    expect(chairsOf(5)).toBe(5)
    expect(chairsOf(4, false)).toBe(5)
  })

  it("put the viewer in front and the others on the ring in the crew's order, the turn passing to the viewer's left (clockwise, p. 4)", () => {
    const ring = seats(ids(4), "p0")
    expect(ring.get("p0")).toMatchObject({ x: 0, z: viewerZOf(4), yaw: 0 })
    expect(ring.get("p1")!.x).toBeLessThan(0)
    expect(ring.get("p3")!.x).toBeGreaterThan(0)
    expect(ring.get("p2")!.x).toBeCloseTo(0, 6)
    expect(ring.get("p2")!.z).toBeLessThan(0)
  })

  it("turn every seat toward the middle: the top of its frame, its least z, points at it", () => {
    for (const table of TABLES) {
      const ring = seats(testChairs(table.count), table.seated ? "p0" : null)
      for (const [id, seat] of ring) {
        if (seat.x === 0 && seat.z > 0) continue
        const top = pointInFrame({ x: 0, z: 0, yaw: seat.yaw }, { x: 0, z: -1 })
        const toMiddle = { x: -seat.x / Math.hypot(seat.x, seat.z), z: -seat.z / Math.hypot(seat.x, seat.z) }
        expect(top.x * toMiddle.x + top.z * toMiddle.z, `${id}, ${where(table)}`).toBeCloseTo(1, 9)
      }
    }
  })
})

describe("the line of a chair", () => {
  it("is along the axis of its seat, from the middle of the table outward: the plate, the task cards, the radio card and the tricks, then the hand, each clear of the next", () => {
    for (const table of TABLES) {
      for (const line of tableLines(table.count, table.seated)) {
        expect(line.plate.x, where(table)).toBeCloseTo(0, 9)
        expect(line.plateBox.maxZ, where(table)).toBeLessThanOrEqual(line.tasks.minZ + 1e-9)
        expect(line.tasks.maxZ, where(table)).toBeLessThanOrEqual(line.space.minZ + 1e-9)
        expect(line.space.maxZ, where(table)).toBeLessThanOrEqual(line.hand.minZ + 1e-9)
        expect(line.tasks.minX + line.tasks.maxX, where(table)).toBeCloseTo(0, 9)
        expect(line.space.minX + line.space.maxX, where(table)).toBeCloseTo(0, 9)
      }
    }
  })

  it("holds a hand of every size where it is: the room of another player's hand is that of the biggest, fourteen cards, as the camera sees it", () => {
    for (const count of [2, 3, 5]) {
      for (const line of tableLines(count).filter((each) => !each.viewer && !each.jarvis)) {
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

  it("sends a card that is played from the left end of the hand, as the viewer sees it", () => {
    const seat = seats(ids(3), "p0").get("p2")!
    const from = heldFrom(seat, 5, 3)
    const slots = heldLayout(5, seat, 3).map((pose) => pose.position.clone().applyAxisAngle(new Vector3(0, 1, 0), seat.yaw).add(new Vector3(seat.x, 0, seat.z)))
    const xs = slots.map((slot) => slot.x)
    expect([Math.min(...xs), Math.max(...xs)].some((x) => Math.abs(x - from.position.x) < 1e-6)).toBe(true)
  })

  it("lays JARVIS's seven columns where a hand stands at a table of two, each face-down card peeking out behind its face-up one, all of them within its line", () => {
    const jarvis = tableLines(2).find((line) => line.jarvis)!
    expect(jarvis).toBeDefined()
    for (let i = 0; i < JARVIS_COLUMNS; i++) {
      const up = jarvisPose(jarvis, i, true)
      const down = jarvisPose(jarvis, i, false)
      expect(up.position.y).toBeGreaterThan(down.position.y)
      for (const pose of [up, down]) {
        const local = pointInFrame({ x: 0, z: 0, yaw: -jarvis.seat.yaw }, { x: pose.position.x - jarvis.seat.x, z: pose.position.z - jarvis.seat.z })
        expect(local.x).toBeGreaterThanOrEqual(jarvis.hand.minX)
        expect(local.x).toBeLessThanOrEqual(jarvis.hand.maxX)
      }
    }
    expect(jarvisPose(jarvis, 0, true).position.distanceTo(jarvisPose(jarvis, 6, true).position)).toBeGreaterThan(0)
  })

  it("lands the next trick a member wins at the end of their row, and on the first place of the row when the count falls below none", () => {
    for (const count of [2, 4, 5]) {
      const chairs = chairsOf(count)
      for (const line of tableLines(count)) {
        expect(nextTrickPose(line, chairs, 3).position.toArray()).toEqual(tricksPoses(line, chairs, 4)[3]!.position.toArray())
        for (const taken of [-1, -3]) expect(nextTrickPose(line, chairs, taken).position.toArray()).toEqual(tricksPoses(line, chairs, 1)[0]!.position.toArray())
      }
    }
  })

  it("has a row of tricks as long as the attempt: 13 at three chairs, 10 at four, 8 at five", () => {
    expect([3, 4, 5].map(tricksMaxOf)).toEqual([13, 10, 8])
  })

  it("lays a member's radio token on their card at its top, middle or bottom as they read it, beside it in a dead zone, and alone where the card lies when there is none", () => {
    const chairs = chairsOf(4)
    for (const line of tableLines(4)) {
      const card = radioPose(line, chairs)
      const along = (place: Parameters<typeof radioTokenSpot>[2]) => {
        const spot = radioTokenSpot(line, chairs, place)
        return pointInFrame({ x: 0, z: 0, yaw: -line.seat.yaw }, { x: spot.x - card.position.x, z: spot.z - card.position.z })
      }
      expect(along("top").z).toBeLessThan(0)
      expect(along("bottom").z).toBeGreaterThan(0)
      expect(along("middle").z).toBeCloseTo(0, 9)
      expect(along("alone").z).toBeCloseTo(0, 9)
      expect(along(null).x).toBeGreaterThan(0)
    }
  })

  it("lays a member's task cards side by side in their row, within it, packed closer when there are more than four", () => {
    const chairs = chairsOf(3)
    for (const line of tableLines(3)) {
      for (const n of [1, 2, 4, 7]) {
        const xs = Array.from({ length: n }, (_, k) => pointInFrame({ x: 0, z: 0, yaw: -line.seat.yaw }, { x: ownTaskPose(line, chairs, k, n, false).position.x - line.seat.x, z: ownTaskPose(line, chairs, k, n, false).position.z - line.seat.z }).x)
        expect(xs).toEqual([...xs].sort((a, b) => a - b))
        expect(xs[0]! + xs.at(-1)!).toBeCloseTo(0, 9)
        expect(Math.min(...xs)).toBeGreaterThanOrEqual(line.tasks.minX - 1e-9)
        expect(Math.max(...xs)).toBeLessThanOrEqual(line.tasks.maxX + 1e-9)
      }
    }
  })
})

describe("the table", () => {
  it("never lays one chair's plate, task cards, space or hand over another's, nor over the trick or the task cards in the middle", () => {
    const over: string[] = []
    for (const table of TABLES) {
      const parts = tableLines(table.count, table.seated).flatMap((line, i) => [
        { name: `plate ${i}`, quad: quadOf(line.plateBox, line.seat), seat: i },
        { name: `tasks ${i}`, quad: quadOf(line.tasks, line.seat), seat: i },
        { name: `space ${i}`, quad: quadOf(line.space, line.seat), seat: i },
        ...(line.viewer ? [] : [{ name: `hand ${i}`, quad: quadOf(line.hand, line.seat), seat: i }]),
      ])
      const middle = middleBoxes(chairsOf(table.count, table.seated)).map((box, i) => ({ name: ["trick", "task cards"][i]!, quad: quadOf(box, WORLD) }))
      for (const part of parts) {
        for (const other of parts) if (other.seat > part.seat && polygonsOverlap(part.quad, other.quad)) over.push(`${part.name} and ${other.name}, ${where(table)}`)
        for (const shape of middle) if (polygonsOverlap(part.quad, shape.quad, 0.1)) over.push(`${part.name} and the ${shape.name}, ${where(table)}`)
      }
    }
    expect(over).toEqual([])
  })
})

describe("the area that picks a member", () => {
  it("holds their plate, their task cards, their space and another member's hand, and lies over no other chair's area nor over the middle", () => {
    const over: string[] = []
    for (const table of TABLES) {
      const placed = tableLines(table.count, table.seated)
      const areas = placed.map((line) => quadOf(lineBox(line), line.seat))
      const middle = middleBoxes(chairsOf(table.count, table.seated)).map((box) => quadOf(box, WORLD))
      placed.forEach((line, i) => {
        const box = lineBox(line)
        for (const part of [line.plateBox, line.tasks, line.space, ...(line.viewer ? [] : [line.hand])]) {
          expect(part.minX >= box.minX && part.maxX <= box.maxX && part.minZ >= box.minZ && part.maxZ <= box.maxZ, `${where(table)}, chair ${i}`).toBe(true)
        }
        for (let j = i + 1; j < areas.length; j++) if (polygonsOverlap(areas[i]!, areas[j]!)) over.push(`chairs ${i} and ${j}, ${where(table)}`)
        for (const shape of middle) if (polygonsOverlap(areas[i]!, shape, 0.1)) over.push(`chair ${i} and the middle, ${where(table)}`)
      })
    }
    expect(over).toEqual([])
  })

  it("lies on the table where its box lies in the frame of the seat, turned with the seat", () => {
    for (const line of tableLines(4)) {
      const area = lineArea(line)
      const corners = cornersOfBox({ minX: -area.width / 2, maxX: area.width / 2, minZ: -area.depth / 2, maxZ: area.depth / 2 }, area.at)
      const expected = quadOf(lineBox(line), line.seat)
      for (const [k, corner] of corners.entries()) {
        expect(corner.x).toBeCloseTo(expected[k]!.x, 6)
        expect(corner.z).toBeCloseTo(expected[k]!.z, 6)
      }
    }
  })
})

describe("the middle", () => {
  /** The footprint of a card of `size` on the table, its four corners */
  const footprint = (pose: Pose, size: { width: number; height: number }) =>
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([sx, sz]) => {
      const point = new Vector3((sx! * size.width) / 2, 0, (sz! * size.height) / 2).applyQuaternion(pose.quaternion).add(pose.position)
      return { x: point.x, z: point.z }
    })

  it("lays a card of the trick toward each chair, none over another, all within the box of the trick", () => {
    for (const table of TABLES) {
      const chairs = chairsOf(table.count, table.seated)
      const ring = seats(testChairs(table.count), table.seated ? "p0" : null)
      const poses = [...ring.values()].map((seat, order) => trickPose(seat, chairs, order, order))
      const box = trickBox(chairs)
      poses.forEach((pose, i) => {
        for (const corner of footprint(pose, tableCard(chairs))) {
          expect(corner.x, where(table)).toBeGreaterThanOrEqual(box.minX - 1e-9)
          expect(corner.x, where(table)).toBeLessThanOrEqual(box.maxX + 1e-9)
          expect(corner.z, where(table)).toBeGreaterThanOrEqual(box.minZ - 1e-9)
          expect(corner.z, where(table)).toBeLessThanOrEqual(box.maxZ + 1e-9)
        }
        poses.forEach((other, j) => j > i && expect(polygonsOverlap(footprint(pose, tableCard(chairs)), footprint(other, tableCard(chairs))), `cards ${i} and ${j}, ${where(table)}`).toBe(false))
      })
    }
  })

  it("lays the card of the viewer nearest them, and the card of the chair across farthest", () => {
    const ring = seats(ids(4), "p0")
    const near = trickPose(ring.get("p0")!, 4, 0, 1)
    const far = trickPose(ring.get("p2")!, 4, 1, 2)
    expect(near.position.z).toBeGreaterThan(far.position.z)
    expect(near.position.x).toBeCloseTo(0, 6)
  })

  it("lays the task cards given out in rows of five, centred, none over another, within the box of the middle, never wider than the trick", () => {
    for (const chairs of [3, 4, 5]) {
      const scale = middleTaskScaleOf(chairs)
      const size = { width: TASK_CARD.width * scale, height: TASK_CARD.height * scale }
      const box = middleTasksBox(chairs)
      expect(box.maxX - box.minX).toBeLessThanOrEqual(trickBox(chairs).maxX - trickBox(chairs).minX + 1e-9)
      for (let n = 1; n <= TASKS_MAX; n++) {
        const poses = Array.from({ length: n }, (_, k) => middleTaskPose(k, n, chairs, true))
        const xs = poses.map((pose) => pose.position.x)
        expect(Math.min(...xs) + Math.max(...xs), `${n} at ${chairs}`).toBeCloseTo(0, 9)
        poses.forEach((pose, i) => {
          for (const corner of footprint(pose, size)) {
            expect(corner.x).toBeGreaterThanOrEqual(box.minX - 1e-9)
            expect(corner.x).toBeLessThanOrEqual(box.maxX + 1e-9)
            expect(corner.z).toBeGreaterThanOrEqual(box.minZ - 1e-9)
            expect(corner.z).toBeLessThanOrEqual(box.maxZ + 1e-9)
          }
          poses.forEach((other, j) => j > i && expect(polygonsOverlap(footprint(pose, size), footprint(other, size)), `task ${i} and ${j} of ${n}`).toBe(false))
        })
      }
    }
  })
})

describe("the cards that lie on the table", () => {
  it("are of one size at a table, and the hands of the others are 0.8 of it (`HELD_CARD_RATIO`)", () => {
    for (const count of [2, 4, 5]) {
      const chairs = chairsOf(count)
      const scale = cardScaleOf(chairs)
      const seat = seats(testChairs(count), "p0").get("p1")!
      expect(trickPose(seat, chairs, 0, 3).scale).toBeCloseTo(scale, 9)
      for (const pose of heldLayout(4, seat, chairs)) expect(pose.scale).toBeCloseTo(scale * HELD_CARD_RATIO, 9)
    }
  })

  it("are smaller as the table fills, from the table of three chairs to the table of five", () => {
    const scales = [3, 4, 5].map((chairs) => cardScaleOf(chairs))
    expect(scales).toEqual([...scales].sort((a, b) => b - a))
    expect(scales[0]).toBe(LAYOUT_SETTINGS.cardScale3)
    expect(scales[2]).toBe(LAYOUT_SETTINGS.cardScale5)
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

/** A card of a pose in the frame of the camera (the viewer's hand), as the polygon it covers on the screen */
function cardOnScreen(camera: PerspectiveCamera, pose: Pose): Polygon {
  return CORNERS.map(([sx, sy]) => onScreen(camera, camera.localToWorld(new Vector3((sx * CARD.width) / 2, (sy * CARD.height) / 2, 0).multiplyScalar(pose.scale).applyQuaternion(pose.quaternion).add(pose.position))))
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
      const camera = cameraOf(4, aspect, true)
      for (let n = 1; n <= HAND_MAX; n++) {
        for (const pose of screenHandLayout(n, viewOf(camera), CARD, HAND_SETTINGS)) {
          for (const corner of cardOnScreen(camera, pose)) {
            expect(corner.x, `a hand of ${n} at ${aspect}`).toBeGreaterThanOrEqual(-1.1)
            expect(corner.x, `a hand of ${n} at ${aspect}`).toBeLessThanOrEqual(-1 + HAND_SETTINGS.room * 2 + 0.12)
            expect(corner.y, `a hand of ${n} at ${aspect}`).toBeLessThanOrEqual(-0.2)
          }
        }
      }
    }
  })

  it("never covers the viewer's plate or task cards, another member's plate, space or hand, nor the middle of the table, in any window, whatever the hand holds", () => {
    const over: string[] = []
    for (const { count } of TABLES.filter((table) => table.seated)) {
      const chairs = chairsOf(count)
      for (const aspect of [1, ...ASPECTS]) {
        const camera = cameraOf(count, aspect, true)
        const shapes = [
          ...tableLines(count).flatMap((line, k) => [
            { name: k === 0 ? "the viewer's plate" : `the plate of chair ${k}`, quad: quadOf(line.plateBox, line.seat) },
            { name: k === 0 ? "the viewer's task cards" : `the task cards of chair ${k}`, quad: quadOf(line.tasks, line.seat) },
            ...(line.viewer ? [] : [{ name: `the space of chair ${k}`, quad: quadOf(line.space, line.seat) }, { name: `the hand of chair ${k}`, quad: quadOf(line.hand, line.seat) }]),
          ]),
          ...middleBoxes(chairs).map((box, i) => ({ name: ["the trick", "the task cards of the middle"][i]!, quad: cornersOfBox(box, WORLD) })),
        ]
        for (const size of [1, 7, HAND_MAX]) {
          screenHandLayout(size, viewOf(camera), CARD, HAND_SETTINGS).forEach((pose, i) => {
            const card = cardOnScreen(camera, pose)
            for (const shape of shapes) if (overlaps(card, flatOnScreen(camera, shape.quad))) over.push(`card ${i} of a hand of ${size} and ${shape.name}, ${count} players, aspect ${aspect}`)
          })
        }
      }
    }
    expect(over).toEqual([])
  })
})

describe("what the camera is given", () => {
  it("is the plate, the task cards, the space and the hand of every chair (the viewer's the band their hand is held over) and the middle, and a point for the mirror image of each of their corners", () => {
    for (const table of TABLES) {
      const shapes = tableLines(table.count, table.seated).length * 4 + middleBoxes().length
      const seen = seenQuads(table.count, table.seated)
      expect(seen.filter((quad) => quad.length === 4), where(table)).toHaveLength(shapes)
      expect(seen.filter((quad) => quad.length === 1), where(table)).toHaveLength(shapes * 4)
      expect(reachQuads(table.count, table.seated), where(table)).toHaveLength(tableLines(table.count, table.seated).filter((line) => !line.viewer && !line.jarvis).length)
    }
  })

  it("reaches as far to the left as to the right at every depth, so that the camera stands across the table", () => {
    for (const table of TABLES) {
      const xs = seenQuads(table.count, table.seated)
        .flat()
        .map((point) => point.x)
      expect(Math.min(...xs) + Math.max(...xs), where(table)).toBeCloseTo(0, 9)
    }
  })

  it("is made for the chairs of the table: JARVIS's at two, one more for a spectator", () => {
    expect(lines(testChairs(2), "p0").size).toBe(3)
    expect(lines(testChairs(3), null).size).toBe(3)
  })
})
