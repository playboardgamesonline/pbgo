import type { Metadata } from "next"
import { HomeView } from "@/components/home-view"
import { homeMetadata } from "@/lib/i18n/metadata"

// The front page in English: the page itself is `HomeView`, written once for every language (`/fr`, `/ja`…: `app/(hub)/intl/[lang]/page.tsx`).
export const metadata: Metadata = homeMetadata("en")

export default function Home() {
  return <HomeView locale="en" />
}
