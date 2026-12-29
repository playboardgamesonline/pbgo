import { describe, expect, it, vi } from "vitest"
import { givesGraphics } from "./graphics"

const canvas = (getContext: () => unknown) => ({ getContext }) as unknown as HTMLCanvasElement

describe("givesGraphics", () => {
  it("says no when the browser gives no context", () => expect(givesGraphics(canvas(() => null))).toBe(false))
  it("says no when asking throws", () =>
    expect(
      givesGraphics(
        canvas(() => {
          throw new Error("blocked")
        }),
      ),
    ).toBe(false))
  it("says yes, and gives the context back", () => {
    const loseContext = vi.fn()
    expect(givesGraphics(canvas(() => ({ getExtension: () => ({ loseContext }) })))).toBe(true)
    expect(loseContext).toHaveBeenCalledOnce()
  })
  it("says yes when the context cannot be given back", () => expect(givesGraphics(canvas(() => ({ getExtension: () => null })))).toBe(true))
})
