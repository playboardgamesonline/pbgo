import { PerspectiveCamera, Plane, Quaternion, Raycaster, Vector2, Vector3 } from "three"
import { describe, expect, it } from "vitest"
import { boxAbove, boxesOverlap, boxOfPoses, boxOfRect, centreOf, cornersOfBox, frameBoxOfPoses, joinBoxes, onAxis, type Place, pointInFrame, polygonsOverlap, cornersOfSeenCard, seenBoxOfPoses, seenCardsOfPoses, type TableBox } from "./box"
import { fan, inFrame, row, type Spot } from "./layout"
import { onTable, type Pose } from "./pose"
import { aspectScale, type CameraSettings, eyeOf, placeCamera } from "./table/camera"

const SIZE = { width: 1.2, height: 1.8 }

describe("boxOfRect", () => {
  it("is the rectangle itself when it is not turned", () => {
    expect(boxOfRect({ x: 2, z: -3, width: 6, depth: 2 })).toEqual({ minX: -1, maxX: 5, minZ: -4, maxZ: -2 })
  })

  it("swaps its width and its depth for a quarter turn, either way", () => {
    for (const yaw of [Math.PI / 2, -Math.PI / 2, (3 * Math.PI) / 2]) {
      const box = boxOfRect({ x: 0, z: 0, width: 6, depth: 2, yaw })
      expect(box.maxX - box.minX).toBeCloseTo(2)
      expect(box.maxZ - box.minZ).toBeCloseTo(6)
    }
  })

  it("is as it was for a half turn, and wider for an eighth of one", () => {
    const half = boxOfRect({ x: 1, z: 1, width: 6, depth: 2, yaw: Math.PI })
    expect(half.maxX - half.minX).toBeCloseTo(6)
    const eighth = boxOfRect({ x: 0, z: 0, width: 6, depth: 2, yaw: Math.PI / 4 })
    expect(eighth.maxX - eighth.minX).toBeCloseTo((6 + 2) * Math.SQRT1_2)
    expect(centreOf(eighth)).toEqual({ x: 0, z: 0 })
  })
})

describe("boxAbove", () => {
  const hand: TableBox = { minX: -1, maxX: 3, minZ: 2, maxZ: 3 }

  it("stands on the middle's side of a box (toward its least z), the gap clear of it, and as wide and as deep as asked", () => {
    const area = boxAbove(hand, { width: 1.5, depth: 2 }, 0.25)
    expect(area.maxZ).toBeCloseTo(hand.minZ - 0.25)
    expect(area.minZ).toBeCloseTo(hand.minZ - 0.25 - 2)
    expect(area.maxX - area.minX).toBeCloseTo(1.5)
  })

  it("is centred on the box it stands beside unless it is given an x, and never overlaps it", () => {
    expect(centreOf(boxAbove(hand, { width: 1.5, depth: 2 })).x).toBeCloseTo(1)
    expect(centreOf(boxAbove(hand, { width: 1.5, depth: 2 }, 0, 0)).x).toBeCloseTo(0)
    expect(boxesOverlap(boxAbove(hand, { width: 1.5, depth: 2 }), hand)).toBe(false)
  })

  it("lines the things of a seat up, each above the one before: the hand, the play area above it and the plate above both", () => {
    const area = boxAbove(hand, { width: 1.5, depth: 2 }, 0.25)
    const seat = joinBoxes([hand, area])!
    expect(seat.minZ).toBeCloseTo(area.minZ)
    expect(seat.maxZ).toBeCloseTo(hand.maxZ)
  })
})

describe("onAxis", () => {
  it("is as far to the left of the axis as to the right, and keeps the depth of the box", () => {
    expect(onAxis({ minX: -1, maxX: 3, minZ: -2, maxZ: 1 })).toEqual({ minX: -3, maxX: 3, minZ: -2, maxZ: 1 })
    expect(onAxis({ minX: -4, maxX: 0.5, minZ: 0, maxZ: 2 })).toEqual({ minX: -4, maxX: 4, minZ: 0, maxZ: 2 })
  })

  it("centres what is placed from it on the axis", () => {
    expect(centreOf(onAxis({ minX: 1, maxX: 3, minZ: 0, maxZ: 1 })).x).toBeCloseTo(0)
  })
})

