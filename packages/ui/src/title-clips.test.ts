import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { CLIPS, frameAt } from "./platform/title-clips"

/** The width and height a WebP file says it has (a lossy picture with transparency: the extended header). */
function webpSize(name: string) {
  const file = readFileSync(new URL(`./platform/title/${name}.webp`, import.meta.url))
  expect(file.toString("latin1", 12, 16)).toBe("VP8X")
  // The bit of the header that says the picture has transparency
  expect(file[20] & 0x10).toBe(0x10)
  return { width: file.readUIntLE(24, 3) + 1, height: file.readUIntLE(27, 3) + 1, bytes: file.length }
}

describe("the clips of the title", () => {
  it.each(Object.entries(CLIPS))("%s: the sheet is as large as its pictures say, transparent, and light enough for a front page", (name, clip) => {
    const sheet = webpSize(name)
    expect(sheet.width).toBe(clip.columns * clip.width)
    expect(sheet.height).toBe(Math.ceil(clip.frames / clip.columns) * clip.height)
    expect(sheet.bytes).toBeLessThan(450_000)
    const still = webpSize(`${name}-still`)
    expect([still.width, still.height]).toEqual([clip.width, clip.height])
    expect(still.bytes).toBeLessThan(20_000)
    expect(clip.frames % clip.moves).toBe(0)
  })

  it("plays a move picture by picture and stays on its last one", () => {
    const clip = { frames: 96, moves: 2 }
    expect(frameAt(clip, 0, 0)).toEqual({ frame: 0, over: false })
    expect(frameAt(clip, 0, 1)).toEqual({ frame: 30, over: false })
    expect(frameAt(clip, 0, 60)).toEqual({ frame: 47, over: true })
  })

  it("plays the moves of a clip in turn, and starts over after the last", () => {
    const clip = { frames: 96, moves: 2 }
    expect(frameAt(clip, 1, 0).frame).toBe(48)
    expect(frameAt(clip, 2, 0).frame).toBe(0)
  })
})
