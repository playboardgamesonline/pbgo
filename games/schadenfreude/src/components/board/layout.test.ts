import { cornersOfBox, polygonsOverlap } from "@pbgo/table"
import { describe, expect, it } from "vitest"
import { boxesOf, discardBox, HAND_MAX, LAYOUT_SETTINGS, pilePoses, PLAYERS, tableLines, trickBox } from "./layout"

const ROOM = { x: 0, z: 0, angle: 0 }
const counts = Array.from({ length: PLAYERS[1] - PLAYERS[0] + 1 }, (_, i) => PLAYERS[0] + i)

describe("the layout of the table", () => {
  for (const n of counts) {
    for (const seated of [true, false]) {
      const chairs = seated ? n : n + 1
      const lines = tableLines(n, seated)
      const shapes = lines.map((line) => boxesOf(line).filter((box) => !line.viewer || box !== line.hand).map((box) => cornersOfBox(box, line.seat)))

      it(`${n} players${seated ? "" : ", watched"}: the trick and the discards lie clear of what is every player's`, () => {
        const middle = [trickBox(n, chairs), discardBox(chairs)].map((box) => cornersOfBox(box, ROOM))
        for (const own of shapes) for (const piece of own) for (const box of middle) expect(polygonsOverlap(piece, box)).toBe(false)
      })

      it(`${n} players${seated ? "" : ", watched"}: nothing of a player lies over what is another's`, () => {
        for (let a = 0; a < shapes.length; a++) for (let b = a + 1; b < shapes.length; b++) for (const one of shapes[a]!) for (const other of shapes[b]!) expect(polygonsOverlap(one, other)).toBe(false)
      })
    }
  }

  it("keeps the longest row of collected cards in its room", () => {
    for (const chairs of counts) {
      const { pile } = tableLines(chairs)[0]!
      const poses = pilePoses(HAND_MAX, pile, chairs)
      expect(poses.at(-1)!.position.x - poses[0]!.position.x).toBeLessThanOrEqual(LAYOUT_SETTINGS.pileRoom)
    }
  })
})
