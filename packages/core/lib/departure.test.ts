import { describe, expect, it } from "vitest"
import { departedOf, departureKey, stillKnown } from "./departure"

const nobody: ReadonlySet<string> = new Set()
const table = (ids: string[], partial: object = {}) => ({ status: "playing" as const, players: ids.map((id) => ({ id, nickname: id })), present: ids, waitingFor: ["a"], replay: [] as string[], meId: "a", ...partial })
const left = (ids: string[], ...gone: string[]) => ids.map((id) => ({ id, nickname: id, ...(gone.includes(id) ? { left: true } : {}) }))

describe("a player who leaves the game", () => {
  it("is told once to those who stay, who may start again when they are enough", () => {
    const game = table(["a", "b", "c"], { players: left(["a", "b", "c"], "b") })
    expect(departedOf(game, nobody, 2)).toEqual({ kind: "left", gone: ["b"], alone: false, restart: true })
    expect(departedOf(game, nobody, 3)).toMatchObject({ restart: false })
    expect(departedOf(game, new Set([departureKey("left", "b")]), 2)).toBeNull()
  })

  it("stops a game of two", () => {
    expect(departedOf(table(["a", "b"], { players: left(["a", "b"], "b") }), nobody, 2)).toEqual({ kind: "left", gone: ["b"], alone: true, restart: false })
  })
})

describe("a player who closed the page", () => {
  it("is told when the game waits for them, and not before", () => {
    expect(departedOf(table(["a", "b", "c"], { present: ["a", "c"] }), nobody, 2)).toBeNull()
    expect(departedOf(table(["a", "b", "c"], { present: ["a", "c"], waitingFor: ["b"] }), nobody, 2)).toEqual({ kind: "absent", gone: ["b"], alone: false, restart: true })
    expect(departedOf(table(["a", "b"], { present: ["a"], waitingFor: ["b"] }), nobody, 2)).toEqual({ kind: "absent", gone: ["b"], alone: true, restart: false })
  })

  it("is told again when they came back and went once more", () => {
    const known = new Set([departureKey("absent", "b"), departureKey("left", "c")])
    expect(stillKnown(known, ["a"])).toBe(known)
    expect([...stillKnown(known, ["a", "b"])]).toEqual([departureKey("left", "c")])
  })
})

it("asks nothing during a vote, out of a game in play, or of who does not sit there", () => {
  const players = left(["a", "b", "c"], "b")
  expect(departedOf(table(["a", "b", "c"], { players, replay: ["c"] }), nobody, 2)).toBeNull()
  expect(departedOf(table(["a", "b", "c"], { players, status: "over" }), nobody, 2)).toBeNull()
  expect(departedOf(table(["a", "b", "c"], { players, meId: null }), nobody, 2)).toBeNull()
})
