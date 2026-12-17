// The body of an article of the platform's news (`@pbgo/catalog/articles`): Portable Text with a small set of what it can hold (paragraphs,
// two levels of headings, lists, bold, italic and links), written in the gamemaster as plain text with a few marks (`markdownToBlocks`)
// and drawn by the hub from the same set. Pure: the gamemaster (core) and the hub (catalog, web) both take it.

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === "object" && value !== null && !Array.isArray(value)

/** A web link, or null: only http(s), an e-mail address (`mailto:`), or a page of the site (`/game/skyjo`, never `//…`). */
function linkOf(raw: unknown): string | null {
  if (typeof raw !== "string") return null
  if (/^\/(?!\/)[^\s]*$/.test(raw.trim())) return raw.trim()
  try {
    const { protocol } = new URL(raw.trim())
    return protocol === "https:" || protocol === "http:" || protocol === "mailto:" ? raw.trim() : null
  } catch {
    return null
  }
}

/** A run of text of a block: its text and its marks (`strong`, `em`, or the key of a link of the block). */
export type Span = { _type: "span"; _key: string; text: string; marks: string[] }
export type LinkMark = { _type: "link"; _key: string; href: string }
export type Block = {
  _type: "block"
  _key: string
  style: "normal" | "h2" | "h3"
  listItem?: "bullet" | "number"
  level?: number
  markDefs: LinkMark[]
  children: Span[]
}

/** The blocks of a body that the hub can draw: anything else in the list is left out. */
export function blocksOf(raw: unknown): Block[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((b): Block[] => {
    if (!isRecord(b) || b._type !== "block" || !Array.isArray(b.children)) return []
    const markDefs = (Array.isArray(b.markDefs) ? b.markDefs : []).flatMap((m): LinkMark[] => {
      const href = isRecord(m) && m._type === "link" ? linkOf(m.href) : null
      return href && typeof m._key === "string" ? [{ _type: "link", _key: m._key, href }] : []
    })
    const children = b.children.flatMap((c): Span[] =>
      isRecord(c) && c._type === "span" && typeof c.text === "string"
        ? [{ _type: "span", _key: String(c._key ?? ""), text: c.text, marks: (Array.isArray(c.marks) ? c.marks : []).filter((m): m is string => typeof m === "string") }]
        : [],
    )
    const style = b.style === "h2" || b.style === "h3" ? b.style : "normal"
    const listItem = b.listItem === "bullet" || b.listItem === "number" ? b.listItem : undefined
    return [{ _type: "block", _key: String(b._key ?? ""), style, ...(listItem ? { listItem, level: 1 } : {}), markDefs, children }]
  })
}

/** The text of a body, flat: for a summary when the article has no excerpt, and for the length of a read. */
export const plainText = (blocks: readonly Block[]): string => blocks.map((b) => b.children.map((c) => c.text).join("")).join("\n")

/** "3 min read": 220 words a minute, one at the least. */
export const readingMinutes = (blocks: readonly Block[]): number => Math.max(1, Math.round(plainText(blocks).split(/\s+/).filter(Boolean).length / 220))

// ---------------------------------------------------------------- writing

/**
 * A body written as plain text into blocks: a blank line between paragraphs, `## ` and `### ` for headings, `- ` (or `* `) and `1. ` for
 * the items of a list, `**bold**`, `*italic*` and `[words](https://…)` inside a line. A line right under a heading, with no blank line
 * between them, goes on with the heading on a line of its own (a title on two lines). Keys are made from the place of each piece, so that
 * the same text gives the same blocks.
 */
export function markdownToBlocks(text: string): Block[] {
  const blocks: Block[] = []
  let paragraph: string[] = []
  let title: { lines: string[]; style: "h2" | "h3" } | null = null
  const flush = () => {
    if (title) blocks.push(blockOf(title.lines.join("\n"), title.style, undefined, blocks.length))
    if (paragraph.length) blocks.push(blockOf(paragraph.join(" "), "normal", undefined, blocks.length))
    paragraph = []
    title = null
  }
  for (const raw of text.replace(/\r\n?/g, "\n").split("\n")) {
    const line = raw.trim()
    if (!line) {
      flush()
      continue
    }
    const heading = /^(#{2,3})\s+(.*)$/.exec(line)
    const bullet = /^[-*]\s+(.*)$/.exec(line)
    const numbered = /^\d+[.)]\s+(.*)$/.exec(line)
    if (heading) {
      flush()
      title = { lines: [heading[2]!], style: heading[1]!.length === 2 ? "h2" : "h3" }
    } else if (title && !bullet && !numbered) {
      title.lines.push(line)
    } else if (bullet) {
      flush()
      blocks.push(blockOf(bullet[1]!, "normal", "bullet", blocks.length))
    } else if (numbered) {
      flush()
      blocks.push(blockOf(numbered[1]!, "normal", "number", blocks.length))
    } else paragraph.push(line)
  }
  flush()
  return blocks
}

function blockOf(text: string, style: Block["style"], listItem: Block["listItem"], index: number): Block {
  const markDefs: LinkMark[] = []
  const children: Span[] = []
  // Links first, then bold and italic within each piece
  const pattern = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*/g
  let last = 0
  const push = (t: string, marks: string[]) => {
    if (t) children.push({ _type: "span", _key: `b${index}s${children.length}`, text: t, marks })
  }
  for (const m of text.matchAll(pattern)) {
    push(text.slice(last, m.index), [])
    if (m[1] !== undefined) {
      const href = linkOf(m[2])
      if (href) {
        const key = `b${index}l${markDefs.length}`
        markDefs.push({ _type: "link", _key: key, href })
        push(m[1], [key])
      } else push(m[0], [])
    } else if (m[3] !== undefined) push(m[3], ["strong"])
    else push(m[4]!, ["em"])
    last = m.index! + m[0].length
  }
  push(text.slice(last), [])
  if (children.length === 0) push(" ", [])
  return { _type: "block", _key: `b${index}`, style, ...(listItem ? { listItem, level: 1 } : {}), markDefs, children }
}

/** Blocks back into the text the gamemaster edits: what `markdownToBlocks` reads gives the same blocks again. */
export function blocksToMarkdown(blocks: readonly Block[]): string {
  const lines: string[] = []
  let number = 0
  blocks.forEach((b, i) => {
    const text = b.children
      .map((c) => {
        const link = b.markDefs.find((d) => c.marks.includes(d._key))
        if (link) return `[${c.text}](${link.href})`
        if (c.marks.includes("strong")) return `**${c.text}**`
        if (c.marks.includes("em")) return `*${c.text}*`
        return c.text
      })
      .join("")
    const previous = blocks[i - 1]
    number = b.listItem === "number" ? (previous?.listItem === "number" ? number + 1 : 1) : 0
    const line = b.style === "h2" ? `## ${text}` : b.style === "h3" ? `### ${text}` : b.listItem === "bullet" ? `- ${text}` : b.listItem === "number" ? `${number}. ${text}` : text
    // Items of one list follow one another; anything else stands apart
    if (i > 0 && !(b.listItem && previous?.listItem === b.listItem)) lines.push("")
    lines.push(line)
  })
  return lines.join("\n")
}

/** A slug from a title: lowercase letters, digits and dashes, accents dropped, 80 at most. */
export const slugOf = (title: string): string =>
  title
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "")
