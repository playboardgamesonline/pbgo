import { describe, expect, it } from "vitest"
import { oklchOf, tintOf } from "./tint"

const swatch = (background: string, population: number) => ({ _type: "sanity.imagePaletteSwatch", background, population })

describe("oklchOf", () => {
  it("reads a colour of six digits and nothing else", () => {
    const red = oklchOf("#ff0000")
    expect(red?.l).toBeCloseTo(0.628, 2)
    expect(red?.c).toBeCloseTo(0.258, 2)
    expect(red?.h).toBeCloseTo(29.2, 0)
    expect(oklchOf("#fff")).toBeNull()
    expect(oklchOf(null)).toBeNull()
  })
})

describe("tintOf", () => {
  it("takes the colour that covers the most of the picture", () => {
    // Courtisans: a deep teal with a little gold
    expect(tintOf({ _type: "sanity.imagePalette", darkVibrant: swatch("#044c54", 17.36), vibrant: swatch("#ddb946", 0.87), muted: swatch("#a1895e", 0.55) })?.hue).toBeGreaterThan(190)
  })

  it("counts a dark colour more than a light one, which the page does not go on from", () => {
    // Trio: a brown red under a bright yellow
    const hue = tintOf({ darkVibrant: swatch("#893016", 8.87), lightVibrant: swatch("#f5e92f", 5.76) })?.hue
    expect(hue).toBeGreaterThan(25)
    expect(hue).toBeLessThan(50)
  })

  it("has none for a grey picture, a picture with no palette and one that does not read", () => {
    expect(tintOf({ muted: swatch("#7c7c7c", 15) })).toBeNull()
    expect(tintOf(null)).toBeNull()
    expect(tintOf({ vibrant: swatch("url(x)", 5), muted: { background: "#893016" }, title: "x" })).toBeNull()
  })
})
