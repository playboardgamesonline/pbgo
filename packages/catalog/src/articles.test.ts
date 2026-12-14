import { describe, expect, it } from "vitest"
import { articleOf, blocksOf, blocksToMarkdown, markdownToBlocks, readingMinutes, slugOf } from "./articles"
import { PLATFORM_PROJECT_ID } from "./sanity"

describe("markdownToBlocks", () => {
  it("reads paragraphs, headings, lists and inline marks", () => {
    const blocks = markdownToBlocks("## Big news\n\nFirst line\nsame paragraph with **bold** and *soft* and [a link](https://example.com).\n\n- one\n- two\n\n1. first\n2. second")
    expect(blocks.map((b) => [b.style, b.listItem ?? null])).toEqual([
      ["h2", null],
      ["normal", null],
      ["normal", "bullet"],
      ["normal", "bullet"],
      ["normal", "number"],
      ["normal", "number"],
    ])
    const p = blocks[1]!
    expect(p.children.map((c) => [c.text, c.marks.length ? c.marks[0] : null])).toEqual([
      ["First line same paragraph with ", null],
      ["bold", "strong"],
      [" and ", null],
      ["soft", "em"],
      [" and ", null],
      ["a link", p.markDefs[0]!._key],
      [".", null],
    ])
    expect(p.markDefs[0]!.href).toBe("https://example.com")
  })

  it("keeps a link that is not http(s) as plain text", () => {
    const [b] = markdownToBlocks("[x](javascript:alert(1))")
    expect(b!.markDefs).toEqual([])
  })

  it("goes back to the same text", () => {
    const text = "## Title\n\nA **bold** move with a [link](https://pbgo.app).\n\n- a\n- b\n\n1. one\n2. two\n\n### Small\n\nEnd."
    expect(blocksToMarkdown(markdownToBlocks(text))).toBe(text)
  })
})

describe("articleOf", () => {
  const raw = { _id: "a1", slug: "hello", title: "Hello", excerpt: "Hi", publishedAt: "2026-12-14T08:00:00Z", body: markdownToBlocks("Words here."), cover: `https://cdn.sanity.io/images/${PLATFORM_PROJECT_ID}/production/x.png` }
  it("takes a published article", () => {
    expect(articleOf(raw)).toMatchObject({ id: "a1", slug: "hello", title: "Hello", cover: raw.cover })
  })
  it("leaves out one without a date or a slug, and a cover from elsewhere", () => {
    expect(articleOf({ ...raw, publishedAt: null })).toBeNull()
    expect(articleOf({ ...raw, slug: "Bad Slug" })).toBeNull()
    expect(articleOf({ ...raw, cover: "https://evil.example/x.png" })!.cover).toBeNull()
  })
  it("drops what the hub cannot draw", () => {
    expect(blocksOf([{ _type: "image" }, ...markdownToBlocks("ok")])).toHaveLength(1)
  })
})

it("slugOf and readingMinutes", () => {
  expect(slugOf("Été : le Grand Retour !")).toBe("ete-le-grand-retour")
  expect(readingMinutes(markdownToBlocks("word ".repeat(700)))).toBe(3)
})
