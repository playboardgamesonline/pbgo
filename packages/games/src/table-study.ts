// The table study of a game (`.claude/skills/game-table-study`): `table.md`, next to the game's scout file and outside the repo, the page that says what the game looks like while it is
// played, what lies where, and which picture files its board will need. This file is the one definition of its shape: the skill writes the page, `pnpm check:table` judges it,
// `game-sanity-create` makes the slots from its assets, `game-assets` looks for the files, `engine-board` lays the board out from its zones. Pure and made of what Node strips as it
// is, like `rules-spec.ts`. What is said of the page is printable, since it comes from an agent that has read web pages.
import { printable } from "./scout.ts"

/** The tables of the page, one for each section that has one, with their columns. */
export const TABLE_COLUMNS = {
  "Looked at": ["Kind", "Address", "Shows"],
  Zones: ["Zone", "Whose", "Holds", "Most", "Place"],
  Elements: ["Element", "Count", "Zone", "Drawn with", "Seen by", "Pressed"],
  Assets: ["Slot", "For", "Files", "Shape", "Pixels", "Source"],
} as const

export const STUDY_SECTIONS = ["Looked at", "The table in play", "Zones", "Elements", "Assets", "Gaps of the kit", "Open points"] as const

/** What was looked at: a game in play (photo, video), the publisher's page, the rulebook, or a digital version. A digital version is looked at and nothing is taken from it. */
export const LOOKED_KINDS = ["photo", "video", "publisher", "rulebook", "digital"] as const
/** How many views of a real table a study rests on, at the least. */
export const MIN_VIEWS = 3

/**
 * Where the file of an asset may come from. `owner`: a file the owner hands over. `publisher`: a file the publisher gives out (its press kit, its page) or sent. `rulebook`: an image embedded in
 * the rulebook. `kit`: no file, a shape and a colour of the kit draw it. `missing`: no source yet. Another site's files, a digital version's above all, are not a source: there is no word for them.
 */
export const ASSET_SOURCES = ["owner", "publisher", "rulebook", "kit", "missing"] as const
export type AssetSource = (typeof ASSET_SOURCES)[number]

/** `what` is the component the files are for, `shape` and `pixels` what the board needs of them: what the owner is told when a file is asked for. */
export type StudyAsset = { slot: string; what: string; files: number; shape: string; pixels: string; source: AssetSource }
export type TableStudy = { name: string; views: number; zones: string[]; elements: string[]; assets: StudyAsset[] }

const MAX_PROBLEMS = 12
const MAX_LENGTH = 60_000

type Row = { cells: string[]; line: number }

