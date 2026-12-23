import { describe, expect, it } from "vitest"
import { displayModeOf } from "./display-mode"

describe("displayModeOf", () => {
  it("is standalone in the installed app, whichever way the browser says it", () => {
    expect(displayModeOf({ standaloneQuery: true, iosStandalone: false })).toBe("standalone")
    expect(displayModeOf({ standaloneQuery: false, iosStandalone: true })).toBe("standalone")
  })

  it("is browser in a tab", () => {
    expect(displayModeOf({ standaloneQuery: false, iosStandalone: false })).toBe("browser")
  })
})
