import { readFileSync } from "node:fs"
import { describe, expect, it } from "vitest"

const read = (name: string) => readFileSync(new URL(`./not-found/${name}`, import.meta.url))

/** The boxes of an MP4, or of one of its boxes, by name, in the order of the file. */
function boxes(film: Buffer) {
  const found: [name: string, content: Buffer][] = []
  for (let at = 0; at < film.length; at += film.readUInt32BE(at)) found.push([film.toString("latin1", at + 4, at + 8), film.subarray(at + 8, at + film.readUInt32BE(at))])
  return found
}

/** The box at the end of a path of names. */
const box = (film: Buffer, ...path: string[]) => path.reduce((inside, name) => boxes(inside).find(([found]) => found === name)![1], film)

/** The width and height that a lossy WebP with no transparency says it has. */
function webpSize(file: Buffer) {
  expect(file.toString("latin1", 12, 16)).toBe("VP8 ")
  return [file.readUInt16LE(26) & 0x3fff, file.readUInt16LE(28) & 0x3fff]
}

describe("the throw of the 404", () => {
  const film = read("throw.mp4")

  it("is a film with no sound, in the shape of its box on the page, that plays before it is all there", () => {
    expect(boxes(film).map(([name]) => name).filter((name) => name === "moov" || name === "mdat")).toEqual(["moov", "mdat"])
    expect(boxes(box(film, "moov")).filter(([name]) => name === "trak")).toHaveLength(1)
    const track = box(film, "moov", "trak", "tkhd")
    expect([track.readUInt32BE(track.length - 8) / 65536, track.readUInt32BE(track.length - 4) / 65536]).toEqual([1920, 1152])
  })

  it("has a whole picture where the throw begins, 0.4 s in, for the page to start there", () => {
    const header = box(film, "moov", "trak", "mdia", "mdhd")
    const pictures = box(film, "moov", "trak", "mdia", "minf", "stbl", "stsz").readUInt32BE(8)
    const perSecond = pictures / (header.readUInt32BE(16) / header.readUInt32BE(12))
    const whole = box(film, "moov", "trak", "mdia", "minf", "stbl", "stss")
    const numbers = Array.from({ length: whole.readUInt32BE(4) }, (_, i) => whole.readUInt32BE(8 + 4 * i) - 1)
    expect(numbers).toContain(0.4 * perSecond)
  })

  it("starts on the empty table and ends on the dice at rest, and is light enough for a page that nobody asked for", () => {
    expect(webpSize(read("table.webp"))).toEqual([1920, 1152])
    expect(webpSize(read("dice.webp"))[0]).toBe(3600)
    expect(film.length).toBeLessThan(900_000)
    expect(read("dice.webp").length).toBeLessThan(150_000)
    expect(read("table.webp").length).toBeLessThan(20_000)
  })
})
