import { describe, expect, it } from "vitest"
import { fullscreenOffer, isIPhone, type BrowserCaps } from "./fullscreen"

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

describe("isIPhone", () => {
  it("knows an iPhone in Safari and in Chrome, and no other device", () => {
    expect(isIPhone("Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1")).toBe(true)
    expect(isIPhone("Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/137.0.0.0 Mobile/15E148 Safari/604.1")).toBe(true)
    expect(isIPhone("Mozilla/5.0 (iPad; CPU OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1")).toBe(false)
    expect(isIPhone("Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0.0.0 Mobile Safari/537.36")).toBe(false)
  })
})
