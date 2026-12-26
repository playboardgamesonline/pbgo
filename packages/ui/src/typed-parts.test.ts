import { describe, expect, it } from "vitest"

import { typedParts } from "./typed-parts"

const said = (title: string, text: string) => typedParts(title, text).map(({ text, typed }) => (typed ? `[${text}]` : text)).join("")

describe("the part of a title that was typed", () => {
  it("is the start of its words, whatever the case and the accents", () => {
    expect(said("Love Letter", "lov")).toBe("[Lov]e Letter")
    expect(said("Présages", "pres")).toBe("[Prés]ages")
    expect(said("Flip 7: With a Vengeance", "flip ven")).toBe("[Flip] 7: With a [Ven]geance")
  })
  it("is never the middle of a word", () => {
    expect(said("Hanabi", "nab")).toBe("Hanabi")
  })
  it("is nothing for no text, and the whole of a title typed in full", () => {
    expect(said("Odin", " ")).toBe("Odin")
    expect(said("Odin", "odin")).toBe("[Odin]")
  })
})
