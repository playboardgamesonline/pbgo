import { cornersOfBox, polygonsOverlap } from "@pbgo/table"
import { describe, expect, it } from "vitest"
import { chairsOf, middleOf, PLAYERS, quadOf, tableLines } from "./layout"

const WORLD = { x: 0, z: 0, yaw: 0 }
const counts = Array.from({ length: PLAYERS[1] - PLAYERS[0] + 1 }, (_, i) => PLAYERS[0] + i)

describe("the layout of Secret Hitler's table", () => {
  for (const n of counts) {
    for (const seated of [true, false]) {
      it(`${n} players${seated ? "" : ", watched"}: the boards and the piles lie clear of every plate, play area and hand`, () => {
        const middle = middleOf(chairsOf(n, seated))
        const boxes = [middle.liberalBox, middle.fascistBox, middle.drawBox, middle.discardBox].map((box) => cornersOfBox(box, WORLD))
        for (const line of tableLines(n, seated)) {
          const own = [quadOf(line.plateBox, line.seat), quadOf(line.play, line.seat), ...(line.viewer ? [] : [quadOf(line.hand, line.seat)])]
          for (const piece of own) for (const box of boxes) expect(polygonsOverlap(piece, box)).toBe(false)
        }
      })
    }

    it(`${n} players: the plates and play areas of two players lie apart`, () => {
      const pieces = tableLines(n).map((line) => [quadOf(line.plateBox, line.seat), quadOf(line.play, line.seat)])
      for (let a = 0; a < pieces.length; a++) for (let b = a + 1; b < pieces.length; b++) for (const p of pieces[a]!) for (const q of pieces[b]!) expect(polygonsOverlap(p, q)).toBe(false)
    })
  }
})
