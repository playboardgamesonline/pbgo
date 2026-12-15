import { ListPageHeader } from "@/components/list-page-header"
import { SiteFooter } from "@/components/site-footer"
import { CHANGELOG, CHANGELOG_PAGE, entryDay } from "@/lib/i18n/changelog"
import { directionOf, type SiteLocale } from "@/lib/i18n/locales"

/**
 * The changelog, in one of the hub's languages (`/changelog`, `/fr/changelog`…): a chronology, the way the owner liked Arc's release notes. From `lg`, every day in a quiet list at the side, stuck under the
 * navbar, each a link to its entry, and the entries in the middle of the page under the title (an empty column of the list's width on the other side keeps them centred), the newest first, each its day as a heading, a greeting, one short paragraph in the first person and a sign-off (no title, no list, no picture), with an anchor of its own
 * (`#<id>`). Then the page in the other languages.
 */
export function ChangelogView({ locale }: { locale: SiteLocale }) {
  const page = CHANGELOG_PAGE[locale]
  return (
    <div className="flex min-h-svh flex-col" lang={locale === "en" ? undefined : locale}>
      <main className="flex-1" dir={directionOf(locale)}>
        <ListPageHeader title={page.title} description={page.lead} />
        <div className="mx-auto grid w-full max-w-page justify-center gap-16 px-gutter pt-4 pb-section lg:grid-cols-[12rem_minmax(0,var(--container-reading))_12rem]">
          <nav aria-label={page.title} className="hidden lg:block">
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
          <ol className="flex w-full max-w-reading flex-col gap-10">
            {CHANGELOG.map((entry) => (
              <li key={entry.id} id={entry.id} className="flex scroll-mt-navbar flex-col gap-3">
                <h2 className="font-heading text-xl">
                  <time dateTime={entry.date}>{entryDay(entry.date, locale)}</time>
                </h2>
                <div className="flex flex-col gap-3 text-pretty text-muted-foreground">
                  <p className="text-foreground">{entry.hello[locale]}</p>
                  <p>{entry.texts[locale]}</p>
                  <p>{entry.bye[locale]}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </main>
      <SiteFooter locale={locale} />
    </div>
  )
}
