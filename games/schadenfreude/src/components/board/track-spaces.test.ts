import { cornersOfBox, polygonsOverlap } from "@pbgo/table"
import { describe, expect, it } from "vitest"
import { discardBox, PLAYERS, tableLines, trackBox, trickBox } from "./layout"
import { sharing, SPACE_SHARE, spaceOf, trackSpaces } from "./track-spaces"

const ROOM = { x: 0, z: 0, angle: 0 }
const box = { minX: 0, maxX: 822 / 361, minZ: 0, maxZ: 1 }

describe("the score track", () => {
  it("has a start, the forty spaces and the one beyond, none on another", () => {
    const spaces = trackSpaces(box)
    expect(spaces).toHaveLength(42)
    for (let a = 1; a < spaces.length; a++) for (let b = a + 1; b < spaces.length; b++) expect(Math.max(Math.abs(spaces[a]!.x - spaces[b]!.x), Math.abs(spaces[a]!.z - spaces[b]!.z)), `${a} and ${b}`).toBeGreaterThan(SPACE_SHARE * 0.98)
  })

  it("goes from each space to the one beside it, up to 40", () => {
    const spaces = trackSpaces(box)
    for (let a = 1; a < 40; a++) expect(Math.hypot(spaces[a]!.x - spaces[a + 1]!.x, spaces[a]!.z - spaces[a + 1]!.z), `${a}`).toBeLessThan(0.23)
  })

  it("puts every total beyond 40 on the last space", () => {
    expect([0, 1, 40, 41, 67].map(spaceOf)).toEqual([0, 1, 40, 41, 41])
  })

  it("stands the markers of one space side by side", () => {
    expect(sharing([12, 3, 12, 44, 50])).toEqual([{ slot: 0, of: 2 }, { slot: 0, of: 1 }, { slot: 1, of: 2 }, { slot: 0, of: 2 }, { slot: 1, of: 2 }])
  })

  it("gives each marker a start of its own", () => {
    expect(sharing([0, 0, 0])).toEqual([{ slot: 0, of: 1 }, { slot: 0, of: 1 }, { slot: 0, of: 1 }])
    expect(new Set([0, 1, 2, 3, 4].map((seat) => trackSpaces(box, seat)[0]!.x.toFixed(6) + trackSpaces(box, seat)[0]!.z.toFixed(6))).size).toBe(5)
  })

  for (let n = PLAYERS[0]; n <= PLAYERS[1]; n++)
    for (const seated of [true, false])
      it(`${n} players${seated ? "" : ", watched"}: lies clear of everything else on the table`, () => {
        const chairs = seated ? n : n + 1
        const track = cornersOfBox(trackBox(chairs), ROOM)
        const lines = tableLines(n, seated).flatMap((line) => [line.plateBox, line.pile, line.hand].map((each) => cornersOfBox(each, line.seat)))
        const middle = [trickBox(n, chairs), discardBox(chairs)].map((each) => cornersOfBox(each, ROOM))
        for (const other of [...lines, ...middle]) expect(polygonsOverlap(track, other)).toBe(false)
      })
})
