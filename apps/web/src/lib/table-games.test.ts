import { describe, expect, it } from "vitest"
import { groupTables } from "./table-games"

const table = (id: string, search?: string, joinable = true) => ({ id, search, joinable })
const group = (tables: ReturnType<typeof table>[]) => groupTables(tables, { searchOf: (one) => one.search, joinable: (one) => one.joinable }).map(({ table, all }) => [table.id, all.map(({ id }) => id)])

describe("the tables of a list", () => {
  it("are one table for a search of several games, where its first lobby is", () => {
    expect(group([table("a"), table("b", "s1"), table("c"), table("d", "s1"), table("e", "s2")])).toEqual([["a", ["a"]], ["b", ["b", "d"]], ["c", ["c"]], ["e", ["e"]]])
  })

  it("lead with a lobby that has a seat free", () => {
    expect(group([table("a", "s1", false), table("b", "s1")])).toEqual([["b", ["b", "a"]]])
  })
})
