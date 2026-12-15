import type { Metadata } from "next"
import { AboutView } from "@/components/about-view"
import { ABOUT_TEXTS } from "@/lib/i18n/about"
import { localizedMetadata } from "@/lib/i18n/metadata"

// The About page in this language (`ABOUT_TEXTS.hi`): the English one is `(hub)/about/page.tsx`
export const metadata: Metadata = localizedMetadata("/about", "hi", { title: ABOUT_TEXTS.hi.title, description: ABOUT_TEXTS.hi.lead })

export default function AboutPage() {
  return <AboutView locale="hi" />
}
