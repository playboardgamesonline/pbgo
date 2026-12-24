import { aspectScale, boxesOverlap, cornersOfBox, frameBoxOfPoses, HELD_CARD_RATIO, placeCamera, pointInFrame, polygonsOverlap, type Pose, screenHandLayout, screenViewOf } from "@pbgo/table"
import { PerspectiveCamera, Vector3 } from "three"
import { describe, expect, it } from "vitest"
import { CAMERA, fitFor } from "./camera"
import {
  bandOf,
  BID_BANDS,
  bidCard,
  type BidKind,
  bidRowBox,
  bidRowPose,
  CARD,
  cardScaleOf,
  chairIds,
  chairsOf,
  GHOST,
  HAND_MAX,
  HAND_SETTINGS,
  heldFrom,
  heldLayout,
  LAYOUT_SETTINGS,
  leadBox,
  lines,
  middleBoxes,
  nextTrickPose,
  reachQuads,
  seats,
  seenQuads,
  tableCard,
  tableLines,
  trickBox,
  trickPose,
  tricksPoses,
  VIEW_TILT,
  viewerZOf,
} from "./layout"

const ids = (count: number) => Array.from({ length: count }, (_, i) => `p${i}`)

/** Every table the board must hold: two to eight players with the viewer seated, and a spectator's view up to seven (a full table has no ninth chair for the spectator's empty one) */
const TABLES = [...[2, 3, 4, 5, 6, 7, 8].map((count) => ({ count, seated: true })), ...[2, 3, 4, 5, 6, 7].map((count) => ({ count, seated: false }))]
const where = ({ count, seated }: { count: number; seated: boolean }) => `${count} players${seated ? "" : ", spectator"}`

const WORLD = { x: 0, z: 0, yaw: 0 }

