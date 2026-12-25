import { chairsOf, cornersOfBox, cornersOfSeenCard, eyeOf, hudBoxes, nearFit, NOTICE_ROOM, PLATFORM_HUD, polygonsOverlap, type Quad, type Rect, standingDistance, type Viewport, windowRectOf } from "@pbgo/table"
import { describe, expect, it } from "vitest"
import { AIR, CAMERA, fitFor } from "./camera"
import { discardBox, fireworksBox, seenHand, seenQuads, tableLines } from "./layout"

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
/** A tablet held upright: wider than the wall of the platform's phone screen, taller than it is wide */
const UPRIGHT: Viewport[] = [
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
  it("puts the middle of the table in the middle of the room under the band of the notices, for every table on a laptop or a desktop, seated or as a spectator: the viewer's hand stands on the table, nothing is held at the foot of the screen", () => {
    for (const viewport of DESKTOP) {
      for (const players of PLAYERS) {
        for (const seated of [true, false]) {
          const label = `${players} players in ${viewport.width}x${viewport.height}${seated ? "" : ", spectator"}`
          const middle = middleOf(rectsOf(players, viewport, seated, seenQuads(players, seated)))
          expect(Math.abs(middle.x - viewport.width / 2), label).toBeLessThan(0.5)
          const foot = Math.max(nearFit(viewport).gap, AIR * viewport.height)
          const room = (Math.max(foot, NOTICE_ROOM * viewport.height) + viewport.height - foot) / 2
          expect(Math.abs(middle.y - room), label).toBeLessThan(viewport.height * 0.02)
        }
      }
    }
  })

  it("keeps the camera across the table: it never stands to a side of it to get out from under the platform's boxes", () => {
    for (const viewport of [...DESKTOP, ...UPRIGHT]) for (const players of PLAYERS) expect(fitFor(players, viewport).camera.targetX, `${players} players in ${viewport.width}x${viewport.height}`).toBe(CAMERA.targetX)
  })

  it("brings the whole table into the window, with the gap of air round it", () => {
    for (const viewport of [...DESKTOP, ...UPRIGHT]) {
      for (const players of PLAYERS) {
        const label = `${players} players in ${viewport.width}x${viewport.height}`
        expect(fitFor(players, viewport).fits, label).toBe(true)
        for (const rect of rectsOf(players, viewport, true, seenQuads(players))) {
          expect(rect.left, label).toBeGreaterThanOrEqual(PLATFORM_HUD.gap - 1e-6)
          expect(rect.top, label).toBeGreaterThanOrEqual(PLATFORM_HUD.gap - 1e-6)
          expect(rect.right, label).toBeLessThanOrEqual(viewport.width - PLATFORM_HUD.gap + 1e-6)
          expect(rect.bottom, label).toBeLessThanOrEqual(viewport.height - PLATFORM_HUD.gap + 1e-6)
        }
      }
    }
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

  it("keeps the platform's boxes off the table in a window a desktop has, and lets them cover the edge of a plate in a window a laptop has, rather than making the table small", () => {
    for (const viewport of DESKTOP) {
      for (const players of PLAYERS) {
        const { covered } = fitFor(players, viewport)
        const most = viewport.height >= 1000 ? 0.04 : viewport.height >= 860 ? 0.12 : 0.45
        expect(covered, `${players} players in ${viewport.width}x${viewport.height}`).toBeLessThanOrEqual(most + 1e-9)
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

  it("keeps the tilt, the turn and the field of view of the camera it starts from, and does the same for the same window every time", () => {
    const { camera } = fitFor(5, { width: 1440, height: 900 })
    expect([camera.tilt, camera.yaw, camera.fov]).toEqual([CAMERA.tilt, CAMERA.yaw, CAMERA.fov])
    expect(fitFor(4, { width: 1366, height: 768 })).toEqual(fitFor(4, { width: 1366, height: 768 }))
    expect(hudBoxes({ width: 1280, height: 800 }, 5)).toHaveLength(3)
  })
})

describe("the areas that choose a teammate, where the camera sees their hand", () => {
  it("never lay where one hand is seen over where another is, nor over the middle of the table, for every table on a laptop, a desktop or a tablet", () => {
    const over: string[] = []
    for (const viewport of [...DESKTOP, ...UPRIGHT]) {
      for (const players of PLAYERS) {
        for (const seated of [true, false]) {
          const label = `${players} players${seated ? "" : ", spectator"} in ${viewport.width}x${viewport.height}`
          const chairs = chairsOf(players, seated)
          const eye = eyeOf(fitFor(players, viewport, CAMERA, seated).camera, viewport.width / viewport.height)
          const areas = tableLines(players, seated)
            .filter((line) => !line.viewer)
            .map((line, i) => {
              const seen = seenHand(line, chairs, eye)
              expect(seen, `${label}: the hand of seat ${i} is seen`).toHaveLength(10)
              return { what: `seat ${i}`, press: cornersOfBox(line.press, line.seat), seen: seen.map((card) => cornersOfSeenCard(card, line.seat)) }
            })
          const middle = [fireworksBox(), discardBox()].map((box) => cornersOfBox(box, { x: 0, z: 0, yaw: 0 }))
          for (let i = 0; i < areas.length; i++) {
            for (let j = i + 1; j < areas.length; j++) if (areas[i]!.seen.some((a) => areas[j]!.seen.some((b) => polygonsOverlap(a, b)))) over.push(`${areas[i]!.what} and ${areas[j]!.what}, ${label}`)
            if (middle.some((box) => [areas[i]!.press, ...areas[i]!.seen].some((a) => polygonsOverlap(a, box)))) over.push(`${areas[i]!.what} and the middle, ${label}`)
          }
        }
      }
    }
    expect(over).toEqual([])
  })
})
