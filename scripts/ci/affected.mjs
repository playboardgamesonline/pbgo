#!/usr/bin/env node
// Which packages of the workspace a pull request can change: the packages whose files it touches and every package that
// depends on them, as pnpm's `...[<base>]` filter reads it. A file that lies in no package (the root's config, the
// lockfile, scripts/, docs/, .github/, supabase/…) may change anything, so it makes the answer "every package".
// Used by CI on a pull request only: `main` always runs everything, which catches what a selection would have missed.
// Usage, from the root: node scripts/ci/affected.mjs <base ref>
//   prints the selected packages' folders, one per line, or `*` for every package; a summary goes to stderr.
import { execFileSync } from "node:child_process"
import { dirname, join, relative, sep } from "node:path"
import { fileURLToPath } from "node:url"

export const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..")

const run = (command, args) => execFileSync(command, args, { cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })

/** Every package of the workspace, as its folder from the root, the root itself left out. */
export function workspacePackages(filters = []) {
  const listed = JSON.parse(run("pnpm", [...filters, ...(filters.length ? [] : ["-r"]), "ls", "--depth", "-1", "--json"]))
  return listed.map((entry) => relative(ROOT, entry.path)).filter((dir) => dir !== "")
}

/**
 * The folders of the packages a change since `base` can reach, or `null` for every package: when a changed file lies
 * in no package, or git cannot tell what changed.
 */
export function affectedPackages(base) {
  let mergeBase
  let changed
  try {
    mergeBase = run("git", ["merge-base", base, "HEAD"]).trim()
    changed = run("git", ["diff", "--name-only", mergeBase, "HEAD"]).split("\n").filter(Boolean)
  } catch (error) {
    console.error(`Cannot tell what changed since ${base} (${error.message.split("\n")[0]}): every package`)
    return null
  }
  const packages = workspacePackages()
  const inPackage = (file) => packages.some((dir) => file === dir || file.startsWith(dir + "/") || file.startsWith(dir + sep))
  const outside = changed.filter((file) => !inPackage(file))
  if (outside.length) {
    console.error(`${outside.length} changed file(s) outside the packages, e.g. ${outside.slice(0, 3).join(", ")}: every package`)
    return null
  }
  const selected = changed.length ? workspacePackages([`--filter=...[${mergeBase}]`]) : []
  console.error(`${changed.length} changed file(s): ${selected.length} of ${packages.length} packages and their dependents`)
  return selected.sort()
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const base = process.argv[2]
  if (!base) {
    console.error("Usage: node scripts/ci/affected.mjs <base ref>")
    process.exit(2)
  }
  const selected = affectedPackages(base)
  process.stdout.write(selected === null ? "*\n" : selected.map((dir) => dir + "\n").join(""))
}
