import { describe, expect, it } from "vitest"
import { groupIdOf } from "./group-id"

describe("groupIdOf", () => {
  it("takes 16 lowercase hex characters", () => {
    expect(groupIdOf("0123456789abcdef")).toBe("0123456789abcdef")
  })

  it("refuses anything else", () => {
    for (const value of ["0123456789ABCDEF", "0123456789abcde", "0123456789abcdef0", "ABC123", "lian", 42, null, undefined]) expect(groupIdOf(value)).toBeNull()
  })
})
