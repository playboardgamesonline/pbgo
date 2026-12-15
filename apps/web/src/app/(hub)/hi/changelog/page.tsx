import type { Metadata } from "next"
import { ChangelogView } from "@/components/changelog-view"
import { CHANGELOG_PAGE } from "@/lib/i18n/changelog"
import { localizedMetadata } from "@/lib/i18n/metadata"

// The changelog in this language (`CHANGELOG_PAGE.hi`, the entries' `texts.hi`): the English one is `(hub)/changelog/page.tsx`
export const metadata: Metadata = localizedMetadata("/changelog", "hi", { title: CHANGELOG_PAGE.hi.title, description: CHANGELOG_PAGE.hi.lead })

export default function ChangelogPage() {
  return <ChangelogView locale="hi" />
}
