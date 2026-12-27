import { cornersOfBox, polygonsOverlap } from "@pbgo/table"
import { describe, expect, it } from "vitest"
import { meldLayout, middleBoxes, MIDDLE, PLAYERS, tableLines, timerSpot } from "./layout"

const ROOM = { x: 0, z: 0, angle: 0 }
const counts = Array.from({ length: PLAYERS[1] - PLAYERS[0] + 1 }, (_, i) => PLAYERS[0] + i)

describe("the layout of the Rami table", () => {
  for (const n of counts) {
    for (const seated of [true, false]) {
      it(`${n} players${seated ? "" : ", watched"}: the piles, the melds and the clock lie clear of every plate and every hand`, () => {
        const chairs = seated ? n : n + 1
        const lines = tableLines(n, seated)
        const middle = middleBoxes(chairs).map((box) => cornersOfBox(box, ROOM))
        const clock = timerSpot(chairs)
        middle.push(cornersOfBox({ minX: clock.x - clock.size / 2, maxX: clock.x + clock.size / 2, minZ: clock.z - clock.size / 2, maxZ: clock.z + clock.size / 2 }, ROOM))
        for (const line of lines) {
          const own = [cornersOfBox(line.plateBox, line.seat), ...(line.viewer ? [] : [cornersOfBox(line.hand, line.seat)])]
          for (const piece of own) for (const box of middle) expect(polygonsOverlap(piece, box)).toBe(false)
        }
      })
    }
  }

  it("lays the plates of two players apart", () => {
    for (const n of counts) {
      const plates = tableLines(n).map((line) => cornersOfBox(line.plateBox, line.seat))
      for (let a = 0; a < plates.length; a++) for (let b = a + 1; b < plates.length; b++) expect(polygonsOverlap(plates[a], plates[b])).toBe(false)
    }
  })

  it("keeps every meld in its area, however many there are", () => {
    for (const count of [1, 6, 14, 24]) {
      const { boxes } = meldLayout(Array.from({ length: count }, (_, i) => 3 + (i % 4)), 4)
      for (const box of boxes) {
        expect(box.minX).toBeGreaterThanOrEqual(MIDDLE.meldMinX - 1e-9)
        expect(box.maxX).toBeLessThanOrEqual(MIDDLE.meldMaxX + 1e-9)
        expect(box.maxZ).toBeLessThanOrEqual(MIDDLE.meldMaxZ + 1e-9)
      }
    }
  })
})
