// `pnpm check:assets <folder> [--game <slug> | --catalog <slug> | --live]`: which pictures and files a game still lacks, by name, and what the owner said of each. It is the list `/add-game` asks the owner for: a file
// that is missing is asked for, never made (`packages/games/src/asset-list.ts`). The folder is the game's own, outside the repo (`table.md`, the art, `assets.json` for the answers). Run by Node, which strips the types.
//   --game <slug>      also runs the dry run of the game's seed on the folder, which says the exact slots that have no file (it writes and uploads nothing)
//   --catalog <slug>   the five pictures of the game's published entry on the platform instead of the art of its board
//   --live             fails while a file the owner said would come later is still not there; asks for nothing new
//   --later <slots> | --without <slots>, with --said "<the owner's words>"   writes the owner's answer (slots separated by commas), then judges
// Exit 0: every file is there or answered for; 1: something is to be asked for; 2: a wrong command line.
import { spawnSync } from "node:child_process"
import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs"
import { join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { parseArgs } from "node:util"
import sharp from "sharp"
import { assetLines, assetReport, catalogLacks, DECISIONS_FILE, laterLacks, openLacks, readDecisions, seedMissingOf, seedTotalOf, type AssetFile, type Decisions } from "../src/asset-list.ts"
import { SLUG_PATTERN } from "../src/slug.ts"
import { readTableStudy, type StudyAsset } from "../src/table-study.ts"

const USAGE = `Usage: pnpm check:assets <folder> [--game <slug> | --catalog <slug> | --live] [--later <slot,…> | --without <slot,…>] [--said "<the owner's words>"]`
const REPO = process.env.PBGO_REPO_DIR ?? fileURLToPath(new URL("../../..", import.meta.url))
const RASTER = /\.(png|jpe?g|webp|avif)$/i

/** A command of the repo, its output without pnpm's echo of what it runs. */
function pnpm(args: string[]): { ok: boolean; text: string } {
  const run = spawnSync("pnpm", args, { cwd: REPO, encoding: "utf8", timeout: 180_000 })
  const text = `${run.stdout ?? ""}\n${run.stderr ?? ""}`
    .split("\n")
    .filter((line) => !/^[$>] /.test(line))
    .join("\n")
  return { ok: run.status === 0, text }
}

/** The files at the top level of the folder, which is what the seed reads, with the pixels of the pictures. */
async function filesOf(folder: string): Promise<AssetFile[]> {
  const names = readdirSync(folder, { withFileTypes: true }).filter((entry) => entry.isFile() && !entry.name.startsWith(".")).map((entry) => entry.name)
  return Promise.all(
    names.map(async (name) => {
      if (!RASTER.test(name)) return { name }
      const { width, height } = await sharp(join(folder, name)).metadata().catch(() => ({ width: undefined, height: undefined }))
      return width && height ? { name, width, height } : { name }
    }),
  )
}

async function run(): Promise<number> {
  let folder: string
  let options: { game?: string; catalog?: string; live?: boolean; later?: string; without?: string; said?: string }
  try {
    const parsed = parseArgs({
      args: process.argv.slice(2).filter((arg) => arg !== "--"),
      allowPositionals: true,
      options: { game: { type: "string" }, catalog: { type: "string" }, live: { type: "boolean" }, later: { type: "string" }, without: { type: "string" }, said: { type: "string" } },
    })
    if (parsed.positionals.length !== 1) throw new Error("Give the folder of the game")
    folder = resolve(parsed.positionals[0] ?? "")
    options = parsed.values
    if ([options.game, options.catalog, options.live].filter(Boolean).length > 1) throw new Error("--game, --catalog and --live exclude each other")
    for (const slug of [options.game, options.catalog]) if (slug !== undefined && !SLUG_PATTERN.test(slug)) throw new Error(`"${slug}" is not a slug`)
    if (options.later !== undefined && options.without !== undefined) throw new Error("--later and --without exclude each other")
    const answers = options.later !== undefined || options.without !== undefined
    if (answers !== (options.said !== undefined)) throw new Error('An answer of the owner goes with their words: --later <slot,…> --said "<what they said>"')
    if (options.said !== undefined && options.said.trim() === "") throw new Error("--said holds the owner's words")
  } catch (error) {
    console.error(`${error instanceof Error ? error.message : String(error)}\n${USAGE}`)
    return 2
  }
  if (!existsSync(folder)) {
    console.log(`fail  ${folder}\n  - the folder is not there`)
    return 1
  }

  const decisionsFile = join(folder, DECISIONS_FILE)
  let decisions: Decisions = {}
  if (existsSync(decisionsFile)) {
    try {
      decisions = readDecisions(readFileSync(decisionsFile, "utf8"))
    } catch (error) {
      console.log(`fail  ${decisionsFile}\n  - ${error instanceof Error ? error.message : "it cannot be read"}`)
      return 1
    }
  }

  let assets: StudyAsset[] = []
  const study = join(folder, "table.md")
  const hasStudy = existsSync(study)
  if (hasStudy && options.catalog === undefined) {
    const read = readTableStudy(readFileSync(study, "utf8"))
    if (read.study === null) {
      console.log(`fail  ${study}\n${read.problems.map((problem) => `  - ${problem}`).join("\n")}\n  (pnpm check:table judges it)`)
      return 1
    }
    assets = read.study.assets
  }
  let seedMissing: string[] = []
  let seedTotal: number | null = null
  let catalog = ""
  if (options.game !== undefined) {
    const seed = pnpm(["-C", `games/${options.game}`, "content:seed", "--dry-run", "--art-dir", folder])
    if (!seed.ok) {
      console.log(`fail  the seed of ${options.game} does not run\n${seed.text.split("\n").filter((line) => line.trim() !== "").slice(-8).join("\n")}`)
      return 1
    }
    seedMissing = seedMissingOf(seed.text)
    seedTotal = seedTotalOf(seed.text)
    // what the seed says of the files that are there: the names that match no slot and the proportions that are off
    for (const line of seed.text.split("\n")) if (/^Art \(|^\s+(warning|files that match no slot)/.test(line)) console.log(line.trim())
  } else if (options.catalog !== undefined) {
    const read = pnpm(["catalog:pictures", options.catalog])
    if (!read.ok) {
      console.log(read.text.trim())
      return 1
    }
    catalog = read.text
  }
  const files = await filesOf(folder)
  const judge = () => (options.catalog === undefined ? assetReport({ assets, files, seedMissing, seedTotal, decisions }) : catalogLacks(catalog, decisions))

  const kind = options.later !== undefined ? "later" : "without"
  const answered = (options.later ?? options.without ?? "").split(",").map((slot) => slot.trim()).filter((slot) => slot !== "")
  if (answered.length > 0) {
    // an answer is for something that is asked: a slot with a typo would leave the question open without a word
    const asked = new Set(judge().lacks.flatMap((lack) => [...(lack.slot === "others" ? [] : [lack.slot]), ...lack.names]))
    const unknown = answered.filter((slot) => !asked.has(slot))
    if (unknown.length > 0) {
      console.error(`Nothing is missing under ${unknown.join(", ")}: the answer was not written. What is missing: ${[...asked].join(", ") || "nothing"}`)
      return 2
    }
    const day = new Date().toISOString().slice(0, 10)
    for (const slot of answered) decisions[slot] = { kind, said: options.said?.trim() ?? "", day }
    writeFileSync(decisionsFile, `${JSON.stringify(decisions, null, 2)}\n`)
  }

  const report = judge()
  if (options.live) {
    const later = laterLacks(report)
    console.log(later.length === 0 ? "Assets: nothing the owner was to send later is missing" : `Not ready to go live, these files were to come later and are not there: ${later.map((lack) => `${lack.slot}${lack.missing > 1 ? ` (${lack.missing} files)` : ""}`).join(", ")}`)
    return later.length === 0 ? 0 : 1
  }
  console.log(assetLines(report).join("\n"))
  if (!hasStudy && options.catalog === undefined) console.log("There is no table study (table.md) in the folder: only the files every game has and the slots of the seed are judged")
  return openLacks(report).length === 0 ? 0 : 1
}

process.exitCode = await run()
