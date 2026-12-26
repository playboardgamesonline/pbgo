import { spawnSync } from "node:child_process"
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { homedir, tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import sharp from "sharp"
import { afterAll, describe, expect, it } from "vitest"
import { assetLines, assetReport, catalogLacks, laterLacks, openLacks, readDecisions, seedMissingOf, seedTotalOf, type AssetFile, type Decisions } from "./asset-list.ts"
import { assetsDir, CLOUD_ASSETS } from "./assets-dir.ts"
import type { StudyAsset } from "./table-study.ts"

const SKILLS = new URL("../../../.claude/skills/", import.meta.url)
const skill = (name: string) => readFileSync(new URL(`${name}/SKILL.md`, SKILLS), "utf8")
const PAGE = `${/```markdown table\n([\s\S]*?)\n```/.exec(skill("game-table-study"))?.[1] ?? ""}\n`

const asset = (slot: string, files: number, source: StudyAsset["source"] = "publisher"): StudyAsset => ({ slot, what: `what ${slot} is`, files, shape: "Card, 63 × 88 mm", pixels: "744 × 1039", source })
const named = (...names: string[]): AssetFile[] => names.map((name) => ({ name }))
const HOUSE = named("Logo.svg", "rules.pdf", "font-orchard.woff2")
const later = (said: string): Decisions[string] => ({ kind: "later", said, day: "2026-12-26" })

describe("what a game lacks", () => {
  it("asks for the logo, the rules in English and the font, which no list of components names", () => {
    expect(openLacks(assetReport({ assets: [], files: [] })).map((lack) => lack.slot)).toEqual(["logo", "rules", "font"])
    expect(openLacks(assetReport({ assets: [], files: HOUSE }))).toEqual([])
    expect(openLacks(assetReport({ assets: [], files: named("logo.svg", "rules-fr.pdf", "font-orchard.txt") })).map((lack) => lack.slot)).toEqual(["rules", "font"])
  })

  it("fills a slot with the file of its name, an exact name before a family and the family that says the most first, and asks for nothing the kit draws", () => {
    const assets = [asset("card-<key>", 2), asset("card-fox-<key>", 2), asset("card-back", 1), asset("line", 0, "kit")]
    const report = assetReport({ assets, files: [...HOUSE, ...named("Card_Back.PNG", "card fox 1.png", "card-hen.png", "card-back-notes.txt")] })
    expect(report.lacks.map((lack) => [lack.slot, lack.missing, lack.of])).toEqual([
      ["card-<key>", 1, 2],
      ["card-fox-<key>", 1, 2],
    ])
    expect([report.found, report.wanted]).toEqual([6, 8])
  })

  it("counts two files of one name once: the second is no other picture", () => {
    expect(assetReport({ assets: [asset("card-<key>", 2)], files: [...HOUSE, ...named("card-1.png", "card-1.jpg")] }).lacks[0]?.missing).toBe(1)
  })

  it("names each missing file once the seed knows the names, whatever their number, and a slot the study does not list", () => {
    const names = Array.from({ length: 24 }, (_, i) => `card-${i + 1}`)
    const report = assetReport({ assets: [asset("card-<key>", 60)], files: [...HOUSE, ...named(...Array.from({ length: 36 }, (_, i) => `card-${i + 25}.png`))], seedMissing: [...names, "table-sound"] })
    expect(report.lacks.map((lack) => [lack.slot, lack.missing])).toEqual([["card-<key>", 24], ["table-sound", 1]])
    const printed = assetLines(report).join("\n")
    for (const name of names) expect(printed).toMatch(new RegExp(`\\b${name}\\b`))
    expect(printed).toContain("Ask the owner for 25")
  })

  it("puts the slots the study does not list on one line, and says when the study and the Studio call one picture by two names", () => {
    const report = assetReport({ assets: [asset("fruit-<key>", 2)], files: HOUSE, seedMissing: ["card-1", "card-2"], seedTotal: 10 })
    expect(report.lacks.map((lack) => [lack.slot, lack.names])).toEqual([["fruit-<key>", []], ["others", ["card-1", "card-2"]]])
    expect(report.lacks[0]?.from).toContain("name it differently")
    expect(report.wanted).toBe(13)
  })

  it("keeps an answer of the owner for a family or for one file of it, and goes on asking for the rest", () => {
    const args = { assets: [asset("card-<key>", 2)], files: HOUSE, seedMissing: ["card-1", "card-2"] }
    const one = assetReport({ ...args, decisions: { "card-1": later("next week") } })
    expect(openLacks(one).flatMap((lack) => lack.names)).toEqual(["card-2"])
    expect(laterLacks(one).map((lack) => lack.slot)).toEqual(["card-1"])
    const all = assetReport({ ...args, decisions: { "card-<key>": { kind: "without", said: "no such card", day: "2026-12-26" } } })
    expect(openLacks(all)).toEqual([])
    expect(laterLacks(all)).toEqual([])
    expect(assetLines(all).join("\n")).toContain('"no such card" (2026-12-26)')
  })

  it("asks no more for a file that came after an answer", () => {
    expect(assetReport({ assets: [asset("card-back", 1)], files: [...HOUSE, ...named("card-back.png")], decisions: { "card-back": later("soon") } }).lacks).toEqual([])
  })

  it("names a picture that is too small for the table, and leaves one that is a little under alone", () => {
    const files = [...HOUSE, { name: "card-1.png", width: 150, height: 233 }, { name: "card-2.png", width: 700, height: 980 }, { name: "card-3.svg" }]
    expect(assetReport({ assets: [asset("card-<key>", 3)], files }).small).toEqual(["card-1.png: 150 × 233, the board needs 744 × 1039"])
  })

  it("asks for each picture the platform's entry lacks", () => {
    const report = catalogLacks("game-sample: published, 3 of 5 pictures\n  ✓ cover\n  ✓ logo\n  ✗ icon\n  ✓ background\n  ✗ boxFront\n", { "catalog-icon": later("soon") })
    expect(report.wanted).toBe(5)
    expect(openLacks(report).map((lack) => lack.slot)).toEqual(["catalog-boxfront"])
    expect(laterLacks(report).map((lack) => lack.slot)).toEqual(["catalog-icon"])
  })

  it("reads the names of a seed's dry run, and refuses a file of answers that is not one", () => {
    expect(seedMissingOf("Art (/a): 4 slots in total\n  missing: card-1, card-2\n")).toEqual(["card-1", "card-2"])
    expect(seedMissingOf("Art (/a): 4 slots in total\n")).toEqual([])
    expect(seedTotalOf("Art (/a): 4 slots in total, 2 file(s) matched\n")).toBe(4)
    expect(() => readDecisions("[]")).toThrow()
    expect(() => readDecisions('{ "logo": { "kind": "soon", "said": "x", "day": "y" } }')).toThrow("logo")
  })
})

describe("the folder of the games' files", () => {
  const own = join(homedir(), "Companies", "PBGO", "assets")
  it("is the owner's, the project's in a cloud session, and wherever PBGO_ASSETS_DIR says", () => {
    expect(assetsDir({}, () => true)).toBe(own)
    expect(assetsDir({}, (path) => path === CLOUD_ASSETS)).toBe(CLOUD_ASSETS)
    expect(assetsDir({}, () => false)).toBe(own)
    expect(assetsDir({ PBGO_ASSETS_DIR: "/a" }, () => true)).toBe("/a")
  })
})

describe("pnpm check:assets", () => {
  const dir = mkdtempSync(join(tmpdir(), "check-assets-"))
  afterAll(() => rmSync(dir, { recursive: true, force: true }))
  const run = (...args: string[]) => spawnSync(process.execPath, ["--disable-warning=ExperimentalWarning", fileURLToPath(new URL("../scripts/check-assets.ts", import.meta.url)), dir, ...args], { encoding: "utf8", timeout: 30_000 })

  it("lists what the study's example lacks, writes the owner's answers and holds going live until the file is there", async () => {
    writeFileSync(join(dir, "table.md"), PAGE)
    const first = run()
    expect(first.status, first.stderr).toBe(1)
    for (const slot of ["card-fruit-<key>", "card-crow", "card-back", "logo", "rules", "font"]) expect(first.stdout).toContain(slot)
    expect(first.stdout).not.toContain("basket-line")
    expect(run("--live").status).toBe(0)

    expect(run("--later", "card-crow").status, "an answer goes with the owner's words").toBe(2)
    expect(run("--later", "card-craw", "--said", "soon").status, "a typo is told").toBe(2)
    expect(existsSync(join(dir, "assets.json"))).toBe(false)
    expect(run("--later", "card-crow", "--said", "je la scanne demain").status).toBe(1)
    const last = run("--without", "card-fruit-<key>,card-back,logo,rules,font", "--said", "none")
    expect(last.status, last.stdout).toBe(0)
    expect(last.stdout).toContain('card-crow: "je la scanne demain"')
    expect(run("--live").status).toBe(1)

    await sharp({ create: { width: 100, height: 140, channels: 3, background: "#000" } }).png().toFile(join(dir, "card-crow.png"))
    expect(run("--live").status).toBe(0)
    expect(run().stdout).toContain("card-crow.png: 100 × 140, the board needs 744 × 1039")
  })
})

describe("the skills", () => {
  it("ask the owner for a missing file and never put a stand-in in its place", () => {
    for (const name of ["add-game", "game-table-study", "game-assets", "platform-assets", "engine-board", "game-go-live"]) {
      const text = skill(name)
      expect(text, name).toContain("pnpm check:assets")
      expect(text, name).not.toMatch(/shows a stand-in|plain placeholder|keeps a placeholder|may leave slots empty/)
    }
  })

  it("put a new board next to a live one before its gate", () => {
    for (const name of ["add-game", "engine-board"]) expect(skill(name), name).toContain("--beside <model>")
  })
})
