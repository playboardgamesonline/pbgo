import type { Face, PlayerView } from "@love-letter/engine"
import { describe, expect, it } from "vitest"
import { nameable } from "./guess-hints"

const face = (type: Face["type"], id: number) => ({ id, type }) as Face
const viewOf = (area: Face[], options: Record<string, unknown> = {}, faceUp: Face[] = []) => ({ options, faceUp, players: [{ area }, { area: [] }] }) as unknown as PlayerView

describe("the values a Guard can name", () => {
  it("are every value but the Guard's own with the aid off, whatever lies on the table", () => {
    const set = nameable(viewOf([face("king", 1), face("princess", 2)], { "guess-hints": false }))
    expect([...set]).toHaveLength(9)
    expect(set.has("guard")).toBe(false)
    expect(set.has("king")).toBe(true)
  })

  it("leave out, with the aid on (the default), a value whose every copy is face up: played, discarded or set aside at two players", () => {
    const set = nameable(viewOf([face("king", 1), face("priest", 2)], {}, [face("priest", 3), face("baron", 4)]))
    expect(set.has("king")).toBe(false)
    expect(set.has("priest")).toBe(false)
    expect(set.has("baron")).toBe(true)
    expect(set.has("guard")).toBe(false)
  })

  it("are every value but the Guard's own for a player who switched the aid off for themselves, though the table has it on", () => {
    const set = nameable(viewOf([face("king", 1)]), false)
    expect([...set]).toHaveLength(9)
    expect(set.has("king")).toBe(true)
  })
})
