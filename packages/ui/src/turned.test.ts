import { describe, expect, it } from "vitest"
import { TURNED_DOCUMENT, turnedPopper } from "./turned"

/** Where the box ends up on the glass: the box (w × h, its top left at 0,0) turned by the style's translate, rotate and transform, as the browser composes them */
function placed(style: ReturnType<typeof turnedPopper>["style"], w: number, h: number) {
  const [tx, ty] = String(style.translate).split(" ").map((v) => (parseFloat(v) / 100) * 1)
  const [a, b] = String(style.transform).match(/-?\d+(\.\d+)?%/g)!.map((v) => parseFloat(v) / 100)
  const cx = w / 2
  const cy = h / 2
  const corners = [
    [0, 0],
    [w, 0],
    [0, h],
    [w, h],
  ].map(([x, y]) => {
    // the transform after the turn, in the box's frame, then the quarter turn clockwise round the middle, then the translate on the glass
    const lx = x + a * w - cx
    const ly = y + b * h - cy
    return [cx - ly + tx * w, cy + lx + ty * h]
  })
  const xs = corners.map((c) => c[0])
  const ys = corners.map((c) => c[1])
  return { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) }
}

describe("turnedPopper", () => {
  it("names the mark of the turned document the way core sets it", () => {
    expect(TURNED_DOCUMENT).toBe("data-phone-turned")
  })

  it("puts what opens under a trigger at the glass's left, its end at the glass's bottom", () => {
    expect(turnedPopper("bottom", "end")).toMatchObject({ side: "left", align: "end" })
    expect(turnedPopper("top", "start")).toMatchObject({ side: "right", align: "start" })
    expect(turnedPopper("left", "start")).toMatchObject({ side: "top", align: "end" })
    expect(turnedPopper("right", "end")).toMatchObject({ side: "bottom", align: "start" })
  })

  it("keeps the corner that touches the trigger where the browser placed it", () => {
    const w = 240
    const h = 120
    // At the glass's left of its trigger, aligned at its bottom: the right and bottom edges stay
    const left = placed(turnedPopper("bottom", "end").style, w, h)
    expect(left.right).toBeCloseTo(w)
    expect(left.bottom).toBeCloseTo(h)
    expect(left.right - left.left).toBeCloseTo(h)
    // Above its trigger on the glass, aligned at its left: the bottom and left edges stay
    const above = placed(turnedPopper("left", "end").style, w, h)
    expect(above.bottom).toBeCloseTo(h)
    expect(above.left).toBeCloseTo(0)
  })
})
