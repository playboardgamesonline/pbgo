import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { LegalView, legalMetadata } from "@/components/legal-page"
import { localeOfParams } from "@/lib/i18n/params"
import { isLegalLocale, type LegalLocale } from "@/lib/legal-pages"

// The page in another language (`/fr/terms`), for the languages its text is written in (`LEGAL_LOCALES`); any other answers the hub's 404, and its footer's language link stays on the English page

async function localeOf(params: Promise<{ lang: string }>): Promise<LegalLocale> {
  const locale = await localeOfParams(params)
  if (!isLegalLocale(locale)) notFound()
  return locale
}

export async function generateMetadata({ params }: PageProps<"/intl/[lang]/terms">): Promise<Metadata> {
  return legalMetadata("terms", await localeOf(params))
}

export default async function TermsOfService({ params }: PageProps<"/intl/[lang]/terms">) {
  return <LegalView doc="terms" locale={await localeOf(params)} />
}