describe("joinBoxes", () => {
  it("holds every box, and skips a player who has no cards", () => {
    const a: TableBox = { minX: 0, maxX: 1, minZ: 0, maxZ: 1 }
    const b: TableBox = { minX: 3, maxX: 4, minZ: -2, maxZ: -1 }
    expect(joinBoxes([a, null, b])).toEqual({ minX: 0, maxX: 4, minZ: -2, maxZ: 1 })
    expect(joinBoxes([null])).toBeNull()
    expect(joinBoxes([])).toBeNull()
  })
})

describe("boxOfPoses", () => {
  it("is the footprint of a card lying face up: its top edge points to -z", () => {
    const box = boxOfPoses([onTable(2, 3)], SIZE)!
    expect(box.minX).toBeCloseTo(2 - 0.6)
    expect(box.maxX).toBeCloseTo(2 + 0.6)
    expect(box.minZ).toBeCloseTo(3 - 0.9)
    expect(box.maxZ).toBeCloseTo(3 + 0.9)
  })

  it("scales a card by its pose, and turns it by its yaw", () => {
    const small = boxOfPoses([onTable(0, 0, { scale: 0.5 })], SIZE)!
    expect(small.maxX - small.minX).toBeCloseTo(0.6)
    const sideways = boxOfPoses([onTable(0, 0, { yaw: Math.PI / 2 })], SIZE)!
    expect(sideways.maxX - sideways.minX).toBeCloseTo(1.8)
    expect(sideways.maxZ - sideways.minZ).toBeCloseTo(1.2)
  })

  it("holds a whole row, and takes the same box face down", () => {
    const up = boxOfPoses(row(5, { gap: 1.4 }), SIZE)!
    const down = boxOfPoses(row(5, { gap: 1.4, face: "down" }), SIZE)!
    expect(up.maxX - up.minX).toBeCloseTo(4 * 1.4 + 1.2)
    expect(up.maxZ - up.minZ).toBeCloseTo(1.8)
    expect(down.minX).toBeCloseTo(up.minX)
    expect(down.maxZ).toBeCloseTo(up.maxZ)
  })

  it("is the covered part of the table for a card that stands up toward the viewer", () => {
    // a fan whose cards lean over by 0.6 rad covers less depth than a card lying flat
    const flat = boxOfPoses(fan(1, { gap: 1 }), SIZE)!
    const leaning = boxOfPoses(fan(1, { gap: 1, tilt: 0.6 }), SIZE)!
    expect(leaning.maxZ - leaning.minZ).toBeLessThan(flat.maxZ - flat.minZ)
    expect(leaning.maxZ - leaning.minZ).toBeCloseTo(1.8 * Math.cos(0.6))
  })

  it("is what the camera sees of a card that stands off the table, which hides the table behind it", () => {
    // a hand that leans toward its player, raised: its top edge is high, so it covers the table farther from the viewer than where it lies
    const hand = fan(3, { gap: 1.2, y: 1.1, z: 6, tilt: 0.6 })
    const lying = boxOfPoses(hand, SIZE)!
    const seen = boxOfPoses(hand, SIZE, { tilt: 42 })!
    expect(seen.minZ).toBeLessThan(lying.minZ)
    expect(seen.minX).toBeCloseTo(lying.minX)
    expect(seen.maxX).toBeCloseTo(lying.maxX)
    // the top corners are at y = 1.1 + 0.9 * sin(0.6), which the view carries back by that times the tangent of the tilt
    expect(lying.minZ - seen.minZ).toBeCloseTo((1.1 + 0.9 * Math.sin(0.6)) * Math.tan((42 * Math.PI) / 180), 1)
  })

  it("is the same for a card that lies flat on the table, but for the hair of its height", () => {
    const flat = boxOfPoses(row(4, { gap: 1.4 }), SIZE)!
    const seen = boxOfPoses(row(4, { gap: 1.4 }), SIZE, { tilt: 42 })!
    expect(seen.minZ).toBeCloseTo(flat.minZ, 1)
    expect(seen.maxZ).toBeCloseTo(flat.maxZ, 1)
  })

  it("takes the frame a layout is drawn in, as a zone does", () => {
    const framed = boxOfPoses(row(3, { gap: 2 }), SIZE, { frame: { x: 4, z: -3, yaw: Math.PI / 2 } })!
    // the row runs along x in its frame: a quarter turn lays it along z, and the cards turn with it
    expect(framed.maxX - framed.minX).toBeCloseTo(1.8)
    expect(framed.maxZ - framed.minZ).toBeCloseTo(4 + 1.2)
    expect(centreOf(framed).x).toBeCloseTo(4)
    expect(centreOf(framed).z).toBeCloseTo(-3)
  })

  it("has no box for no card", () => {
    expect(boxOfPoses([], SIZE)).toBeNull()
  })
})

