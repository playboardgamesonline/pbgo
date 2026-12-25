import { cornersOfBox, screenGap, screenQuad, standingDistance, type TableBox, type Viewport, windowRectOf } from "@pbgo/table"
import { describe, expect, it } from "vitest"
import { betRoom } from "@pbgo/core/lib/bet-room"
import { CAMERA, fitFor } from "./camera"
import { cardScaleOf, middleBoxes, reachQuads, tableLines, trickPose, trickStep } from "./layout"

const DESKTOP: Viewport = { width: 1440, height: 900 }
const PHONE: Viewport = { width: 844, height: 390 }
const COUNTS = [2, 3, 4, 5, 6, 7, 8]
const world = (box: TableBox) => cornersOfBox(box, { x: 0, z: 0, yaw: 0 })
const shapesOf = (line: ReturnType<typeof tableLines>[number]) => (line.viewer ? [line.plateBox] : [line.plateBox, line.hand]).map((box) => cornersOfBox(box, line.seat))

describe("the layout of the table", () => {
  it.each(COUNTS)("keeps every player apart from the middle and from each other, at %i players", (n) => {
    const { camera, fits } = fitFor(n, DESKTOP)
    const lines = tableLines(n)
    const middle = middleBoxes(n).map(world)
    expect(fits).toBe(true)
    for (const [i, line] of lines.entries()) {
      expect(screenGap(shapesOf(line), middle, camera, DESKTOP)).toBeGreaterThan(8)
      for (const other of lines.slice(i + 1)) expect(screenGap(shapesOf(line), shapesOf(other), camera, DESKTOP)).toBeGreaterThan(20)
    }
  })

  it.each(COUNTS)("draws the cards of the trick big enough to be read, at %i players", (n) => {
    const { camera } = fitFor(n, DESKTOP)
    const half = cardScaleOf(n) / 2
    const [left, right] = screenQuad([{ x: -half, z: 0 }, { x: half, z: 0 }], camera, DESKTOP)
    expect(right![0] - left![0]).toBeGreaterThan(70)
  })

  it.each([DESKTOP, PHONE])("keeps the hands across the table under the numbers of the bet, in a window of $width × $height", (viewport) => {
    for (const n of COUNTS) {
      const { camera, fits } = fitFor(n, viewport)
      const tops = reachQuads(n).map((quad) => windowRectOf(quad, standingDistance(camera, viewport), camera.targetX, camera.targetZ, CAMERA, viewport).top)
      expect(fits, `${n} players`).toBe(true)
      expect(Math.min(...tops)).toBeGreaterThanOrEqual(betRoom(viewport.height) * viewport.height - 1)
    }
  })

  it("lays a trick centred, however many cards lie in it", () => {
    for (const count of [1, 2, 5]) {
      const xs = Array.from({ length: count }, (_, order) => trickPose(order, count, 5, order).position.x)
      expect(xs.reduce((sum, x) => sum + x, 0)).toBeCloseTo(0, 6)
      if (count > 1) expect(xs[1]! - xs[0]!).toBeCloseTo(trickStep(5), 6)
    }
  })
})
