import { describe, expect, it } from "vitest"
import { keptAhead, pressAhead } from "./play-ahead"

const any = () => true
const none = () => false

describe("a move picked ahead", () => {
  it("is put back by the same press and replaced by another", () => {
    expect(pressAhead(null, 4)).toBe(4)
    expect(pressAhead(4, 4)).toBeNull()
    expect(pressAhead(4, 7)).toBe(7)
  })

  it("waits for the turn whatever the rules say meanwhile, then is kept only if they allow it", () => {
    expect(keptAhead(0, "ahead", none)).toBe(0)
    expect(keptAhead(0, "turn", any)).toBe(0)
    expect(keptAhead(0, "turn", none)).toBeNull()
  })

  it("is dropped when the step it was for is over", () => {
    expect(keptAhead(4, "closed", any)).toBeNull()
    expect(keptAhead(null, "turn", any)).toBeNull()
  })
})