describe("the chairs of the table", () => {
  it("are the players in turn order, and at two players Graybeard's ghost between them (p. 15), and one more for a spectator", () => {
    expect(chairIds(["a", "b"])).toEqual(["a", GHOST, "b"])
    expect(chairIds(["a", "b", "c"])).toEqual(["a", "b", "c"])
    expect(chairsOf(2)).toBe(3)
    expect(chairsOf(5)).toBe(5)
    expect(chairsOf(5, false)).toBe(6)
  })

  it("put the viewer in front and the others on the ring in turn order, the turn passing to the viewer's left (clockwise, p. 7)", () => {
    const ring = seats(ids(4), "p0")
    expect(ring.get("p0")).toMatchObject({ x: 0, z: viewerZOf(4), yaw: 0 })
    // the player after the viewer sits on their left, which is the least x as the camera sees the table; the last sits on their right
    expect(ring.get("p1")!.x).toBeLessThan(0)
    expect(ring.get("p3")!.x).toBeGreaterThan(0)
    expect(ring.get("p2")!.x).toBeCloseTo(0, 6)
    expect(ring.get("p2")!.z).toBeLessThan(0)
  })

  it("turn every seat toward the middle: the top of its frame, its least z, points at it", () => {
    for (const table of TABLES) {
      const ring = seats(chairIds(ids(table.count)), table.seated ? "p0" : null)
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
  it("is along the axis of its seat, from the middle of the table outward: the plate, then the play area, then the hand, each clear of the next", () => {
    for (const table of TABLES) {
      for (const line of tableLines(table.count, table.seated)) {
        expect(line.plate.x, where(table)).toBeCloseTo(0, 9)
        expect(line.plateBox.maxZ, where(table)).toBeLessThanOrEqual(line.play.minZ + 1e-9)
        expect(line.play.maxZ, where(table)).toBeLessThanOrEqual(line.hand.minZ + 1e-9)
        expect(line.play.minX + line.play.maxX, where(table)).toBeCloseTo(0, 9)
      }
    }
  })

  it("holds a hand of every size where it is: the room of an opponent's hand is that of the biggest, ten cards, as the camera sees it", () => {
    for (const count of [3, 5, 8]) {
      for (const line of tableLines(count).filter((each) => !each.viewer && !each.ghost)) {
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

  it("gives Graybeard's ghost a chair of his own at a table of two: his pile where a hand stands, and no bid card", () => {
    const ghost = tableLines(2).find((line) => line.ghost)!
    expect(ghost).toBeDefined()
    expect(ghost.play.maxX - ghost.play.minX).toBeLessThan(tableLines(2).find((line) => !line.ghost && !line.viewer)!.play.maxX - tableLines(2).find((line) => !line.ghost && !line.viewer)!.play.minX)
  })

  it("lands the next trick a chair takes at the end of its row, and on the first place of the row when the count falls below none (the log and the view part, as when a debug command rigs the table)", () => {
    for (const count of [2, 5, 8]) {
      const chairs = chairsOf(count)
      for (const line of tableLines(count)) {
        expect(nextTrickPose(line, chairs, 3).position.toArray()).toEqual(tricksPoses(line, chairs, 4)[3]!.position.toArray())
        for (const taken of [-1, -3]) expect(nextTrickPose(line, chairs, taken).position.toArray()).toEqual(tricksPoses(line, chairs, 1)[0]!.position.toArray())
      }
    }
  })
})

describe("the table", () => {
  it("never lays one chair's plate, play area or hand over another's, nor over the trick or the bid cards in the middle", () => {
    const over: string[] = []
    for (const table of TABLES) {
      const parts = tableLines(table.count, table.seated).flatMap((line, i) => [
        { name: `plate ${i}`, quad: cornersOfBox(line.plateBox, line.seat), seat: i },
        { name: `play area ${i}`, quad: cornersOfBox(line.play, line.seat), seat: i },
        ...(line.viewer ? [] : [{ name: `hand ${i}`, quad: cornersOfBox(line.hand, line.seat), seat: i }]),
      ])
      const middle = middleBoxes(chairsOf(table.count, table.seated)).map((box, i) => ({ name: ["trick", "bid cards"][i]!, quad: cornersOfBox(box, WORLD) }))
      for (const part of parts) {
        for (const other of parts) if (other.seat > part.seat && polygonsOverlap(part.quad, other.quad)) over.push(`${part.name} and ${other.name}, ${where(table)}`)
        for (const shape of middle) if (polygonsOverlap(part.quad, shape.quad, 0.1)) over.push(`${part.name} and the ${shape.name}, ${where(table)}`)
      }
    }
    expect(over).toEqual([])
  })
})

describe("the trick", () => {
  /** The footprint of a card of the trick on the table, its four corners */
  const footprint = (pose: Pose, chairs: number) => {
    const card = tableCard(chairs)
    return [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ].map(([sx, sz]) => {
      const point = new Vector3((sx! * card.width) / 2, 0, (sz! * card.height) / 2).applyQuaternion(pose.quaternion).multiplyScalar(1).add(pose.position)
      return { x: point.x, z: point.z }
    })
  }

  it("lays a card for each chair, none over another, all within the box of the trick", () => {
    for (const table of TABLES) {
      const chairs = chairsOf(table.count, table.seated)
      const ring = seats(chairIds(ids(table.count)), table.seated ? "p0" : null)
      const poses = [...ring.values()].map((seat, order) => trickPose(seat, chairs, order, order))
      const box = trickBox(chairs)
      poses.forEach((pose, i) => {
        for (const corner of footprint(pose, chairs)) {
          expect(corner.x, where(table)).toBeGreaterThanOrEqual(box.minX - 1e-9)
          expect(corner.x, where(table)).toBeLessThanOrEqual(box.maxX + 1e-9)
          expect(corner.z, where(table)).toBeGreaterThanOrEqual(box.minZ - 1e-9)
          expect(corner.z, where(table)).toBeLessThanOrEqual(box.maxZ + 1e-9)
        }
        poses.forEach((other, j) => j > i && expect(polygonsOverlap(footprint(pose, chairs), footprint(other, chairs)), `cards ${i} and ${j}, ${where(table)}`).toBe(false))
      })
    }
  })

  it("lays the trick in a line across the middle in the order it is played, the first card on the left", () => {
    const ring = seats(ids(4), "p0")
    const poses = [0, 1, 2, 3].map((order) => trickPose(ring.get(`p${(order + 2) % 4}`)!, 4, order, order))
    poses.slice(1).forEach((pose, i) => expect(pose.position.x).toBeGreaterThan(poses[i]!.position.x))
    for (const pose of poses) expect(pose.position.z).toBeCloseTo(poses[0]!.position.z, 9)
    expect(poses[0]!.position.x + poses[3]!.position.x).toBeCloseTo(0, 9)
  })
})

describe("the pictogram of the lead suit", () => {
  it("lies at the left of the first card of the trick, where no card covers it, clear of every plate, play area and hand", () => {
    for (const table of TABLES) {
      const chairs = chairsOf(table.count, table.seated)
      const box = leadBox(chairs)
      expect(box.maxX, where(table)).toBeLessThan(trickBox(chairs).minX)
      const quad = cornersOfBox(box, WORLD)
      for (const line of tableLines(table.count, table.seated)) {
        for (const other of [line.plateBox, line.play, line.hand]) expect(polygonsOverlap(quad, cornersOfBox(other, line.seat)), `${line.id}, ${where(table)}`).toBe(false)
      }
    }
  })
})

describe("the bid cards", () => {
  it("lie across the middle while the viewer bids, side by side, the 0–4 on the left, within the trick's room, as big as they may be", () => {
    const rows: BidKind[][] = [["low"], ["low", "high"], ["low", "high", "ten"]]
    for (const chairs of [3, 5, 8]) {
      const room = trickBox(chairs)
      for (const kinds of rows) {
        const card = bidCard(chairs, kinds)
        const poses = kinds.map((_, k) => bidRowPose(k, kinds, chairs))
        const xs = poses.map((pose) => pose.position.x)
        expect(xs, `${kinds.join(",")} at ${chairs}`).toEqual([...xs].sort((a, b) => a - b))
        const left = xs[0]! - card.width / 2
        const right = xs.at(-1)! + (kinds.at(-1) === "ten" ? card.height : card.width) / 2
        expect(left + right, `${kinds.join(",")} at ${chairs}`).toBeCloseTo(0, 9)
        expect(left).toBeGreaterThanOrEqual(room.minX - 1e-9)
        expect(right).toBeLessThanOrEqual(room.maxX + 1e-9)
        for (const pose of poses) expect(pose.scale).toBeCloseTo(card.scale, 9)
      }
      // a row of two is as big as the table lets it be, a row of three a little smaller
      expect(bidCard(chairs, ["low", "high", "ten"]).scale).toBeLessThanOrEqual(bidCard(chairs).scale)
      expect(bidCard(chairs).height).toBeCloseTo(bidRowBox(chairs).maxZ - bidRowBox(chairs).minZ, 9)
    }
  })

  it("print five numbers in five bands of the same depth, from the red frame's top to its foot (the owner's faces, rows 58 to 640 of 700), each a press of its own", () => {
    const height = bidCard(5).height
    const bands = Array.from({ length: BID_BANDS.count }, (_, i) => bandOf(i, height))
    bands.forEach((band, i) => {
      expect(band.depth).toBeCloseTo(((640 - 58) / 700 / 5) * height, 9)
      if (i > 0) expect(band.z - bands[i - 1]!.z).toBeCloseTo(band.depth, 9)
    })
    expect(bands[0]!.z - bands[0]!.depth / 2).toBeCloseTo((58 / 700 - 0.5) * height, 9)
    expect(bands[4]!.z + bands[4]!.depth / 2).toBeCloseTo((640 / 700 - 0.5) * height, 9)
  })
})

describe("the cards that lie on the table", () => {
  it("are of one size at a table, and the hands of the opponents are 0.8 of it (`HELD_CARD_RATIO`)", () => {
    for (const count of [2, 5, 8]) {
      const chairs = chairsOf(count)
      const scale = cardScaleOf(chairs)
      const seat = seats(chairIds(ids(count)), "p0").get("p1")!
      expect(trickPose(seat, chairs, 0, 3).scale).toBeCloseTo(scale, 9)
      for (const pose of heldLayout(4, seat, chairs)) expect(pose.scale).toBeCloseTo(scale * HELD_CARD_RATIO, 9)
    }
  })

  it("are smaller as the table fills, in steps from the table of three chairs to the table of eight", () => {
    const scales = [3, 4, 5, 6, 7, 8].map((chairs) => cardScaleOf(chairs))
    expect(scales).toEqual([...scales].sort((a, b) => b - a))
    expect(scales[0]).toBe(LAYOUT_SETTINGS.cardScale3)
    expect(scales[5]).toBe(LAYOUT_SETTINGS.cardScale8)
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

  it("never covers the viewer's plate or play area, an opponent's plate, play area or hand, nor the middle of the table, in any window, whatever the hand holds", () => {
    const over: string[] = []
    for (const { count } of TABLES.filter((table) => table.seated)) {
      const chairs = chairsOf(count)
      for (const aspect of [1, ...ASPECTS]) {
        const camera = cameraOf(count, aspect, true)
        const shapes = [
          ...tableLines(count).flatMap((line, k) => [
            { name: k === 0 ? "the viewer's plate" : `the plate of chair ${k}`, quad: cornersOfBox(line.plateBox, line.seat) },
            { name: k === 0 ? "the viewer's play area" : `the play area of chair ${k}`, quad: cornersOfBox(line.play, line.seat) },
            ...(line.viewer ? [] : [{ name: `the hand of chair ${k}`, quad: cornersOfBox(line.hand, line.seat) }]),
          ]),
          ...middleBoxes(chairs).map((box, i) => ({ name: ["the trick", "the bid cards"][i]!, quad: cornersOfBox(box, WORLD) })),
        ]
        for (const size of [1, 5, HAND_MAX]) {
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
  it("is the plate, the play area and the hand of every chair (the viewer's the band their hand is held over) and the middle, and a point for the mirror image of each of their corners", () => {
    for (const table of TABLES) {
      const shapes = tableLines(table.count, table.seated).length * 3 + middleBoxes().length
      const seen = seenQuads(table.count, table.seated)
      expect(seen.filter((quad) => quad.length === 4), where(table)).toHaveLength(shapes)
      expect(seen.filter((quad) => quad.length === 1), where(table)).toHaveLength(shapes * 4)
      expect(reachQuads(table.count, table.seated), where(table)).toHaveLength(tableLines(table.count, table.seated).filter((line) => !line.viewer && !line.ghost).length)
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

  it("is made for the chairs of the table: the ghost's at two, one more for a spectator", () => {
    expect(lines(chairIds(ids(2)), "p0").size).toBe(3)
    expect(lines(chairIds(ids(3)), null).size).toBe(3)
  })
})

it("keeps the boxes of the middle of the table clear of the cards that lie in it: the bid cards are only there while nobody has played", () => {
  for (const chairs of [3, 5, 8]) expect(boxesOverlap(trickBox(chairs), bidRowBox(chairs))).toBe(true)
})
