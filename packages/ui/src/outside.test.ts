import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it, vi } from "vitest"
import { stayForBanner } from "./outside"

const pressOn = (slot: string | null) => ({
  target: { closest: (selector: string) => (selector === `[data-slot=${slot}]` ? {} : null) } as unknown as EventTarget,
  preventDefault: vi.fn(),
})

describe("a press outside a window", () => {
  it("keeps the window open when it is on the consent banner", () => {
    const event = pressOn("cookie-banner")
    stayForBanner()(event)
    expect(event.preventDefault).toHaveBeenCalled()
  })

  it("closes it anywhere else, the document included", () => {
    const event = pressOn("page")
    stayForBanner()(event)
    const document = { target: {} as EventTarget, preventDefault: vi.fn() }
    stayForBanner()(document)
    expect(event.preventDefault).not.toHaveBeenCalled()
    expect(document.preventDefault).not.toHaveBeenCalled()
  })

  it("still tells the caller", () => {
    const then = vi.fn()
    stayForBanner(then)(pressOn("cookie-banner"))
    expect(then).toHaveBeenCalledOnce()
  })

  it("is what every window of the kit does", () => {
    const windows = ["platform", "game"].flatMap((folder) =>
      readdirSync(join(__dirname, folder))
        .filter((name) => name.endsWith(".tsx"))
        .map((name) => join(folder, name))
        .filter((name) => readFileSync(join(__dirname, name), "utf8").includes("<DialogPrimitive.Content")),
    )
    expect(windows).toHaveLength(5)
    for (const name of windows) expect(readFileSync(join(__dirname, name), "utf8"), name).toContain("onInteractOutside={stayForBanner(")
  })
})
