import type { ChangelogEntry } from "@pbgo/catalog/changelog"
import { getChangelog } from "@pbgo/catalog/server"
import { ListPageHeader } from "@/components/list-page-header"
import { SiteFooter } from "@/components/site-footer"
import { CHANGELOG_PAGE, changelogItems } from "@/lib/i18n/changelog"
import { directionOf, type SiteLocale } from "@/lib/i18n/locales"

/**
 * The changelog, in one of the hub's languages (`/changelog`, `/fr/changelog`…): a chronology, the way the owner liked Arc's release notes. From `lg`, every day in a quiet list at the side, stuck under the
 * navbar, each a link to its entry, and the entries in the middle of the page under the title (an empty column of the list's width on the other side keeps them centred), the newest first, each its day as a heading, one short paragraph in the first person (its greeting, what changed and its sign-off, run together) (no title, no list, no picture), with an anchor of its own
 * (`#<id>`). The entries are the platform's Sanity project's (`getChangelog`). Then the page in the other languages.
 */
export async function ChangelogView({ locale }: { locale: SiteLocale }) {
  return <ChangelogContent locale={locale} entries={await getChangelog()} />
}

/** The changelog drawn from the entries it is given (`ChangelogView` gives it the Studio's, `getChangelog`; a test, its own). */
export function ChangelogContent({ locale, entries: all }: { locale: SiteLocale; entries: readonly ChangelogEntry[] }) {
  const page = CHANGELOG_PAGE[locale]
  const entries = changelogItems(all, locale)
  return (
    <div className="flex min-h-svh flex-col" lang={locale === "en" ? undefined : locale}>
      <main className="flex-1" dir={directionOf(locale)}>
        <ListPageHeader title={page.title} description={page.lead} />
        <div className="mx-auto grid w-full max-w-page justify-center gap-16 px-gutter pt-4 pb-40 lg:grid-cols-[12rem_minmax(0,var(--container-reading))_12rem]">
          <nav aria-label={page.title} className="hidden lg:block">
            <ol className="sticky top-navbar flex flex-col gap-2 pt-1">
              {entries.map((entry) => (
                <li key={entry.id}>
                  <a href={`#${entry.id}`} className="text-sm text-muted-foreground transition-colors hover:text-foreground">
                    {entry.day}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <ol className="flex w-full max-w-reading flex-col gap-12 text-center">
            {entries.map((entry) => (
              <li key={entry.id} id={entry.id} className="flex scroll-mt-navbar flex-col items-center gap-3">
                <h2 className="font-heading text-xl">
                  <time dateTime={entry.date}>{entry.day}</time>
                </h2>
                <p className="text-balance text-muted-foreground">{entry.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </main>
      <SiteFooter locale={locale} />
    </div>
  )
}
