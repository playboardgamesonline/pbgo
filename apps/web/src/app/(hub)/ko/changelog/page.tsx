import type { Metadata } from "next"
import { ChangelogView } from "@/components/changelog-view"
import { CHANGELOG_PAGE } from "@/lib/i18n/changelog"
import { localizedMetadata } from "@/lib/i18n/metadata"

// The changelog in this language (`CHANGELOG_PAGE.ko`, the entries' `texts.ko`): the English one is `(hub)/changelog/page.tsx`
export const metadata: Metadata = localizedMetadata("/changelog", "ko", { title: CHANGELOG_PAGE.ko.title, description: CHANGELOG_PAGE.ko.lead })

export default function ChangelogPage() {
  return <ChangelogView locale="ko" />
}
