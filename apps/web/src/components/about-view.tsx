import { HoverLink as Link } from "@/components/hover-link"
import type { Article } from "@pbgo/catalog/articles"
import type { ChangelogEntry } from "@pbgo/catalog/changelog"
import { getArticles, getChangelog } from "@pbgo/catalog/server"
import { Button } from "@pbgo/ui/platform/button"
import { ListPageHeader } from "@/components/list-page-header"
import { NewsCard } from "@/components/news-view"
import { PublisherCall } from "@/components/publisher-call"
import { SiteFooter } from "@/components/site-footer"
import { ABOUT_LINKS, ABOUT_TEXTS } from "@/lib/i18n/about"
import { CHANGELOG_PAGE, latestChangelog } from "@/lib/i18n/changelog"
import { directionOf, localizedPath, type SiteLocale } from "@/lib/i18n/locales"
import { NEWS_TEXTS } from "@/lib/i18n/news"

/** How many news, and entries of the changelog, the page shows. */
const LATEST = 3

/**
 * The About page, in one of the hub's languages (`/about`, `/fr/about`…, `ABOUT_TEXTS`): under the title (and no line under it: the lead is the description of the head alone), four short paragraphs in the first person (Board Game Arena and Tabletop Simulator linked), centred and with
 * no heading (a site to play with one's friends, what it takes from Board Game Arena and Tabletop Simulator and the simplicity of a shared link, an unofficial side project), the three latest news as cards (`NewsCard`, with a button to all of them), the three latest entries of
 * the changelog as a small timeline, word for word the paragraphs of `/changelog` (`latestChangelog`: one source, so a new entry reaches both) (the last one fading out) (a dot each, joined by a line, each leading to its entry) with a button to all of them, then the invitation to the publishers (`PublisherCall`). The page's language is said on its root (`lang`) and its direction
 * on `<main>`: the footer keeps its own layout (its letters are a picture).
 */
/** A paragraph with its names in brackets as links (`[Board Game Arena]`, `ABOUT_LINKS`), underlined, opening in a new tab. */
function withLinks(text: string) {
  return text.split(/\[([^\]]+)\]/).map((part, index) => {
    const href = index % 2 === 1 ? ABOUT_LINKS[part] : undefined
    if (index % 2 === 0 || !href) return part
    return (
      <a key={part} href={href} target="_blank" rel="noopener noreferrer" className="text-foreground underline decoration-muted-foreground underline-offset-4 transition-colors hover:decoration-foreground">
        {part}
      </a>
    )
  })
}

/** The About page with the changelog of the platform's Sanity project (`getChangelog`, the one `/changelog` reads). */
export async function AboutView({ locale }: { locale: SiteLocale }) {
  const [entries, articles] = await Promise.all([getChangelog(), getArticles()])
  return <AboutContent locale={locale} entries={entries} articles={articles} />
}

/** The About page drawn from the entries of the changelog it is given (`AboutView` gives it the Studio's; a test, its own). */
export function AboutContent({ locale, entries, articles = [] }: { locale: SiteLocale; entries: readonly ChangelogEntry[]; articles?: readonly Article[] }) {
  const t = ABOUT_TEXTS[locale]
  const changelog = localizedPath("/changelog", locale)
  const latest = latestChangelog(entries, locale, LATEST)
  return (
    <div className="flex min-h-svh flex-col" lang={locale === "en" ? undefined : locale}>
      <main className="flex-1" dir={directionOf(locale)}>
        <ListPageHeader title={t.title} className="pb-16" />
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-gutter text-center">
          {t.paragraphs.map((text) => (
            <p key={text} className="text-lg text-balance text-muted-foreground">
              {withLinks(text)}
            </p>
          ))}
        </div>
        {articles.length > 0 && (
          <section aria-labelledby="news-title" className="mx-auto flex w-full max-w-page flex-col gap-8 px-gutter pt-section">
            <h2 id="news-title" className="text-center font-heading text-2xl">
              {NEWS_TEXTS[locale].title}
            </h2>
            <div className="grid gap-6 md:grid-cols-3">
              {articles.slice(0, LATEST).map((article) => (
                <NewsCard key={article.id} article={article} locale={locale} />
              ))}
            </div>
            <div className="flex justify-center">
              <Button asChild variant="outline">
                <Link href={localizedPath("/news", locale)}>{NEWS_TEXTS[locale].all}</Link>
              </Button>
            </div>
          </section>
        )}
        {latest.length > 0 && (
          <section aria-labelledby="whats-new-title" className="mx-auto flex w-full max-w-2xl flex-col gap-8 px-gutter pt-section">
            <h2 id="whats-new-title" className="text-center font-heading text-2xl">
              {CHANGELOG_PAGE[locale].title}
            </h2>
            <ol className="flex flex-col">
              {latest.map((entry, index) => (
                <li key={entry.id} className="relative flex gap-4 pb-8 last:pb-0 last:[mask-image:linear-gradient(to_bottom,black,transparent)]">
                  {/* The line that joins a dot to the next one, under the dot */}
                  {index < latest.length - 1 && <span aria-hidden="true" className="absolute start-1 top-4 bottom-0 w-px -translate-x-1/2 bg-border rtl:translate-x-1/2" />}
                  <span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-foreground" />
                  <Link href={`${changelog}#${entry.id}`} className="group flex flex-col gap-1">
                    <time dateTime={entry.date} className="text-sm text-foreground group-hover:underline group-hover:underline-offset-4">
                      {entry.day}
                    </time>
                    <span className="text-pretty text-muted-foreground">{entry.text}</span>
                  </Link>
                </li>
              ))}
            </ol>
            <div className="flex justify-center">
              <Button asChild variant="outline">
                <Link href={changelog}>{t.changelog}</Link>
              </Button>
            </div>
          </section>
        )}
        <div className="mx-auto w-full max-w-page px-gutter py-section">
          <PublisherCall texts={t.publisher} />
        </div>
      </main>
      <SiteFooter locale={locale} />
    </div>
  )
}