describe("boxesOverlap", () => {
  const a: TableBox = { minX: 0, maxX: 2, minZ: 0, maxZ: 2 }
  it("tells boxes that cover the same part of the table", () => {
    expect(boxesOverlap(a, { minX: 1, maxX: 3, minZ: 1, maxZ: 3 })).toBe(true)
    expect(boxesOverlap(a, { minX: 3, maxX: 4, minZ: 0, maxZ: 2 })).toBe(false)
  })

  it("lets two boxes that only touch be, and counts them for a clear space asked", () => {
    const touching: TableBox = { minX: 2, maxX: 4, minZ: 0, maxZ: 2 }
    expect(boxesOverlap(a, touching)).toBe(false)
    expect(boxesOverlap(a, touching, 0.1)).toBe(true)
    expect(boxesOverlap(a, { minX: 2.2, maxX: 4, minZ: 0, maxZ: 2 }, 0.1)).toBe(false)
  })
})

describe("pointInFrame", () => {
  it("turns a point first, then moves it, as inFrame does for a pose", () => {
    const placed = pointInFrame({ x: 4, z: -3, yaw: Math.PI / 2 }, { x: 2, z: 0 })
    expect(placed.x).toBeCloseTo(4)
    expect(placed.z).toBeCloseTo(-5)
    const half = pointInFrame({ x: 0, z: 0, yaw: Math.PI }, { x: 1, z: 2 })
    expect(half.x).toBeCloseTo(-1)
    expect(half.z).toBeCloseTo(-2)
    expect(pointInFrame({ x: 1, z: 1 }, { x: 2, z: 3 })).toEqual({ x: 3, z: 4 })
  })

  it("lands where inFrame puts a card laid there", () => {
    const frame = { x: 5, z: 2, yaw: 0.7 }
    const place = inFrame(frame, onTable(1.5, -2))
    const point = pointInFrame(frame, { x: 1.5, z: -2 })
    expect(point.x).toBeCloseTo(place.position.x)
    expect(point.z).toBeCloseTo(place.position.z)
  })
})

