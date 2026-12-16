import type { Metadata } from "next"
import { ChangelogView } from "@/components/changelog-view"
import { CHANGELOG_PAGE } from "@/lib/i18n/changelog"
import { localizedMetadata } from "@/lib/i18n/metadata"

// The changelog in English, at the address with no prefix; each other language has the same page under its code (`/fr/changelog`…, `(hub)/<code>/changelog/page.tsx`). The entries: the platform's Sanity project's (`getChangelog`)
export const metadata: Metadata = localizedMetadata("/changelog", "en", { title: CHANGELOG_PAGE.en.title, description: CHANGELOG_PAGE.en.lead })

export default function ChangelogPage() {
  return <ChangelogView locale="en" />
}
