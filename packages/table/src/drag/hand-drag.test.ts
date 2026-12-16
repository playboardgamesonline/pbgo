import { describe, expect, it } from "vitest"
import { boxShape, carriedOffset, carriedOrder, dropLit } from "./hand-drag"
import { NOT_DRAGGING } from "./store"

describe("carriedOrder", () => {
  it("keeps the order of the hand, the card held joining the cards picked", () => {
    expect(carriedOrder([1, 2, 3, 4], [4, 2], 3)).toEqual([2, 3, 4])
    expect(carriedOrder([1, 2, 3], [], 2)).toEqual([2])
  })
})

describe("carriedOffset", () => {
  it("puts the card held under the pointer and the others beside it in a row", () => {
    expect(carriedOffset([2, 3, 4], 3, 3, 0.5)).toEqual({ x: 0, y: 0.012 })
    expect(carriedOffset([2, 3, 4], 2, 3, 0.5)).toEqual({ x: -0.5, y: 0 })
    expect(carriedOffset([2, 3, 4], 4, 3, 0.5)?.x).toBeCloseTo(0.5)
  })
  it("gives nothing for a card that is not carried", () => {
    expect(carriedOffset([2, 3], 5, 3, 0.5)).toBeNull()
    expect(carriedOffset([2, 3], 2, null, 0.5)).toBeNull()
  })
})

describe("dropLit", () => {
  const holding = { dragging: true, legal: ["play", "discard"], over: null }
  it("keeps the light of a place while nothing is held", () => {
    expect(dropLit(NOT_DRAGGING, "play", undefined)).toBeUndefined()
    expect(dropLit(NOT_DRAGGING, "play", "interactive")).toBe("interactive")
  })
  it("lights a place the card held may go on, fully under the pointer", () => {
    expect(dropLit(holding, "play", undefined)).toBe("interactive")
    expect(dropLit({ ...holding, over: "play" }, "play", "interactive")).toBe("hover")
  })
  it("leaves dark a place the card held may not go on", () => {
    expect(dropLit(holding, "deck", undefined)).toBeUndefined()
  })
})

describe("boxShape", () => {
  it("covers a box of the table, turned with the frame it is drawn in", () => {
    const shape = boxShape({ minX: -1, maxX: 1, minZ: 0, maxZ: 2 }, { x: 3, z: 0, yaw: 0 }, 0.5)
    expect(shape).toMatchObject({ type: "rect", x: 3, z: 1, width: 3, depth: 3 })
  })
})
