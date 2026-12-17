import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { LegalView, legalMetadata } from "@/components/legal-page"
import { localeOfParams } from "@/lib/i18n/params"
import { isLegalLocale, type LegalLocale } from "@/lib/legal-pages"

// The page in another language (`/fr/privacy`), for every language of the hub (`LEGAL_LOCALES`); a code that is no language answers the hub's 404

async function localeOf(params: Promise<{ lang: string }>): Promise<LegalLocale> {
  const locale = await localeOfParams(params)
  if (!isLegalLocale(locale)) notFound()
  return locale
}

export async function generateMetadata({ params }: PageProps<"/intl/[lang]/privacy">): Promise<Metadata> {
  return legalMetadata("privacy", await localeOf(params))
}

export default async function PrivacyPolicy({ params }: PageProps<"/intl/[lang]/privacy">) {
  return <LegalView doc="privacy" locale={await localeOf(params)} />
}
