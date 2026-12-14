import "server-only"
import { revalidatePath, revalidateTag } from "next/cache"
import { createClient, type SanityClient } from "next-sanity"
import { type Block, blocksOf, markdownToBlocks, slugOf } from "../lib/article-body"
import { apiVersion } from "../sanity/env"
import { ApiError } from "./api"

/*
 * The gamemaster's News: the articles of the platform's Sanity project (`article`), written, published and taken down from the
 * gamemaster with the project's write token (`SANITY_API_WRITE_TOKEN_PLATFORM`). An article is saved as a draft (`drafts.<id>`), which
 * the hub never reads; Publish copies it to the published document with its date, and Unpublish deletes the published one and keeps the
 * draft. The hub reads the published articles through `@pbgo/catalog/server` (`getArticles`, tag `articles`), which a publish refreshes.
 */

const PROJECT_ID = "mhgqs6fe"
const DATASET = "production"
/** The tag of the hub's cached read of the articles (`ARTICLES_TAG` of `@pbgo/catalog/articles`, which core cannot import). */
const ARTICLES_TAG = "articles"
export const NEWS_TOKEN = "SANITY_API_WRITE_TOKEN_PLATFORM"
const MAX_COVER = 8 * 1024 * 1024

let client: SanityClient | null = null
function writer(): SanityClient {
  const token = process.env[NEWS_TOKEN]?.trim()
  if (!token) throw new ApiError("NEWS_NOT_CONFIGURED", 503)
  client ??= createClient({ projectId: PROJECT_ID, dataset: DATASET, apiVersion, token, useCdn: false, perspective: "raw" })
  return client
}

export const newsConfigured = () => !!process.env[NEWS_TOKEN]?.trim()

export type NewsItem = {
  /** The id without `drafts.` */
  id: string
  title: string
  slug: string
  excerpt: string
  body: Block[]
  cover: string | null
  author: string
  /** When the published version went out, null while it is a draft only */
  publishedAt: string | null
  /** The draft holds changes the published version does not have */
  changed: boolean
  updatedAt: string
}

type Raw = { _id: string; _updatedAt: string; title?: string; slug?: { current?: string }; excerpt?: string; body?: unknown; cover?: { asset?: { _ref?: string } }; coverUrl?: string; author?: string; publishedAt?: string }

const QUERY = `*[_type == "article"]{ _id, _updatedAt, title, slug, excerpt, body, cover, "coverUrl": cover.asset->url, author, publishedAt }`

const bare = (id: string) => id.replace(/^drafts\./, "")

/** Every article, drafts and published merged: the draft's text when there is one, the published date when there is one. */
export async function listNews(): Promise<NewsItem[]> {
  const rows = await writer().fetch<Raw[]>(QUERY, {}, { cache: "no-store" })
  const byId = new Map<string, { draft?: Raw; published?: Raw }>()
  for (const r of rows) {
    const id = bare(r._id)
    const entry = byId.get(id) ?? {}
    if (r._id.startsWith("drafts.")) entry.draft = r
    else entry.published = r
    byId.set(id, entry)
  }
  return [...byId]
    .map(([id, { draft, published }]) => {
      const doc = (draft ?? published)!
      return {
        id,
        title: doc.title ?? "",
        slug: doc.slug?.current ?? "",
        excerpt: doc.excerpt ?? "",
        body: blocksOf(doc.body),
        cover: doc.coverUrl ?? null,
        author: doc.author ?? "",
        publishedAt: published?.publishedAt ?? null,
        changed: !!draft && !!published,
        updatedAt: doc._updatedAt,
      }
    })
    .sort((a, b) => (b.publishedAt ?? b.updatedAt).localeCompare(a.publishedAt ?? a.updatedAt))
}

export async function getNews(id: string): Promise<NewsItem | null> {
  return (await listNews()).find((n) => n.id === id) ?? null
}

export type NewsInput = { title: string; slug?: string; excerpt: string; body: string; author: string }

function clean(input: unknown): NewsInput {
  const r = (input ?? {}) as Record<string, unknown>
  const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "")
  const title = text(r.title, 160)
  if (!title) throw new ApiError("NEWS_TITLE_REQUIRED")
  const slug = slugOf(text(r.slug, 80) || title)
  if (!slug) throw new ApiError("NEWS_TITLE_REQUIRED")
  return { title, slug, excerpt: text(r.excerpt, 280), body: typeof r.body === "string" ? r.body.slice(0, 50_000) : "", author: text(r.author, 80) }
}

