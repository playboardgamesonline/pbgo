import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { ENGINE_VERSION } from "./version"

const page = readFileSync(new URL("../../../docs/engine/07-versions.md", import.meta.url), "utf8")
const versions = [...page.matchAll(/^## v(\S+)/gm)].map((match) => match[1]!)

/** Whether `a` comes after `b`, number by number */
const after = (a: string, b: string): boolean => {
  const [x, y] = [a.split(".").map(Number), b.split(".").map(Number)]
  const at = x.findIndex((n, i) => n !== y[i])
  return at >= 0 && x[at]! > y[at]!
}

describe("the version of the engine", () => {
  it("is four numbers, and the first one of the page of the versions", () => {
    expect(ENGINE_VERSION).toMatch(/^\d+\.\d+\.\d+\.\d+$/)
    expect(versions[0]).toBe(ENGINE_VERSION)
  })

  it("has its versions written the latest first", () => {
    versions.slice(1).forEach((version, i) => expect(after(versions[i]!, version), `${versions[i]} then ${version}`).toBe(true))
  })
})
