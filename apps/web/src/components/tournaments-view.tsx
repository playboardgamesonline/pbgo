import { ListPageHeader } from "@/components/list-page-header"
import { PageEmpty } from "@/components/page-empty"
import { SiteFooter } from "@/components/site-footer"
import { TournamentsInterest } from "@/components/tournaments-interest"
import { CHROME_TEXTS } from "@/lib/i18n/chrome"
import { HUB_TEXTS } from "@/lib/i18n/hub"
import type { SiteLocale } from "@/lib/i18n/locales"

/** The Tournaments tab in a language of the hub (`/tournaments`, `/fr/tournaments`): nothing to list yet, so the empty state of the Tables tab (`PageEmpty`), whose button says that the visitor would play in one (`TournamentsInterest`). */
export function TournamentsView({ locale }: { locale: SiteLocale }) {
  const title = CHROME_TEXTS[locale].tabs.tournaments
  return (
    <div className="flex min-h-svh flex-col">
      <main className="flex-1">
        <ListPageHeader title={title} tab phoneHead="none" />
        <section aria-label={title} className="mx-auto w-full max-w-page px-gutter pt-10 pb-section md:pt-4">
          <PageEmpty {...HUB_TEXTS[locale].empty.tournaments}>
            <TournamentsInterest />
          </PageEmpty>
        </section>
      </main>
      <SiteFooter locale={locale} />
    </div>
  )
}
