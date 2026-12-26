// What a game still lacks of the pictures and files its board shows, and what the owner said of each: `pnpm check:assets` prints it, `/add-game` asks the owner for it. A missing file is asked for, by its exact
// name, and never made: the owner hands it over, says that the game goes on without it for now (`later`: going live waits for it), or that the game has none (`without`). The answers are kept in `assets.json`,
// next to the table study, outside the repo. Pure and made of what Node strips as it is, like `table-study.ts`.
import type { StudyAsset } from "./table-study.ts"

export const DECISIONS_FILE = "assets.json"

export type Decision = { kind: "later" | "without"; said: string; day: string }
export type Decisions = Record<string, Decision>

/** A file of the folder, with its pixels when it is a picture made of them (an SVG has none, and neither has a PDF or a font). */
export type AssetFile = { name: string; width?: number; height?: number }

/** What is wanted: a slot, how many files it takes, and what the owner is told of it. `names` are the files that are missing when they are known one by one. */
export type Wanted = { slot: string; what: string; files: number; need: string; pixels: [number, number] | null; from: string; matches: (stem: string, name: string) => boolean }
export type Lack = { slot: string; what: string; need: string; from: string; missing: number; of: number; names: string[]; decision: Decision | null }
export type AssetReport = { wanted: number; found: number; lacks: Lack[]; small: string[] }

/** The files that no list of components names and that every live game has: they are asked for like the others. */
const HOUSE: readonly Omit<Wanted, "files" | "pixels">[] = [
  { slot: "logo", what: "the game's logo, at the top left of the table and in the shared pictures", need: "SVG, or PNG with a transparent background, 1024 px wide", from: "the publisher's press kit, or the owner", matches: (stem) => /^logo(-|$)/.test(stem) },
  { slot: "rules", what: "the rulebook in English, which the menu of the game opens", need: "PDF (rules.pdf)", from: "the publisher's page, or the owner", matches: (stem, name) => /^rules(-en)?$/.test(stem) && /\.pdf$/i.test(name) },
  { slot: "font", what: "the font of the box and the cards, for the names and the numbers on the table (`pdffonts rules.pdf` says its name)", need: "font-<name>.woff2, .woff, .ttf or .otf", from: "the owner, or the publisher", matches: (stem, name) => /^font-/.test(stem) && /\.(woff2?|ttf|otf)$/i.test(name) },
]

/** A name as the seed reads it: no extension, lower case, spaces and underscores as hyphens. */
export const stemOf = (file: string): string =>
  file
    .replace(/\.[^.]+$/, "")
    .toLowerCase()
    .replace(/[\s_]+/g, "-")

const PICTURE = /\.(png|jpe?g|webp|svg|avif)$/i
const isFamily = (slot: string): boolean => slot.includes("<")
/** `card-fox-<key>` as a pattern; a slot with no part to fill is its own name. */
const patternOf = (slot: string): RegExp => new RegExp(`^${slot.split(/<[a-z]+>/).join("[a-z0-9]+(?:-[a-z0-9]+)*")}$`)
const literal = (slot: string): number => slot.replace(/<[a-z]+>/g, "").length

const pixelsOf = (text: string): [number, number] | null => {
  const found = /^(\d+) × (\d+)$/.exec(text)
  return found ? [Number(found[1]), Number(found[2])] : null
}

/** Smaller than this share of the pixels its board needs, a picture is blurred on the table: a larger one is asked for. */
export const TOO_SMALL = 0.5

/**
 * What the folder has of what is wanted. `seedMissing` are the slots that the game's own seed says have no file, once it has one, and `seedTotal` how many it has in all: they give the exact names, and a slot that the study does not know is wanted all the same.
 */
