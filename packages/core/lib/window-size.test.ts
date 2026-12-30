import { describe, expect, it } from "vitest"
import { windowSize } from "./window-size"

const win = (scale: number | null, inner: [number, number], page: [number, number] | null = [390, 664]) =>
  ({ innerWidth: inner[0], innerHeight: inner[1], visualViewport: scale === null ? null : { scale }, document: { documentElement: page && { clientWidth: page[0], clientHeight: page[1] } } }) as unknown as Parameters<typeof windowSize>[0]

describe("windowSize", () => {
  it("is the window's", () => {
    expect(windowSize(win(1, [1280, 800], [1265, 800]))).toEqual({ width: 1280, height: 800 })
    expect(windowSize(win(null, [1280, 800]))).toEqual({ width: 1280, height: 800 })
  })

  it("does not shrink with a pinch zoom, which Safari counts in the window", () => {
    expect(windowSize(win(2.5, [156, 265]))).toEqual({ width: 390, height: 664 })
  })

  it("is the window's when the page has no size to give", () => {
    expect(windowSize(win(2.5, [156, 265], null))).toEqual({ width: 156, height: 265 })
  })
})
