import { describe, expect, it } from "vitest"
import { bundledLogo, CORNER_LOGO, cornerLogoHeight } from "./corner-logo"

const at = (width: number, height: number) => cornerLogoHeight(`https://cdn.sanity.io/images/x/production/abc-${width}x${height}.png?w=600`)

describe("the logo at the top left of a game", () => {
  it("covers about as much of the screen whatever its shape", () => {
    expect(at(240, 100) * at(240, 100) * 2.4).toBeCloseTo(CORNER_LOGO.area, -3)
    expect(at(150, 100)).toBeGreaterThan(at(240, 100))
  })
  it("stays in its box", () => {
    expect(at(100, 200)).toBe(CORNER_LOGO.maxHeight)
    expect(at(800, 100) * 8).toBeLessThanOrEqual(CORNER_LOGO.maxWidth)
  })
  it("follows the crop made in the Studio", () => {
    expect(cornerLogoHeight("https://cdn.sanity.io/images/x/production/abc-1024x1024.webp?rect=98,296,721,518&w=1200")).toBe(at(721, 518))
  })
  it("has a height for a picture whose address says no size", () => {
    expect(cornerLogoHeight("/logo.svg")).toBe(cornerLogoHeight("a-200x100.png"))
    expect(at(0, 100)).toBe(cornerLogoHeight(""))
  })
  it("knows the size of a logo bundled with the code of a game", () => {
    expect(cornerLogoHeight(bundledLogo({ src: "/_next/static/media/logo.1a2b.webp", width: 720, height: 138 }))).toBe(at(720, 138))
    expect(bundledLogo("/logo.webp")).toBe("/logo.webp")
  })
})
