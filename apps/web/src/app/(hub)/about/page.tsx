import type { Metadata } from "next"
import { AboutView } from "@/components/about-view"
import { ABOUT_TEXTS } from "@/lib/i18n/about"
import { localizedMetadata } from "@/lib/i18n/metadata"

// The About page in English, at the address with no prefix; each other language has the same page under its code (`/fr/about`…, `(hub)/<code>/about/page.tsx`). What it says: `ABOUT_TEXTS`
export const metadata: Metadata = localizedMetadata("/about", "en", { title: ABOUT_TEXTS.en.title, description: ABOUT_TEXTS.en.lead })

export default function AboutPage() {
  return <AboutView locale="en" />
}
