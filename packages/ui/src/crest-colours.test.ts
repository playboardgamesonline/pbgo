import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { CREST_COLOURS } from "./crest-colours"
import { TIERS } from "./ranks"

const STYLESHEET = readFileSync(new URL("./styles/platform.css", import.meta.url), "utf8")
const CRESTS = readFileSync(new URL("./platform/rank-crests.tsx", import.meta.url), "utf8")

describe("CREST_COLOURS", () => {
  it("are the tokens of the platform's stylesheet, value for value", () => {
    const tokens = Object.fromEntries([...STYLESHEET.matchAll(/^\s*(--crest-[a-z0-9-]+):\s*([^;]+);/gm)].map(([, name, value]) => [name, value.trim()]))
    expect(tokens).toEqual(CREST_COLOURS)
  })

  it("give every tier its colours, and the crests wear each of them and no other", () => {
    for (const tier of TIERS) expect(Object.keys(CREST_COLOURS).some((name) => name.startsWith(`--crest-${tier.toLowerCase()}-`))).toBe(true)
    const worn = new Set([...CRESTS.matchAll(/var\((--crest-[a-z0-9-]+)\)/g)].map(([, name]) => name))
    expect(worn).toEqual(new Set(Object.keys(CREST_COLOURS)))
  })

  it("are never written as values in the crests", () => {
    expect(CRESTS).not.toMatch(/#[0-9a-fA-F]{6}\b|rgba?\(/)
  })
})
