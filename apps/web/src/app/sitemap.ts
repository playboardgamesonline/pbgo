import type { MetadataRoute } from "next"
import { indexEntry } from "@pbgo/catalog/filter"
import { sitemapItems } from "@pbgo/catalog/seo"
import { shelvesWithPages } from "@pbgo/catalog/shelves"
import { getArticles, getCatalog } from "@pbgo/catalog/server"
import { CHANGELOG } from "@/lib/i18n/changelog"
import { localizedPath, PREFIXED_LOCALES, SITE_LOCALES, type SiteLocale } from "@/lib/i18n/locales"
import { SITE_URL } from "@/site"

// The platform's Sanity project, which the catalog reads once every ten minutes (`getCatalog`), holds the games to come and the hub's values for every game:
// the sitemap is rebuilt as often, not once per build, so a game that gets its description is listed within minutes of the edit
export const revalidate = 600

/**
 * The hub, its list of games, then the hub page (`/game/<slug>`) of every game of the catalog that search engines may index: a live game
 * with the registry's flag, a game to come once its game in the Studio has a description (`isIndexable`). A game has no home of its own
 * (`/<slug>` shows its hub page, whose canonical is `/game/<slug>`), so its address is not listed. Then the news (`/news`) and each
 * published article (`/news/<slug>`). Then the pages written in every language, About and the changelog: each language's address, with the others as its alternates; and the other languages of the front
 * page, the list of games and the pages of the shelves, whose English address `sitemapItems` already lists.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [{ entries }, articles] = await Promise.all([getCatalog(), getArticles()])
  return [
    ...sitemapItems(SITE_URL, entries),
    ...(articles.length ? [{ url: `${SITE_URL}/news`, lastModified: articles[0]!.publishedAt, changeFrequency: "weekly" as const, priority: 0.6 }] : []),
    ...articles.map((a) => ({ url: `${SITE_URL}/news/${a.slug}`, lastModified: a.publishedAt, changeFrequency: "monthly" as const, priority: 0.5 })),
    ...localizedItems("/about", { changeFrequency: "monthly", priority: 0.5 }),
    ...localizedItems("/changelog", { changeFrequency: "weekly", priority: 0.5, lastModified: CHANGELOG[0]?.date }),
    ...localizedItems("/", { changeFrequency: "weekly", priority: 0.9 }, PREFIXED_LOCALES),
    ...localizedItems("/games", { changeFrequency: "weekly", priority: 0.8 }, PREFIXED_LOCALES),
    ...shelvesWithPages(entries.map(indexEntry)).flatMap((shelf) => localizedItems(`/games/${shelf.slug}`, { changeFrequency: "weekly", priority: 0.7 }, PREFIXED_LOCALES)),
  ]
}

/** One line per language of a page written in every language, each naming the others (`alternates.languages`). */
function localizedItems(path: string, item: Omit<MetadataRoute.Sitemap[number], "url" | "alternates">, listed: readonly SiteLocale[] = SITE_LOCALES): MetadataRoute.Sitemap {
  const languages = Object.fromEntries(SITE_LOCALES.map((locale) => [locale, `${SITE_URL}${localizedPath(path, locale)}`]))
  return listed.map((locale) => ({ ...item, url: `${SITE_URL}${localizedPath(path, locale)}`, alternates: { languages } }))
}
