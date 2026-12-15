// The news of the platform: the `article` documents of its Sanity project (`platform/apps/studio/schemaTypes/article.ts`), which the
// gamemaster writes (News) and the hub shows (`/news`, `/news/<slug>`, and the latest on the signed-in home). Like `editorial.ts` it reads
// the public API through its CDN, with no token. The body is Portable Text with a small set of what it can hold (paragraphs, two levels
// of headings, lists, bold, italic and links), written in the gamemaster as plain text with a few marks (`markdownToBlocks`) and drawn by
// the hub from the same set (`ArticleBody`). Pure, but for the read.

import { type Block, blocksOf } from "@pbgo/core/lib/article-body"
import { PLATFORM_DATASET, PLATFORM_PROJECT_ID, SANITY_API_VERSION, SanityError, instantOf, isRecord, nameOf, pictureOf, textOf, type SanityReadOptions } from "./sanity"

export type Article = {
  id: string
  slug: string
  title: string
  excerpt: string
  body: Block[]
  cover: string | null
  publishedAt: string
  author: string
}

/** The published articles, the newest first. */
export const ARTICLES_QUERY = `*[_type == "article" && defined(slug.current) && defined(publishedAt)] | order(publishedAt desc)[0...50]{
  _id, "slug": slug.current, title, excerpt, body, "cover": cover.asset->url, publishedAt, author
}`

/** Tag of the cached read of the articles: the gamemaster's publish makes the next read ask Sanity again. */
export const ARTICLES_TAG = "articles"

export function articleOf(raw: unknown, projectId = PLATFORM_PROJECT_ID, dataset = PLATFORM_DATASET): Article | null {
  if (!isRecord(raw)) return null
  const slug = typeof raw.slug === "string" && /^[a-z0-9-]+$/.test(raw.slug) ? raw.slug : null
  const title = nameOf(raw.title)
  const publishedAt = instantOf(raw.publishedAt)
  if (!slug || !title || !publishedAt || typeof raw._id !== "string") return null
  return { id: raw._id, slug, title, excerpt: textOf(raw.excerpt), body: blocksOf(raw.body), cover: pictureOf(raw.cover, projectId, dataset), publishedAt, author: nameOf(raw.author) }
}

/** The published articles, from the public API. */
export async function readArticles(options: Pick<SanityReadOptions, "fetch" | "init" | "timeoutMs"> = {}): Promise<Article[]> {
  const doFetch = options.fetch ?? fetch
  const url = `https://${PLATFORM_PROJECT_ID}.apicdn.sanity.io/v${SANITY_API_VERSION}/data/query/${PLATFORM_DATASET}?perspective=published&query=${encodeURIComponent(ARTICLES_QUERY)}`
  const response = await doFetch(url, { ...options.init, signal: AbortSignal.timeout(options.timeoutMs ?? 8000) })
  if (!response.ok) throw new SanityError(`Sanity answered ${response.status}`, response.status)
  const body = (await response.json()) as { result?: unknown }
  return (Array.isArray(body.result) ? body.result : []).map((a) => articleOf(a)).filter((a): a is Article => a !== null)
}


export * from "@pbgo/core/lib/article-body"