export function assetReport(args: { assets: readonly StudyAsset[]; files: readonly AssetFile[]; seedMissing?: readonly string[]; seedTotal?: number | null; decisions?: Decisions }): AssetReport {
  const { assets, files, seedMissing = [], seedTotal = null, decisions = {} } = args
  const study: Wanted[] = assets
    .filter((asset) => asset.source !== "kit")
    .map((asset) => ({
      slot: asset.slot,
      what: asset.what,
      files: asset.files,
      need: `${asset.shape}, ${asset.pixels} px`,
      pixels: pixelsOf(asset.pixels),
      from: asset.source === "missing" ? "no source found: only the owner can say" : `the study says: ${asset.source}`,
      matches: (stem, name) => PICTURE.test(name) && patternOf(asset.slot).test(stem),
    }))
  const known = new Set(study.map((each) => each.slot))
  const house: Wanted[] = HOUSE.filter((each) => !known.has(each.slot)).map((each) => ({ ...each, files: 1, pixels: null }))
  // a file fills one slot: the exact name first, then the family that says the most (`card-fox-<key>` before `card-<key>`)
  const wanted = [...study, ...house]
  const order = [...wanted].sort((a, b) => Number(isFamily(a.slot)) - Number(isFamily(b.slot)) || literal(b.slot) - literal(a.slot))
  const filled = new Map<string, AssetFile[]>(wanted.map((each) => [each.slot, []]))
  for (const file of files) {
    const slot = order.find((each) => each.matches(stemOf(file.name), file.name))
    if (slot) filled.get(slot.slot)?.push(file)
  }

  const small: string[] = []
  const unnamed = new Set(seedMissing)
  const lacks: Lack[] = []
  for (const each of wanted) {
    const has = filled.get(each.slot) ?? []
    const own = [...unnamed].filter((name) => order.find((candidate) => (isFamily(candidate.slot) ? patternOf(candidate.slot).test(name) : candidate.slot === name))?.slot === each.slot)
    for (const name of own) unnamed.delete(name)
    if (each.pixels) {
      const [width, height] = each.pixels
      for (const file of has) if (file.width && file.height && Math.max(file.width / width, file.height / height) < TOO_SMALL) small.push(`${file.name}: ${file.width} × ${file.height}, the board needs ${width} × ${height}`)
    }
    // the seed counts the slots one by one, so its word is the exact one; the study's count stands while there is none
    const missing = Math.max(own.length, each.files - new Set(has.map((file) => stemOf(file.name))).size)
    if (missing <= 0) continue
    // the owner may have answered for a whole family, or for some of its files by name
    const whole = decisions[each.slot] ?? null
    // the seed ran and knows of no such gap: the study and the Studio call the same picture by two names, or the Studio lacks the slot
    const twoNames = seedTotal !== null && own.length === 0 && study.includes(each)
    const base = { slot: each.slot, what: each.what, need: each.need, from: twoNames ? "the game's Studio misses no slot of this name: the study and the Studio name it differently, or the Studio lacks the slot" : each.from, of: Math.max(each.files, missing) }
    if (whole || own.length === 0) {
      lacks.push({ ...base, missing, names: own.length > 0 ? own : isFamily(each.slot) ? [] : [each.slot], decision: whole })
      continue
    }
    const open = own.filter((name) => !decisions[name])
    if (open.length > 0 || missing > own.length) lacks.push({ ...base, missing: open.length + (missing - own.length), names: open, decision: null })
    for (const name of own) if (decisions[name]) lacks.push({ ...base, slot: name, missing: 1, of: 1, names: [name], decision: decisions[name] })
  }
  // the slots of the Studio that the study does not list are one line together, but for those the owner answered for
  const unlisted = { what: "slots of the game's Studio that the table study does not list", need: "a picture each", from: "the owner" }
  const open = [...unnamed].filter((name) => !decisions[name])
  if (open.length > 0) lacks.push({ ...unlisted, slot: open.length === 1 ? (open[0] ?? "") : "others", missing: open.length, of: open.length, names: open, decision: null })
  for (const name of unnamed) if (decisions[name]) lacks.push({ ...unlisted, slot: name, missing: 1, of: 1, names: [name], decision: decisions[name] })

  const total = lacks.reduce((sum, lack) => sum + lack.missing, 0)
  const count = seedTotal === null ? wanted.reduce((sum, each) => sum + each.files, 0) + unnamed.size : seedTotal + house.length
  return { wanted: Math.max(count, total), found: Math.max(count, total) - total, lacks, small }
}

/** The five pictures of the platform's entry, in the words the owner is asked with. */
const CATALOG_NEEDS: Record<string, [what: string, need: string]> = {
  cover: ["the picture of the game's card on the site", "4:3, 1200 × 900 px or more"],
  logo: ["the logo on the game's page", "SVG, or PNG with a transparent background"],
  icon: ["the small picture of the game in the lists", "square, SVG or PNG with a transparent background"],
  background: ["the picture behind the game's page", "the art of the box without its title, 1920 px wide or more"],
  boxFront: ["the front of the box", "the largest there is"],
}

