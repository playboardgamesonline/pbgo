import type { Metadata } from "next"
import { ChangelogView } from "@/components/changelog-view"
import { CHANGELOG_PAGE } from "@/lib/i18n/changelog"
import { localizedMetadata } from "@/lib/i18n/metadata"

// The changelog in this language (`CHANGELOG_PAGE.ru`, the entries' `texts.ru`): the English one is `(hub)/changelog/page.tsx`
export const metadata: Metadata = localizedMetadata("/changelog", "ru", { title: CHANGELOG_PAGE.ru.title, description: CHANGELOG_PAGE.ru.lead })

export default function ChangelogPage() {
  return <ChangelogView locale="ru" />
}
