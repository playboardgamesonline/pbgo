import { SRGBColorSpace } from "three"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { cardPicture, decodePicture, flatPicture, loadEach, pictureLoader } from "./pictures"

/** The pictures that a browser would find: their size, and how many times each fails first */
let found: Record<string, { width: number; height: number; fails?: number }>
let asked: string[]
let canvases: { width: number; height: number; drawn: number[][] }[]

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(console, "error").mockImplementation(() => {})
  found = {}
  asked = []
  canvases = []
  vi.stubGlobal(
    "Image",
    class {
      crossOrigin = ""
      src = ""
      naturalWidth = 0
      naturalHeight = 0
      async decode() {
        asked.push(this.src)
        const picture = found[this.src]
        if (!picture || (picture.fails ?? 0) > 0) {
          if (picture) picture.fails! -= 1
          throw new Error("no picture")
        }
        this.naturalWidth = picture.width
        this.naturalHeight = picture.height
      }
    },
  )
  vi.stubGlobal("document", {
    createElement: () => {
      const canvas = { width: 0, height: 0, drawn: [] as number[][], getContext: () => ({ drawImage: (_: unknown, ...at: number[]) => canvas.drawn.push(at) }) }
      canvases.push(canvas)
      return canvas
    },
  })
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

/** The answer of a loading that may wait between two tries */
async function settled<T>(promise: Promise<T>): Promise<T> {
  await vi.runAllTimersAsync()
  return promise
}

describe("decodePicture", () => {
  it("asks for nothing when there is no address", async () => {
    expect(await decodePicture(null)).toBeNull()
    expect(await decodePicture(undefined)).toBeNull()
    expect(asked).toEqual([])
  })

  it("asks again for a picture that failed once", async () => {
    found["/a.png"] = { width: 10, height: 20, fails: 1 }
    expect(await settled(decodePicture("/a.png"))).toMatchObject({ naturalWidth: 10 })
    expect(asked).toEqual(["/a.png", "/a.png"])
    expect(console.error).not.toHaveBeenCalled()
  })

  it("does without a picture that cannot be loaded, and says so", async () => {
    expect(await settled(decodePicture("/gone.png"))).toBeNull()
    expect(asked).toHaveLength(2)
    expect(console.error).toHaveBeenCalledOnce()
  })
})

describe("cardPicture", () => {
  it("paints the picture over the whole face, once for its address", async () => {
    found["/card.png"] = { width: 300, height: 600 }
    const texture = await cardPicture("/card.png", { width: 1, height: 2 }, 338)
    expect(canvases).toHaveLength(1)
    expect(canvases[0]).toMatchObject({ width: 338, height: 676, drawn: [[0, 0, 338, 676]] })
    expect(texture!.colorSpace).toBe(SRGBColorSpace)
    expect(await cardPicture("/card.png", { width: 1, height: 2 }, 338)).toBe(texture)
  })

  it("is null without a picture", async () => {
    expect(await cardPicture(null, { width: 1, height: 2 })).toBeNull()
    expect(canvases).toEqual([])
  })
})

describe("flatPicture", () => {
  it("keeps the proportions, never enlarges pixels, and draws an SVG at the width asked", async () => {
    found["/mat.png"] = { width: 400, height: 200 }
    found["/sign.svg?v=1"] = { width: 100, height: 50 }
    expect((await flatPicture("/mat.png", 1000))!.aspect).toBe(2)
    expect((await flatPicture("/sign.svg?v=1", 1000))!.aspect).toBe(2)
    expect(canvases.map(({ width, height }) => [width, height])).toEqual([
      [400, 200],
      [1000, 500],
    ])
  })

  it("is null for a picture of no size", async () => {
    found["/empty.svg"] = { width: 0, height: 0 }
    expect(await flatPicture("/empty.svg", 100)).toBeNull()
  })
})

describe("loadEach", () => {
  it("gives what was loaded by key", async () => {
    expect(await loadEach([1, 2], async (n) => n * 10)).toEqual({ 1: 10, 2: 20 })
  })
})

describe("pictureLoader", () => {
  it("loads the same content once, whatever object holds it", async () => {
    const load = vi.fn(async ({ url }: { url: string }) => url)
    const pictures = pictureLoader(load)
    const first = pictures({ url: "/a" })
    expect(pictures({ url: "/a" })).toBe(first)
    expect(await pictures({ url: "/b" })).toBe("/b")
    expect(load).toHaveBeenCalledTimes(2)
  })
})
