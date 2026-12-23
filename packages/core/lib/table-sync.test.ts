import { describe, expect, it } from "vitest"
import type { PublicGame } from "./game-types"
import { isBehind, pingMatters, sameTable } from "./table-sync"

const table = (fields: Partial<PublicGame> = {}) => ({ version: 5, log: [{ v: 5, event: {} }], deadlineInMs: null, readyInMs: null, present: ["a"], ...fields }) as unknown as PublicGame

describe("isBehind", () => {
  it("leaves out an answer that another one overtook", () => {
    expect(isBehind(table(), table({ version: 4 }))).toBe(true)
    expect(isBehind(table(), table({ log: [] }))).toBe(true)
  })
  it("takes the same table, a newer one and the first one", () => {
    expect(isBehind(table(), table())).toBe(false)
    expect(isBehind(table(), table({ version: 6, log: [] }))).toBe(false)
    expect(isBehind(null, table())).toBe(false)
  })
})

describe("pingMatters", () => {
  it("reads a table that moved on, and one not read yet", () => {
    expect(pingMatters(null, 1)).toBe(true)
    expect(pingMatters(table(), 6)).toBe(true)
  })
  it("does not read again what it has, nor an older version", () => {
    expect(pingMatters(table(), 5)).toBe(false)
    expect(pingMatters(table(), 4)).toBe(false)
  })
  it("reads again the version it shows when the lines of its move are missing", () => {
    expect(pingMatters(table({ log: [{ v: 4, event: {} }] }), 5)).toBe(true)
    expect(pingMatters(table({ log: [] }), 5)).toBe(true)
  })
})

describe("sameTable", () => {
  it("knows a poll that brings nothing", () => expect(sameTable(table(), table())).toBe(true))
  it.each([{ version: 6 }, { present: ["a", "b"] }, { log: [] }])("sees a change: %j", (fields) => expect(sameTable(table(), table(fields as Partial<PublicGame>))).toBe(false))
  it("never skips a table with a clock", () => expect(sameTable(table({ deadlineInMs: 10 }), table({ deadlineInMs: 10 }))).toBe(false))
  it("does not take the first table for one it has", () => expect(sameTable(null, table())).toBe(false))
})
