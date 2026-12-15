import { LanguageLinks } from "@/components/language-links"
import { ListPageHeader } from "@/components/list-page-header"
import { SiteFooter } from "@/components/site-footer"
import { CHANGELOG, CHANGELOG_PAGE, entryDay } from "@/lib/i18n/changelog"
import { directionOf, type SiteLocale } from "@/lib/i18n/locales"

/**
 * The changelog, in one of the hub's languages (`/changelog`, `/fr/changelog`…): a chronology, the way the owner liked Arc's release notes. From `lg`, every day in a quiet list at the side, stuck under the
 * navbar, each a link to its entry; next to it, the entries, the newest first, each its day as a heading and one short paragraph in the first person (no title, no list, no picture), with an anchor of its own
 * (`#<id>`). Then the page in the other languages.
 */
export function ChangelogView({ locale }: { locale: SiteLocale }) {
  const page = CHANGELOG_PAGE[locale]
  return (
    <div className="flex min-h-svh flex-col" lang={locale === "en" ? undefined : locale}>
      <main className="flex-1" dir={directionOf(locale)}>
        <ListPageHeader title={page.title} description={page.lead} />
        <div className="mx-auto flex w-full max-w-page gap-16 px-gutter pt-4 pb-section">
          <nav aria-label={page.title} className="hidden w-48 shrink-0 lg:block">
            <ol className="sticky top-navbar flex flex-col gap-2 pt-1">
              {CHANGELOG.map((entry) => (
                <li key={entry.id}>
                  <a href={`#${entry.id}`} className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                    {entryDay(entry.date, locale)}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <ol className="flex w-full max-w-reading flex-col gap-12">
            {CHANGELOG.map((entry) => (
              <li key={entry.id} id={entry.id} className="flex scroll-mt-navbar flex-col gap-3">
                <h2 className="font-heading text-2xl">
                  <time dateTime={entry.date}>{entryDay(entry.date, locale)}</time>
                </h2>
                <p className="text-lg text-pretty text-muted-foreground">{entry.texts[locale]}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className="mx-auto w-full max-w-page px-gutter pb-section">
          <LanguageLinks path="/changelog" locale={locale} />
        </div>
      </main>
      <SiteFooter locale={locale} />
    </div>
  )
}
