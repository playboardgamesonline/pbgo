import { describe, expect, it, vi } from "vitest"

vi.mock("server-only", () => ({}))
import { everyRow } from "./every-row"

describe("everyRow", () => {
  const table = Array.from({ length: 2300 }, (_, i) => i)
  it("reads past the thousand rows the API gives at once", async () => {
    const page = vi.fn(async (from: number, to: number) => ({ data: table.slice(from, Math.min(to + 1, from + 1000)), error: null }))
    expect(await everyRow<number>(page)).toEqual(table)
    expect(page).toHaveBeenCalledTimes(3)
  })
  it("throws what the database refuses with", async () => {
    await expect(everyRow(async () => ({ data: null, error: new Error("no") }))).rejects.toThrow("no")
  })
})
