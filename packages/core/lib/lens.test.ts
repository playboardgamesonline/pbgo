import { afterEach, describe, expect, it } from "vitest"
import { closeZoom, closeZoomUnless, toggleZoom } from "./lens"

const face = {} as HTMLCanvasElement

/** The id of the card zoomed, or null: the store asks whether its card still lies there only while one is zoomed, and keeps it when told yes */
function zoomedId(): number | string | null {
  let seen: number | string | null = null
  closeZoomUnless({ has: (id: number | string) => ((seen = id), true) } as ReadonlySet<number | string>)
  return seen
}

describe("the lens", () => {
  afterEach(closeZoom)

  it("zooms the card that is clicked", () => {
    expect(zoomedId()).toBeNull()
    toggleZoom({ id: 4, face })
    expect(zoomedId()).toBe(4)
  })

  it("lays the zoomed card back when it is clicked again", () => {
    toggleZoom({ id: "bid", face })
    toggleZoom({ id: "bid", face })
    expect(zoomedId()).toBeNull()
  })

  it("zooms another card in its place", () => {
    toggleZoom({ id: 1, face })
    toggleZoom({ id: 2, face })
    expect(zoomedId()).toBe(2)
  })

  it("lays a card back when it no longer lies where it was zoomed from, and keeps one that does", () => {
    toggleZoom({ id: 4, face })
    closeZoomUnless(new Set([4, 7]))
    expect(zoomedId()).toBe(4)
    closeZoomUnless(new Set([7]))
    expect(zoomedId()).toBeNull()
  })
})
