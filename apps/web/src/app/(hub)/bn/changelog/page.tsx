import type { Metadata } from "next"
import { ChangelogView } from "@/components/changelog-view"
import { CHANGELOG_PAGE } from "@/lib/i18n/changelog"
import { localizedMetadata } from "@/lib/i18n/metadata"

// The changelog in this language (`CHANGELOG_PAGE.bn`, the entries' `texts.bn`): the English one is `(hub)/changelog/page.tsx`
export const metadata: Metadata = localizedMetadata("/changelog", "bn", { title: CHANGELOG_PAGE.bn.title, description: CHANGELOG_PAGE.bn.lead })

export default function ChangelogPage() {
  return <ChangelogView locale="bn" />
}
