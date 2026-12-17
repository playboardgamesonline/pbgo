import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { LegalView, legalMetadata } from "@/components/legal-page"
import { localeOfParams } from "@/lib/i18n/params"
import { isLegalLocale, LEGAL_PAGES, type LegalDocId, type LegalLocale } from "@/lib/legal-pages"

// A legal page in another language (`/fr/legal/privacy`), for the languages its texts are written in (`LEGAL_LOCALES`); any other answers the hub's 404, and its footer's language link stays on the English page

async function pageOf(params: Promise<{ lang: string; doc: string }>): Promise<{ doc: LegalDocId; locale: LegalLocale }> {
  const locale = await localeOfParams(params)
  const { doc } = await params
  const page = LEGAL_PAGES.find((entry) => entry.id === doc)
  if (!page || !isLegalLocale(locale)) notFound()
  return { doc: page.id, locale }
}

export async function generateMetadata({ params }: PageProps<"/intl/[lang]/legal/[doc]">): Promise<Metadata> {
  const { doc, locale } = await pageOf(params)
  return legalMetadata(doc, locale)
}

export default async function LegalPage({ params }: PageProps<"/intl/[lang]/legal/[doc]">) {
  const { doc, locale } = await pageOf(params)
  return <LegalView doc={doc} locale={locale} />
}