describe("frameBoxOfPoses", () => {
  it("is the box of the layout as it is drawn, whatever the frame: the frame only says where it lies", () => {
    for (const yaw of [0, 1, Math.PI, -2]) {
      const box = frameBoxOfPoses(row(3, { gap: 2 }), SIZE, { x: 7, z: -3, yaw })!
      expect(box.maxX - box.minX).toBeCloseTo(4 + 1.2)
      expect(box.maxZ - box.minZ).toBeCloseTo(1.8)
      expect(centreOf(box).x).toBeCloseTo(0)
      expect(centreOf(box).z).toBeCloseTo(0)
    }
  })

  it("lies where the world box of the same cards lies, once its corners are put in the world", () => {
    const frame = { x: 4, z: -3, yaw: 0.9 }
    const local = frameBoxOfPoses(row(4, { gap: 1.5 }), SIZE, frame)!
    const world = boxOfPoses(row(4, { gap: 1.5 }), SIZE, { frame })!
    const corners = cornersOfBox(local, frame)
    // the corners of the cards' box are as far out as the cards' own corners, which the world box holds
    for (const corner of corners) {
      expect(corner.x).toBeGreaterThanOrEqual(world.minX - 1e-9)
      expect(corner.x).toBeLessThanOrEqual(world.maxX + 1e-9)
      expect(corner.z).toBeGreaterThanOrEqual(world.minZ - 1e-9)
      expect(corner.z).toBeLessThanOrEqual(world.maxZ + 1e-9)
    }
  })

  it("moves the part that a card standing off the table hides toward the screen's way up, which the frame turns with the seat", () => {
    const hand = fan(3, { gap: 1.2, y: 1.1, z: 0, tilt: 0.6 })
    const lying = frameBoxOfPoses(hand, SIZE, { x: 0, z: 0, yaw: 0 })!
    const seen = frameBoxOfPoses(hand, SIZE, { x: 0, z: 0, yaw: 0 }, { tilt: 42 })!
    // not turned: the screen's way up is the least z of the frame
    expect(seen.minZ).toBeLessThan(lying.minZ)
    // turned half a turn, the screen's way up is the most z of the frame: the hidden part is on the player's side, away from the middle
    const turned = frameBoxOfPoses(hand, SIZE, { x: 0, z: 0, yaw: Math.PI }, { tilt: 42 })!
    const turnedLying = frameBoxOfPoses(hand, SIZE, { x: 0, z: 0, yaw: Math.PI })!
    expect(turned.maxZ).toBeGreaterThan(turnedLying.maxZ)
    // no corner moves toward the middle of the table: the part hidden is only ever added on the player's side
    expect(turned.minZ).toBeGreaterThanOrEqual(turnedLying.minZ - 1e-9)
    // a quarter turn: the screen's way up is the frame's x
    const sideways = frameBoxOfPoses(hand, SIZE, { x: 0, z: 0, yaw: Math.PI / 2 }, { tilt: 42 })!
    const sidewaysLying = frameBoxOfPoses(hand, SIZE, { x: 0, z: 0, yaw: Math.PI / 2 })!
    expect(sideways.maxX).toBeGreaterThan(sidewaysLying.maxX)
    expect(sideways.minZ).toBeCloseTo(sidewaysLying.minZ)
  })

  it("has no box for no card", () => {
    expect(frameBoxOfPoses([], SIZE, { x: 0, z: 0, yaw: 0 })).toBeNull()
  })
})

