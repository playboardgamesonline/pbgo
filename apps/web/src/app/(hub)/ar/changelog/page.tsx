import type { Metadata } from "next"
import { ChangelogView } from "@/components/changelog-view"
import { CHANGELOG_PAGE } from "@/lib/i18n/changelog"
import { localizedMetadata } from "@/lib/i18n/metadata"

// The changelog in this language (`CHANGELOG_PAGE.ar`, the entries' `texts.ar`): the English one is `(hub)/changelog/page.tsx`
export const metadata: Metadata = localizedMetadata("/changelog", "ar", { title: CHANGELOG_PAGE.ar.title, description: CHANGELOG_PAGE.ar.lead })

export default function ChangelogPage() {
  return <ChangelogView locale="ar" />
}
