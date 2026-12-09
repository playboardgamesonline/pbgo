import { describe, expect, it } from "vitest"
import { keepInside } from "./table-overlay"

describe("an overlay kept inside the canvas", () => {
  it("does not move a panel that is inside", () => expect(keepInside(100, 200, 10, 1000)).toBe(0))
  it("slides a panel back from either edge", () => {
    expect(keepInside(-50, 200, 10, 1000)).toBe(60)
    expect(keepInside(900, 200, 10, 1000)).toBe(-100)
  })
  it("centres a panel longer than the room", () => expect(keepInside(0, 500, 0, 300)).toBe(-100))
})
