import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import sharp from "sharp"
import { afterAll, beforeAll, describe, expect, it } from "vitest"
import { cutSheet, piecesOf } from "./cut-sheet.ts"

let dir = ""
let sheet = ""
const cell = { x: 10, y: 10, width: 40, height: 60 }
const grid = { ...cell, stepX: 50, stepY: 70, columns: 2, slots: ["card-red", "card-blue", null, "card-green"] }

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), "cut-sheet-"))
  sheet = join(dir, "sheet.png")
  const tile = (background: string, left: number, top: number) => ({ input: { create: { width: 40, height: 60, channels: 3 as const, background } }, left, top })
  await sharp({ create: { width: 110, height: 150, channels: 3, background: "white" } })
    .composite([tile("#ff0000", 10, 10), tile("#0000ff", 60, 10), tile("#00ff00", 60, 80)])
    .png()
    .toFile(sheet)
})
afterAll(() => rmSync(dir, { recursive: true, force: true }))

const pixel = async (file: string, left: number, top: number) => [...(await sharp(file).extract({ left, top, width: 1, height: 1 }).ensureAlpha().raw().toBuffer())]

describe("cutSheet", () => {
  it("cuts a grid into one file per slot, leaves out the cells without one and keeps the sheet as it was", async () => {
    const before = readFileSync(sheet)
    const out = join(dir, "grid")
    const cuts = await cutSheet({ sheet, grid }, out, { write: true })
    expect(cuts.map((cut) => [cut.slot, cut.width, cut.height])).toEqual([["card-red", 40, 60], ["card-blue", 40, 60], ["card-green", 40, 60]])
    expect(await pixel(join(out, "card-red.png"), 0, 0)).toEqual([255, 0, 0, 255])
    expect(await pixel(join(out, "card-blue.png"), 39, 59)).toEqual([0, 0, 255, 255])
    expect(await pixel(join(out, "card-green.png"), 20, 30)).toEqual([0, 255, 0, 255])
    expect(readFileSync(sheet).equals(before)).toBe(true)
  })

  it("rounds the corners, and makes a piece smaller but never larger", async () => {
    const plan = { sheet, pieces: [{ ...cell, slot: "round" }], corner: 12 }
    const [small] = await cutSheet({ ...plan, maxWidth: 20 }, join(dir, "small"), { write: true })
    expect([small?.width, small?.height]).toEqual([20, 30])
    const [same] = await cutSheet({ ...plan, maxWidth: 400 }, join(dir, "same"), { write: true })
    expect([same?.width, same?.height]).toEqual([40, 60])
    expect((await pixel(join(dir, "same", "round.png"), 0, 0))[3]).toBe(0)
    expect(await pixel(join(dir, "same", "round.png"), 20, 30)).toEqual([255, 0, 0, 255])
  })

  it("writes nothing in a dry run, nothing over a file, nothing beside the sheet and nothing from outside it", async () => {
    const out = join(dir, "dry")
    expect(await cutSheet({ sheet, grid }, out, { write: false })).toHaveLength(3)
    expect(existsSync(out)).toBe(false)
    await expect(cutSheet({ sheet, grid }, join(dir, "grid"), { write: true })).rejects.toThrow("there already")
    await expect(cutSheet({ sheet, grid }, dir, { write: true })).rejects.toThrow("another folder")
    await expect(cutSheet({ sheet, pieces: [{ ...cell, x: 100, slot: "far" }] }, out, { write: true })).rejects.toThrow("out of the sheet")
    expect(existsSync(out)).toBe(false)
  })

  it("refuses a plan that is not one", () => {
    expect(() => piecesOf({ sheet })).toThrow("one of the two")
    expect(() => piecesOf({ sheet, pieces: [{ ...cell, slot: "../out" }] })).toThrow("not a slot")
    expect(() => piecesOf({ sheet, pieces: [{ ...cell, slot: "a" }, { ...cell, slot: "a" }] })).toThrow("cut twice")
    expect(() => piecesOf({ sheet, pieces: [{ ...cell, width: 1.5, slot: "a" }] })).toThrow("whole pixels")
  })
})
