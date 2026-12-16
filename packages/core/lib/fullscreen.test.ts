import { describe, expect, it } from "vitest"
import { fullscreenOffer, type BrowserCaps } from "./fullscreen"

const phone: BrowserCaps = { coarse: true, canFullscreen: true, isFullscreen: false, standalone: false, appleWebKit: false }

describe("fullscreenOffer", () => {
  it("offers the full screen on a phone whose browser can do it (Android)", () => {
    expect(fullscreenOffer(phone)).toBe("fullscreen")
  })
  it("offers the web app on an iPhone, whose Safari puts no page full screen", () => {
    expect(fullscreenOffer({ ...phone, canFullscreen: false, appleWebKit: true })).toBe("install")
  })
  it("offers nothing to a computer, a page already full screen or the web app already open", () => {
    expect(fullscreenOffer({ ...phone, coarse: false })).toBeNull()
    expect(fullscreenOffer({ ...phone, isFullscreen: true })).toBeNull()
    expect(fullscreenOffer({ ...phone, standalone: true })).toBeNull()
    expect(fullscreenOffer({ ...phone, canFullscreen: false, appleWebKit: true, standalone: true })).toBeNull()
  })
  it("offers nothing to a phone that can do neither", () => {
    expect(fullscreenOffer({ ...phone, canFullscreen: false })).toBeNull()
  })
})
