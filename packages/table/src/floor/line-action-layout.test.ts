import { describe, expect, it } from "vitest"
import { boxOfRect } from "../box"
import { lineActionPlace, lineActionRoom } from "./line-action-layout"

describe("the button beside a line of cards", () => {
  const cards = boxOfRect({ x: -0.5, z: 0.2, width: 3, depth: 1.4 })

  it("lies at the right of the cards, clear of them, at the middle of their height", () => {
    const { x, z, size } = lineActionPlace(cards)
    expect(x - size / 2).toBeGreaterThan(cards.maxX)
    expect(z).toBeCloseTo(0.2)
    expect(size).toBeLessThan(1.4)
  })

  it("takes the room that a layout keeps for it", () => {
    const { x, size } = lineActionPlace(cards)
    expect(x + size / 2 - cards.maxX).toBeCloseTo(lineActionRoom(1.4))
  })
})
