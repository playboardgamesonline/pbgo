import { cornersOfBox, polygonsOverlap } from "@pbgo/table"
import { describe, expect, it } from "vitest"
import { PLAYERS, bidRowBox, tableLines, timerSpot, trickBox } from "./layout"

const ROOM = { x: 0, z: 0, angle: 0 }
const counts = Array.from({ length: PLAYERS[1] - PLAYERS[0] + 1 }, (_, i) => PLAYERS[0] + i)

describe("the layout of the template's table", () => {
  for (const n of counts) {
    for (const seated of [true, false]) {
      it(`${n} players${seated ? "" : ", watched"}: the trick, the row of bids and the clock lie clear of every plate and every hand`, () => {
        const chairs = seated ? n : n + 1
        const lines = tableLines(n, seated)
        const middle = [trickBox(n, chairs), bidRowBox(chairs)].map((box) => cornersOfBox(box, ROOM))
        const clock = timerSpot(n, chairs)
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
})
