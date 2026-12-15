import { ComingSoonPage } from "@/components/coming-soon-page"
import { ListSearch } from "@/components/page-search"
import { LIST_TEXTS } from "@/lib/i18n/auth"
import { CHROME_TEXTS } from "@/lib/i18n/chrome"
import { HUB_TEXTS } from "@/lib/i18n/hub"
import type { SiteLocale } from "@/lib/i18n/locales"

/** The Tournaments tab in a language of the hub (`/tournaments`, `/fr/tournaments`): nothing to list yet, so its empty state (`ComingSoonPage`) under the search of what it will list. */
export function TournamentsView({ locale }: { locale: SiteLocale }) {
  const t = LIST_TEXTS[locale].tournaments
  return (
    <ComingSoonPage
      title={CHROME_TEXTS[locale].tabs.tournaments}
      search={<ListSearch label={t.search} placeholder={t.placeholder} />}
      locale={locale}
      {...HUB_TEXTS[locale].empty.tournaments}
    />
  )
}
