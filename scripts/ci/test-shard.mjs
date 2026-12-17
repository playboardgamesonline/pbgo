#!/usr/bin/env node
// Splits the tests of the workspace between the runners of CI: every package that has a `test` script goes to exactly one of
// `<count>` shards, so that the shards together run what `pnpm test` runs, each package whole, with its own config.
// The shards are balanced on the seconds each package's tests took (test-weights.json, measured with `pnpm test`); a package
// that is not in it (a new game) counts as the median. A weight that is out of date only makes one shard longer, never skips
// a test. Prints the `--filter` arguments of the shard for pnpm, and the shard's packages on stderr for the log.
// With `--since <base ref>` (a pull request), only the packages that the change can reach (scripts/ci/affected.mjs) are
// split; a shard may then be empty, and prints nothing: CI must not run `pnpm test` with no filter, which runs everything.
// Usage: pnpm $(node scripts/ci/test-shard.mjs <index> <count> [--since <ref>]) test   (index from 1). Keep pnpm's
// topological order, as `pnpm test` does: packages/games depends on every game and its tests run scripts with a time limit,
// so it must not run alongside the heavy tests of the games.
import { readFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { ROOT, affectedPackages, workspacePackages } from "./affected.mjs"

const args = process.argv.slice(2)
const sinceAt = args.indexOf("--since")
const since = sinceAt >= 0 ? args.splice(sinceAt, 2)[1] : undefined
const [index, count] = args.map(Number)
if (!Number.isInteger(count) || count < 1 || !Number.isInteger(index) || index < 1 || index > count || (sinceAt >= 0 && !since)) {
  console.error("Usage: node scripts/ci/test-shard.mjs <index> <count> [--since <ref>]   (1 ≤ index ≤ count)")
  process.exit(2)
}

const hasTests = (dir) => Boolean(JSON.parse(readFileSync(join(ROOT, dir, "package.json"), "utf8")).scripts?.test)
/** The packages to split, each with a `test` script, as its folder from the root (the root itself, which runs them all, left out). */
const scope = since ? affectedPackages(since) : null
const packages = (scope ?? workspacePackages()).filter(hasTests).sort()

const weights = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), "test-weights.json"), "utf8"))
const known = Object.values(weights).sort((a, b) => a - b)
const median = known[Math.floor(known.length / 2)] ?? 1
const weightOf = (dir) => weights[dir] ?? median

// The heaviest first, each to the lightest shard so far; ties broken by name, so that every runner computes the same split.
const shards = Array.from({ length: count }, () => ({ total: 0, dirs: [] }))
for (const dir of [...packages].sort((a, b) => weightOf(b) - weightOf(a) || (a < b ? -1 : 1))) {
  const lightest = shards.reduce((best, shard) => (shard.total < best.total ? shard : best))
  lightest.total += weightOf(dir)
  lightest.dirs.push(dir)
}

const shard = shards[index - 1]
console.error(`Shard ${index}/${count}: ${shard.dirs.length} of ${packages.length} packages with tests, ~${shard.total}s of tests`)
for (const dir of [...shard.dirs].sort()) console.error(`  ${dir}`)
process.stdout.write(shard.dirs.map((dir) => `--filter=./${dir}`).join(" ") + "\n")
