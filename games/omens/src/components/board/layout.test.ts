import { chairsOf, cornersOfBox, frameBoxOfPoses, polygonsOverlap, screenQuad, worldQuad } from "@pbgo/table"
import { railWidth } from "@pbgo/core/lib/rail"
import { describe, expect, it } from "vitest"
import { fitFor, handBox } from "./camera"
import { CARD, discardBox, discardPoses, playMiddle, frontPose, heldLayout, middleBoxes, personBox, PLAYERS, tableLines } from "./layout"

const counts = Array.from({ length: PLAYERS[1] - PLAYERS[0] + 1 }, (_, i) => PLAYERS[0] + i)

describe("the layout of the table", () => {
  for (const n of counts) {
    for (const seated of [true, false])
      it(`${n} players${seated ? "" : ", watched"}: every plate, card and hand lies clear of the middle and of the other players`, () => {
        const pieces = tableLines(n, seated).map((line) => [line.plateBox, line.front, line.team, ...(line.viewer ? [] : [line.hand])].map((box) => cornersOfBox(box, line.seat)))
        const middle = middleBoxes(chairsOf(n, seated)).map(worldQuad)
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

  it("lays the discard in one pile, face down, at the size of the card in front of a player", () => {
    for (const n of counts) {
      const room = discardBox(n)
      const poses = discardPoses(25, n)
      const box = frameBoxOfPoses(poses, CARD, { x: 0, z: 0, yaw: 0 })!
      expect(box.minX).toBeCloseTo(room.minX)
      expect(box.maxZ).toBeCloseTo(room.maxZ)
      expect(poses[24]!.position.y).toBeGreaterThan(poses[0]!.position.y)
      const [, other] = tableLines(n)
      expect(poses[0]!.scale).toBe(frontPose(other!, n).scale)
      expect(heldLayout(3, other!.seat, n)[0]!.scale).toBeLessThanOrEqual(poses[0]!.scale!)
    }
  })

  it("gathers and deals the cards between the players, clear of every plate", () => {
    for (const n of counts)
      for (const seated of [true, false]) {
        const { x, z } = playMiddle(chairsOf(n, seated))
        const half = CARD.width / 2
        const pack = worldQuad({ minX: x - half, maxX: x + half, minZ: z - CARD.height / 2, maxZ: z + CARD.height / 2 })
        for (const line of tableLines(n, seated)) expect(polygonsOverlap(pack, cornersOfBox(line.plateBox, line.seat))).toBe(false)
      }
  })

  it("keeps the place of a player apart from the one of their card", () => {
    for (const n of counts) for (const line of tableLines(n)) expect(polygonsOverlap(cornersOfBox(personBox(line, 5, n), line.seat), cornersOfBox(line.front, line.seat))).toBe(false)
  })

  it("keeps every name and every card on the table clear of the viewer's hand, in every window", () => {
    for (const [width, height] of [[1280, 800], [1440, 900], [1920, 1080], [2560, 1080], [1024, 768], [844, 390]] as const)
      for (const n of counts) {
        const viewport = { width, height, rail: railWidth({ width, height }) }
        const { left, top, right, bottom } = handBox(viewport)
        const hand = [[left, top], [right, top], [right, bottom], [left, bottom]].map(([x, z]) => ({ x: x!, z: z! }))
        const { camera } = fitFor(n, viewport)
        const hit = tableLines(n).flatMap((line, i) =>
          [line.plateBox, line.front, line.team].flatMap((box, k) => (polygonsOverlap(screenQuad(cornersOfBox(box, line.seat) as never, camera, viewport).map(([x, z]) => ({ x, z })), hand) ? [`player ${i}, ${["name", "card", "team"][k]}`] : [])),
        )
        expect.soft(hit, `${width} by ${height}, ${n} players`).toEqual([])
      }
  })

  it("keeps the viewer's name near the table, not at the foot of the window", () => {
    for (const [width, height] of [[1280, 800], [1440, 900], [1920, 1080], [1024, 768]] as const)
      for (const n of counts) {
        const viewport = { width, height, rail: railWidth({ width, height }) }
        const [viewer] = tableLines(n)
        const foot = Math.max(...screenQuad(cornersOfBox(viewer!.plateBox, viewer!.seat) as never, fitFor(n, viewport).camera, viewport).map(([, y]) => y))
        expect.soft(foot / height, `${width} by ${height}, ${n} players`).toBeLessThan(0.78)
      }
  })
})
