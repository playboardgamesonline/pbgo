import { cornersOfBox, frameBoxOfPoses, polygonsOverlap, worldQuad } from "@pbgo/table"
import { describe, expect, it } from "vitest"
import { CARD, discardBox, discardPoses, middleBoxes, PLAYERS, tableLines } from "./layout"

const counts = Array.from({ length: PLAYERS[1] - PLAYERS[0] + 1 }, (_, i) => PLAYERS[0] + i)

describe("the layout of the table", () => {
  for (const n of counts) {
    for (const seated of [true, false])
      it(`${n} players${seated ? "" : ", watched"}: every plate, card and hand lies clear of the middle and of the other players`, () => {
        const pieces = tableLines(n, seated).map((line) => [line.plateBox, line.front, ...(line.viewer ? [] : [line.hand])].map((box) => cornersOfBox(box, line.seat)))
        const middle = middleBoxes().map(worldQuad)
        const clashes: string[] = []
        pieces.forEach((own, a) => {
          own.forEach((piece, i) => {
            middle.forEach((box, m) => polygonsOverlap(piece, box) && clashes.push(`player ${a} piece ${i}, middle ${m}`))
            pieces.slice(a + 1).forEach((others, b) => others.forEach((other, j) => polygonsOverlap(piece, other) && clashes.push(`player ${a} piece ${i}, player ${a + 1 + b} piece ${j}`)))
          })
        })
        expect(clashes).toEqual([])
      })
  }

  it("keeps the discard in its room, however many cards it holds, with the number of each card in sight", () => {
    const room = discardBox()
    for (const n of [1, 2, 8, 25]) {
      const poses = discardPoses(n)
      const box = frameBoxOfPoses(poses, CARD, { x: 0, z: 0, yaw: 0 })!
      expect(box.minX).toBeGreaterThanOrEqual(room.minX - 1e-6)
      expect(box.maxX).toBeLessThanOrEqual(room.maxX + 1e-6)
      if (n > 1 && n <= 16) expect(poses[1]!.position.x - poses[0]!.position.x).toBeGreaterThan(0.2)
    }
  })
})
