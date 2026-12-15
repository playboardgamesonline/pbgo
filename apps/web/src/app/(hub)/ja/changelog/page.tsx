import type { Metadata } from "next"
import { ChangelogView } from "@/components/changelog-view"
import { CHANGELOG_PAGE } from "@/lib/i18n/changelog"
import { localizedMetadata } from "@/lib/i18n/metadata"

// The changelog in this language (`CHANGELOG_PAGE.ja`, the entries' `texts.ja`): the English one is `(hub)/changelog/page.tsx`
export const metadata: Metadata = localizedMetadata("/changelog", "ja", { title: CHANGELOG_PAGE.ja.title, description: CHANGELOG_PAGE.ja.lead })

export default function ChangelogPage() {
  return <ChangelogView locale="ja" />
}
