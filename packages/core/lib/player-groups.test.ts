import { describe, expect, it } from "vitest"
import { peopleAndGroups, type TableIn } from "./player-groups"

const table = (code: string, seats: [string, string?][], at = "2026-12-10T20:00:00Z", game = "trio"): TableIn => ({
  game,
  code,
  startedAt: at,
  updatedAt: at,
  players: seats.map(([id]) => ({ id, nickname: id.toUpperCase() })),
  memberIds: Object.fromEntries(seats.filter(([, account]) => account).map(([id, account]) => [id, account!])),
})

describe("peopleAndGroups", () => {
  it("counts members by account and guests by seat, across tables", () => {
    const { people } = peopleAndGroups([table("A", [["s1", "u1"], ["g1"]]), table("B", [["s9", "u1"], ["g1"]], "2026-12-11T20:00:00Z")], new Set())
    expect(people.map((p) => [p.key, p.kind, p.tables])).toEqual([
      ["m:u1", "member", 2],
      ["g:g1", "guest", 2],
    ])
  })

  it("groups people who shared two tables, and not those who shared one", () => {
    const { groups, people } = peopleAndGroups(
      [table("A", [["a"], ["b"], ["c"]]), table("B", [["a"], ["b"]], "2026-12-11T20:00:00Z", "skyjo"), table("C", [["b"], ["d"]], "2026-12-12T20:00:00Z")],
      new Set(),
    )
    expect(groups).toHaveLength(1)
    expect(groups[0]!.people.sort()).toEqual(["g:a", "g:b"])
    expect(groups[0]!.tables).toBe(2)
    expect(groups[0]!.games.map((g) => g.game).sort()).toEqual(["skyjo", "trio"])
    expect(people.find((p) => p.key === "g:c")!.group).toBeNull()
  })

  it("chains links into one group and names it after its most active person", () => {
    const { groups } = peopleAndGroups(
      [table("A", [["a"], ["b"]]), table("B", [["a"], ["b"]]), table("C", [["b"], ["c"]]), table("D", [["b"], ["c"]])],
      new Set(),
    )
    expect(groups).toHaveLength(1)
    expect(groups[0]!.people).toHaveLength(3)
    expect(groups[0]!.name).toBe("B’s group")
  })

  it("leaves out the hidden accounts and the tables that never began", () => {
    const lobby = { ...table("L", [["x"], ["y"]]), startedAt: null }
    const { people, groups } = peopleAndGroups([table("A", [["s1", "OWNER"], ["g1"]]), table("B", [["s1", "owner"], ["g1"]]), lobby, lobby], new Set(["owner"]))
    expect(people.map((p) => p.key)).toEqual(["g:g1"])
    expect(groups).toHaveLength(0)
  })
})
