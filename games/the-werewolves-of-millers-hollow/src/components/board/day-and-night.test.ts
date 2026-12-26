import { describe, expect, it } from "vitest"
import { between, DAY, NIGHT } from "./day-and-night"

describe("the table between the night and the day", () => {
  it("starts on one look and ends on the other", () => {
    expect(between(NIGHT, DAY, 0)).toEqual(NIGHT)
    expect(between(NIGHT, DAY, 1)).toEqual(DAY)
  })

  it("changes the shape of the light half way, where it is faintest", () => {
    expect(between(NIGHT, DAY, 0.45).light).toBe(NIGHT.light)
    expect(between(NIGHT, DAY, 0.55).light).toBe(DAY.light)
    expect(between(NIGHT, DAY, 0.5).strength).toBeLessThan(Math.min(NIGHT.strength, DAY.strength) * 0.3)
    expect(between(NIGHT, DAY, 0.5).glow).toBeCloseTo(0)
  })

  it("keeps the plant lights wide and faint", () => {
    for (const look of [NIGHT, DAY]) {
      expect(look.size).toBeGreaterThanOrEqual(26)
      expect(look.strength).toBeLessThanOrEqual(0.4)
    }
  })
})
