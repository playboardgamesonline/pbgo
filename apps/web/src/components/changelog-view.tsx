import { LanguageLinks } from "@/components/language-links"
import { ListPageHeader } from "@/components/list-page-header"
import { SiteFooter } from "@/components/site-footer"
import { CHANGELOG, CHANGELOG_PAGE, entryDay } from "@/lib/i18n/changelog"
import { directionOf, type SiteLocale } from "@/lib/i18n/locales"

/**
 * The changelog, in one of the hub's languages (`/changelog`, `/fr/changelog`…): every entry of `CHANGELOG`, the newest first, each with its day, its title, a line and the list of what changed, in a column at the
 * reading width with a hairline between the entries; each has an anchor of its own (`#<id>`, which the About page links to). Then the page in the other languages.
 */
export function ChangelogView({ locale }: { locale: SiteLocale }) {
  const page = CHANGELOG_PAGE[locale]
  return (
    <div className="flex min-h-svh flex-col" lang={locale === "en" ? undefined : locale}>
      {/* The text runs the way its language is written; the footer keeps its own layout (its letters are a picture) */}
      <main className="flex-1" dir={directionOf(locale)}>
        <ListPageHeader title={page.title} description={page.lead} />
        <ol className="mx-auto flex w-full max-w-reading flex-col gap-10 px-gutter pt-4 pb-section">
          {CHANGELOG.map((entry, index) => {
            const t = entry.texts[locale]
            return (
              <li key={entry.id} id={entry.id} className={index > 0 ? "flex scroll-mt-navbar flex-col gap-4 border-t border-border pt-10" : "flex scroll-mt-navbar flex-col gap-4"}>
                <time dateTime={entry.date} className="text-sm text-muted-foreground">
                  {entryDay(entry.date, locale)}
                </time>
                <h2 className="font-heading text-2xl text-balance">{t.title}</h2>
                <p className="text-pretty text-muted-foreground">{t.intro}</p>
                <ul className="flex list-disc flex-col gap-2 ps-5 text-muted-foreground marker:text-foreground/40">
                  {t.items.map((item) => (
                    <li key={item} className="text-pretty">
                      {item}
                    </li>
                  ))}
                </ul>
              </li>
            )
          })}
        </ol>
        <div className="mx-auto w-full max-w-page px-gutter pb-section">
          <LanguageLinks path="/changelog" locale={locale} />
        </div>
      </main>
      <SiteFooter locale={locale} />
    </div>
  )
}
