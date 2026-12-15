import type { Metadata } from "next"
import { ChangelogView } from "@/components/changelog-view"
import { CHANGELOG_PAGE } from "@/lib/i18n/changelog"
import { localizedMetadata } from "@/lib/i18n/metadata"

// The changelog in this language (`CHANGELOG_PAGE.fr`, the entries' `texts.fr`): the English one is `(hub)/changelog/page.tsx`
export const metadata: Metadata = localizedMetadata("/changelog", "fr", { title: CHANGELOG_PAGE.fr.title, description: CHANGELOG_PAGE.fr.lead })

export default function ChangelogPage() {
  return <ChangelogView locale="fr" />
}
