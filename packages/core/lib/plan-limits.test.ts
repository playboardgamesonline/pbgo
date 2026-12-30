import { describe, expect, it } from "vitest"
import { amount, daysToLimit, fill, SERVICES } from "./plan-limits"

describe("plan limits", () => {
  it("states how full a measure is", () => {
    expect(fill(10, 100)).toEqual({ share: 0.1, state: "fine" })
    expect(fill(50, 100).state).toBe("watch")
    expect(fill(80, 100).state).toBe("near")
    expect(fill(100, 100).state).toBe("over")
    expect(fill(5, 0)).toEqual({ share: 0, state: "fine" })
  })

  it("says when a monthly measure would reach its limit at this pace", () => {
    expect(daysToLimit(0, 100, 10)).toBeNull()
    expect(daysToLimit(10, 100, 1)).toBe(90)
    expect(daysToLimit(100, 100, 10)).toBe(0)
    expect(daysToLimit(10, 100, 0)).toBeNull()
  })

  it("writes an amount in its unit", () => {
    expect(amount(16 * 1024 ** 2, "bytes")).toBe("16 MB")
    expect(amount(1.5 * 1024 ** 3, "bytes")).toBe("1.5 GB")
    expect(amount(512, "bytes")).toBe("512 B")
    expect(amount(1702, "count")).toBe("1,702")
    expect(amount(3.42, "hours")).toBe("3.4 h")
    expect(amount(7.456, "usd")).toBe("$7.46")
  })

  it("has a positive limit and a unique key for every measure of every service", () => {
    for (const service of Object.values(SERVICES)) {
      const keys = service.limits.map((l) => l.key)
      expect(new Set(keys).size).toBe(keys.length)
      for (const l of service.limits) expect(l.limit).toBeGreaterThan(0)
    }
  })
})
