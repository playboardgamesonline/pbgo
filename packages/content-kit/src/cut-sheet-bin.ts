// `pnpm cut:sheet <plan.json> --out <folder> [--apply]`: cuts a sheet of the owner's into one file per slot (`cut-sheet.ts`). A dry run by default. The plan's `sheet` is read from the plan's folder.
import { readFileSync } from "node:fs"
import { dirname, resolve } from "node:path"
import { parseArgs } from "node:util"
import { cutSheet, type CutPlan } from "./cut-sheet.ts"

try {
  const { positionals, values } = parseArgs({ args: process.argv.slice(2).filter((arg) => arg !== "--"), allowPositionals: true, options: { out: { type: "string" }, apply: { type: "boolean", default: false } } })
  const [file] = positionals
  if (file === undefined || positionals.length > 1 || values.out === undefined) throw new Error("Usage: pnpm cut:sheet <plan.json> --out <folder> [--apply]")
  const plan = JSON.parse(readFileSync(file, "utf8")) as CutPlan
  const cuts = await cutSheet({ ...plan, sheet: resolve(dirname(file), plan.sheet) }, values.out, { write: values.apply })
  for (const cut of cuts) console.log(`${values.apply ? "cut  " : "would cut"} ${cut.slot}  ${cut.width} × ${cut.height}`)
  console.log(`${cuts.length} piece${cuts.length === 1 ? "" : "s"}${values.apply ? ` in ${values.out}` : ": nothing written, pass --apply"}`)
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error))
  process.exitCode = 1
}
