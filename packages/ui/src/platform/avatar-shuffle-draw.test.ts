import { describe, expect, it } from "vitest"
import { drawPicture, reelOf } from "./avatar-shuffle-draw"

const VALUES = ["own", "fox", "cat", "queen", "pirate"]

describe("the draw of a picture", () => {
  it("brings every picture up once before one comes back, never the one that is shown", () => {
    for (let run = 0; run < 50; run++) {
      let current: string | null = "own"
      let seen: string[] = []
      const drawn: string[] = []
      for (let draw = 0; draw < VALUES.length + 1; draw++) {
        const next: NonNullable<ReturnType<typeof drawPicture>> = drawPicture(VALUES, current, seen)!
        expect(next.value).not.toBe(current)
        drawn.push(next.value)
        current = next.value
        seen = next.seen
      }
      expect(new Set(["own", ...drawn.slice(0, VALUES.length - 1)]).size).toBe(VALUES.length)
    }
  })

  it("is nothing when there is no other picture", () => {
    expect(drawPicture(["fox"], "fox", [])).toBeNull()
    expect(drawPicture([], null, [])).toBeNull()
  })
})

describe("the reel", () => {
  it("goes from the picture shown to the one drawn, never one twice in a row", () => {
    for (let run = 0; run < 50; run++) {
      const reel = reelOf(VALUES, "own", "cat")
      expect(reel).toHaveLength(12)
      expect([reel[0], reel.at(-1)]).toEqual(["own", "cat"])
      reel.slice(1).forEach((value, index) => expect(value).not.toBe(reel[index]))
    }
    expect(reelOf(VALUES, null, "cat")[0]).toBeNull()
  })
})
