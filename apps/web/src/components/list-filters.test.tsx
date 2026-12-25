import { describe, expect, it } from "vitest"
import { countBehind, type ListFilter } from "./list-filters"

const filter = (id: string, segment?: "md" | "lg", value?: string): ListFilter => ({ id, icon: [], label: id, value, onClear: () => {}, segment, tiles: () => null })

describe("the count on the round button of the filters", () => {
  it("is of the picks that no segment of the bar shows at that width", () => {
    expect(countBehind([filter("players", "md", "4"), filter("category", "lg", "Bluff"), filter("age", undefined, "8+")])).toEqual({ md: 2, lg: 1 })
  })

  it("leaves out the filters that ask for nothing", () => {
    expect(countBehind([filter("players", "md"), filter("category", "lg"), filter("age")])).toEqual({ md: 0, lg: 0 })
  })
})
