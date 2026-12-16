import type { Metadata } from "next"
import { TablesView } from "@/components/tables-view"
import { CHROME_TEXTS } from "@/lib/i18n/chrome"
import { localizedPath } from "@/lib/i18n/locales"
import { localeOfParams } from "@/lib/i18n/params"

// The Tables tab in another language (`/fr/tables`…): the same page as `/tables` (`TablesView`), read per request and out of the search engines like it.
export const dynamic = "force-dynamic"

export async function generateMetadata({ params }: PageProps<"/intl/[lang]/tables">): Promise<Metadata> {
  const locale = await localeOfParams(params)
  return { title: CHROME_TEXTS[locale].tabs.tables, alternates: { canonical: localizedPath("/tables", locale) }, robots: { index: false } }
}

export default async function LocalizedTablesPage({ params }: PageProps<"/intl/[lang]/tables">) {
  return <TablesView locale={await localeOfParams(params)} />
}
