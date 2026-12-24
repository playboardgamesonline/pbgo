import { describe, expect, it } from "vitest"
import { countBehind, type ListFilter } from "./list-filters"

const filter = (id: string, segment: boolean, value?: string): ListFilter => ({ id, icon: [], label: id, value, onClear: () => {}, segment, tiles: () => null })

describe("the count on the round button of the filters", () => {
  it("is of the picks that no segment of the bar shows", () => {
    expect(countBehind([filter("players", true, "4"), filter("category", true, "Bluff"), filter("age", false, "8+")])).toBe(1)
  })

  it("leaves out the filters that ask for nothing", () => {
    expect(countBehind([filter("players", true), filter("complexity", false), filter("age", false)])).toBe(0)
  })
})