/** Saves the draft of an article (a new one when `id` is null) and answers its id. */
export async function saveNews(id: string | null, input: unknown): Promise<{ id: string }> {
  const data = clean(input)
  const c = writer()
  const docId = id ? bare(id) : crypto.randomUUID()
  const taken = await c.fetch<string | null>(`*[_type == "article" && slug.current == $slug && !(_id in [$id, "drafts." + $id])][0]._id`, { slug: data.slug, id: docId })
  if (taken) throw new ApiError("NEWS_SLUG_TAKEN", 409)
  const fields = { title: data.title, slug: { _type: "slug", current: data.slug }, excerpt: data.excerpt, body: markdownToBlocks(data.body), author: data.author }
  // The draft starts from the published version, so that its cover and its date are kept
  const published = await c.getDocument(docId)
  const draft = await c.getDocument(`drafts.${docId}`)
  const base = draft ?? published ?? { _id: `drafts.${docId}`, _type: "article" }
  await c.createOrReplace({ ...base, ...fields, _id: `drafts.${docId}`, _type: "article" })
  return { id: docId }
}

/** Puts a picture as the article's cover, on its draft. */
export async function setNewsCover(id: string, file: File): Promise<{ ok: true }> {
  if (!file.type.startsWith("image/")) throw new ApiError("INVALID_FILE")
  if (file.size > MAX_COVER) throw new ApiError("FILE_TOO_LARGE")
  const c = writer()
  const docId = bare(id)
  const asset = await c.assets.upload("image", Buffer.from(await file.arrayBuffer()), { filename: file.name, contentType: file.type })
  const draft = (await c.getDocument(`drafts.${docId}`)) ?? (await c.getDocument(docId))
  if (!draft) throw new ApiError("NEWS_NOT_FOUND", 404)
  await c.createOrReplace({ ...draft, _id: `drafts.${docId}`, cover: { _type: "image", asset: { _type: "reference", _ref: asset._id } } })
  return { ok: true }
}

function refreshHub(slug?: string) {
  revalidateTag(ARTICLES_TAG, { expire: 0 })
  revalidatePath("/news")
  if (slug) revalidatePath(`/news/${slug}`)
}

/** Publishes the draft (its first publish dates it now) and deletes the draft. */
export async function publishNews(id: string): Promise<{ ok: true }> {
  const c = writer()
  const docId = bare(id)
  const draft = await c.getDocument(`drafts.${docId}`)
  const published = await c.getDocument(docId)
  const doc = draft ?? published
  if (!doc) throw new ApiError("NEWS_NOT_FOUND", 404)
  const { _id: _ignored, _rev: _rev, _createdAt: _created, _updatedAt: _updated, ...fields } = doc as Record<string, unknown>
  const publishedAt = (published?.publishedAt as string | undefined) ?? new Date().toISOString()
  await c.transaction().createOrReplace({ ...fields, _id: docId, _type: "article", publishedAt }).delete(`drafts.${docId}`).commit()
  refreshHub((fields.slug as { current?: string } | undefined)?.current)
  return { ok: true }
}

/** Takes an article off the hub: the published version goes, its text stays as a draft. */
export async function unpublishNews(id: string): Promise<{ ok: true }> {
  const c = writer()
  const docId = bare(id)
  const published = await c.getDocument(docId)
  if (!published) return { ok: true }
  const draft = await c.getDocument(`drafts.${docId}`)
  const { _rev: _rev, _createdAt: _created, _updatedAt: _updated, publishedAt: _published, ...fields } = (draft ?? published) as Record<string, unknown>
  await c.transaction().createOrReplace({ ...fields, _id: `drafts.${docId}`, _type: "article" }).delete(docId).commit()
  refreshHub((published.slug as { current?: string } | undefined)?.current)
  return { ok: true }
}

/** Deletes an article for good, draft and published version. */
export async function deleteNews(id: string): Promise<{ ok: true }> {
  const c = writer()
  const docId = bare(id)
  const published = await c.getDocument(docId)
  await c.transaction().delete(`drafts.${docId}`).delete(docId).commit()
  refreshHub((published?.slug as { current?: string } | undefined)?.current)
  return { ok: true }
}