describe("polygonsOverlap", () => {
  const square = (x: number, z: number, size = 2, turn = 0): Place[] => cornersOfBox({ minX: -size / 2, maxX: size / 2, minZ: -size / 2, maxZ: size / 2 }, { x, z, yaw: turn })

  it("tells squares that cover each other from squares that are apart", () => {
    expect(polygonsOverlap(square(0, 0), square(1, 1))).toBe(true)
    expect(polygonsOverlap(square(0, 0), square(3, 0))).toBe(false)
    expect(polygonsOverlap(square(0, 0), square(0, -3))).toBe(false)
  })

  it("lets two squares that only touch lie side by side", () => {
    expect(polygonsOverlap(square(0, 0), square(2, 0))).toBe(false)
    expect(polygonsOverlap(square(0, 0), square(1.99, 0))).toBe(true)
  })

  it("tells turned things apart by their shape, not by the boxes that hold them", () => {
    // A square turned a quarter of a turn and a half, a diamond: its corner points at a square that its own box would cover
    const diamond = square(0, 0, 2, Math.PI / 4)
    const corner = square(1.3, 1.3, 0.5)
    expect(boxesOverlap(boxOfRect({ x: 0, z: 0, width: 2, depth: 2, yaw: Math.PI / 4 }), boxOfRect({ x: 1.3, z: 1.3, width: 0.5, depth: 0.5 }))).toBe(true)
    expect(polygonsOverlap(diamond, corner)).toBe(false)
    expect(polygonsOverlap(diamond, square(0.9, 0.9, 0.5))).toBe(true)
  })

  it("keeps a clear space apart when it is given one", () => {
    expect(polygonsOverlap(square(0, 0), square(2.3, 0), 0.25)).toBe(false)
    expect(polygonsOverlap(square(0, 0), square(2.3, 0), 0.35)).toBe(true)
  })

  it("takes the corners of a box drawn in a seat's frame, turned with it", () => {
    const frame = { x: -4, z: -1, yaw: Math.PI / 2 }
    const plate = cornersOfBox({ minX: -1, maxX: 1, minZ: -2, maxZ: -1 }, frame)
    const cards = cornersOfBox({ minX: -1.5, maxX: 1.5, minZ: -0.9, maxZ: 1 }, frame)
    expect(polygonsOverlap(plate, cards)).toBe(false)
    expect(polygonsOverlap(plate, cornersOfBox({ minX: -1.5, maxX: 1.5, minZ: -1.2, maxZ: 1 }, frame))).toBe(true)
  })

  it("is symmetric", () => {
    const a = square(0, 0, 2, 0.3)
    const b = square(1.4, 0.2, 1.2, -0.5)
    expect(polygonsOverlap(a, b)).toBe(polygonsOverlap(b, a))
  })
})

