import sharp from "sharp"
import { describe, expect, it, vi } from "vitest"
import { LINK_PREVIEW, linkPreview, previewTop } from "./link-preview"

vi.mock("server-only", () => ({}))

describe("the preview of a link to a game", () => {
  it("is the cover in 16:9, with the logo in a black frame at its top right", async () => {
    const cover = await sharp({ create: { width: 1600, height: 1200, channels: 3, background: "#ff0000" } }).webp().toBuffer()
    const { data, info } = await sharp(await linkPreview(cover)).raw().toBuffer({ resolveWithObject: true })
    expect([info.width, info.height]).toEqual([LINK_PREVIEW.width, LINK_PREVIEW.height])
    const at = (x: number, y: number) => [...data.subarray((y * info.width + x) * info.channels, (y * info.width + x) * info.channels + 3)]
    const red = (pixel: number[]) => pixel[0]! > 200 && pixel[1]! < 60
    // The four corners are the cover's, and so is the very corner of the frame, which is round
    for (const [x, y] of [[4, 4], [1195, 4], [4, 670], [1195, 670], [1158, 42]] as const) expect(red(at(x, y))).toBe(true)
    // The edge of the frame is black, and the mark in it is white
    expect(Math.max(...at(1100, 46))).toBeLessThan(40)
    let brightest = 0
    for (let x = 1050; x < 1150; x++) brightest = Math.max(brightest, Math.min(...at(x, 85)))
    expect(brightest).toBeGreaterThan(200)
  })

  it("is cut around the focus of the cover, and never past its edges", () => {
    expect([0, 0.375, 0.5, 0.6, 1].map((focus) => previewTop(900, focus))).toEqual([0, 0, 113, 203, 225])
    expect(previewTop(675, 1)).toBe(0)
  })

  it("keeps the logo whole in the apps that cut a picture to 1.91:1", () => {
    // The strip such an app takes off the top is thinner than the margin over the logo
    expect((LINK_PREVIEW.height - LINK_PREVIEW.width / 1.91) / 2).toBeLessThan(40)
  })
})
