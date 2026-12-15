import Link from "next/link"
import { Button } from "@pbgo/ui/platform/button"
import { Card } from "@pbgo/ui/platform/card"
import { ListPageHeader } from "@/components/list-page-header"
import { PublisherCall } from "@/components/publisher-call"
import { SiteFooter } from "@/components/site-footer"
import { ABOUT_TEXTS } from "@/lib/i18n/about"
import { CHANGELOG, CHANGELOG_PAGE, entryDay, summaryOf } from "@/lib/i18n/changelog"
import { directionOf, localizedPath, type SiteLocale } from "@/lib/i18n/locales"

/** How many entries of the changelog the page shows as cards. */
const LATEST = 3

/**
 * The About page, in one of the hub's languages (`/about`, `/fr/about`…, `ABOUT_TEXTS`): under the title, what the site is in one line; then three short paragraphs in the first person, centred and with
 * no heading (a site to play with one's friends, what it takes from Board Game Arena and Tabletop Simulator and the simplicity of a shared link, an unofficial side project), the latest entries of the
 * changelog as cards (each leading to its entry) with a link to all of them, then the invitation to the publishers (`PublisherCall`). The page's language is said on its root (`lang`) and its direction
 * on `<main>`: the footer keeps its own layout (its letters are a picture).
 */
export function AboutView({ locale }: { locale: SiteLocale }) {
  const t = ABOUT_TEXTS[locale]
  const changelog = localizedPath("/changelog", locale)
  const latest = CHANGELOG.slice(0, LATEST)
  return (
    <div className="flex min-h-svh flex-col" lang={locale === "en" ? undefined : locale}>
      <main className="flex-1" dir={directionOf(locale)}>
        <ListPageHeader title={t.title} description={t.lead} />
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-gutter pt-4 text-center">
          {t.paragraphs.map((text) => (
            <p key={text} className="text-lg text-balance text-muted-foreground">
              {text}
            </p>
          ))}
        </div>
        {latest.length > 0 && (
          <section aria-labelledby="whats-new-title" className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-gutter pt-section">
            <div className="flex items-center justify-between gap-4">
              <h2 id="whats-new-title" className="font-heading text-2xl">
                {CHANGELOG_PAGE[locale].title}
              </h2>
              <Button asChild variant="outline" size="sm">
                <Link href={changelog}>{t.changelog}</Link>
              </Button>
            </div>
            <ul className="grid gap-3 md:grid-cols-3">
              {latest.map((entry) => (
                <li key={entry.id} className="flex">
                  <Link href={`${changelog}#${entry.id}`} className="group flex w-full">
                    <Card size="sm" className="w-full gap-2 px-(--card-spacing) transition-colors group-hover:bg-accent">
                      <time dateTime={entry.date} className="text-sm text-foreground">
                        {entryDay(entry.date, locale)}
                      </time>
                      <span className="line-clamp-4 text-pretty text-muted-foreground">{summaryOf(entry.texts[locale])}</span>
                    </Card>
                  </Link>
                </li>
              ))}
            </ul>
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
