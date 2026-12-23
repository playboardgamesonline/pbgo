import { describe, expect, it } from "vitest"
import { faceFor } from "./catalog"

describe("the face of a card", () => {
  const card = { image: "french", imageEn: "english" }

  it("is the French edition's in French and the English edition's in every other language", () => {
    expect(faceFor(card, "fr")).toBe("french")
    for (const locale of ["en", "es", "de"] as const) expect(faceFor(card, locale), locale).toBe("english")
  })

  it("is the one there is while the other is missing", () => {
    expect(faceFor({ image: "french", imageEn: null }, "en")).toBe("french")
    expect(faceFor({ image: null, imageEn: "english" }, "fr")).toBe("english")
    expect(faceFor({ image: null, imageEn: null }, "de")).toBeNull()
  })
})
