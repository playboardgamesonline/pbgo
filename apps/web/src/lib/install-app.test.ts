import { describe, expect, it } from "vitest"
import { installWay, type InstallCaps } from "./install-app"

const UA = {
  chromeMac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  safariMac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Safari/605.1.15",
  oldSafariMac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.6 Safari/605.1.15",
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1",
  chromeIphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1",
  firefoxMac: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:133.0) Gecko/20100101 Firefox/133.0",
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

  it("tells Safari 17 and later on a Mac to use Add to Dock, and an older one where the menus are", () => {
    expect(installWay(caps({ userAgent: UA.safariMac }))).toBe("mac-safari")
    expect(installWay(caps({ userAgent: UA.oldSafariMac }))).toBe("other")
  })
})
