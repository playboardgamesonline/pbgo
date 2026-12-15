import type { Metadata } from "next"
import { ChangelogView } from "@/components/changelog-view"
import { CHANGELOG_PAGE } from "@/lib/i18n/changelog"
import { localizedMetadata } from "@/lib/i18n/metadata"

// The changelog in this language (`CHANGELOG_PAGE.zh`, the entries' `texts.zh`): the English one is `(hub)/changelog/page.tsx`
export const metadata: Metadata = localizedMetadata("/changelog", "zh", { title: CHANGELOG_PAGE.zh.title, description: CHANGELOG_PAGE.zh.lead })

export default function ChangelogPage() {
  return <ChangelogView locale="zh" />
}
