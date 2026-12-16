import type { Metadata } from "next"
import { ChangelogView } from "@/components/changelog-view"
import { CHANGELOG_PAGE } from "@/lib/i18n/changelog"
import { localeOfParams } from "@/lib/i18n/params"
import { localizedMetadata } from "@/lib/i18n/metadata"

// The changelog in another language (`/fr/changelog`…): the English one is `(hub)/changelog/page.tsx`

export async function generateMetadata({ params }: PageProps<"/intl/[lang]/changelog">): Promise<Metadata> {
  const locale = await localeOfParams(params)
  return localizedMetadata("/changelog", locale, { title: CHANGELOG_PAGE[locale].title, description: CHANGELOG_PAGE[locale].lead })
}

export default async function ChangelogPage({ params }: PageProps<"/intl/[lang]/changelog">) {
  return <ChangelogView locale={await localeOfParams(params)} />
}
