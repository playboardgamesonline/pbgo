import { ComingSoonPage } from "@/components/coming-soon-page"
import { CHROME_TEXTS } from "@/lib/i18n/chrome"
import { HUB_TEXTS } from "@/lib/i18n/hub"
import type { SiteLocale } from "@/lib/i18n/locales"

/** The Tournaments tab in a language of the hub (`/tournaments`, `/fr/tournaments`): nothing to list yet, so its empty state (`ComingSoonPage`) and no search. */
export function TournamentsView({ locale }: { locale: SiteLocale }) {
  return <ComingSoonPage title={CHROME_TEXTS[locale].tabs.tournaments} locale={locale} {...HUB_TEXTS[locale].empty.tournaments} />
}