describe("seenBoxOfPoses", () => {
  /** A fan of five cards that stand, square to the seat, a little apart, as an opponent holds them */
  const held: Pose[] = Array.from({ length: 5 }, (_, i) => ({ position: new Vector3((i - 2) * 0.3, 0.7, 0), quaternion: new Quaternion(), scale: 1 }))
  const size = { width: 1, height: 1.56 }
  const settings: CameraSettings = { tilt: 40, yaw: 0, distance: 22, fov: 34, targetX: 0, targetZ: 0.6 }
  const aspect = 1440 / 900
  const camera = new PerspectiveCamera(settings.fov, aspect, 0.1, 200)
  placeCamera(camera, settings, { distanceScale: aspectScale(aspect) })
  camera.updateMatrixWorld(true)
  /** Where the line from the eye through a point of a card meets the table at `y`, in the frame of the seat: where a pointer over that point of the card is on the table */
  const throughCard = (frame: Spot, local: Vector3, y: number) => {
    const world = new Vector3(frame.x + local.x * Math.cos(frame.yaw!) + local.z * Math.sin(frame.yaw!), local.y, frame.z - local.x * Math.sin(frame.yaw!) + local.z * Math.cos(frame.yaw!))
    const ray = new Raycaster()
    ray.setFromCamera(new Vector2().copy(world.clone().project(camera)), camera)
    const hit = ray.ray.intersectPlane(new Plane(new Vector3(0, 1, 0), -y), new Vector3())!
    const [dx, dz] = [hit.x - frame.x, hit.z - frame.z]
    return { x: dx * Math.cos(frame.yaw!) - dz * Math.sin(frame.yaw!), z: dx * Math.sin(frame.yaw!) + dz * Math.cos(frame.yaw!) }
  }
  const inside = (box: TableBox, p: { x: number; z: number }) => p.x >= box.minX - 1e-6 && p.x <= box.maxX + 1e-6 && p.z >= box.minZ - 1e-6 && p.z <= box.maxZ + 1e-6
  /** Points spread over every card of the fan */
  const points = held.flatMap((pose) => [-0.45, 0, 0.45].flatMap((u) => [-0.75, 0, 0.75].map((v) => new Vector3(u, v, 0).add(pose.position))))
  const seats: [string, Spot][] = [
    ["across the table", { x: 0, z: -5, yaw: Math.PI }],
    ["at the viewer's left", { x: -6, z: 0, yaw: -Math.PI / 2 }],
    ["at the viewer's right", { x: 6, z: 0.5, yaw: Math.PI / 2 }],
    ["at the far left", { x: -4.5, z: -3.5, yaw: (-3 * Math.PI) / 4 }],
  ]

  it("holds every point of the table that a pointer over the cards falls on, for a seat anywhere round the table", () => {
    for (const [label, frame] of seats) {
      const box = seenBoxOfPoses(held, size, frame, eyeOf(settings, aspect), 0.02)!
      for (const point of points) expect(inside(box, throughCard(frame, point, 0.02)), label).toBe(true)
    }
  })

  it("is what the box of the tilt alone missed at the side of the table (the opponents' hands of Trio)", () => {
    const frame = seats[1]![1]
    const tilted = frameBoxOfPoses(held, size, frame, { tilt: settings.tilt })!
    expect(points.some((point) => !inside(tilted, throughCard(frame, point, 0.02)))).toBe(true)
  })

  it("is null for no card", () => {
    expect(seenBoxOfPoses([], size, { x: 0, z: 0, yaw: 0 }, eyeOf(settings, aspect))).toBeNull()
  })

  it("card by card (`seenCardsOfPoses`), holds every point that a pointer over a card falls on in that card's own rectangle, which lies inside the box of the hand", () => {
    const turned: Pose[] = held.map((pose, i) => ({ ...pose, quaternion: new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), (i - 2) * 0.12) }))
    for (const [label, frame] of seats) {
      const eye = eyeOf(settings, aspect)
      const cards = seenCardsOfPoses(turned, size, frame, eye, 0.02)
      expect(cards, label).toHaveLength(turned.length)
      const box = seenBoxOfPoses(turned, size, frame, eye, 0.02)!
      for (const [i, pose] of turned.entries()) {
        const world = cornersOfSeenCard(cards[i]!, frame)
        // a point of the card, through the eye onto the table, in the world, is inside the card's rectangle there
        for (const u of [-0.45, 0, 0.45]) {
          for (const v of [-0.75, 0, 0.75]) {
            const local = new Vector3(u, v, 0).applyQuaternion(pose.quaternion).add(pose.position)
            const point = pointInFrame(frame, throughCard(frame, local, 0.02))
            const dot = { x: point.x + 1e-4, z: point.z + 1e-4 }
            expect(polygonsOverlap(world, [point, { x: dot.x, z: point.z }, dot, { x: point.x, z: dot.z }]), `${label}, card ${i}`).toBe(true)
          }
        }
        for (const corner of world.map((p) => {
          const [dx, dz] = [p.x - frame.x, p.z - frame.z]
          return { x: dx * Math.cos(frame.yaw!) - dz * Math.sin(frame.yaw!), z: dx * Math.sin(frame.yaw!) + dz * Math.cos(frame.yaw!) }
        }))
          expect(inside({ minX: box.minX - 0.6, maxX: box.maxX + 0.6, minZ: box.minZ - 0.6, maxZ: box.maxZ + 0.6 }, corner), `${label}, card ${i} near the hand`).toBe(true)
      }
    }
  })

  it("grows each card's rectangle by the padding asked, on every side", () => {
    const frame = seats[1]![1]
    const eye = eyeOf(settings, aspect)
    const [bare] = seenCardsOfPoses(held.slice(0, 1), size, frame, eye, 0.02)
    const [padded] = seenCardsOfPoses(held.slice(0, 1), size, frame, eye, 0.02, 0.1)
    expect(padded!.width).toBeCloseTo(bare!.width + 0.2)
    expect(padded!.depth).toBeCloseTo(bare!.depth + 0.2)
    expect(padded!.x).toBeCloseTo(bare!.x)
    expect(padded!.yaw).toBeCloseTo(bare!.yaw)
  })
})
