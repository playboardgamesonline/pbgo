import { hudBoxes, PLATFORM_HUD, type Quad, type Rect, standingDistance, type Viewport, windowRectOf } from "@pbgo/table"
import { describe, expect, it } from "vitest"
import { CAMERA, fitFor } from "./camera"
import { reachQuads, seenQuads } from "./layout"

const PLAYERS = [2, 3, 4, 5]
/** Windows a laptop or a desktop has, the width and the height of the browser's own content */
const DESKTOP: Viewport[] = [
  { width: 1280, height: 720 },
  { width: 1280, height: 800 },
  { width: 1440, height: 900 },
  { width: 1512, height: 860 },
  { width: 1920, height: 1080 },
  { width: 2560, height: 1080 },
]
/** A tablet held across and upright: wider than the wall of the platform's phone screen */
const TABLET: Viewport[] = [
  { width: 1024, height: 768 },
  { width: 900, height: 1200 },
  { width: 1024, height: 1366 },
]

const rectsOf = (players: number, viewport: Viewport, seated: boolean, quads: Quad[]) => {
  const { camera } = fitFor(players, viewport, CAMERA, seated)
  return quads.map((quad) => windowRectOf(quad, standingDistance(camera, viewport), camera.targetX, camera.targetZ, camera, viewport))
}
const middleOf = (rects: Rect[]) => ({
  x: (Math.min(...rects.map((r) => r.left)) + Math.max(...rects.map((r) => r.right))) / 2,
  y: (Math.min(...rects.map((r) => r.top)) + Math.max(...rects.map((r) => r.bottom))) / 2,
})

describe("the camera fitted to a window", () => {
  it("puts the middle of the table in the middle of the window, for every table on a laptop or a desktop", () => {
    for (const viewport of DESKTOP) {
      for (const players of PLAYERS) {
        const label = `${players} players in ${viewport.width}x${viewport.height}`
        const middle = middleOf(rectsOf(players, viewport, true, seenQuads(players)))
        expect(Math.abs(middle.x - viewport.width / 2), label).toBeLessThan(0.5)
        expect(Math.abs(middle.y - viewport.height / 2), label).toBeLessThan(0.5)
      }
    }
  })

  it("does as much for a spectator, whose seats are spread round the table with none in front", () => {
    for (const viewport of DESKTOP) {
      // a table of five has no sixth chair for a spectator's empty one
      for (const players of PLAYERS.filter((n) => n < 5)) {
        const label = `${players} players in ${viewport.width}x${viewport.height}, spectator`
        const middle = middleOf(rectsOf(players, viewport, false, seenQuads(players, false)))
        expect(Math.abs(middle.x - viewport.width / 2), label).toBeLessThan(0.5)
        expect(Math.abs(middle.y - viewport.height / 2), label).toBeLessThan(0.5)
      }
    }
  })

  it("keeps the camera across the table: it never stands to a side of it to get out from under the platform's boxes", () => {
    for (const viewport of [...DESKTOP, ...TABLET]) for (const players of PLAYERS) expect(fitFor(players, viewport).camera.targetX, `${players} players in ${viewport.width}x${viewport.height}`).toBe(CAMERA.targetX)
  })

  it("brings the whole table into the window, the hands that stand included, with the gap round it", () => {
    for (const viewport of [...DESKTOP, ...TABLET]) {
      for (const players of PLAYERS) {
        const label = `${players} players in ${viewport.width}x${viewport.height}`
        const { camera, fits } = fitFor(players, viewport)
        expect(fits, label).toBe(true)
        const distance = standingDistance(camera, viewport)
        const rects = [...seenQuads(players), ...reachQuads(players)].map((quad) => windowRectOf(quad, distance, camera.targetX, camera.targetZ, camera, viewport))
        for (const rect of rects) {
          expect(rect.left, label).toBeGreaterThanOrEqual(PLATFORM_HUD.gap - 1e-6)
          expect(rect.top, label).toBeGreaterThanOrEqual(PLATFORM_HUD.gap - 1e-6)
          expect(rect.right, label).toBeLessThanOrEqual(viewport.width - PLATFORM_HUD.gap + 1e-6)
          expect(rect.bottom, label).toBeLessThanOrEqual(viewport.height - PLATFORM_HUD.gap + 1e-6)
        }
      }
    }
  })

  it("keeps the table clear of the platform's boxes in every window of a laptop or a desktop: they cover no more of anything seen than the kit allows (`clear`)", () => {
    // In a smaller window (900 by 600, 1024 by 640, and 1024 by 768 at two, three and five seats) the boxes cover a corner of the table, which stays whole and big in the middle: the kit's choice
    for (const viewport of DESKTOP) for (const players of PLAYERS) expect(fitFor(players, viewport).clear, `${players} players in ${viewport.width}x${viewport.height}`).toBe(true)
  })

  it("keeps the cards big enough to read in every window of a laptop or a desktop: a unit of the table is at least 30 pixels at the point the camera looks at (`LEAST_UNIT`)", () => {
    const half = Math.tan((CAMERA.fov * Math.PI) / 360)
    for (const viewport of DESKTOP) {
      for (const players of PLAYERS) {
        const { camera } = fitFor(players, viewport)
        expect(viewport.height / 2 / (standingDistance(camera, viewport) * half), `${players} players in ${viewport.width}x${viewport.height}`).toBeGreaterThanOrEqual(30 - 1e-6)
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
    const { camera } = fitFor(5, { width: 1440, height: 900 })
    expect([camera.tilt, camera.yaw, camera.fov]).toEqual([CAMERA.tilt, CAMERA.yaw, CAMERA.fov])
  })

  it("knows the boxes of the platform: the log, the players and the message box, the same ones for every game", () => {
    expect(hudBoxes({ width: 1280, height: 800 }, 5)).toHaveLength(3)
  })

  it("does the same for the same window every time", () => {
    expect(fitFor(5, { width: 1366, height: 768 })).toEqual(fitFor(5, { width: 1366, height: 768 }))
  })
})

