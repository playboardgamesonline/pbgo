import { describe, expect, it } from "vitest"
import { installPlatform, installWay, iosShareBehindMore, type InstallCaps } from "./install-app"

const UA = {
  chromeMac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  safariMac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15",
  oldSafariMac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Safari/605.1.15",
  iphone26: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_6 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1",
  firefoxAndroid: "Mozilla/5.0 (Android 14; Mobile; rv:133.0) Gecko/133.0 Firefox/133.0",
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1",
  chromeIphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1",
  firefoxMac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:133.0) Gecko/20100101 Firefox/133.0",
  android: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36",
  linux: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  edgeWin: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0",
}

const caps = (over: Partial<InstallCaps>): InstallCaps => ({ standalone: false, promptable: false, userAgent: UA.chromeMac, maxTouchPoints: 0, ...over })

describe("installWay", () => {
  it("offers nothing inside the installed app", () => {
    expect(installWay(caps({ standalone: true, promptable: true }))).toBeNull()
    expect(installWay(caps({ standalone: true, userAgent: UA.iphone, maxTouchPoints: 5 }))).toBeNull()
  })

  it("uses the browser's own window where it offered one", () => {
    expect(installWay(caps({ promptable: true }))).toBe("prompt")
    expect(installWay(caps({ promptable: true, userAgent: UA.edgeWin }))).toBe("prompt")
  })

  it("says where the menus are in a Chromium browser that has not offered, and in Firefox on a computer", () => {
    expect(installWay(caps({}))).toBe("other")
    expect(installWay(caps({ userAgent: UA.firefoxMac }))).toBe("other")
  })

  it("tells an iPhone, in any of its browsers, and an iPad, which says it is a Mac, to use the Share menu", () => {
    expect(installWay(caps({ userAgent: UA.iphone, maxTouchPoints: 5 }))).toBe("ios")
    expect(installWay(caps({ userAgent: UA.chromeIphone, maxTouchPoints: 5 }))).toBe("ios")
    expect(installWay(caps({ userAgent: UA.safariMac, maxTouchPoints: 5 }))).toBe("ios")
  })

  it("tells an Android browser that has not offered its window which menu to open", () => {
    expect(installWay(caps({ userAgent: UA.android, maxTouchPoints: 5 }))).toBe("android")
    expect(installWay(caps({ userAgent: UA.firefoxAndroid, maxTouchPoints: 5 }))).toBe("android")
    expect(installWay(caps({ userAgent: UA.android, maxTouchPoints: 5, promptable: true }))).toBe("prompt")
  })

  it("tells Safari 17 and later on a Mac to use Add to Dock, and an older one where the menus are", () => {
    expect(installWay(caps({ userAgent: UA.safariMac }))).toBe("mac-safari")
    expect(installWay(caps({ userAgent: UA.oldSafariMac }))).toBe("other")
  })
})

describe("iosShareBehindMore", () => {
  it("is Safari 26 and later, whose Share button is behind •••, and no other browser of an iPhone", () => {
    expect(iosShareBehindMore(UA.iphone26)).toBe(true)
    expect(iosShareBehindMore(UA.iphone)).toBe(false)
    expect(iosShareBehindMore(UA.chromeIphone)).toBe(false)
  })
})

describe("installPlatform", () => {
  it("names a Mac, a Windows PC, a phone or a tablet, and anything else", () => {
    expect(installPlatform(UA.chromeMac, 0)).toBe("mac")
    expect(installPlatform(UA.safariMac, 0)).toBe("mac")
    expect(installPlatform(UA.firefoxMac, 0)).toBe("mac")
    expect(installPlatform(UA.edgeWin, 0)).toBe("windows")
    expect(installPlatform(UA.iphone, 5)).toBe("mobile")
    expect(installPlatform(UA.android, 5)).toBe("mobile")
    expect(installPlatform(UA.safariMac, 5)).toBe("mobile")
    expect(installPlatform(UA.linux, 0)).toBe("other")
  })
})
