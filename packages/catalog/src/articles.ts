// The news of the platform: the `article` documents of its Sanity project (`platform/apps/studio/schemaTypes/article.ts`), written in its Studio and shown by the hub
// (`/news`, `/news/<slug>`, the latest three on About, the latest on the signed-in home), in every language of the platform. Like `changelog.ts` it reads the public API
// through its CDN, with no token, every language in one read: the page picks its own (`inLanguage`). A news is a cover (a picture, and a clip over it when there is one),
// its sections in order (a text, a picture or a clip with its caption, a row of games, a contact form) and the games it speaks of. What a document says is cleaned before the hub uses it,
// and a news that cannot be used (no slug, no day, no English title, no cover) is left out: the news never break a page. Pure, but for the read.

import { type Block, markdownToBlocks } from "@pbgo/core/lib/article-body"
import { PLATFORM_DATASET, PLATFORM_PROJECT_ID, SANITY_API_VERSION, SanityError, instantOf, isRecord, nameOf, pictureOf, printable, textOf, type SanityReadOptions } from "./sanity"

/** A text in each language it is written in, by the id of the language; English is always there where the text is. */
export type Texts = Readonly<Record<string, string>>

/** A game a news speaks of, with what its button shows: its name (in each language the Studio has it in) and its cover. */
export type NewsGame = { slug: string; name: string; names: Texts; cover: string | null }

export type NewsSection =
  | { kind: "text"; key: string; text: Texts }
  | { kind: "media"; key: string; image: Texts; video: string | null; caption: Texts; frame: "wide" | "phone" | "free" }
  | { kind: "games"; key: string; games: NewsGame[] }
  | { kind: "contact"; key: string }

export type Article = {
  id: string
  slug: string
  title: Texts
  excerpt: Texts
  publishedAt: string
  cover: Texts
  coverVideo: string | null
  sections: NewsSection[]
  games: NewsGame[]
}

const GAME = `{ "slug": slug.current, name, "names": names[]{ language, value }, "cover": coalesce(cover[language == "en"][0].value.asset->url, cover.asset->url) }`

/** The published news, the newest first, with every row of their translated fields and the games they point to. */
export const ARTICLES_QUERY = `*[_type == "article" && defined(slug.current) && defined(publishedAt)] | order(publishedAt desc)[0...50]{
  _id, "slug": slug.current, publishedAt,
  "title": title[]{ language, value }, "excerpt": excerpt[]{ language, value },
  "cover": cover[]{ language, "value": value.asset->url }, "coverVideo": coverVideo.asset->url,
  "sections": sections[]{ _key, _type, "text": text[]{ language, value }, "image": image[]{ language, "value": value.asset->url }, "video": video.asset->url, "caption": caption[]{ language, value }, frame, "games": games[]->${GAME} },
  "games": games[]->${GAME}
}`

/** Tag of the cached read of the news. */
export const ARTICLES_TAG = "articles"

/** The rows of a translated field as texts by language, each cleaned by `clean`; an empty row and a second row of one language left out. */
function textsOf(raw: unknown, clean: (value: unknown) => string): Record<string, string> {
  const texts: Record<string, string> = {}
  if (!Array.isArray(raw)) return texts
  for (const row of raw) {
    if (!isRecord(row) || typeof row.language !== "string" || row.language in texts) continue
    const value = clean(row.value)
    if (value) texts[row.language] = value
  }
  return texts
}

/** A text in a language: its own, else English (a language the Studio left empty reads English), else nothing. */
export const inLanguage = (texts: Texts, language: string): string => texts[language] ?? texts.en ?? ""

/** A line of text, its white space made one space, but for the no-break spaces of French (before « : ; ! ? », after « « »), which keep a sign off the start of a line. */
const oneLine = (text: string): string => text.replace(/[^\S\u00a0\u202f]+/g, " ").trim()

/** A title as written, its lines kept (a title may break in two on purpose), each line cleaned like a name. */
const titleOf = (raw: unknown): string =>
  typeof raw === "string"
    ? raw
        .split("\n")
        .map((line) => oneLine(printable(line)))
        .filter(Boolean)
        .join("\n")
    : ""

/** A clip's file, only in the file CDN of the project and in a format a page plays. */
const clipOf = (raw: unknown, projectId: string, dataset: string): string | null =>
  typeof raw === "string" && raw.startsWith(`https://cdn.sanity.io/files/${projectId}/${dataset}/`) && /\.(?:mp4|webm)$/i.test(raw) ? raw : null

function gameOf(raw: unknown, projectId: string, dataset: string): NewsGame | null {
  if (!isRecord(raw) || typeof raw.slug !== "string" || !/^[a-z0-9-]+$/.test(raw.slug)) return null
  const name = nameOf(raw.name)
  return name ? { slug: raw.slug, name, names: textsOf(raw.names, nameOf), cover: pictureOf(raw.cover, projectId, dataset) } : null
}

