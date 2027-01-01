import { indexCredits } from "@pbgo/catalog/credits"
import { indexEntry } from "@pbgo/catalog/filter"
import { suggestionProps } from "@/lib/game-card-props"
import { SITE_LOCALES, isSiteLocale } from "@/lib/i18n/locales"
import type { SuggestedGame } from "@/lib/search-index"
import { getTrendingCatalog } from "@/lib/trending-catalog"

// What the search of the navbar suggests from (`SiteSearch`): every game of the catalog in its order, with what the search reads of it, its credits, its small picture and its figures in one language. The window is on every page of the hub,
// so a browser asks for it once, when the visitor goes to the search, instead of every page carrying it. Static, the same for everybody, rebuilt with the catalog every ten minutes.
export const revalidate = 600
export const dynamicParams = false
export const generateStaticParams = () => SITE_LOCALES.map((lang) => ({ lang }))

export async function GET(_request: Request, { params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const locale = isSiteLocale(lang) ? lang : "en"
  const now = new Date()
  const { entries } = await getTrendingCatalog(locale)
  const games: SuggestedGame[] = entries.map((entry) => ({ ...indexEntry(entry), credits: indexCredits(entry), ...suggestionProps(entry, now, locale) }))
  return Response.json({ games })
}
