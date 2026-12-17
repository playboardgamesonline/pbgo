import { describe, expect, it } from "vitest"
import { articleOf, blocksOf, blocksToMarkdown, gamesOfArticle, inLanguage, markdownToBlocks, readingMinutes, slugOf, textBlocks } from "./articles"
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
  const img = (name: string) => `https://cdn.sanity.io/images/${PLATFORM_PROJECT_ID}/production/${name}.png`
  const rows = (en: string, fr?: string) => [{ language: "en", value: en }, ...(fr ? [{ language: "fr", value: fr }] : [])]
  const skyjo = { slug: "skyjo", name: "Skyjo", names: [], cover: img("skyjo") }
  const raw = {
    _id: "a1",
    slug: "hello",
    title: rows("Hello", "Bonjour"),
    excerpt: rows("Hi"),
    publishedAt: "2026-12-14T08:00:00Z",
    cover: rows(img("cover"), img("cover-fr")),
    coverVideo: `https://cdn.sanity.io/files/${PLATFORM_PROJECT_ID}/production/clip.mp4`,
    sections: [
      { _key: "t", _type: "newsText", text: rows("Play [Skyjo](/game/skyjo) **now**.", "Joue à [Skyjo](/game/skyjo).") },
      { _key: "m", _type: "newsMedia", image: rows(img("shot")), caption: rows("A table"), frame: "phone" },
      { _key: "g", _type: "newsGames", games: [skyjo, null, skyjo] },
      { _key: "c", _type: "newsContact" },
      { _key: "x", _type: "block" },
    ],
    games: [skyjo, { slug: "odin", name: "Odin", cover: null }],
  }
  it("takes a published news with its sections, every language, and its games once each", () => {
    const article = articleOf(raw)!
    expect(article).toMatchObject({ id: "a1", slug: "hello", cover: { en: img("cover"), fr: img("cover-fr") }, coverVideo: raw.coverVideo })
    expect(inLanguage(article.cover, "ja")).toBe(img("cover"))
    expect(article.sections[1]).toMatchObject({ image: { en: img("shot") } })
    expect(inLanguage(article.title, "fr")).toBe("Bonjour")
    expect(inLanguage(article.title, "ja")).toBe("Hello")
    expect(article.sections.map((s) => s.kind)).toEqual(["text", "media", "games", "contact"])
    expect(article.sections[2]).toMatchObject({ games: [{ slug: "skyjo" }] })
    expect(gamesOfArticle(article).map((g) => g.slug)).toEqual(["skyjo", "odin"])
  })
  it("keeps the shape of a picture: a phone, a cut-out, else wide", () => {
    const shapeOf = (frame: unknown) => (articleOf({ ...raw, sections: [{ _key: "m", _type: "newsMedia", image: rows(img("shot")), frame }] })!.sections[0] as { frame: string }).frame
    expect([shapeOf("phone"), shapeOf("free"), shapeOf("wide"), shapeOf("other"), shapeOf(undefined)]).toEqual(["phone", "free", "wide", "wide", "wide"])
  })
  it("keeps the line break of a title", () => {
    const article = articleOf({ ...raw, title: [{ language: "en", value: "Play Board Games Online\n  Let the games begin!  " }] })!
    expect(article.title.en).toBe("Play Board Games Online\nLet the games begin!")
  })
  it("keeps the no-break spaces of French in a title and a summary", () => {
    const article = articleOf({ ...raw, excerpt: [{ language: "en", value: "Install nothing\u00a0: send a link" }], title: [{ language: "en", value: "It begins\u00a0!" }] })!
    expect(article.title.en).toBe("It begins\u00a0!")
    expect(article.excerpt.en).toBe("Install nothing\u00a0: send a link")
  })
  it("reads a link to a page of the site in a text", () => {
    const [block] = textBlocks((articleOf(raw)!.sections[0] as { text: Record<string, string> }).text, "en")
    expect(block!.markDefs[0]!.href).toBe("/game/skyjo")
  })
  it("leaves out one without a date, a slug, an English title or a cover of the project", () => {
    expect(articleOf({ ...raw, publishedAt: null })).toBeNull()
    expect(articleOf({ ...raw, slug: "Bad Slug" })).toBeNull()
    expect(articleOf({ ...raw, title: [{ language: "fr", value: "Bonjour" }] })).toBeNull()
    expect(articleOf({ ...raw, cover: rows("https://evil.example/x.png") })).toBeNull()
    expect(articleOf({ ...raw, cover: [{ language: "fr", value: img("cover-fr") }] })).toBeNull()
  })
  it("drops what the hub cannot draw", () => {
    expect(blocksOf([{ _type: "image" }, ...markdownToBlocks("ok")])).toHaveLength(1)
  })
})

it("slugOf and readingMinutes", () => {
  expect(slugOf("Été : le Grand Retour !")).toBe("ete-le-grand-retour")
  expect(readingMinutes(markdownToBlocks("word ".repeat(700)))).toBe(3)
})
