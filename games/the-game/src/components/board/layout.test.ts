import { cornersOfBox, polygonsOverlap, worldQuad } from "@pbgo/table"
import { describe, expect, it } from "vitest"
import { middleBoxes, PLAYERS, tableLines } from "./layout"

const counts = Array.from({ length: PLAYERS[1] - PLAYERS[0] + 1 }, (_, i) => PLAYERS[0] + i)

describe("the layout of the table", () => {
  it("keeps the five columns of the middle apart", () => {
    const boxes = middleBoxes().map(worldQuad)
    for (let a = 0; a < boxes.length; a++) for (let b = a + 1; b < boxes.length; b++) expect(polygonsOverlap(boxes[a]!, boxes[b]!), `${a} and ${b}`).toBe(false)
  })
  for (const n of counts)
    for (const seated of [true, false])
      it(`${n} players${seated ? "" : ", watched"}: every plate and every hand lies clear of the middle and of the other players`, () => {
        const pieces = tableLines(n, seated).map((line) => [line.plateBox, ...(line.viewer ? [] : [line.hand])].map((box) => cornersOfBox(box, line.seat)))
        const middle = middleBoxes().map(worldQuad)
        pieces.forEach((own, a) => {
          for (const piece of own) {
            middle.forEach((box, i) => expect(polygonsOverlap(piece, box), `player ${a}, middle ${i}`).toBe(false))
            pieces.slice(a + 1).forEach((others, b) => others.forEach((other) => expect(polygonsOverlap(piece, other), `players ${a} and ${a + 1 + b}`).toBe(false)))
          }
        })
      })
})