/** The games of a list, once each, in order: a reference to a game that is not published is a `null`, which is dropped. */
const gamesOf = (raw: unknown, projectId: string, dataset: string): NewsGame[] => {
  const games = (Array.isArray(raw) ? raw : []).map((g) => gameOf(g, projectId, dataset)).filter((g): g is NewsGame => g !== null)
  return games.filter((g, i) => games.findIndex((o) => o.slug === g.slug) === i)
}

function sectionOf(raw: unknown, index: number, projectId: string, dataset: string): NewsSection | null {
  if (!isRecord(raw)) return null
  const key = typeof raw._key === "string" ? raw._key : `s${index}`
  if (raw._type === "newsText") {
    const text = textsOf(raw.text, textOf)
    return text.en ? { kind: "text", key, text } : null
  }
  if (raw._type === "newsMedia") {
    const image = textsOf(raw.image, (v) => pictureOf(v, projectId, dataset) ?? "")
    return image.en ? { kind: "media", key, image, video: clipOf(raw.video, projectId, dataset), caption: textsOf(raw.caption, nameOf), frame: raw.frame === "phone" || raw.frame === "free" ? raw.frame : "wide" } : null
  }
  if (raw._type === "newsGames") {
    const games = gamesOf(raw.games, projectId, dataset)
    return games.length ? { kind: "games", key, games } : null
  }
  if (raw._type === "newsContact") return { kind: "contact", key }
  return null
}

export function articleOf(raw: unknown, projectId = PLATFORM_PROJECT_ID, dataset = PLATFORM_DATASET): Article | null {
  if (!isRecord(raw) || typeof raw._id !== "string") return null
  const slug = typeof raw.slug === "string" && /^[a-z0-9-]+$/.test(raw.slug) ? raw.slug : null
  const title = textsOf(raw.title, titleOf)
  const publishedAt = instantOf(raw.publishedAt)
  const cover = textsOf(raw.cover, (v) => pictureOf(v, projectId, dataset) ?? "")
  if (!slug || !title.en || !publishedAt || !cover.en) return null
  const sections = (Array.isArray(raw.sections) ? raw.sections : []).map((s, i) => sectionOf(s, i, projectId, dataset)).filter((s): s is NewsSection => s !== null)
  return {
    id: raw._id,
    slug,
    title,
    excerpt: textsOf(raw.excerpt, (v) => oneLine(textOf(v))),
    publishedAt,
    cover,
    coverVideo: clipOf(raw.coverVideo, projectId, dataset),
    sections,
    games: gamesOf(raw.games, projectId, dataset),
  }
}

/** The published news, from the public API. */
export async function readArticles(options: Pick<SanityReadOptions, "fetch" | "init" | "timeoutMs"> = {}): Promise<Article[]> {
  const doFetch = options.fetch ?? fetch
  const url = `https://${PLATFORM_PROJECT_ID}.apicdn.sanity.io/v${SANITY_API_VERSION}/data/query/${PLATFORM_DATASET}?perspective=published&query=${encodeURIComponent(ARTICLES_QUERY)}`
  const response = await doFetch(url, { ...options.init, signal: AbortSignal.timeout(options.timeoutMs ?? 8000) })
  if (!response.ok) throw new SanityError(`Sanity answered ${response.status}`, response.status)
  const body = (await response.json()) as { result?: unknown }
  return (Array.isArray(body.result) ? body.result : []).map((a) => articleOf(a)).filter((a): a is Article => a !== null)
}

/** The text of a section in a language, as blocks (paragraphs, bold, italic, links): what the page draws. */
export const textBlocks = (text: Texts, language: string): Block[] => markdownToBlocks(inLanguage(text, language))

/** The text of a whole news in a language, flat: for its length of read. */
export const plainTextOf = (article: Article, language: string): string =>
  article.sections.flatMap((s) => (s.kind === "text" ? [inLanguage(s.text, language)] : [])).join("\n")

/** "3 min read": 220 words a minute, one at the least. */
export const readingMinutesOf = (article: Article, language: string): number => Math.max(1, Math.round(plainTextOf(article, language).split(/\s+/).filter(Boolean).length / 220))

/** The summary of a news in a language: its own, else the start of its text. */
export const summaryOfArticle = (article: Article, language: string): string => inLanguage(article.excerpt, language) || plainTextOf(article, language).replace(/\*\*|\[|\]\([^)]*\)/g, "").slice(0, 280)

/** Every game a news speaks of, once each: those of its rows of games, then those of its list. */
export const gamesOfArticle = (article: Article): NewsGame[] => {
  const all = [...article.sections.flatMap((s) => (s.kind === "games" ? s.games : [])), ...article.games]
  return all.filter((g, i) => all.findIndex((o) => o.slug === g.slug) === i)
}

export * from "@pbgo/core/lib/article-body"
