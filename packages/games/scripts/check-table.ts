// `pnpm check:table <file> [--name "<Game Name>"] [--rules <rules.md>]`: is a table study (`.claude/skills/game-table-study`) what the next steps of `/add-game` read? Its shape is
// `packages/games/src/table-study.ts`. With `--rules`, every component of the rules spec must be an element of the table. Run by Node, which strips the types, hence the `.ts` extensions.
// Exit 0: sound; 1: the page says otherwise, or is not there; 2: a wrong command line.
import { existsSync, readFileSync } from "node:fs"
import { parseArgs } from "node:util"
import { readRulesSpec } from "../src/rules-spec.ts"
import { describeStudy, readTableStudy } from "../src/table-study.ts"

const USAGE = `Usage: pnpm check:table <file> [--name "<Game Name>"] [--rules <rules.md>]`

function run(): number {
  let file: string | undefined
  let options: { name?: string; rules?: string }
  try {
    const parsed = parseArgs({ args: process.argv.slice(2).filter((arg) => arg !== "--"), allowPositionals: true, options: { name: { type: "string" }, rules: { type: "string" } } })
    if (parsed.positionals.length !== 1) throw new Error("Give one file")
    file = parsed.positionals[0]
    options = parsed.values
  } catch (error) {
    console.error(`${error instanceof Error ? error.message : String(error)}\n${USAGE}`)
    return 2
  }
  if (file === undefined || !existsSync(file)) {
    console.log(`fail  ${file}\n  - the file is not there: \`game-table-study\` writes it`)
    return 1
  }
  const components: string[] = []
  if (options.rules !== undefined) {
    const spec = existsSync(options.rules) ? readRulesSpec(readFileSync(options.rules, "utf8")).spec : null
    if (spec === null) {
      console.log(`fail  ${options.rules}\n  - no rules spec that passes \`pnpm check:rules\` is there`)
      return 1
    }
    components.push(...spec.components.filter((component) => component.kind !== "rulebook").map((component) => component.name))
  }
  const { study, problems } = readTableStudy(readFileSync(file, "utf8"), components)
  if (study !== null && options.name !== undefined && study.name !== options.name) problems.push(`the title says "${study.name}", the game is "${options.name}"`)
  if (study === null || problems.length > 0) {
    console.log(`fail  ${file}\n${problems.map((problem) => `  - ${problem}`).join("\n")}`)
    return 1
  }
  console.log(`ok    ${file}: ${describeStudy(study)}`)
  return 0
}

process.exitCode = run()