const cellsOf = (line: string): string[] => line.trim().replace(/^\|/, "").replace(/\|$/, "").split(/(?<!\\)\|/).map((cell) => cell.replace(/\\\|/g, "|").trim())
const plain = (text: string): string => text.replace(/[`*]/g, "").trim()
const normal = (text: string): string => plain(text).toLowerCase()

const isHttps = (value: string): boolean => {
  try {
    const url = new URL(value)
    return url.protocol === "https:" && url.username === "" && url.hostname.includes(".")
  } catch {
    return false
  }
}

/**
 * The study read from its page, or what is wrong with it. `components` are the names of the components of the rules spec, when there is one: each must be an element of the table, so
 * that nothing in the box is forgotten (an element that never reaches the table says so in its zone, "off the table").
 */
export function readTableStudy(markdown: string, components: readonly string[] = []): { study: TableStudy | null; problems: string[] } {
  const problems: string[] = []
  const add = (sentence: string) => {
    if (problems.length < MAX_PROBLEMS) problems.push(printable(sentence, 240))
  }
  if (markdown.trim() === "") return { study: null, problems: ["The page is empty"] }
  if (markdown.length > MAX_LENGTH) return { study: null, problems: [`The page is ${markdown.length} characters long, ${MAX_LENGTH} at most`] }
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n")
  const name = /^# (.+): table study\s*$/.exec(lines.find((line) => line.trim() !== "") ?? "")?.[1] ?? null
  if (name === null) add("The page starts with its title: `# <Game name>: table study`")

  const found = lines.flatMap((line, at) => {
    const heading = /^## (.+?)\s*$/.exec(line)?.[1]
    return heading === undefined ? [] : [{ heading, at }]
  })
  if (found.map((each) => each.heading).join("|") !== STUDY_SECTIONS.join("|")) add(`The sections are ${STUDY_SECTIONS.join(", ")}, in this order and no others`)

  const bodyOf = (section: string): { lines: string[]; first: number } => {
    const index = found.findIndex((each) => each.heading === section)
    const start = found[index]
    if (!start) return { lines: [], first: 0 }
    return { lines: lines.slice(start.at + 1, found[index + 1]?.at ?? lines.length), first: start.at + 2 }
  }
  const rowsOf = (section: keyof typeof TABLE_COLUMNS): Row[] => {
    const body = bodyOf(section)
    const start = body.lines.findIndex((line) => line.trim().startsWith("|"))
    const columns = TABLE_COLUMNS[section]
    if (start < 0 || cellsOf(body.lines[start] ?? "").join("|") !== columns.join("|")) {
      add(`${section}: a table with the columns ${columns.join(" | ")}`)
      return []
    }
    const rows: Row[] = []
    for (let at = start + 2; at < body.lines.length && (body.lines[at] ?? "").trim().startsWith("|"); at += 1) {
      const cells = cellsOf(body.lines[at] ?? "")
      const line = body.first + at
      if (cells.length !== columns.length || cells.some((cell) => cell === "")) add(`Line ${line}: a row of ${section} has its ${columns.length} cells filled`)
      else rows.push({ cells, line })
    }
    if (rows.length === 0) add(`${section}: the table has no row`)
    return rows
  }

  for (const section of ["The table in play", "Gaps of the kit", "Open points"]) {
    if (bodyOf(section).lines.join("").trim() === "") add(`The section "${section}" has no content ("None found." when there is none)`)
  }

  let views = 0
  for (const { cells, line } of rowsOf("Looked at")) {
    const [kind = "", address = ""] = cells
    if (!(LOOKED_KINDS as readonly string[]).includes(kind)) add(`Line ${line}: "${kind}" is not one of ${LOOKED_KINDS.join(", ")}`)
    if (!isHttps(address)) add(`Line ${line}: "${address}" is not a public https address`)
    if (kind === "photo" || kind === "video") views += 1
  }
  if (views < MIN_VIEWS) add(`Looked at: ${views} photo${views === 1 ? "" : "s"} or videos of a real table, ${MIN_VIEWS} at least`)

  const zones = rowsOf("Zones").map(({ cells }) => plain(cells[0] ?? ""))
  const known = new Set([...zones.map(normal), "off the table"])
  const elements = rowsOf("Elements").map(({ cells, line }) => {
    for (const zone of (cells[2] ?? "").split(",")) if (!known.has(normal(zone))) add(`Line ${line}: "${zone.trim()}" is not a zone of the table of the zones, nor "off the table"`)
    return plain(cells[0] ?? "")
  })
  const named = new Set(elements.map(normal))
  for (const component of components) if (!named.has(normal(component))) add(`Elements: "${component}" is a component of the rules spec and has no row`)

  const slots = new Set<string>()
  const assets = rowsOf("Assets").flatMap(({ cells, line }): StudyAsset[] => {
    const [slotCell = "", what = "", files = "", shape = "", pixels = "", source = ""] = cells
    const slot = plain(slotCell)
    if (!/^[a-z0-9]+(?:-(?:[a-z0-9]+|<[a-z]+>))*$/.test(slot)) add(`Line ${line}: the slot "${slot}" is written like a file name, card-fox-<key>`)
    if (slots.has(slot)) add(`Line ${line}: the slot "${slot}" is there twice`)
    slots.add(slot)
    if (!(ASSET_SOURCES as readonly string[]).includes(source)) {
      add(`Line ${line}: the source "${source}" is one of ${ASSET_SOURCES.join(", ")}`)
      return []
    }
    // what the kit draws needs no file: anything else says how many and how large
    const drawn = source === "kit"
    if (drawn ? files !== "0" : !/^[1-9]\d*$/.test(files)) add(`Line ${line}: the files of "${slot}" are ${drawn ? "0, since the kit draws it" : "a number"}, not "${files}"`)
    if (!drawn && !/^\d+ × \d+$/.test(pixels)) add(`Line ${line}: the pixels of "${slot}" are the size its board needs, "744 × 1039", not "${pixels}"`)
    return [{ slot, what: plain(what), files: Number(files), shape: plain(shape), pixels, source: source as AssetSource }]
  })

  if (problems.length > 0 || name === null) return { study: null, problems }
  return { study: { name, views, zones, elements, assets }, problems: [] }
}

/** One line for a report: what the study holds, and how many files have no source yet. */
export function describeStudy(study: TableStudy): string {
  const files = study.assets.reduce((sum, asset) => sum + asset.files, 0)
  const missing = study.assets.filter((asset) => asset.source === "missing").reduce((sum, asset) => sum + asset.files, 0)
  return `${study.name}: ${study.views} views of a real table, ${study.zones.length} zones, ${study.elements.length} elements, ${files} files to find (${missing} with no source yet)`
}
