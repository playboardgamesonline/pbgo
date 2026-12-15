import type { Metadata } from "next"
import { ChangelogView } from "@/components/changelog-view"
import { CHANGELOG_PAGE } from "@/lib/i18n/changelog"
import { localizedMetadata } from "@/lib/i18n/metadata"

// The changelog in this language (`CHANGELOG_PAGE.de`, the entries' `texts.de`): the English one is `(hub)/changelog/page.tsx`
export const metadata: Metadata = localizedMetadata("/changelog", "de", { title: CHANGELOG_PAGE.de.title, description: CHANGELOG_PAGE.de.lead })

export default function ChangelogPage() {
  return <ChangelogView locale="de" />
}
