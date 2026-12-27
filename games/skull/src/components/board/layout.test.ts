import { cornersOfBox, polygonsOverlap, worldQuad } from "@pbgo/table"
import { describe, expect, it } from "vitest"
import { DISC, discPose, LAYOUT_SETTINGS, MIDDLE, PLAYERS, tableLines } from "./layout"

const counts = Array.from({ length: PLAYERS[1] - PLAYERS[0] + 1 }, (_, i) => PLAYERS[0] + i)

type Spot = ReturnType<typeof discPose>["position"]

describe("the layout of the table", () => {
  for (const n of counts)
    for (const seated of [true, false])
      it(`${n} players${seated ? "" : ", watched"}: every plate and every mat lies clear of the middle and of the other players`, () => {
        const pieces = tableLines(n, seated).map((line) => [line.plateBox, line.mat].map((box) => cornersOfBox(box, line.seat)))
        const middle = worldQuad(MIDDLE.box)
        pieces.forEach((own, a) => {
          for (const piece of own) {
            expect(polygonsOverlap(piece, middle), `player ${a} and the middle`).toBe(false)
            pieces.slice(a + 1).forEach((others, b) => others.forEach((other) => expect(polygonsOverlap(piece, other), `players ${a} and ${a + 1 + b}`).toBe(false)))
          }
        })
      })

  it("stacks the discs that are covered and spreads the others on their right, the last one turned over on top", () => {
    const line = tableLines(4)[0]!
    const [bottom, top, second, first] = [0, 1, 2, 3].map((at) => discPose(line, at, 4, 2).position) as [Spot, Spot, Spot, Spot]
    expect(top.x).toBeGreaterThan(bottom.x)
    expect(first.x - (bottom.x + top.x) / 2).toBeCloseTo(LAYOUT_SETTINGS.spread)
    expect(second.x).toBeGreaterThan(first.x)
    expect(second.y).toBeGreaterThan(first.y)
    expect(second.x - first.x).toBeLessThan(DISC.width)
  })
})