/** What the platform's entry lacks, from what `pnpm catalog:pictures` prints (`✓ cover`, `✗ logo`). Their answers are kept as `catalog-<picture>`. */
export function catalogLacks(printed: string, decisions: Decisions = {}): AssetReport {
  const marks = [...printed.matchAll(/^\s*([✓✗]) (\w+)\s*$/gm)].map(([, mark, name]) => ({ name: name ?? "", has: mark === "✓" }))
  const lacks = marks
    .filter((mark) => !mark.has)
    .map(({ name }): Lack => {
      const [what, need] = CATALOG_NEEDS[name] ?? [name, "a picture"]
      const slot = `catalog-${name.toLowerCase()}`
      return { slot, what, need, from: "the publisher's page or press kit, or the owner", missing: 1, of: 1, names: [slot], decision: decisions[slot] ?? null }
    })
  return { wanted: marks.length, found: marks.length - lacks.length, lacks, small: [] }
}

/** The slots that a seed's dry run says have no file: its line `missing: a, b, c`. */
export function seedMissingOf(printed: string): string[] {
  const line = /^\s*missing: (.+)$/m.exec(printed)?.[1]
  return line ? line.split(",").map((name) => name.trim()).filter((name) => name !== "") : []
}

/** How many slots the seed has in all, as its dry run says. */
export function seedTotalOf(printed: string): number | null {
  const total = /^Art \(.*\): (\d+) slots in total/m.exec(printed)?.[1]
  return total ? Number(total) : null
}

/** `asked`: nobody has answered for it yet. `later`: the owner said to go on, and going live waits for it. */
export const openLacks = (report: AssetReport): Lack[] => report.lacks.filter((lack) => lack.decision === null)
export const laterLacks = (report: AssetReport): Lack[] => report.lacks.filter((lack) => lack.decision?.kind === "later")

const lackLines = (lack: Lack): string[] => [
  `  ${lack.slot}${lack.of > 1 ? ` (${lack.missing} of ${lack.of} missing)` : ""}: ${lack.what} · ${lack.need} · ${lack.from}`,
  ...(lack.names.length > 0 && !(lack.names.length === 1 && lack.names[0] === lack.slot) ? [`    ${lack.names.join(", ")}`] : []),
]

/** The report as it is printed: what is there, then what to ask the owner, whole, then what they answered. */
export function assetLines(report: AssetReport): string[] {
  const open = openLacks(report)
  const lines = [`Assets: ${report.found} of ${report.wanted} files are there`]
  if (open.length > 0) lines.push(`Ask the owner for ${open.reduce((sum, lack) => sum + lack.missing, 0)}: the file, "later" (the game goes on, going live waits for it) or "without" (the game has none). Nothing is drawn in its place:`, ...open.flatMap(lackLines))
  if (report.small.length > 0) lines.push(`Ask for a larger file of ${report.small.length}, blurred at the size of the table:`, ...report.small.map((line) => `  ${line}`))
  for (const kind of ["later", "without"] as const) {
    const said = report.lacks.filter((lack) => lack.decision?.kind === kind)
    if (said.length > 0) lines.push(kind === "later" ? "Still to come, the owner said to go on:" : "The owner said the game goes without:", ...said.map((lack) => `  ${lack.slot}${lack.missing > 1 ? ` (${lack.missing} files)` : ""}: "${lack.decision?.said}" (${lack.decision?.day})`))
  }
  return lines
}

/** The answers read from their file, or what is wrong with it. */
export function readDecisions(text: string): Decisions {
  const data: unknown = JSON.parse(text)
  if (typeof data !== "object" || data === null || Array.isArray(data)) throw new Error("it is not an object")
  const decisions: Decisions = {}
  for (const [slot, value] of Object.entries(data)) {
    const { kind, said, day } = (value ?? {}) as Record<string, unknown>
    if ((kind !== "later" && kind !== "without") || typeof said !== "string" || typeof day !== "string") throw new Error(`"${slot}" is not an answer (kind "later" or "without", said, day)`)
    decisions[slot] = { kind, said, day }
  }
  return decisions
}
