import { describe, expect, it } from "vitest"
import { QUIET_LOOKS, tablesProbe } from "./tables-probe"

/** A probe that reads these answers one after the other, then the last one for ever */
const probeOf = (...answers: (string | null)[]) => tablesProbe(async () => (answers.length > 1 ? answers.shift()! : answers[0]!))

describe("tablesProbe", () => {
  it("takes note of the tables at its first look and asks for nothing", async () => {
    expect(await probeOf("a")()).toBe(false)
  })

  it("asks for the page again when the tables changed, once", async () => {
    const look = probeOf("a", "a", "b", "b")
    expect([await look(), await look(), await look(), await look()]).toEqual([false, false, true, false])
  })

  it("sees a change across a look that could not read", async () => {
    const look = tablesProbe(((answers) => async () => answers.shift() ?? null)(["a", null, "b"]))
    expect([await look(), await look(), await look()]).toEqual([false, false, true])
  })

  it("asks for the page again after enough looks with nothing new, even when none could read", async () => {
    for (const answer of ["a", null]) {
      const look = probeOf(answer)
      const asked = []
      for (let i = 0; i < QUIET_LOOKS * 2; i++) asked.push(await look())
      expect(asked.flatMap((yes, i) => (yes ? [i + 1] : []))).toEqual([QUIET_LOOKS, QUIET_LOOKS * 2])
    }
  })
})
