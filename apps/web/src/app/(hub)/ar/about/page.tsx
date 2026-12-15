import type { Metadata } from "next"
import { AboutView } from "@/components/about-view"
import { ABOUT_TEXTS } from "@/lib/i18n/about"
import { localizedMetadata } from "@/lib/i18n/metadata"

// The About page in this language (`ABOUT_TEXTS.ar`): the English one is `(hub)/about/page.tsx`
export const metadata: Metadata = localizedMetadata("/about", "ar", { title: ABOUT_TEXTS.ar.title, description: ABOUT_TEXTS.ar.lead })

export default function AboutPage() {
  return <AboutView locale="ar" />
}
