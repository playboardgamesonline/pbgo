import sharp from "sharp"
import { describe, expect, it, vi } from "vitest"
import { LINK_PREVIEW, linkPreview } from "./link-preview"

vi.mock("server-only", () => ({}))

describe("the preview of a link to a game", () => {
  it("is the whole cover, with the logo in a black frame at its top right", async () => {
    const cover = await sharp({ create: { width: 1600, height: 1200, channels: 3, background: "#ff0000" } }).webp().toBuffer()
    const { data, info } = await sharp(await linkPreview(cover)).raw().toBuffer({ resolveWithObject: true })
    expect([info.width, info.height]).toEqual([LINK_PREVIEW.width, LINK_PREVIEW.height])
    const at = (x: number, y: number) => [...data.subarray((y * info.width + x) * info.channels, (y * info.width + x) * info.channels + 3)]
    const red = (pixel: number[]) => pixel[0]! > 200 && pixel[1]! < 60
    // The four corners are the cover's, and so is the very corner of the frame, which is round
    for (const [x, y] of [[4, 4], [1195, 4], [4, 895], [1195, 895], [1162, 38]] as const) expect(red(at(x, y))).toBe(true)
    // The edge of the frame is black, and the mark in it is white
    expect(Math.max(...at(1092, 44))).toBeLessThan(40)
    let brightest = 0
    for (let x = 1040; x < 1150; x++) brightest = Math.max(brightest, Math.min(...at(x, 85)))
    expect(brightest).toBeGreaterThan(200)
  })
})
