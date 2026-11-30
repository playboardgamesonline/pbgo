import { cornersOfBox, PLATFORM_HUD, type Quad, type Rect, standingDistance, type Viewport, windowRectOf } from "@pbgo/table"
import { describe, expect, it } from "vitest"
import { CAMERA, fitFor, overTable } from "./camera"
import { reachQuads, seenQuads, tableLines } from "./layout"

const PLAYERS = [4, 5, 6, 7, 8]
/** Windows a laptop or a desktop has, the width and the height of the browser's own content */
const DESKTOP: Viewport[] = [
  { width: 1280, height: 720 },
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
  { width: 1512, height: 860 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1080 },
]
/** A tablet held upright: wider than the wall of the platform's phone screen, taller than it is wide */
const UPRIGHT: Viewport[] = [
  { width: 900, height: 1200 },
  { width: 1024, height: 1366 },
]
/** The first window of `pnpm check:board`, where every control must be reachable */
const FIRST: Viewport = { width: 1280, height: 800 }


const rectsOf = (players: number, viewport: Viewport, seated: boolean, quads: Quad[]) => {
  const { camera } = fitFor(players, viewport, CAMERA, seated)
  return quads.map((quad) => windowRectOf(quad, standingDistance(camera, viewport), camera.targetX, camera.targetZ, camera, viewport))
}
const middleOf = (rects: Rect[]) => ({
  x: (Math.min(...rects.map((r) => r.left)) + Math.max(...rects.map((r) => r.right))) / 2,
  y: (Math.min(...rects.map((r) => r.top)) + Math.max(...rects.map((r) => r.bottom))) / 2,
})
const overlap = (a: Rect, b: Rect) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

describe("the camera fitted to a window", () => {
  it("puts the middle of the table in the middle of the window, for every table on a laptop or a desktop, for a player and for a spectator", () => {
    for (const viewport of DESKTOP) {
      for (const players of PLAYERS) {
        for (const seated of [true, false]) {
          const label = `${players} players in ${viewport.width}x${viewport.height}${seated ? "" : ", spectator"}`
          const middle = middleOf(rectsOf(players, viewport, seated, seenQuads(players, seated)))
          expect(Math.abs(middle.x - viewport.width / 2), label).toBeLessThan(0.5)
          expect(Math.abs(middle.y - viewport.height / 2), label).toBeLessThan(0.5)
        }
      }
    }
  })

  it("keeps the camera across the table: it never stands to a side of it to get out from under the platform's boxes", () => {
    for (const viewport of [...DESKTOP, ...UPRIGHT]) for (const players of PLAYERS) expect(fitFor(players, viewport).camera.targetX, `${players} players in ${viewport.width}x${viewport.height}`).toBe(CAMERA.targetX)
  })

  it("brings the whole table into the window, the role cards that stand and the wire cutters included, with the gap of air round it", () => {
    for (const viewport of [...DESKTOP, ...UPRIGHT]) {
      for (const players of PLAYERS) {
        const label = `${players} players in ${viewport.width}x${viewport.height}`
        expect(fitFor(players, viewport).fits, label).toBe(true)
        for (const rect of [...rectsOf(players, viewport, true, seenQuads(players)), ...rectsOf(players, viewport, true, reachQuads(players))]) {
          expect(rect.left, label).toBeGreaterThanOrEqual(PLATFORM_HUD.gap - 1e-6)
          expect(rect.top, label).toBeGreaterThanOrEqual(PLATFORM_HUD.gap - 1e-6)
          expect(rect.right, label).toBeLessThanOrEqual(viewport.width - PLATFORM_HUD.gap + 1e-6)
          expect(rect.bottom, label).toBeLessThanOrEqual(viewport.height - PLATFORM_HUD.gap + 1e-6)
        }
      }
    }
  })

  it("keeps every row the viewer may cut a wire of clear of what takes a press over the table, in the first window of the check, at every table", () => {
    const failures: string[] = []
    for (const players of PLAYERS) {
      const { camera } = fitFor(players, FIRST)
      const d = standingDistance(camera, FIRST)
      const boxes = overTable(FIRST, players)
      tableLines(players).forEach((line, seat) => {
        if (line.viewer) return
        const rect = windowRectOf(cornersOfBox(line.row, line.seat), d, camera.targetX, camera.targetZ, camera, FIRST)
        boxes.forEach((box, i) => {
          if (overlap(rect, box)) failures.push(`${players} players: the row of seat ${seat} lies under box ${i}`)
        })
      })
    }
    expect(failures).toEqual([])
  })

  it("keeps the cards big enough to read in every window of a laptop or a desktop: a unit of the table is at least 38 pixels at the point the camera looks at", () => {
    const half = Math.tan((CAMERA.fov * Math.PI) / 360)
    for (const viewport of DESKTOP) {
      for (const players of PLAYERS) {
        const { camera } = fitFor(players, viewport)
        expect(viewport.height / 2 / (standingDistance(camera, viewport) * half), `${players} players in ${viewport.width}x${viewport.height}`).toBeGreaterThanOrEqual(38 - 1e-6)
      }
    }
  })

  it("stands nearer in a bigger window, so that the cards are bigger there", () => {
    for (const players of PLAYERS) {
      const small = standingDistance(fitFor(players, { width: 1280, height: 720 }).camera, { width: 1280, height: 720 })
      const big = standingDistance(fitFor(players, { width: 1920, height: 1080 }).camera, { width: 1920, height: 1080 })
      expect(big, `${players} players`).toBeLessThanOrEqual(small + 1e-9)
    }
  })

  it("keeps the tilt, the turn and the field of view of the camera it starts from", () => {
    const { camera } = fitFor(6, { width: 1440, height: 900 })
    expect([camera.tilt, camera.yaw, camera.fov]).toEqual([CAMERA.tilt, CAMERA.yaw, CAMERA.fov])
  })

  it("does the same for the same window every time", () => {
    expect(fitFor(5, { width: 1366, height: 768 })).toEqual(fitFor(5, { width: 1366, height: 768 }))
  })
})
