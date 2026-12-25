import { describe, expect, it } from "vitest"
import type { Article } from "@pbgo/catalog/articles"
import { articleJsonLd, articleMetadata } from "./news-metadata"

const article: Article = {
  id: "a",
  slug: "open",
  title: { en: "Gather round the table,\nthe game has begun!", fr: "Tout le monde à table,\nla partie commence !" },
  excerpt: { en: "The site is open. ".repeat(20) },
  publishedAt: "2026-12-13T10:00:00Z",
  cover: { en: "https://cdn.sanity.io/images/p/production/cover-1x1.webp" },
  coverVideo: null,
  sections: [],
  games: [],
}

describe("the metadata of a news", () => {
  it("has its title on one line and a description cut between two words", () => {
    const { title, description } = articleMetadata(article, "en")
    expect(title).toBe("Gather round the table, the game has begun!")
    expect([...String(description)].length).toBeLessThanOrEqual(160)
    expect(String(description).endsWith("…")).toBe(true)
  })

  it("is a NewsArticle in the page's language, at its own address", () => {
    expect(articleJsonLd(article, "fr")).toMatchObject({
      "@type": "NewsArticle",
      headline: "Tout le monde à table, la partie commence !",
      inLanguage: "fr",
      datePublished: "2026-12-13T10:00:00Z",
      url: "https://playboardgamesonline.app/fr/news/open",
      image: ["https://cdn.sanity.io/images/p/production/cover-1x1.webp?w=1200&h=630&fit=crop&auto=format"],
    })
  })
})
