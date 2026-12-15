import type { Metadata } from "next"
import { ChangelogView } from "@/components/changelog-view"
import { CHANGELOG_PAGE } from "@/lib/i18n/changelog"
import { localizedMetadata } from "@/lib/i18n/metadata"

// The changelog in this language (`CHANGELOG_PAGE.es`, the entries' `texts.es`): the English one is `(hub)/changelog/page.tsx`
export const metadata: Metadata = localizedMetadata("/changelog", "es", { title: CHANGELOG_PAGE.es.title, description: CHANGELOG_PAGE.es.lead })

export default function ChangelogPage() {
  return <ChangelogView locale="es" />
}
