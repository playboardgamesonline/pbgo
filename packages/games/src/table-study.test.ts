import { spawnSync } from "node:child_process"
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { afterAll, describe, expect, it } from "vitest"
import { readRulesSpec } from "./rules-spec.ts"
import { ASSET_SOURCES, describeStudy, readTableStudy } from "./table-study.ts"

const REPO = new URL("../../../", import.meta.url)
const read = (path: string) => readFileSync(new URL(path, REPO), "utf8")
const SKILL = read(".claude/skills/game-table-study/SKILL.md")
const block = (text: string, info: string) => new RegExp(`\`\`\`markdown ${info}\\n([\\s\\S]*?)\\n\`\`\``).exec(text)?.[1] ?? ""
const PAGE = `${block(SKILL, "table")}\n`
const RULES = `${block(read(".claude/skills/game-rules-spec/SKILL.md"), "rules")}\n`

describe("the table study", () => {
  it("reads the example of the skill, whose elements are the components of the rules spec's own example", () => {
    const components = (readRulesSpec(RULES).spec?.components ?? []).filter((component) => component.kind !== "rulebook").map((component) => component.name)
    expect(components).toHaveLength(4)
    const { study, problems } = readTableStudy(PAGE, components)
    expect(problems).toEqual([])
    expect(study && describeStudy(study)).toBe("Orchard Run: 3 views of a real table, 3 zones, 4 elements, 38 files to find (1 with no source yet)")
  })

  it.each<[string, string, string, string]>([
    ["fewer than three views of a real table", "| video | https", "| digital | https", "2 photos or videos of a real table, 3 at least"],
    ["an element in a zone that is not there", "| Piles, Hand |", "| Piles, Market |", '"Market" is not a zone'],
    ["a file that comes from a digital version", "| 744 × 1039 | missing |", "| 744 × 1039 | digital |", 'the source "digital" is one of owner, publisher, rulebook, kit, missing'],
    ["a slot that is not a file name", "`card-crow`", "`Crow card`", 'the slot "Crow card" is written like a file name'],
    ["a file with no size", "| 1 | Card, 63 × 88 mm | 744 × 1039 | rulebook |", "| 1 | Card, 63 × 88 mm | large | rulebook |", "the pixels of"],
    ["a section left out", "## Gaps of the kit\n\nNone found.\n", "", "The sections are"],
    ["an address that is not https", "https://example.com/orchard-run", "http://example.com/orchard-run", "is not a public https address"],
  ])("refuses %s", (_what, from, to, says) => {
    expect(PAGE).toContain(from)
    const { study, problems } = readTableStudy(PAGE.replace(from, to))
    expect(study).toBeNull()
    expect(problems.join("\n")).toContain(says)
  })

  it("wants a row for each component of the rules spec", () => {
    expect(readTableStudy(PAGE, ["Wooden apple"]).problems).toEqual(['Elements: "Wooden apple" is a component of the rules spec and has no row'])
  })

  it("has a skill that names every source and that takes nothing from a digital version", () => {
    for (const source of ASSET_SOURCES) expect(SKILL, source).toContain(`| \`${source}\` |`)
    expect(SKILL).toContain("**Nothing is taken from it**")
    expect(read(".claude/skills/README.md")).toContain("- `game-table-study` — ")
  })
})

describe("pnpm check:table", () => {
  const dir = mkdtempSync(join(tmpdir(), "check-table-"))
  afterAll(() => rmSync(dir, { recursive: true, force: true }))
  const run = (...args: string[]) => spawnSync(process.execPath, ["--disable-warning=ExperimentalWarning", fileURLToPath(new URL("../scripts/check-table.ts", import.meta.url)), ...args], { encoding: "utf8", timeout: 30_000 })

  it("exits 0 for a study that holds the components, 1 for one that does not or is not there, 2 for a wrong command line", () => {
    const page = join(dir, "table.md")
    const rules = join(dir, "rules.md")
    writeFileSync(page, PAGE)
    writeFileSync(rules, RULES)
    const sound = run(page, "--name", "Orchard Run", "--rules", rules)
    expect(sound.stderr).toBe("")
    expect(sound.stdout).toContain("ok    ")
    expect(sound.status).toBe(0)
    expect(run(page, "--name", "Another Game").status).toBe(1)
    expect(run(join(dir, "none.md")).status).toBe(1)
    expect(run().status).toBe(2)
  })
})
