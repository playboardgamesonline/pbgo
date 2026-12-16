import type { Metadata } from "next"
import { TournamentsView } from "@/components/tournaments-view"
import { CHROME_TEXTS } from "@/lib/i18n/chrome"
import { localizedPath } from "@/lib/i18n/locales"
import { localeOfParams } from "@/lib/i18n/params"

// The Tournaments tab in another language (`/fr/tournaments`…): the same page as `/tournaments` (`TournamentsView`), out of the search engines like it.

export async function generateMetadata({ params }: PageProps<"/intl/[lang]/tournaments">): Promise<Metadata> {
  const locale = await localeOfParams(params)
  return { title: CHROME_TEXTS[locale].tabs.tournaments, alternates: { canonical: localizedPath("/tournaments", locale) }, robots: { index: false } }
}

export default async function LocalizedTournamentsPage({ params }: PageProps<"/intl/[lang]/tournaments">) {
  return <TournamentsView locale={await localeOfParams(params)} />
}
